package domain

import (
	"context"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// CourseRepository defines data access operations for course management entities.
type CourseRepository interface {
	// WithTransaction executes a function within a database transaction.
	WithTransaction(ctx context.Context, fn func(ctx context.Context) error) error

	// GetDB returns the underlying GORM DB for advanced operations.
	GetDB() *gorm.DB

	// Course categories
	CreateCategory(ctx context.Context, category *CourseCategory) error
	GetCategoryByID(ctx context.Context, id uuid.UUID) (*CourseCategory, error)
	GetCategoryBySlug(ctx context.Context, slug string) (*CourseCategory, error)
	ListCategories(ctx context.Context) ([]CourseCategory, error)
	SoftDeleteCategory(ctx context.Context, id uuid.UUID) error

	// Courses
	CreateCourse(ctx context.Context, course *Course) error
	GetCourseByID(ctx context.Context, id uuid.UUID) (*Course, error)
	GetCourseBySlug(ctx context.Context, institutionID uuid.UUID, slug string) (*Course, error)
	UpdateCourse(ctx context.Context, course *Course) error
	SoftDeleteCourse(ctx context.Context, id uuid.UUID) error
	ListCourses(ctx context.Context, offset, limit int, filters map[string]interface{}) ([]Course, int64, error)

	// Course modules
	CreateModule(ctx context.Context, module *CourseModule) error
	GetModuleByID(ctx context.Context, id uuid.UUID) (*CourseModule, error)
	UpdateModule(ctx context.Context, module *CourseModule) error
	SoftDeleteModule(ctx context.Context, id uuid.UUID) error
	ListModulesByCourse(ctx context.Context, courseID uuid.UUID) ([]CourseModule, error)

	// Lessons
	CreateLesson(ctx context.Context, lesson *Lesson) error
	GetLessonByID(ctx context.Context, id uuid.UUID) (*Lesson, error)
	GetLessonContent(ctx context.Context, id uuid.UUID) (*Lesson, error)
	UpdateLesson(ctx context.Context, lesson *Lesson) error
	SoftDeleteLesson(ctx context.Context, id uuid.UUID) error
	ListLessonsByModule(ctx context.Context, moduleID uuid.UUID) ([]Lesson, error)
	ListLessonsPublic(ctx context.Context, courseID uuid.UUID) ([]Lesson, error)

	// Enrollments
	CreateEnrollment(ctx context.Context, enrollment *Enrollment) error
	GetEnrollmentByID(ctx context.Context, id uuid.UUID) (*Enrollment, error)
	GetEnrollmentByCourseAndLearner(ctx context.Context, courseID, learnerID uuid.UUID) (*Enrollment, error)
	UpdateEnrollment(ctx context.Context, enrollment *Enrollment) error
	SoftDeleteEnrollment(ctx context.Context, id uuid.UUID) error
	ListEnrollmentsByLearner(ctx context.Context, learnerID uuid.UUID) ([]Enrollment, error)
	ListEnrollmentsByCourse(ctx context.Context, courseID uuid.UUID) ([]Enrollment, error)

	// Lesson progress
	CreateLessonProgress(ctx context.Context, progress *LessonProgress) error
	GetLessonProgress(ctx context.Context, enrollmentID, lessonID uuid.UUID) (*LessonProgress, error)
	UpsertLessonProgress(ctx context.Context, progress *LessonProgress) error
	ListLessonProgressByEnrollment(ctx context.Context, enrollmentID uuid.UUID) ([]LessonProgress, error)

	// Course certificates
	CreateCertificate(ctx context.Context, cert *CourseCertificate) error
	GetCertificateByEnrollment(ctx context.Context, enrollmentID uuid.UUID) (*CourseCertificate, error)
	GetCertificateByNumber(ctx context.Context, number string) (*CourseCertificate, error)

	// Course reviews
	CreateReview(ctx context.Context, review *CourseReview) error
	GetReviewByID(ctx context.Context, id uuid.UUID) (*CourseReview, error)
	GetReviewByCourseAndUser(ctx context.Context, courseID, userID uuid.UUID) (*CourseReview, error)
	UpdateReview(ctx context.Context, review *CourseReview) error
	ListReviewsByCourse(ctx context.Context, courseID uuid.UUID) ([]CourseReview, error)

	// Course materials
	CreateCourseMaterial(ctx context.Context, material *CourseMaterial) error
	GetCourseMaterialByID(ctx context.Context, id uuid.UUID) (*CourseMaterial, error)
	ListCourseMaterialsByCourse(ctx context.Context, courseID uuid.UUID) ([]CourseMaterial, error)
	SoftDeleteCourseMaterial(ctx context.Context, id uuid.UUID) error

	// Lesson materials
	CreateLessonMaterial(ctx context.Context, material *LessonMaterial) error
	GetLessonMaterialByID(ctx context.Context, id uuid.UUID) (*LessonMaterial, error)
	ListLessonMaterialsByLesson(ctx context.Context, lessonID uuid.UUID) ([]LessonMaterial, error)
	SoftDeleteLessonMaterial(ctx context.Context, id uuid.UUID) error

	// Soft-delete cascade
	SoftDeleteCourseCascade(ctx context.Context, courseID uuid.UUID) error
	SoftDeleteModuleCascade(ctx context.Context, moduleID uuid.UUID) error
	SoftDeleteEnrollmentCascade(ctx context.Context, enrollmentID uuid.UUID) error

	// Course review history (append-only; never updated or deleted)
	CreateReviewHistory(ctx context.Context, history *CourseReviewHistory) error
	ListReviewHistoryByCourse(ctx context.Context, courseID uuid.UUID) ([]CourseReviewHistory, error)

	// ListCompletedLessonIDs returns the IDs of completed lessons for an
	// enrollment in a single query (used for efficient progress calculation).
	ListCompletedLessonIDs(ctx context.Context, enrollmentID uuid.UUID) ([]uuid.UUID, error)

	// IsPlatformAdmin reports whether the user holds an active admin role,
	// mirroring middleware.RequireAdmin's user_roles/roles check (but without
	// its admin@adadiko.com email bypass, which needs the JWT email claim).
	IsPlatformAdmin(ctx context.Context, userID uuid.UUID) (bool, error)

	// ValidateEducatorInInstitution checks whether the educator (by user ID) has an active
	// membership in the given institution.
	ValidateEducatorInInstitution(ctx context.Context, educatorID, institutionID uuid.UUID) (bool, error)

	// HasCourseEntitlement checks if a user has a premium entitlement for a course.
	HasCourseEntitlement(ctx context.Context, courseID, userID uuid.UUID) (bool, error)

	// Course entitlements (admin)
	CreateCourseEntitlement(ctx context.Context, entitlement *CourseEntitlement) error
	GetCourseEntitlement(ctx context.Context, courseID, learnerID uuid.UUID) (*CourseEntitlement, error)
	ListCourseEntitlements(ctx context.Context, courseID uuid.UUID, offset, limit int) ([]CourseEntitlement, int64, error)
	UpdateCourseEntitlement(ctx context.Context, entitlement *CourseEntitlement) error

	// Course review workflow
	ListPendingReviewCourses(ctx context.Context, offset, limit int) ([]Course, int64, error)
	UpdateCourseStatusWithReview(ctx context.Context, courseID uuid.UUID, expectedStatus string, newStatus string, reviewedBy uuid.UUID, decision string, feedback string) (*Course, error)

	// Institution-level course review workflow
	HasInstitutionRole(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID, roleSlug string) (bool, error)
	ListInstitutionPendingReviewCourses(ctx context.Context, institutionID uuid.UUID, offset, limit int) ([]Course, int64, error)
}
