package repository

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/modules/course/domain"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

type txKey struct{}

// GormCourseRepository implements domain.CourseRepository using GORM.
type GormCourseRepository struct {
	db *gorm.DB
}

// NewGormCourseRepository creates a new GormCourseRepository.
func NewGormCourseRepository(db *gorm.DB) *GormCourseRepository {
	return &GormCourseRepository{db: db}
}

// WithTransaction executes a function within a database transaction.
func (r *GormCourseRepository) WithTransaction(ctx context.Context, fn func(ctx context.Context) error) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		txCtx := context.WithValue(ctx, txKey{}, tx)
		return fn(txCtx)
	})
}

// GetDB returns the underlying GORM DB.
func (r *GormCourseRepository) GetDB() *gorm.DB {
	return r.db
}

// dbFromCtx returns the transaction DB from context if present, otherwise the repository DB.
func (r *GormCourseRepository) dbFromCtx(ctx context.Context) *gorm.DB {
	if tx, ok := ctx.Value(txKey{}).(*gorm.DB); ok {
		return tx
	}
	return r.db
}

var _ domain.CourseRepository = (*GormCourseRepository)(nil)

// ---------- Course categories ----------

func (r *GormCourseRepository) CreateCategory(ctx context.Context, category *domain.CourseCategory) error {
	return r.dbFromCtx(ctx).Create(category).Error
}

func (r *GormCourseRepository) GetCategoryByID(ctx context.Context, id uuid.UUID) (*domain.CourseCategory, error) {
	var cat domain.CourseCategory
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&cat, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &cat, nil
}

func (r *GormCourseRepository) GetCategoryBySlug(ctx context.Context, slug string) (*domain.CourseCategory, error) {
	var cat domain.CourseCategory
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&cat, "LOWER(slug) = LOWER(?)", slug).Error
	if err != nil {
		return nil, err
	}
	return &cat, nil
}

func (r *GormCourseRepository) ListCategories(ctx context.Context) ([]domain.CourseCategory, error) {
	var cats []domain.CourseCategory
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").Find(&cats).Error
	return cats, err
}

func (r *GormCourseRepository) SoftDeleteCategory(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.CourseCategory{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

// ---------- Courses ----------

func (r *GormCourseRepository) CreateCourse(ctx context.Context, course *domain.Course) error {
	if course.LearningObjectives == nil {
		course.LearningObjectives = []string{}
	}
	return r.dbFromCtx(ctx).Create(course).Error
}

func (r *GormCourseRepository) GetCourseByID(ctx context.Context, id uuid.UUID) (*domain.Course, error) {
	var course domain.Course
	// Join with users (educators) and institutions to get names
	err := r.dbFromCtx(ctx).
		Table("courses c").
		Select("c.*, u.full_name as educator_name, i.name as institution_name").
		Joins("LEFT JOIN users u ON u.id = c.educator_id").
		Joins("LEFT JOIN institutions i ON i.id = c.institution_id").
		Where("c.deleted_at IS NULL AND c.id = ?", id).
		Scan(&course).Error
	if err != nil {
		return nil, err
	}
	// Check if course was found (Scan doesn't return ErrRecordNotFound)
	if course.ID == uuid.Nil {
		return nil, gorm.ErrRecordNotFound
	}
	return &course, nil
}

func (r *GormCourseRepository) GetCourseBySlug(ctx context.Context, slug string) (*domain.Course, error) {
	var course domain.Course
	err := r.dbFromCtx(ctx).
		Table("courses c").
		Select("c.*, u.full_name as educator_name, i.name as institution_name").
		Joins("LEFT JOIN users u ON u.id = c.educator_id").
		Joins("LEFT JOIN institutions i ON i.id = c.institution_id").
		Where("c.deleted_at IS NULL AND LOWER(c.slug) = LOWER(?)", slug).
		Scan(&course).Error
	if err != nil {
		return nil, err
	}
	if course.ID == uuid.Nil {
		return nil, gorm.ErrRecordNotFound
	}
	return &course, nil
}

func (r *GormCourseRepository) UpdateCourse(ctx context.Context, course *domain.Course) error {
	if course.LearningObjectives == nil {
		course.LearningObjectives = []string{}
	}
	return r.dbFromCtx(ctx).Save(course).Error
}

// GetActiveEnrollmentForUpdate returns the learner's active enrollment for
// the course, locking the row (FOR UPDATE) so a concurrent enroll in the
// same transaction blocks until this one commits.
func (r *GormCourseRepository) GetActiveEnrollmentForUpdate(ctx context.Context, courseID, learnerID uuid.UUID) (*domain.Enrollment, error) {
	var enrollment domain.Enrollment
	err := r.dbFromCtx(ctx).Set("gorm:query_option", "FOR UPDATE").
		Where("deleted_at IS NULL AND course_id = ? AND learner_id = ? AND status = ?", courseID, learnerID, domain.EnrollmentStatusActive).
		First(&enrollment).Error
	if err != nil {
		return nil, err
	}
	return &enrollment, nil
}

// ListDuplicateActiveEnrollments returns (course, learner) pairs with more
// than one active enrollment, enrollment IDs oldest first.
func (r *GormCourseRepository) ListDuplicateActiveEnrollments(ctx context.Context) ([]domain.DuplicateActiveEnrollment, error) {
	type row struct {
		CourseID     uuid.UUID
		LearnerID    uuid.UUID
		EnrollmentID uuid.UUID
	}
	var rows []row
	err := r.dbFromCtx(ctx).Raw(`
		SELECT course_id, learner_id, id AS enrollment_id
		FROM enrollments
		WHERE status = 'active' AND deleted_at IS NULL
		  AND (course_id, learner_id) IN (
		      SELECT course_id, learner_id FROM enrollments
		      WHERE status = 'active' AND deleted_at IS NULL
		      GROUP BY course_id, learner_id HAVING COUNT(*) > 1
		  )
		ORDER BY course_id, learner_id, enrolled_at ASC, created_at ASC, id ASC`,
	).Scan(&rows).Error
	if err != nil {
		return nil, err
	}
	byPair := map[string]*domain.DuplicateActiveEnrollment{}
	var order []string
	for _, row := range rows {
		key := row.CourseID.String() + "|" + row.LearnerID.String()
		dup, ok := byPair[key]
		if !ok {
			dup = &domain.DuplicateActiveEnrollment{CourseID: row.CourseID, LearnerID: row.LearnerID}
			byPair[key] = dup
			order = append(order, key)
		}
		dup.EnrollmentIDs = append(dup.EnrollmentIDs, row.EnrollmentID)
	}
	var out []domain.DuplicateActiveEnrollment
	for _, key := range order {
		dup := byPair[key]
		dup.ActiveCount = len(dup.EnrollmentIDs)
		out = append(out, *dup)
	}
	return out, nil
}

func (r *GormCourseRepository) SoftDeleteCourse(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.Course{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListCourses(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.Course, int64, error) {
	var courses []domain.Course
	var total int64

	q := r.dbFromCtx(ctx).Model(&domain.Course{}).Where("deleted_at IS NULL")
	for k, v := range filters {
		// Handle special filters that need different logic
		switch k {
		case "search":
			// Search in title, description, short_description
			searchPattern := "%" + v.(string) + "%"
			q = q.Where("(LOWER(title) LIKE LOWER(?) OR LOWER(description) LIKE LOWER(?) OR LOWER(short_description) LIKE LOWER(?))", searchPattern, searchPattern, searchPattern)
		default:
			// Standard equality filter for educator_id, institution_id, category_id, status, access_type
			q = q.Where(k+" = ?", v)
		}
	}

	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if err := q.Offset(offset).Limit(limit).Find(&courses).Error; err != nil {
		return nil, 0, err
	}
	return courses, total, nil
}

// ---------- Course modules ----------

func (r *GormCourseRepository) CreateModule(ctx context.Context, module *domain.CourseModule) error {
	return r.dbFromCtx(ctx).Create(module).Error
}

func (r *GormCourseRepository) GetModuleByID(ctx context.Context, id uuid.UUID) (*domain.CourseModule, error) {
	var module domain.CourseModule
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&module, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &module, nil
}

func (r *GormCourseRepository) UpdateModule(ctx context.Context, module *domain.CourseModule) error {
	return r.dbFromCtx(ctx).Save(module).Error
}

func (r *GormCourseRepository) SoftDeleteModule(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.CourseModule{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListModulesByCourse(ctx context.Context, courseID uuid.UUID) ([]domain.CourseModule, error) {
	var modules []domain.CourseModule
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND course_id = ?", courseID).Order("order_index ASC").Find(&modules).Error
	return modules, err
}

// ---------- Lessons ----------

func (r *GormCourseRepository) CreateLesson(ctx context.Context, lesson *domain.Lesson) error {
	return r.dbFromCtx(ctx).Create(lesson).Error
}

func (r *GormCourseRepository) GetLessonByID(ctx context.Context, id uuid.UUID) (*domain.Lesson, error) {
	var lesson domain.Lesson
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&lesson, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &lesson, nil
}

func (r *GormCourseRepository) GetLessonContent(ctx context.Context, id uuid.UUID) (*domain.Lesson, error) {
	var lesson domain.Lesson
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&lesson, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &lesson, nil
}

func (r *GormCourseRepository) UpdateLesson(ctx context.Context, lesson *domain.Lesson) error {
	return r.dbFromCtx(ctx).Save(lesson).Error
}

func (r *GormCourseRepository) SoftDeleteLesson(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.Lesson{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListLessonsByModule(ctx context.Context, moduleID uuid.UUID) ([]domain.Lesson, error) {
	var lessons []domain.Lesson
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND module_id = ?", moduleID).Order("order_index ASC").Find(&lessons).Error
	return lessons, err
}

func (r *GormCourseRepository) ListLessonsPublic(ctx context.Context, courseID uuid.UUID) ([]domain.Lesson, error) {
	var lessons []domain.Lesson
	err := r.dbFromCtx(ctx).
		Joins("JOIN course_modules cm ON cm.id = lessons.module_id AND cm.deleted_at IS NULL").
		Where("lessons.deleted_at IS NULL AND cm.course_id = ?", courseID).
		Select("lessons.id, lessons.module_id, lessons.title, lessons.order_index, lessons.is_preview").
		Order("lessons.order_index ASC").
		Find(&lessons).Error
	return lessons, err
}

// ---------- Enrollments ----------

func (r *GormCourseRepository) CreateEnrollment(ctx context.Context, enrollment *domain.Enrollment) error {
	return r.dbFromCtx(ctx).Create(enrollment).Error
}

func (r *GormCourseRepository) GetEnrollmentByID(ctx context.Context, id uuid.UUID) (*domain.Enrollment, error) {
	var enrollment domain.Enrollment
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&enrollment, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &enrollment, nil
}

func (r *GormCourseRepository) GetEnrollmentByCourseAndLearner(ctx context.Context, courseID, learnerID uuid.UUID) (*domain.Enrollment, error) {
	var enrollment domain.Enrollment
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND course_id = ? AND learner_id = ?", courseID, learnerID).First(&enrollment).Error
	if err != nil {
		return nil, err
	}
	return &enrollment, nil
}

func (r *GormCourseRepository) UpdateEnrollment(ctx context.Context, enrollment *domain.Enrollment) error {
	return r.dbFromCtx(ctx).Save(enrollment).Error
}

func (r *GormCourseRepository) SoftDeleteEnrollment(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.Enrollment{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListEnrollmentsByLearner(ctx context.Context, learnerID uuid.UUID) ([]domain.Enrollment, error) {
	var enrollments []domain.Enrollment
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND learner_id = ?", learnerID).Find(&enrollments).Error
	return enrollments, err
}

func (r *GormCourseRepository) ListEnrollmentsByCourse(ctx context.Context, courseID uuid.UUID) ([]domain.Enrollment, error) {
	var enrollments []domain.Enrollment
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND course_id = ?", courseID).Find(&enrollments).Error
	return enrollments, err
}

// ---------- Lesson progress ----------

func (r *GormCourseRepository) CreateLessonProgress(ctx context.Context, progress *domain.LessonProgress) error {
	return r.dbFromCtx(ctx).Create(progress).Error
}

func (r *GormCourseRepository) GetLessonProgress(ctx context.Context, enrollmentID, lessonID uuid.UUID) (*domain.LessonProgress, error) {
	var progress domain.LessonProgress
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND enrollment_id = ? AND lesson_id = ?", enrollmentID, lessonID).First(&progress).Error
	if err != nil {
		return nil, err
	}
	return &progress, nil
}

func (r *GormCourseRepository) UpsertLessonProgress(ctx context.Context, progress *domain.LessonProgress) error {
	existing, err := r.GetLessonProgress(ctx, progress.EnrollmentID, progress.LessonID)
	if err != nil {
		return r.CreateLessonProgress(ctx, progress)
	}
	existing.IsCompleted = progress.IsCompleted
	existing.CompletedAt = progress.CompletedAt
	return r.dbFromCtx(ctx).Save(existing).Error
}

func (r *GormCourseRepository) ListLessonProgressByEnrollment(ctx context.Context, enrollmentID uuid.UUID) ([]domain.LessonProgress, error) {
	var progress []domain.LessonProgress
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND enrollment_id = ?", enrollmentID).Find(&progress).Error
	return progress, err
}

// ---------- Course certificates ----------

func (r *GormCourseRepository) CreateCertificate(ctx context.Context, cert *domain.CourseCertificate) error {
	return r.dbFromCtx(ctx).Create(cert).Error
}

func (r *GormCourseRepository) GetCertificateByEnrollment(ctx context.Context, enrollmentID uuid.UUID) (*domain.CourseCertificate, error) {
	var cert domain.CourseCertificate
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND enrollment_id = ?", enrollmentID).First(&cert).Error
	if err != nil {
		return nil, err
	}
	return &cert, nil
}

func (r *GormCourseRepository) GetCertificateByNumber(ctx context.Context, number string) (*domain.CourseCertificate, error) {
	var cert domain.CourseCertificate
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND certificate_number = ?", number).First(&cert).Error
	if err != nil {
		return nil, err
	}
	return &cert, nil
}

// ---------- Course reviews ----------

func (r *GormCourseRepository) CreateReview(ctx context.Context, review *domain.CourseReview) error {
	return r.dbFromCtx(ctx).Create(review).Error
}

func (r *GormCourseRepository) GetReviewByID(ctx context.Context, id uuid.UUID) (*domain.CourseReview, error) {
	var review domain.CourseReview
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&review, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &review, nil
}

func (r *GormCourseRepository) GetReviewByCourseAndUser(ctx context.Context, courseID, userID uuid.UUID) (*domain.CourseReview, error) {
	var review domain.CourseReview
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND course_id = ? AND user_id = ?", courseID, userID).First(&review).Error
	if err != nil {
		return nil, err
	}
	return &review, nil
}

func (r *GormCourseRepository) UpdateReview(ctx context.Context, review *domain.CourseReview) error {
	return r.dbFromCtx(ctx).Save(review).Error
}

func (r *GormCourseRepository) ListReviewsByCourse(ctx context.Context, courseID uuid.UUID) ([]domain.CourseReview, error) {
	var reviews []domain.CourseReview
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND course_id = ?", courseID).Find(&reviews).Error
	return reviews, err
}

// ---------- Course materials ----------

func (r *GormCourseRepository) CreateCourseMaterial(ctx context.Context, material *domain.CourseMaterial) error {
	return r.dbFromCtx(ctx).Create(material).Error
}

func (r *GormCourseRepository) GetCourseMaterialByID(ctx context.Context, id uuid.UUID) (*domain.CourseMaterial, error) {
	var material domain.CourseMaterial
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&material, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &material, nil
}

func (r *GormCourseRepository) ListCourseMaterialsByCourse(ctx context.Context, courseID uuid.UUID) ([]domain.CourseMaterial, error) {
	var materials []domain.CourseMaterial
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND course_id = ?", courseID).Find(&materials).Error
	return materials, err
}

func (r *GormCourseRepository) SoftDeleteCourseMaterial(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.CourseMaterial{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

// ---------- Lesson materials ----------

func (r *GormCourseRepository) CreateLessonMaterial(ctx context.Context, material *domain.LessonMaterial) error {
	return r.dbFromCtx(ctx).Create(material).Error
}

func (r *GormCourseRepository) GetLessonMaterialByID(ctx context.Context, id uuid.UUID) (*domain.LessonMaterial, error) {
	var material domain.LessonMaterial
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&material, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &material, nil
}

func (r *GormCourseRepository) ListLessonMaterialsByLesson(ctx context.Context, lessonID uuid.UUID) ([]domain.LessonMaterial, error) {
	var materials []domain.LessonMaterial
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND lesson_id = ?", lessonID).Find(&materials).Error
	return materials, err
}

func (r *GormCourseRepository) SoftDeleteLessonMaterial(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.LessonMaterial{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

// ---------- Soft-delete cascade ----------
// SoftDeleteCourseCascade soft-deletes ONLY the course, its modules, lessons
// and materials. It NEVER touches enrollments, lesson progress, certificates,
// learner reviews, entitlements or review history: those records must survive
// a course deletion (a course with enrollments cannot be deleted at all —
// the service routes it to archive instead).

func (r *GormCourseRepository) SoftDeleteCourseCascade(ctx context.Context, courseID uuid.UUID) error {
	return r.WithTransaction(ctx, func(ctx context.Context) error {
		tx := r.dbFromCtx(ctx)

		// Soft-delete course materials
		if err := tx.Model(&domain.CourseMaterial{}).Where("course_id = ? AND deleted_at IS NULL", courseID).Update("deleted_at", time.Now()).Error; err != nil {
			return err
		}

		// Get modules for this course
		var moduleIDs []uuid.UUID
		if err := tx.Model(&domain.CourseModule{}).Where("course_id = ? AND deleted_at IS NULL", courseID).Pluck("id", &moduleIDs).Error; err != nil {
			return err
		}
		for _, mID := range moduleIDs {
			if err := r.softDeleteModuleInTx(tx, mID); err != nil {
				return err
			}
		}

		// Soft-delete the course itself. Enrollments, lesson progress,
		// certificates, learner reviews and review history are intentionally
		// left untouched.
		if err := tx.Model(&domain.Course{}).Where("id = ? AND deleted_at IS NULL", courseID).Update("deleted_at", time.Now()).Error; err != nil {
			return err
		}

		return nil
	})
}

func (r *GormCourseRepository) softDeleteModuleInTx(tx *gorm.DB, moduleID uuid.UUID) error {
	// Get lessons for this module
	var lessonIDs []uuid.UUID
	if err := tx.Model(&domain.Lesson{}).Where("module_id = ? AND deleted_at IS NULL", moduleID).Pluck("id", &lessonIDs).Error; err != nil {
		return err
	}
	for _, lID := range lessonIDs {
		if err := tx.Model(&domain.LessonMaterial{}).Where("lesson_id = ? AND deleted_at IS NULL", lID).Update("deleted_at", time.Now()).Error; err != nil {
			return err
		}
		if err := tx.Model(&domain.Lesson{}).Where("id = ? AND deleted_at IS NULL", lID).Update("deleted_at", time.Now()).Error; err != nil {
			return err
		}
	}
	return tx.Model(&domain.CourseModule{}).Where("id = ? AND deleted_at IS NULL", moduleID).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) softDeleteEnrollmentInTx(tx *gorm.DB, enrollmentID uuid.UUID) error {
	// Soft-delete lesson progress for this enrollment
	if err := tx.Model(&domain.LessonProgress{}).Where("enrollment_id = ? AND deleted_at IS NULL", enrollmentID).Update("deleted_at", time.Now()).Error; err != nil {
		return err
	}
	// Soft-delete certificate for this enrollment
	if err := tx.Model(&domain.CourseCertificate{}).Where("enrollment_id = ? AND deleted_at IS NULL", enrollmentID).Update("deleted_at", time.Now()).Error; err != nil {
		return err
	}
	return tx.Model(&domain.Enrollment{}).Where("id = ? AND deleted_at IS NULL", enrollmentID).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) SoftDeleteModuleCascade(ctx context.Context, moduleID uuid.UUID) error {
	return r.WithTransaction(ctx, func(ctx context.Context) error {
		tx := r.dbFromCtx(ctx)
		return r.softDeleteModuleInTx(tx, moduleID)
	})
}

func (r *GormCourseRepository) SoftDeleteEnrollmentCascade(ctx context.Context, enrollmentID uuid.UUID) error {
	return r.WithTransaction(ctx, func(ctx context.Context) error {
		tx := r.dbFromCtx(ctx)
		return r.softDeleteEnrollmentInTx(tx, enrollmentID)
	})
}

// ValidateEducatorInInstitution checks whether the educator (by user ID) has an active
// membership in the given institution. It matches either user_id or educator_id against
// the provided educatorID, since migration 000013 made both columns nullable and backfilled
// user_id from educator_profiles.
func (r *GormCourseRepository) ValidateEducatorInInstitution(ctx context.Context, educatorID, institutionID uuid.UUID) (bool, error) {
	var count int64
	err := r.dbFromCtx(ctx).Table("educator_institution_memberships").
		Where("institution_id = ? AND status = 'active' AND (user_id = ? OR educator_id = ?)", institutionID, educatorID, educatorID).
		Count(&count).Error
	if err != nil {
		return false, err
	}
	return count > 0, nil
}

// HasCourseEntitlement checks if a user has a premium entitlement for a course.
func (r *GormCourseRepository) HasCourseEntitlement(ctx context.Context, courseID, userID uuid.UUID) (bool, error) {
	var count int64
	err := r.dbFromCtx(ctx).Table("course_entitlements").
		Where("course_id = ? AND learner_id = ? AND deleted_at IS NULL AND (revoked_at IS NULL OR revoked_at > ?)", courseID, userID, time.Now()).
		Count(&count).Error
	if err != nil {
		return false, err
	}
	return count > 0, nil
}

// CreateCourseEntitlement creates a new course entitlement.
func (r *GormCourseRepository) CreateCourseEntitlement(ctx context.Context, entitlement *domain.CourseEntitlement) error {
	return r.dbFromCtx(ctx).Create(entitlement).Error
}

// GetCourseEntitlement retrieves an entitlement by course and learner ID.
func (r *GormCourseRepository) GetCourseEntitlement(ctx context.Context, courseID, learnerID uuid.UUID) (*domain.CourseEntitlement, error) {
	var entitlement domain.CourseEntitlement
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND course_id = ? AND learner_id = ?", courseID, learnerID).First(&entitlement).Error
	if err != nil {
		return nil, err
	}
	return &entitlement, nil
}

// ListCourseEntitlements lists entitlements for a course with pagination.
func (r *GormCourseRepository) ListCourseEntitlements(ctx context.Context, courseID uuid.UUID, offset, limit int) ([]domain.CourseEntitlement, int64, error) {
	var entitlements []domain.CourseEntitlement
	var total int64

	query := r.dbFromCtx(ctx).Model(&domain.CourseEntitlement{}).Where("course_id = ? AND deleted_at IS NULL", courseID)

	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if err := query.Offset(offset).Limit(limit).Order("granted_at DESC").Find(&entitlements).Error; err != nil {
		return nil, 0, err
	}
	return entitlements, total, nil
}

// UpdateCourseEntitlement updates an entitlement (e.g., for revocation).
func (r *GormCourseRepository) UpdateCourseEntitlement(ctx context.Context, entitlement *domain.CourseEntitlement) error {
	return r.dbFromCtx(ctx).Save(entitlement).Error
}

// ListPendingReviewCourses returns courses with pending_review status.
func (r *GormCourseRepository) ListPendingReviewCourses(ctx context.Context, offset, limit int) ([]domain.Course, int64, error) {
	var courses []domain.Course
	var total int64

	query := r.dbFromCtx(ctx).Model(&domain.Course{}).
		Where("status = ? AND deleted_at IS NULL", domain.CourseStatusPendingReview)

	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	if err := query.Offset(offset).Limit(limit).
		Order("updated_at DESC").
		Find(&courses).Error; err != nil {
		return nil, 0, err
	}

	return courses, total, nil
}

// UpdateCourseStatusWithReview updates course status and review metadata atomically.
// It only updates if the current status matches expectedStatus.
func (r *GormCourseRepository) UpdateCourseStatusWithReview(ctx context.Context, courseID uuid.UUID, expectedStatus string, newStatus string, reviewedBy uuid.UUID, decision string, feedback string) (*domain.Course, error) {
	var course domain.Course

	err := r.dbFromCtx(ctx).Transaction(func(tx *gorm.DB) error {
		// Lock the row for update
		if err := tx.Set("gorm:query_option", "FOR UPDATE").
			Where("id = ? AND status = ? AND deleted_at IS NULL", courseID, expectedStatus).
			First(&course).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return gorm.ErrRecordNotFound
			}
			return err
		}

		// Update status and review metadata
		updates := map[string]interface{}{
			"status":          newStatus,
			"reviewed_by":     reviewedBy,
			"reviewed_at":     time.Now(),
			"review_decision": decision,
			"review_feedback": feedback,
			"updated_at":      time.Now(),
		}

		if err := tx.Model(&course).Updates(updates).Error; err != nil {
			return err
		}

		// Append an immutable review-history row for this transition in the
		// same transaction, so the status change and its audit record cannot
		// diverge. Actor role is derived from the decision: institution
		// decisions ("institution_approved", ...) are made by institution
		// representatives, all other review decisions by platform admins.
		actorRole := "platform_admin"
		if strings.HasPrefix(decision, "institution_") {
			actorRole = "institution_representative"
		}
		history := &domain.CourseReviewHistory{
			CourseID:       courseID,
			PreviousStatus: expectedStatus,
			NewStatus:      newStatus,
			ActorID:        &reviewedBy,
			ActorRole:      actorRole,
			Decision:       decision,
			Feedback:       feedback,
		}
		if err := tx.Create(history).Error; err != nil {
			return err
		}

		// Refresh the course with updated values
		course.Status = newStatus
		course.ReviewedBy = &reviewedBy
		now := time.Now()
		course.ReviewedAt = &now
		course.ReviewDecision = decision
		course.ReviewFeedback = feedback
		course.UpdatedAt = now

		return nil
	})

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, gorm.ErrRecordNotFound
		}
		return nil, err
	}

	return &course, nil
}

// ---------- Course review history (append-only) ----------

func (r *GormCourseRepository) CreateReviewHistory(ctx context.Context, history *domain.CourseReviewHistory) error {
	return r.dbFromCtx(ctx).Create(history).Error
}

func (r *GormCourseRepository) ListReviewHistoryByCourse(ctx context.Context, courseID uuid.UUID) ([]domain.CourseReviewHistory, error) {
	var history []domain.CourseReviewHistory
	err := r.dbFromCtx(ctx).Where("course_id = ?", courseID).Order("created_at ASC, id ASC").Find(&history).Error
	return history, err
}

// ListCompletedLessonIDs returns the IDs of completed lessons for an enrollment
// in a single query.
func (r *GormCourseRepository) ListCompletedLessonIDs(ctx context.Context, enrollmentID uuid.UUID) ([]uuid.UUID, error) {
	var lessonIDs []uuid.UUID
	err := r.dbFromCtx(ctx).Model(&domain.LessonProgress{}).
		Where("enrollment_id = ? AND is_completed = ? AND deleted_at IS NULL", enrollmentID, true).
		Pluck("lesson_id", &lessonIDs).Error
	return lessonIDs, err
}

// IsPlatformAdmin mirrors middleware.RequireAdmin's database check: an active
// row in user_roles joining a role named 'admin' (case-insensitive).
// It cannot reproduce RequireAdmin's admin@adadiko.com email bypass because
// the service layer has no access to the JWT email claim; that bypass only
// applies at the HTTP middleware layer.
func (r *GormCourseRepository) IsPlatformAdmin(ctx context.Context, userID uuid.UUID) (bool, error) {
	var count int64
	err := r.dbFromCtx(ctx).Table("user_roles").
		Joins("JOIN roles ON roles.id = user_roles.role_id").
		Where("user_roles.user_id = ? AND LOWER(roles.name) = 'admin'", userID).
		Count(&count).Error
	if err != nil {
		return false, err
	}
	return count > 0, nil
}

// HasInstitutionRole checks if a user has a specific role (by slug) within an institution.
// This delegates to the institution repository's logic but is exposed here for the course service.
func (r *GormCourseRepository) HasInstitutionRole(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID, roleSlug string) (bool, error) {
	var count int64
	err := r.dbFromCtx(ctx).Table("institution_roles ir").
		Joins("JOIN educator_membership_roles emr ON emr.institution_role_id = ir.id AND emr.institution_id = ir.institution_id").
		Joins("JOIN educator_institution_memberships eim ON eim.id = emr.membership_id AND eim.institution_id = emr.institution_id").
		Where("ir.institution_id = ? AND ir.slug = ? AND (eim.user_id = ? OR eim.educator_id IN (SELECT id FROM educator_profiles WHERE user_id = ?))", institutionID, roleSlug, userID, userID).
		Where("eim.status = 'active'").
		Count(&count).Error
	if err != nil {
		return false, err
	}
	return count > 0, nil
}

// ListInstitutionPendingReviewCourses returns courses with institution_pending_review status for a specific institution.
func (r *GormCourseRepository) ListInstitutionPendingReviewCourses(ctx context.Context, institutionID uuid.UUID, offset, limit int) ([]domain.Course, int64, error) {
	var courses []domain.Course
	var total int64

	query := r.dbFromCtx(ctx).Model(&domain.Course{}).
		Where("status = ? AND deleted_at IS NULL AND institution_id = ?", domain.CourseStatusInstitutionPendingReview, institutionID)

	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	if err := query.Offset(offset).Limit(limit).
		Order("updated_at DESC").
		Find(&courses).Error; err != nil {
		return nil, 0, err
	}

	return courses, total, nil
}

// ---------- Course versions (P3) ----------

func (r *GormCourseRepository) CreateCourseVersion(ctx context.Context, version *domain.CourseVersion) error {
	return r.dbFromCtx(ctx).Create(version).Error
}

func (r *GormCourseRepository) GetCourseVersionByID(ctx context.Context, id uuid.UUID) (*domain.CourseVersion, error) {
	var version domain.CourseVersion
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&version, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &version, nil
}

func (r *GormCourseRepository) GetPublishedCourseVersion(ctx context.Context, courseID uuid.UUID) (*domain.CourseVersion, error) {
	var version domain.CourseVersion
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND course_id = ? AND status = ?", courseID, domain.VersionStatusPublished).First(&version).Error
	if err != nil {
		return nil, err
	}
	return &version, nil
}

func (r *GormCourseRepository) GetCurrentCourseVersion(ctx context.Context, courseID uuid.UUID) (*domain.CourseVersion, error) {
	var course domain.Course
	if err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&course, "id = ?", courseID).Error; err != nil {
		return nil, err
	}
	if course.CurrentVersionID == nil {
		return nil, gorm.ErrRecordNotFound
	}
	return r.GetCourseVersionByID(ctx, *course.CurrentVersionID)
}

func (r *GormCourseRepository) ListCourseVersions(ctx context.Context, courseID uuid.UUID) ([]domain.CourseVersion, error) {
	var versions []domain.CourseVersion
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND course_id = ?", courseID).Order("version_number ASC").Find(&versions).Error
	return versions, err
}

func (r *GormCourseRepository) UpdateCourseVersion(ctx context.Context, version *domain.CourseVersion) error {
	return r.dbFromCtx(ctx).Save(version).Error
}

func (r *GormCourseRepository) CreateCourseVersionModule(ctx context.Context, module *domain.CourseVersionModule) error {
	return r.dbFromCtx(ctx).Create(module).Error
}

func (r *GormCourseRepository) CreateCourseVersionLesson(ctx context.Context, lesson *domain.CourseVersionLesson) error {
	return r.dbFromCtx(ctx).Create(lesson).Error
}

func (r *GormCourseRepository) CreateCourseVersionMaterial(ctx context.Context, material *domain.CourseVersionMaterial) error {
	return r.dbFromCtx(ctx).Create(material).Error
}

func (r *GormCourseRepository) CreateCourseVersionLessonMaterial(ctx context.Context, material *domain.CourseVersionLessonMaterial) error {
	return r.dbFromCtx(ctx).Create(material).Error
}

func (r *GormCourseRepository) ListCourseVersionModules(ctx context.Context, versionID uuid.UUID) ([]domain.CourseVersionModule, error) {
	var modules []domain.CourseVersionModule
	err := r.dbFromCtx(ctx).Where("course_version_id = ?", versionID).Order("order_index ASC").Find(&modules).Error
	return modules, err
}

func (r *GormCourseRepository) ListCourseVersionLessons(ctx context.Context, versionModuleID uuid.UUID) ([]domain.CourseVersionLesson, error) {
	var lessons []domain.CourseVersionLesson
	err := r.dbFromCtx(ctx).Where("course_version_module_id = ?", versionModuleID).Order("order_index ASC").Find(&lessons).Error
	return lessons, err
}

// SnapshotCourseContent copies a course's legacy working-copy content into
// a version. Callers only invoke it for a freshly created version.
func (r *GormCourseRepository) SnapshotCourseContent(ctx context.Context, courseID, versionID uuid.UUID) error {
	db := r.dbFromCtx(ctx)
	modules, err := r.ListModulesByCourse(ctx, courseID)
	if err != nil {
		return err
	}
	for _, m := range modules {
		vm := &domain.CourseVersionModule{CourseVersionID: versionID, SourceModuleID: &m.ID, Title: m.Title, Description: m.Description, OrderIndex: m.OrderIndex}
		if err := db.Create(vm).Error; err != nil {
			return err
		}
		lessons, err := r.ListLessonsByModule(ctx, m.ID)
		if err != nil {
			return err
		}
		for _, l := range lessons {
			vl := &domain.CourseVersionLesson{CourseVersionModuleID: vm.ID, SourceLessonID: &l.ID, Title: l.Title, Content: l.Content, VideoURL: l.VideoURL, DurationMin: l.DurationMin, OrderIndex: l.OrderIndex, IsPreview: l.IsPreview}
			if err := db.Create(vl).Error; err != nil {
				return err
			}
			lmats, err := r.ListLessonMaterialsByLesson(ctx, l.ID)
			if err != nil {
				return err
			}
			for _, lm := range lmats {
				if err := db.Create(&domain.CourseVersionLessonMaterial{CourseVersionLessonID: vl.ID, SourceMaterialID: &lm.ID, Title: lm.Title, FileURL: lm.FileURL, StorageKey: lm.StorageKey, StorageDriver: lm.StorageDriver, Checksum: lm.Checksum, FileType: lm.FileType, FileSize: lm.FileSize}).Error; err != nil {
					return err
				}
			}
		}
	}
	mats, err := r.ListCourseMaterialsByCourse(ctx, courseID)
	if err != nil {
		return err
	}
	for _, cm := range mats {
		if err := db.Create(&domain.CourseVersionMaterial{CourseVersionID: versionID, SourceMaterialID: &cm.ID, Title: cm.Title, FileURL: cm.FileURL, StorageKey: cm.StorageKey, StorageDriver: cm.StorageDriver, Checksum: cm.Checksum, FileType: cm.FileType, FileSize: cm.FileSize}).Error; err != nil {
			return err
		}
	}
	return nil
}

// ReplaceCourseVersionContent deletes a version's existing content and
// re-snapshots it from the legacy working copy.
func (r *GormCourseRepository) ReplaceCourseVersionContent(ctx context.Context, courseID, versionID uuid.UUID) error {
	db := r.dbFromCtx(ctx)
	if err := db.Where("course_version_id = ?", versionID).Delete(&domain.CourseVersionMaterial{}).Error; err != nil {
		return err
	}
	var moduleIDs []uuid.UUID
	if err := db.Model(&domain.CourseVersionModule{}).Where("course_version_id = ?", versionID).Pluck("id", &moduleIDs).Error; err != nil {
		return err
	}
	for _, mID := range moduleIDs {
		var lessonIDs []uuid.UUID
		if err := db.Model(&domain.CourseVersionLesson{}).Where("course_version_module_id = ?", mID).Pluck("id", &lessonIDs).Error; err != nil {
			return err
		}
		for _, lID := range lessonIDs {
			if err := db.Where("course_version_lesson_id = ?", lID).Delete(&domain.CourseVersionLessonMaterial{}).Error; err != nil {
				return err
			}
		}
		if err := db.Where("course_version_module_id = ?", mID).Delete(&domain.CourseVersionLesson{}).Error; err != nil {
			return err
		}
	}
	if err := db.Where("course_version_id = ?", versionID).Delete(&domain.CourseVersionModule{}).Error; err != nil {
		return err
	}
	return r.SnapshotCourseContent(ctx, courseID, versionID)
}

// CloneCourseVersionContent copies a source version's version-scoped
// content into a target version, and repopulates the legacy working-copy
// tables from the source version so the new draft is editable through the
// existing module/lesson APIs. The source version is never modified.
// Legacy working-copy rows are replaced: existing legacy modules/lessons
// for the course are soft-deleted first, because the new draft version is
// the course's new working copy.
func (r *GormCourseRepository) CloneCourseVersionContent(ctx context.Context, sourceVersionID, targetVersionID uuid.UUID) error {
	db := r.dbFromCtx(ctx)
	target, err := r.GetCourseVersionByID(ctx, targetVersionID)
	if err != nil {
		return err
	}
	// Replace the legacy working copy with the source version's content.
	// Soft-delete only modules/lessons/materials here (never the course
	// row itself, and never enrollments / progress / certificates /
	// reviews / review history), using the caller's transaction.
	now := time.Now()
	if err := db.Model(&domain.CourseMaterial{}).Where("course_id = ? AND deleted_at IS NULL", target.CourseID).Update("deleted_at", now).Error; err != nil {
		return err
	}
	var legacyModuleIDs []uuid.UUID
	if err := db.Model(&domain.CourseModule{}).Where("course_id = ? AND deleted_at IS NULL", target.CourseID).Pluck("id", &legacyModuleIDs).Error; err != nil {
		return err
	}
	for _, mID := range legacyModuleIDs {
		var legacyLessonIDs []uuid.UUID
		if err := db.Model(&domain.Lesson{}).Where("module_id = ? AND deleted_at IS NULL", mID).Pluck("id", &legacyLessonIDs).Error; err != nil {
			return err
		}
		for _, lID := range legacyLessonIDs {
			if err := db.Model(&domain.LessonMaterial{}).Where("lesson_id = ? AND deleted_at IS NULL", lID).Update("deleted_at", now).Error; err != nil {
				return err
			}
			if err := db.Model(&domain.Lesson{}).Where("id = ?", lID).Update("deleted_at", now).Error; err != nil {
				return err
			}
		}
		if err := db.Model(&domain.CourseModule{}).Where("id = ?", mID).Update("deleted_at", now).Error; err != nil {
			return err
		}
	}
	sourceModules, err := r.ListCourseVersionModules(ctx, sourceVersionID)
	if err != nil {
		return err
	}
	for _, sm := range sourceModules {
		vm := &domain.CourseVersionModule{CourseVersionID: targetVersionID, SourceModuleID: sm.SourceModuleID, Title: sm.Title, Description: sm.Description, OrderIndex: sm.OrderIndex}
		if err := db.Create(vm).Error; err != nil {
			return err
		}
		legacyModule := &domain.CourseModule{CourseID: target.CourseID, Title: sm.Title, Description: sm.Description, OrderIndex: sm.OrderIndex}
		if err := db.Create(legacyModule).Error; err != nil {
			return err
		}
		sourceLessons, err := r.ListCourseVersionLessons(ctx, sm.ID)
		if err != nil {
			return err
		}
		for _, sl := range sourceLessons {
			vl := &domain.CourseVersionLesson{CourseVersionModuleID: vm.ID, SourceLessonID: sl.SourceLessonID, Title: sl.Title, Content: sl.Content, VideoURL: sl.VideoURL, DurationMin: sl.DurationMin, OrderIndex: sl.OrderIndex, IsPreview: sl.IsPreview}
			if err := db.Create(vl).Error; err != nil {
				return err
			}
			legacyLesson := &domain.Lesson{ModuleID: legacyModule.ID, Title: sl.Title, Content: sl.Content, VideoURL: sl.VideoURL, DurationMin: sl.DurationMin, OrderIndex: sl.OrderIndex, IsPreview: sl.IsPreview}
			if err := db.Create(legacyLesson).Error; err != nil {
				return err
			}
			var sourceLessonMats []domain.CourseVersionLessonMaterial
			if err := db.Where("course_version_lesson_id = ?", sl.ID).Find(&sourceLessonMats).Error; err != nil {
				return err
			}
			for _, slm := range sourceLessonMats {
				if err := db.Create(&domain.CourseVersionLessonMaterial{CourseVersionLessonID: vl.ID, SourceMaterialID: slm.SourceMaterialID, Title: slm.Title, FileURL: slm.FileURL, StorageKey: slm.StorageKey, StorageDriver: slm.StorageDriver, Checksum: slm.Checksum, FileType: slm.FileType, FileSize: slm.FileSize}).Error; err != nil {
					return err
				}
				if err := db.Create(&domain.LessonMaterial{LessonID: legacyLesson.ID, Title: slm.Title, FileURL: slm.FileURL, StorageKey: slm.StorageKey, StorageDriver: slm.StorageDriver, Checksum: slm.Checksum, FileType: slm.FileType, FileSize: slm.FileSize, UploadStatus: domain.UploadStatusConfirmed}).Error; err != nil {
					return err
				}
			}
		}
	}
	var sourceMats []domain.CourseVersionMaterial
	if err := db.Where("course_version_id = ?", sourceVersionID).Find(&sourceMats).Error; err != nil {
		return err
	}
	for _, smat := range sourceMats {
		if err := db.Create(&domain.CourseVersionMaterial{CourseVersionID: targetVersionID, SourceMaterialID: smat.SourceMaterialID, Title: smat.Title, FileURL: smat.FileURL, StorageKey: smat.StorageKey, StorageDriver: smat.StorageDriver, Checksum: smat.Checksum, FileType: smat.FileType, FileSize: smat.FileSize}).Error; err != nil {
			return err
		}
		if err := db.Create(&domain.CourseMaterial{CourseID: target.CourseID, Title: smat.Title, FileURL: smat.FileURL, StorageKey: smat.StorageKey, StorageDriver: smat.StorageDriver, Checksum: smat.Checksum, FileType: smat.FileType, FileSize: smat.FileSize, UploadStatus: domain.UploadStatusConfirmed}).Error; err != nil {
			return err
		}
	}
	return nil
}

// ---------- Storage uploads (P2) ----------

func (r *GormCourseRepository) CreateStorageUpload(ctx context.Context, upload *domain.StorageUpload) error {
	return r.dbFromCtx(ctx).Create(upload).Error
}

func (r *GormCourseRepository) GetStorageUploadByKey(ctx context.Context, storageKey string) (*domain.StorageUpload, error) {
	var upload domain.StorageUpload
	err := r.dbFromCtx(ctx).Where("storage_key = ?", storageKey).First(&upload).Error
	if err != nil {
		return nil, err
	}
	return &upload, nil
}

func (r *GormCourseRepository) UpdateStorageUpload(ctx context.Context, upload *domain.StorageUpload) error {
	return r.dbFromCtx(ctx).Save(upload).Error
}

func (r *GormCourseRepository) ListPendingStorageUploadsOlderThan(ctx context.Context, olderThan time.Time) ([]domain.StorageUpload, error) {
	var uploads []domain.StorageUpload
	err := r.dbFromCtx(ctx).Where("status = ? AND created_at < ?", domain.UploadStatusPending, olderThan).Find(&uploads).Error
	return uploads, err
}

func (r *GormCourseRepository) DeleteStorageUpload(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Delete(&domain.StorageUpload{}, "id = ?", id).Error
}

// ---------- Educator analytics ----------

// GetEducatorAnalytics aggregates real enrollment data across all courses
// owned by the educator. Counts come straight from the enrollments table;
// soft-deleted courses and enrollments are excluded. There is no revenue
// figure because no payment provider is integrated.
func (r *GormCourseRepository) GetEducatorAnalytics(ctx context.Context, educatorID uuid.UUID) (*domain.EducatorAnalytics, error) {
	db := r.dbFromCtx(ctx)
	analytics := &domain.EducatorAnalytics{
		Courses:         []domain.EducatorCourseAnalytics{},
		EnrollmentTrend: []domain.EducatorTrendPoint{},
	}

	// Per-course enrollment breakdown (includes courses with zero
	// enrollments so the educator sees their full catalogue).
	type courseRow struct {
		CourseID             uuid.UUID `gorm:"column:course_id"`
		Title                string    `gorm:"column:title"`
		Status               string    `gorm:"column:status"`
		Price                *float64  `gorm:"column:price"`
		Currency             string    `gorm:"column:currency"`
		ActiveEnrollments    int       `gorm:"column:active_enrollments"`
		CompletedEnrollments int       `gorm:"column:completed_enrollments"`
		WithdrawnEnrollments int       `gorm:"column:withdrawn_enrollments"`
		TotalEnrollments     int       `gorm:"column:total_enrollments"`
	}
	var rows []courseRow
	err := db.Raw(`
		SELECT c.id AS course_id,
		       c.title AS title,
		       c.status AS status,
		       c.price AS price,
		       c.currency AS currency,
		       COUNT(e.id) FILTER (WHERE e.status = 'active')     AS active_enrollments,
		       COUNT(e.id) FILTER (WHERE e.status = 'completed')  AS completed_enrollments,
		       COUNT(e.id) FILTER (WHERE e.status IN ('withdrawn','cancelled','refunded')) AS withdrawn_enrollments,
		       COUNT(e.id)                                        AS total_enrollments
		FROM courses c
		LEFT JOIN enrollments e ON e.course_id = c.id AND e.deleted_at IS NULL
		WHERE c.educator_id = ? AND c.deleted_at IS NULL
		GROUP BY c.id, c.title, c.status, c.price, c.currency
		ORDER BY c.updated_at DESC`, educatorID).Scan(&rows).Error
	if err != nil {
		return nil, err
	}

	for _, row := range rows {
		analytics.Courses = append(analytics.Courses, domain.EducatorCourseAnalytics{
			CourseID:             row.CourseID,
			Title:                row.Title,
			Status:               row.Status,
			Price:                row.Price,
			Currency:             row.Currency,
			ActiveEnrollments:    row.ActiveEnrollments,
			CompletedEnrollments: row.CompletedEnrollments,
			WithdrawnEnrollments: row.WithdrawnEnrollments,
			TotalEnrollments:     row.TotalEnrollments,
		})
		analytics.TotalCourses++
		switch row.Status {
		case domain.CourseStatusPublished:
			analytics.PublishedCourses++
		case domain.CourseStatusDraft:
			analytics.DraftCourses++
		}
	}

	// Headline totals + unique learners, straight from enrollments.
	type totalsRow struct {
		ActiveEnrollments    int `gorm:"column:active_enrollments"`
		CompletedEnrollments int `gorm:"column:completed_enrollments"`
		WithdrawnEnrollments int `gorm:"column:withdrawn_enrollments"`
		UniqueLearners       int `gorm:"column:unique_learners"`
	}
	var totals totalsRow
	err = db.Raw(`
		SELECT COUNT(*) FILTER (WHERE e.status = 'active')    AS active_enrollments,
		       COUNT(*) FILTER (WHERE e.status = 'completed') AS completed_enrollments,
		       COUNT(*) FILTER (WHERE e.status IN ('withdrawn','cancelled','refunded')) AS withdrawn_enrollments,
		       COUNT(DISTINCT e.learner_id)                  AS unique_learners
		FROM enrollments e
		JOIN courses c ON c.id = e.course_id
		WHERE c.educator_id = ? AND c.deleted_at IS NULL AND e.deleted_at IS NULL`,
		educatorID).Scan(&totals).Error
	if err != nil {
		return nil, err
	}
	analytics.ActiveEnrollments = totals.ActiveEnrollments
	analytics.CompletedEnrollments = totals.CompletedEnrollments
	analytics.WithdrawnEnrollments = totals.WithdrawnEnrollments
	analytics.UniqueLearners = totals.UniqueLearners

	// Weekly enrollment trend for the last 12 weeks (enrolled_at buckets).
	type trendRow struct {
		WeekStart   string `gorm:"column:week_start"`
		Enrollments int    `gorm:"column:enrollments"`
	}
	var trendRows []trendRow
	err = db.Raw(`
		SELECT to_char(date_trunc('week', e.enrolled_at), 'YYYY-MM-DD') AS week_start,
		       COUNT(*) AS enrollments
		FROM enrollments e
		JOIN courses c ON c.id = e.course_id
		WHERE c.educator_id = ? AND c.deleted_at IS NULL AND e.deleted_at IS NULL
		  AND e.enrolled_at >= date_trunc('week', now()) - interval '11 weeks'
		GROUP BY 1
		ORDER BY 1`, educatorID).Scan(&trendRows).Error
	if err != nil {
		return nil, err
	}

	// Fill every week in the window so the chart has no gaps.
	byWeek := make(map[string]int, len(trendRows))
	for _, row := range trendRows {
		byWeek[row.WeekStart] = row.Enrollments
	}
	// Monday of the current week (Postgres date_trunc('week') is Monday).
	now := time.Now().UTC()
	today := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC)
	daysSinceMonday := (int(today.Weekday()) + 6) % 7
	thisMonday := today.AddDate(0, 0, -daysSinceMonday)
	for i := 11; i >= 0; i-- {
		weekStart := thisMonday.AddDate(0, 0, -i*7).Format("2006-01-02")
		analytics.EnrollmentTrend = append(analytics.EnrollmentTrend, domain.EducatorTrendPoint{
			WeekStart:   weekStart,
			Enrollments: byWeek[weekStart],
		})
	}

	return analytics, nil
}
