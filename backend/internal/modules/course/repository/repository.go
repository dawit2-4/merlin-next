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
	// Join with users (educators) and institutions to get names; the
	// subquery counts current students (active + completed enrollments).
	err := r.dbFromCtx(ctx).
		Table("courses c").
		Select("c.*, u.full_name as educator_name, i.name as institution_name, "+
			"(SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.deleted_at IS NULL AND e.status IN ('active', 'completed')) AS students_count").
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
		Select("c.*, u.full_name as educator_name, i.name as institution_name, "+
			"(SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.deleted_at IS NULL AND e.status IN ('active', 'completed')) AS students_count").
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

// ListCourseStudents returns a course's enrolled learners with display
// names in a single query (enrollments LEFT JOIN users), oldest
// enrollment first. Email/phone are deliberately not selected.
func (r *GormCourseRepository) ListCourseStudents(ctx context.Context, courseID uuid.UUID) ([]domain.CourseStudent, error) {
	var students []domain.CourseStudent
	err := r.dbFromCtx(ctx).
		Table("enrollments e").
		Select("e.id AS enrollment_id, e.learner_id AS learner_id, "+
			"COALESCE(u.full_name, '') AS learner_name, e.status AS status, "+
			"e.enrolled_at AS enrolled_at, e.completed_at AS completed_at, "+
			"e.progress AS progress").
		Joins("LEFT JOIN users u ON u.id = e.learner_id").
		Where("e.deleted_at IS NULL AND e.course_id = ?", courseID).
		Order("e.enrolled_at ASC, e.created_at ASC, e.id ASC").
		Scan(&students).Error
	if students == nil {
		students = []domain.CourseStudent{}
	}
	return students, err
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

// ListReviewsByUser returns the learner's own reviews with course titles
// in a single query, newest first.
func (r *GormCourseRepository) ListReviewsByUser(ctx context.Context, userID uuid.UUID) ([]domain.UserCourseReview, error) {
	var reviews []domain.UserCourseReview
	err := r.dbFromCtx(ctx).
		Table("course_reviews r").
		Select("r.id AS id, r.course_id AS course_id, COALESCE(c.title, '') AS course_title, "+
			"r.rating AS rating, r.title AS title, r.comment AS comment, "+
			"r.created_at AS created_at, r.updated_at AS updated_at").
		Joins("LEFT JOIN courses c ON c.id = r.course_id").
		Where("r.deleted_at IS NULL AND r.user_id = ?", userID).
		Order("r.created_at DESC, r.id DESC").
		Scan(&reviews).Error
	if reviews == nil {
		reviews = []domain.UserCourseReview{}
	}
	return reviews, err
}

// GetCourseTitles returns course titles by ID in a single query.
func (r *GormCourseRepository) GetCourseTitles(ctx context.Context, courseIDs []uuid.UUID) (map[uuid.UUID]string, error) {
	titles := make(map[uuid.UUID]string, len(courseIDs))
	if len(courseIDs) == 0 {
		return titles, nil
	}
	type row struct {
		ID    uuid.UUID
		Title string
	}
	var rows []row
	err := r.dbFromCtx(ctx).
		Table("courses").
		Select("id, title").
		Where("deleted_at IS NULL AND id IN ?", courseIDs).
		Scan(&rows).Error
	if err != nil {
		return nil, err
	}
	for _, r := range rows {
		titles[r.ID] = r.Title
	}
	return titles, nil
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

// ============================================================================
// Academic Years
// ============================================================================

func (r *GormCourseRepository) CreateAcademicYear(ctx context.Context, year *domain.AcademicYear) error {
	return r.dbFromCtx(ctx).Create(year).Error
}

func (r *GormCourseRepository) GetAcademicYearByID(ctx context.Context, id uuid.UUID) (*domain.AcademicYear, error) {
	var year domain.AcademicYear
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&year, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &year, nil
}

func (r *GormCourseRepository) GetCurrentAcademicYear(ctx context.Context) (*domain.AcademicYear, error) {
	var year domain.AcademicYear
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND is_current = TRUE").First(&year).Error
	if err != nil {
		return nil, err
	}
	return &year, nil
}

func (r *GormCourseRepository) UpdateAcademicYear(ctx context.Context, year *domain.AcademicYear) error {
	return r.dbFromCtx(ctx).Save(year).Error
}

func (r *GormCourseRepository) SoftDeleteAcademicYear(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.AcademicYear{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListAcademicYears(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.AcademicYear, int64, error) {
	var years []domain.AcademicYear
	var total int64

	q := r.dbFromCtx(ctx).Model(&domain.AcademicYear{}).Where("deleted_at IS NULL")
	for k, v := range filters {
		switch k {
		case "status":
			q = q.Where("status = ?", v)
		case "is_current":
			if v.(bool) {
				q = q.Where("is_current = TRUE")
			}
		case "search":
			searchPattern := "%" + v.(string) + "%"
			q = q.Where("LOWER(name) LIKE LOWER(?)", searchPattern)
		default:
			q = q.Where(k+" = ?", v)
		}
	}

	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if err := q.Offset(offset).Limit(limit).Order("start_date DESC").Find(&years).Error; err != nil {
		return nil, 0, err
	}
	return years, total, nil
}

// ============================================================================
// Academic Terms
// ============================================================================

func (r *GormCourseRepository) CreateAcademicTerm(ctx context.Context, term *domain.AcademicTerm) error {
	return r.dbFromCtx(ctx).Create(term).Error
}

func (r *GormCourseRepository) GetAcademicTermByID(ctx context.Context, id uuid.UUID) (*domain.AcademicTerm, error) {
	var term domain.AcademicTerm
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&term, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &term, nil
}

func (r *GormCourseRepository) UpdateAcademicTerm(ctx context.Context, term *domain.AcademicTerm) error {
	return r.dbFromCtx(ctx).Save(term).Error
}

func (r *GormCourseRepository) SoftDeleteAcademicTerm(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.AcademicTerm{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListAcademicTermsByAcademicYear(ctx context.Context, academicYearID uuid.UUID) ([]domain.AcademicTerm, error) {
	var terms []domain.AcademicTerm
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND academic_year_id = ?", academicYearID).Order("sequence_number ASC").Find(&terms).Error
	return terms, err
}

// ============================================================================
// Learner Academic Enrollments
// ============================================================================

func (r *GormCourseRepository) CreateLearnerAcademicEnrollment(ctx context.Context, enrollment *domain.LearnerAcademicEnrollment) error {
	return r.dbFromCtx(ctx).Create(enrollment).Error
}

func (r *GormCourseRepository) GetLearnerAcademicEnrollmentByID(ctx context.Context, id uuid.UUID) (*domain.LearnerAcademicEnrollment, error) {
	var enrollment domain.LearnerAcademicEnrollment
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&enrollment, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &enrollment, nil
}

func (r *GormCourseRepository) GetLearnerAcademicEnrollmentByLearnerAndYear(ctx context.Context, learnerID, academicYearID uuid.UUID) (*domain.LearnerAcademicEnrollment, error) {
	var enrollment domain.LearnerAcademicEnrollment
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND learner_id = ? AND academic_year_id = ?", learnerID, academicYearID).First(&enrollment).Error
	if err != nil {
		return nil, err
	}
	return &enrollment, nil
}

func (r *GormCourseRepository) UpdateLearnerAcademicEnrollment(ctx context.Context, enrollment *domain.LearnerAcademicEnrollment) error {
	return r.dbFromCtx(ctx).Save(enrollment).Error
}

func (r *GormCourseRepository) SoftDeleteLearnerAcademicEnrollment(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.LearnerAcademicEnrollment{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListLearnerAcademicEnrollments(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.LearnerAcademicEnrollment, int64, error) {
	var enrollments []domain.LearnerAcademicEnrollment
	var total int64

	q := r.dbFromCtx(ctx).Model(&domain.LearnerAcademicEnrollment{}).Where("deleted_at IS NULL")
	for k, v := range filters {
		switch k {
		case "learner_id":
			q = q.Where("learner_id = ?", v)
		case "academic_year_id":
			q = q.Where("academic_year_id = ?", v)
		case "program_id":
			q = q.Where("program_id = ?", v)
		case "academic_grade_level_id":
			q = q.Where("academic_grade_level_id = ?", v)
		case "status":
			q = q.Where("status = ?", v)
		default:
			q = q.Where(k+" = ?", v)
		}
	}

	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if err := q.Offset(offset).Limit(limit).Order("created_at DESC").Find(&enrollments).Error; err != nil {
		return nil, 0, err
	}
	return enrollments, total, nil
}

func (r *GormCourseRepository) ListLearnerAcademicEnrollmentsByLearner(ctx context.Context, learnerID uuid.UUID) ([]domain.LearnerAcademicEnrollment, error) {
	var enrollments []domain.LearnerAcademicEnrollment
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND learner_id = ?", learnerID).Order("created_at DESC").Find(&enrollments).Error
	return enrollments, err
}

func (r *GormCourseRepository) PromoteLearnerAcademicEnrollment(ctx context.Context, enrollmentID uuid.UUID, promotedToGradeLevelID uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.LearnerAcademicEnrollment{}).
		Where("id = ? AND deleted_at IS NULL", enrollmentID).
		Updates(map[string]interface{}{
			"status":     domain.LearnerAcademicEnrollmentStatusPromoted,
			"updated_at": time.Now(),
		}).Error
}

// ============================================================================
// Academic Course Enrollments
// ============================================================================

func (r *GormCourseRepository) CreateAcademicCourseEnrollment(ctx context.Context, enrollment *domain.AcademicCourseEnrollment) error {
	return r.dbFromCtx(ctx).Create(enrollment).Error
}

func (r *GormCourseRepository) GetAcademicCourseEnrollmentByID(ctx context.Context, id uuid.UUID) (*domain.AcademicCourseEnrollment, error) {
	var enrollment domain.AcademicCourseEnrollment
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&enrollment, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &enrollment, nil
}

func (r *GormCourseRepository) GetAcademicCourseEnrollmentByLearnerEnrollmentAndCourse(ctx context.Context, learnerAcademicEnrollmentID, courseID uuid.UUID) (*domain.AcademicCourseEnrollment, error) {
	var enrollment domain.AcademicCourseEnrollment
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND learner_academic_enrollment_id = ? AND course_id = ?", learnerAcademicEnrollmentID, courseID).First(&enrollment).Error
	if err != nil {
		return nil, err
	}
	return &enrollment, nil
}

func (r *GormCourseRepository) UpdateAcademicCourseEnrollment(ctx context.Context, enrollment *domain.AcademicCourseEnrollment) error {
	return r.dbFromCtx(ctx).Save(enrollment).Error
}

func (r *GormCourseRepository) SoftDeleteAcademicCourseEnrollment(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.AcademicCourseEnrollment{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListAcademicCourseEnrollments(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.AcademicCourseEnrollment, int64, error) {
	var enrollments []domain.AcademicCourseEnrollment
	var total int64

	q := r.dbFromCtx(ctx).Model(&domain.AcademicCourseEnrollment{}).Where("deleted_at IS NULL")
	for k, v := range filters {
		switch k {
		case "learner_academic_enrollment_id":
			q = q.Where("learner_academic_enrollment_id = ?", v)
		case "course_id":
			q = q.Where("course_id = ?", v)
		case "course_version_id":
			q = q.Where("course_version_id = ?", v)
		case "status":
			q = q.Where("status = ?", v)
		default:
			q = q.Where(k+" = ?", v)
		}
	}

	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if err := q.Offset(offset).Limit(limit).Order("enrolled_at DESC").Find(&enrollments).Error; err != nil {
		return nil, 0, err
	}
	return enrollments, total, nil
}

func (r *GormCourseRepository) ListAcademicCourseEnrollmentsByLearnerEnrollment(ctx context.Context, learnerAcademicEnrollmentID uuid.UUID) ([]domain.AcademicCourseEnrollment, error) {
	var enrollments []domain.AcademicCourseEnrollment
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND learner_academic_enrollment_id = ?", learnerAcademicEnrollmentID).Order("enrolled_at DESC").Find(&enrollments).Error
	return enrollments, err
}

func (r *GormCourseRepository) GetPublishedAcademicCourseVersion(ctx context.Context, courseID uuid.UUID) (*domain.AcademicCourseVersion, error) {
	var version domain.AcademicCourseVersion
	err := r.dbFromCtx(ctx).
		Where("course_id = ? AND status = ? AND deleted_at IS NULL", courseID, domain.AcademicCourseVersionStatusPublished).
		First(&version).Error
	if err != nil {
		return nil, err
	}
	return &version, nil
}

// ============================================================================
// Academic Subjects
// ============================================================================

func (r *GormCourseRepository) CreateAcademicSubject(ctx context.Context, subject *domain.AcademicSubject) error {
	return r.dbFromCtx(ctx).Create(subject).Error
}

func (r *GormCourseRepository) GetAcademicSubjectByID(ctx context.Context, id uuid.UUID) (*domain.AcademicSubject, error) {
	var subject domain.AcademicSubject
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&subject, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &subject, nil
}

func (r *GormCourseRepository) GetAcademicSubjectByCode(ctx context.Context, code string) (*domain.AcademicSubject, error) {
	var subject domain.AcademicSubject
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND LOWER(code) = LOWER(?)", code).First(&subject).Error
	if err != nil {
		return nil, err
	}
	return &subject, nil
}

func (r *GormCourseRepository) UpdateAcademicSubject(ctx context.Context, subject *domain.AcademicSubject) error {
	return r.dbFromCtx(ctx).Save(subject).Error
}

func (r *GormCourseRepository) SoftDeleteAcademicSubject(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.AcademicSubject{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListAcademicSubjects(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.AcademicSubject, int64, error) {
	var subjects []domain.AcademicSubject
	var total int64

	q := r.dbFromCtx(ctx).Model(&domain.AcademicSubject{}).Where("deleted_at IS NULL")
	for k, v := range filters {
		switch k {
		case "status":
			q = q.Where("status = ?", v)
		case "search":
			searchPattern := "%" + v.(string) + "%"
			q = q.Where("(LOWER(name) LIKE LOWER(?) OR LOWER(code) LIKE LOWER(?))", searchPattern, searchPattern)
		default:
			q = q.Where(k+" = ?", v)
		}
	}

	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if err := q.Offset(offset).Limit(limit).Order("display_order ASC, name ASC").Find(&subjects).Error; err != nil {
		return nil, 0, err
	}
	return subjects, total, nil
}

// ============================================================================
// Academic Subject Grade Levels
// ============================================================================

func (r *GormCourseRepository) CreateAcademicSubjectGradeLevel(ctx context.Context, sgl *domain.AcademicSubjectGradeLevel) error {
	return r.dbFromCtx(ctx).Create(sgl).Error
}

func (r *GormCourseRepository) GetAcademicSubjectGradeLevelByID(ctx context.Context, id uuid.UUID) (*domain.AcademicSubjectGradeLevel, error) {
	var sgl domain.AcademicSubjectGradeLevel
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&sgl, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &sgl, nil
}

func (r *GormCourseRepository) GetAcademicSubjectGradeLevelBySubjectAndGrade(ctx context.Context, subjectID, academicGradeLevelID uuid.UUID) (*domain.AcademicSubjectGradeLevel, error) {
	var sgl domain.AcademicSubjectGradeLevel
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND subject_id = ? AND grade_level_id = ?", subjectID, academicGradeLevelID).First(&sgl).Error
	if err != nil {
		return nil, err
	}
	return &sgl, nil
}

func (r *GormCourseRepository) UpdateAcademicSubjectGradeLevel(ctx context.Context, sgl *domain.AcademicSubjectGradeLevel) error {
	return r.dbFromCtx(ctx).Save(sgl).Error
}

func (r *GormCourseRepository) SoftDeleteAcademicSubjectGradeLevel(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.AcademicSubjectGradeLevel{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListAcademicSubjectGradeLevels(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.AcademicSubjectGradeLevel, int64, error) {
	var sgls []domain.AcademicSubjectGradeLevel
	var total int64

	q := r.dbFromCtx(ctx).Model(&domain.AcademicSubjectGradeLevel{}).Where("deleted_at IS NULL")
	for k, v := range filters {
		switch k {
		case "subject_id":
			q = q.Where("subject_id = ?", v)
		case "grade_level_id":
			q = q.Where("grade_level_id = ?", v)
		case "status":
			q = q.Where("status = ?", v)
		case "search":
			searchPattern := "%" + v.(string) + "%"
			q = q.Where("LOWER(code) LIKE LOWER(?)", searchPattern)
		default:
			q = q.Where(k+" = ?", v)
		}
	}

	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if err := q.Offset(offset).Limit(limit).Order("code ASC").Find(&sgls).Error; err != nil {
		return nil, 0, err
	}
	return sgls, total, nil
}

func (r *GormCourseRepository) ListAcademicSubjectGradeLevelsBySubject(ctx context.Context, subjectID uuid.UUID) ([]domain.AcademicSubjectGradeLevel, error) {
	var sgls []domain.AcademicSubjectGradeLevel
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND subject_id = ?", subjectID).Order("code ASC").Find(&sgls).Error
	return sgls, err
}

func (r *GormCourseRepository) ListAcademicSubjectGradeLevelsByGradeLevel(ctx context.Context, academicGradeLevelID uuid.UUID) ([]domain.AcademicSubjectGradeLevel, error) {
	var sgls []domain.AcademicSubjectGradeLevel
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND grade_level_id = ?", academicGradeLevelID).Order("code ASC").Find(&sgls).Error
	return sgls, err
}

// ============================================================================
// Academic Courses
// ============================================================================

func (r *GormCourseRepository) CreateAcademicCourse(ctx context.Context, course *domain.AcademicCourse) error {
	return r.dbFromCtx(ctx).Create(course).Error
}

func (r *GormCourseRepository) GetAcademicCourseByID(ctx context.Context, id uuid.UUID) (*domain.AcademicCourse, error) {
	var course domain.AcademicCourse
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").
		Preload("SubjectGradeLevel").
		Preload("SubjectGradeLevel.Subject").
		Preload("SubjectGradeLevel.AcademicGradeLevel").
		First(&course, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &course, nil
}

func (r *GormCourseRepository) GetAcademicCourseByCode(ctx context.Context, code string) (*domain.AcademicCourse, error) {
	var course domain.AcademicCourse
	err := r.dbFromCtx(ctx).
		Preload("SubjectGradeLevel").
		Preload("SubjectGradeLevel.Subject").
		Preload("SubjectGradeLevel.AcademicGradeLevel").
		Joins("JOIN academic_subject_grade_levels sgl ON academic_courses.subject_grade_level_id = sgl.id").
		Where("deleted_at IS NULL AND LOWER(sgl.code) = LOWER(?)", code).
		First(&course).Error
	if err != nil {
		return nil, err
	}
	return &course, nil
}

func (r *GormCourseRepository) UpdateAcademicCourse(ctx context.Context, course *domain.AcademicCourse) error {
	return r.dbFromCtx(ctx).Save(course).Error
}

func (r *GormCourseRepository) SoftDeleteAcademicCourse(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.AcademicCourse{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListAcademicCourses(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.AcademicCourse, int64, error) {
	var courses []domain.AcademicCourse
	var total int64

	q := r.dbFromCtx(ctx).Model(&domain.AcademicCourse{}).Where("deleted_at IS NULL").Preload("SubjectGradeLevel").Preload("SubjectGradeLevel.Subject").Preload("SubjectGradeLevel.AcademicGradeLevel")
	for k, v := range filters {
		switch k {
		case "subject_grade_level_id":
			q = q.Where("subject_grade_level_id = ?", v)
		case "status":
			q = q.Where("status = ?", v)
		case "search":
			searchPattern := "%" + v.(string) + "%"
			// Search in academic courses JOIN academic_subject_grade_levels and academic_subjects/academic_grade_levels
			q = q.Joins("JOIN academic_subject_grade_levels sgl ON academic_courses.subject_grade_level_id = sgl.id").
				Where("(LOWER(sgl.code) LIKE LOWER(?) OR LOWER(sgl.code) LIKE LOWER(?) OR LOWER(sgl.id) LIKE LOWER(?) )", searchPattern, searchPattern, searchPattern)
		default:
			q = q.Where(k+" = ?", v)
		}
	}

	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if err := q.Offset(offset).Limit(limit).Order("created_at DESC").Find(&courses).Error; err != nil {
		return nil, 0, err
	}
	return courses, total, nil
}

func (r *GormCourseRepository) ListAcademicCoursesBySubjectGradeLevel(ctx context.Context, subjectGradeLevelID uuid.UUID) ([]domain.AcademicCourse, error) {
	var courses []domain.AcademicCourse
	err := r.dbFromCtx(ctx).
		Where("deleted_at IS NULL AND subject_grade_level_id = ?", subjectGradeLevelID).
		Preload("SubjectGradeLevel").
		Preload("SubjectGradeLevel.Subject").
		Preload("SubjectGradeLevel.AcademicGradeLevel").
		Order("created_at DESC").Find(&courses).Error
	return courses, err
}

// ============================================================================
// Academic Course Versions
// ============================================================================

func (r *GormCourseRepository) CreateAcademicCourseVersion(ctx context.Context, version *domain.AcademicCourseVersion) error {
	return r.dbFromCtx(ctx).Create(version).Error
}

func (r *GormCourseRepository) GetAcademicCourseVersionByID(ctx context.Context, id uuid.UUID) (*domain.AcademicCourseVersion, error) {
	var version domain.AcademicCourseVersion
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&version, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &version, nil
}

func (r *GormCourseRepository) GetAcademicCourseVersionByCourseAndNumber(ctx context.Context, courseID uuid.UUID, versionNumber int) (*domain.AcademicCourseVersion, error) {
	var version domain.AcademicCourseVersion
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND course_id = ? AND version_number = ?", courseID, versionNumber).First(&version).Error
	if err != nil {
		return nil, err
	}
	return &version, nil
}

func (r *GormCourseRepository) GetPublishedCourseVersionByCourse(ctx context.Context, courseID uuid.UUID) (*domain.AcademicCourseVersion, error) {
	var version domain.AcademicCourseVersion
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND course_id = ? AND status = ?", courseID, domain.AcademicCourseVersionStatusPublished).First(&version).Error
	if err != nil {
		return nil, err
	}
	return &version, nil
}

func (r *GormCourseRepository) UpdateAcademicCourseVersion(ctx context.Context, version *domain.AcademicCourseVersion) error {
	return r.dbFromCtx(ctx).Save(version).Error
}

func (r *GormCourseRepository) SoftDeleteAcademicCourseVersion(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.AcademicCourseVersion{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListAcademicCourseVersions(ctx context.Context, courseID uuid.UUID) ([]domain.AcademicCourseVersion, error) {
	var versions []domain.AcademicCourseVersion
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND course_id = ?", courseID).Order("version_number DESC").Find(&versions).Error
	return versions, err
}

func (r *GormCourseRepository) PublishAcademicCourseVersion(ctx context.Context, versionID uuid.UUID, publishedAt time.Time) error {
	return r.dbFromCtx(ctx).Transaction(func(tx *gorm.DB) error {
		// First, retire any existing published version for the same course
		var version domain.AcademicCourseVersion
		if err := tx.Where("id = ? AND deleted_at IS NULL", versionID).First(&version).Error; err != nil {
			return err
		}

		// Retire existing published version
		if err := tx.Model(&domain.AcademicCourseVersion{}).
			Where("course_id = ? AND status = ? AND deleted_at IS NULL AND id != ?", version.CourseID, domain.AcademicCourseVersionStatusPublished, versionID).
			Updates(map[string]interface{}{
				"status":     domain.AcademicCourseVersionStatusRetired,
				"updated_at": time.Now(),
			}).Error; err != nil {
			return err
		}

		// Publish the new version
		return tx.Model(&domain.AcademicCourseVersion{}).
			Where("id = ? AND deleted_at IS NULL", versionID).
			Updates(map[string]interface{}{
				"status":       domain.AcademicCourseVersionStatusPublished,
				"published_at": publishedAt,
				"updated_at":   time.Now(),
			}).Error
	})
}

func (r *GormCourseRepository) RetireAcademicCourseVersion(ctx context.Context, versionID uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.AcademicCourseVersion{}).
		Where("id = ? AND deleted_at IS NULL", versionID).
		Updates(map[string]interface{}{
			"status":     domain.AcademicCourseVersionStatusRetired,
			"updated_at": time.Now(),
		}).Error
}

// ============================================================================
// Academic Course Topics
// ============================================================================

func (r *GormCourseRepository) CreateAcademicCourseTopic(ctx context.Context, topic *domain.AcademicCourseTopic) error {
	return r.dbFromCtx(ctx).Create(topic).Error
}

func (r *GormCourseRepository) GetAcademicCourseTopicByID(ctx context.Context, id uuid.UUID) (*domain.AcademicCourseTopic, error) {
	var topic domain.AcademicCourseTopic
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&topic, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &topic, nil
}

func (r *GormCourseRepository) UpdateAcademicCourseTopic(ctx context.Context, topic *domain.AcademicCourseTopic) error {
	return r.dbFromCtx(ctx).Save(topic).Error
}

func (r *GormCourseRepository) SoftDeleteAcademicCourseTopic(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.AcademicCourseTopic{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListAcademicCourseTopicsByCourseVersion(ctx context.Context, courseVersionID uuid.UUID) ([]domain.AcademicCourseTopic, error) {
	var topics []domain.AcademicCourseTopic
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND course_version_id = ?", courseVersionID).Order("sequence_number ASC").Find(&topics).Error
	return topics, err
}

func (r *GormCourseRepository) ReorderAcademicCourseTopics(ctx context.Context, courseVersionID uuid.UUID, topicIDs []uuid.UUID) error {
	return r.dbFromCtx(ctx).Transaction(func(tx *gorm.DB) error {
		for i, topicID := range topicIDs {
			if err := tx.Model(&domain.AcademicCourseTopic{}).
				Where("id = ? AND course_version_id = ? AND deleted_at IS NULL", topicID, courseVersionID).
				Update("sequence_number", i+1).Error; err != nil {
				return err
			}
		}
		return nil
	})
}

// ============================================================================
// Academic Course Lessons
// ============================================================================

func (r *GormCourseRepository) CreateAcademicCourseLesson(ctx context.Context, lesson *domain.AcademicCourseLesson) error {
	return r.dbFromCtx(ctx).Create(lesson).Error
}

func (r *GormCourseRepository) GetAcademicCourseLessonByID(ctx context.Context, id uuid.UUID) (*domain.AcademicCourseLesson, error) {
	var lesson domain.AcademicCourseLesson
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&lesson, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &lesson, nil
}

func (r *GormCourseRepository) GetAcademicCourseLessonWithContent(ctx context.Context, id uuid.UUID) (*domain.AcademicCourseLesson, error) {
	var lesson domain.AcademicCourseLesson
	err := r.dbFromCtx(ctx).
		Preload("Contents").
		Preload("Resources").
		Preload("Assessments").
		Where("deleted_at IS NULL").
		First(&lesson, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &lesson, nil
}

func (r *GormCourseRepository) UpdateAcademicCourseLesson(ctx context.Context, lesson *domain.AcademicCourseLesson) error {
	return r.dbFromCtx(ctx).Save(lesson).Error
}

func (r *GormCourseRepository) SoftDeleteAcademicCourseLesson(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.AcademicCourseLesson{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListAcademicCourseLessonsByTopic(ctx context.Context, topicID uuid.UUID) ([]domain.AcademicCourseLesson, error) {
	var lessons []domain.AcademicCourseLesson
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND topic_id = ?", topicID).Order("sequence_number ASC").Find(&lessons).Error
	return lessons, err
}

func (r *GormCourseRepository) ListAcademicCourseLessonsByCourseVersion(ctx context.Context, courseVersionID uuid.UUID) ([]domain.AcademicCourseLesson, error) {
	var lessons []domain.AcademicCourseLesson
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND course_version_id = ?", courseVersionID).Order("sequence_number ASC").Find(&lessons).Error
	return lessons, err
}

func (r *GormCourseRepository) ReorderAcademicCourseLessons(ctx context.Context, topicID uuid.UUID, lessonIDs []uuid.UUID) error {
	return r.dbFromCtx(ctx).Transaction(func(tx *gorm.DB) error {
		for i, lessonID := range lessonIDs {
			if err := tx.Model(&domain.AcademicCourseLesson{}).
				Where("id = ? AND topic_id = ? AND deleted_at IS NULL", lessonID, topicID).
				Update("sequence_number", i+1).Error; err != nil {
				return err
			}
		}
		return nil
	})
}

// ============================================================================
// Academic Course Lesson Contents
// ============================================================================

func (r *GormCourseRepository) CreateAcademicCourseLessonContent(ctx context.Context, content *domain.AcademicCourseLessonContent) error {
	return r.dbFromCtx(ctx).Create(content).Error
}

func (r *GormCourseRepository) GetAcademicCourseLessonContent(ctx context.Context, lessonID uuid.UUID) (*domain.AcademicCourseLessonContent, error) {
	var content domain.AcademicCourseLessonContent
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND lesson_id = ?", lessonID).First(&content).Error
	if err != nil {
		return nil, err
	}
	return &content, nil
}

func (r *GormCourseRepository) UpdateAcademicCourseLessonContent(ctx context.Context, content *domain.AcademicCourseLessonContent) error {
	return r.dbFromCtx(ctx).Save(content).Error
}

func (r *GormCourseRepository) SoftDeleteAcademicCourseLessonContent(ctx context.Context, lessonID uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.AcademicCourseLessonContent{}).Where("lesson_id = ?", lessonID).Update("deleted_at", time.Now()).Error
}

// ============================================================================
// Academic Course Resources
// ============================================================================

func (r *GormCourseRepository) CreateAcademicCourseResource(ctx context.Context, resource *domain.AcademicCourseResource) error {
	return r.dbFromCtx(ctx).Create(resource).Error
}

func (r *GormCourseRepository) GetAcademicCourseResourceByID(ctx context.Context, id uuid.UUID) (*domain.AcademicCourseResource, error) {
	var resource domain.AcademicCourseResource
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&resource, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &resource, nil
}

func (r *GormCourseRepository) UpdateAcademicCourseResource(ctx context.Context, resource *domain.AcademicCourseResource) error {
	return r.dbFromCtx(ctx).Save(resource).Error
}

func (r *GormCourseRepository) SoftDeleteAcademicCourseResource(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.AcademicCourseResource{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListAcademicCourseResources(ctx context.Context, courseVersionID uuid.UUID, topicID, lessonID *uuid.UUID) ([]domain.AcademicCourseResource, error) {
	var resources []domain.AcademicCourseResource
	q := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND course_version_id = ?", courseVersionID)

	if topicID != nil {
		q = q.Where("topic_id = ?", *topicID)
	}
	if lessonID != nil {
		q = q.Where("lesson_id = ?", *lessonID)
	}

	err := q.Order("sequence_number ASC").Find(&resources).Error
	return resources, err
}

// ============================================================================
// Academic Media Assets
// ============================================================================

func (r *GormCourseRepository) CreateAcademicMediaAsset(ctx context.Context, asset *domain.AcademicMediaAsset) error {
	return r.dbFromCtx(ctx).Create(asset).Error
}

func (r *GormCourseRepository) GetAcademicMediaAssetByID(ctx context.Context, id uuid.UUID) (*domain.AcademicMediaAsset, error) {
	var asset domain.AcademicMediaAsset
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&asset, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &asset, nil
}

func (r *GormCourseRepository) SoftDeleteAcademicMediaAsset(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.AcademicMediaAsset{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

// ============================================================================
// Academic Course Assessments
// ============================================================================

func (r *GormCourseRepository) CreateAcademicCourseAssessment(ctx context.Context, assessment *domain.AcademicCourseAssessment) error {
	return r.dbFromCtx(ctx).Create(assessment).Error
}

func (r *GormCourseRepository) GetAcademicCourseAssessmentByID(ctx context.Context, id uuid.UUID) (*domain.AcademicCourseAssessment, error) {
	var assessment domain.AcademicCourseAssessment
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&assessment, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &assessment, nil
}

func (r *GormCourseRepository) UpdateAcademicCourseAssessment(ctx context.Context, assessment *domain.AcademicCourseAssessment) error {
	return r.dbFromCtx(ctx).Save(assessment).Error
}

func (r *GormCourseRepository) SoftDeleteAcademicCourseAssessment(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.AcademicCourseAssessment{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListAcademicCourseAssessments(ctx context.Context, courseVersionID uuid.UUID, topicID, lessonID *uuid.UUID) ([]domain.AcademicCourseAssessment, error) {
	var assessments []domain.AcademicCourseAssessment
	q := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND course_version_id = ?", courseVersionID)

	if topicID != nil {
		q = q.Where("topic_id = ?", *topicID)
	}
	if lessonID != nil {
		q = q.Where("lesson_id = ?", *lessonID)
	}

	err := q.Order("sequence_number ASC").Find(&assessments).Error
	return assessments, err
}

// ============================================================================
// Academic Course Questions
// ============================================================================

func (r *GormCourseRepository) CreateAcademicCourseQuestion(ctx context.Context, question *domain.AcademicCourseQuestion) error {
	return r.dbFromCtx(ctx).Create(question).Error
}

func (r *GormCourseRepository) GetAcademicCourseQuestionByID(ctx context.Context, id uuid.UUID) (*domain.AcademicCourseQuestion, error) {
	var question domain.AcademicCourseQuestion
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&question, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &question, nil
}

func (r *GormCourseRepository) UpdateAcademicCourseQuestion(ctx context.Context, question *domain.AcademicCourseQuestion) error {
	return r.dbFromCtx(ctx).Save(question).Error
}

func (r *GormCourseRepository) SoftDeleteAcademicCourseQuestion(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.AcademicCourseQuestion{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListAcademicCourseQuestions(ctx context.Context, courseVersionID uuid.UUID) ([]domain.AcademicCourseQuestion, error) {
	var questions []domain.AcademicCourseQuestion
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND course_version_id = ?", courseVersionID).Order("created_at DESC").Find(&questions).Error
	return questions, err
}

// ============================================================================
// Academic Course Question Options
// ============================================================================

func (r *GormCourseRepository) CreateAcademicCourseQuestionOption(ctx context.Context, option *domain.AcademicCourseQuestionOption) error {
	return r.dbFromCtx(ctx).Create(option).Error
}

func (r *GormCourseRepository) GetAcademicCourseQuestionOptionByID(ctx context.Context, id uuid.UUID) (*domain.AcademicCourseQuestionOption, error) {
	var option domain.AcademicCourseQuestionOption
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&option, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &option, nil
}

func (r *GormCourseRepository) UpdateAcademicCourseQuestionOption(ctx context.Context, option *domain.AcademicCourseQuestionOption) error {
	return r.dbFromCtx(ctx).Save(option).Error
}

func (r *GormCourseRepository) SoftDeleteAcademicCourseQuestionOption(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.AcademicCourseQuestionOption{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListAcademicCourseQuestionOptionsByQuestion(ctx context.Context, questionID uuid.UUID) ([]domain.AcademicCourseQuestionOption, error) {
	var options []domain.AcademicCourseQuestionOption
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND question_id = ?", questionID).Order("sequence_number ASC").Find(&options).Error
	return options, err
}

// ============================================================================
// Academic Assessment Questions
// ============================================================================

func (r *GormCourseRepository) CreateAcademicAssessmentQuestion(ctx context.Context, aq *domain.AcademicAssessmentQuestion) error {
	return r.dbFromCtx(ctx).Create(aq).Error
}

func (r *GormCourseRepository) GetAcademicAssessmentQuestionByID(ctx context.Context, id uuid.UUID) (*domain.AcademicAssessmentQuestion, error) {
	var aq domain.AcademicAssessmentQuestion
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&aq, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &aq, nil
}

func (r *GormCourseRepository) UpdateAcademicAssessmentQuestion(ctx context.Context, aq *domain.AcademicAssessmentQuestion) error {
	return r.dbFromCtx(ctx).Save(aq).Error
}

func (r *GormCourseRepository) SoftDeleteAcademicAssessmentQuestion(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.AcademicAssessmentQuestion{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListAcademicAssessmentQuestionsByAssessment(ctx context.Context, assessmentID uuid.UUID) ([]domain.AcademicAssessmentQuestion, error) {
	var aqs []domain.AcademicAssessmentQuestion
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND assessment_id = ?", assessmentID).Order("sequence_number ASC").Find(&aqs).Error
	return aqs, err
}

// ============================================================================
// Programs
// ============================================================================

func (r *GormCourseRepository) CreateProgram(ctx context.Context, program *domain.Program) error {
	return r.dbFromCtx(ctx).Create(program).Error
}

func (r *GormCourseRepository) GetProgramByID(ctx context.Context, id uuid.UUID) (*domain.Program, error) {
	var program domain.Program
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&program, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &program, nil
}

func (r *GormCourseRepository) GetProgramByCode(ctx context.Context, code string) (*domain.Program, error) {
	var program domain.Program
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND LOWER(code) = LOWER(?)", code).First(&program).Error
	if err != nil {
		return nil, err
	}
	return &program, nil
}

func (r *GormCourseRepository) UpdateProgram(ctx context.Context, program *domain.Program) error {
	return r.dbFromCtx(ctx).Save(program).Error
}

func (r *GormCourseRepository) SoftDeleteProgram(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.Program{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) PermanentDeleteProgram(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Unscoped().Delete(&domain.Program{}, id).Error
}

func (r *GormCourseRepository) ListPrograms(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.Program, int64, error) {
	var programs []domain.Program
	var total int64

	q := r.dbFromCtx(ctx).Model(&domain.Program{}).Where("deleted_at IS NULL")
	for k, v := range filters {
		switch k {
		case "status":
			q = q.Where("status = ?", v)
		case "search":
			searchPattern := "%" + v.(string) + "%"
			q = q.Where("(LOWER(code) LIKE LOWER(?) OR LOWER(name) LIKE LOWER(?))", searchPattern, searchPattern)
		default:
			q = q.Where(k+" = ?", v)
		}
	}

	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if err := q.Offset(offset).Limit(limit).Order("display_order ASC, name ASC").Find(&programs).Error; err != nil {
		return nil, 0, err
	}
	return programs, total, nil
}

// ============================================================================
// Grade Levels
// ============================================================================

func (r *GormCourseRepository) CreateGradeLevel(ctx context.Context, gradeLevel *domain.GradeLevel) error {
	return r.dbFromCtx(ctx).Create(gradeLevel).Error
}

func (r *GormCourseRepository) GetGradeLevelByID(ctx context.Context, id uuid.UUID) (*domain.GradeLevel, error) {
	var gradeLevel domain.GradeLevel
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&gradeLevel, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &gradeLevel, nil
}

func (r *GormCourseRepository) UpdateGradeLevel(ctx context.Context, gradeLevel *domain.GradeLevel) error {
	return r.dbFromCtx(ctx).Save(gradeLevel).Error
}

func (r *GormCourseRepository) SoftDeleteGradeLevel(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.GradeLevel{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) PermanentDeleteGradeLevel(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Unscoped().Where("id = ?", id).Delete(&domain.GradeLevel{}).Error
}

func (r *GormCourseRepository) ListGradeLevels(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.GradeLevel, int64, error) {
	var gradeLevels []domain.GradeLevel
	var total int64

	q := r.dbFromCtx(ctx).Model(&domain.GradeLevel{}).Where("deleted_at IS NULL")
	for k, v := range filters {
		switch k {
		case "status":
			q = q.Where("status = ?", v)
		case "search":
			searchPattern := "%" + v.(string) + "%"
			q = q.Where("(LOWER(name) LIKE LOWER(?))", searchPattern)
		default:
			q = q.Where(k+" = ?", v)
		}
	}

	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if err := q.Offset(offset).Limit(limit).Order("sequence_number ASC, name ASC").Find(&gradeLevels).Error; err != nil {
		return nil, 0, err
	}
	return gradeLevels, total, nil
}

// ============================================================================
// Academic Grade Levels
// ============================================================================

func (r *GormCourseRepository) CreateAcademicGradeLevel(ctx context.Context, gradeLevel *domain.AcademicGradeLevel) error {
	return r.dbFromCtx(ctx).Create(gradeLevel).Error
}

func (r *GormCourseRepository) GetAcademicGradeLevelByID(ctx context.Context, id uuid.UUID) (*domain.AcademicGradeLevel, error) {
	var gradeLevel domain.AcademicGradeLevel
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&gradeLevel, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &gradeLevel, nil
}

func (r *GormCourseRepository) GetAcademicGradeLevelByCode(ctx context.Context, code string) (*domain.AcademicGradeLevel, error) {
	var gradeLevel domain.AcademicGradeLevel
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND LOWER(code) = LOWER(?)", code).First(&gradeLevel).Error
	if err != nil {
		return nil, err
	}
	return &gradeLevel, nil
}

func (r *GormCourseRepository) UpdateAcademicGradeLevel(ctx context.Context, gradeLevel *domain.AcademicGradeLevel) error {
	return r.dbFromCtx(ctx).Save(gradeLevel).Error
}

func (r *GormCourseRepository) SoftDeleteAcademicGradeLevel(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.AcademicGradeLevel{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) PermanentDeleteAcademicGradeLevel(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Unscoped().Where("id = ?", id).Delete(&domain.AcademicGradeLevel{}).Error
}

func (r *GormCourseRepository) ListAcademicGradeLevels(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.AcademicGradeLevel, int64, error) {
	var gradeLevels []domain.AcademicGradeLevel
	var total int64

	q := r.dbFromCtx(ctx).Model(&domain.AcademicGradeLevel{}).Where("deleted_at IS NULL")
	for k, v := range filters {
		switch k {
		case "academic_level_id":
			q = q.Where("academic_level_id = ?", v)
		case "status":
			q = q.Where("status = ?", v)
		case "search":
			searchPattern := "%" + v.(string) + "%"
			q = q.Where("(LOWER(name) LIKE LOWER(?))", searchPattern)
		default:
			q = q.Where(k+" = ?", v)
		}
	}

	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if err := q.Offset(offset).Limit(limit).Order("sequence_number ASC, name ASC").Find(&gradeLevels).Error; err != nil {
		return nil, 0, err
	}
	return gradeLevels, total, nil
}

func (r *GormCourseRepository) ListAcademicGradeLevelsByAcademicLevel(ctx context.Context, academicLevelID uuid.UUID) ([]domain.AcademicGradeLevel, error) {
	var gradeLevels []domain.AcademicGradeLevel
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND academic_level_id = ?", academicLevelID).Order("sequence_number ASC, name ASC").Find(&gradeLevels).Error
	return gradeLevels, err
}

// ============================================================================
// Academic Levels
// ============================================================================

func (r *GormCourseRepository) CreateAcademicLevel(ctx context.Context, level *domain.AcademicLevel) error {
	return r.dbFromCtx(ctx).Create(level).Error
}

func (r *GormCourseRepository) GetAcademicLevelByID(ctx context.Context, id uuid.UUID) (*domain.AcademicLevel, error) {
	var level domain.AcademicLevel
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL").First(&level, "id = ?", id).Error
	if err != nil {
		return nil, err
	}
	return &level, nil
}

func (r *GormCourseRepository) UpdateAcademicLevel(ctx context.Context, level *domain.AcademicLevel) error {
	return r.dbFromCtx(ctx).Save(level).Error
}

func (r *GormCourseRepository) SoftDeleteAcademicLevel(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Model(&domain.AcademicLevel{}).Where("id = ?", id).Update("deleted_at", time.Now()).Error
}

func (r *GormCourseRepository) ListAcademicLevelsByProgram(ctx context.Context, programID uuid.UUID) ([]domain.AcademicLevel, error) {
	var levels []domain.AcademicLevel
	err := r.dbFromCtx(ctx).Where("deleted_at IS NULL AND program_id = ?", programID).Order("display_order ASC, name ASC").Find(&levels).Error
	return levels, err
}

func (r *GormCourseRepository) ListAcademicLevels(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.AcademicLevel, int64, error) {
	var levels []domain.AcademicLevel
	var total int64

	q := r.dbFromCtx(ctx).Model(&domain.AcademicLevel{}).Where("deleted_at IS NULL")
	for k, v := range filters {
		switch k {
		case "program_id":
			q = q.Where("program_id = ?", v)
		case "status":
			q = q.Where("status = ?", v)
		case "search":
			searchPattern := "%" + v.(string) + "%"
			q = q.Where("(LOWER(code) LIKE LOWER(?) OR LOWER(name) LIKE LOWER(?))", searchPattern, searchPattern)
		default:
			q = q.Where(k+" = ?", v)
		}
	}

	if err := q.Count(&total).Error; err != nil {
		return nil, 0, err
	}
	if err := q.Offset(offset).Limit(limit).Order("display_order ASC, name ASC").Find(&levels).Error; err != nil {
		return nil, 0, err
	}
	return levels, total, nil
}

// PermanentDeleteAcademicLevel permanently deletes an academic level (hard delete).
func (r *GormCourseRepository) PermanentDeleteAcademicLevel(ctx context.Context, id uuid.UUID) error {
	return r.dbFromCtx(ctx).Unscoped().Where("id = ?", id).Delete(&domain.AcademicLevel{}).Error
}

// ListProgramsByAcademicYear lists programs associated with a specific academic year
// through learner academic enrollments.
func (r *GormCourseRepository) ListProgramsByAcademicYear(ctx context.Context, academicYearID uuid.UUID) ([]domain.Program, error) {
	var programs []domain.Program
	err := r.dbFromCtx(ctx).
		Table("programs p").
		Select("DISTINCT p.*").
		Joins("JOIN learner_academic_enrollments lae ON lae.program_id = p.id").
		Where("lae.academic_year_id = ? AND p.deleted_at IS NULL AND lae.deleted_at IS NULL", academicYearID).
		Order("p.display_order ASC, p.name ASC").
		Find(&programs).Error
	return programs, err
}
