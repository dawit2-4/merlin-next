package domain

import (
	"context"
	"time"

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
	// GetCourseBySlug looks a slug up globally (000023): slugs are unique
	// across all Skills & Interests providers, not per institution.
	GetCourseBySlug(ctx context.Context, slug string) (*Course, error)
	// GetActiveEnrollmentForUpdate locks the learner's active enrollment
	// row for the course (FOR UPDATE) inside a transaction; used by the
	// transactional EnrollInCourse so the single-active rule cannot race.
	GetActiveEnrollmentForUpdate(ctx context.Context, courseID, learnerID uuid.UUID) (*Enrollment, error)
	// ListDuplicateActiveEnrollments returns (course, learner) pairs with
	// more than one active enrollment — the pre-000026 report, as data.
	ListDuplicateActiveEnrollments(ctx context.Context) ([]DuplicateActiveEnrollment, error)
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
	// ListCourseStudents returns a course's enrolled learners with display
	// names (single join, oldest enrollment first) for the course owner's
	// student list. No email/phone is selected.
	ListCourseStudents(ctx context.Context, courseID uuid.UUID) ([]CourseStudent, error)
	// GetCourseTitles returns course titles by ID in a single query
	// (missing IDs are simply absent from the map).
	GetCourseTitles(ctx context.Context, courseIDs []uuid.UUID) (map[uuid.UUID]string, error)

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
	// ListReviewsByUser returns the learner's own reviews with course
	// titles (single join, newest first) for the My Reviews page.
	ListReviewsByUser(ctx context.Context, userID uuid.UUID) ([]UserCourseReview, error)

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

	// Course versions (P3, version-scoped tables)
	CreateCourseVersion(ctx context.Context, version *CourseVersion) error
	GetCourseVersionByID(ctx context.Context, id uuid.UUID) (*CourseVersion, error)
	GetPublishedCourseVersion(ctx context.Context, courseID uuid.UUID) (*CourseVersion, error)
	GetCurrentCourseVersion(ctx context.Context, courseID uuid.UUID) (*CourseVersion, error)
	ListCourseVersions(ctx context.Context, courseID uuid.UUID) ([]CourseVersion, error)
	UpdateCourseVersion(ctx context.Context, version *CourseVersion) error
	// CloneCourseVersionContent copies a version's modules/lessons/materials
	// into a new draft version (and into the legacy working-copy tables,
	// so the draft is editable through the existing module/lesson APIs).
	// The source version is never modified.
	CloneCourseVersionContent(ctx context.Context, sourceVersionID, targetVersionID uuid.UUID) error
	CreateCourseVersionModule(ctx context.Context, module *CourseVersionModule) error
	CreateCourseVersionLesson(ctx context.Context, lesson *CourseVersionLesson) error
	CreateCourseVersionMaterial(ctx context.Context, material *CourseVersionMaterial) error
	CreateCourseVersionLessonMaterial(ctx context.Context, material *CourseVersionLessonMaterial) error
	ListCourseVersionModules(ctx context.Context, versionID uuid.UUID) ([]CourseVersionModule, error)
	ListCourseVersionLessons(ctx context.Context, versionModuleID uuid.UUID) ([]CourseVersionLesson, error)
	// SnapshotCourseContent copies the legacy working-copy content of a
	// course into a version (used when a version is first created / published).
	SnapshotCourseContent(ctx context.Context, courseID, versionID uuid.UUID) error
	// ReplaceCourseVersionContent deletes a version's existing content and
	// re-snapshots it from the legacy working copy (used at submit time,
	// so the version under review is exactly the content the educator
	// edited — the version row itself is never recreated).
	ReplaceCourseVersionContent(ctx context.Context, courseID, versionID uuid.UUID) error

	// Storage uploads (P2 orphan-cleanup ledger)
	CreateStorageUpload(ctx context.Context, upload *StorageUpload) error
	GetStorageUploadByKey(ctx context.Context, storageKey string) (*StorageUpload, error)
	UpdateStorageUpload(ctx context.Context, upload *StorageUpload) error
	ListPendingStorageUploadsOlderThan(ctx context.Context, olderThan time.Time) ([]StorageUpload, error)
	DeleteStorageUpload(ctx context.Context, id uuid.UUID) error
}

// DuplicateActiveEnrollment is one (course, learner) pair with more than
// one active enrollment — the rows migration 000026 cleans up.
type DuplicateActiveEnrollment struct {
	CourseID   uuid.UUID
	LearnerID  uuid.UUID
	ActiveCount int
	// EnrollmentIDs lists the active enrollment IDs, oldest first; the
	// first is retained by the migration, the rest are withdrawn.
	EnrollmentIDs []uuid.UUID
}
