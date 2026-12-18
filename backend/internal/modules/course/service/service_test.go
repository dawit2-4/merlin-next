package service_test

import (
	"context"
	"errors"
	"sort"
	"strings"
	"testing"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/modules/course/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/course/service"
	"github.com/adadiko-org/NEXT/backend/internal/modules/course/storage"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

// mockCourseRepo implements domain.CourseRepository in memory for service tests.
type mockCourseRepo struct {
	courses       map[uuid.UUID]*domain.Course
	modules       map[uuid.UUID]*domain.CourseModule
	lessons       map[uuid.UUID]*domain.Lesson
	enrollments   map[uuid.UUID]*domain.Enrollment
	progress      map[string]*domain.LessonProgress // key: "enrollmentID|lessonID"
	certificates  map[uuid.UUID]*domain.CourseCertificate
	reviews       map[uuid.UUID]*domain.CourseReview
	courseReviews map[uuid.UUID]map[uuid.UUID]*domain.CourseReview // courseID -> userID -> review
	// memberships maps institutionID -> set of active educator userIDs.
	// The mock also uses it for HasInstitutionRole (representative checks).
	memberships  map[uuid.UUID]map[uuid.UUID]bool
	entitlements map[uuid.UUID]*domain.CourseEntitlement
	// reviewHistory is the append-only audit trail (insertion order).
	reviewHistory []domain.CourseReviewHistory
	// admins maps userID -> platform admin.
	admins map[uuid.UUID]bool
	// learnerNames maps learner userID -> display name (users.full_name).
	learnerNames map[uuid.UUID]string
	// completedIDsCalls counts ListCompletedLessonIDs calls.
	completedIDsCalls int
	// versions / version content (P3) and storage uploads (P2).
	versions          map[uuid.UUID]*domain.CourseVersion
	versionModules    map[uuid.UUID]*domain.CourseVersionModule
	versionLessons    map[uuid.UUID]*domain.CourseVersionLesson
	versionMaterials  map[uuid.UUID]*domain.CourseVersionMaterial
	versionLessonMats map[uuid.UUID]*domain.CourseVersionLessonMaterial
	storageUploads    map[string]*domain.StorageUpload
	// Academic entities
	programs map[uuid.UUID]*domain.Program
}

func uuidPtr(id uuid.UUID) *uuid.UUID { return &id }

func newMockCourseRepo() *mockCourseRepo {
	return &mockCourseRepo{
		courses:           make(map[uuid.UUID]*domain.Course),
		modules:           make(map[uuid.UUID]*domain.CourseModule),
		lessons:           make(map[uuid.UUID]*domain.Lesson),
		enrollments:       make(map[uuid.UUID]*domain.Enrollment),
		progress:          make(map[string]*domain.LessonProgress),
		certificates:      make(map[uuid.UUID]*domain.CourseCertificate),
		reviews:           make(map[uuid.UUID]*domain.CourseReview),
		courseReviews:     make(map[uuid.UUID]map[uuid.UUID]*domain.CourseReview),
		memberships:       make(map[uuid.UUID]map[uuid.UUID]bool),
		entitlements:      make(map[uuid.UUID]*domain.CourseEntitlement),
		reviewHistory:     nil,
		admins:            make(map[uuid.UUID]bool),
		learnerNames:      make(map[uuid.UUID]string),
		versions:          make(map[uuid.UUID]*domain.CourseVersion),
		versionModules:    make(map[uuid.UUID]*domain.CourseVersionModule),
		versionLessons:    make(map[uuid.UUID]*domain.CourseVersionLesson),
		versionMaterials:  make(map[uuid.UUID]*domain.CourseVersionMaterial),
		versionLessonMats: make(map[uuid.UUID]*domain.CourseVersionLessonMaterial),
		storageUploads:    make(map[string]*domain.StorageUpload),
		programs:          make(map[uuid.UUID]*domain.Program),
	}
}

// WithTransaction runs fn in the same context (no-op transaction for tests).
func (m *mockCourseRepo) WithTransaction(ctx context.Context, fn func(ctx context.Context) error) error {
	return fn(ctx)
}

// GetDB returns nil (not used in tests).
func (m *mockCourseRepo) GetDB() *gorm.DB { return nil }

/* ---------- Course categories ---------- */

func (m *mockCourseRepo) CreateCategory(ctx context.Context, category *domain.CourseCategory) error {
	return nil
}
func (m *mockCourseRepo) GetCategoryByID(ctx context.Context, id uuid.UUID) (*domain.CourseCategory, error) {
	return nil, service.ErrCourseNotFound
}
func (m *mockCourseRepo) GetCategoryBySlug(ctx context.Context, slug string) (*domain.CourseCategory, error) {
	return nil, service.ErrCourseNotFound
}
func (m *mockCourseRepo) ListCategories(ctx context.Context) ([]domain.CourseCategory, error) {
	return nil, nil
}
func (m *mockCourseRepo) SoftDeleteCategory(ctx context.Context, id uuid.UUID) error { return nil }

/* ---------- Courses ---------- */

func (m *mockCourseRepo) CreateCourse(ctx context.Context, course *domain.Course) error {
	m.courses[course.ID] = course
	return nil
}

func (m *mockCourseRepo) GetCourseByID(ctx context.Context, id uuid.UUID) (*domain.Course, error) {
	if c, ok := m.courses[id]; ok {
		return c, nil
	}
	return nil, service.ErrCourseNotFound
}

func (m *mockCourseRepo) GetCourseBySlug(ctx context.Context, slug string) (*domain.Course, error) {
	for _, c := range m.courses {
		if strings.EqualFold(c.Slug, slug) {
			return c, nil
		}
	}
	return nil, service.ErrCourseNotFound
}

func (m *mockCourseRepo) GetActiveEnrollmentForUpdate(ctx context.Context, courseID, learnerID uuid.UUID) (*domain.Enrollment, error) {
	for _, e := range m.enrollments {
		if e.CourseID == courseID && e.LearnerID == learnerID && e.Status == domain.EnrollmentStatusActive {
			return e, nil
		}
	}
	return nil, gorm.ErrRecordNotFound
}

func (m *mockCourseRepo) ListDuplicateActiveEnrollments(ctx context.Context) ([]domain.DuplicateActiveEnrollment, error) {
	groups := map[string][]uuid.UUID{}
	var order []string
	for _, e := range m.enrollments {
		if e.Status != domain.EnrollmentStatusActive {
			continue
		}
		key := e.CourseID.String() + "|" + e.LearnerID.String()
		if _, ok := groups[key]; !ok {
			order = append(order, key)
		}
		groups[key] = append(groups[key], e.ID)
	}
	var out []domain.DuplicateActiveEnrollment
	for _, key := range order {
		ids := groups[key]
		if len(ids) < 2 {
			continue
		}
		parts := strings.Split(key, "|")
		courseID, _ := uuid.Parse(parts[0])
		learnerID, _ := uuid.Parse(parts[1])
		out = append(out, domain.DuplicateActiveEnrollment{CourseID: courseID, LearnerID: learnerID, ActiveCount: len(ids), EnrollmentIDs: ids})
	}
	return out, nil
}

func (m *mockCourseRepo) UpdateCourse(ctx context.Context, course *domain.Course) error {
	m.courses[course.ID] = course
	return nil
}

func (m *mockCourseRepo) SoftDeleteCourse(ctx context.Context, id uuid.UUID) error { return nil }

func (m *mockCourseRepo) ListCourses(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.Course, int64, error) {
	var courses []domain.Course
	for _, course := range m.courses {
		match := true
		for k, v := range filters {
			// Handle both old format (with " = ?" suffix) and new format (just column name)
			switch k {
			case "status", "status = ?":
				if course.Status != v {
					match = false
				}
			case "educator_id", "educator_id = ?":
				switch val := v.(type) {
				case uuid.UUID:
					if course.EducatorID != val {
						match = false
					}
				case string:
					if parsed, err := uuid.Parse(val); err == nil && course.EducatorID != parsed {
						match = false
					}
				}
			case "institution_id", "institution_id = ?":
				switch val := v.(type) {
				case uuid.UUID:
					if course.InstitutionID == nil || *course.InstitutionID != val {
						match = false
					}
				case string:
					if parsed, err := uuid.Parse(val); err == nil && (course.InstitutionID == nil || *course.InstitutionID != parsed) {
						match = false
					}
				}
			case "category_id", "category_id = ?":
				if course.CategoryID == nil {
					match = false
				} else {
					switch val := v.(type) {
					case uuid.UUID:
						if *course.CategoryID != val {
							match = false
						}
					case string:
						if parsed, err := uuid.Parse(val); err == nil && *course.CategoryID != parsed {
							match = false
						}
					}
				}
			case "search", "title ILIKE ?":
				if searchStr, ok := v.(string); ok {
					if !strings.Contains(strings.ToLower(course.Title), strings.ToLower(searchStr)) {
						match = false
					}
				}
			case "access_type", "access_type = ?":
				if course.AccessType != v {
					match = false
				}
			}
			if !match {
				break
			}
		}
		if match {
			courses = append(courses, *course)
		}
	}

	total := int64(len(courses))
	start := offset
	if start > len(courses) {
		start = len(courses)
	}
	courses = courses[start:]
	if limit > 0 && len(courses) > limit {
		courses = courses[:limit]
	}
	return courses, total, nil
}

/* ---------- Course modules ---------- */

func (m *mockCourseRepo) CreateModule(ctx context.Context, module *domain.CourseModule) error {
	m.modules[module.ID] = module
	return nil
}

func (m *mockCourseRepo) GetModuleByID(ctx context.Context, id uuid.UUID) (*domain.CourseModule, error) {
	if mod, ok := m.modules[id]; ok {
		return mod, nil
	}
	return nil, service.ErrLessonNotFound
}

func (m *mockCourseRepo) UpdateModule(ctx context.Context, module *domain.CourseModule) error {
	m.modules[module.ID] = module
	return nil
}

func (m *mockCourseRepo) SoftDeleteModule(ctx context.Context, id uuid.UUID) error { return nil }

func (m *mockCourseRepo) ListModulesByCourse(ctx context.Context, courseID uuid.UUID) ([]domain.CourseModule, error) {
	var mods []domain.CourseModule
	for _, mod := range m.modules {
		if mod.CourseID == courseID {
			mods = append(mods, *mod)
		}
	}
	return mods, nil
}

/* ---------- Lessons ---------- */

func (m *mockCourseRepo) CreateLesson(ctx context.Context, lesson *domain.Lesson) error {
	m.lessons[lesson.ID] = lesson
	return nil
}

func (m *mockCourseRepo) GetLessonByID(ctx context.Context, id uuid.UUID) (*domain.Lesson, error) {
	if l, ok := m.lessons[id]; ok {
		return l, nil
	}
	return nil, service.ErrLessonNotFound
}

func (m *mockCourseRepo) GetLessonContent(ctx context.Context, id uuid.UUID) (*domain.Lesson, error) {
	return m.GetLessonByID(ctx, id)
}

func (m *mockCourseRepo) UpdateLesson(ctx context.Context, lesson *domain.Lesson) error {
	m.lessons[lesson.ID] = lesson
	return nil
}

func (m *mockCourseRepo) SoftDeleteLesson(ctx context.Context, id uuid.UUID) error { return nil }

func (m *mockCourseRepo) ListLessonsByModule(ctx context.Context, moduleID uuid.UUID) ([]domain.Lesson, error) {
	var lessons []domain.Lesson
	for _, l := range m.lessons {
		if l.ModuleID == moduleID {
			lessons = append(lessons, *l)
		}
	}
	return lessons, nil
}

func (m *mockCourseRepo) ListLessonsPublic(ctx context.Context, courseID uuid.UUID) ([]domain.Lesson, error) {
	return nil, nil
}

/* ---------- Enrollments ---------- */

func (m *mockCourseRepo) CreateEnrollment(ctx context.Context, enrollment *domain.Enrollment) error {
	enrollment.ID = uuid.New()
	m.enrollments[enrollment.ID] = enrollment
	return nil
}

func (m *mockCourseRepo) GetEnrollmentByID(ctx context.Context, id uuid.UUID) (*domain.Enrollment, error) {
	if e, ok := m.enrollments[id]; ok {
		return e, nil
	}
	return nil, service.ErrNotEnrolled
}

func (m *mockCourseRepo) GetEnrollmentByCourseAndLearner(ctx context.Context, courseID, learnerID uuid.UUID) (*domain.Enrollment, error) {
	for _, e := range m.enrollments {
		if e.CourseID == courseID && e.LearnerID == learnerID {
			return e, nil
		}
	}
	return nil, service.ErrNotEnrolled
}

func (m *mockCourseRepo) UpdateEnrollment(ctx context.Context, enrollment *domain.Enrollment) error {
	m.enrollments[enrollment.ID] = enrollment
	return nil
}

func (m *mockCourseRepo) SoftDeleteEnrollment(ctx context.Context, id uuid.UUID) error { return nil }

func (m *mockCourseRepo) ListEnrollmentsByLearner(ctx context.Context, learnerID uuid.UUID) ([]domain.Enrollment, error) {
	var enrollments []domain.Enrollment
	for _, e := range m.enrollments {
		if e.LearnerID == learnerID {
			enrollments = append(enrollments, *e)
		}
	}
	return enrollments, nil
}

func (m *mockCourseRepo) ListEnrollmentsByCourse(ctx context.Context, courseID uuid.UUID) ([]domain.Enrollment, error) {
	var enrollments []domain.Enrollment
	for _, e := range m.enrollments {
		if e.CourseID == courseID {
			enrollments = append(enrollments, *e)
		}
	}
	return enrollments, nil
}

func (m *mockCourseRepo) ListCourseStudents(ctx context.Context, courseID uuid.UUID) ([]domain.CourseStudent, error) {
	students := []domain.CourseStudent{}
	for _, e := range m.enrollments {
		if e.CourseID != courseID {
			continue
		}
		students = append(students, domain.CourseStudent{
			EnrollmentID: e.ID,
			LearnerID:    e.LearnerID,
			LearnerName:  m.learnerNames[e.LearnerID],
			Status:       e.Status,
			EnrolledAt:   e.EnrolledAt,
			CompletedAt:  e.CompletedAt,
			Progress:     e.Progress,
		})
	}
	sort.Slice(students, func(i, j int) bool {
		if !students[i].EnrolledAt.Equal(students[j].EnrolledAt) {
			return students[i].EnrolledAt.Before(students[j].EnrolledAt)
		}
		return students[i].EnrollmentID.String() < students[j].EnrollmentID.String()
	})
	return students, nil
}

func (m *mockCourseRepo) GetCourseTitles(ctx context.Context, courseIDs []uuid.UUID) (map[uuid.UUID]string, error) {
	titles := make(map[uuid.UUID]string, len(courseIDs))
	for _, id := range courseIDs {
		if c, ok := m.courses[id]; ok {
			titles[id] = c.Title
		}
	}
	return titles, nil
}

/* ---------- Lesson progress ---------- */

func (m *mockCourseRepo) CreateLessonProgress(ctx context.Context, progress *domain.LessonProgress) error {
	key := progress.EnrollmentID.String() + "|" + progress.LessonID.String()
	m.progress[key] = progress
	return nil
}

func (m *mockCourseRepo) GetLessonProgress(ctx context.Context, enrollmentID, lessonID uuid.UUID) (*domain.LessonProgress, error) {
	key := enrollmentID.String() + "|" + lessonID.String()
	if p, ok := m.progress[key]; ok {
		return p, nil
	}
	return nil, service.ErrNotEnrolled
}

func (m *mockCourseRepo) UpsertLessonProgress(ctx context.Context, progress *domain.LessonProgress) error {
	key := progress.EnrollmentID.String() + "|" + progress.LessonID.String()
	m.progress[key] = progress
	return nil
}

func (m *mockCourseRepo) ListLessonProgressByEnrollment(ctx context.Context, enrollmentID uuid.UUID) ([]domain.LessonProgress, error) {
	return nil, nil
}

/* ---------- Course certificates ---------- */

func (m *mockCourseRepo) CreateCertificate(ctx context.Context, cert *domain.CourseCertificate) error {
	m.certificates[cert.ID] = cert
	return nil
}

func (m *mockCourseRepo) GetCertificateByEnrollment(ctx context.Context, enrollmentID uuid.UUID) (*domain.CourseCertificate, error) {
	for _, c := range m.certificates {
		if c.EnrollmentID == enrollmentID {
			return c, nil
		}
	}
	return nil, service.ErrCertificateAlreadyIssued
}

func (m *mockCourseRepo) GetCertificateByNumber(ctx context.Context, number string) (*domain.CourseCertificate, error) {
	return nil, service.ErrCertificateAlreadyIssued
}

/* ---------- Course reviews ---------- */

func (m *mockCourseRepo) CreateReview(ctx context.Context, review *domain.CourseReview) error {
	m.reviews[review.ID] = review
	if m.courseReviews[review.CourseID] == nil {
		m.courseReviews[review.CourseID] = make(map[uuid.UUID]*domain.CourseReview)
	}
	m.courseReviews[review.CourseID][review.UserID] = review
	return nil
}

func (m *mockCourseRepo) GetReviewByID(ctx context.Context, id uuid.UUID) (*domain.CourseReview, error) {
	if r, ok := m.reviews[id]; ok {
		return r, nil
	}
	return nil, service.ErrDuplicateReview
}

func (m *mockCourseRepo) GetReviewByCourseAndUser(ctx context.Context, courseID, userID uuid.UUID) (*domain.CourseReview, error) {
	if users, ok := m.courseReviews[courseID]; ok {
		if r, ok := users[userID]; ok {
			return r, nil
		}
	}
	return nil, service.ErrDuplicateReview
}

func (m *mockCourseRepo) UpdateReview(ctx context.Context, review *domain.CourseReview) error {
	m.reviews[review.ID] = review
	return nil
}

func (m *mockCourseRepo) ListReviewsByCourse(ctx context.Context, courseID uuid.UUID) ([]domain.CourseReview, error) {
	return nil, nil
}

func (m *mockCourseRepo) ListReviewsByUser(ctx context.Context, userID uuid.UUID) ([]domain.UserCourseReview, error) {
	reviews := []domain.UserCourseReview{}
	for _, r := range m.reviews {
		if r.UserID != userID {
			continue
		}
		title := ""
		if c, ok := m.courses[r.CourseID]; ok {
			title = c.Title
		}
		reviews = append(reviews, domain.UserCourseReview{
			ID: r.ID, CourseID: r.CourseID, CourseTitle: title,
			Rating: r.Rating, Title: r.Title, Comment: r.Comment,
			CreatedAt: r.CreatedAt, UpdatedAt: r.UpdatedAt,
		})
	}
	sort.Slice(reviews, func(i, j int) bool {
		if !reviews[i].CreatedAt.Equal(reviews[j].CreatedAt) {
			return reviews[i].CreatedAt.After(reviews[j].CreatedAt)
		}
		return reviews[i].ID.String() > reviews[j].ID.String()
	})
	return reviews, nil
}

/* ---------- Course materials ---------- */

func (m *mockCourseRepo) CreateCourseMaterial(ctx context.Context, material *domain.CourseMaterial) error {
	return nil
}

func (m *mockCourseRepo) GetCourseMaterialByID(ctx context.Context, id uuid.UUID) (*domain.CourseMaterial, error) {
	return nil, service.ErrCourseNotFound
}

func (m *mockCourseRepo) ListCourseMaterialsByCourse(ctx context.Context, courseID uuid.UUID) ([]domain.CourseMaterial, error) {
	return nil, nil
}

func (m *mockCourseRepo) SoftDeleteCourseMaterial(ctx context.Context, id uuid.UUID) error {
	return nil
}

/* ---------- Lesson materials ---------- */

func (m *mockCourseRepo) CreateLessonMaterial(ctx context.Context, material *domain.LessonMaterial) error {
	return nil
}

func (m *mockCourseRepo) GetLessonMaterialByID(ctx context.Context, id uuid.UUID) (*domain.LessonMaterial, error) {
	return nil, service.ErrLessonNotFound
}

func (m *mockCourseRepo) ListLessonMaterialsByLesson(ctx context.Context, lessonID uuid.UUID) ([]domain.LessonMaterial, error) {
	return nil, nil
}

func (m *mockCourseRepo) SoftDeleteLessonMaterial(ctx context.Context, id uuid.UUID) error {
	return nil
}

/* ---------- Soft-delete cascade ---------- */

// SoftDeleteCourseCascade mirrors the real repository contract: it deletes
// only the course, its modules and lessons — never enrollments, lesson
// progress, certificates or learner reviews.
func (m *mockCourseRepo) SoftDeleteCourseCascade(ctx context.Context, courseID uuid.UUID) error {
	for id, mod := range m.modules {
		if mod.CourseID == courseID {
			for lessonID, lesson := range m.lessons {
				if lesson.ModuleID == mod.ID {
					delete(m.lessons, lessonID)
				}
			}
			delete(m.modules, id)
		}
	}
	delete(m.courses, courseID)
	return nil
}
func (m *mockCourseRepo) SoftDeleteModuleCascade(ctx context.Context, moduleID uuid.UUID) error {
	delete(m.modules, moduleID)
	return nil
}
func (m *mockCourseRepo) SoftDeleteEnrollmentCascade(ctx context.Context, enrollmentID uuid.UUID) error {
	return nil
}

func (m *mockCourseRepo) ValidateEducatorInInstitution(ctx context.Context, educatorID, institutionID uuid.UUID) (bool, error) {
	educators, ok := m.memberships[institutionID]
	if !ok {
		return false, nil
	}
	return educators[educatorID], nil
}

func (m *mockCourseRepo) HasCourseEntitlement(ctx context.Context, courseID, userID uuid.UUID) (bool, error) {
	for _, ent := range m.entitlements {
		if ent.CourseID == courseID && ent.LearnerID == userID && ent.RevokedAt == nil {
			return true, nil
		}
	}
	return false, nil
}

func (m *mockCourseRepo) CreateCourseEntitlement(ctx context.Context, entitlement *domain.CourseEntitlement) error {
	m.entitlements[entitlement.ID] = entitlement
	return nil
}

func (m *mockCourseRepo) GetCourseEntitlement(ctx context.Context, courseID, learnerID uuid.UUID) (*domain.CourseEntitlement, error) {
	for _, ent := range m.entitlements {
		if ent.CourseID == courseID && ent.LearnerID == learnerID {
			return ent, nil
		}
	}
	return nil, gorm.ErrRecordNotFound
}

func (m *mockCourseRepo) ListCourseEntitlements(ctx context.Context, courseID uuid.UUID, offset, limit int) ([]domain.CourseEntitlement, int64, error) {
	var entitlements []domain.CourseEntitlement
	for _, ent := range m.entitlements {
		if ent.CourseID == courseID {
			entitlements = append(entitlements, *ent)
		}
	}

	total := int64(len(entitlements))
	start := offset
	if start > len(entitlements) {
		start = len(entitlements)
	}
	entitlements = entitlements[start:]
	if limit > 0 && len(entitlements) > limit {
		entitlements = entitlements[:limit]
	}
	return entitlements, total, nil
}

func (m *mockCourseRepo) UpdateCourseEntitlement(ctx context.Context, entitlement *domain.CourseEntitlement) error {
	m.entitlements[entitlement.ID] = entitlement
	return nil
}

func (m *mockCourseRepo) ListPendingReviewCourses(ctx context.Context, offset, limit int) ([]domain.Course, int64, error) {
	var courses []domain.Course
	for _, course := range m.courses {
		if course.Status == domain.CourseStatusPendingReview {
			courses = append(courses, *course)
		}
	}

	total := int64(len(courses))
	start := offset
	if start > len(courses) {
		start = len(courses)
	}
	courses = courses[start:]
	if limit > 0 && len(courses) > limit {
		courses = courses[:limit]
	}
	return courses, total, nil
}

func (m *mockCourseRepo) HasInstitutionRole(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID, roleSlug string) (bool, error) {
	// For testing, we'll check if the user has any membership in the institution
	// and the roleSlug matches "institution_representative"
	educators, ok := m.memberships[institutionID]
	if !ok {
		return false, nil
	}
	// Simplified: if user has membership, they're a representative for testing
	return educators[userID], nil
}

func (m *mockCourseRepo) ListInstitutionPendingReviewCourses(ctx context.Context, institutionID uuid.UUID, offset, limit int) ([]domain.Course, int64, error) {
	var courses []domain.Course
	for _, course := range m.courses {
		if course.Status == domain.CourseStatusInstitutionPendingReview && course.InstitutionID != nil && *course.InstitutionID == institutionID {
			courses = append(courses, *course)
		}
	}

	total := int64(len(courses))
	start := offset
	if start > len(courses) {
		start = len(courses)
	}
	courses = courses[start:]
	if limit > 0 && len(courses) > limit {
		courses = courses[:limit]
	}
	return courses, total, nil
}

func (m *mockCourseRepo) UpdateCourseStatusWithReview(ctx context.Context, courseID uuid.UUID, expectedStatus string, newStatus string, reviewedBy uuid.UUID, decision string, feedback string) (*domain.Course, error) {
	if course, ok := m.courses[courseID]; ok {
		if course.Status == expectedStatus {
			course.Status = newStatus
			course.ReviewedBy = &reviewedBy
			now := time.Now()
			course.ReviewedAt = &now
			course.ReviewDecision = decision
			course.ReviewFeedback = feedback
			course.UpdatedAt = now
			// Mirror the real repository: record the transition in history.
			actorRole := "platform_admin"
			if strings.HasPrefix(decision, "institution_") {
				actorRole = "institution_representative"
			}
			_ = m.CreateReviewHistory(ctx, &domain.CourseReviewHistory{
				CourseID:       courseID,
				PreviousStatus: expectedStatus,
				NewStatus:      newStatus,
				ActorID:        &reviewedBy,
				ActorRole:      actorRole,
				Decision:       decision,
				Feedback:       feedback,
			})
			return course, nil
		}
	}
	return nil, gorm.ErrRecordNotFound
}

/* ---------- Review history / progress efficiency / admin ---------- */

func (m *mockCourseRepo) CreateReviewHistory(ctx context.Context, history *domain.CourseReviewHistory) error {
	if history.ID == uuid.Nil {
		history.ID = uuid.New()
	}
	if history.CreatedAt.IsZero() {
		history.CreatedAt = time.Now()
	}
	m.reviewHistory = append(m.reviewHistory, *history)
	return nil
}

func (m *mockCourseRepo) ListReviewHistoryByCourse(ctx context.Context, courseID uuid.UUID) ([]domain.CourseReviewHistory, error) {
	var out []domain.CourseReviewHistory
	for _, h := range m.reviewHistory {
		if h.CourseID == courseID {
			out = append(out, h)
		}
	}
	sort.SliceStable(out, func(i, j int) bool { return out[i].CreatedAt.Before(out[j].CreatedAt) })
	return out, nil
}

func (m *mockCourseRepo) ListCompletedLessonIDs(ctx context.Context, enrollmentID uuid.UUID) ([]uuid.UUID, error) {
	m.completedIDsCalls++
	var ids []uuid.UUID
	for _, p := range m.progress {
		if p.EnrollmentID == enrollmentID && p.IsCompleted {
			ids = append(ids, p.LessonID)
		}
	}
	return ids, nil
}

func (m *mockCourseRepo) IsPlatformAdmin(ctx context.Context, userID uuid.UUID) (bool, error) {
	return m.admins[userID], nil
}

/* ---------- Course versions (P3) ---------- */

func (m *mockCourseRepo) CreateCourseVersion(ctx context.Context, version *domain.CourseVersion) error {
	if version.ID == uuid.Nil {
		version.ID = uuid.New()
	}
	m.versions[version.ID] = version
	return nil
}

func (m *mockCourseRepo) GetCourseVersionByID(ctx context.Context, id uuid.UUID) (*domain.CourseVersion, error) {
	if v, ok := m.versions[id]; ok {
		return v, nil
	}
	return nil, gorm.ErrRecordNotFound
}

func (m *mockCourseRepo) GetPublishedCourseVersion(ctx context.Context, courseID uuid.UUID) (*domain.CourseVersion, error) {
	for _, v := range m.versions {
		if v.CourseID == courseID && v.Status == domain.VersionStatusPublished {
			return v, nil
		}
	}
	return nil, gorm.ErrRecordNotFound
}

func (m *mockCourseRepo) GetCurrentCourseVersion(ctx context.Context, courseID uuid.UUID) (*domain.CourseVersion, error) {
	course, err := m.GetCourseByID(ctx, courseID)
	if err != nil || course.CurrentVersionID == nil {
		return nil, gorm.ErrRecordNotFound
	}
	return m.GetCourseVersionByID(ctx, *course.CurrentVersionID)
}

func (m *mockCourseRepo) ListCourseVersions(ctx context.Context, courseID uuid.UUID) ([]domain.CourseVersion, error) {
	var out []domain.CourseVersion
	for _, v := range m.versions {
		if v.CourseID == courseID {
			out = append(out, *v)
		}
	}
	sort.Slice(out, func(i, j int) bool { return out[i].VersionNumber < out[j].VersionNumber })
	return out, nil
}

func (m *mockCourseRepo) UpdateCourseVersion(ctx context.Context, version *domain.CourseVersion) error {
	m.versions[version.ID] = version
	return nil
}

func (m *mockCourseRepo) CreateCourseVersionModule(ctx context.Context, module *domain.CourseVersionModule) error {
	if module.ID == uuid.Nil {
		module.ID = uuid.New()
	}
	m.versionModules[module.ID] = module
	return nil
}

func (m *mockCourseRepo) CreateCourseVersionLesson(ctx context.Context, lesson *domain.CourseVersionLesson) error {
	if lesson.ID == uuid.Nil {
		lesson.ID = uuid.New()
	}
	m.versionLessons[lesson.ID] = lesson
	return nil
}

func (m *mockCourseRepo) CreateCourseVersionMaterial(ctx context.Context, material *domain.CourseVersionMaterial) error {
	if material.ID == uuid.Nil {
		material.ID = uuid.New()
	}
	m.versionMaterials[material.ID] = material
	return nil
}

func (m *mockCourseRepo) CreateCourseVersionLessonMaterial(ctx context.Context, material *domain.CourseVersionLessonMaterial) error {
	if material.ID == uuid.Nil {
		material.ID = uuid.New()
	}
	m.versionLessonMats[material.ID] = material
	return nil
}

func (m *mockCourseRepo) ListCourseVersionModules(ctx context.Context, versionID uuid.UUID) ([]domain.CourseVersionModule, error) {
	var out []domain.CourseVersionModule
	for _, mod := range m.versionModules {
		if mod.CourseVersionID == versionID {
			out = append(out, *mod)
		}
	}
	sort.Slice(out, func(i, j int) bool { return out[i].OrderIndex < out[j].OrderIndex })
	return out, nil
}

func (m *mockCourseRepo) ListCourseVersionLessons(ctx context.Context, versionModuleID uuid.UUID) ([]domain.CourseVersionLesson, error) {
	var out []domain.CourseVersionLesson
	for _, l := range m.versionLessons {
		if l.CourseVersionModuleID == versionModuleID {
			out = append(out, *l)
		}
	}
	sort.Slice(out, func(i, j int) bool { return out[i].OrderIndex < out[j].OrderIndex })
	return out, nil
}

func (m *mockCourseRepo) SnapshotCourseContent(ctx context.Context, courseID, versionID uuid.UUID) error {
	modules, err := m.ListModulesByCourse(ctx, courseID)
	if err != nil {
		return err
	}
	for _, mod := range modules {
		vm := &domain.CourseVersionModule{ID: uuid.New(), CourseVersionID: versionID, SourceModuleID: &mod.ID, Title: mod.Title, Description: mod.Description, OrderIndex: mod.OrderIndex}
		m.versionModules[vm.ID] = vm
		lessons, err := m.ListLessonsByModule(ctx, mod.ID)
		if err != nil {
			return err
		}
		for _, l := range lessons {
			vl := &domain.CourseVersionLesson{ID: uuid.New(), CourseVersionModuleID: vm.ID, SourceLessonID: &l.ID, Title: l.Title, Content: l.Content, VideoURL: l.VideoURL, DurationMin: l.DurationMin, OrderIndex: l.OrderIndex, IsPreview: l.IsPreview}
			m.versionLessons[vl.ID] = vl
		}
	}
	return nil
}

func (m *mockCourseRepo) ReplaceCourseVersionContent(ctx context.Context, courseID, versionID uuid.UUID) error {
	for id, mod := range m.versionModules {
		if mod.CourseVersionID == versionID {
			for lid, l := range m.versionLessons {
				if l.CourseVersionModuleID == mod.ID {
					delete(m.versionLessons, lid)
				}
			}
			delete(m.versionModules, id)
		}
	}
	for id, mat := range m.versionMaterials {
		if mat.CourseVersionID == versionID {
			delete(m.versionMaterials, id)
		}
	}
	return m.SnapshotCourseContent(ctx, courseID, versionID)
}

func (m *mockCourseRepo) CloneCourseVersionContent(ctx context.Context, sourceVersionID, targetVersionID uuid.UUID) error {
	target, err := m.GetCourseVersionByID(ctx, targetVersionID)
	if err != nil {
		return err
	}
	// Replace the legacy working copy with the source version's content.
	for id, mod := range m.modules {
		if mod.CourseID == target.CourseID {
			for lid, l := range m.lessons {
				if l.ModuleID == mod.ID {
					delete(m.lessons, lid)
				}
			}
			delete(m.modules, id)
		}
	}
	sourceModules, err := m.ListCourseVersionModules(ctx, sourceVersionID)
	if err != nil {
		return err
	}
	for _, sm := range sourceModules {
		vm := &domain.CourseVersionModule{ID: uuid.New(), CourseVersionID: targetVersionID, SourceModuleID: sm.SourceModuleID, Title: sm.Title, Description: sm.Description, OrderIndex: sm.OrderIndex}
		m.versionModules[vm.ID] = vm
		legacyModule := &domain.CourseModule{ID: uuid.New(), CourseID: target.CourseID, Title: sm.Title, Description: sm.Description, OrderIndex: sm.OrderIndex}
		m.modules[legacyModule.ID] = legacyModule
		sourceLessons, err := m.ListCourseVersionLessons(ctx, sm.ID)
		if err != nil {
			return err
		}
		for _, sl := range sourceLessons {
			vl := &domain.CourseVersionLesson{ID: uuid.New(), CourseVersionModuleID: vm.ID, SourceLessonID: sl.SourceLessonID, Title: sl.Title, Content: sl.Content, VideoURL: sl.VideoURL, DurationMin: sl.DurationMin, OrderIndex: sl.OrderIndex, IsPreview: sl.IsPreview}
			m.versionLessons[vl.ID] = vl
			m.lessons[uuid.New()] = &domain.Lesson{ID: uuid.New(), ModuleID: legacyModule.ID, Title: sl.Title, Content: sl.Content, VideoURL: sl.VideoURL, DurationMin: sl.DurationMin, OrderIndex: sl.OrderIndex, IsPreview: sl.IsPreview}
		}
	}
	return nil
}

/* ---------- Storage uploads (P2) ---------- */

func (m *mockCourseRepo) CreateStorageUpload(ctx context.Context, upload *domain.StorageUpload) error {
	if upload.ID == uuid.Nil {
		upload.ID = uuid.New()
	}
	m.storageUploads[upload.StorageKey] = upload
	return nil
}

func (m *mockCourseRepo) GetStorageUploadByKey(ctx context.Context, storageKey string) (*domain.StorageUpload, error) {
	if u, ok := m.storageUploads[storageKey]; ok {
		return u, nil
	}
	return nil, gorm.ErrRecordNotFound
}

func (m *mockCourseRepo) UpdateStorageUpload(ctx context.Context, upload *domain.StorageUpload) error {
	m.storageUploads[upload.StorageKey] = upload
	return nil
}

func (m *mockCourseRepo) ListPendingStorageUploadsOlderThan(ctx context.Context, olderThan time.Time) ([]domain.StorageUpload, error) {
	var out []domain.StorageUpload
	for _, u := range m.storageUploads {
		if u.Status == domain.UploadStatusPending && u.CreatedAt.Before(olderThan) {
			out = append(out, *u)
		}
	}
	return out, nil
}

func (m *mockCourseRepo) DeleteStorageUpload(ctx context.Context, id uuid.UUID) error {
	for key, u := range m.storageUploads {
		if u.ID == id {
			delete(m.storageUploads, key)
		}
	}
	return nil
}

/* ---------- Programs ---------- */

func (m *mockCourseRepo) CreateProgram(ctx context.Context, program *domain.Program) error {
	return nil
}
func (m *mockCourseRepo) GetProgramByID(ctx context.Context, id uuid.UUID) (*domain.Program, error) {
	return nil, nil
}
func (m *mockCourseRepo) GetProgramByCode(ctx context.Context, code string) (*domain.Program, error) {
	return nil, nil
}
func (m *mockCourseRepo) UpdateProgram(ctx context.Context, program *domain.Program) error {
	return nil
}
func (m *mockCourseRepo) SoftDeleteProgram(ctx context.Context, id uuid.UUID) error {
	return nil
}
func (m *mockCourseRepo) PermanentDeleteProgram(ctx context.Context, id uuid.UUID) error {
	return nil
}
func (m *mockCourseRepo) ListPrograms(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.Program, int64, error) {
	return nil, 0, nil
}

func (m *mockCourseRepo) ListProgramsByAcademicYear(ctx context.Context, academicYearID uuid.UUID) ([]domain.Program, error) {
	// Returns programs associated with an academic year through learner_academic_enrollments
	// For mock, we return empty since tests don't set up enrollments for this query
	var programs []domain.Program
	return programs, nil
}

/* ---------- Academic Levels ---------- */

func (m *mockCourseRepo) CreateAcademicLevel(ctx context.Context, level *domain.AcademicLevel) error {
	return nil
}
func (m *mockCourseRepo) GetAcademicLevelByID(ctx context.Context, id uuid.UUID) (*domain.AcademicLevel, error) {
	return nil, nil
}
func (m *mockCourseRepo) UpdateAcademicLevel(ctx context.Context, level *domain.AcademicLevel) error {
	return nil
}
func (m *mockCourseRepo) SoftDeleteAcademicLevel(ctx context.Context, id uuid.UUID) error {
	return nil
}
func (m *mockCourseRepo) ListAcademicLevels(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.AcademicLevel, int64, error) {
	return nil, 0, nil
}
func (m *mockCourseRepo) PermanentDeleteAcademicLevel(ctx context.Context, id uuid.UUID) error {
	return nil
}
func (m *mockCourseRepo) ListAcademicLevelsByProgram(ctx context.Context, programID uuid.UUID) ([]domain.AcademicLevel, error) {
	return nil, nil
}

// Grade Levels
func (m *mockCourseRepo) CreateGradeLevel(ctx context.Context, gradeLevel *domain.GradeLevel) error {
	return nil
}

func (m *mockCourseRepo) GetGradeLevelByID(ctx context.Context, id uuid.UUID) (*domain.GradeLevel, error) {
	return nil, nil
}

func (m *mockCourseRepo) UpdateGradeLevel(ctx context.Context, gradeLevel *domain.GradeLevel) error {
	return nil
}

func (m *mockCourseRepo) SoftDeleteGradeLevel(ctx context.Context, id uuid.UUID) error {
	return nil
}

func (m *mockCourseRepo) ListGradeLevels(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.GradeLevel, int64, error) {
	return nil, 0, nil
}

func (m *mockCourseRepo) PermanentDeleteGradeLevel(ctx context.Context, id uuid.UUID) error {
	return nil
}

// Academic Grade Levels
func (m *mockCourseRepo) CreateAcademicGradeLevel(ctx context.Context, gradeLevel *domain.AcademicGradeLevel) error {
	return nil
}

func (m *mockCourseRepo) GetAcademicGradeLevelByID(ctx context.Context, id uuid.UUID) (*domain.AcademicGradeLevel, error) {
	return nil, nil
}

func (m *mockCourseRepo) GetAcademicGradeLevelByCode(ctx context.Context, code string) (*domain.AcademicGradeLevel, error) {
	return nil, nil
}

func (m *mockCourseRepo) UpdateAcademicGradeLevel(ctx context.Context, gradeLevel *domain.AcademicGradeLevel) error {
	return nil
}

func (m *mockCourseRepo) SoftDeleteAcademicGradeLevel(ctx context.Context, id uuid.UUID) error {
	return nil
}

func (m *mockCourseRepo) PermanentDeleteAcademicGradeLevel(ctx context.Context, id uuid.UUID) error {
	return nil
}

func (m *mockCourseRepo) ListAcademicGradeLevels(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.AcademicGradeLevel, int64, error) {
	return nil, 0, nil
}

func (m *mockCourseRepo) ListAcademicGradeLevelsByAcademicLevel(ctx context.Context, academicLevelID uuid.UUID) ([]domain.AcademicGradeLevel, error) {
	return nil, nil
}

func (m *mockCourseRepo) CreateAcademicAssessmentQuestion(ctx context.Context, aq *domain.AcademicAssessmentQuestion) error {
	return nil
}

func (m *mockCourseRepo) CreateLearnerAcademicEnrollment(ctx context.Context, enrollment *domain.LearnerAcademicEnrollment) error {
	return nil
}

func (m *mockCourseRepo) CreateAcademicYear(ctx context.Context, year *domain.AcademicYear) error {
	return nil
}
func (m *mockCourseRepo) CreateAcademicTerm(ctx context.Context, term *domain.AcademicTerm) error {
	return nil
}
func (m *mockCourseRepo) CreateAcademicCourseEnrollment(ctx context.Context, enrollment *domain.AcademicCourseEnrollment) error {
	return nil
}
func (m *mockCourseRepo) CreateAcademicSubject(ctx context.Context, subject *domain.AcademicSubject) error {
	return nil
}
func (m *mockCourseRepo) CreateAcademicSubjectGradeLevel(ctx context.Context, sgl *domain.AcademicSubjectGradeLevel) error {
	return nil
}
func (m *mockCourseRepo) CreateAcademicCourse(ctx context.Context, course *domain.AcademicCourse) error {
	return nil
}
func (m *mockCourseRepo) CreateAcademicCourseVersion(ctx context.Context, version *domain.AcademicCourseVersion) error {
	return nil
}
func (m *mockCourseRepo) CreateAcademicCourseTopic(ctx context.Context, topic *domain.AcademicCourseTopic) error {
	return nil
}
func (m *mockCourseRepo) CreateAcademicCourseLesson(ctx context.Context, lesson *domain.AcademicCourseLesson) error {
	return nil
}
func (m *mockCourseRepo) CreateAcademicCourseLessonContent(ctx context.Context, content *domain.AcademicCourseLessonContent) error {
	return nil
}
func (m *mockCourseRepo) CreateAcademicCourseResource(ctx context.Context, resource *domain.AcademicCourseResource) error {
	return nil
}
func (m *mockCourseRepo) CreateAcademicMediaAsset(ctx context.Context, asset *domain.AcademicMediaAsset) error {
	return nil
}
func (m *mockCourseRepo) CreateAcademicCourseAssessment(ctx context.Context, assessment *domain.AcademicCourseAssessment) error {
	return nil
}
func (m *mockCourseRepo) CreateAcademicCourseQuestion(ctx context.Context, question *domain.AcademicCourseQuestion) error {
	return nil
}
func (m *mockCourseRepo) CreateAcademicCourseQuestionOption(ctx context.Context, option *domain.AcademicCourseQuestionOption) error {
	return nil
}

func (m *mockCourseRepo) GetAcademicYearByID(ctx context.Context, id uuid.UUID) (*domain.AcademicYear, error) {
	return nil, nil
}
func (m *mockCourseRepo) GetAcademicYearByCode(ctx context.Context, code string) (*domain.AcademicYear, error) {
	return nil, nil
}
func (m *mockCourseRepo) GetCurrentAcademicYear(ctx context.Context) (*domain.AcademicYear, error) {
	return nil, nil
}
func (m *mockCourseRepo) UpdateAcademicYear(ctx context.Context, year *domain.AcademicYear) error {
	return nil
}
func (m *mockCourseRepo) SoftDeleteAcademicYear(ctx context.Context, id uuid.UUID) error { return nil }
func (m *mockCourseRepo) ListAcademicYears(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.AcademicYear, int64, error) {
	return nil, 0, nil
}

func (m *mockCourseRepo) GetAcademicTermByID(ctx context.Context, id uuid.UUID) (*domain.AcademicTerm, error) {
	return nil, nil
}
func (m *mockCourseRepo) UpdateAcademicTerm(ctx context.Context, term *domain.AcademicTerm) error {
	return nil
}
func (m *mockCourseRepo) SoftDeleteAcademicTerm(ctx context.Context, id uuid.UUID) error { return nil }
func (m *mockCourseRepo) ListAcademicTermsByAcademicYear(ctx context.Context, academicYearID uuid.UUID) ([]domain.AcademicTerm, error) {
	return nil, nil
}

func (m *mockCourseRepo) GetLearnerAcademicEnrollmentByID(ctx context.Context, id uuid.UUID) (*domain.LearnerAcademicEnrollment, error) {
	return nil, nil
}
func (m *mockCourseRepo) GetLearnerAcademicEnrollmentByLearnerAndYear(ctx context.Context, learnerID, academicYearID uuid.UUID) (*domain.LearnerAcademicEnrollment, error) {
	return nil, nil
}
func (m *mockCourseRepo) UpdateLearnerAcademicEnrollment(ctx context.Context, enrollment *domain.LearnerAcademicEnrollment) error {
	return nil
}
func (m *mockCourseRepo) SoftDeleteLearnerAcademicEnrollment(ctx context.Context, id uuid.UUID) error {
	return nil
}
func (m *mockCourseRepo) ListLearnerAcademicEnrollments(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.LearnerAcademicEnrollment, int64, error) {
	return nil, 0, nil
}
func (m *mockCourseRepo) ListLearnerAcademicEnrollmentsByLearner(ctx context.Context, learnerID uuid.UUID) ([]domain.LearnerAcademicEnrollment, error) {
	return nil, nil
}
func (m *mockCourseRepo) PromoteLearnerAcademicEnrollment(ctx context.Context, enrollmentID uuid.UUID, promotedToGradeLevelID uuid.UUID) error {
	return nil
}

func (m *mockCourseRepo) GetAcademicCourseEnrollmentByID(ctx context.Context, id uuid.UUID) (*domain.AcademicCourseEnrollment, error) {
	return nil, nil
}
func (m *mockCourseRepo) GetAcademicCourseEnrollmentByLearnerEnrollmentAndCourse(ctx context.Context, learnerAcademicEnrollmentID, courseID uuid.UUID) (*domain.AcademicCourseEnrollment, error) {
	return nil, nil
}
func (m *mockCourseRepo) UpdateAcademicCourseEnrollment(ctx context.Context, enrollment *domain.AcademicCourseEnrollment) error {
	return nil
}
func (m *mockCourseRepo) SoftDeleteAcademicCourseEnrollment(ctx context.Context, id uuid.UUID) error {
	return nil
}
func (m *mockCourseRepo) ListAcademicCourseEnrollments(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.AcademicCourseEnrollment, int64, error) {
	return nil, 0, nil
}
func (m *mockCourseRepo) ListAcademicCourseEnrollmentsByLearnerEnrollment(ctx context.Context, learnerAcademicEnrollmentID uuid.UUID) ([]domain.AcademicCourseEnrollment, error) {
	return nil, nil
}
func (m *mockCourseRepo) GetPublishedAcademicCourseVersion(ctx context.Context, courseID uuid.UUID) (*domain.AcademicCourseVersion, error) {
	return nil, nil
}

func (m *mockCourseRepo) GetAcademicSubjectByID(ctx context.Context, id uuid.UUID) (*domain.AcademicSubject, error) {
	return nil, nil
}
func (m *mockCourseRepo) GetAcademicSubjectByCode(ctx context.Context, code string) (*domain.AcademicSubject, error) {
	return nil, nil
}
func (m *mockCourseRepo) UpdateAcademicSubject(ctx context.Context, subject *domain.AcademicSubject) error {
	return nil
}
func (m *mockCourseRepo) SoftDeleteAcademicSubject(ctx context.Context, id uuid.UUID) error {
	return nil
}
func (m *mockCourseRepo) ListAcademicSubjects(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.AcademicSubject, int64, error) {
	return nil, 0, nil
}

func (m *mockCourseRepo) GetAcademicSubjectGradeLevelByID(ctx context.Context, id uuid.UUID) (*domain.AcademicSubjectGradeLevel, error) {
	return nil, nil
}
func (m *mockCourseRepo) GetAcademicSubjectGradeLevelBySubjectAndGrade(ctx context.Context, subjectID, gradeLevelID uuid.UUID) (*domain.AcademicSubjectGradeLevel, error) {
	return nil, nil
}
func (m *mockCourseRepo) UpdateAcademicSubjectGradeLevel(ctx context.Context, sgl *domain.AcademicSubjectGradeLevel) error {
	return nil
}
func (m *mockCourseRepo) SoftDeleteAcademicSubjectGradeLevel(ctx context.Context, id uuid.UUID) error {
	return nil
}
func (m *mockCourseRepo) ListAcademicSubjectGradeLevels(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.AcademicSubjectGradeLevel, int64, error) {
	return nil, 0, nil
}
func (m *mockCourseRepo) ListAcademicSubjectGradeLevelsBySubject(ctx context.Context, subjectID uuid.UUID) ([]domain.AcademicSubjectGradeLevel, error) {
	return nil, nil
}
func (m *mockCourseRepo) ListAcademicSubjectGradeLevelsByGradeLevel(ctx context.Context, gradeLevelID uuid.UUID) ([]domain.AcademicSubjectGradeLevel, error) {
	return nil, nil
}

func (m *mockCourseRepo) GetAcademicCourseByID(ctx context.Context, id uuid.UUID) (*domain.AcademicCourse, error) {
	return nil, nil
}
func (m *mockCourseRepo) GetAcademicCourseByCode(ctx context.Context, code string) (*domain.AcademicCourse, error) {
	return nil, nil
}
func (m *mockCourseRepo) UpdateAcademicCourse(ctx context.Context, course *domain.AcademicCourse) error {
	return nil
}
func (m *mockCourseRepo) SoftDeleteAcademicCourse(ctx context.Context, id uuid.UUID) error {
	return nil
}
func (m *mockCourseRepo) ListAcademicCourses(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]domain.AcademicCourse, int64, error) {
	return nil, 0, nil
}
func (m *mockCourseRepo) ListAcademicCoursesBySubjectGradeLevel(ctx context.Context, subjectGradeLevelID uuid.UUID) ([]domain.AcademicCourse, error) {
	return nil, nil
}

func (m *mockCourseRepo) GetAcademicCourseVersionByID(ctx context.Context, id uuid.UUID) (*domain.AcademicCourseVersion, error) {
	return nil, nil
}
func (m *mockCourseRepo) GetAcademicCourseVersionByCourseAndNumber(ctx context.Context, courseID uuid.UUID, versionNumber int) (*domain.AcademicCourseVersion, error) {
	return nil, nil
}
func (m *mockCourseRepo) GetPublishedCourseVersionByCourse(ctx context.Context, courseID uuid.UUID) (*domain.AcademicCourseVersion, error) {
	return nil, nil
}
func (m *mockCourseRepo) UpdateAcademicCourseVersion(ctx context.Context, version *domain.AcademicCourseVersion) error {
	return nil
}
func (m *mockCourseRepo) SoftDeleteAcademicCourseVersion(ctx context.Context, id uuid.UUID) error {
	return nil
}
func (m *mockCourseRepo) ListAcademicCourseVersions(ctx context.Context, courseID uuid.UUID) ([]domain.AcademicCourseVersion, error) {
	return nil, nil
}
func (m *mockCourseRepo) PublishAcademicCourseVersion(ctx context.Context, versionID uuid.UUID, publishedAt time.Time) error {
	return nil
}
func (m *mockCourseRepo) RetireAcademicCourseVersion(ctx context.Context, versionID uuid.UUID) error {
	return nil
}

func (m *mockCourseRepo) GetAcademicCourseTopicByID(ctx context.Context, id uuid.UUID) (*domain.AcademicCourseTopic, error) {
	return nil, nil
}
func (m *mockCourseRepo) UpdateAcademicCourseTopic(ctx context.Context, topic *domain.AcademicCourseTopic) error {
	return nil
}
func (m *mockCourseRepo) SoftDeleteAcademicCourseTopic(ctx context.Context, id uuid.UUID) error {
	return nil
}
func (m *mockCourseRepo) ListAcademicCourseTopicsByCourseVersion(ctx context.Context, courseVersionID uuid.UUID) ([]domain.AcademicCourseTopic, error) {
	return nil, nil
}
func (m *mockCourseRepo) ReorderAcademicCourseTopics(ctx context.Context, courseVersionID uuid.UUID, topicIDs []uuid.UUID) error {
	return nil
}

func (m *mockCourseRepo) GetAcademicCourseLessonByID(ctx context.Context, id uuid.UUID) (*domain.AcademicCourseLesson, error) {
	return nil, nil
}
func (m *mockCourseRepo) GetAcademicCourseLessonWithContent(ctx context.Context, id uuid.UUID) (*domain.AcademicCourseLesson, error) {
	return nil, nil
}
func (m *mockCourseRepo) UpdateAcademicCourseLesson(ctx context.Context, lesson *domain.AcademicCourseLesson) error {
	return nil
}
func (m *mockCourseRepo) SoftDeleteAcademicCourseLesson(ctx context.Context, id uuid.UUID) error {
	return nil
}
func (m *mockCourseRepo) ListAcademicCourseLessonsByTopic(ctx context.Context, topicID uuid.UUID) ([]domain.AcademicCourseLesson, error) {
	return nil, nil
}
func (m *mockCourseRepo) ListAcademicCourseLessonsByCourseVersion(ctx context.Context, courseVersionID uuid.UUID) ([]domain.AcademicCourseLesson, error) {
	return nil, nil
}
func (m *mockCourseRepo) ReorderAcademicCourseLessons(ctx context.Context, topicID uuid.UUID, lessonIDs []uuid.UUID) error {
	return nil
}

func (m *mockCourseRepo) GetAcademicCourseLessonContent(ctx context.Context, lessonID uuid.UUID) (*domain.AcademicCourseLessonContent, error) {
	return nil, nil
}
func (m *mockCourseRepo) UpdateAcademicCourseLessonContent(ctx context.Context, content *domain.AcademicCourseLessonContent) error {
	return nil
}
func (m *mockCourseRepo) SoftDeleteAcademicCourseLessonContent(ctx context.Context, lessonID uuid.UUID) error {
	return nil
}

func (m *mockCourseRepo) GetAcademicCourseResourceByID(ctx context.Context, id uuid.UUID) (*domain.AcademicCourseResource, error) {
	return nil, nil
}
func (m *mockCourseRepo) UpdateAcademicCourseResource(ctx context.Context, resource *domain.AcademicCourseResource) error {
	return nil
}
func (m *mockCourseRepo) SoftDeleteAcademicCourseResource(ctx context.Context, id uuid.UUID) error {
	return nil
}
func (m *mockCourseRepo) ListAcademicCourseResources(ctx context.Context, courseVersionID uuid.UUID, topicID, lessonID *uuid.UUID) ([]domain.AcademicCourseResource, error) {
	return nil, nil
}

func (m *mockCourseRepo) GetAcademicMediaAssetByID(ctx context.Context, id uuid.UUID) (*domain.AcademicMediaAsset, error) {
	return nil, nil
}
func (m *mockCourseRepo) SoftDeleteAcademicMediaAsset(ctx context.Context, id uuid.UUID) error {
	return nil
}

func (m *mockCourseRepo) GetAcademicCourseAssessmentByID(ctx context.Context, id uuid.UUID) (*domain.AcademicCourseAssessment, error) {
	return nil, nil
}
func (m *mockCourseRepo) UpdateAcademicCourseAssessment(ctx context.Context, assessment *domain.AcademicCourseAssessment) error {
	return nil
}
func (m *mockCourseRepo) SoftDeleteAcademicCourseAssessment(ctx context.Context, id uuid.UUID) error {
	return nil
}
func (m *mockCourseRepo) ListAcademicCourseAssessments(ctx context.Context, courseVersionID uuid.UUID, topicID, lessonID *uuid.UUID) ([]domain.AcademicCourseAssessment, error) {
	return nil, nil
}

func (m *mockCourseRepo) GetAcademicCourseQuestionByID(ctx context.Context, id uuid.UUID) (*domain.AcademicCourseQuestion, error) {
	return nil, nil
}
func (m *mockCourseRepo) UpdateAcademicCourseQuestion(ctx context.Context, question *domain.AcademicCourseQuestion) error {
	return nil
}
func (m *mockCourseRepo) SoftDeleteAcademicCourseQuestion(ctx context.Context, id uuid.UUID) error {
	return nil
}
func (m *mockCourseRepo) ListAcademicCourseQuestions(ctx context.Context, courseVersionID uuid.UUID) ([]domain.AcademicCourseQuestion, error) {
	return nil, nil
}

func (m *mockCourseRepo) GetAcademicCourseQuestionOptionByID(ctx context.Context, id uuid.UUID) (*domain.AcademicCourseQuestionOption, error) {
	return nil, nil
}
func (m *mockCourseRepo) UpdateAcademicCourseQuestionOption(ctx context.Context, option *domain.AcademicCourseQuestionOption) error {
	return nil
}
func (m *mockCourseRepo) SoftDeleteAcademicCourseQuestionOption(ctx context.Context, id uuid.UUID) error {
	return nil
}
func (m *mockCourseRepo) ListAcademicCourseQuestionOptionsByQuestion(ctx context.Context, questionID uuid.UUID) ([]domain.AcademicCourseQuestionOption, error) {
	return nil, nil
}

func (m *mockCourseRepo) GetAcademicAssessmentQuestionByID(ctx context.Context, id uuid.UUID) (*domain.AcademicAssessmentQuestion, error) {
	return nil, nil
}
func (m *mockCourseRepo) UpdateAcademicAssessmentQuestion(ctx context.Context, aq *domain.AcademicAssessmentQuestion) error {
	return nil
}
func (m *mockCourseRepo) SoftDeleteAcademicAssessmentQuestion(ctx context.Context, id uuid.UUID) error {
	return nil
}
func (m *mockCourseRepo) ListAcademicAssessmentQuestionsByAssessment(ctx context.Context, assessmentID uuid.UUID) ([]domain.AcademicAssessmentQuestion, error) {
	return nil, nil
}

/* ---------- Test helpers ---------- */

func newTestCourse(educatorID uuid.UUID) *domain.Course {
	return &domain.Course{
		ID:               uuid.New(),
		Title:            "Test Course",
		Slug:             "test-course",
		Description:      "A test course",
		ShortDescription: "Short desc",
		InstitutionID:    uuidPtr(uuid.New()),
		EducatorID:       educatorID,
		Status:           domain.CourseStatusDraft,
		Level:            domain.CourseLevelBeginner,
		Currency:         "USD",
		AccessType:       domain.CourseAccessTypeFree,
	}
}

func newTestModule(courseID uuid.UUID) *domain.CourseModule {
	return &domain.CourseModule{
		ID:         uuid.New(),
		CourseID:   courseID,
		Title:      "Test Module",
		OrderIndex: 0,
	}
}

func newTestLesson(moduleID uuid.UUID) *domain.Lesson {
	return &domain.Lesson{
		ID:         uuid.New(),
		ModuleID:   moduleID,
		Title:      "Test Lesson",
		Content:    "Full lesson content",
		OrderIndex: 0,
		IsPreview:  false,
	}
}

// seedEnrollment creates an enrollment record directly in the mock,
// bypassing EnrollInCourse. Required for premium courses, where service
// enrollment is blocked (ErrPaymentNotAvailable) until a payment provider
// exists — access-control tests still need a pre-existing enrollment record.
func seedEnrollment(repo *mockCourseRepo, courseID, learnerID uuid.UUID) *domain.Enrollment {
	e := &domain.Enrollment{
		ID:         uuid.New(),
		CourseID:   courseID,
		LearnerID:  learnerID,
		Status:     domain.EnrollmentStatusActive,
		EnrolledAt: time.Now(),
	}
	repo.enrollments[e.ID] = e
	return e
}

// newSubmittableCourse creates a draft course with category, one module and
// one lesson, so it passes submit validation.
func newSubmittableCourse(repo *mockCourseRepo, ctx context.Context, educatorID, institutionID uuid.UUID, status string) *domain.Course {
	course := newTestCourse(educatorID)
	course.InstitutionID = &institutionID
	catID := uuid.New()
	course.CategoryID = &catID
	course.Status = status
	repo.CreateCourse(ctx, course)
	module := newTestModule(course.ID)
	repo.CreateModule(ctx, module)
	repo.CreateLesson(ctx, newTestLesson(module.ID))
	return course
}

/* ---------- Unit tests ---------- */

func TestPublishRequiresModuleAndLesson(t *testing.T) {
	repo := newMockCourseRepo()
	svc := service.NewService(repo)
	ctx := context.Background()
	educatorID := uuid.New()

	course := newTestCourse(educatorID)
	if err := repo.CreateCourse(ctx, course); err != nil {
		t.Fatalf("failed to create course: %v", err)
	}

	// Publishing with no modules should fail
	if _, err := svc.PublishCourse(ctx, educatorID, course.ID); err == nil {
		t.Error("expected error for course with no modules, got nil")
	} else {
		var valErr *service.PublishValidationError
		if !errors.As(err, &valErr) {
			t.Errorf("expected PublishValidationError for course with no modules, got %v", err)
		} else if !valErr.MissingModules {
			t.Errorf("expected MissingModules=true, got %+v", valErr)
		}
	}

	// Add a module but no lesson
	module := newTestModule(course.ID)
	if err := repo.CreateModule(ctx, module); err != nil {
		t.Fatalf("failed to create module: %v", err)
	}

	// Publishing with module but no lesson should fail
	if _, err := svc.PublishCourse(ctx, educatorID, course.ID); err == nil {
		t.Error("expected error for course with module but no lesson, got nil")
	} else {
		var valErr *service.PublishValidationError
		if !errors.As(err, &valErr) {
			t.Errorf("expected PublishValidationError for course with module but no lesson, got %v", err)
		} else if !valErr.MissingLessons {
			t.Errorf("expected MissingLessons=true, got %+v", valErr)
		}
	}

	// Add a lesson
	lesson := newTestLesson(module.ID)
	if err := repo.CreateLesson(ctx, lesson); err != nil {
		t.Fatalf("failed to create lesson: %v", err)
	}

	// Category is required for publishing
	catID := uuid.New()
	course.CategoryID = &catID

	// Publishing should now succeed
	if _, err := svc.PublishCourse(ctx, educatorID, course.ID); err != nil {
		t.Errorf("expected success for course with module+lesson, got %v", err)
	}
}

func TestDuplicateEnrollmentPrevention(t *testing.T) {
	repo := newMockCourseRepo()
	svc := service.NewService(repo)
	ctx := context.Background()
	educatorID := uuid.New()
	learnerID := uuid.New()

	course := newTestCourse(educatorID)
	course.Status = domain.CourseStatusPublished
	if err := repo.CreateCourse(ctx, course); err != nil {
		t.Fatalf("failed to create course: %v", err)
	}

	// First enrollment should succeed
	_, err := svc.EnrollInCourse(ctx, learnerID, course.ID)
	if err != nil {
		t.Fatalf("expected first enrollment to succeed, got %v", err)
	}

	// Second enrollment should fail with duplicate
	_, err = svc.EnrollInCourse(ctx, learnerID, course.ID)
	if !errors.Is(err, service.ErrDuplicateEnrollment) {
		t.Errorf("expected ErrDuplicateEnrollment, got %v", err)
	}
}

func TestLessonProgressAuthorization(t *testing.T) {
	repo := newMockCourseRepo()
	svc := service.NewService(repo)
	ctx := context.Background()
	educatorID := uuid.New()
	learnerID := uuid.New()
	otherLearnerID := uuid.New()

	course := newTestCourse(educatorID)
	course.Status = domain.CourseStatusPublished
	if err := repo.CreateCourse(ctx, course); err != nil {
		t.Fatalf("failed to create course: %v", err)
	}

	module := newTestModule(course.ID)
	if err := repo.CreateModule(ctx, module); err != nil {
		t.Fatalf("failed to create module: %v", err)
	}

	lesson := newTestLesson(module.ID)
	if err := repo.CreateLesson(ctx, lesson); err != nil {
		t.Fatalf("failed to create lesson: %v", err)
	}

	// Learner enrolls in course
	enrollment, err := svc.EnrollInCourse(ctx, learnerID, course.ID)
	if err != nil {
		t.Fatalf("failed to enroll: %v", err)
	}

	// Learner updates their own progress - should succeed
	if _, err := svc.UpdateLessonProgress(ctx, learnerID, enrollment.ID, lesson.ID, true); err != nil {
		t.Errorf("expected success for learner updating own progress, got %v", err)
	}

	// Other learner tries to update progress for enrollment they don't own
	_, err = svc.EnrollInCourse(ctx, otherLearnerID, course.ID)
	if err != nil {
		t.Fatalf("failed to enroll other learner: %v", err)
	}
	if _, err := svc.UpdateLessonProgress(ctx, otherLearnerID, enrollment.ID, lesson.ID, true); err != service.ErrNotEnrolled {
		t.Errorf("expected ErrNotEnrolled for other learner updating someone else's progress, got %v", err)
	}

	// Non-existent lesson
	if _, err := svc.UpdateLessonProgress(ctx, learnerID, enrollment.ID, uuid.New(), true); err != service.ErrLessonNotFound {
		t.Errorf("expected ErrLessonNotFound for non-existent lesson, got %v", err)
	}

	// Lesson belongs to different course - enrollment mismatch
	otherCourse := newTestCourse(educatorID)
	otherCourse.Status = domain.CourseStatusPublished
	if err := repo.CreateCourse(ctx, otherCourse); err != nil {
		t.Fatalf("failed to create other course: %v", err)
	}
	otherModule := newTestModule(otherCourse.ID)
	if err := repo.CreateModule(ctx, otherModule); err != nil {
		t.Fatalf("failed to create other module: %v", err)
	}
	otherLesson := newTestLesson(otherModule.ID)
	if err := repo.CreateLesson(ctx, otherLesson); err != nil {
		t.Fatalf("failed to create other lesson: %v", err)
	}
	if _, err := svc.UpdateLessonProgress(ctx, learnerID, enrollment.ID, otherLesson.ID, true); err != service.ErrEnrollmentMismatch {
		t.Errorf("expected ErrEnrollmentMismatch for lesson from different course, got %v", err)
	}
}

func TestCertificateOnlyWhenCompleted(t *testing.T) {
	repo := newMockCourseRepo()
	svc := service.NewService(repo)
	ctx := context.Background()
	educatorID := uuid.New()
	learnerID := uuid.New()

	course := newTestCourse(educatorID)
	course.Status = domain.CourseStatusPublished
	if err := repo.CreateCourse(ctx, course); err != nil {
		t.Fatalf("failed to create course: %v", err)
	}

	enrollment, err := svc.EnrollInCourse(ctx, learnerID, course.ID)
	if err != nil {
		t.Fatalf("failed to enroll: %v", err)
	}

	// Certificate for active enrollment should fail
	_, err = svc.IssueCertificate(ctx, learnerID, enrollment.ID)
	if err != service.ErrCertificateAlreadyIssued {
		t.Errorf("expected ErrCertificateAlreadyIssued for active enrollment, got %v", err)
	}

	// Mark enrollment as completed
	enrollment.Status = domain.EnrollmentStatusCompleted
	now := time.Now()
	enrollment.CompletedAt = &now
	enrollment.Progress = 100
	if err := repo.UpdateEnrollment(ctx, enrollment); err != nil {
		t.Fatalf("failed to update enrollment: %v", err)
	}

	// Certificate for completed enrollment should succeed
	cert, err := svc.IssueCertificate(ctx, learnerID, enrollment.ID)
	if err != nil {
		t.Errorf("expected success for certificate issuance, got %v", err)
	}
	if cert.CertificateNumber == "" {
		t.Errorf("expected certificate number to be set")
	}

	// Other learner cannot issue certificate for this enrollment
	otherLearnerID := uuid.New()
	_, err = svc.IssueCertificate(ctx, otherLearnerID, enrollment.ID)
	if err != service.ErrNotEnrolled {
		t.Errorf("expected ErrNotEnrolled for other learner, got %v", err)
	}
}

func TestReviewOnlyWhenEnrolled(t *testing.T) {
	repo := newMockCourseRepo()
	svc := service.NewService(repo)
	ctx := context.Background()
	educatorID := uuid.New()
	learnerID := uuid.New()
	otherUserID := uuid.New()

	course := newTestCourse(educatorID)
	course.Status = domain.CourseStatusPublished
	if err := repo.CreateCourse(ctx, course); err != nil {
		t.Fatalf("failed to create course: %v", err)
	}

	// Non-enrolled user cannot review
	_, err := svc.CreateReview(ctx, otherUserID, course.ID, service.CreateReviewInput{
		Rating:  5,
		Title:   "Great",
		Comment: "Loved it",
	})
	if err != service.ErrNotEnrolled {
		t.Errorf("expected ErrNotEnrolled for non-enrolled user, got %v", err)
	}

	// Enroll the learner
	if _, err := svc.EnrollInCourse(ctx, learnerID, course.ID); err != nil {
		t.Fatalf("failed to enroll: %v", err)
	}

	// Enrolled learner can review
	review, err := svc.CreateReview(ctx, learnerID, course.ID, service.CreateReviewInput{
		Rating:  5,
		Title:   "Great course",
		Comment: "Loved it",
	})
	if err != nil {
		t.Errorf("expected success for enrolled learner review, got %v", err)
	}
	if review.Rating != 5 {
		t.Errorf("expected rating 5, got %d", review.Rating)
	}

	// Duplicate review should fail
	_, err = svc.CreateReview(ctx, learnerID, course.ID, service.CreateReviewInput{
		Rating:  4,
		Title:   "Still good",
		Comment: "Updated",
	})
	if !errors.Is(err, service.ErrDuplicateReview) {
		t.Errorf("expected ErrDuplicateReview, got %v", err)
	}

	// Invalid rating
	_, err = svc.CreateReview(ctx, learnerID, course.ID, service.CreateReviewInput{
		Rating:  6,
		Title:   "Bad",
		Comment: "Too high",
	})
	if err != service.ErrInvalidReviewRating {
		t.Errorf("expected ErrInvalidReviewRating, got %v", err)
	}
}

func TestContentAccessControl(t *testing.T) {
	repo := newMockCourseRepo()
	svc := service.NewService(repo)
	ctx := context.Background()
	educatorID := uuid.New()
	learnerID := uuid.New()

	course := newTestCourse(educatorID)
	course.Status = domain.CourseStatusPublished
	if err := repo.CreateCourse(ctx, course); err != nil {
		t.Fatalf("failed to create course: %v", err)
	}

	module := newTestModule(course.ID)
	if err := repo.CreateModule(ctx, module); err != nil {
		t.Fatalf("failed to create module: %v", err)
	}

	// Preview lesson
	previewLesson := newTestLesson(module.ID)
	previewLesson.IsPreview = true
	previewLesson.Content = "Preview content"
	if err := repo.CreateLesson(ctx, previewLesson); err != nil {
		t.Fatalf("failed to create preview lesson: %v", err)
	}

	// Non-preview lesson
	fullLesson := newTestLesson(module.ID)
	fullLesson.Content = "Full protected content"
	if err := repo.CreateLesson(ctx, fullLesson); err != nil {
		t.Fatalf("failed to create full lesson: %v", err)
	}

	// Preview lesson is accessible to anyone (nil userID)
	if _, err := svc.GetLesson(ctx, previewLesson.ID, uuid.Nil, nil); err != nil {
		t.Errorf("expected preview lesson to be accessible without auth, got %v", err)
	}

	// Non-preview lesson without enrollment should fail
	if _, err := svc.GetLesson(ctx, fullLesson.ID, uuid.Nil, nil); err != service.ErrUnauthorizedContentAccess {
		t.Errorf("expected ErrUnauthorizedContentAccess for non-preview without enrollment, got %v", err)
	}

	// Educator can access full content
	if _, err := svc.GetLesson(ctx, fullLesson.ID, educatorID, nil); err != nil {
		t.Errorf("expected educator to access full content, got %v", err)
	}

	// Enrolled learner can access full content
	enrollment, err := svc.EnrollInCourse(ctx, learnerID, course.ID)
	if err != nil {
		t.Fatalf("failed to enroll: %v", err)
	}
	if _, err := svc.GetLesson(ctx, fullLesson.ID, learnerID, &enrollment.ID); err != nil {
		t.Errorf("expected enrolled learner to access full content, got %v", err)
	}

	// Enrollment mismatch (different course's enrollment)
	otherCourse := newTestCourse(educatorID)
	otherCourse.Status = domain.CourseStatusPublished
	if err := repo.CreateCourse(ctx, otherCourse); err != nil {
		t.Fatalf("failed to create other course: %v", err)
	}
	otherEnrollment, _ := svc.EnrollInCourse(ctx, learnerID, otherCourse.ID)
	if _, err := svc.GetLesson(ctx, fullLesson.ID, learnerID, &otherEnrollment.ID); err != service.ErrEnrollmentMismatch {
		t.Errorf("expected ErrEnrollmentMismatch, got %v", err)
	}
}

func TestCreateCourseRequiresEducatorMembership(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	otherEducatorID := uuid.New()
	institutionID := uuid.New()
	otherInstitutionID := uuid.New()

	// --- Case 1: Valid membership â†’ CreateCourse succeeds ---
	repo := newMockCourseRepo()
	repo.memberships[institutionID] = map[uuid.UUID]bool{educatorID: true}
	svc := service.NewService(repo)

	courseInput := service.CreateCourseInput{
		Title:            "Valid Course",
		Slug:             "valid-course",
		Description:      "A valid course",
		ShortDescription: "Short desc",
		InstitutionID:    uuidPtr(institutionID),
		Level:            domain.CourseLevelBeginner,
		Currency:         "USD",
	}
	_, err := svc.CreateCourse(ctx, educatorID, courseInput)
	if err != nil {
		t.Errorf("expected success for educator with active membership, got %v", err)
	}

	// --- Case 2: Missing membership â†’ ErrEducatorNotInInstitution ---
	repo2 := newMockCourseRepo()
	// No memberships set for this institution
	svc2 := service.NewService(repo2)

	courseInput2 := service.CreateCourseInput{
		Title:            "No Membership Course",
		Slug:             "no-membership-course",
		Description:      "A course without membership",
		ShortDescription: "Short desc",
		InstitutionID:    uuidPtr(institutionID),
		Level:            domain.CourseLevelBeginner,
		Currency:         "USD",
	}
	_, err = svc2.CreateCourse(ctx, educatorID, courseInput2)
	if err != service.ErrEducatorNotInInstitution {
		t.Errorf("expected ErrEducatorNotInInstitution for missing membership, got %v", err)
	}

	// --- Case 3: Unauthorized institution â†’ ErrEducatorNotInInstitution ---
	repo3 := newMockCourseRepo()
	repo3.memberships[institutionID] = map[uuid.UUID]bool{educatorID: true}
	svc3 := service.NewService(repo3)

	courseInput3 := service.CreateCourseInput{
		Title:            "Wrong Institution Course",
		Slug:             "wrong-institution-course",
		Description:      "A course for another institution",
		ShortDescription: "Short desc",
		InstitutionID:    uuidPtr(otherInstitutionID),
		Level:            domain.CourseLevelBeginner,
		Currency:         "USD",
	}
	_, err = svc3.CreateCourse(ctx, educatorID, courseInput3)
	if err != service.ErrEducatorNotInInstitution {
		t.Errorf("expected ErrEducatorNotInInstitution for unauthorized institution, got %v", err)
	}

	// --- Case 4: Educator has membership in institution A, tries institution B ---
	repo4 := newMockCourseRepo()
	repo4.memberships[institutionID] = map[uuid.UUID]bool{educatorID: true}
	repo4.memberships[otherInstitutionID] = map[uuid.UUID]bool{otherEducatorID: true}
	svc4 := service.NewService(repo4)

	courseInput4 := service.CreateCourseInput{
		Title:            "Cross Institution Course",
		Slug:             "cross-institution-course",
		Description:      "Educator not in this institution",
		ShortDescription: "Short desc",
		InstitutionID:    uuidPtr(otherInstitutionID),
		Level:            domain.CourseLevelBeginner,
		Currency:         "USD",
	}
	_, err = svc4.CreateCourse(ctx, educatorID, courseInput4)
	if err != service.ErrEducatorNotInInstitution {
		t.Errorf("expected ErrEducatorNotInInstitution for educator not in target institution, got %v", err)
	}
}

// addMembership is a test helper to register an active membership for an educator in an institution.
func addMembership(repo *mockCourseRepo, institutionID, educatorID uuid.UUID) {
	if repo.memberships[institutionID] == nil {
		repo.memberships[institutionID] = make(map[uuid.UUID]bool)
	}
	repo.memberships[institutionID][educatorID] = true
}

func TestListCoursesAuthorization(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	otherEducatorID := uuid.New()
	institutionID := uuid.New()

	publishedCourse := &domain.Course{
		ID:            uuid.New(),
		Title:         "Published Course",
		Slug:          "published-course",
		Description:   "A published course",
		InstitutionID: uuidPtr(institutionID),
		EducatorID:    educatorID,
		Status:        domain.CourseStatusPublished,
		Level:         domain.CourseLevelBeginner,
		Currency:      "USD",
	}
	draftCourse := &domain.Course{
		ID:            uuid.New(),
		Title:         "Draft Course",
		Slug:          "draft-course",
		Description:   "A draft course",
		InstitutionID: uuidPtr(institutionID),
		EducatorID:    educatorID,
		Status:        domain.CourseStatusDraft,
		Level:         domain.CourseLevelBeginner,
		Currency:      "USD",
	}

	t.Run("unauthenticated published courses succeeds", func(t *testing.T) {
		repo := newMockCourseRepo()
		repo.CreateCourse(ctx, publishedCourse)
		repo.CreateCourse(ctx, draftCourse)
		svc := service.NewService(repo)

		courses, total, err := svc.ListCourses(ctx, uuid.Nil, false, 0, 10, nil)
		if err != nil {
			t.Fatalf("expected success for unauthenticated public listing, got %v", err)
		}
		if total != 1 {
			t.Errorf("expected 1 published course, got %d", total)
		}
		if len(courses) != 1 || courses[0].ID != publishedCourse.ID {
			t.Errorf("expected only published course to be returned")
		}
	})

	t.Run("unauthenticated educator_id filter rejected", func(t *testing.T) {
		repo := newMockCourseRepo()
		svc := service.NewService(repo)

		filters := map[string]interface{}{"educator_id": educatorID.String()}
		_, _, err := svc.ListCourses(ctx, uuid.Nil, false, 0, 10, filters)
		if err != service.ErrUnauthenticated {
			t.Errorf("expected ErrUnauthenticated for unauthenticated educator_id filter, got %v", err)
		}
	})

	t.Run("unauthenticated institution_id filter rejected", func(t *testing.T) {
		repo := newMockCourseRepo()
		svc := service.NewService(repo)

		filters := map[string]interface{}{"institution_id": institutionID.String()}
		_, _, err := svc.ListCourses(ctx, uuid.Nil, false, 0, 10, filters)
		if err != service.ErrUnauthenticated {
			t.Errorf("expected ErrUnauthenticated for unauthenticated institution_id filter, got %v", err)
		}
	})

	t.Run("educator querying another educator's courses rejected", func(t *testing.T) {
		repo := newMockCourseRepo()
		svc := service.NewService(repo)

		filters := map[string]interface{}{"educator_id": otherEducatorID.String()}
		_, _, err := svc.ListCourses(ctx, educatorID, true, 0, 10, filters)
		if err != service.ErrUnauthorized {
			t.Errorf("expected ErrUnauthorized for educator querying another educator's courses, got %v", err)
		}
	})

	t.Run("educator querying own courses succeeds", func(t *testing.T) {
		repo := newMockCourseRepo()
		repo.CreateCourse(ctx, publishedCourse)
		repo.CreateCourse(ctx, draftCourse)
		svc := service.NewService(repo)

		filters := map[string]interface{}{"educator_id": educatorID.String()}
		courses, total, err := svc.ListCourses(ctx, educatorID, true, 0, 10, filters)
		if err != nil {
			t.Fatalf("expected success for educator querying own courses, got %v", err)
		}
		if total != 2 {
			t.Errorf("expected 2 courses (published + draft), got %d", total)
		}
		if len(courses) != 2 {
			t.Errorf("expected 2 courses returned, got %d", len(courses))
		}
	})

	t.Run("institution rep querying another institution's courses rejected", func(t *testing.T) {
		repo := newMockCourseRepo()
		// No memberships set: educator has no active membership in any institution
		svc := service.NewService(repo)

		filters := map[string]interface{}{"institution_id": institutionID.String()}
		_, _, err := svc.ListCourses(ctx, educatorID, true, 0, 10, filters)
		if err != service.ErrUnauthorized {
			t.Errorf("expected ErrUnauthorized for institution rep querying another institution's courses, got %v", err)
		}
	})

	t.Run("educator with institution membership can query institution courses", func(t *testing.T) {
		repo := newMockCourseRepo()
		addMembership(repo, institutionID, educatorID)
		repo.CreateCourse(ctx, publishedCourse)
		svc := service.NewService(repo)

		filters := map[string]interface{}{"institution_id": institutionID.String()}
		_, total, err := svc.ListCourses(ctx, educatorID, true, 0, 10, filters)
		if err != nil {
			t.Fatalf("expected success for educator with institution membership, got %v", err)
		}
		if total != 1 {
			t.Errorf("expected 1 course, got %d", total)
		}
	})

	t.Run("public request for unpublished courses forces published", func(t *testing.T) {
		repo := newMockCourseRepo()
		repo.CreateCourse(ctx, publishedCourse)
		repo.CreateCourse(ctx, draftCourse)
		svc := service.NewService(repo)

		// Even with explicit status=draft, public browsing forces published
		filters := map[string]interface{}{"status": domain.CourseStatusDraft}
		courses, total, err := svc.ListCourses(ctx, uuid.Nil, false, 0, 10, filters)
		if err != nil {
			t.Fatalf("expected success, got %v", err)
		}
		if total != 1 {
			t.Errorf("expected 1 published course, got %d", total)
		}
		if len(courses) != 1 || courses[0].ID != publishedCourse.ID {
			t.Errorf("expected only published course to be returned")
		}
	})
}

/* ---------- Course module tests ---------- */

func TestCreateModule(t *testing.T) {
	repo := newMockCourseRepo()
	svc := service.NewService(repo)
	ctx := context.Background()
	educatorID := uuid.New()
	courseID := uuid.New()

	// Create the course first
	repo.CreateCourse(ctx, &domain.Course{
		ID:            courseID,
		Title:         "Test Course",
		Slug:          "test-course",
		Description:   "A test course",
		InstitutionID: uuidPtr(uuid.New()),
		EducatorID:    educatorID,
		Status:        domain.CourseStatusDraft,
		Level:         domain.CourseLevelBeginner,
		Currency:      "USD",
	})

	// --- Case 1: Successful module creation ---
	moduleInput := service.CreateModuleInput{
		Title:       "Introduction",
		Description: "Learn the basics",
		OrderIndex:  0,
	}
	module, err := svc.CreateCourseModule(ctx, educatorID, courseID, moduleInput)
	if err != nil {
		t.Fatalf("expected success for creating module, got %v", err)
	}
	if module.Title != "Introduction" {
		t.Errorf("expected title 'Introduction', got '%s'", module.Title)
	}
	if module.Description != "Learn the basics" {
		t.Errorf("expected description 'Learn the basics', got '%s'", module.Description)
	}
	if module.OrderIndex != 0 {
		t.Errorf("expected order_index 0, got %d", module.OrderIndex)
	}
	if module.CourseID != courseID {
		t.Errorf("expected course_id %s, got %s", courseID, module.CourseID)
	}

	// --- Case 2: Empty title should be rejected ---
	moduleInput2 := service.CreateModuleInput{
		Title:       "",
		Description: "Some description",
		OrderIndex:  1,
	}
	module2, err := svc.CreateCourseModule(ctx, educatorID, courseID, moduleInput2)
	if err == nil {
		t.Error("expected error creating module with empty title, got nil")
	}
	if module2 != nil {
		t.Errorf("expected nil module when title is empty, got %v", module2)
	}

	// --- Case 3: Whitespace-only title should also be rejected ---
	moduleInput3 := service.CreateModuleInput{
		Title:       "   ",
		Description: "Some description",
		OrderIndex:  2,
	}
	module3, err3 := svc.CreateCourseModule(ctx, educatorID, courseID, moduleInput3)
	if err3 == nil {
		t.Error("expected error creating module with whitespace-only title, got nil")
	}
	if module3 != nil {
		t.Errorf("expected nil module when title is whitespace-only, got %v", module3)
	}

	// --- Case 3: Invalid inputs (empty title) with non-existent course ---
	// Use a different course ID that doesn't exist
	nonExistentCourseID := uuid.New()
	moduleInput4 := service.CreateModuleInput{
		Title:       "",
		Description: "Some description",
		OrderIndex:  1,
	}
	_, err = svc.CreateCourseModule(ctx, educatorID, nonExistentCourseID, moduleInput4)
	if !errors.Is(err, service.ErrCourseNotFound) && err != nil {
		t.Logf("got error for empty title with non-existent course: %v", err)
	}
}

func TestListCourseModules(t *testing.T) {
	repo := newMockCourseRepo()
	svc := service.NewService(repo)
	ctx := context.Background()
	educatorID := uuid.New()
	courseID := uuid.New()

	// Create a course first
	repo.CreateCourse(ctx, &domain.Course{
		ID:            courseID,
		Title:         "Test Course",
		Slug:          "test-course",
		Description:   "A test course",
		InstitutionID: uuidPtr(uuid.New()),
		EducatorID:    educatorID,
		Status:        domain.CourseStatusDraft,
		Level:         domain.CourseLevelBeginner,
		Currency:      "USD",
	})

	// --- Case 1: List modules for a course with no modules ---
	modules, err := svc.ListCourseModules(ctx, courseID, educatorID)
	if err != nil {
		t.Fatalf("expected success listing modules for course with no modules, got %v", err)
	}
	if len(modules) != 0 {
		t.Errorf("expected 0 modules, got %d", len(modules))
	}
	if len(modules) != 0 {
		t.Errorf("expected empty modules list, got %d modules", len(modules))
	}

	// --- Case 2: List modules after creating some ---
	mod1 := newTestModule(courseID)
	mod1.Title = "Module 1"
	mod1.OrderIndex = 0
	repo.CreateModule(ctx, mod1)

	mod2 := newTestModule(courseID)
	mod2.Title = "Module 2"
	mod2.OrderIndex = 1
	repo.CreateModule(ctx, mod2)

	mod3 := newTestModule(courseID)
	mod3.Title = "Module 3"
	mod3.OrderIndex = 2
	repo.CreateModule(ctx, mod3)

	modules, err = svc.ListCourseModules(ctx, courseID, educatorID)
	if err != nil {
		t.Fatalf("expected success listing modules, got %v", err)
	}
	if len(modules) != 3 {
		t.Errorf("expected 3 modules, got %d", len(modules))
	}
	// Verify ordering by order_index ASC
	if modules[0].Title != "Module 1" || modules[0].OrderIndex != 0 {
		t.Errorf("expected first module to be 'Module 1' with order_index 0, got %s (order_index %d)", modules[0].Title, modules[0].OrderIndex)
	}
	if modules[1].Title != "Module 2" || modules[1].OrderIndex != 1 {
		t.Errorf("expected second module to be 'Module 2' with order_index 1, got %s (order_index %d)", modules[1].Title, modules[1].OrderIndex)
	}
	if modules[2].Title != "Module 3" || modules[2].OrderIndex != 2 {
		t.Errorf("expected third module to be 'Module 3' with order_index 2, got %s (order_index %d)", modules[2].Title, modules[2].OrderIndex)
	}

	// --- Case 3: Modules for another course should not appear ---
	otherCourseID := uuid.New()
	otherCourseMod := newTestModule(otherCourseID)
	otherCourseMod.Title = "Other Course Module"
	repo.CreateModule(ctx, otherCourseMod)

	modules, err = svc.ListCourseModules(ctx, courseID, educatorID)
	if err != nil {
		t.Fatalf("expected success listing modules, got %v", err)
	}
	if len(modules) != 3 {
		t.Errorf("expected 3 modules (only for course), got %d", len(modules))
	}
}

func TestUpdateModule(t *testing.T) {
	repo := newMockCourseRepo()
	svc := service.NewService(repo)
	ctx := context.Background()
	educatorID := uuid.New()
	courseID := uuid.New()

	// Create a course and module
	repo.CreateCourse(ctx, &domain.Course{
		ID:            courseID,
		Title:         "Test Course",
		Slug:          "test-course",
		Description:   "A test course",
		InstitutionID: uuidPtr(uuid.New()),
		EducatorID:    educatorID,
		Status:        domain.CourseStatusDraft,
		Level:         domain.CourseLevelBeginner,
		Currency:      "USD",
	})
	module := newTestModule(courseID)
	module.Title = "Original Title"
	module.Description = "Original Description"
	module.OrderIndex = 0
	repo.CreateModule(ctx, module)

	// --- Case 1: Successful module update ---
	updateInput := service.UpdateModuleInput{
		Title:       "Updated Title",
		Description: "Updated Description",
		OrderIndex:  1,
	}
	updatedModule, err := svc.UpdateCourseModule(ctx, educatorID, module.ID, updateInput)
	if err != nil {
		t.Fatalf("expected success updating module, got %v", err)
	}
	if updatedModule.Title != "Updated Title" {
		t.Errorf("expected title 'Updated Title', got '%s'", updatedModule.Title)
	}
	if updatedModule.Description != "Updated Description" {
		t.Errorf("expected description 'Updated Description', got '%s'", updatedModule.Description)
	}
	if updatedModule.OrderIndex != 1 {
		t.Errorf("expected order_index 1, got %d", updatedModule.OrderIndex)
	}

	// --- Case 2: Update nonexistent module ---
	_, err = svc.UpdateCourseModule(ctx, educatorID, uuid.New(), updateInput)
	if err == nil {
		t.Error("expected error for updating nonexistent module, got nil")
	} else {
		t.Logf("got expected error for nonexistent module: %v", err)
	}
}

func TestDeleteModule(t *testing.T) {
	repo := newMockCourseRepo()
	svc := service.NewService(repo)
	ctx := context.Background()
	educatorID := uuid.New()
	courseID := uuid.New()

	// Create a course and module
	repo.CreateCourse(ctx, &domain.Course{
		ID:            courseID,
		Title:         "Test Course",
		Slug:          "test-course",
		Description:   "A test course",
		InstitutionID: uuidPtr(uuid.New()),
		EducatorID:    educatorID,
		Status:        domain.CourseStatusDraft,
		Level:         domain.CourseLevelBeginner,
		Currency:      "USD",
	})
	module := newTestModule(courseID)
	repo.CreateModule(ctx, module)

	// --- Case 1: Successful module deletion ---
	err := svc.DeleteCourseModule(ctx, educatorID, module.ID)
	if err != nil {
		t.Fatalf("expected success deleting module, got %v", err)
	}

	// Verify module is gone
	modules, err := svc.ListCourseModules(ctx, courseID, educatorID)
	if err != nil {
		t.Fatalf("expected success listing modules after deletion, got %v", err)
	}
	if len(modules) != 0 {
		t.Errorf("expected 0 modules after deletion, got %d", len(modules))
	}
	if len(modules) != 0 {
		t.Errorf("expected empty modules list after deletion, got %d modules", len(modules))
	}

	// --- Case 2: Delete nonexistent module ---
	err = svc.DeleteCourseModule(ctx, educatorID, uuid.New())
	if err == nil {
		t.Error("expected error for deleting nonexistent module, got nil")
	} else {
		t.Logf("got expected error for nonexistent module: %v", err)
	}
}

func TestModuleOwnership(t *testing.T) {
	repo := newMockCourseRepo()
	svc := service.NewService(repo)
	ctx := context.Background()
	educatorID := uuid.New()
	otherEducatorID := uuid.New()
	courseID := uuid.New()

	// Create a course owned by educatorID
	repo.CreateCourse(ctx, &domain.Course{
		ID:            courseID,
		Title:         "Test Course",
		Slug:          "test-course",
		Description:   "A test course",
		InstitutionID: uuidPtr(uuid.New()),
		EducatorID:    educatorID,
		Status:        domain.CourseStatusDraft,
		Level:         domain.CourseLevelBeginner,
		Currency:      "USD",
	})

	// --- Case 1: Other educator cannot create module for this course ---
	moduleInput := service.CreateModuleInput{
		Title:       "Unauthorized Module",
		Description: "Should not be created",
		OrderIndex:  0,
	}
	_, err := svc.CreateCourseModule(ctx, otherEducatorID, courseID, moduleInput)
	if err == nil {
		t.Error("expected error when other educator creates module, got nil")
	} else {
		t.Logf("got expected error: %v", err)
	}

	// --- Case 2: Other educator cannot update module ---
	module := newTestModule(courseID)
	repo.CreateModule(ctx, module)
	updateInput := service.UpdateModuleInput{
		Title:       "Should Not Update",
		Description: "",
		OrderIndex:  0,
	}
	_, err = svc.UpdateCourseModule(ctx, otherEducatorID, module.ID, updateInput)
	if err == nil {
		t.Error("expected error when other educator updates module, got nil")
	} else {
		t.Logf("got expected error: %v", err)
	}

	// --- Case 3: Other educator cannot delete module ---
	err = svc.DeleteCourseModule(ctx, otherEducatorID, module.ID)
	if err == nil {
		t.Error("expected error when other educator deletes module, got nil")
	} else {
		t.Logf("got expected error: %v", err)
	}
}

/* ---------- Review workflow tests ---------- */

func TestSubmitCourseForReview(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	otherEducatorID := uuid.New()
	institutionID := uuid.New()

	repo := newMockCourseRepo()
	repo.memberships[institutionID] = map[uuid.UUID]bool{educatorID: true}
	svc := service.NewService(repo)

	// Helper to create a valid course with module and lesson
	createValidCourse := func(educatorID uuid.UUID, status string) (*domain.Course, *domain.CourseModule, *domain.Lesson) {
		course := newTestCourse(educatorID)
		course.InstitutionID = &institutionID
		categoryID := uuid.New()
		course.CategoryID = &categoryID
		course.Status = status

		module := newTestModule(course.ID)
		lesson := newTestLesson(module.ID)

		repo.CreateCourse(ctx, course)
		repo.CreateModule(ctx, module)
		repo.CreateLesson(ctx, lesson)

		return course, module, lesson
	}

	// --- Case 1: Educator submits their own draft course for review ---
	course, _, _ := createValidCourse(educatorID, domain.CourseStatusDraft)
	submittedCourse, err := svc.SubmitCourseForReview(ctx, educatorID, course.ID)
	if err != nil {
		t.Fatalf("expected success submitting draft course for review, got %v", err)
	}
	if submittedCourse.Status != domain.CourseStatusPendingReview {
		t.Errorf("expected status pending_review, got %s", submittedCourse.Status)
	}

	// --- Case 2: Cannot submit already published course ---
	publishedCourse, _, _ := createValidCourse(educatorID, domain.CourseStatusPublished)
	if _, err := svc.SubmitCourseForReview(ctx, educatorID, publishedCourse.ID); err != service.ErrInvalidStatusTransition {
		t.Errorf("expected ErrInvalidStatusTransition for published course, got %v", err)
	}

	// --- Case 3: Cannot submit archived course ---
	archivedCourse, _, _ := createValidCourse(educatorID, domain.CourseStatusArchived)
	if _, err := svc.SubmitCourseForReview(ctx, educatorID, archivedCourse.ID); err != service.ErrInvalidStatusTransition {
		t.Errorf("expected ErrInvalidStatusTransition for archived course, got %v", err)
	}

	// --- Case 4: Cannot submit course without category ---
	noCategoryCourse := newTestCourse(educatorID)
	noCategoryCourse.ID = uuid.New()
	noCategoryCourse.InstitutionID = &institutionID
	noCategoryCourse.CategoryID = nil
	repo.CreateCourse(ctx, noCategoryCourse)
	repo.CreateModule(ctx, newTestModule(noCategoryCourse.ID))
	moduleNoCat := repo.modules[noCategoryCourse.ID]
	if moduleNoCat != nil {
		repo.CreateLesson(ctx, newTestLesson(moduleNoCat.ID))
	}

	if _, err := svc.SubmitCourseForReview(ctx, educatorID, noCategoryCourse.ID); err == nil {
		t.Error("expected error for course without category, got nil")
	} else {
		var valErr *service.PublishValidationError
		if !errors.As(err, &valErr) {
			t.Errorf("expected PublishValidationError for course without category, got %v", err)
		} else if !valErr.MissingCategory {
			t.Errorf("expected MissingCategory=true, got %+v", valErr)
		}
	}

	// --- Case 5: Cannot submit course without modules ---
	noModuleCourse := newTestCourse(educatorID)
	noModuleCourse.ID = uuid.New()
	noModuleCourse.InstitutionID = &institutionID
	catID := uuid.New()
	noModuleCourse.CategoryID = &catID
	repo.CreateCourse(ctx, noModuleCourse)

	if _, err := svc.SubmitCourseForReview(ctx, educatorID, noModuleCourse.ID); err == nil {
		t.Error("expected error for course without modules, got nil")
	} else {
		var valErr *service.PublishValidationError
		if !errors.As(err, &valErr) {
			t.Errorf("expected PublishValidationError for course without modules, got %v", err)
		} else if !valErr.MissingModules {
			t.Errorf("expected MissingModules=true, got %+v", valErr)
		}
	}

	// --- Case 6: Cannot submit course with module but no lessons ---
	noLessonCourse := newTestCourse(educatorID)
	noLessonCourse.ID = uuid.New()
	noLessonCourse.InstitutionID = &institutionID
	catID2 := uuid.New()
	noLessonCourse.CategoryID = &catID2
	repo.CreateCourse(ctx, noLessonCourse)
	repo.CreateModule(ctx, newTestModule(noLessonCourse.ID))

	if _, err := svc.SubmitCourseForReview(ctx, educatorID, noLessonCourse.ID); err == nil {
		t.Error("expected error for course with module but no lessons, got nil")
	} else {
		var valErr *service.PublishValidationError
		if !errors.As(err, &valErr) {
			t.Errorf("expected PublishValidationError for course with module but no lessons, got %v", err)
		} else if !valErr.MissingLessons {
			t.Errorf("expected MissingLessons=true, got %+v", valErr)
		}
	}

	// --- Case 7: Other educator cannot submit someone else's course ---
	if _, err := svc.SubmitCourseForReview(ctx, otherEducatorID, course.ID); err != service.ErrCourseNotFound {
		t.Errorf("expected ErrCourseNotFound for other educator submitting course, got %v", err)
	}

	// --- Case 8: Can resubmit from revision_required status ---
	revisionCourse, _, _ := createValidCourse(educatorID, domain.CourseStatusRevisionRequired)
	resubmittedCourse, err := svc.SubmitCourseForReview(ctx, educatorID, revisionCourse.ID)
	if err != nil {
		t.Fatalf("expected success resubmitting revision_required course, got %v", err)
	}
	if resubmittedCourse.Status != domain.CourseStatusPendingReview {
		t.Errorf("expected status pending_review after resubmission, got %s", resubmittedCourse.Status)
	}
}

func TestListPendingReviewCourses(t *testing.T) {
	ctx := context.Background()
	adminID := uuid.New()

	repo := newMockCourseRepo()
	svc := service.NewService(repo)

	// Create courses with different statuses
	publishedCourse := newTestCourse(uuid.New())
	publishedCourse.ID = uuid.New()
	publishedCourse.Status = domain.CourseStatusPublished

	draftCourse := newTestCourse(uuid.New())
	draftCourse.ID = uuid.New()
	draftCourse.Status = domain.CourseStatusDraft

	pendingCourse1 := newTestCourse(uuid.New())
	pendingCourse1.ID = uuid.New()
	pendingCourse1.Status = domain.CourseStatusPendingReview

	pendingCourse2 := newTestCourse(uuid.New())
	pendingCourse2.ID = uuid.New()
	pendingCourse2.Status = domain.CourseStatusPendingReview

	repo.CreateCourse(ctx, publishedCourse)
	repo.CreateCourse(ctx, draftCourse)
	repo.CreateCourse(ctx, pendingCourse1)
	repo.CreateCourse(ctx, pendingCourse2)

	courses, total, err := svc.ListPendingReviewCourses(ctx, adminID, 0, 10)
	if err != nil {
		t.Fatalf("expected success listing pending review courses, got %v", err)
	}
	if total != 2 {
		t.Errorf("expected 2 pending review courses, got %d", total)
	}
	if len(courses) != 2 {
		t.Errorf("expected 2 courses returned, got %d", len(courses))
	}

	// Verify only pending_review courses are returned
	for _, c := range courses {
		if c.Status != domain.CourseStatusPendingReview {
			t.Errorf("expected only pending_review courses, got %s", c.Status)
		}
	}
}

func TestApproveCourse(t *testing.T) {
	ctx := context.Background()
	adminID := uuid.New()
	educatorID := uuid.New()

	repo := newMockCourseRepo()
	svc := service.NewService(repo)

	// Create a pending review course
	course := newTestCourse(educatorID)
	course.ID = uuid.New()
	course.Status = domain.CourseStatusPendingReview
	repo.CreateCourse(ctx, course)

	// --- Case 1: Admin approves pending review course ---
	approvedCourse, err := svc.ApproveCourse(ctx, adminID, course.ID)
	if err != nil {
		t.Fatalf("expected success approving course, got %v", err)
	}
	if approvedCourse.Status != domain.CourseStatusPublished {
		t.Errorf("expected status published after approval, got %s", approvedCourse.Status)
	}
	if approvedCourse.ReviewedBy == nil || *approvedCourse.ReviewedBy != adminID {
		t.Errorf("expected reviewed_by to be adminID")
	}
	if approvedCourse.ReviewDecision != "approved" {
		t.Errorf("expected review_decision 'approved', got %s", approvedCourse.ReviewDecision)
	}

	// --- Case 2: Cannot approve non-pending course ---
	draftCourse := newTestCourse(educatorID)
	draftCourse.ID = uuid.New()
	draftCourse.Status = domain.CourseStatusDraft
	repo.CreateCourse(ctx, draftCourse)

	if _, err := svc.ApproveCourse(ctx, adminID, draftCourse.ID); err != service.ErrCourseNotPendingReview {
		t.Errorf("expected ErrCourseNotPendingReview for draft course, got %v", err)
	}

	// --- Case 3: Cannot approve non-existent course ---
	if _, err := svc.ApproveCourse(ctx, adminID, uuid.New()); err != service.ErrCourseNotPendingReview {
		t.Errorf("expected ErrCourseNotPendingReview for non-existent course, got %v", err)
	}
}

// TestApproveCourseV2DemotesV1 is the regression test for the v2-publish
// blocker: approving a second version used to fail silently on real
// PostgreSQL — v1 was never demoted, so v2 hit the partial unique index
// uq_course_versions_one_published and the error was swallowed while the
// API returned success and v2 stayed pending_review. Approving v2 must
// now demote v1 to archived, publish v2, pin the course to v2, and leave
// learners enrolled on v1 pinned to v1.
func TestApproveCourseV2DemotesV1(t *testing.T) {
	ctx := context.Background()
	adminID := uuid.New()
	educatorID := uuid.New()
	learnerID := uuid.New()

	repo := newMockCourseRepo()
	repo.admins[adminID] = true
	svc := service.NewService(repo)

	course, err := svc.CreateCourse(ctx, educatorID, service.CreateCourseInput{
		Title: "Versioned Course", Slug: "versioned-course", Description: "desc",
		ProviderType: domain.ProviderTypeIndependent, Level: domain.CourseLevelBeginner, Currency: "USD",
	})
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	course.CategoryID = func() *uuid.UUID { id := uuid.New(); return &id }()
	_ = repo.UpdateCourse(ctx, course)
	module := newTestModule(course.ID)
	_ = repo.CreateModule(ctx, module)
	_ = repo.CreateLesson(ctx, newTestLesson(module.ID))

	// v1: submit and approve.
	if _, err := svc.SubmitCourseForReview(ctx, educatorID, course.ID); err != nil {
		t.Fatalf("submit v1: %v", err)
	}
	v1ID := *course.CurrentVersionID
	if _, err := svc.ApproveCourse(ctx, adminID, course.ID); err != nil {
		t.Fatalf("approve v1: %v", err)
	}
	v1, _ := repo.GetCourseVersionByID(ctx, v1ID)
	if v1.Status != domain.VersionStatusPublished {
		t.Fatalf("v1 status = %q, want published", v1.Status)
	}

	// A learner enrolls on v1 and must stay pinned to it.
	enrollment, err := svc.EnrollInCourse(ctx, learnerID, course.ID)
	if err != nil {
		t.Fatalf("enroll on v1: %v", err)
	}
	if enrollment.CourseVersionID == nil || *enrollment.CourseVersionID != v1ID {
		t.Fatalf("enrollment pinned to %v, want v1 %v", enrollment.CourseVersionID, v1ID)
	}

	// v2: new draft from published v1, submit, approve.
	v2, err := svc.CreateNewDraftVersion(ctx, educatorID, course.ID)
	if err != nil {
		t.Fatalf("new draft v2: %v", err)
	}
	if v2.VersionNumber != 2 || v2.Status != domain.VersionStatusDraft {
		t.Fatalf("v2 = %d/%q, want 2/draft", v2.VersionNumber, v2.Status)
	}
	if _, err := svc.SubmitCourseForReview(ctx, educatorID, course.ID); err != nil {
		t.Fatalf("submit v2: %v", err)
	}
	approved, err := svc.ApproveCourse(ctx, adminID, course.ID)
	if err != nil {
		t.Fatalf("approve v2 must succeed, got %v", err)
	}
	if approved.Status != domain.CourseStatusPublished {
		t.Errorf("course status = %q, want published", approved.Status)
	}
	if approved.PublishedVersionID == nil || *approved.PublishedVersionID != v2.ID {
		t.Errorf("course pinned to %v, want v2 %v", approved.PublishedVersionID, v2.ID)
	}
	v2After, _ := repo.GetCourseVersionByID(ctx, v2.ID)
	if v2After.Status != domain.VersionStatusPublished {
		t.Errorf("v2 status = %q, want published (was silently left pending_review)", v2After.Status)
	}
	v1After, _ := repo.GetCourseVersionByID(ctx, v1ID)
	if v1After.Status != domain.VersionStatusArchived {
		t.Errorf("v1 status = %q, want archived after v2 publish", v1After.Status)
	}
	pinned, _ := repo.GetEnrollmentByID(ctx, enrollment.ID)
	if pinned.CourseVersionID == nil || *pinned.CourseVersionID != v1ID {
		t.Errorf("enrollment moved to %v, must stay pinned to v1 %v", pinned.CourseVersionID, v1ID)
	}
}

// TestIndependentCourseInAdminPendingReviewAndApprove covers Issue 3 at
// the service layer: an independent educator's course (provider_type
// 'independent', NULL institution_id) must appear in the admin
// pending-review list and the admin approve must publish it, exactly like
// an institution-owned course. The service never assumed a non-null
// institution; the live failure was the router prefix (see
// internal/api/http/router_test.go), but this pins the service behaviour
// the admin flow depends on.
func TestIndependentCourseInAdminPendingReviewAndApprove(t *testing.T) {
	ctx := context.Background()
	adminID := uuid.New()
	educatorID := uuid.New()

	repo := newMockCourseRepo()
	repo.admins[adminID] = true
	svc := service.NewService(repo)

	// Independent pending course: no institution, stage set, priced.
	independent := newTestCourse(educatorID)
	independent.ID = uuid.New()
	independent.ProviderType = domain.ProviderTypeIndependent
	independent.InstitutionID = nil
	independent.SkillsStage = domain.SkillsStage1
	independent.Status = domain.CourseStatusPendingReview
	independent.Price = func() *float64 { p := 500.0; return &p }()
	independent.Currency = "ETB"
	independent.AccessType = domain.CourseAccessTypePremium
	repo.CreateCourse(ctx, independent)

	// An institution-owned pending course alongside it.
	institutionID := uuid.New()
	institutionOwned := newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusPendingReview)

	courses, total, err := svc.ListPendingReviewCourses(ctx, adminID, 0, 10)
	if err != nil {
		t.Fatalf("listing pending review courses failed: %v", err)
	}
	if total != 2 {
		t.Fatalf("expected 2 pending review courses, got %d", total)
	}
	seen := map[uuid.UUID]bool{}
	for _, c := range courses {
		seen[c.ID] = true
	}
	if !seen[independent.ID] {
		t.Errorf("independent course %s missing from admin pending-review list", independent.ID)
	}
	if !seen[institutionOwned.ID] {
		t.Errorf("institution course %s missing from admin pending-review list", institutionOwned.ID)
	}

	approved, err := svc.ApproveCourse(ctx, adminID, independent.ID)
	if err != nil {
		t.Fatalf("admin approve of independent course failed: %v", err)
	}
	if approved.Status != domain.CourseStatusPublished {
		t.Errorf("approved independent course status = %q, want published", approved.Status)
	}
	if approved.ProviderType != domain.ProviderTypeIndependent || approved.InstitutionID != nil {
		t.Errorf("approve must not change provider: provider_type=%q institution_id=%v", approved.ProviderType, approved.InstitutionID)
	}
	stored, err := repo.GetCourseByID(ctx, independent.ID)
	if err != nil {
		t.Fatalf("re-reading approved independent course failed: %v", err)
	}
	if stored.Status != domain.CourseStatusPublished {
		t.Errorf("stored independent course status = %q, want published", stored.Status)
	}
}

// TestAccessTypeDerivedFromPrice covers Issue 1: access_type is derived
// from the price on create and re-derived when the price changes on
// update, so a priced course is never stored as 'free' (which made the
// preview/detail page show "Free" and hide the price and currency).
func TestAccessTypeDerivedFromPrice(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	repo := newMockCourseRepo()
	svc := service.NewService(repo)

	price := func(v float64) *float64 { return &v }

	// Priced create -> premium.
	priced, err := svc.CreateCourse(ctx, educatorID, service.CreateCourseInput{
		Title: "Priced Course", Slug: "priced-course", Description: "priced",
		ProviderType: domain.ProviderTypeIndependent, SkillsStage: domain.SkillsStage1,
		Price: price(750), Currency: "USD", Level: domain.CourseLevelBeginner,
	})
	if err != nil {
		t.Fatalf("priced create failed: %v", err)
	}
	if priced.AccessType != domain.CourseAccessTypePremium {
		t.Errorf("priced create access_type = %q, want premium", priced.AccessType)
	}

	// Free create -> free.
	free, err := svc.CreateCourse(ctx, educatorID, service.CreateCourseInput{
		Title: "Free Course", Slug: "free-course", Description: "free",
		ProviderType: domain.ProviderTypeIndependent, SkillsStage: domain.SkillsStage1,
		Price: price(0), Currency: "ETB", Level: domain.CourseLevelBeginner,
	})
	if err != nil {
		t.Fatalf("free create failed: %v", err)
	}
	if free.AccessType != domain.CourseAccessTypeFree {
		t.Errorf("free create access_type = %q, want free", free.AccessType)
	}

	// Update price 750 -> 0 re-derives to free.
	updated, err := svc.UpdateCourse(ctx, educatorID, priced.ID, service.UpdateCourseInput{Price: price(0)})
	if err != nil {
		t.Fatalf("update price to 0 failed: %v", err)
	}
	if updated.AccessType != domain.CourseAccessTypeFree {
		t.Errorf("after price -> 0, access_type = %q, want free", updated.AccessType)
	}

	// Update price 0 -> 1200 re-derives to premium.
	updated, err = svc.UpdateCourse(ctx, educatorID, free.ID, service.UpdateCourseInput{Price: price(1200), Currency: "ETB"})
	if err != nil {
		t.Fatalf("update price to 1200 failed: %v", err)
	}
	if updated.AccessType != domain.CourseAccessTypePremium {
		t.Errorf("after price -> 1200, access_type = %q, want premium", updated.AccessType)
	}
	if updated.Currency != "ETB" {
		t.Errorf("after price update, currency = %q, want ETB", updated.Currency)
	}
}

func TestRequestCourseRevisions(t *testing.T) {
	ctx := context.Background()
	adminID := uuid.New()
	educatorID := uuid.New()

	repo := newMockCourseRepo()
	svc := service.NewService(repo)

	// Create a pending review course
	course := newTestCourse(educatorID)
	course.ID = uuid.New()
	course.Status = domain.CourseStatusPendingReview
	repo.CreateCourse(ctx, course)

	// --- Case 1: Admin requests revisions with feedback ---
	feedback := "Please add more content to module 1"
	revisedCourse, err := svc.RequestCourseRevisions(ctx, adminID, course.ID, feedback)
	if err != nil {
		t.Fatalf("expected success requesting revisions, got %v", err)
	}
	if revisedCourse.Status != domain.CourseStatusRevisionRequired {
		t.Errorf("expected status revision_required, got %s", revisedCourse.Status)
	}
	if revisedCourse.ReviewedBy == nil || *revisedCourse.ReviewedBy != adminID {
		t.Errorf("expected reviewed_by to be adminID")
	}
	if revisedCourse.ReviewDecision != "revision_requested" {
		t.Errorf("expected review_decision 'revision_requested', got %s", revisedCourse.ReviewDecision)
	}
	if revisedCourse.ReviewFeedback != feedback {
		t.Errorf("expected review_feedback '%s', got %s", feedback, revisedCourse.ReviewFeedback)
	}

	// --- Case 2: Cannot request revisions without feedback ---
	course2 := newTestCourse(educatorID)
	course2.ID = uuid.New()
	course2.Status = domain.CourseStatusPendingReview
	repo.CreateCourse(ctx, course2)

	if _, err := svc.RequestCourseRevisions(ctx, adminID, course2.ID, ""); err != service.ErrReviewFeedbackRequired {
		t.Errorf("expected ErrReviewFeedbackRequired for empty feedback, got %v", err)
	}

	if _, err := svc.RequestCourseRevisions(ctx, adminID, course2.ID, "   "); err != service.ErrReviewFeedbackRequired {
		t.Errorf("expected ErrReviewFeedbackRequired for whitespace-only feedback, got %v", err)
	}

	// --- Case 3: Cannot request revisions for non-pending course ---
	draftCourse := newTestCourse(educatorID)
	draftCourse.ID = uuid.New()
	draftCourse.Status = domain.CourseStatusDraft
	repo.CreateCourse(ctx, draftCourse)

	if _, err := svc.RequestCourseRevisions(ctx, adminID, draftCourse.ID, "feedback"); err != service.ErrCourseNotPendingReview {
		t.Errorf("expected ErrCourseNotPendingReview for draft course, got %v", err)
	}
}

func TestRejectCourse(t *testing.T) {
	ctx := context.Background()
	adminID := uuid.New()
	educatorID := uuid.New()

	repo := newMockCourseRepo()
	svc := service.NewService(repo)

	// Create a pending review course
	course := newTestCourse(educatorID)
	course.ID = uuid.New()
	course.Status = domain.CourseStatusPendingReview
	repo.CreateCourse(ctx, course)

	// --- Case 1: Admin rejects pending review course with reason ---
	reason := "Course does not meet quality standards"
	rejectedCourse, err := svc.RejectCourse(ctx, adminID, course.ID, reason)
	if err != nil {
		t.Fatalf("expected success rejecting course, got %v", err)
	}
	if rejectedCourse.Status != domain.CourseStatusRejected {
		t.Errorf("expected status rejected, got %s", rejectedCourse.Status)
	}
	if rejectedCourse.ReviewedBy == nil || *rejectedCourse.ReviewedBy != adminID {
		t.Errorf("expected reviewed_by to be adminID")
	}
	if rejectedCourse.ReviewDecision != "rejected" {
		t.Errorf("expected review_decision 'rejected', got %s", rejectedCourse.ReviewDecision)
	}
	if rejectedCourse.ReviewFeedback != reason {
		t.Errorf("expected review_feedback '%s', got %s", reason, rejectedCourse.ReviewFeedback)
	}

	// --- Case 2: Cannot reject without reason ---
	course2 := newTestCourse(educatorID)
	course2.ID = uuid.New()
	course2.Status = domain.CourseStatusPendingReview
	repo.CreateCourse(ctx, course2)

	if _, err := svc.RejectCourse(ctx, adminID, course2.ID, ""); err != service.ErrReviewFeedbackRequired {
		t.Errorf("expected ErrReviewFeedbackRequired for empty reason, got %v", err)
	}

	if _, err := svc.RejectCourse(ctx, adminID, course2.ID, "   "); err != service.ErrReviewFeedbackRequired {
		t.Errorf("expected ErrReviewFeedbackRequired for whitespace-only reason, got %v", err)
	}

	// --- Case 3: Cannot reject non-pending course ---
	draftCourse := newTestCourse(educatorID)
	draftCourse.ID = uuid.New()
	draftCourse.Status = domain.CourseStatusDraft
	repo.CreateCourse(ctx, draftCourse)

	if _, err := svc.RejectCourse(ctx, adminID, draftCourse.ID, "reason"); err != service.ErrCourseNotPendingReview {
		t.Errorf("expected ErrCourseNotPendingReview for draft course, got %v", err)
	}
}

func TestReviewWorkflowStatusTransitions(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	adminID := uuid.New()
	institutionID := uuid.New()

	repo := newMockCourseRepo()
	repo.memberships[institutionID] = map[uuid.UUID]bool{educatorID: true}
	svc := service.NewService(repo)

	// Create a valid course
	course := newTestCourse(educatorID)
	course.ID = uuid.New()
	course.InstitutionID = &institutionID
	categoryID := uuid.New()
	course.CategoryID = &categoryID

	module := newTestModule(course.ID)
	lesson := newTestLesson(module.ID)

	repo.CreateCourse(ctx, course)
	repo.CreateModule(ctx, module)
	repo.CreateLesson(ctx, lesson)

	// Submit for review (draft -> pending_review)
	course, err := svc.SubmitCourseForReview(ctx, educatorID, course.ID)
	if err != nil {
		t.Fatalf("submit for review failed: %v", err)
	}
	if course.Status != domain.CourseStatusPendingReview {
		t.Errorf("expected pending_review, got %s", course.Status)
	}

	// Approve (pending_review -> published)
	course, err = svc.ApproveCourse(ctx, adminID, course.ID)
	if err != nil {
		t.Fatalf("approve failed: %v", err)
	}
	if course.Status != domain.CourseStatusPublished {
		t.Errorf("expected published, got %s", course.Status)
	}

	// Create another course for rejection path
	course2 := newTestCourse(educatorID)
	course2.ID = uuid.New()
	course2.InstitutionID = &institutionID
	catID2 := uuid.New()
	course2.CategoryID = &catID2
	repo.CreateCourse(ctx, course2)
	module2 := newTestModule(course2.ID)
	repo.CreateModule(ctx, module2)
	repo.CreateLesson(ctx, newTestLesson(module2.ID))

	// Submit for review
	course2, err = svc.SubmitCourseForReview(ctx, educatorID, course2.ID)
	if err != nil {
		t.Fatalf("submit for review failed: %v", err)
	}

	// Request revisions (pending_review -> revision_required)
	course2, err = svc.RequestCourseRevisions(ctx, adminID, course2.ID, "Needs more content")
	if err != nil {
		t.Fatalf("request revisions failed: %v", err)
	}
	if course2.Status != domain.CourseStatusRevisionRequired {
		t.Errorf("expected revision_required, got %s", course2.Status)
	}

	// Resubmit (revision_required -> pending_review)
	course2, err = svc.SubmitCourseForReview(ctx, educatorID, course2.ID)
	if err != nil {
		t.Fatalf("resubmit failed: %v", err)
	}
	if course2.Status != domain.CourseStatusPendingReview {
		t.Errorf("expected pending_review after resubmit, got %s", course2.Status)
	}

	// Reject (pending_review -> rejected)
	course2, err = svc.RejectCourse(ctx, adminID, course2.ID, "Not up to standards")
	if err != nil {
		t.Fatalf("reject failed: %v", err)
	}
	if course2.Status != domain.CourseStatusRejected {
		t.Errorf("expected rejected, got %s", course2.Status)
	}
}

// TestPremiumEntitlementAuthorization tests the access control rules for free vs premium courses.
func TestPremiumEntitlementAuthorization(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	adminID := uuid.New()

	repo := newMockCourseRepo()
	repo.memberships[uuid.New()] = map[uuid.UUID]bool{educatorID: true}
	svc := service.NewService(repo)

	// Create a FREE course
	freeCourse := newTestCourse(educatorID)
	freeCourse.Status = domain.CourseStatusPublished
	freeCourse.AccessType = domain.CourseAccessTypeFree
	if err := repo.CreateCourse(ctx, freeCourse); err != nil {
		t.Fatalf("failed to create free course: %v", err)
	}
	freeModule := newTestModule(freeCourse.ID)
	if err := repo.CreateModule(ctx, freeModule); err != nil {
		t.Fatalf("failed to create free course module: %v", err)
	}
	freeLesson := newTestLesson(freeModule.ID)
	freeLesson.IsPreview = false
	if err := repo.CreateLesson(ctx, freeLesson); err != nil {
		t.Fatalf("failed to create free course lesson: %v", err)
	}

	// Create a PREMIUM course
	premiumCourse := newTestCourse(educatorID)
	premiumCourse.Status = domain.CourseStatusPublished
	premiumCourse.AccessType = domain.CourseAccessTypePremium
	if err := repo.CreateCourse(ctx, premiumCourse); err != nil {
		t.Fatalf("failed to create premium course: %v", err)
	}
	premiumModule := newTestModule(premiumCourse.ID)
	if err := repo.CreateModule(ctx, premiumModule); err != nil {
		t.Fatalf("failed to create premium course module: %v", err)
	}
	premiumLesson := newTestLesson(premiumModule.ID)
	premiumLesson.IsPreview = false
	if err := repo.CreateLesson(ctx, premiumLesson); err != nil {
		t.Fatalf("failed to create premium course lesson: %v", err)
	}

	// Create a preview lesson in premium course
	previewLesson := newTestLesson(premiumModule.ID)
	previewLesson.IsPreview = true
	if err := repo.CreateLesson(ctx, previewLesson); err != nil {
		t.Fatalf("failed to create preview lesson: %v", err)
	}

	// Test 1: Learner enrolled in a free course can access its content
	{
		freeLearnerID := uuid.New()
		enrollment, err := svc.EnrollInCourse(ctx, freeLearnerID, freeCourse.ID)
		if err != nil {
			t.Fatalf("failed to enroll in free course: %v", err)
		}
		_, err = svc.GetLesson(ctx, freeLesson.ID, freeLearnerID, &enrollment.ID)
		if err != nil {
			t.Errorf("Test 1 FAILED: enrolled learner should access free course content, got %v", err)
		} else {
			t.Log("Test 1 PASSED: enrolled learner can access free course content")
		}
	}

	// Test 2: Learner enrolled in a premium course WITHOUT entitlement cannot access its content
	{
		premiumLearnerNoEntitlement := uuid.New()
		// Seeded directly: EnrollInCourse on a premium course is blocked.
		enrollment := seedEnrollment(repo, premiumCourse.ID, premiumLearnerNoEntitlement)
		_, err := svc.GetLesson(ctx, premiumLesson.ID, premiumLearnerNoEntitlement, &enrollment.ID)
		if err != service.ErrUnauthorizedContentAccess {
			t.Errorf("Test 2 FAILED: enrolled learner without entitlement should NOT access premium content, got %v", err)
		} else {
			t.Log("Test 2 PASSED: enrolled learner without entitlement cannot access premium content")
		}
	}

	// Test 3: Learner enrolled in a premium course WITH entitlement can access its content
	{
		premiumLearnerWithEntitlement := uuid.New()
		// Grant entitlement to learner for premium course
		entitlement := &domain.CourseEntitlement{
			ID:        uuid.New(),
			CourseID:  premiumCourse.ID,
			LearnerID: premiumLearnerWithEntitlement,
			GrantedBy: adminID,
			GrantedAt: time.Now(),
		}
		repo.entitlements[entitlement.ID] = entitlement

		// Seeded directly: EnrollInCourse on a premium course is blocked.
		enrollment := seedEnrollment(repo, premiumCourse.ID, premiumLearnerWithEntitlement)
		_, err := svc.GetLesson(ctx, premiumLesson.ID, premiumLearnerWithEntitlement, &enrollment.ID)
		if err != nil {
			t.Errorf("Test 3 FAILED: enrolled learner with entitlement should access premium content, got %v", err)
		} else {
			t.Log("Test 3 PASSED: enrolled learner with entitlement can access premium content")
		}
	}

	// Test 4: Learner with entitlement for ANOTHER course cannot access this premium course
	{
		otherPremiumCourse := newTestCourse(educatorID)
		otherPremiumCourse.Status = domain.CourseStatusPublished
		otherPremiumCourse.AccessType = domain.CourseAccessTypePremium
		if err := repo.CreateCourse(ctx, otherPremiumCourse); err != nil {
			t.Fatalf("failed to create other premium course: %v", err)
		}
		otherPremiumModule := newTestModule(otherPremiumCourse.ID)
		if err := repo.CreateModule(ctx, otherPremiumModule); err != nil {
			t.Fatalf("failed to create other premium module: %v", err)
		}
		otherPremiumLesson := newTestLesson(otherPremiumModule.ID)
		if err := repo.CreateLesson(ctx, otherPremiumLesson); err != nil {
			t.Fatalf("failed to create other premium lesson: %v", err)
		}

		// Learner has entitlement for OTHER premium course, not this one
		learnerWithOtherEntitlement := uuid.New()
		otherEntitlement := &domain.CourseEntitlement{
			ID:        uuid.New(),
			CourseID:  otherPremiumCourse.ID,
			LearnerID: learnerWithOtherEntitlement,
			GrantedBy: adminID,
			GrantedAt: time.Now(),
		}
		repo.entitlements[otherEntitlement.ID] = otherEntitlement

		// Try to access first premium course with entitlement for second
		// (enrollment seeded directly: premium enrollment via service is blocked).
		enrollment := seedEnrollment(repo, premiumCourse.ID, learnerWithOtherEntitlement)
		_, err := svc.GetLesson(ctx, premiumLesson.ID, learnerWithOtherEntitlement, &enrollment.ID)
		if err != service.ErrUnauthorizedContentAccess {
			t.Errorf("Test 4 FAILED: entitlement for another course should NOT grant access, got %v", err)
		} else {
			t.Log("Test 4 PASSED: entitlement for another course does not grant access")
		}
	}

	// Test 5: Course educator can access their own premium course
	{
		_, err := svc.GetLesson(ctx, premiumLesson.ID, educatorID, nil)
		if err != nil {
			t.Errorf("Test 5 FAILED: educator should access their own premium course, got %v", err)
		} else {
			t.Log("Test 5 PASSED: educator can access their own premium course")
		}
	}

	// Test 6: Permitted preview content remains accessible
	{
		previewLearnerID := uuid.New()

		// Unauthenticated user can access preview lesson
		_, err := svc.GetLesson(ctx, previewLesson.ID, uuid.Nil, nil)
		if err != nil {
			t.Errorf("Test 6a FAILED: preview lesson should be accessible without auth, got %v", err)
		} else {
			t.Log("Test 6a PASSED: preview lesson accessible without auth")
		}

		// Learner without enrollment can access preview lesson
		_, err = svc.GetLesson(ctx, previewLesson.ID, previewLearnerID, nil)
		if err != nil {
			t.Errorf("Test 6b FAILED: preview lesson should be accessible without enrollment, got %v", err)
		} else {
			t.Log("Test 6b PASSED: preview lesson accessible without enrollment")
		}

		// Learner enrolled in premium course without entitlement can still access preview
		// (enrollment seeded directly: premium enrollment via service is blocked).
		enrollment := seedEnrollment(repo, premiumCourse.ID, previewLearnerID)
		_, err = svc.GetLesson(ctx, previewLesson.ID, previewLearnerID, &enrollment.ID)
		if err != nil {
			t.Errorf("Test 6c FAILED: enrolled learner without entitlement should access preview, got %v", err)
		} else {
			t.Log("Test 6c PASSED: enrolled learner without entitlement can access preview")
		}
	}
}

// TestPrivateFilePremiumEntitlement tests that ServePrivateFile logic would enforce premium entitlements.
// Note: This tests the service-level CanViewCourseContent which is used by ServePrivateFile.
func TestPrivateFilePremiumEntitlement(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	learnerID := uuid.New()
	adminID := uuid.New()

	repo := newMockCourseRepo()
	repo.memberships[uuid.New()] = map[uuid.UUID]bool{educatorID: true}
	svc := service.NewService(repo)

	// Create a PREMIUM course
	premiumCourse := newTestCourse(educatorID)
	premiumCourse.Status = domain.CourseStatusPublished
	premiumCourse.AccessType = domain.CourseAccessTypePremium
	if err := repo.CreateCourse(ctx, premiumCourse); err != nil {
		t.Fatalf("failed to create premium course: %v", err)
	}
	premiumModule := newTestModule(premiumCourse.ID)
	if err := repo.CreateModule(ctx, premiumModule); err != nil {
		t.Fatalf("failed to create premium course module: %v", err)
	}
	premiumLesson := newTestLesson(premiumModule.ID)
	if err := repo.CreateLesson(ctx, premiumLesson); err != nil {
		t.Fatalf("failed to create premium course lesson: %v", err)
	}

	// Create lesson material (private file)
	material := &domain.LessonMaterial{
		ID:       uuid.New(),
		LessonID: premiumLesson.ID,
		Title:    "Private Material",
		FileURL:  "courses/" + premiumCourse.ID.String() + "/lessons/" + premiumLesson.ID.String() + "/materials/" + uuid.New().String(),
		FileType: "application/pdf",
		FileSize: 1024,
	}
	if err := repo.CreateLessonMaterial(ctx, material); err != nil {
		t.Fatalf("failed to create lesson material: %v", err)
	}

	// Test 1: Learner without enrollment or entitlement cannot access private file
	canView, err := svc.CanViewCourseContent(ctx, learnerID, premiumCourse.ID)
	if err != nil {
		t.Errorf("CanViewCourseContent error: %v", err)
	}
	if canView {
		t.Errorf("Test 1 FAILED: learner without enrollment/entitlement should NOT access premium content")
	} else {
		t.Log("Test 1 PASSED: learner without enrollment/entitlement cannot access premium content")
	}

	// Test 2: Learner enrolled but without entitlement cannot access private file
	// (enrollment seeded directly: premium enrollment via service is blocked).
	seedEnrollment(repo, premiumCourse.ID, learnerID)
	canView, err = svc.CanViewCourseContent(ctx, learnerID, premiumCourse.ID)
	if err != nil {
		t.Errorf("CanViewCourseContent error: %v", err)
	}
	if canView {
		t.Errorf("Test 2 FAILED: enrolled learner without entitlement should NOT access premium content")
	} else {
		t.Log("Test 2 PASSED: enrolled learner without entitlement cannot access premium content")
	}

	// Test 3: Learner with entitlement can access private file
	entitlement := &domain.CourseEntitlement{
		ID:        uuid.New(),
		CourseID:  premiumCourse.ID,
		LearnerID: learnerID,
		GrantedBy: adminID,
		GrantedAt: time.Now(),
	}
	repo.entitlements[entitlement.ID] = entitlement
	canView, err = svc.CanViewCourseContent(ctx, learnerID, premiumCourse.ID)
	if err != nil {
		t.Errorf("CanViewCourseContent error: %v", err)
	}
	if !canView {
		t.Errorf("Test 3 FAILED: learner with entitlement should access premium content")
	} else {
		t.Log("Test 3 PASSED: learner with entitlement can access premium content")
	}

	// Test 4: Educator can access their own course private files
	canView, err = svc.CanViewCourseContent(ctx, educatorID, premiumCourse.ID)
	if err != nil {
		t.Errorf("CanViewCourseContent error: %v", err)
	}
	if !canView {
		t.Errorf("Test 4 FAILED: educator should access their own course content")
	} else {
		t.Log("Test 4 PASSED: educator can access their own course content")
	}

	// Test 5: IsPreviewContent works for preview lesson materials
	previewLesson := newTestLesson(premiumModule.ID)
	previewLesson.IsPreview = true
	if err := repo.CreateLesson(ctx, previewLesson); err != nil {
		t.Fatalf("failed to create preview lesson: %v", err)
	}
	previewMaterial := &domain.LessonMaterial{
		ID:       uuid.New(),
		LessonID: previewLesson.ID,
		Title:    "Preview Material",
		FileURL:  "courses/" + premiumCourse.ID.String() + "/lessons/" + previewLesson.ID.String() + "/materials/" + uuid.New().String(),
		FileType: "application/pdf",
		FileSize: 1024,
	}
	if err := repo.CreateLessonMaterial(ctx, previewMaterial); err != nil {
		t.Fatalf("failed to create preview material: %v", err)
	}

	isPreview, err := svc.IsPreviewContent(ctx, previewMaterial.FileURL)
	if err != nil {
		t.Errorf("IsPreviewContent error: %v", err)
	}
	if !isPreview {
		t.Errorf("Test 5 FAILED: preview lesson material should be identified as preview")
	} else {
		t.Log("Test 5 PASSED: preview lesson material correctly identified as preview")
	}

	// Test 6: Non-preview lesson material is not preview
	isPreview, err = svc.IsPreviewContent(ctx, material.FileURL)
	if err != nil {
		t.Errorf("IsPreviewContent error: %v", err)
	}
	if isPreview {
		t.Errorf("Test 6 FAILED: non-preview lesson material should NOT be identified as preview")
	} else {
		t.Log("Test 6 PASSED: non-preview lesson material correctly not identified as preview")
	}

	// Test 7: Course material (not lesson material) is not preview
	courseMaterial := &domain.CourseMaterial{
		ID:       uuid.New(),
		CourseID: premiumCourse.ID,
		Title:    "Course Material",
		FileURL:  "courses/" + premiumCourse.ID.String() + "/materials/" + uuid.New().String(),
		FileType: "application/pdf",
		FileSize: 1024,
	}
	if err := repo.CreateCourseMaterial(ctx, courseMaterial); err != nil {
		t.Fatalf("failed to create course material: %v", err)
	}
	isPreview, err = svc.IsPreviewContent(ctx, courseMaterial.FileURL)
	if err != nil {
		t.Errorf("IsPreviewContent error: %v", err)
	}
	if isPreview {
		t.Errorf("Test 7 FAILED: course material should NOT be identified as preview")
	} else {
		t.Log("Test 7 PASSED: course material correctly not identified as preview")
	}
}

/* ---------- Backend lifecycle phase (2026-12-02) ---------- */

func TestEditLockUnderReview(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	otherEducatorID := uuid.New()
	_ = otherEducatorID

	editable := []string{domain.CourseStatusDraft, domain.CourseStatusRevisionRequired}
	locked := []string{
		domain.CourseStatusInstitutionPendingReview,
		domain.CourseStatusPendingReview,
		domain.CourseStatusPublished,
		domain.CourseStatusArchived,
		domain.CourseStatusRejected,
	}

	for _, status := range append(append([]string{}, editable...), locked...) {
		repo := newMockCourseRepo()
		svc := service.NewService(repo)
		course := newTestCourse(educatorID)
		course.Status = status
		repo.CreateCourse(ctx, course)
		module := newTestModule(course.ID)
		repo.CreateModule(ctx, module)
		lesson := newTestLesson(module.ID)
		repo.CreateLesson(ctx, lesson)

		shouldLock := true
		for _, e := range editable {
			if status == e {
				shouldLock = false
			}
		}

		checkLocked := func(name string, err error) {
			if shouldLock {
				if !errors.Is(err, service.ErrInvalidStatusTransition) {
					t.Errorf("status %q: expected ErrInvalidStatusTransition for %s, got %v", status, name, err)
				}
			} else if err != nil {
				t.Errorf("status %q: expected %s to succeed, got %v", status, name, err)
			}
		}

		_, err := svc.UpdateCourse(ctx, educatorID, course.ID, service.UpdateCourseInput{Title: "Edited"})
		checkLocked("UpdateCourse", err)
		_, err = svc.CreateCourseModule(ctx, educatorID, course.ID, service.CreateModuleInput{Title: "M"})
		checkLocked("CreateCourseModule", err)
		_, err = svc.UpdateCourseModule(ctx, educatorID, module.ID, service.UpdateModuleInput{Title: "M2"})
		checkLocked("UpdateCourseModule", err)
		err = svc.DeleteCourseModule(ctx, educatorID, module.ID)
		// Delete succeeds in editable states (mock removes the module); re-create for later checks.
		if !shouldLock {
			repo.CreateModule(ctx, module)
		}
		checkLocked("DeleteCourseModule", err)
		_, err = svc.CreateLesson(ctx, educatorID, module.ID, service.CreateLessonInput{Title: "L"})
		checkLocked("CreateLesson", err)
		_, err = svc.UpdateLesson(ctx, educatorID, lesson.ID, service.UpdateLessonInput{Title: "L2"})
		checkLocked("UpdateLesson", err)
		err = svc.DeleteLesson(ctx, educatorID, lesson.ID)
		if !shouldLock {
			repo.CreateLesson(ctx, lesson)
		}
		checkLocked("DeleteLesson", err)
	}
}

func TestRejectedCourseHasNoEditOrResubmitPath(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	institutionID := uuid.New()

	repo := newMockCourseRepo()
	addMembership(repo, institutionID, educatorID)
	svc := service.NewService(repo)

	course := newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusRejected)

	// No edit path: rejected is terminal — submit only accepts
	// draft/revision_required, so edits could never be resubmitted.
	if _, err := svc.UpdateCourse(ctx, educatorID, course.ID, service.UpdateCourseInput{Title: "Fix"}); !errors.Is(err, service.ErrInvalidStatusTransition) {
		t.Errorf("expected ErrInvalidStatusTransition updating rejected course, got %v", err)
	}
	if _, err := svc.SubmitCourseForReview(ctx, educatorID, course.ID); !errors.Is(err, service.ErrInvalidStatusTransition) {
		t.Errorf("expected ErrInvalidStatusTransition submitting rejected course for review, got %v", err)
	}
	if _, err := svc.SubmitCourseForInstitutionReview(ctx, educatorID, course.ID); !errors.Is(err, service.ErrInvalidStatusTransition) {
		t.Errorf("expected ErrInvalidStatusTransition submitting rejected course for institution review, got %v", err)
	}
}

func TestGetCourseRepAndAdminAccess(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	repID := uuid.New()
	otherRepID := uuid.New()
	adminID := uuid.New()
	strangerID := uuid.New()
	institutionID := uuid.New()
	otherInstitutionID := uuid.New()

	repo := newMockCourseRepo()
	addMembership(repo, institutionID, repID)
	addMembership(repo, otherInstitutionID, otherRepID)
	repo.admins[adminID] = true
	svc := service.NewService(repo)

	course := newTestCourse(educatorID)
	course.InstitutionID = &institutionID
	course.Status = domain.CourseStatusDraft
	repo.CreateCourse(ctx, course)
	module := newTestModule(course.ID)
	repo.CreateModule(ctx, module)
	lesson := newTestLesson(module.ID)
	repo.CreateLesson(ctx, lesson)
	preview := newTestLesson(module.ID)
	preview.IsPreview = true
	repo.CreateLesson(ctx, preview)

	// Owner can view the draft.
	if _, err := svc.GetCourse(ctx, course.ID, educatorID); err != nil {
		t.Errorf("owner should view draft course, got %v", err)
	}
	// Representative of the same institution can view the draft.
	if _, err := svc.GetCourse(ctx, course.ID, repID); err != nil {
		t.Errorf("same-institution representative should view draft course, got %v", err)
	}
	// Platform admin can view the draft.
	if _, err := svc.GetCourse(ctx, course.ID, adminID); err != nil {
		t.Errorf("platform admin should view draft course, got %v", err)
	}
	// Representative of ANOTHER institution is rejected (same as not found).
	if _, err := svc.GetCourse(ctx, course.ID, otherRepID); !errors.Is(err, service.ErrCourseNotFound) {
		t.Errorf("cross-institution representative: expected ErrCourseNotFound, got %v", err)
	}
	// Unrelated user and anonymous callers are rejected.
	if _, err := svc.GetCourse(ctx, course.ID, strangerID); !errors.Is(err, service.ErrCourseNotFound) {
		t.Errorf("stranger: expected ErrCourseNotFound, got %v", err)
	}
	if _, err := svc.GetCourse(ctx, course.ID, uuid.Nil); !errors.Is(err, service.ErrCourseNotFound) {
		t.Errorf("anonymous: expected ErrCourseNotFound, got %v", err)
	}

	// Published courses stay public.
	course.Status = domain.CourseStatusPublished
	if _, err := svc.GetCourse(ctx, course.ID, strangerID); err != nil {
		t.Errorf("stranger should view published course, got %v", err)
	}

	// Representatives and admins can list non-preview lessons; strangers
	// only see preview lessons.
	course.Status = domain.CourseStatusDraft
	lessons, err := svc.ListLessons(ctx, module.ID, repID, nil)
	if err != nil {
		t.Fatalf("rep ListLessons failed: %v", err)
	}
	if len(lessons) != 2 {
		t.Errorf("rep should see all 2 lessons, got %d", len(lessons))
	}
	lessons, err = svc.ListLessons(ctx, module.ID, adminID, nil)
	if err != nil {
		t.Fatalf("admin ListLessons failed: %v", err)
	}
	if len(lessons) != 2 {
		t.Errorf("admin should see all 2 lessons, got %d", len(lessons))
	}
	// A stranger gets nothing from a draft course — not even its preview
	// lessons. (Unpublished courses have no public preview surface.)
	lessons, err = svc.ListLessons(ctx, module.ID, strangerID, nil)
	if !errors.Is(err, service.ErrUnauthorizedContentAccess) {
		t.Errorf("stranger ListLessons on draft: expected ErrUnauthorizedContentAccess, got lessons=%v err=%v", lessons, err)
	}
	if _, err := svc.GetLesson(ctx, preview.ID, strangerID, nil); !errors.Is(err, service.ErrUnauthorizedContentAccess) {
		t.Errorf("stranger GetLesson on draft preview lesson: expected ErrUnauthorizedContentAccess, got %v", err)
	}

	// Published courses keep the public preview: strangers see only the
	// preview lesson, and may open it without auth.
	course.Status = domain.CourseStatusPublished
	lessons, err = svc.ListLessons(ctx, module.ID, strangerID, nil)
	if err != nil {
		t.Fatalf("stranger ListLessons on published course failed: %v", err)
	}
	if len(lessons) != 1 || !lessons[0].IsPreview {
		t.Errorf("stranger should see only the 1 preview lesson, got %d", len(lessons))
	}
	if _, err := svc.GetLesson(ctx, preview.ID, uuid.Nil, nil); err != nil {
		t.Errorf("anonymous should open a published preview lesson, got %v", err)
	}
}

func TestInstitutionReviewCrossInstitutionRejected(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	repID := uuid.New()
	institutionID := uuid.New()
	otherInstitutionID := uuid.New()

	repo := newMockCourseRepo()
	addMembership(repo, institutionID, repID)
	svc := service.NewService(repo)

	// Course belongs to the OTHER institution; rep is only for institutionID.
	course := newSubmittableCourse(repo, ctx, educatorID, otherInstitutionID, domain.CourseStatusInstitutionPendingReview)

	if _, err := svc.ApproveCourseByInstitution(ctx, repID, institutionID, course.ID); !errors.Is(err, service.ErrCourseNotFound) {
		t.Errorf("cross-institution approve: expected ErrCourseNotFound, got %v", err)
	}
	if _, err := svc.RequestCourseRevisionsByInstitution(ctx, repID, institutionID, course.ID, "fix"); !errors.Is(err, service.ErrCourseNotFound) {
		t.Errorf("cross-institution request-revisions: expected ErrCourseNotFound, got %v", err)
	}
	if _, err := svc.RejectCourseByInstitution(ctx, repID, institutionID, course.ID, "no"); !errors.Is(err, service.ErrCourseNotFound) {
		t.Errorf("cross-institution reject: expected ErrCourseNotFound, got %v", err)
	}

	// A user who is not a representative of the course's institution at all.
	nonRepID := uuid.New()
	if _, err := svc.ApproveCourseByInstitution(ctx, nonRepID, otherInstitutionID, course.ID); !errors.Is(err, service.ErrNotInstitutionRepresentative) {
		t.Errorf("non-representative approve: expected ErrNotInstitutionRepresentative, got %v", err)
	}
}

func TestResubmissionPreservesReviewHistoryAndFeedback(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	repID := uuid.New()
	adminID := uuid.New()
	institutionID := uuid.New()

	repo := newMockCourseRepo()
	addMembership(repo, institutionID, educatorID)
	addMembership(repo, institutionID, repID)
	svc := service.NewService(repo)

	// Institution path: submit -> revisions requested -> resubmit.
	course := newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusDraft)
	if _, err := svc.SubmitCourseForInstitutionReview(ctx, educatorID, course.ID); err != nil {
		t.Fatalf("submit for institution review failed: %v", err)
	}
	if _, err := svc.RequestCourseRevisionsByInstitution(ctx, repID, institutionID, course.ID, "fix module 1"); err != nil {
		t.Fatalf("institution request revisions failed: %v", err)
	}
	if course.ReviewFeedback != "fix module 1" {
		t.Fatalf("expected feedback 'fix module 1', got %q", course.ReviewFeedback)
	}
	if course.ReviewedBy == nil || *course.ReviewedBy != repID {
		t.Fatalf("expected reviewed_by to be the representative")
	}
	resubmitted, err := svc.SubmitCourseForInstitutionReview(ctx, educatorID, course.ID)
	if err != nil {
		t.Fatalf("resubmit for institution review failed: %v", err)
	}
	if resubmitted.Status != domain.CourseStatusInstitutionPendingReview {
		t.Errorf("expected inst_pending_review after resubmit, got %s", resubmitted.Status)
	}
	// Prior feedback / reviewer must NOT be erased on resubmission.
	if resubmitted.ReviewFeedback != "fix module 1" {
		t.Errorf("resubmission erased prior feedback: got %q", resubmitted.ReviewFeedback)
	}
	if resubmitted.ReviewedBy == nil || *resubmitted.ReviewedBy != repID {
		t.Errorf("resubmission erased prior reviewer")
	}
	history, err := svc.GetCourseReviewHistory(ctx, course.ID, educatorID)
	if err != nil {
		t.Fatalf("GetCourseReviewHistory failed: %v", err)
	}
	if len(history) != 3 {
		t.Fatalf("expected 3 history entries, got %d", len(history))
	}
	if history[2].Decision != "submitted_for_institution_review" || history[2].PreviousStatus != domain.CourseStatusRevisionRequired {
		t.Errorf("expected resubmission history entry (revision_required -> inst_pending_review), got %+v", history[2])
	}

	// Admin path: submit -> revisions requested -> resubmit.
	course2 := newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusDraft)
	if _, err := svc.SubmitCourseForReview(ctx, educatorID, course2.ID); err != nil {
		t.Fatalf("submit for review failed: %v", err)
	}
	if _, err := svc.RequestCourseRevisions(ctx, adminID, course2.ID, "needs more content"); err != nil {
		t.Fatalf("admin request revisions failed: %v", err)
	}
	resubmitted2, err := svc.SubmitCourseForReview(ctx, educatorID, course2.ID)
	if err != nil {
		t.Fatalf("resubmit for review failed: %v", err)
	}
	if resubmitted2.ReviewFeedback != "needs more content" {
		t.Errorf("admin-path resubmission erased prior feedback: got %q", resubmitted2.ReviewFeedback)
	}
	history2, err := svc.GetCourseReviewHistory(ctx, course2.ID, educatorID)
	if err != nil {
		t.Fatalf("GetCourseReviewHistory failed: %v", err)
	}
	if len(history2) != 3 {
		t.Fatalf("expected 3 history entries on admin path, got %d", len(history2))
	}
}

func TestReviewHistoryFullLifecycle(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	repID := uuid.New()
	adminID := uuid.New()
	strangerID := uuid.New()
	institutionID := uuid.New()

	repo := newMockCourseRepo()
	addMembership(repo, institutionID, educatorID)
	addMembership(repo, institutionID, repID)
	repo.admins[adminID] = true
	svc := service.NewService(repo)

	course := newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusDraft)

	// draft -> inst_pending_review -> pending_review -> published
	if _, err := svc.SubmitCourseForInstitutionReview(ctx, educatorID, course.ID); err != nil {
		t.Fatalf("submit for institution review failed: %v", err)
	}
	if _, err := svc.ApproveCourseByInstitution(ctx, repID, institutionID, course.ID); err != nil {
		t.Fatalf("institution approve failed: %v", err)
	}
	approved, err := svc.ApproveCourse(ctx, adminID, course.ID)
	if err != nil {
		t.Fatalf("admin approve failed: %v", err)
	}
	if approved.Status != domain.CourseStatusPublished {
		t.Fatalf("expected published, got %s", approved.Status)
	}

	history, err := svc.GetCourseReviewHistory(ctx, course.ID, educatorID)
	if err != nil {
		t.Fatalf("GetCourseReviewHistory failed: %v", err)
	}
	if len(history) != 3 {
		t.Fatalf("expected 3 history entries, got %d: %+v", len(history), history)
	}
	want := []struct {
		prev, next, decision, role string
	}{
		{domain.CourseStatusDraft, domain.CourseStatusInstitutionPendingReview, "submitted_for_institution_review", "educator"},
		{domain.CourseStatusInstitutionPendingReview, domain.CourseStatusPendingReview, "institution_approved", "institution_representative"},
		{domain.CourseStatusPendingReview, domain.CourseStatusPublished, "approved", "platform_admin"},
	}
	for i, w := range want {
		if history[i].PreviousStatus != w.prev || history[i].NewStatus != w.next || history[i].Decision != w.decision || history[i].ActorRole != w.role {
			t.Errorf("history[%d]: expected %+v, got %+v", i, w, history[i])
		}
	}

	// Archive appends a fourth entry.
	if err := svc.ArchiveCourse(ctx, educatorID, course.ID); err != nil {
		t.Fatalf("archive failed: %v", err)
	}
	history, err = svc.GetCourseReviewHistory(ctx, course.ID, educatorID)
	if err != nil {
		t.Fatalf("GetCourseReviewHistory failed: %v", err)
	}
	if len(history) != 4 || history[3].Decision != "archived" || history[3].NewStatus != domain.CourseStatusArchived {
		t.Errorf("expected 4th history entry to be the archive, got %+v", history)
	}

	// Admin may read history; strangers may not.
	if _, err := svc.GetCourseReviewHistory(ctx, course.ID, adminID); err != nil {
		t.Errorf("admin should read review history, got %v", err)
	}
	if _, err := svc.GetCourseReviewHistory(ctx, course.ID, strangerID); !errors.Is(err, service.ErrUnauthorized) {
		t.Errorf("stranger: expected ErrUnauthorized, got %v", err)
	}
	if _, err := svc.GetCourseReviewHistory(ctx, course.ID, uuid.Nil); !errors.Is(err, service.ErrUnauthorized) {
		t.Errorf("anonymous: expected ErrUnauthorized, got %v", err)
	}
}

func TestWithdrawCourse(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	otherEducatorID := uuid.New()
	institutionID := uuid.New()

	repo := newMockCourseRepo()
	addMembership(repo, institutionID, educatorID)
	svc := service.NewService(repo)

	// From inst_pending_review.
	course := newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusInstitutionPendingReview)
	withdrawn, err := svc.WithdrawCourse(ctx, educatorID, course.ID)
	if err != nil {
		t.Fatalf("withdraw from inst_pending_review failed: %v", err)
	}
	if withdrawn.Status != domain.CourseStatusDraft {
		t.Errorf("expected draft after withdraw, got %s", withdrawn.Status)
	}
	history, err := svc.GetCourseReviewHistory(ctx, course.ID, educatorID)
	if err != nil {
		t.Fatalf("GetCourseReviewHistory failed: %v", err)
	}
	if len(history) != 1 || history[0].Decision != "withdrawn" || history[0].PreviousStatus != domain.CourseStatusInstitutionPendingReview {
		t.Errorf("expected 1 withdrawn history entry, got %+v", history)
	}

	// From pending_review.
	course2 := newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusPendingReview)
	if _, err := svc.WithdrawCourse(ctx, educatorID, course2.ID); err != nil {
		t.Errorf("withdraw from pending_review failed: %v", err)
	}

	// From draft: not allowed.
	course3 := newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusDraft)
	if _, err := svc.WithdrawCourse(ctx, educatorID, course3.ID); !errors.Is(err, service.ErrInvalidStatusTransition) {
		t.Errorf("withdraw from draft: expected ErrInvalidStatusTransition, got %v", err)
	}

	// Non-owner cannot withdraw.
	course4 := newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusInstitutionPendingReview)
	if _, err := svc.WithdrawCourse(ctx, otherEducatorID, course4.ID); !errors.Is(err, service.ErrCourseNotFound) {
		t.Errorf("non-owner withdraw: expected ErrCourseNotFound, got %v", err)
	}
}

func TestSoftDeleteRules(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	repID := uuid.New()
	otherRepID := uuid.New()
	strangerID := uuid.New()
	institutionID := uuid.New()
	otherInstitutionID := uuid.New()

	newRepo := func() (*mockCourseRepo, service.Service) {
		repo := newMockCourseRepo()
		addMembership(repo, institutionID, repID)
		addMembership(repo, otherInstitutionID, otherRepID)
		return repo, service.NewService(repo)
	}

	// Draft with zero enrollments: deletable by owner; course is gone.
	repo, svc := newRepo()
	course := newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusDraft)
	if err := svc.SoftDeleteCourse(ctx, educatorID, course.ID); err != nil {
		t.Errorf("draft with no enrollments should be deletable, got %v", err)
	}
	if _, err := repo.GetCourseByID(ctx, course.ID); err == nil {
		t.Errorf("deleted course should no longer be retrievable")
	}

	// Draft WITH an enrollment: must be archived, not deleted; nothing removed.
	repo, svc = newRepo()
	course = newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusDraft)
	enrollment := seedEnrollment(repo, course.ID, uuid.New())
	if err := svc.SoftDeleteCourse(ctx, educatorID, course.ID); !errors.Is(err, service.ErrCourseMustBeArchived) {
		t.Errorf("enrolled draft: expected ErrCourseMustBeArchived, got %v", err)
	}
	if _, err := repo.GetCourseByID(ctx, course.ID); err != nil {
		t.Errorf("blocked delete must leave the course intact, got %v", err)
	}
	if _, err := repo.GetEnrollmentByID(ctx, enrollment.ID); err != nil {
		t.Errorf("blocked delete must leave the enrollment intact, got %v", err)
	}

	// Published with zero enrollments: must be archived, not deleted.
	repo, svc = newRepo()
	course = newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusPublished)
	if err := svc.SoftDeleteCourse(ctx, educatorID, course.ID); !errors.Is(err, service.ErrCourseMustBeArchived) {
		t.Errorf("published course: expected ErrCourseMustBeArchived, got %v", err)
	}

	// Awaiting review: must be withdrawn first.
	for _, status := range []string{domain.CourseStatusInstitutionPendingReview, domain.CourseStatusPendingReview} {
		repo, svc = newRepo()
		course = newSubmittableCourse(repo, ctx, educatorID, institutionID, status)
		if err := svc.SoftDeleteCourse(ctx, educatorID, course.ID); !errors.Is(err, service.ErrCourseMustBeWithdrawn) {
			t.Errorf("status %q: expected ErrCourseMustBeWithdrawn, got %v", status, err)
		}
	}

	// Rejected with zero enrollments: deletable.
	repo, svc = newRepo()
	course = newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusRejected)
	if err := svc.SoftDeleteCourse(ctx, educatorID, course.ID); err != nil {
		t.Errorf("rejected course with no enrollments should be deletable, got %v", err)
	}

	// Archived: cannot be deleted.
	repo, svc = newRepo()
	course = newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusArchived)
	if err := svc.SoftDeleteCourse(ctx, educatorID, course.ID); !errors.Is(err, service.ErrInvalidStatusTransition) {
		t.Errorf("archived course: expected ErrInvalidStatusTransition, got %v", err)
	}

	// Representative of the same institution may delete; others may not.
	repo, svc = newRepo()
	course = newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusDraft)
	if err := svc.SoftDeleteCourse(ctx, repID, course.ID); err != nil {
		t.Errorf("same-institution representative should delete draft course, got %v", err)
	}
	repo, svc = newRepo()
	course = newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusDraft)
	if err := svc.SoftDeleteCourse(ctx, otherRepID, course.ID); !errors.Is(err, service.ErrCourseNotFound) {
		t.Errorf("cross-institution representative: expected ErrCourseNotFound, got %v", err)
	}
	if err := svc.SoftDeleteCourse(ctx, strangerID, course.ID); !errors.Is(err, service.ErrCourseNotFound) {
		t.Errorf("stranger: expected ErrCourseNotFound, got %v", err)
	}
}

func TestSoftDeleteCourseCascadePreservesLearnerData(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	learnerID := uuid.New()
	institutionID := uuid.New()

	repo := newMockCourseRepo()
	course := newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusDraft)
	module := newTestModule(course.ID)
	repo.CreateModule(ctx, module)
	lesson := newTestLesson(module.ID)
	repo.CreateLesson(ctx, lesson)

	enrollment := seedEnrollment(repo, course.ID, learnerID)
	progress := &domain.LessonProgress{
		ID:           uuid.New(),
		EnrollmentID: enrollment.ID,
		LessonID:     lesson.ID,
		IsCompleted:  true,
	}
	if err := repo.CreateLessonProgress(ctx, progress); err != nil {
		t.Fatalf("failed to create progress: %v", err)
	}
	cert := &domain.CourseCertificate{
		ID:                uuid.New(),
		EnrollmentID:      enrollment.ID,
		CertificateURL:    "/certificates/CERT-x.pdf",
		CertificateNumber: "CERT-x",
	}
	if err := repo.CreateCertificate(ctx, cert); err != nil {
		t.Fatalf("failed to create certificate: %v", err)
	}
	review := &domain.CourseReview{
		ID:       uuid.New(),
		CourseID: course.ID,
		UserID:   learnerID,
		Rating:   5,
		Comment:  "Great",
	}
	if err := repo.CreateReview(ctx, review); err != nil {
		t.Fatalf("failed to create review: %v", err)
	}
	_ = repo.CreateReviewHistory(ctx, &domain.CourseReviewHistory{
		CourseID: course.ID, NewStatus: domain.CourseStatusDraft,
		ActorID: &educatorID, ActorRole: "educator", Decision: "created",
	})

	if err := repo.SoftDeleteCourseCascade(ctx, course.ID); err != nil {
		t.Fatalf("cascade failed: %v", err)
	}

	// Course content is gone.
	if _, err := repo.GetCourseByID(ctx, course.ID); err == nil {
		t.Errorf("course should be deleted by cascade")
	}
	if mods, _ := repo.ListModulesByCourse(ctx, course.ID); len(mods) != 0 {
		t.Errorf("modules should be deleted by cascade, got %d", len(mods))
	}
	if lessons, _ := repo.ListLessonsByModule(ctx, module.ID); len(lessons) != 0 {
		t.Errorf("lessons should be deleted by cascade, got %d", len(lessons))
	}
	// Learner data must survive.
	if _, err := repo.GetEnrollmentByID(ctx, enrollment.ID); err != nil {
		t.Errorf("enrollment must survive course deletion, got %v", err)
	}
	if _, err := repo.GetLessonProgress(ctx, enrollment.ID, lesson.ID); err != nil {
		t.Errorf("lesson progress must survive course deletion, got %v", err)
	}
	if _, err := repo.GetCertificateByEnrollment(ctx, enrollment.ID); err != nil {
		t.Errorf("certificate must survive course deletion, got %v", err)
	}
	if _, err := repo.GetReviewByID(ctx, review.ID); err != nil {
		t.Errorf("learner review must survive course deletion, got %v", err)
	}
	if history, _ := repo.ListReviewHistoryByCourse(ctx, course.ID); len(history) != 1 {
		t.Errorf("review history must survive course deletion, got %d entries", len(history))
	}
}

func TestPremiumEnrollmentBlocked(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	learnerID := uuid.New()

	repo := newMockCourseRepo()
	svc := service.NewService(repo)

	newPublishedCourse := func(accessType string, price *float64) *domain.Course {
		course := newTestCourse(educatorID)
		course.Status = domain.CourseStatusPublished
		course.AccessType = accessType
		course.Price = price
		repo.CreateCourse(ctx, course)
		return course
	}

	// Premium access_type: blocked, and no enrollment is created.
	premium := newPublishedCourse(domain.CourseAccessTypePremium, nil)
	if _, err := svc.EnrollInCourse(ctx, learnerID, premium.ID); !errors.Is(err, service.ErrPaymentNotAvailable) {
		t.Errorf("premium course: expected ErrPaymentNotAvailable, got %v", err)
	}
	if enrollments, _ := repo.ListEnrollmentsByCourse(ctx, premium.ID); len(enrollments) != 0 {
		t.Errorf("premium enrollment must not create an enrollment, got %d", len(enrollments))
	}

	// Premium with a price: blocked.
	price := 49.99
	premiumPriced := newPublishedCourse(domain.CourseAccessTypePremium, &price)
	if _, err := svc.EnrollInCourse(ctx, learnerID, premiumPriced.ID); !errors.Is(err, service.ErrPaymentNotAvailable) {
		t.Errorf("priced premium course: expected ErrPaymentNotAvailable, got %v", err)
	}

	// Free flag but a price set (inconsistent data): blocked, never free.
	price10 := 10.0
	freePriced := newPublishedCourse(domain.CourseAccessTypeFree, &price10)
	if _, err := svc.EnrollInCourse(ctx, learnerID, freePriced.ID); !errors.Is(err, service.ErrPaymentNotAvailable) {
		t.Errorf("priced course flagged free: expected ErrPaymentNotAvailable, got %v", err)
	}

	// Free with no price, and free with price 0: enroll normally.
	free := newPublishedCourse(domain.CourseAccessTypeFree, nil)
	if _, err := svc.EnrollInCourse(ctx, learnerID, free.ID); err != nil {
		t.Errorf("free course: expected enrollment to succeed, got %v", err)
	}
	zero := 0.0
	freeZero := newPublishedCourse(domain.CourseAccessTypeFree, &zero)
	if _, err := svc.EnrollInCourse(ctx, learnerID, freeZero.ID); err != nil {
		t.Errorf("free course with price 0: expected enrollment to succeed, got %v", err)
	}
}

func TestCompletedEnrollmentCanViewContent(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	learnerID := uuid.New()
	strangerID := uuid.New()

	repo := newMockCourseRepo()
	svc := service.NewService(repo)

	course := newTestCourse(educatorID)
	course.Status = domain.CourseStatusPublished
	course.AccessType = domain.CourseAccessTypeFree
	repo.CreateCourse(ctx, course)
	module := newTestModule(course.ID)
	repo.CreateModule(ctx, module)
	lesson := newTestLesson(module.ID)
	repo.CreateLesson(ctx, lesson)

	enrollment, err := svc.EnrollInCourse(ctx, learnerID, course.ID)
	if err != nil {
		t.Fatalf("enroll failed: %v", err)
	}

	// Complete the only lesson: enrollment becomes completed, progress 100.
	if _, err := svc.UpdateLessonProgress(ctx, learnerID, enrollment.ID, lesson.ID, true); err != nil {
		t.Fatalf("completing lesson failed: %v", err)
	}
	updated, err := repo.GetEnrollmentByID(ctx, enrollment.ID)
	if err != nil {
		t.Fatalf("get enrollment failed: %v", err)
	}
	if updated.Status != domain.EnrollmentStatusCompleted || updated.Progress != 100 {
		t.Fatalf("expected completed enrollment at 100%%, got status %q progress %d", updated.Status, updated.Progress)
	}

	// A completed enrollment must keep access to free-course content.
	canView, err := svc.CanViewCourseContent(ctx, learnerID, course.ID)
	if err != nil {
		t.Fatalf("CanViewCourseContent failed: %v", err)
	}
	if !canView {
		t.Errorf("completed enrollment should still view free-course content")
	}
	if _, err := svc.GetLesson(ctx, lesson.ID, learnerID, &enrollment.ID); err != nil {
		t.Errorf("completed learner should access lesson, got %v", err)
	}

	// Non-enrolled users still cannot.
	canView, err = svc.CanViewCourseContent(ctx, strangerID, course.ID)
	if err != nil {
		t.Fatalf("CanViewCourseContent failed: %v", err)
	}
	if canView {
		t.Errorf("non-enrolled user should not view free-course content")
	}
}

func TestLessonProgressCalculationUsesSingleCompletedRead(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	learnerID := uuid.New()

	repo := newMockCourseRepo()
	svc := service.NewService(repo)

	course := newTestCourse(educatorID)
	course.Status = domain.CourseStatusPublished
	repo.CreateCourse(ctx, course)
	module := newTestModule(course.ID)
	repo.CreateModule(ctx, module)
	lesson1 := newTestLesson(module.ID)
	repo.CreateLesson(ctx, lesson1)
	lesson2 := newTestLesson(module.ID)
	repo.CreateLesson(ctx, lesson2)

	enrollment, err := svc.EnrollInCourse(ctx, learnerID, course.ID)
	if err != nil {
		t.Fatalf("enroll failed: %v", err)
	}

	// Complete 1 of 2 lessons -> 50%.
	if _, err := svc.UpdateLessonProgress(ctx, learnerID, enrollment.ID, lesson1.ID, true); err != nil {
		t.Fatalf("completing lesson 1 failed: %v", err)
	}
	repo.completedIDsCalls = 0
	pct, err := svc.GetEnrollmentProgress(ctx, learnerID, enrollment.ID)
	if err != nil {
		t.Fatalf("GetEnrollmentProgress failed: %v", err)
	}
	if pct != 50 {
		t.Errorf("expected progress 50 after 1 of 2 lessons, got %d", pct)
	}
	if repo.completedIDsCalls != 1 {
		t.Errorf("expected exactly 1 ListCompletedLessonIDs call per progress calculation, got %d", repo.completedIDsCalls)
	}

	// Complete the second lesson -> 100% and auto-completed.
	if _, err := svc.UpdateLessonProgress(ctx, learnerID, enrollment.ID, lesson2.ID, true); err != nil {
		t.Fatalf("completing lesson 2 failed: %v", err)
	}
	pct, err = svc.GetEnrollmentProgress(ctx, learnerID, enrollment.ID)
	if err != nil {
		t.Fatalf("GetEnrollmentProgress failed: %v", err)
	}
	if pct != 100 {
		t.Errorf("expected progress 100 after all lessons, got %d", pct)
	}
	updated, _ := repo.GetEnrollmentByID(ctx, enrollment.ID)
	if updated.Status != domain.EnrollmentStatusCompleted {
		t.Errorf("expected enrollment completed, got %q", updated.Status)
	}

	// Another learner's progress is not visible.
	if _, err := svc.GetEnrollmentProgress(ctx, uuid.New(), enrollment.ID); !errors.Is(err, service.ErrNotEnrolled) {
		t.Errorf("expected ErrNotEnrolled for another learner, got %v", err)
	}
}

func TestArchiveByRepresentative(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	repID := uuid.New()
	otherRepID := uuid.New()
	strangerID := uuid.New()
	institutionID := uuid.New()
	otherInstitutionID := uuid.New()

	repo := newMockCourseRepo()
	addMembership(repo, institutionID, repID)
	addMembership(repo, otherInstitutionID, otherRepID)
	svc := service.NewService(repo)

	// Representative of the course's institution may archive it.
	course := newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusPublished)
	if err := svc.ArchiveCourse(ctx, repID, course.ID); err != nil {
		t.Fatalf("same-institution representative should archive, got %v", err)
	}
	if course.Status != domain.CourseStatusArchived {
		t.Errorf("expected archived, got %s", course.Status)
	}
	history, err := svc.GetCourseReviewHistory(ctx, course.ID, educatorID)
	if err != nil {
		t.Fatalf("GetCourseReviewHistory failed: %v", err)
	}
	if len(history) != 1 || history[0].Decision != "archived" || history[0].ActorRole != "institution_representative" {
		t.Errorf("expected 1 archive history entry by the representative, got %+v", history)
	}

	// Cross-institution representative and strangers may not.
	course2 := newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusPublished)
	if err := svc.ArchiveCourse(ctx, otherRepID, course2.ID); !errors.Is(err, service.ErrCourseNotFound) {
		t.Errorf("cross-institution representative: expected ErrCourseNotFound, got %v", err)
	}
	if err := svc.ArchiveCourse(ctx, strangerID, course2.ID); !errors.Is(err, service.ErrCourseNotFound) {
		t.Errorf("stranger: expected ErrCourseNotFound, got %v", err)
	}
}

func TestListReviewHistoryAccess(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	repID := uuid.New()
	otherRepID := uuid.New()
	adminID := uuid.New()
	strangerID := uuid.New()
	institutionID := uuid.New()
	otherInstitutionID := uuid.New()

	repo := newMockCourseRepo()
	addMembership(repo, institutionID, repID)
	addMembership(repo, otherInstitutionID, otherRepID)
	repo.admins[adminID] = true
	svc := service.NewService(repo)

	course := newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusDraft)
	if _, err := svc.SubmitCourseForInstitutionReview(ctx, educatorID, course.ID); err != nil {
		t.Fatalf("submit failed: %v", err)
	}

	cases := []struct {
		name    string
		id      uuid.UUID
		allowed bool
	}{
		{"owner", educatorID, true},
		{"same-institution rep", repID, true},
		{"platform admin", adminID, true},
		{"cross-institution rep", otherRepID, false},
		{"stranger", strangerID, false},
	}
	for _, tc := range cases {
		history, err := svc.GetCourseReviewHistory(ctx, course.ID, tc.id)
		if tc.allowed {
			if err != nil {
				t.Errorf("%s should read review history, got %v", tc.name, err)
			} else if len(history) != 1 {
				t.Errorf("%s: expected 1 history entry, got %d", tc.name, len(history))
			}
		} else if !errors.Is(err, service.ErrUnauthorized) {
			t.Errorf("%s: expected ErrUnauthorized, got %v", tc.name, err)
		}
	}
}

/* ---------- Status-display regression: institution approval must move
   the course to pending_review, and the educator's list must show exactly
   that status. The educator dashboard renders the status it receives, so
   if this transition returned or stored anything else (e.g. the old
   inst_pending_review), the dashboard would keep showing the course as
   awaiting institution review after the institution had approved it. ---------- */

func TestInstitutionApproveMovesCourseToPendingReview(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	repID := uuid.New()
	adminID := uuid.New()
	institutionID := uuid.New()

	repo := newMockCourseRepo()
	addMembership(repo, institutionID, educatorID)
	addMembership(repo, institutionID, repID)
	repo.admins[adminID] = true
	svc := service.NewService(repo)

	course := newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusDraft)

	submitted, err := svc.SubmitCourseForInstitutionReview(ctx, educatorID, course.ID)
	if err != nil {
		t.Fatalf("submit for institution review failed: %v", err)
	}
	if submitted.Status != domain.CourseStatusInstitutionPendingReview {
		t.Fatalf("submitted course status = %q, want %q", submitted.Status, domain.CourseStatusInstitutionPendingReview)
	}

	// Institution approval: inst_pending_review -> pending_review, and
	// nothing else. The course is NOT published by this step.
	approved, err := svc.ApproveCourseByInstitution(ctx, repID, institutionID, course.ID)
	if err != nil {
		t.Fatalf("institution approve failed: %v", err)
	}
	if approved.Status != domain.CourseStatusPendingReview {
		t.Errorf("institution-approved course status = %q, want %q", approved.Status, domain.CourseStatusPendingReview)
	}

	// The persisted row itself must be pending_review (not just the
	// returned copy): a re-read is what the educator dashboard list serves.
	stored, err := repo.GetCourseByID(ctx, course.ID)
	if err != nil {
		t.Fatalf("re-reading institution-approved course failed: %v", err)
	}
	if stored.Status != domain.CourseStatusPendingReview {
		t.Errorf("stored course status = %q, want %q", stored.Status, domain.CourseStatusPendingReview)
	}

	// The transition must be recorded in review history in order.
	history, err := svc.GetCourseReviewHistory(ctx, course.ID, educatorID)
	if err != nil {
		t.Fatalf("GetCourseReviewHistory failed: %v", err)
	}
	if len(history) != 2 {
		t.Fatalf("expected 2 history entries (submit + institution approve), got %d: %+v", len(history), history)
	}
	last := history[len(history)-1]
	if last.PreviousStatus != domain.CourseStatusInstitutionPendingReview || last.NewStatus != domain.CourseStatusPendingReview {
		t.Errorf("institution approve history = %q -> %q, want inst_pending_review -> pending_review", last.PreviousStatus, last.NewStatus)
	}
	if last.Decision != "institution_approved" {
		t.Errorf("institution approve decision = %q, want institution_approved", last.Decision)
	}
	if last.ActorRole != "institution_representative" {
		t.Errorf("institution approve actor role = %q, want institution_representative", last.ActorRole)
	}

	// The educator's own list (GET /courses?educator_id=<self>, the query
	// both the educator courses page and the educator dashboard use) must
	// show the course with status "pending_review".
	filters := map[string]interface{}{"educator_id": educatorID.String()}
	courses, total, err := svc.ListCourses(ctx, educatorID, true, 0, 100, filters)
	if err != nil {
		t.Fatalf("educator ListCourses failed: %v", err)
	}
	if total != 1 || len(courses) != 1 {
		t.Fatalf("educator list = %d courses, want exactly the approved course", total)
	}
	if courses[0].Status != domain.CourseStatusPendingReview {
		t.Errorf("educator list shows institution-approved course with status %q, want %q", courses[0].Status, domain.CourseStatusPendingReview)
	}

	// The owner can open the course directly and sees the same status.
	got, err := svc.GetCourse(ctx, course.ID, educatorID)
	if err != nil {
		t.Fatalf("owner GetCourse failed: %v", err)
	}
	if got.Status != domain.CourseStatusPendingReview {
		t.Errorf("owner GetCourse status = %q, want %q", got.Status, domain.CourseStatusPendingReview)
	}

	// Institution approval is not repeatable: the course is no longer
	// awaiting institution review.
	if _, err := svc.ApproveCourseByInstitution(ctx, repID, institutionID, course.ID); !errors.Is(err, service.ErrCourseNotInstitutionPendingReview) {
		t.Errorf("second institution approve: expected ErrCourseNotInstitutionPendingReview, got %v", err)
	}

	// Two-stage flow is preserved: only the platform admin can now
	// publish it, moving pending_review -> published.
	published, err := svc.ApproveCourse(ctx, adminID, course.ID)
	if err != nil {
		t.Fatalf("platform admin approve after institution approve failed: %v", err)
	}
	if published.Status != domain.CourseStatusPublished {
		t.Errorf("admin-approved course status = %q, want %q", published.Status, domain.CourseStatusPublished)
	}
}

/* ---------- Issue 1 regression: admin approval -> published must be
   visible on the educator dashboard ---------- */

func TestAdminApprovePublishesAndEducatorListSeesIt(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	repID := uuid.New()
	adminID := uuid.New()
	institutionID := uuid.New()

	repo := newMockCourseRepo()
	addMembership(repo, institutionID, educatorID)
	addMembership(repo, institutionID, repID)
	repo.admins[adminID] = true
	svc := service.NewService(repo)

	// The course under review, plus a second draft by the same educator.
	course := newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusDraft)
	otherDraft := newSubmittableCourse(repo, ctx, educatorID, institutionID, domain.CourseStatusDraft)

	// Full two-stage path: educator submits -> institution approves ->
	// platform admin approves.
	if _, err := svc.SubmitCourseForInstitutionReview(ctx, educatorID, course.ID); err != nil {
		t.Fatalf("submit for institution review failed: %v", err)
	}
	if _, err := svc.ApproveCourseByInstitution(ctx, repID, institutionID, course.ID); err != nil {
		t.Fatalf("institution approve failed: %v", err)
	}
	approved, err := svc.ApproveCourse(ctx, adminID, course.ID)
	if err != nil {
		t.Fatalf("admin approve failed: %v", err)
	}
	if approved.Status != domain.CourseStatusPublished {
		t.Errorf("approved course status = %q, want %q", approved.Status, domain.CourseStatusPublished)
	}
	if approved.ReviewedBy == nil || *approved.ReviewedBy != adminID {
		t.Errorf("approved course reviewed_by = %v, want admin %v", approved.ReviewedBy, adminID)
	}
	if approved.ReviewDecision != "approved" {
		t.Errorf("approved course review_decision = %q, want %q", approved.ReviewDecision, "approved")
	}

	// The persisted row itself must be published (not just the returned
	// copy): a re-read is what the educator dashboard list serves.
	stored, err := repo.GetCourseByID(ctx, course.ID)
	if err != nil {
		t.Fatalf("re-reading approved course failed: %v", err)
	}
	if stored.Status != domain.CourseStatusPublished {
		t.Errorf("stored course status = %q, want %q", stored.Status, domain.CourseStatusPublished)
	}

	// The approval must be recorded in review history in the same flow:
	// institution approval and platform approval, in order.
	history, err := svc.GetCourseReviewHistory(ctx, course.ID, educatorID)
	if err != nil {
		t.Fatalf("GetCourseReviewHistory failed: %v", err)
	}
	var sawInstitutionApproved, sawApproved bool
	for _, h := range history {
		switch h.Decision {
		case "institution_approved":
			sawInstitutionApproved = true
			if h.PreviousStatus != domain.CourseStatusInstitutionPendingReview || h.NewStatus != domain.CourseStatusPendingReview {
				t.Errorf("institution_approved history = %q -> %q, want inst_pending_review -> pending_review", h.PreviousStatus, h.NewStatus)
			}
			if h.ActorRole != "institution_representative" {
				t.Errorf("institution_approved actor role = %q, want institution_representative", h.ActorRole)
			}
		case "approved":
			sawApproved = true
			if h.PreviousStatus != domain.CourseStatusPendingReview || h.NewStatus != domain.CourseStatusPublished {
				t.Errorf("approved history = %q -> %q, want pending_review -> published", h.PreviousStatus, h.NewStatus)
			}
			if h.ActorRole != "platform_admin" {
				t.Errorf("approved actor role = %q, want platform_admin", h.ActorRole)
			}
		}
	}
	if !sawInstitutionApproved || !sawApproved {
		t.Errorf("review history missing approvals (institution=%v admin=%v): %+v", sawInstitutionApproved, sawApproved, history)
	}

	// The educator's own list (GET /courses?educator_id=<self>, the query
	// both the educator courses page and the educator dashboard use) must
	// include the published course with status "published".
	filters := map[string]interface{}{"educator_id": educatorID.String()}
	courses, total, err := svc.ListCourses(ctx, educatorID, true, 0, 100, filters)
	if err != nil {
		t.Fatalf("educator ListCourses failed: %v", err)
	}
	if total != 2 {
		t.Errorf("educator list total = %d, want 2 (published + draft)", total)
	}
	var listedPublished bool
	for _, c := range courses {
		if c.ID == course.ID {
			listedPublished = true
			if c.Status != domain.CourseStatusPublished {
				t.Errorf("educator list shows approved course with status %q, want %q", c.Status, domain.CourseStatusPublished)
			}
		}
		if c.ID == otherDraft.ID && c.Status != domain.CourseStatusDraft {
			t.Errorf("educator list shows other draft with status %q, want %q", c.Status, domain.CourseStatusDraft)
		}
	}
	if !listedPublished {
		t.Errorf("educator list does not contain the approved course")
	}

	// Public browsing still sees exactly the published course.
	public, total, err := svc.ListCourses(ctx, uuid.Nil, false, 0, 10, nil)
	if err != nil {
		t.Fatalf("public ListCourses failed: %v", err)
	}
	if total != 1 || len(public) != 1 || public[0].ID != course.ID {
		t.Errorf("public list = %d courses, want exactly the published course", total)
	}

	// The owner can open the published course directly.
	got, err := svc.GetCourse(ctx, course.ID, educatorID)
	if err != nil {
		t.Fatalf("owner GetCourse failed: %v", err)
	}
	if got.Status != domain.CourseStatusPublished {
		t.Errorf("owner GetCourse status = %q, want %q", got.Status, domain.CourseStatusPublished)
	}

	// Approval is not repeatable: a published course is no longer pending.
	if _, err := svc.ApproveCourse(ctx, adminID, course.ID); err != service.ErrCourseNotPendingReview {
		t.Errorf("second approve: expected ErrCourseNotPendingReview, got %v", err)
	}
}

/* ---------- Issue 2: unpublished-course preview authorization ---------- */

func TestCoursePreviewAuthorization(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	repID := uuid.New()
	otherRepID := uuid.New()
	otherEducatorID := uuid.New()
	adminID := uuid.New()
	studentID := uuid.New()
	institutionID := uuid.New()
	otherInstitutionID := uuid.New()

	statuses := []string{
		domain.CourseStatusDraft,
		domain.CourseStatusRevisionRequired,
		domain.CourseStatusInstitutionPendingReview,
		domain.CourseStatusPendingReview,
		domain.CourseStatusPublished,
	}

	for _, status := range statuses {
		t.Run(status, func(t *testing.T) {
			repo := newMockCourseRepo()
			addMembership(repo, institutionID, repID)
			addMembership(repo, otherInstitutionID, otherRepID)
			repo.admins[adminID] = true
			svc := service.NewService(repo)

			course := newTestCourse(educatorID)
			course.InstitutionID = &institutionID
			course.Status = status
			repo.CreateCourse(ctx, course)
			module := newTestModule(course.ID)
			repo.CreateModule(ctx, module)
			previewLesson := newTestLesson(module.ID)
			previewLesson.IsPreview = true
			previewLesson.Content = "Preview content"
			repo.CreateLesson(ctx, previewLesson)
			fullLesson := newTestLesson(module.ID)
			fullLesson.Content = "Full protected content"
			repo.CreateLesson(ctx, fullLesson)
			previewFilePath := "courses/" + course.ID.String() + "/lessons/" + previewLesson.ID.String() + "/materials/" + uuid.New().String()

			published := status == domain.CourseStatusPublished

			roles := []struct {
				name    string
				id      uuid.UUID
				allowed bool // preview audience: owner, own-institution rep, admin
			}{
				{"owner", educatorID, true},
				{"own-institution rep", repID, true},
				{"platform admin", adminID, true},
				{"cross-institution rep", otherRepID, false},
				{"other educator", otherEducatorID, false},
				{"student", studentID, false},
				{"unauthenticated", uuid.Nil, false},
			}

			for _, role := range roles {
				// GetCourse: the preview seam.
				_, err := svc.GetCourse(ctx, course.ID, role.id)
				if published || role.allowed {
					if err != nil {
						t.Errorf("[%s] GetCourse: expected success, got %v", role.name, err)
					}
				} else if !errors.Is(err, service.ErrCourseNotFound) {
					t.Errorf("[%s] GetCourse: expected ErrCourseNotFound, got %v", role.name, err)
				}

				// ListCourseModules: published is public; unpublished is
				// preview-audience only.
				modules, err := svc.ListCourseModules(ctx, course.ID, role.id)
				if published || role.allowed {
					if err != nil {
						t.Errorf("[%s] ListCourseModules: expected success, got %v", role.name, err)
					} else if len(modules) != 1 {
						t.Errorf("[%s] ListCourseModules: expected 1 module, got %d", role.name, len(modules))
					}
				} else if !errors.Is(err, service.ErrCourseNotFound) {
					t.Errorf("[%s] ListCourseModules: expected ErrCourseNotFound, got %v", role.name, err)
				}

				// ListLessons: allowed viewers see everything; on a
				// published course everyone else sees preview lessons
				// only; on an unpublished course everyone else is denied.
				lessons, err := svc.ListLessons(ctx, module.ID, role.id, nil)
				if role.allowed {
					if err != nil {
						t.Errorf("[%s] ListLessons: expected success, got %v", role.name, err)
					} else if len(lessons) != 2 {
						t.Errorf("[%s] ListLessons: expected 2 lessons, got %d", role.name, len(lessons))
					}
				} else if published {
					if err != nil {
						t.Errorf("[%s] ListLessons (published): expected preview-only list, got %v", role.name, err)
					} else if len(lessons) != 1 || !lessons[0].IsPreview {
						t.Errorf("[%s] ListLessons (published): expected only the preview lesson, got %d", role.name, len(lessons))
					}
				} else if !errors.Is(err, service.ErrUnauthorizedContentAccess) {
					t.Errorf("[%s] ListLessons: expected ErrUnauthorizedContentAccess, got %v", role.name, err)
				}

				// GetLesson: preview lessons are public only once the
				// course is published; full lessons need content access.
				for _, tc := range []struct {
					name   string
					lesson *domain.Lesson
				}{{"preview", previewLesson}, {"full", fullLesson}} {
					_, err := svc.GetLesson(ctx, tc.lesson.ID, role.id, nil)
					if published && tc.name == "preview" {
						if err != nil {
							t.Errorf("[%s] GetLesson %s (published): expected success, got %v", role.name, tc.name, err)
						}
					} else if role.allowed {
						if err != nil {
							t.Errorf("[%s] GetLesson %s: expected success, got %v", role.name, tc.name, err)
						}
					} else if !errors.Is(err, service.ErrUnauthorizedContentAccess) {
						t.Errorf("[%s] GetLesson %s: expected ErrUnauthorizedContentAccess, got %v", role.name, tc.name, err)
					}
				}

				// Materials: allowed viewers get the real listing;
				// unauthorized viewers get nothing from an unpublished
				// course (not even titles) and titles-only on a
				// published one (mock stores no materials, so assert
				// only the error behaviour).
				_, err = svc.ListCourseMaterials(ctx, course.ID, role.id)
				if published || role.allowed {
					if err != nil {
						t.Errorf("[%s] ListCourseMaterials: expected success, got %v", role.name, err)
					}
				} else if !errors.Is(err, service.ErrCourseNotFound) {
					t.Errorf("[%s] ListCourseMaterials: expected ErrCourseNotFound, got %v", role.name, err)
				}
				_, err = svc.ListLessonMaterials(ctx, previewLesson.ID, role.id)
				if published || role.allowed {
					if err != nil {
						t.Errorf("[%s] ListLessonMaterials: expected success, got %v", role.name, err)
					}
				} else if !errors.Is(err, service.ErrCourseNotFound) {
					t.Errorf("[%s] ListLessonMaterials: expected ErrCourseNotFound, got %v", role.name, err)
				}

				// CanViewCourseContent agrees with the preview audience
				// (no enrollments or entitlements are seeded here, so
				// nobody else can view content in any status).
				canView, err := svc.CanViewCourseContent(ctx, role.id, course.ID)
				if err != nil {
					t.Errorf("[%s] CanViewCourseContent: unexpected error %v", role.name, err)
				}
				if canView != role.allowed {
					t.Errorf("[%s] CanViewCourseContent: got %v, want %v", role.name, canView, role.allowed)
				}
			}

			// Private-file preview bypass: a preview lesson's files are
			// preview content only for a published course.
			isPreview, err := svc.IsPreviewContent(ctx, previewFilePath)
			if err != nil {
				t.Fatalf("IsPreviewContent failed: %v", err)
			}
			if isPreview != published {
				t.Errorf("IsPreviewContent = %v for status %q, want %v", isPreview, status, published)
			}

			// Review history stays preview-audience only in every status.
			for _, tc := range []struct {
				name    string
				id      uuid.UUID
				allowed bool
			}{
				{"owner", educatorID, true},
				{"own-institution rep", repID, true},
				{"platform admin", adminID, true},
				{"cross-institution rep", otherRepID, false},
				{"student", studentID, false},
				{"unauthenticated", uuid.Nil, false},
			} {
				_, err := svc.GetCourseReviewHistory(ctx, course.ID, tc.id)
				if tc.allowed && err != nil {
					t.Errorf("[%s] GetCourseReviewHistory: expected success, got %v", tc.name, err)
				}
				if !tc.allowed && !errors.Is(err, service.ErrUnauthorized) {
					t.Errorf("[%s] GetCourseReviewHistory: expected ErrUnauthorized, got %v", tc.name, err)
				}
			}
		})
	}
}

/* ---------- P1–P4: independent educators, versions, single-active enrollment, uploads ---------- */

func TestCreateIndependentCourseSkipsInstitution(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	repo := newMockCourseRepo()
	svc := service.NewService(repo)

	course, err := svc.CreateCourse(ctx, educatorID, service.CreateCourseInput{
		Title:              "Independent Skills Course",
		Slug:               "independent-skills",
		Description:        "A course with no institution",
		ProviderType:       domain.ProviderTypeIndependent,
		SkillsStage:        domain.SkillsStage2,
		LearningObjectives: []string{"Learn to code", "Build a project"},
		Level:              domain.CourseLevelBeginner,
		Currency:           "USD",
	})
	if err != nil {
		t.Fatalf("independent creation should succeed without any institution membership, got %v", err)
	}
	if course.InstitutionID != nil {
		t.Errorf("independent course must have nil institution_id, got %v", course.InstitutionID)
	}
	if course.ProviderType != domain.ProviderTypeIndependent {
		t.Errorf("provider_type = %q, want independent", course.ProviderType)
	}
	if course.CurrentVersionID == nil {
		t.Fatal("created course must have a v1 draft version (CurrentVersionID)")
	}
	version, err := repo.GetCourseVersionByID(ctx, *course.CurrentVersionID)
	if err != nil || version == nil {
		t.Fatalf("v1 version missing: %v", err)
	}
	if version.VersionNumber != 1 || version.Status != domain.VersionStatusDraft {
		t.Errorf("v1 = number %d status %q, want 1/draft", version.VersionNumber, version.Status)
	}
	// Independent courses skip institution review: submit goes straight to
	// pending_review (platform review). Use a submittable course shape.
	course.CategoryID = func() *uuid.UUID { id := uuid.New(); return &id }()
	_ = repo.UpdateCourse(ctx, course)
	module := newTestModule(course.ID)
	_ = repo.CreateModule(ctx, module)
	_ = repo.CreateLesson(ctx, newTestLesson(module.ID))
	submitted, err := svc.SubmitCourseForReview(ctx, educatorID, course.ID)
	if err != nil {
		t.Fatalf("independent submit for review failed: %v", err)
	}
	if submitted.Status != domain.CourseStatusPendingReview {
		t.Errorf("independent submit status = %q, want pending_review", submitted.Status)
	}
}

func TestCreateCourseRejectsDuplicateSlugGlobally(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	instA := uuid.New()
	instB := uuid.New()
	repo := newMockCourseRepo()
	repo.memberships[instA] = map[uuid.UUID]bool{educatorID: true}
	repo.memberships[instB] = map[uuid.UUID]bool{educatorID: true}
	svc := service.NewService(repo)

	mk := func(inst uuid.UUID) service.CreateCourseInput {
		return service.CreateCourseInput{
			Title: "Same Slug", Slug: "same-slug", Description: "desc",
			InstitutionID: uuidPtr(inst), Level: domain.CourseLevelBeginner, Currency: "USD",
		}
	}
	if _, err := svc.CreateCourse(ctx, educatorID, mk(instA)); err != nil {
		t.Fatalf("first course failed: %v", err)
	}
	// Same slug under a DIFFERENT institution must still conflict:
	// slugs are globally unique across providers (000023).
	if _, err := svc.CreateCourse(ctx, educatorID, mk(instB)); !errors.Is(err, service.ErrDuplicateSlug) {
		t.Errorf("expected ErrDuplicateSlug across institutions, got %v", err)
	}
}

func TestCreateCourseRejectsInvalidLearningObjectives(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	repo := newMockCourseRepo()
	svc := service.NewService(repo)
	_, err := svc.CreateCourse(ctx, educatorID, service.CreateCourseInput{
		Title: "Too Many Objectives", Slug: "too-many", Description: "desc",
		ProviderType:       domain.ProviderTypeIndependent,
		LearningObjectives: []string{"a", "b", "c", "d", "e", "f", "g", "h", "i"},
		Level:              domain.CourseLevelBeginner, Currency: "USD",
	})
	if !errors.Is(err, service.ErrInvalidLearningObjectives) {
		t.Errorf("expected ErrInvalidLearningObjectives for 9 objectives, got %v", err)
	}
}

func TestEnrollWithdrawFreesSlot(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	learnerID := uuid.New()
	repo := newMockCourseRepo()
	svc := service.NewService(repo)
	course := newTestCourse(educatorID)
	course.Status = domain.CourseStatusPublished
	if err := repo.CreateCourse(ctx, course); err != nil {
		t.Fatalf("create course: %v", err)
	}
	enrollment, err := svc.EnrollInCourse(ctx, learnerID, course.ID)
	if err != nil {
		t.Fatalf("first enroll: %v", err)
	}
	// Active duplicate must fail with the P4 sentinel (409).
	if _, err := svc.EnrollInCourse(ctx, learnerID, course.ID); !errors.Is(err, service.ErrAlreadyActivelyEnrolled) {
		t.Errorf("expected ErrAlreadyActivelyEnrolled, got %v", err)
	}
	// Withdraw frees the slot: re-enrollment succeeds.
	withdrawn, err := svc.WithdrawEnrollment(ctx, learnerID, enrollment.ID)
	if err != nil {
		t.Fatalf("withdraw: %v", err)
	}
	if withdrawn.Status != domain.EnrollmentStatusWithdrawn {
		t.Errorf("withdrawn status = %q, want withdrawn", withdrawn.Status)
	}
	if _, err := svc.EnrollInCourse(ctx, learnerID, course.ID); err != nil {
		t.Errorf("re-enroll after withdrawal should succeed, got %v", err)
	}
	// Withdrawing a non-active enrollment fails.
	if _, err := svc.WithdrawEnrollment(ctx, learnerID, enrollment.ID); !errors.Is(err, service.ErrEnrollmentNotActive) {
		t.Errorf("expected ErrEnrollmentNotActive for already-withdrawn enrollment, got %v", err)
	}
}

func TestCompletionDerivedFromLessonsNotCertificate(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	learnerID := uuid.New()
	repo := newMockCourseRepo()
	svc := service.NewService(repo)
	course := newTestCourse(educatorID)
	course.Status = domain.CourseStatusPublished
	_ = repo.CreateCourse(ctx, course)
	module := newTestModule(course.ID)
	_ = repo.CreateModule(ctx, module)
	lesson := newTestLesson(module.ID)
	_ = repo.CreateLesson(ctx, lesson)
	enrollment, err := svc.EnrollInCourse(ctx, learnerID, course.ID)
	if err != nil {
		t.Fatalf("enroll: %v", err)
	}
	// Complete the only lesson: enrollment must become completed even
	// though no certificate was ever issued.
	if _, err := svc.UpdateLessonProgress(ctx, learnerID, enrollment.ID, lesson.ID, true); err != nil {
		t.Fatalf("progress update: %v", err)
	}
	updated, err := repo.GetEnrollmentByID(ctx, enrollment.ID)
	if err != nil {
		t.Fatalf("get enrollment: %v", err)
	}
	if updated.Status != domain.EnrollmentStatusCompleted {
		t.Errorf("status = %q, want completed after all required lessons", updated.Status)
	}
	if updated.CompletedAt == nil {
		t.Error("completed enrollment must have CompletedAt set")
	}
	if _, err := repo.GetCertificateByEnrollment(ctx, enrollment.ID); err == nil {
		t.Error("no certificate should exist: completion is independent of certificate issuance")
	}
	// Completed also frees the slot.
	if _, err := svc.EnrollInCourse(ctx, learnerID, course.ID); err != nil {
		t.Errorf("re-enroll after completion should succeed, got %v", err)
	}
}

func TestCreateNewDraftVersionFromRejected(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	repo := newMockCourseRepo()
	svc := service.NewService(repo)
	course, err := svc.CreateCourse(ctx, educatorID, service.CreateCourseInput{
		Title: "Rejected Course", Slug: "rejected-course", Description: "desc",
		ProviderType: domain.ProviderTypeIndependent, Level: domain.CourseLevelBeginner, Currency: "USD",
	})
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	// Simulate a rejected v1.
	course.Status = domain.CourseStatusRejected
	_ = repo.UpdateCourse(ctx, course)
	version, _ := repo.GetCourseVersionByID(ctx, *course.CurrentVersionID)
	version.Status = domain.VersionStatusRejected
	_ = repo.UpdateCourseVersion(ctx, version)

	newVersion, err := svc.CreateNewDraftVersion(ctx, educatorID, course.ID)
	if err != nil {
		t.Fatalf("new draft from rejected: %v", err)
	}
	if newVersion.VersionNumber != 2 || newVersion.Status != domain.VersionStatusDraft {
		t.Errorf("new version = %d/%q, want 2/draft", newVersion.VersionNumber, newVersion.Status)
	}
	// The rejected version stays immutable.
	old, _ := repo.GetCourseVersionByID(ctx, version.ID)
	if old.Status != domain.VersionStatusRejected {
		t.Errorf("rejected version status changed to %q, must stay rejected", old.Status)
	}
	updated, _ := repo.GetCourseByID(ctx, course.ID)
	if updated.Status != domain.CourseStatusDraft {
		t.Errorf("course status = %q, want draft after new version", updated.Status)
	}
	if updated.CurrentVersionID == nil || *updated.CurrentVersionID != newVersion.ID {
		t.Error("course CurrentVersionID must point at the new draft version")
	}
}

func TestListDuplicateActiveEnrollments(t *testing.T) {
	ctx := context.Background()
	adminID := uuid.New()
	learnerID := uuid.New()
	educatorID := uuid.New()
	repo := newMockCourseRepo()
	repo.admins[adminID] = true
	svc := service.NewService(repo)
	course := newTestCourse(educatorID)
	course.Status = domain.CourseStatusPublished
	_ = repo.CreateCourse(ctx, course)
	// Seed two active enrollments for the same (course, learner) pair
	// (the situation migration 000026 cleans up).
	seedEnrollment(repo, course.ID, learnerID)
	seedEnrollment(repo, course.ID, learnerID)
	dups, err := svc.ListDuplicateActiveEnrollments(ctx, adminID)
	if err != nil {
		t.Fatalf("list duplicates: %v", err)
	}
	if len(dups) != 1 || dups[0].ActiveCount != 2 {
		t.Fatalf("expected 1 duplicate pair with 2 actives, got %+v", dups)
	}
	// Non-admins cannot see the report.
	if _, err := svc.ListDuplicateActiveEnrollments(ctx, learnerID); !errors.Is(err, service.ErrUnauthorized) {
		t.Errorf("expected ErrUnauthorized for non-admin, got %v", err)
	}
}

func TestCanInspectCourseNilGuard(t *testing.T) {
	ctx := context.Background()
	repo := newMockCourseRepo()
	svc := service.NewService(repo)
	// Independent course: no institution, no representative audience.
	// A stranger must get not-found (not a panic) for its review history.
	educatorID := uuid.New()
	course, err := svc.CreateCourse(ctx, educatorID, service.CreateCourseInput{
		Title: "Independent", Slug: "independent-nil-guard", Description: "desc",
		ProviderType: domain.ProviderTypeIndependent, Level: domain.CourseLevelBeginner, Currency: "USD",
	})
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	if _, err := svc.GetCourseReviewHistory(ctx, course.ID, uuid.New()); !errors.Is(err, service.ErrUnauthorized) {
		t.Errorf("stranger on independent course: expected ErrUnauthorized, got %v", err)
	}
}

/* ---------- P2: uploads through the service (LocalDiskStore) ---------- */

func TestUploadCourseCoverAndReplace(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	repo := newMockCourseRepo()
	root := t.TempDir()
	store := storage.NewLocalDiskStore(root)
	svc := service.NewServiceWithStorage(repo, store)

	course, err := svc.CreateCourse(ctx, educatorID, service.CreateCourseInput{
		Title: "Cover Course", Slug: "cover-course", Description: "desc",
		ProviderType: domain.ProviderTypeIndependent, Level: domain.CourseLevelBeginner, Currency: "USD",
	})
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	// Minimal valid PNG (signature + IHDR): DetectContentType sniffs image/png.
	png := []byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52}
	updated, err := svc.UploadCourseCover(ctx, educatorID, course.ID, service.UploadFileInput{FileName: "cover.png", Data: png})
	if err != nil {
		t.Fatalf("cover upload: %v", err)
	}
	if updated.ThumbnailFileType != "image/png" || updated.ThumbnailStorageKey == "" {
		t.Errorf("cover metadata = type %q key %q", updated.ThumbnailFileType, updated.ThumbnailStorageKey)
	}
	if exists, _ := store.Exists(ctx, updated.ThumbnailStorageKey); !exists {
		t.Error("cover object missing from store after upload")
	}
	firstKey := updated.ThumbnailStorageKey
	// Replacement: second upload deletes the first object.
	jpeg := []byte{0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00}
	updated2, err := svc.UploadCourseCover(ctx, educatorID, course.ID, service.UploadFileInput{FileName: "cover2.jpg", Data: jpeg})
	if err != nil {
		t.Fatalf("cover replacement: %v", err)
	}
	if updated2.ThumbnailStorageKey == firstKey {
		t.Error("replacement must store a new key")
	}
	if exists, _ := store.Exists(ctx, firstKey); exists {
		t.Error("old cover object must be deleted on replacement")
	}
	if exists, _ := store.Exists(ctx, updated2.ThumbnailStorageKey); !exists {
		t.Error("new cover object missing after replacement")
	}
	// Wrong MIME (sniffed, not client-supplied) is rejected.
	text := []byte("hello, this is plain text, not an image at all........")
	if _, err := svc.UploadCourseCover(ctx, educatorID, course.ID, service.UploadFileInput{FileName: "cover.png", Data: text, ContentType: "image/png"}); !errors.Is(err, service.ErrInvalidFileType) {
		t.Errorf("expected ErrInvalidFileType for sniffed text/plain, got %v", err)
	}
	// A stranger cannot upload a cover for someone else's course.
	if _, err := svc.UploadCourseCover(ctx, uuid.New(), course.ID, service.UploadFileInput{FileName: "x.png", Data: png}); !errors.Is(err, service.ErrCourseNotFound) {
		t.Errorf("expected ErrCourseNotFound for non-owner cover upload, got %v", err)
	}
}

// TestGetCourseCoverAuthorization covers cover serving: a published
// course's cover is public, an unpublished course's cover is limited to
// the inspection audience (owner, platform admin, institution
// representative of the course's institution), and a course without a
// cover answers not-found. thumbnail_url is populated on detail/list
// payloads only when a cover exists and never contains the storage key.
func TestGetCourseCoverAuthorization(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	adminID := uuid.New()
	repID := uuid.New()
	otherRepID := uuid.New()
	strangerID := uuid.New()
	institutionID := uuid.New()
	otherInstitutionID := uuid.New()
	repo := newMockCourseRepo()
	repo.admins[adminID] = true
	repo.memberships[institutionID] = map[uuid.UUID]bool{educatorID: true, repID: true}
	repo.memberships[otherInstitutionID] = map[uuid.UUID]bool{otherRepID: true}
	store := storage.NewLocalDiskStore(t.TempDir())
	svc := service.NewServiceWithStorage(repo, store)

	course, err := svc.CreateCourse(ctx, educatorID, service.CreateCourseInput{
		Title: "Cover Auth Course", Slug: "cover-auth-course", Description: "desc",
		InstitutionID: &institutionID, Level: domain.CourseLevelBeginner, Currency: "USD",
	})
	if err != nil {
		t.Fatalf("create: %v", err)
	}

	// No cover yet: not-found for everyone, and thumbnail_url stays
	// empty so the frontend AI-cover fallback still applies.
	if _, err := svc.GetCourseCover(ctx, educatorID, course.ID); !errors.Is(err, service.ErrCourseNotFound) {
		t.Errorf("no cover (owner): expected ErrCourseNotFound, got %v", err)
	}
	detail, err := svc.GetCourse(ctx, course.ID, educatorID)
	if err != nil {
		t.Fatalf("get course: %v", err)
	}
	if detail.ThumbnailURL != "" {
		t.Errorf("thumbnail_url without cover = %q, want empty", detail.ThumbnailURL)
	}

	png := []byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52}
	updated, err := svc.UploadCourseCover(ctx, educatorID, course.ID, service.UploadFileInput{FileName: "cover.png", Data: png})
	if err != nil {
		t.Fatalf("cover upload: %v", err)
	}
	wantURLPrefix := "/api/v1/courses/" + course.ID.String() + "/cover?v="
	if !strings.HasPrefix(updated.ThumbnailURL, wantURLPrefix) {
		t.Errorf("upload response thumbnail_url = %q, want prefix %q", updated.ThumbnailURL, wantURLPrefix)
	}
	if strings.Contains(updated.ThumbnailURL, updated.ThumbnailStorageKey) {
		t.Errorf("thumbnail_url must never contain the storage key: %q", updated.ThumbnailURL)
	}

	// Unpublished (draft): owner, platform admin, and the institution
	// representative may fetch it; a stranger, another institution's
	// representative, and an anonymous caller get not-found.
	for _, tc := range []struct {
		name      string
		requester uuid.UUID
		wantErr   bool
	}{
		{"owner", educatorID, false},
		{"platform admin", adminID, false},
		{"institution representative", repID, false},
		{"other institution representative", otherRepID, true},
		{"stranger", strangerID, true},
		{"anonymous", uuid.Nil, true},
	} {
		cover, err := svc.GetCourseCover(ctx, tc.requester, course.ID)
		if tc.wantErr {
			if !errors.Is(err, service.ErrCourseNotFound) {
				t.Errorf("draft cover (%s): expected ErrCourseNotFound, got %v", tc.name, err)
			}
			continue
		}
		if err != nil {
			t.Errorf("draft cover (%s): %v", tc.name, err)
			continue
		}
		if cover.ContentType != "image/png" || cover.Published {
			t.Errorf("draft cover (%s): content type %q published %v", tc.name, cover.ContentType, cover.Published)
		}
		_ = cover.Reader.Close()
	}

	// Educator list payload carries thumbnail_url.
	mine, _, err := svc.ListCourses(ctx, educatorID, true, 0, 10, map[string]interface{}{"educator_id": educatorID.String()})
	if err != nil {
		t.Fatalf("educator list: %v", err)
	}
	if len(mine) != 1 || !strings.HasPrefix(mine[0].ThumbnailURL, wantURLPrefix) {
		t.Errorf("educator list thumbnail_url = %+v", mine)
	}

	// Published: the cover is public, including anonymously, and the
	// catalogue list carries thumbnail_url.
	repo.courses[course.ID].Status = domain.CourseStatusPublished
	cover, err := svc.GetCourseCover(ctx, uuid.Nil, course.ID)
	if err != nil {
		t.Fatalf("published cover (anonymous): %v", err)
	}
	if !cover.Published || cover.ContentType != "image/png" {
		t.Errorf("published cover: published %v content type %q", cover.Published, cover.ContentType)
	}
	_ = cover.Reader.Close()
	catalogue, _, err := svc.ListCourses(ctx, uuid.Nil, false, 0, 10, map[string]interface{}{})
	if err != nil {
		t.Fatalf("catalogue list: %v", err)
	}
	if len(catalogue) != 1 || !strings.HasPrefix(catalogue[0].ThumbnailURL, wantURLPrefix) {
		t.Errorf("catalogue thumbnail_url = %+v", catalogue)
	}
	detail, err = svc.GetCourse(ctx, course.ID, uuid.Nil)
	if err != nil {
		t.Fatalf("published detail: %v", err)
	}
	if !strings.HasPrefix(detail.ThumbnailURL, wantURLPrefix) {
		t.Errorf("published detail thumbnail_url = %q", detail.ThumbnailURL)
	}

	// A missing course is not-found, published or not.
	if _, err := svc.GetCourseCover(ctx, uuid.Nil, uuid.New()); !errors.Is(err, service.ErrCourseNotFound) {
		t.Errorf("missing course: expected ErrCourseNotFound, got %v", err)
	}
}

func TestUploadCourseMaterialAndOrphanCleanup(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	repo := newMockCourseRepo()
	root := t.TempDir()
	store := storage.NewLocalDiskStore(root)
	svc := service.NewServiceWithStorage(repo, store)

	course, err := svc.CreateCourse(ctx, educatorID, service.CreateCourseInput{
		Title: "Material Course", Slug: "material-course", Description: "desc",
		ProviderType: domain.ProviderTypeIndependent, Level: domain.CourseLevelBeginner, Currency: "USD",
	})
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	pdf := []byte("%PDF-1.4 fake pdf bytes for testing purposes........")
	material, err := svc.UploadCourseMaterialFile(ctx, educatorID, course.ID, service.UploadFileInput{FileName: "notes.pdf", Data: pdf})
	if err != nil {
		t.Fatalf("material upload: %v", err)
	}
	if material.StorageKey == "" || material.Checksum == "" || material.UploadStatus != domain.UploadStatusConfirmed {
		t.Errorf("material metadata incomplete: %+v", material)
	}
	if !strings.HasPrefix(material.FileURL, "/api/v1/courses/uploads/private/") {
		t.Errorf("FileURL must be the authorized proxy path, got %q", material.FileURL)
	}
	if strings.Contains(material.FileURL, "http") {
		t.Errorf("FileURL must never be a public URL, got %q", material.FileURL)
	}
	if exists, _ := store.Exists(ctx, material.StorageKey); !exists {
		t.Error("material object missing from store")
	}
	// Authorized retrieval through the proxy path (service-level).
	reader, contentType, err := svc.GetPrivateObject(ctx, educatorID, material.StorageKey)
	if err != nil {
		t.Fatalf("GetPrivateObject (owner): %v", err)
	}
	_ = reader.Close()
	if contentType != "application/pdf" {
		t.Errorf("content type = %q, want application/pdf", contentType)
	}
	if _, _, err := svc.GetPrivateObject(ctx, uuid.New(), material.StorageKey); !errors.Is(err, service.ErrUnauthorizedContentAccess) {
		t.Errorf("stranger GetPrivateObject: expected ErrUnauthorizedContentAccess, got %v", err)
	}

	// Orphan cleanup: a pending upload older than 24h is removed with
	// its object; a fresh pending upload is kept.
	oldKey := "courses/" + course.ID.String() + "/materials/old-orphan.pdf"
	if _, err := store.Put(ctx, oldKey, pdf, "application/pdf"); err != nil {
		t.Fatalf("seed orphan object: %v", err)
	}
	_ = repo.CreateStorageUpload(ctx, &domain.StorageUpload{
		StorageKey: oldKey, StorageDriver: "local", OwnerType: "course_material",
		FileName: "old-orphan.pdf", FileType: "application/pdf", FileSize: int64(len(pdf)),
		Status: domain.UploadStatusPending, CreatedAt: time.Now().Add(-25 * time.Hour),
	})
	freshKey := "courses/" + course.ID.String() + "/materials/fresh-orphan.pdf"
	if _, err := store.Put(ctx, freshKey, pdf, "application/pdf"); err != nil {
		t.Fatalf("seed fresh object: %v", err)
	}
	_ = repo.CreateStorageUpload(ctx, &domain.StorageUpload{
		StorageKey: freshKey, StorageDriver: "local", OwnerType: "course_material",
		FileName: "fresh-orphan.pdf", FileType: "application/pdf", FileSize: int64(len(pdf)),
		Status: domain.UploadStatusPending, CreatedAt: time.Now(),
	})
	removed, err := svc.CleanupOrphanUploads(ctx)
	if err != nil {
		t.Fatalf("cleanup: %v", err)
	}
	if removed != 1 {
		t.Errorf("cleanup removed %d, want 1 (only the 25h-old pending upload)", removed)
	}
	if exists, _ := store.Exists(ctx, oldKey); exists {
		t.Error("orphan object must be deleted by the sweeper")
	}
	if exists, _ := store.Exists(ctx, freshKey); !exists {
		t.Error("fresh pending upload must be kept by the sweeper")
	}
}

func TestUploadWithoutStoreFailsClearly(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	repo := newMockCourseRepo()
	svc := service.NewService(repo) // no store wired
	course, err := svc.CreateCourse(ctx, educatorID, service.CreateCourseInput{
		Title: "No Store", Slug: "no-store", Description: "desc",
		ProviderType: domain.ProviderTypeIndependent, Level: domain.CourseLevelBeginner, Currency: "USD",
	})
	if err != nil {
		t.Fatalf("create: %v", err)
	}
	png := []byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A}
	if _, err := svc.UploadCourseCover(ctx, educatorID, course.ID, service.UploadFileInput{FileName: "c.png", Data: png}); !errors.Is(err, service.ErrStorageNotConfigured) {
		t.Errorf("expected ErrStorageNotConfigured, got %v", err)
	}
}

// TestListCourseStudentsAccess covers the educator student list: the
// course owner and an institution representative of the course's own
// institution may see the roster; another educator, a representative of a
// different institution, a platform admin, and an anonymous requester may
// not. A missing course is ErrCourseNotFound.
func TestListCourseStudentsAccess(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	otherEducatorID := uuid.New()
	repID := uuid.New()
	otherRepID := uuid.New()
	adminID := uuid.New()
	institutionID := uuid.New()
	otherInstitutionID := uuid.New()
	learnerA := uuid.New()
	learnerB := uuid.New()
	learnerC := uuid.New()

	repo := newMockCourseRepo()
	repo.admins[adminID] = true
	repo.memberships[institutionID] = map[uuid.UUID]bool{repID: true}
	repo.memberships[otherInstitutionID] = map[uuid.UUID]bool{otherRepID: true}
	repo.learnerNames[learnerA] = "Aster Bekele"
	repo.learnerNames[learnerB] = "Bereket Tadesse"
	repo.learnerNames[learnerC] = "Chaltu Lemma"
	svc := service.NewService(repo)

	course := &domain.Course{
		ID: uuid.New(), Title: "Roster Course", Slug: "roster-course",
		EducatorID: educatorID, InstitutionID: &institutionID,
		ProviderType: domain.ProviderTypeInstitution, Status: domain.CourseStatusPublished,
	}
	if err := repo.CreateCourse(ctx, course); err != nil {
		t.Fatalf("seed course: %v", err)
	}
	now := time.Now()
	completedAt := now.Add(-24 * time.Hour)
	if err := repo.CreateEnrollment(ctx, &domain.Enrollment{
		ID: uuid.New(), CourseID: course.ID, LearnerID: learnerB,
		Status: domain.EnrollmentStatusCompleted, EnrolledAt: now.Add(-48 * time.Hour),
		CompletedAt: &completedAt, Progress: 100,
	}); err != nil {
		t.Fatalf("seed enrollment B: %v", err)
	}
	if err := repo.CreateEnrollment(ctx, &domain.Enrollment{
		ID: uuid.New(), CourseID: course.ID, LearnerID: learnerA,
		Status: domain.EnrollmentStatusActive, EnrolledAt: now.Add(-time.Hour), Progress: 40,
	}); err != nil {
		t.Fatalf("seed enrollment A: %v", err)
	}
	// Withdrawn learners stay on the roster (the UI filters by status);
	// they are only excluded from students_count, not from the list.
	if err := repo.CreateEnrollment(ctx, &domain.Enrollment{
		ID: uuid.New(), CourseID: course.ID, LearnerID: learnerC,
		Status: domain.EnrollmentStatusWithdrawn, EnrolledAt: now.Add(-72 * time.Hour), Progress: 10,
	}); err != nil {
		t.Fatalf("seed enrollment C: %v", err)
	}

	// Owner sees the roster, oldest enrollment first, with names/progress.
	students, err := svc.ListCourseStudents(ctx, course.ID, educatorID)
	if err != nil {
		t.Fatalf("owner list: %v", err)
	}
	if len(students) != 3 {
		t.Fatalf("owner list len = %d, want 3", len(students))
	}
	if students[0].LearnerName != "Chaltu Lemma" || students[0].Status != domain.EnrollmentStatusWithdrawn || students[0].Progress != 10 {
		t.Errorf("first student = %+v, want withdrawn Chaltu at 10%%", students[0])
	}
	if students[1].LearnerName != "Bereket Tadesse" || students[1].Status != domain.EnrollmentStatusCompleted || students[1].Progress != 100 {
		t.Errorf("second student = %+v, want completed Bereket at 100%%", students[1])
	}
	if students[2].LearnerName != "Aster Bekele" || students[2].Status != domain.EnrollmentStatusActive || students[2].Progress != 40 {
		t.Errorf("third student = %+v, want active Aster at 40%%", students[2])
	}

	// Institution representative of the course's institution may list.
	if _, err := svc.ListCourseStudents(ctx, course.ID, repID); err != nil {
		t.Errorf("institution representative list: %v", err)
	}

	// Everyone else is refused.
	for name, requester := range map[string]uuid.UUID{
		"other educator":        otherEducatorID,
		"other institution rep": otherRepID,
		"platform admin":        adminID,
		"enrolled learner":      learnerA,
		"anonymous":             uuid.Nil,
	} {
		if _, err := svc.ListCourseStudents(ctx, course.ID, requester); !errors.Is(err, service.ErrUnauthorized) {
			t.Errorf("%s: err = %v, want ErrUnauthorized", name, err)
		}
	}

	// Missing course.
	if _, err := svc.ListCourseStudents(ctx, uuid.New(), educatorID); !errors.Is(err, service.ErrCourseNotFound) {
		t.Errorf("missing course: err = %v, want ErrCourseNotFound", err)
	}

	// Independent course: only the owner; no institution audience exists.
	indCourse := &domain.Course{
		ID: uuid.New(), Title: "Independent Roster", Slug: "independent-roster",
		EducatorID: educatorID, ProviderType: domain.ProviderTypeIndependent,
		Status: domain.CourseStatusPublished,
	}
	if err := repo.CreateCourse(ctx, indCourse); err != nil {
		t.Fatalf("seed independent course: %v", err)
	}
	if students, err := svc.ListCourseStudents(ctx, indCourse.ID, educatorID); err != nil || len(students) != 0 {
		t.Errorf("independent owner list = %v, %v; want empty, nil", students, err)
	}
	if _, err := svc.ListCourseStudents(ctx, indCourse.ID, repID); !errors.Is(err, service.ErrUnauthorized) {
		t.Errorf("independent rep: err = %v, want ErrUnauthorized", err)
	}
}

// TestListEnrollmentProgress covers the My Progress summary: course
// titles, version-agnostic lesson counts that agree with the persisted
// percent, newest-first ordering, and strict scoping to the learner.
func TestListEnrollmentProgress(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	learnerID := uuid.New()
	otherLearnerID := uuid.New()
	repo := newMockCourseRepo()
	svc := service.NewService(repo)

	course := newTestCourse(educatorID)
	course.Title = "Progress Course"
	course.Status = domain.CourseStatusPublished
	if err := repo.CreateCourse(ctx, course); err != nil {
		t.Fatalf("seed course: %v", err)
	}
	module := newTestModule(course.ID)
	if err := repo.CreateModule(ctx, module); err != nil {
		t.Fatalf("seed module: %v", err)
	}
	lessonA := newTestLesson(module.ID)
	lessonB := newTestLesson(module.ID)
	lessonC := newTestLesson(module.ID)
	lessonD := newTestLesson(module.ID)
	for _, l := range []*domain.Lesson{lessonA, lessonB, lessonC, lessonD} {
		if err := repo.CreateLesson(ctx, l); err != nil {
			t.Fatalf("seed lesson: %v", err)
		}
	}

	enrollment := seedEnrollment(repo, course.ID, learnerID)
	enrollment.Progress = 50
	enrollment.EnrolledAt = time.Now().Add(-time.Hour)
	for _, l := range []*domain.Lesson{lessonA, lessonB} {
		if err := repo.CreateLessonProgress(ctx, &domain.LessonProgress{
			ID: uuid.New(), EnrollmentID: enrollment.ID, LessonID: l.ID, IsCompleted: true,
		}); err != nil {
			t.Fatalf("seed progress: %v", err)
		}
	}
	// Another learner's enrollment in the same course must not leak in.
	seedEnrollment(repo, course.ID, otherLearnerID)

	summaries, err := svc.ListEnrollmentProgress(ctx, learnerID)
	if err != nil {
		t.Fatalf("list progress: %v", err)
	}
	if len(summaries) != 1 {
		t.Fatalf("summaries len = %d, want 1 (own enrollments only)", len(summaries))
	}
	s := summaries[0]
	if s.CourseTitle != "Progress Course" || s.CompletedLessons != 2 || s.TotalLessons != 4 || s.Progress != 50 {
		t.Errorf("summary = %+v, want title + 2/4 lessons at 50%%", s)
	}
	if s.Status != domain.EnrollmentStatusActive {
		t.Errorf("status = %q, want active", s.Status)
	}

	// A learner with no enrollments gets an empty list, not an error.
	empty, err := svc.ListEnrollmentProgress(ctx, uuid.New())
	if err != nil || len(empty) != 0 {
		t.Errorf("empty learner = %v, %v; want empty, nil", empty, err)
	}
}

// TestListMyReviews covers the My Reviews list: own reviews only, course
// titles attached, newest first. Editing stays owner-only via the
// existing UpdateReview.
func TestListMyReviews(t *testing.T) {
	ctx := context.Background()
	educatorID := uuid.New()
	learnerID := uuid.New()
	otherLearnerID := uuid.New()
	repo := newMockCourseRepo()
	svc := service.NewService(repo)

	courseA := newTestCourse(educatorID)
	courseA.Title = "Course A"
	courseB := newTestCourse(educatorID)
	courseB.Title = "Course B"
	for _, c := range []*domain.Course{courseA, courseB} {
		if err := repo.CreateCourse(ctx, c); err != nil {
			t.Fatalf("seed course: %v", err)
		}
	}
	now := time.Now()
	older := &domain.CourseReview{
		ID: uuid.New(), CourseID: courseA.ID, UserID: learnerID,
		Rating: 4, Title: "Good", Comment: "Solid course",
		CreatedAt: now.Add(-48 * time.Hour), UpdatedAt: now.Add(-48 * time.Hour),
	}
	newer := &domain.CourseReview{
		ID: uuid.New(), CourseID: courseB.ID, UserID: learnerID,
		Rating: 5, Title: "Great", Comment: "Loved it",
		CreatedAt: now.Add(-time.Hour), UpdatedAt: now.Add(-time.Hour),
	}
	other := &domain.CourseReview{
		ID: uuid.New(), CourseID: courseA.ID, UserID: otherLearnerID,
		Rating: 2, Title: "Meh", CreatedAt: now, UpdatedAt: now,
	}
	for _, r := range []*domain.CourseReview{older, newer, other} {
		if err := repo.CreateReview(ctx, r); err != nil {
			t.Fatalf("seed review: %v", err)
		}
	}

	reviews, err := svc.ListMyReviews(ctx, learnerID)
	if err != nil {
		t.Fatalf("list my reviews: %v", err)
	}
	if len(reviews) != 2 {
		t.Fatalf("reviews len = %d, want 2 (own reviews only)", len(reviews))
	}
	if reviews[0].ID != newer.ID || reviews[0].CourseTitle != "Course B" {
		t.Errorf("first review = %+v, want newest (Course B)", reviews[0])
	}
	if reviews[1].ID != older.ID || reviews[1].CourseTitle != "Course A" {
		t.Errorf("second review = %+v, want older (Course A)", reviews[1])
	}
}
