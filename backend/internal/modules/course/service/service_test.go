package service_test

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/modules/course/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/course/service"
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
	// memberships maps institutionID -> set of active educator userIDs
	memberships map[uuid.UUID]map[uuid.UUID]bool
	entitlements map[uuid.UUID]*domain.CourseEntitlement
}

func newMockCourseRepo() *mockCourseRepo {
	return &mockCourseRepo{
		courses:       make(map[uuid.UUID]*domain.Course),
		modules:       make(map[uuid.UUID]*domain.CourseModule),
		lessons:       make(map[uuid.UUID]*domain.Lesson),
		enrollments:   make(map[uuid.UUID]*domain.Enrollment),
		progress:      make(map[string]*domain.LessonProgress),
		certificates:  make(map[uuid.UUID]*domain.CourseCertificate),
		reviews:       make(map[uuid.UUID]*domain.CourseReview),
		courseReviews: make(map[uuid.UUID]map[uuid.UUID]*domain.CourseReview),
		memberships:   make(map[uuid.UUID]map[uuid.UUID]bool),
		entitlements:  make(map[uuid.UUID]*domain.CourseEntitlement),
	}
}

// WithTransaction runs fn in the same context (no-op transaction for tests).
func (m *mockCourseRepo) WithTransaction(ctx context.Context, fn func(ctx context.Context) error) error {
	return fn(ctx)
}

// GetDB returns nil (not used in tests).
func (m *mockCourseRepo) GetDB() *gorm.DB { return nil }

/* ---------- Course categories ---------- */

func (m *mockCourseRepo) CreateCategory(ctx context.Context, category *domain.CourseCategory) error { return nil }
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

func (m *mockCourseRepo) GetCourseBySlug(ctx context.Context, institutionID uuid.UUID, slug string) (*domain.Course, error) {
	return nil, service.ErrCourseNotFound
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
					if course.InstitutionID != val {
						match = false
					}
				case string:
					if parsed, err := uuid.Parse(val); err == nil && course.InstitutionID != parsed {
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

func (m *mockCourseRepo) SoftDeleteCourseMaterial(ctx context.Context, id uuid.UUID) error { return nil }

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

func (m *mockCourseRepo) SoftDeleteLessonMaterial(ctx context.Context, id uuid.UUID) error { return nil }

/* ---------- Soft-delete cascade ---------- */

func (m *mockCourseRepo) SoftDeleteCourseCascade(ctx context.Context, courseID uuid.UUID) error { return nil }
func (m *mockCourseRepo) SoftDeleteModuleCascade(ctx context.Context, moduleID uuid.UUID) error {
		delete(m.modules, moduleID)
		return nil
	}
func (m *mockCourseRepo) SoftDeleteEnrollmentCascade(ctx context.Context, enrollmentID uuid.UUID) error { return nil }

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
		if course.Status == domain.CourseStatusInstitutionPendingReview && course.InstitutionID == institutionID {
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
			return course, nil
		}
	}
	return nil, gorm.ErrRecordNotFound
}

/* ---------- Test helpers ---------- */

func newTestCourse(educatorID uuid.UUID) *domain.Course {
	return &domain.Course{
		ID:             uuid.New(),
		Title:          "Test Course",
		Slug:           "test-course",
		Description:    "A test course",
		ShortDescription: "Short desc",
		InstitutionID:  uuid.New(),
		EducatorID:     educatorID,
		Status:         domain.CourseStatusDraft,
		Level:          domain.CourseLevelBeginner,
		Currency:       "USD",
		AccessType:     domain.CourseAccessTypeFree,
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
		Title:          "Valid Course",
		Slug:           "valid-course",
		Description:    "A valid course",
		ShortDescription: "Short desc",
		InstitutionID:  institutionID,
		Level:          domain.CourseLevelBeginner,
		Currency:       "USD",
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
		Title:          "No Membership Course",
		Slug:           "no-membership-course",
		Description:    "A course without membership",
		ShortDescription: "Short desc",
		InstitutionID:  institutionID,
		Level:          domain.CourseLevelBeginner,
		Currency:       "USD",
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
		Title:          "Wrong Institution Course",
		Slug:           "wrong-institution-course",
		Description:    "A course for another institution",
		ShortDescription: "Short desc",
		InstitutionID:  otherInstitutionID,
		Level:          domain.CourseLevelBeginner,
		Currency:       "USD",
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
		Title:          "Cross Institution Course",
		Slug:           "cross-institution-course",
		Description:    "Educator not in this institution",
		ShortDescription: "Short desc",
		InstitutionID:  otherInstitutionID,
		Level:          domain.CourseLevelBeginner,
		Currency:       "USD",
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
		ID:             uuid.New(),
		Title:          "Published Course",
		Slug:           "published-course",
		Description:    "A published course",
		InstitutionID:  institutionID,
		EducatorID:     educatorID,
		Status:         domain.CourseStatusPublished,
		Level:          domain.CourseLevelBeginner,
		Currency:       "USD",
	}
	draftCourse := &domain.Course{
		ID:             uuid.New(),
		Title:          "Draft Course",
		Slug:           "draft-course",
		Description:    "A draft course",
		InstitutionID:  institutionID,
		EducatorID:     educatorID,
		Status:         domain.CourseStatusDraft,
		Level:          domain.CourseLevelBeginner,
		Currency:       "USD",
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
		ID:          courseID,
		Title:       "Test Course",
		Slug:        "test-course",
		Description: "A test course",
		InstitutionID: uuid.New(),
		EducatorID:  educatorID,
		Status:      domain.CourseStatusDraft,
		Level:       domain.CourseLevelBeginner,
		Currency:    "USD",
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
		ID:          courseID,
		Title:       "Test Course",
		Slug:        "test-course",
		Description: "A test course",
		InstitutionID: uuid.New(),
		EducatorID:  educatorID,
		Status:      domain.CourseStatusDraft,
		Level:       domain.CourseLevelBeginner,
		Currency:    "USD",
	})

	// --- Case 1: List modules for a course with no modules ---
	modules, err := svc.ListCourseModules(ctx, courseID)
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

	modules, err = svc.ListCourseModules(ctx, courseID)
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

	modules, err = svc.ListCourseModules(ctx, courseID)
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
		ID:          courseID,
		Title:       "Test Course",
		Slug:        "test-course",
		Description: "A test course",
		InstitutionID: uuid.New(),
		EducatorID:  educatorID,
		Status:      domain.CourseStatusDraft,
		Level:       domain.CourseLevelBeginner,
		Currency:    "USD",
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
		ID:          courseID,
		Title:       "Test Course",
		Slug:        "test-course",
		Description: "A test course",
		InstitutionID: uuid.New(),
		EducatorID:  educatorID,
		Status:      domain.CourseStatusDraft,
		Level:       domain.CourseLevelBeginner,
		Currency:    "USD",
	})
	module := newTestModule(courseID)
	repo.CreateModule(ctx, module)

	// --- Case 1: Successful module deletion ---
	err := svc.DeleteCourseModule(ctx, educatorID, module.ID)
	if err != nil {
		t.Fatalf("expected success deleting module, got %v", err)
	}

	// Verify module is gone
	modules, err := svc.ListCourseModules(ctx, courseID)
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
		ID:          courseID,
		Title:       "Test Course",
		Slug:        "test-course",
		Description: "A test course",
		InstitutionID: uuid.New(),
		EducatorID:  educatorID,
		Status:      domain.CourseStatusDraft,
		Level:       domain.CourseLevelBeginner,
		Currency:    "USD",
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
		course.InstitutionID = institutionID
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
	noCategoryCourse.InstitutionID = institutionID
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
	noModuleCourse.InstitutionID = institutionID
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
	noLessonCourse.InstitutionID = institutionID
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
	course.InstitutionID = institutionID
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
	course2.InstitutionID = institutionID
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
		enrollment, err := svc.EnrollInCourse(ctx, premiumLearnerNoEntitlement, premiumCourse.ID)
		if err != nil {
			t.Fatalf("failed to enroll in premium course: %v", err)
		}
		_, err = svc.GetLesson(ctx, premiumLesson.ID, premiumLearnerNoEntitlement, &enrollment.ID)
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

		enrollment, err := svc.EnrollInCourse(ctx, premiumLearnerWithEntitlement, premiumCourse.ID)
		if err != nil {
			t.Fatalf("failed to enroll in premium course: %v", err)
		}
		_, err = svc.GetLesson(ctx, premiumLesson.ID, premiumLearnerWithEntitlement, &enrollment.ID)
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
		enrollment, err := svc.EnrollInCourse(ctx, learnerWithOtherEntitlement, premiumCourse.ID)
		if err != nil {
			t.Fatalf("failed to enroll in first premium course: %v", err)
		}
		_, err = svc.GetLesson(ctx, premiumLesson.ID, learnerWithOtherEntitlement, &enrollment.ID)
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
		enrollment, err := svc.EnrollInCourse(ctx, previewLearnerID, premiumCourse.ID)
		if err != nil {
			t.Fatalf("failed to enroll preview learner: %v", err)
		}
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
		ID:        uuid.New(),
		LessonID:  premiumLesson.ID,
		Title:     "Private Material",
		FileURL:   "courses/" + premiumCourse.ID.String() + "/lessons/" + premiumLesson.ID.String() + "/materials/" + uuid.New().String(),
		FileType:  "application/pdf",
		FileSize:  1024,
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
	_, err = svc.EnrollInCourse(ctx, learnerID, premiumCourse.ID)
	if err != nil {
		t.Fatalf("failed to enroll: %v", err)
	}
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
		ID:        uuid.New(),
		LessonID:  previewLesson.ID,
		Title:     "Preview Material",
		FileURL:   "courses/" + premiumCourse.ID.String() + "/lessons/" + previewLesson.ID.String() + "/materials/" + uuid.New().String(),
		FileType:  "application/pdf",
		FileSize:  1024,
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
		ID:        uuid.New(),
		CourseID:  premiumCourse.ID,
		Title:     "Course Material",
		FileURL:   "courses/" + premiumCourse.ID.String() + "/materials/" + uuid.New().String(),
		FileType:  "application/pdf",
		FileSize:  1024,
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

