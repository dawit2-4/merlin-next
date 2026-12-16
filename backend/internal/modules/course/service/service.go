package service

import (
	"context"
	"errors"
	"fmt"
	"io"
	"math"
	"net/http"
	"sort"
	"strings"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/modules/course/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/course/storage"
	notifDomain "github.com/adadiko-org/NEXT/backend/internal/modules/notification/domain"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

// Allowed file types for course/lesson materials.
var AllowedMaterialFileTypes = map[string]bool{
	"application/pdf":    true,
	"image/jpeg":         true,
	"image/png":          true,
	"image/gif":          true,
	"video/mp4":          true,
	"video/quicktime":    true,
	"audio/mpeg":         true,
	"audio/wav":          true,
	"application/zip":    true,
	"application/msword": true,
	"application/vnd.openxmlformats-officedocument.wordprocessingml.document": true,
}

// MaxMaterialFileSize is the maximum allowed file size for uploaded materials (50 MB).
const MaxMaterialFileSize = 50 * 1024 * 1024

// Service defines business operations for course management.
type Service interface {
	// Course management
	CreateCourse(ctx context.Context, educatorID uuid.UUID, input CreateCourseInput) (*domain.Course, error)
	GetCourse(ctx context.Context, courseID uuid.UUID, requesterID uuid.UUID) (*domain.Course, error)
	UpdateCourse(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID, input UpdateCourseInput) (*domain.Course, error)
	PublishCourse(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID) (*domain.Course, error)
	ArchiveCourse(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID) error
	SoftDeleteCourse(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID) error
	ListCourses(ctx context.Context, requesterID uuid.UUID, isAuthenticated bool, offset, limit int, filters map[string]interface{}) ([]domain.Course, int64, error)

	// Course modules
	CreateCourseModule(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID, input CreateModuleInput) (*domain.CourseModule, error)
	UpdateCourseModule(ctx context.Context, educatorID uuid.UUID, moduleID uuid.UUID, input UpdateModuleInput) (*domain.CourseModule, error)
	DeleteCourseModule(ctx context.Context, educatorID uuid.UUID, moduleID uuid.UUID) error
	ListCourseModules(ctx context.Context, courseID uuid.UUID, userID uuid.UUID) ([]domain.CourseModule, error)

	// Lessons
	CreateLesson(ctx context.Context, educatorID uuid.UUID, moduleID uuid.UUID, input CreateLessonInput) (*domain.Lesson, error)
	UpdateLesson(ctx context.Context, educatorID uuid.UUID, lessonID uuid.UUID, input UpdateLessonInput) (*domain.Lesson, error)
	DeleteLesson(ctx context.Context, educatorID uuid.UUID, lessonID uuid.UUID) error
	GetLesson(ctx context.Context, lessonID uuid.UUID, userID uuid.UUID, enrollmentID *uuid.UUID) (*domain.Lesson, error)
	ListLessons(ctx context.Context, moduleID uuid.UUID, userID uuid.UUID, enrollmentID *uuid.UUID) ([]domain.Lesson, error)

	// Enrollments
	EnrollInCourse(ctx context.Context, learnerID uuid.UUID, courseID uuid.UUID) (*domain.Enrollment, error)
	// WithdrawEnrollment withdraws the learner's own ACTIVE enrollment,
	// freeing the single-active-enrollment slot (P4). Completed
	// enrollments cannot be withdrawn.
	WithdrawEnrollment(ctx context.Context, learnerID uuid.UUID, enrollmentID uuid.UUID) (*domain.Enrollment, error)
	// ListDuplicateActiveEnrollments returns (course, learner) pairs with
	// more than one active enrollment (pre-000026 report); admin only.
	ListDuplicateActiveEnrollments(ctx context.Context, adminID uuid.UUID) ([]domain.DuplicateActiveEnrollment, error)
	GetEnrollment(ctx context.Context, enrollmentID uuid.UUID, userID uuid.UUID) (*domain.Enrollment, error)
	ListEnrollments(ctx context.Context, learnerID uuid.UUID) ([]domain.Enrollment, error)
	// ListCourseStudents returns a course's enrolled learners for the
	// course owner only: the educator who owns the course, or an
	// institution representative of the course's own institution.
	// Anyone else gets ErrUnauthorized; a missing course gets
	// ErrCourseNotFound.
	ListCourseStudents(ctx context.Context, courseID uuid.UUID, requesterID uuid.UUID) ([]domain.CourseStudent, error)

	// Lesson progress
	UpdateLessonProgress(ctx context.Context, userID uuid.UUID, enrollmentID uuid.UUID, lessonID uuid.UUID, completed bool) (*domain.LessonProgress, error)
	GetLessonProgress(ctx context.Context, userID uuid.UUID, enrollmentID uuid.UUID, lessonID uuid.UUID) (*domain.LessonProgress, error)
	// GetEnrollmentProgress recalculates and returns the persisted progress
	// percentage for an enrollment (completed/total lessons * 100).
	GetEnrollmentProgress(ctx context.Context, userID uuid.UUID, enrollmentID uuid.UUID) (int, error)
	// ListEnrollmentProgress returns the learner's own enrollments with
	// course titles and version-pinned lesson counts for My Progress.
	ListEnrollmentProgress(ctx context.Context, learnerID uuid.UUID) ([]domain.EnrollmentProgressSummary, error)

	// Certificates
	IssueCertificate(ctx context.Context, userID uuid.UUID, enrollmentID uuid.UUID) (*domain.CourseCertificate, error)
	GetCertificate(ctx context.Context, userID uuid.UUID, enrollmentID uuid.UUID) (*domain.CourseCertificate, error)

	// Reviews
	CreateReview(ctx context.Context, userID uuid.UUID, courseID uuid.UUID, input CreateReviewInput) (*domain.CourseReview, error)
	UpdateReview(ctx context.Context, userID uuid.UUID, reviewID uuid.UUID, input UpdateReviewInput) (*domain.CourseReview, error)
	ListReviews(ctx context.Context, courseID uuid.UUID) ([]domain.CourseReview, error)
	// ListMyReviews returns the learner's own reviews with course titles,
	// newest first, for the My Reviews page.
	ListMyReviews(ctx context.Context, userID uuid.UUID) ([]domain.UserCourseReview, error)
	ListCategories(ctx context.Context) ([]domain.CourseCategory, error)

	// Materials
	CreateCourseMaterial(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID, input CreateMaterialInput) (*domain.CourseMaterial, error)
	DeleteCourseMaterial(ctx context.Context, educatorID uuid.UUID, materialID uuid.UUID) error
	ListCourseMaterials(ctx context.Context, courseID uuid.UUID, userID uuid.UUID) ([]domain.CourseMaterial, error)
	CreateLessonMaterial(ctx context.Context, educatorID uuid.UUID, lessonID uuid.UUID, input CreateMaterialInput) (*domain.LessonMaterial, error)
	DeleteLessonMaterial(ctx context.Context, educatorID uuid.UUID, materialID uuid.UUID) error
	ListLessonMaterials(ctx context.Context, lessonID uuid.UUID, userID uuid.UUID) ([]domain.LessonMaterial, error)

	// Private file access control
	CanViewCourseContent(ctx context.Context, userID uuid.UUID, courseID uuid.UUID) (bool, error)
	IsPreviewContent(ctx context.Context, filePath string) (bool, error)

	// Course review workflow
	SubmitCourseForReview(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID) (*domain.Course, error)
	ListPendingReviewCourses(ctx context.Context, adminID uuid.UUID, offset, limit int) ([]domain.Course, int64, error)
	ApproveCourse(ctx context.Context, adminID uuid.UUID, courseID uuid.UUID) (*domain.Course, error)
	RequestCourseRevisions(ctx context.Context, adminID uuid.UUID, courseID uuid.UUID, feedback string) (*domain.Course, error)
	RejectCourse(ctx context.Context, adminID uuid.UUID, courseID uuid.UUID, reason string) (*domain.Course, error)

	// Institution-level course review workflow
	ListInstitutionPendingReviewCourses(ctx context.Context, representativeID uuid.UUID, institutionID uuid.UUID, offset, limit int) ([]domain.Course, int64, error)
	ApproveCourseByInstitution(ctx context.Context, representativeID uuid.UUID, institutionID uuid.UUID, courseID uuid.UUID) (*domain.Course, error)
	RequestCourseRevisionsByInstitution(ctx context.Context, representativeID uuid.UUID, institutionID uuid.UUID, courseID uuid.UUID, feedback string) (*domain.Course, error)
	RejectCourseByInstitution(ctx context.Context, representativeID uuid.UUID, institutionID uuid.UUID, courseID uuid.UUID, reason string) (*domain.Course, error)
	// Educator submits course for institution review
	SubmitCourseForInstitutionReview(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID) (*domain.Course, error)
	// WithdrawCourse returns an awaiting-review course to draft (educator owner only).
	WithdrawCourse(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID) (*domain.Course, error)
	// GetCourseReviewHistory returns the append-only review history of a course
	// (educator owner, institution representative of that institution, or
	// platform admin only), oldest first.
	GetCourseReviewHistory(ctx context.Context, courseID uuid.UUID, requesterID uuid.UUID) ([]domain.CourseReviewHistory, error)

	// Course versions (P3)
	// CreateNewDraftVersion clones the course's published version — or its
	// rejected version — into a new draft version and returns the course
	// to draft, so the content can be edited and must be approved again.
	// The source version is never modified; rejected versions stay immutable.
	CreateNewDraftVersion(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID) (*domain.CourseVersion, error)
	ListCourseVersions(ctx context.Context, courseID uuid.UUID, requesterID uuid.UUID) ([]domain.CourseVersion, error)
	GetCourseVersion(ctx context.Context, courseID uuid.UUID, versionID uuid.UUID, requesterID uuid.UUID) (*domain.CourseVersion, error)

	// Object-storage uploads (P2). UploadFileInput.Data is the whole file
	// in memory (covers <= 5 MB, materials <= 50 MB); the service sniffs
	// the MIME type server-side and never trusts the client-supplied type.
	UploadCourseMaterialFile(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID, input UploadFileInput) (*domain.CourseMaterial, error)
	UploadLessonMaterialFile(ctx context.Context, educatorID uuid.UUID, lessonID uuid.UUID, input UploadFileInput) (*domain.LessonMaterial, error)
	// UploadCourseCover stores a cover image (JPEG/PNG/WebP, <= 5 MB),
	// replacing any previous cover object (safe replacement).
	UploadCourseCover(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID, input UploadFileInput) (*domain.Course, error)
	// GetCourseCover opens a course's uploaded cover image for the
	// GET /courses/:id/cover endpoint. A published course's cover is a
	// public marketing image (requesterID may be uuid.Nil); an
	// unpublished course's cover is served only to the canInspectCourse
	// audience (educator owner, platform admin, institution
	// representative of the course's institution) — everyone else gets
	// ErrCourseNotFound, exactly like GetCourse. A course with no
	// uploaded cover also gets ErrCourseNotFound. The caller must close
	// the returned reader.
	GetCourseCover(ctx context.Context, requesterID uuid.UUID, courseID uuid.UUID) (*CourseCover, error)
	// GetPrivateObject authorizes and opens a stored object for the
	// ServePrivateFile proxy (no presigned public URLs). Returns the
	// reader, its content type, and any error.
	GetPrivateObject(ctx context.Context, userID uuid.UUID, storageKey string) (io.ReadCloser, string, error)
	// CleanupOrphanUploads deletes pending uploads older than 24h (and
	// their objects) and returns how many were removed.
	CleanupOrphanUploads(ctx context.Context) (int, error)

	// Course entitlements (admin)
	GrantEntitlement(ctx context.Context, adminID uuid.UUID, courseID, learnerID uuid.UUID) (*domain.CourseEntitlement, error)
	RevokeEntitlement(ctx context.Context, adminID uuid.UUID, courseID, learnerID uuid.UUID) error
	ListEntitlements(ctx context.Context, adminID uuid.UUID, courseID uuid.UUID, offset, limit int) ([]domain.CourseEntitlement, int64, error)
	GetEntitlement(ctx context.Context, adminID uuid.UUID, courseID, learnerID uuid.UUID) (*domain.CourseEntitlement, error)
}

// Input types

type CreateCourseInput struct {
	Title            string     `json:"title"`
	Slug             string     `json:"slug"`
	Description      string     `json:"description"`
	ShortDescription string     `json:"short_description"`
	CategoryID       *uuid.UUID `json:"category_id"`
	// InstitutionID is required for institution courses and must be empty
	// (uuid.Nil) for independent courses (P1).
	InstitutionID    *uuid.UUID `json:"institution_id,omitempty"`
	ProviderType     string     `json:"provider_type"`
	SkillsStage      string     `json:"skills_stage"`
	LearningObjectives []string `json:"learning_objectives"`
	Price            *float64   `json:"price"`
	Currency         string     `json:"currency"`
	Level            string     `json:"level"`
}

type UpdateCourseInput struct {
	Title            string     `json:"title"`
	Slug             string     `json:"slug"`
	Description      string     `json:"description"`
	ShortDescription string     `json:"short_description"`
	CategoryID       *uuid.UUID `json:"category_id"`
	SkillsStage      string     `json:"skills_stage"`
	// LearningObjectives, when non-nil, replaces the objectives list.
	LearningObjectives []string `json:"learning_objectives"`
	Price            *float64   `json:"price"`
	Currency         string     `json:"currency"`
	Level            string     `json:"level"`
}

// UploadFileInput is one file upload. ContentType is advisory only — the
// service sniffs the real MIME type from the bytes.
type UploadFileInput struct {
	FileName    string `json:"file_name"`
	Data        []byte `json:"-"`
	ContentType string `json:"content_type"`
}

type CreateModuleInput struct {
	Title       string `json:"title"`
	Description string `json:"description"`
	OrderIndex  int    `json:"order_index"`
}

type UpdateModuleInput struct {
	Title       string `json:"title"`
	Description string `json:"description"`
	OrderIndex  int    `json:"order_index"`
}

type CreateLessonInput struct {
	Title       string `json:"title"`
	Content     string `json:"content"`
	VideoURL    string `json:"video_url"`
	DurationMin int    `json:"duration_min"`
	OrderIndex  int    `json:"order_index"`
	IsPreview   bool   `json:"is_preview"`
}

type UpdateLessonInput struct {
	Title       string `json:"title"`
	Content     string `json:"content"`
	VideoURL    string `json:"video_url"`
	DurationMin int    `json:"duration_min"`
	OrderIndex  int    `json:"order_index"`
	IsPreview   *bool  `json:"is_preview"`
}

type CreateReviewInput struct {
	Rating  int    `json:"rating"`
	Title   string `json:"title"`
	Comment string `json:"comment"`
}

type UpdateReviewInput struct {
	Rating  int    `json:"rating"`
	Title   string `json:"title"`
	Comment string `json:"comment"`
}

type CreateMaterialInput struct {
	Title    string `json:"title"`
	FileURL  string `json:"file_url"`
	FileType string `json:"file_type"`
	FileSize int64  `json:"file_size"`
}

type ApproveCourseInput struct{}

type RequestRevisionsInput struct {
	Feedback string `json:"feedback" binding:"required"`
}

type RejectCourseInput struct {
	Reason string `json:"reason" binding:"required"`
}

// Error sentinels.
var (
	ErrCourseNotFound                    = errors.New("course not found")
	ErrCourseNotPublished                = errors.New("course is not published")
	ErrDuplicateEnrollment               = errors.New("duplicate enrollment")
	// ErrAlreadyActivelyEnrolled is the P4 single-active-enrollment
	// conflict (409). It wraps ErrDuplicateEnrollment so existing callers
	// checking for the older sentinel keep working.
	ErrAlreadyActivelyEnrolled = errors.New("learner already has an active enrollment for this course")
	ErrDuplicateSlug           = errors.New("course slug is already in use")
	ErrInvalidProviderType     = errors.New("provider_type must be 'institution' or 'independent'")
	ErrInvalidSkillsStage      = errors.New("skills_stage must be one of stage-1, stage-2, stage-3, stage-4")
	ErrInvalidLearningObjectives = errors.New("learning objectives must be 1-8 items of 3-200 characters each, without repeats")
	ErrStorageNotConfigured    = errors.New("object storage is not configured")
	ErrVersionNotFound         = errors.New("course version not found")
	ErrNoVersionToClone        = errors.New("no published or rejected version to create a new draft from")
	ErrEnrollmentNotActive     = errors.New("enrollment is not active")
	ErrInvalidUpload           = errors.New("invalid upload")
	ErrNotEnrolled                       = errors.New("not enrolled in this course")
	ErrDuplicateReview                   = errors.New("duplicate review")
	ErrEducatorNotInInstitution          = errors.New("educator is not associated with this institution")
	ErrCertificateAlreadyIssued          = errors.New("certificate already issued")
	ErrLessonNotFound                    = errors.New("lesson not found")
	ErrInvalidProgress                   = errors.New("invalid progress value")
	ErrUnauthorizedContentAccess         = errors.New("unauthorized content access")
	ErrEnrollmentMismatch                = errors.New("lesson does not belong to the enrollment's course")
	ErrInvalidFileType                   = errors.New("invalid file type")
	ErrInvalidFileSize                   = errors.New("invalid file size")
	ErrInvalidReviewRating               = errors.New("rating must be between 1 and 5")
	ErrPublishValidation                 = errors.New("publish validation failed")
	ErrUnauthenticated                   = errors.New("authentication required")
	ErrUnauthorized                      = errors.New("unauthorized access")
	ErrInvalidStatusTransition           = errors.New("invalid status transition")
	ErrReviewFeedbackRequired            = errors.New("review feedback is required")
	ErrCannotReviewOwnCourse             = errors.New("cannot review own course")
	ErrCourseNotPendingReview            = errors.New("course is not pending review")
	ErrReviewConflict                    = errors.New("concurrent review conflict")
	ErrEntitlementAlreadyExists          = errors.New("entitlement already exists")
	ErrCourseNotPremium                  = errors.New("course is not premium")
	ErrEntitlementNotFound               = errors.New("entitlement not found")
	ErrCannotRevokeNonPremium            = errors.New("cannot revoke entitlement for non-premium course")
	ErrInstitutionRepresentativeNotFound = errors.New("institution representative not found")
	ErrNotInstitutionRepresentative      = errors.New("user is not an institution representative")
	ErrCourseNotInstitutionPendingReview = errors.New("course is not pending institution review")
	// ErrPaymentNotAvailable: premium enrollment is blocked until a real
	// payment provider is integrated; never enroll or grant access before
	// verified payment.
	ErrPaymentNotAvailable = errors.New("payment is not available yet: premium enrollment is blocked until a payment provider is integrated")
	// ErrCourseMustBeWithdrawn: an awaiting-review course must be withdrawn
	// before it can be deleted.
	ErrCourseMustBeWithdrawn = errors.New("course must be withdrawn from review before it can be deleted")
	// ErrCourseMustBeArchived: published or enrolled courses must be archived,
	// not deleted.
	ErrCourseMustBeArchived = errors.New("published or enrolled courses must be archived, not deleted")
)

// PublishValidationError represents detailed validation failures for course publishing.
type PublishValidationError struct {
	MissingTitle       bool `json:"missing_title"`
	MissingDescription bool `json:"missing_description"`
	MissingCategory    bool `json:"missing_category"`
	MissingModules     bool `json:"missing_modules"`
	MissingLessons     bool `json:"missing_lessons"`
}

func (e *PublishValidationError) Error() string {
	var issues []string
	if e.MissingTitle {
		issues = append(issues, "Course title is required")
	}
	if e.MissingDescription {
		issues = append(issues, "Course description is required")
	}
	if e.MissingCategory {
		issues = append(issues, "Course category is required")
	}
	if e.MissingModules {
		issues = append(issues, "At least one module is required")
	}
	if e.MissingLessons {
		issues = append(issues, "At least one module must have at least one lesson")
	}
	if len(issues) == 0 {
		return "publish validation failed"
	}
	return strings.Join(issues, "; ")
}

// HasErrors returns true if any validation errors exist.
func (e *PublishValidationError) HasErrors() bool {
	return e.MissingTitle || e.MissingDescription || e.MissingCategory || e.MissingModules || e.MissingLessons
}

// courseService implements Service.
type courseService struct {
	repo      domain.CourseRepository
	notifRepo notifDomain.NotificationRepository
	// store is the object store (P2). Nil when the router did not wire one
	// (e.g. unit tests): upload methods then fail with
	// ErrStorageNotConfigured instead of silently storing nothing.
	store storage.Store
}

// NewService creates a new course Service with optional notification repository.
func NewService(repo domain.CourseRepository, notifRepo ...notifDomain.NotificationRepository) Service {
	s := &courseService{repo: repo}
	if len(notifRepo) > 0 {
		s.notifRepo = notifRepo[0]
	}
	return s
}

// NewServiceWithStorage is NewService with the object store wired in.
// The router builds the store from config.Storage (fail fast on bad S3 config).
func NewServiceWithStorage(repo domain.CourseRepository, store storage.Store, notifRepo ...notifDomain.NotificationRepository) Service {
	s := NewService(repo, notifRepo...).(*courseService)
	s.store = store
	return s
}

// SetStorage wires (or replaces) the object store after construction.
func (s *courseService) SetStorage(store storage.Store) { s.store = store }

// MaxCoverFileSize is the cover-image limit (5 MB, decision 6).
const MaxCoverFileSize = 5 * 1024 * 1024

// AllowedCoverFileTypes: JPEG/PNG/WebP only (decision 6).
var AllowedCoverFileTypes = map[string]bool{
	"image/jpeg": true,
	"image/png":  true,
	"image/webp": true,
}

// sniffedMIME returns the server-side MIME type of data (first 512 bytes),
// ignoring any client-supplied Content-Type.
func sniffedMIME(data []byte) string {
	if len(data) > 512 {
		data = data[:512]
	}
	return http.DetectContentType(data)
}

// isUniqueViolation reports whether err is a Postgres unique-violation
// (23505), surfaced by GORM/pgx as a "duplicate key" message.
func isUniqueViolation(err error) bool {
	if err == nil {
		return false
	}
	return strings.Contains(err.Error(), "duplicate key") || strings.Contains(err.Error(), "23505")
}

// isSkillsStageCheckViolation reports whether err is a PostgreSQL
// check-constraint failure on courses.skills_stage (e.g. an empty string
// reaching the DB, which requires NULL or stage-1..stage-4). Matched on
// the constraint name so other check violations are not misclassified.
func isSkillsStageCheckViolation(err error) bool {
	if err == nil {
		return false
	}
	return strings.Contains(err.Error(), "courses_skills_stage_check")
}

// validateLearningObjectives enforces 1–8 items, 3–200 chars each, no repeats.
func validateLearningObjectives(objectives []string) error {
	if len(objectives) == 0 {
		return nil
	}
	if len(objectives) > 8 {
		return ErrInvalidLearningObjectives
	}
	seen := map[string]bool{}
	for _, o := range objectives {
		trimmed := strings.TrimSpace(o)
		if len(trimmed) < 3 || len(trimmed) > 200 {
			return ErrInvalidLearningObjectives
		}
		key := strings.ToLower(trimmed)
		if seen[key] {
			return ErrInvalidLearningObjectives
		}
		seen[key] = true
	}
	return nil
}

func isValidSkillsStage(stage string) bool {
	switch stage {
	case "", domain.SkillsStage1, domain.SkillsStage2, domain.SkillsStage3, domain.SkillsStage4:
		return true
	default:
		return false
	}
}

func cleanLearningObjectives(objectives []string) []string {
	out := make([]string, 0, len(objectives))
	for _, o := range objectives {
		if trimmed := strings.TrimSpace(o); trimmed != "" {
			out = append(out, trimmed)
		}
	}
	return out
}

var _ Service = (*courseService)(nil)

// ---------- Shared authorization / lifecycle helpers ----------

// isCourseEditable reports whether course content may be edited in the given
// status. Only draft and revision_required allow edits. There is no
// transition out of rejected anywhere in the codebase (submit only accepts
// draft/revision_required), so rejected courses have no edit path either:
// edits there could never be resubmitted. That terminal-rejected state is a
// pre-existing product gap, not something this phase invents a transition for.
func isCourseEditable(status string) bool {
	return status == domain.CourseStatusDraft || status == domain.CourseStatusRevisionRequired
}

func requireEditableCourse(course *domain.Course) error {
	if !isCourseEditable(course.Status) {
		return fmt.Errorf("%w: course cannot be edited while its status is %q; only draft or revision_required courses can be edited", ErrInvalidStatusTransition, course.Status)
	}
	return nil
}

func (s *courseService) isInstitutionRepresentative(ctx context.Context, institutionID, userID uuid.UUID) (bool, error) {
	if userID == uuid.Nil {
		return false, nil
	}
	return s.repo.HasInstitutionRole(ctx, institutionID, userID, "institution_representative")
}

func (s *courseService) isPlatformAdmin(ctx context.Context, userID uuid.UUID) (bool, error) {
	if userID == uuid.Nil {
		return false, nil
	}
	return s.repo.IsPlatformAdmin(ctx, userID)
}

// canInspectCourse reports whether the requester may inspect a non-published
// course: the educator owner, a platform admin, or an institution
// representative of the course's own institution. The institution is always
// taken from the course row, never from a client-supplied ID.
func (s *courseService) canInspectCourse(ctx context.Context, course *domain.Course, requesterID uuid.UUID) (bool, error) {
	// Nil-guard (P1): a nil course (or a nil institution on an independent
	// course) must never panic and never grant access.
	if course == nil || requesterID == uuid.Nil {
		return false, nil
	}
	if course.EducatorID == requesterID {
		return true, nil
	}
	isAdmin, err := s.isPlatformAdmin(ctx, requesterID)
	if err != nil {
		return false, err
	}
	if isAdmin {
		return true, nil
	}
	// Independent courses have no institution, so there is no institution
	// representative audience for them.
	if course.InstitutionID == nil {
		return false, nil
	}
	return s.isInstitutionRepresentative(ctx, *course.InstitutionID, requesterID)
}

// recordVersionedReviewHistory appends a review-history row tagged with
// the course's current version (P3), so decisions are version-specific.
func (s *courseService) recordVersionedReviewHistory(ctx context.Context, course *domain.Course, previousStatus, newStatus string, actorID uuid.UUID, actorRole, decision, feedback string) error {
	history := &domain.CourseReviewHistory{
		CourseID:       course.ID,
		PreviousStatus: previousStatus,
		NewStatus:      newStatus,
		ActorID:        &actorID,
		ActorRole:      actorRole,
		Decision:       decision,
		Feedback:       feedback,
	}
	if course.CurrentVersionID != nil {
		history.CourseVersionID = course.CurrentVersionID
	}
	return s.repo.CreateReviewHistory(ctx, history)
}

// setCurrentVersionStatus moves the course's current version to status,
// best effort: a course created before versioning (no current version)
// simply has nothing to move. Published versions are never moved out of
// 'published' by this helper — publishing goes through ApproveCourse.
func (s *courseService) setCurrentVersionStatus(ctx context.Context, course *domain.Course, status string, reviewedBy *uuid.UUID, feedback string) {
	if course.CurrentVersionID == nil {
		return
	}
	version, err := s.repo.GetCourseVersionByID(ctx, *course.CurrentVersionID)
	if err != nil || version == nil {
		return
	}
	if version.Status == domain.VersionStatusPublished {
		return
	}
	version.Status = status
	if reviewedBy != nil {
		version.ReviewedBy = reviewedBy
	}
	version.ReviewFeedback = feedback
	_ = s.repo.UpdateCourseVersion(ctx, version)
}

// recordReviewHistory appends one immutable row to course_review_history.
// Callers pass the actor role explicitly ("educator", "platform_admin",
// "institution_representative"); transitions made through
// UpdateCourseStatusWithReview are recorded inside the repository instead.
func (s *courseService) recordReviewHistory(ctx context.Context, courseID uuid.UUID, previousStatus, newStatus string, actorID uuid.UUID, actorRole, decision, feedback string) error {
	return s.repo.CreateReviewHistory(ctx, &domain.CourseReviewHistory{
		CourseID:       courseID,
		PreviousStatus: previousStatus,
		NewStatus:      newStatus,
		ActorID:        &actorID,
		ActorRole:      actorRole,
		Decision:       decision,
		Feedback:       feedback,
	})
}

// ---------- Course management ----------

func (s *courseService) CreateCourse(ctx context.Context, educatorID uuid.UUID, input CreateCourseInput) (*domain.Course, error) {
	// P1: provider type decides the ownership path. Independent educators
	// skip institution review entirely (draft -> pending_review ->
	// published, platform review only); institution courses keep the
	// membership check and the institution-review step.
	providerType := strings.TrimSpace(input.ProviderType)
	if providerType == "" {
		providerType = domain.ProviderTypeInstitution
	}
	if providerType != domain.ProviderTypeInstitution && providerType != domain.ProviderTypeIndependent {
		return nil, ErrInvalidProviderType
	}
	if !isValidSkillsStage(input.SkillsStage) {
		return nil, ErrInvalidSkillsStage
	}
	objectives := cleanLearningObjectives(input.LearningObjectives)
	if err := validateLearningObjectives(objectives); err != nil {
		return nil, err
	}
	slug := strings.TrimSpace(input.Slug)
	if slug == "" {
		return nil, ErrPublishValidation
	}
	if strings.TrimSpace(input.Title) == "" || strings.TrimSpace(input.Description) == "" {
		return nil, ErrPublishValidation
	}

	var institutionID *uuid.UUID
	if providerType == domain.ProviderTypeIndependent {
		// An independent course must not carry an institution.
		institutionID = nil
	} else {
		if input.InstitutionID == nil || *input.InstitutionID == uuid.Nil {
			return nil, ErrEducatorNotInInstitution
		}
		ok, err := s.validateEducatorInInstitution(ctx, educatorID, *input.InstitutionID)
		if err != nil {
			return nil, err
		}
		if !ok {
			return nil, ErrEducatorNotInInstitution
		}
		institutionID = input.InstitutionID
	}

	// Slugs are globally unique across providers (000023).
	if existing, err := s.repo.GetCourseBySlug(ctx, slug); err == nil && existing != nil {
		return nil, ErrDuplicateSlug
	}

	// Validate level
	if input.Level == "" {
		input.Level = domain.CourseLevelBeginner
	}
	if !isValidLevel(input.Level) {
		return nil, ErrPublishValidation
	}
	currency := input.Currency
	if currency == "" {
		currency = "USD"
	}

	// Access type is derived from the price (Issue 1): a priced course is
	// premium. CreateCourse never set it before, so priced courses were
	// stored as 'free' (the DB default) and the preview/detail page showed
	// "Free" instead of the price and currency.
	accessType := domain.CourseAccessTypeFree
	if input.Price != nil && *input.Price > 0 {
		accessType = domain.CourseAccessTypePremium
	}

	course := &domain.Course{
		ID:                 uuid.New(),
		Title:              strings.TrimSpace(input.Title),
		Slug:               slug,
		Description:        strings.TrimSpace(input.Description),
		ShortDescription:   strings.TrimSpace(input.ShortDescription),
		CategoryID:         input.CategoryID,
		InstitutionID:      institutionID,
		EducatorID:         educatorID,
		ProviderType:       providerType,
		SkillsStage:        input.SkillsStage,
		LearningObjectives: objectives,
		Price:              input.Price,
		Currency:           currency,
		AccessType:         accessType,
		Status:             domain.CourseStatusDraft,
		Level:              input.Level,
	}

	// Create the course and its v1 draft version atomically (P3).
	if err := s.repo.WithTransaction(ctx, func(txCtx context.Context) error {
		if err := s.repo.CreateCourse(txCtx, course); err != nil {
			if isUniqueViolation(err) {
				return ErrDuplicateSlug
			}
			// An empty skills_stage reaches the DB check constraint as
			// '' (the model field is a plain string, so GORM inserts
			// the empty string rather than NULL). Map it to a clean
			// 400 instead of leaking a raw SQL error as a 500.
			if isSkillsStageCheckViolation(err) {
				return ErrInvalidSkillsStage
			}
			return fmt.Errorf("failed to create course: %w", err)
		}
		version := &domain.CourseVersion{
			CourseID:      course.ID,
			VersionNumber: 1,
			Status:        domain.VersionStatusDraft,
			CreatedBy:     &educatorID,
		}
		if err := s.repo.CreateCourseVersion(txCtx, version); err != nil {
			return fmt.Errorf("failed to create course version: %w", err)
		}
		course.CurrentVersionID = &version.ID
		return s.repo.UpdateCourse(txCtx, course)
	}); err != nil {
		return nil, err
	}
	return course, nil
}

func (s *courseService) GetCourse(ctx context.Context, courseID uuid.UUID, requesterID uuid.UUID) (*domain.Course, error) {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	// Published courses are public.
	if course.Status == domain.CourseStatusPublished {
		populateThumbnailURL(course)
		return course, nil
	}
	// Non-published courses are visible to the educator owner, platform
	// admins, and institution representatives of the course's institution.
	// Anyone else (including representatives of other institutions) gets the
	// same not-found response as for a missing course.
	canInspect, err := s.canInspectCourse(ctx, course, requesterID)
	if err != nil {
		return nil, err
	}
	if !canInspect {
		return nil, ErrCourseNotFound
	}
	populateThumbnailURL(course)
	return course, nil
}

func (s *courseService) UpdateCourse(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID, input UpdateCourseInput) (*domain.Course, error) {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.EducatorID != educatorID {
		return nil, ErrCourseNotFound
	}
	// Edit lock: only draft or revision_required courses can be edited.
	if err := requireEditableCourse(course); err != nil {
		return nil, err
	}

	// Slug is globally unique (000023): a changed slug must not collide.
	newSlug := strings.TrimSpace(input.Slug)
	if newSlug != "" && !strings.EqualFold(newSlug, course.Slug) {
		if existing, err := s.repo.GetCourseBySlug(ctx, newSlug); err == nil && existing != nil && existing.ID != course.ID {
			return nil, ErrDuplicateSlug
		}
	}
	if !isValidSkillsStage(input.SkillsStage) {
		return nil, ErrInvalidSkillsStage
	}
	if input.LearningObjectives != nil {
		objectives := cleanLearningObjectives(input.LearningObjectives)
		if err := validateLearningObjectives(objectives); err != nil {
			return nil, err
		}
		course.LearningObjectives = objectives
	}
	if input.SkillsStage != "" {
		course.SkillsStage = input.SkillsStage
	}

	course.Title = strings.TrimSpace(input.Title)
	course.Slug = strings.TrimSpace(input.Slug)
	course.Description = strings.TrimSpace(input.Description)
	course.ShortDescription = strings.TrimSpace(input.ShortDescription)
	if input.CategoryID != nil {
		course.CategoryID = input.CategoryID
	}
	if input.Price != nil {
		course.Price = input.Price
		// Keep access_type in step with the price (Issue 1): a priced
		// course is premium, a free course is free. Without this,
		// editing the price left access_type at the 'free' default and
		// the preview hid the price and currency.
		if *input.Price > 0 {
			course.AccessType = domain.CourseAccessTypePremium
		} else {
			course.AccessType = domain.CourseAccessTypeFree
		}
	}
	if input.Currency != "" {
		course.Currency = input.Currency
	}
	if input.Level != "" {
		if !isValidLevel(input.Level) {
			return nil, ErrPublishValidation
		}
		course.Level = input.Level
	}

	if err := s.repo.UpdateCourse(ctx, course); err != nil {
		return nil, fmt.Errorf("failed to update course: %w", err)
	}
	return course, nil
}

func (s *courseService) PublishCourse(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID) (*domain.Course, error) {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.EducatorID != educatorID {
		return nil, ErrCourseNotFound
	}

	// Validate course information - collect all validation errors
	validationErr := &PublishValidationError{}
	if strings.TrimSpace(course.Title) == "" {
		validationErr.MissingTitle = true
	}
	if strings.TrimSpace(course.Description) == "" {
		validationErr.MissingDescription = true
	}

	// Category is mandatory at publishing
	if course.CategoryID == nil {
		validationErr.MissingCategory = true
	}

	// Require at least one module with at least one lesson
	modules, err := s.repo.ListModulesByCourse(ctx, courseID)
	if err != nil {
		return nil, fmt.Errorf("failed to list modules: %w", err)
	}
	if len(modules) == 0 {
		validationErr.MissingModules = true
	} else {
		hasLesson := false
		for _, m := range modules {
			lessons, err := s.repo.ListLessonsByModule(ctx, m.ID)
			if err != nil {
				return nil, fmt.Errorf("failed to list lessons: %w", err)
			}
			if len(lessons) > 0 {
				hasLesson = true
				break
			}
		}
		if !hasLesson {
			validationErr.MissingLessons = true
		}
	}

	if validationErr.HasErrors() {
		return nil, validationErr
	}

	// NOTE: this educator publish path is intentionally NOT routed (see
	// handler RegisterAuthenticatedRoutes / router.go): an educator publishing
	// directly would bypass institution and platform review. The only routed
	// publish path is the platform-admin ApproveCourse (pending_review ->
	// published). This method is kept for the service-level validation
	// behaviour and is unreachable over HTTP.
	prevStatus := course.Status
	course.Status = domain.CourseStatusPublished
	if err := s.repo.WithTransaction(ctx, func(txCtx context.Context) error {
		if err := s.repo.UpdateCourse(txCtx, course); err != nil {
			return fmt.Errorf("failed to publish course: %w", err)
		}
		if prevStatus != domain.CourseStatusPublished {
			return s.recordReviewHistory(txCtx, courseID, prevStatus, domain.CourseStatusPublished, educatorID, "educator", "published", "")
		}
		return nil
	}); err != nil {
		return nil, err
	}

	go s.notifyEducator(ctx, course.EducatorID, "course_published", fmt.Sprintf("Your course '%s' has been published.", course.Title))
	return course, nil
}

func (s *courseService) ArchiveCourse(ctx context.Context, requesterID uuid.UUID, courseID uuid.UUID) error {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return ErrCourseNotFound
	}
	// Owner, or an institution representative of the course's institution.
	if course.EducatorID != requesterID {
		isRep, err := s.isInstitutionRepresentative(ctx, course.InstitutionIDValue(), requesterID)
		if err != nil {
			return err
		}
		if !isRep {
			return ErrCourseNotFound
		}
	}

	prevStatus := course.Status
	course.Status = domain.CourseStatusArchived
	if err := s.repo.WithTransaction(ctx, func(txCtx context.Context) error {
		if err := s.repo.UpdateCourse(txCtx, course); err != nil {
			return err
		}
		if prevStatus != domain.CourseStatusArchived {
			actorRole := "educator"
			if course.EducatorID != requesterID {
				actorRole = "institution_representative"
			}
			return s.recordReviewHistory(txCtx, courseID, prevStatus, domain.CourseStatusArchived, requesterID, actorRole, "archived", "")
		}
		return nil
	}); err != nil {
		return err
	}

	go s.notifyEducator(ctx, course.EducatorID, "course_archived", fmt.Sprintf("Your course '%s' has been archived.", course.Title))
	return nil
}

func (s *courseService) SoftDeleteCourse(ctx context.Context, requesterID uuid.UUID, courseID uuid.UUID) error {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return ErrCourseNotFound
	}
	// Owner, or an institution representative of the course's institution.
	if course.EducatorID != requesterID {
		isRep, err := s.isInstitutionRepresentative(ctx, course.InstitutionIDValue(), requesterID)
		if err != nil {
			return err
		}
		if !isRep {
			return ErrCourseNotFound
		}
	}

	// Awaiting-review courses must be withdrawn first.
	if course.Status == domain.CourseStatusInstitutionPendingReview || course.Status == domain.CourseStatusPendingReview {
		return fmt.Errorf("%w: course is awaiting review; withdraw it first", ErrCourseMustBeWithdrawn)
	}

	// Published courses, and any course with enrollments, must be archived,
	// not deleted. Enrollments are counted regardless of status (even a
	// cancelled/refunded enrollment is a record that must survive).
	enrollments, err := s.repo.ListEnrollmentsByCourse(ctx, courseID)
	if err != nil {
		return err
	}
	if course.Status == domain.CourseStatusPublished || len(enrollments) > 0 {
		return fmt.Errorf("%w: archive the course instead; deletion would discard its history", ErrCourseMustBeArchived)
	}

	// Only draft, revision_required or rejected courses with zero enrollments
	// may be soft-deleted (e.g. an already-archived course cannot be deleted).
	switch course.Status {
	case domain.CourseStatusDraft, domain.CourseStatusRevisionRequired, domain.CourseStatusRejected:
	default:
		return fmt.Errorf("%w: course in status %q cannot be deleted", ErrInvalidStatusTransition, course.Status)
	}

	// The cascade soft-deletes only the course, its modules, lessons and
	// materials — never enrollments, lesson progress, certificates, learner
	// reviews or review history.
	return s.repo.SoftDeleteCourseCascade(ctx, courseID)
}

// WithdrawCourse returns an awaiting-review course to draft. Educator owner
// only; allowed only from inst_pending_review or pending_review.
func (s *courseService) WithdrawCourse(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID) (*domain.Course, error) {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.EducatorID != educatorID {
		return nil, ErrCourseNotFound
	}
	if course.Status != domain.CourseStatusInstitutionPendingReview && course.Status != domain.CourseStatusPendingReview {
		return nil, fmt.Errorf("%w: only a course awaiting review (inst_pending_review or pending_review) can be withdrawn", ErrInvalidStatusTransition)
	}

	prevStatus := course.Status
	course.Status = domain.CourseStatusDraft
	if err := s.repo.WithTransaction(ctx, func(txCtx context.Context) error {
		if err := s.repo.UpdateCourse(txCtx, course); err != nil {
			return fmt.Errorf("failed to withdraw course: %w", err)
		}
		return s.recordReviewHistory(txCtx, courseID, prevStatus, domain.CourseStatusDraft, educatorID, "educator", "withdrawn", "")
	}); err != nil {
		return nil, err
	}

	// Notify the educator (confirmation of their own action). Institution
	// representatives cannot be notified from here: the course module has no
	// repository method to enumerate the representative user IDs of an
	// institution, and the notification repository can only address a known
	// user ID — that lookup would need the institution module.
	go s.notifyEducator(ctx, course.EducatorID, "course_withdrawn", fmt.Sprintf("Your course '%s' has been withdrawn from review and returned to draft.", course.Title))
	return course, nil
}

// GetCourseReviewHistory returns the append-only review history of a course,
// oldest first. Only the educator owner, a representative of the course's
// institution, or a platform admin may read it.
func (s *courseService) GetCourseReviewHistory(ctx context.Context, courseID uuid.UUID, requesterID uuid.UUID) ([]domain.CourseReviewHistory, error) {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	canInspect, err := s.canInspectCourse(ctx, course, requesterID)
	if err != nil {
		return nil, err
	}
	if !canInspect {
		return nil, ErrUnauthorized
	}
	return s.repo.ListReviewHistoryByCourse(ctx, courseID)
}

func (s *courseService) ListCourses(ctx context.Context, requesterID uuid.UUID, isAuthenticated bool, offset, limit int, filters map[string]interface{}) ([]domain.Course, int64, error) {
	if filters == nil {
		filters = make(map[string]interface{})
	}

	// educator_id filter requires authentication and ownership verification
	if educatorIDStr, ok := filters["educator_id"].(string); ok {
		educatorID, err := uuid.Parse(educatorIDStr)
		if err != nil {
			return nil, 0, ErrUnauthorized
		}
		if !isAuthenticated {
			return nil, 0, ErrUnauthenticated
		}
		if educatorID != requesterID {
			return nil, 0, ErrUnauthorized
		}
	}

	// institution_id filter requires authentication and institution access verification
	if institutionIDStr, ok := filters["institution_id"].(string); ok {
		institutionID, err := uuid.Parse(institutionIDStr)
		if err != nil {
			return nil, 0, ErrUnauthorized
		}
		if !isAuthenticated {
			return nil, 0, ErrUnauthenticated
		}
		ok, err := s.validateEducatorInInstitution(ctx, requesterID, institutionID)
		if err != nil {
			return nil, 0, err
		}
		if !ok {
			return nil, 0, ErrUnauthorized
		}
	}

	// Public browsing (no educator_id or institution_id filter): only published courses
	if _, hasEdu := filters["educator_id"]; !hasEdu {
		if _, hasInst := filters["institution_id"]; !hasInst {
			filters["status"] = domain.CourseStatusPublished
		}
	}

	courses, total, err := s.repo.ListCourses(ctx, offset, limit, filters)
	if err != nil {
		return nil, 0, err
	}
	// Catalogue cards and the educator's own list both render the cover
	// from thumbnail_url; the storage key is already on each row, so
	// this is a pure in-memory derivation (no extra queries).
	populateThumbnailURLs(courses)
	return courses, total, nil
}

// ---------- Course modules ----------

func (s *courseService) CreateCourseModule(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID, input CreateModuleInput) (*domain.CourseModule, error) {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.EducatorID != educatorID {
		return nil, ErrCourseNotFound
	}
	if err := requireEditableCourse(course); err != nil {
		return nil, err
	}

	trimmedTitle := strings.TrimSpace(input.Title)
	trimmedDescription := strings.TrimSpace(input.Description)
	if trimmedTitle == "" {
		return nil, errors.New("module title is required")
	}

	module := &domain.CourseModule{
		CourseID:    courseID,
		Title:       trimmedTitle,
		Description: trimmedDescription,
		OrderIndex:  input.OrderIndex,
	}
	if err := s.repo.CreateModule(ctx, module); err != nil {
		return nil, fmt.Errorf("failed to create module: %w", err)
	}
	return module, nil
}

func (s *courseService) UpdateCourseModule(ctx context.Context, educatorID uuid.UUID, moduleID uuid.UUID, input UpdateModuleInput) (*domain.CourseModule, error) {
	module, err := s.repo.GetModuleByID(ctx, moduleID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	// Verify educator owns the course
	course, err := s.repo.GetCourseByID(ctx, module.CourseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.EducatorID != educatorID {
		return nil, ErrCourseNotFound
	}
	if err := requireEditableCourse(course); err != nil {
		return nil, err
	}

	module.Title = strings.TrimSpace(input.Title)
	module.Description = strings.TrimSpace(input.Description)
	module.OrderIndex = input.OrderIndex
	if err := s.repo.UpdateModule(ctx, module); err != nil {
		return nil, fmt.Errorf("failed to update module: %w", err)
	}
	return module, nil
}

func (s *courseService) DeleteCourseModule(ctx context.Context, educatorID uuid.UUID, moduleID uuid.UUID) error {
	module, err := s.repo.GetModuleByID(ctx, moduleID)
	if err != nil {
		return ErrCourseNotFound
	}
	course, err := s.repo.GetCourseByID(ctx, module.CourseID)
	if err != nil {
		return ErrCourseNotFound
	}
	if course.EducatorID != educatorID {
		return ErrCourseNotFound
	}
	if err := requireEditableCourse(course); err != nil {
		return err
	}
	return s.repo.SoftDeleteModuleCascade(ctx, moduleID)
}

// ListCourseModules returns a course's modules. Published courses are
// public, so their module structure is visible to anyone. For an
// unpublished course only the preview audience may see them — the educator
// owner, a platform admin, or an institution representative of the course's
// own institution (the same canInspectCourse audience as GetCourse).
// Anyone else gets the same not-found response as for a missing course, so
// the module structure of a draft / in-review course is not leaked.
func (s *courseService) ListCourseModules(ctx context.Context, courseID uuid.UUID, userID uuid.UUID) ([]domain.CourseModule, error) {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.Status != domain.CourseStatusPublished {
		canInspect, err := s.canInspectCourse(ctx, course, userID)
		if err != nil {
			return nil, err
		}
		if !canInspect {
			return nil, ErrCourseNotFound
		}
	}
	modules, err := s.repo.ListModulesByCourse(ctx, courseID)
	if err != nil {
		return nil, err
	}
	// Sort by order_index ASC to ensure consistent ordering
	sort.Slice(modules, func(i, j int) bool {
		return modules[i].OrderIndex < modules[j].OrderIndex
	})
	return modules, nil
}

// ---------- Lessons ----------

func (s *courseService) CreateLesson(ctx context.Context, educatorID uuid.UUID, moduleID uuid.UUID, input CreateLessonInput) (*domain.Lesson, error) {
	module, err := s.repo.GetModuleByID(ctx, moduleID)
	if err != nil {
		return nil, ErrLessonNotFound
	}
	course, err := s.repo.GetCourseByID(ctx, module.CourseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.EducatorID != educatorID {
		return nil, ErrCourseNotFound
	}
	if err := requireEditableCourse(course); err != nil {
		return nil, err
	}

	trimmedTitle := strings.TrimSpace(input.Title)
	trimmedContent := strings.TrimSpace(input.Content)
	if trimmedTitle == "" {
		return nil, errors.New("lesson title is required")
	}

	lesson := &domain.Lesson{
		ModuleID:    moduleID,
		Title:       trimmedTitle,
		Content:     trimmedContent,
		VideoURL:    strings.TrimSpace(input.VideoURL),
		DurationMin: input.DurationMin,
		OrderIndex:  input.OrderIndex,
		IsPreview:   input.IsPreview,
	}
	if err := s.repo.CreateLesson(ctx, lesson); err != nil {
		return nil, fmt.Errorf("failed to create lesson: %w", err)
	}
	return lesson, nil
}

func (s *courseService) UpdateLesson(ctx context.Context, educatorID uuid.UUID, lessonID uuid.UUID, input UpdateLessonInput) (*domain.Lesson, error) {
	lesson, err := s.repo.GetLessonByID(ctx, lessonID)
	if err != nil {
		return nil, ErrLessonNotFound
	}
	module, err := s.repo.GetModuleByID(ctx, lesson.ModuleID)
	if err != nil {
		return nil, ErrLessonNotFound
	}
	course, err := s.repo.GetCourseByID(ctx, module.CourseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.EducatorID != educatorID {
		return nil, ErrCourseNotFound
	}
	if err := requireEditableCourse(course); err != nil {
		return nil, err
	}

	lesson.Title = strings.TrimSpace(input.Title)
	lesson.Content = strings.TrimSpace(input.Content)
	lesson.VideoURL = strings.TrimSpace(input.VideoURL)
	lesson.DurationMin = input.DurationMin
	lesson.OrderIndex = input.OrderIndex
	if input.IsPreview != nil {
		lesson.IsPreview = *input.IsPreview
	}

	if err := s.repo.UpdateLesson(ctx, lesson); err != nil {
		return nil, fmt.Errorf("failed to update lesson: %w", err)
	}
	return lesson, nil
}

func (s *courseService) DeleteLesson(ctx context.Context, educatorID uuid.UUID, lessonID uuid.UUID) error {
	lesson, err := s.repo.GetLessonByID(ctx, lessonID)
	if err != nil {
		return ErrLessonNotFound
	}
	module, err := s.repo.GetModuleByID(ctx, lesson.ModuleID)
	if err != nil {
		return ErrLessonNotFound
	}
	course, err := s.repo.GetCourseByID(ctx, module.CourseID)
	if err != nil {
		return ErrCourseNotFound
	}
	if course.EducatorID != educatorID {
		return ErrCourseNotFound
	}
	if err := requireEditableCourse(course); err != nil {
		return err
	}
	return s.repo.SoftDeleteLesson(ctx, lessonID)
}

func (s *courseService) GetLesson(ctx context.Context, lessonID uuid.UUID, userID uuid.UUID, enrollmentID *uuid.UUID) (*domain.Lesson, error) {
	lesson, err := s.repo.GetLessonContent(ctx, lessonID)
	if err != nil {
		return nil, ErrLessonNotFound
	}

	module, err := s.repo.GetModuleByID(ctx, lesson.ModuleID)
	if err != nil {
		return nil, ErrLessonNotFound
	}
	course, err := s.repo.GetCourseByID(ctx, module.CourseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}

	// Preview lessons are visible to everyone — but only once the course
	// is published. A preview lesson of a draft / in-review course is
	// still unpublished content: it is visible only to viewers who may
	// inspect the course (owner, platform admin, own-institution rep) or
	// who hold other content access (enrolled learner, entitlement).
	if lesson.IsPreview && course.Status == domain.CourseStatusPublished {
		return lesson, nil
	}

	// Non-preview lessons (and preview lessons of unpublished courses)
	// require enrollment or course ownership
	canView, err := s.CanViewCourseContent(ctx, userID, module.CourseID)
	if err != nil {
		return nil, err
	}
	if !canView {
		return nil, ErrUnauthorizedContentAccess
	}

	// If enrollmentID is provided, verify it belongs to this course
	if enrollmentID != nil {
		enrollment, err := s.repo.GetEnrollmentByID(ctx, *enrollmentID)
		if err != nil {
			return nil, ErrNotEnrolled
		}
		if enrollment.CourseID != module.CourseID {
			return nil, ErrEnrollmentMismatch
		}
	}

	return lesson, nil
}

func (s *courseService) ListLessons(ctx context.Context, moduleID uuid.UUID, userID uuid.UUID, enrollmentID *uuid.UUID) ([]domain.Lesson, error) {
	module, err := s.repo.GetModuleByID(ctx, moduleID)
	if err != nil {
		return nil, ErrLessonNotFound
	}
	course, err := s.repo.GetCourseByID(ctx, module.CourseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}

	lessons, err := s.repo.ListLessonsByModule(ctx, moduleID)
	if err != nil {
		return nil, err
	}

	// Filter out non-preview content for unauthorized users
	canView, err := s.CanViewCourseContent(ctx, userID, module.CourseID)
	if err != nil {
		return nil, err
	}
	if !canView {
		// An unpublished course has no public preview: not even its
		// preview lessons are listed to unauthorized viewers (a student
		// or anonymous user must not learn the curriculum of a draft /
		// in-review course). Published courses keep the previous
		// behaviour of listing preview lessons publicly.
		if course.Status != domain.CourseStatusPublished {
			return nil, ErrUnauthorizedContentAccess
		}
		// Return only preview lessons
		var previewLessons []domain.Lesson
		for _, l := range lessons {
			if l.IsPreview {
				previewLessons = append(previewLessons, l)
			}
		}
		return previewLessons, nil
	}

	return lessons, nil
}

// ---------- Enrollments ----------

func (s *courseService) EnrollInCourse(ctx context.Context, learnerID uuid.UUID, courseID uuid.UUID) (*domain.Enrollment, error) {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.Status != domain.CourseStatusPublished {
		return nil, ErrCourseNotPublished
	}

	// Premium enrollment is BLOCKED until a real payment provider is
	// integrated. AccessType is the source of truth (no payment flow exists
	// that could set it to premium legitimately yet — CreateCourse leaves it
	// at the DB default 'free'); the price>0 check is a defensive second
	// guard for inconsistent data, so a priced course can never be enrolled
	// in for free. No enrollment is created and no access is granted.
	if course.AccessType == domain.CourseAccessTypePremium || (course.Price != nil && *course.Price > 0) {
		return nil, ErrPaymentNotAvailable
	}

	// P4: single active Skills enrollment, enforced transactionally. The
	// active row is locked (FOR UPDATE) inside the transaction, and the
	// partial unique index (000026) is the backstop: a unique violation
	// maps to ErrAlreadyActivelyEnrolled (409). Completed / withdrawn /
	// cancelled / refunded enrollments do NOT block re-enrollment — they
	// free the slot — so only an ACTIVE row conflicts.
	var enrollment *domain.Enrollment
	if err := s.repo.WithTransaction(ctx, func(txCtx context.Context) error {
		existing, err := s.repo.GetActiveEnrollmentForUpdate(txCtx, courseID, learnerID)
		if err == nil && existing != nil {
			return fmt.Errorf("%w: %w", ErrAlreadyActivelyEnrolled, ErrDuplicateEnrollment)
		}
		if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
			return err
		}
		enrollment = &domain.Enrollment{
			CourseID:   courseID,
			LearnerID:  learnerID,
			Status:     domain.EnrollmentStatusActive,
			EnrolledAt: time.Now(),
			Progress:   0,
			// P3: pin the learner to the published version. This never
			// changes, even when a newer version is published later.
			CourseVersionID: course.PublishedVersionID,
		}
		if err := s.repo.CreateEnrollment(txCtx, enrollment); err != nil {
			if isUniqueViolation(err) {
				return fmt.Errorf("%w: %w", ErrAlreadyActivelyEnrolled, ErrDuplicateEnrollment)
			}
			return fmt.Errorf("failed to create enrollment: %w", err)
		}
		return nil
	}); err != nil {
		return nil, err
	}
	return enrollment, nil
}

// WithdrawEnrollment withdraws the learner's own ACTIVE enrollment and
// frees the single-active slot (P4). Completed enrollments cannot be
// withdrawn (their completion is a permanent record); a withdrawn
// enrollment keeps its history and may re-enroll afterwards.
func (s *courseService) WithdrawEnrollment(ctx context.Context, learnerID uuid.UUID, enrollmentID uuid.UUID) (*domain.Enrollment, error) {
	enrollment, err := s.repo.GetEnrollmentByID(ctx, enrollmentID)
	if err != nil {
		return nil, ErrNotEnrolled
	}
	if enrollment.LearnerID != learnerID {
		return nil, ErrNotEnrolled
	}
	if enrollment.Status != domain.EnrollmentStatusActive {
		return nil, fmt.Errorf("%w: only an active enrollment can be withdrawn (status is %q)", ErrEnrollmentNotActive, enrollment.Status)
	}
	enrollment.Status = domain.EnrollmentStatusWithdrawn
	enrollment.WithdrawalReason = "learner withdrew"
	if err := s.repo.UpdateEnrollment(ctx, enrollment); err != nil {
		return nil, fmt.Errorf("failed to withdraw enrollment: %w", err)
	}
	return enrollment, nil
}

// ListDuplicateActiveEnrollments is the pre-000026 duplicate report as
// data (admin only). See also the SQL report in
// backend/db/migrations/000026_duplicate_active_enrollments_report.sql.
func (s *courseService) ListDuplicateActiveEnrollments(ctx context.Context, adminID uuid.UUID) ([]domain.DuplicateActiveEnrollment, error) {
	isAdmin, err := s.isPlatformAdmin(ctx, adminID)
	if err != nil {
		return nil, err
	}
	if !isAdmin {
		return nil, ErrUnauthorized
	}
	return s.repo.ListDuplicateActiveEnrollments(ctx)
}

func (s *courseService) GetEnrollment(ctx context.Context, enrollmentID uuid.UUID, userID uuid.UUID) (*domain.Enrollment, error) {
	enrollment, err := s.repo.GetEnrollmentByID(ctx, enrollmentID)
	if err != nil {
		return nil, ErrNotEnrolled
	}
	if enrollment.LearnerID != userID {
		return nil, ErrNotEnrolled
	}
	return enrollment, nil
}

func (s *courseService) ListEnrollments(ctx context.Context, learnerID uuid.UUID) ([]domain.Enrollment, error) {
	return s.repo.ListEnrollmentsByLearner(ctx, learnerID)
}

// ListCourseStudents returns a course's enrolled learners (name, status,
// enrolled date, progress percent) for the course owner. Authorization is
// enforced here, in the backend: only the educator who owns the course,
// or an institution representative of the course's own institution, may
// see the roster. The institution is always taken from the course row,
// never from a client-supplied ID. Platform admins are deliberately not
// included — the roster belongs to the course owner.
func (s *courseService) ListCourseStudents(ctx context.Context, courseID uuid.UUID, requesterID uuid.UUID) ([]domain.CourseStudent, error) {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if requesterID == uuid.Nil {
		return nil, ErrUnauthorized
	}
	if course.EducatorID != requesterID {
		// Not the owner: only an institution representative of the
		// course's own institution may see the roster. Independent
		// courses have no institution, so nobody else qualifies.
		if course.InstitutionID == nil {
			return nil, ErrUnauthorized
		}
		isRep, err := s.isInstitutionRepresentative(ctx, *course.InstitutionID, requesterID)
		if err != nil {
			return nil, err
		}
		if !isRep {
			return nil, ErrUnauthorized
		}
	}
	return s.repo.ListCourseStudents(ctx, courseID)
}

// ---------- Lesson progress ----------

func (s *courseService) UpdateLessonProgress(ctx context.Context, userID uuid.UUID, enrollmentID uuid.UUID, lessonID uuid.UUID, completed bool) (*domain.LessonProgress, error) {
	// Verify enrollment ownership
	enrollment, err := s.repo.GetEnrollmentByID(ctx, enrollmentID)
	if err != nil {
		return nil, ErrNotEnrolled
	}
	if enrollment.LearnerID != userID {
		return nil, ErrNotEnrolled
	}

	// Verify lesson exists
	lesson, err := s.repo.GetLessonByID(ctx, lessonID)
	if err != nil {
		return nil, ErrLessonNotFound
	}

	// Verify lesson belongs to the course associated with this enrollment
	module, err := s.repo.GetModuleByID(ctx, lesson.ModuleID)
	if err != nil {
		return nil, ErrLessonNotFound
	}
	if module.CourseID != enrollment.CourseID {
		return nil, ErrEnrollmentMismatch
	}

	// Upsert lesson progress
	progress := &domain.LessonProgress{
		EnrollmentID: enrollmentID,
		LessonID:     lessonID,
		IsCompleted:  completed,
	}
	if completed {
		now := time.Now()
		progress.CompletedAt = &now
	}

	if err := s.repo.UpsertLessonProgress(ctx, progress); err != nil {
		return nil, fmt.Errorf("failed to update lesson progress: %w", err)
	}

	// Recalculate enrollment progress from completed lessons
	if err := s.recalculateEnrollmentProgress(ctx, enrollment); err != nil {
		return nil, fmt.Errorf("failed to recalculate enrollment progress: %w", err)
	}

	return s.repo.GetLessonProgress(ctx, enrollmentID, lessonID)
}

func (s *courseService) GetLessonProgress(ctx context.Context, userID uuid.UUID, enrollmentID uuid.UUID, lessonID uuid.UUID) (*domain.LessonProgress, error) {
	enrollment, err := s.repo.GetEnrollmentByID(ctx, enrollmentID)
	if err != nil {
		return nil, ErrNotEnrolled
	}
	if enrollment.LearnerID != userID {
		return nil, ErrNotEnrolled
	}
	return s.repo.GetLessonProgress(ctx, enrollmentID, lessonID)
}

// recalculateEnrollmentProgress recomputes Enrollment.progress from completed lessons.
// The completed set comes from a single ListCompletedLessonIDs query instead
// of one GetLessonProgress query per lesson.
//
// Completion is derived from completing all required lessons, independent
// of certificate issuance (P4, decision 2): every lesson is required
// (there is no optional-lesson flag), and issuing a certificate neither
// causes nor is required for completion — IssueCertificate requires an
// already-completed enrollment, never the other way round.
//
// P3: a learner pinned to a course version is measured against THAT
// version's lessons (via SourceLessonID), never against the live working
// copy — a newer version must not change an existing learner's progress
// or completion. Unpinned (pre-versioning) enrollments use the live
// working copy, as before.
// enrollmentLessonCounts returns (completed, total) lesson counts for an
// enrollment, using the version the learner is pinned to when there is
// one. It is the single denominator definition shared by
// recalculateEnrollmentProgress and the learner progress summary, so the
// persisted percent and the displayed counts always agree.
func (s *courseService) enrollmentLessonCounts(ctx context.Context, enrollment *domain.Enrollment) (completedCount int, totalActive int, err error) {
	lessonIDs := make(map[uuid.UUID]struct{})

	if enrollment.CourseVersionID != nil {
		versionModules, err := s.repo.ListCourseVersionModules(ctx, *enrollment.CourseVersionID)
		if err != nil {
			return 0, 0, err
		}
		for _, vm := range versionModules {
			versionLessons, err := s.repo.ListCourseVersionLessons(ctx, vm.ID)
			if err != nil {
				return 0, 0, err
			}
			for _, vl := range versionLessons {
				totalActive++
				if vl.SourceLessonID != nil {
					lessonIDs[*vl.SourceLessonID] = struct{}{}
				}
				// Version lessons created by a clone keep the source ID;
				// a version lesson with no source ID can never match a
				// progress row, so it counts in the denominator only.
			}
		}
	} else {
		modules, err := s.repo.ListModulesByCourse(ctx, enrollment.CourseID)
		if err != nil {
			return 0, 0, err
		}
		for _, m := range modules {
			moduleLessons, err := s.repo.ListLessonsByModule(ctx, m.ID)
			if err != nil {
				return 0, 0, err
			}
			for _, l := range moduleLessons {
				totalActive++
				lessonIDs[l.ID] = struct{}{}
			}
		}
	}

	// Single query for the enrollment's completed lesson IDs; count only
	// those that still belong to this course (or pinned version).
	if totalActive > 0 {
		completedIDs, err := s.repo.ListCompletedLessonIDs(ctx, enrollment.ID)
		if err != nil {
			return 0, 0, err
		}
		for _, id := range completedIDs {
			if _, ok := lessonIDs[id]; ok {
				completedCount++
			}
		}
	}
	return completedCount, totalActive, nil
}

func (s *courseService) recalculateEnrollmentProgress(ctx context.Context, enrollment *domain.Enrollment) error {
	completedCount, totalActive, err := s.enrollmentLessonCounts(ctx, enrollment)
	if err != nil {
		return err
	}

	var progress int
	if totalActive > 0 {
		progress = int(math.Round(float64(completedCount) / float64(totalActive) * 100))
	} else {
		progress = 0
	}

	enrollment.Progress = progress

	// Auto-complete enrollment when all required lessons are completed.
	// This is independent of certificate issuance.
	if totalActive > 0 && completedCount == totalActive && enrollment.Status == domain.EnrollmentStatusActive {
		enrollment.Status = domain.EnrollmentStatusCompleted
		now := time.Now()
		enrollment.CompletedAt = &now
		enrollment.Progress = 100
	}

	return s.repo.UpdateEnrollment(ctx, enrollment)
}

// GetEnrollmentProgress recalculates an enrollment's progress with the
// efficient single-query completed-lesson read and returns the persisted
// percentage (completed/total lessons * 100).
func (s *courseService) GetEnrollmentProgress(ctx context.Context, userID uuid.UUID, enrollmentID uuid.UUID) (int, error) {
	enrollment, err := s.repo.GetEnrollmentByID(ctx, enrollmentID)
	if err != nil {
		return 0, ErrNotEnrolled
	}
	if enrollment.LearnerID != userID {
		return 0, ErrNotEnrolled
	}
	if err := s.recalculateEnrollmentProgress(ctx, enrollment); err != nil {
		return 0, fmt.Errorf("failed to recalculate enrollment progress: %w", err)
	}
	return enrollment.Progress, nil
}

// ListEnrollmentProgress returns the learner's own enrollments with
// course titles and lesson counts for the My Progress page. Counts use
// the version-pinned denominator (enrollmentLessonCounts), so they agree
// with the persisted Progress percent. Newest enrollment first.
func (s *courseService) ListEnrollmentProgress(ctx context.Context, learnerID uuid.UUID) ([]domain.EnrollmentProgressSummary, error) {
	enrollments, err := s.repo.ListEnrollmentsByLearner(ctx, learnerID)
	if err != nil {
		return nil, err
	}
	courseIDs := make([]uuid.UUID, 0, len(enrollments))
	seen := make(map[uuid.UUID]bool, len(enrollments))
	for _, e := range enrollments {
		if !seen[e.CourseID] {
			seen[e.CourseID] = true
			courseIDs = append(courseIDs, e.CourseID)
		}
	}
	titles, err := s.repo.GetCourseTitles(ctx, courseIDs)
	if err != nil {
		return nil, err
	}
	summaries := make([]domain.EnrollmentProgressSummary, 0, len(enrollments))
	for i := range enrollments {
		e := &enrollments[i]
		completed, total, err := s.enrollmentLessonCounts(ctx, e)
		if err != nil {
			return nil, err
		}
		summaries = append(summaries, domain.EnrollmentProgressSummary{
			EnrollmentID:     e.ID,
			CourseID:         e.CourseID,
			CourseTitle:      titles[e.CourseID],
			Status:           e.Status,
			EnrolledAt:       e.EnrolledAt,
			CompletedAt:      e.CompletedAt,
			Progress:         e.Progress,
			CompletedLessons: completed,
			TotalLessons:     total,
		})
	}
	sort.Slice(summaries, func(i, j int) bool {
		if !summaries[i].EnrolledAt.Equal(summaries[j].EnrolledAt) {
			return summaries[i].EnrolledAt.After(summaries[j].EnrolledAt)
		}
		return summaries[i].EnrollmentID.String() < summaries[j].EnrollmentID.String()
	})
	return summaries, nil
}

// ---------- Certificates ----------

func (s *courseService) IssueCertificate(ctx context.Context, userID uuid.UUID, enrollmentID uuid.UUID) (*domain.CourseCertificate, error) {
	enrollment, err := s.repo.GetEnrollmentByID(ctx, enrollmentID)
	if err != nil {
		return nil, ErrNotEnrolled
	}
	if enrollment.LearnerID != userID {
		return nil, ErrNotEnrolled
	}
	if enrollment.Status != domain.EnrollmentStatusCompleted {
		return nil, ErrCertificateAlreadyIssued
	}

	// Check if certificate already exists
	existing, err := s.repo.GetCertificateByEnrollment(ctx, enrollmentID)
	if err == nil && existing != nil {
		return existing, nil
	}

	// Generate certificate number server-side
	certNumber := generateCertificateNumber(enrollmentID)

	cert := &domain.CourseCertificate{
		EnrollmentID:      enrollmentID,
		CertificateURL:    fmt.Sprintf("/certificates/%s.pdf", certNumber),
		CertificateNumber: certNumber,
		IssuedAt:          time.Now(),
	}

	if err := s.repo.CreateCertificate(ctx, cert); err != nil {
		return nil, fmt.Errorf("failed to create certificate: %w", err)
	}
	return cert, nil
}

func (s *courseService) GetCertificate(ctx context.Context, userID uuid.UUID, enrollmentID uuid.UUID) (*domain.CourseCertificate, error) {
	enrollment, err := s.repo.GetEnrollmentByID(ctx, enrollmentID)
	if err != nil {
		return nil, ErrNotEnrolled
	}
	if enrollment.LearnerID != userID {
		return nil, ErrNotEnrolled
	}
	cert, err := s.repo.GetCertificateByEnrollment(ctx, enrollmentID)
	if err != nil {
		return nil, ErrCertificateAlreadyIssued
	}
	return cert, nil
}

// ---------- Reviews ----------

func (s *courseService) CreateReview(ctx context.Context, userID uuid.UUID, courseID uuid.UUID, input CreateReviewInput) (*domain.CourseReview, error) {
	// Verify user is enrolled in the course
	enrollment, err := s.repo.GetEnrollmentByCourseAndLearner(ctx, courseID, userID)
	if err != nil {
		return nil, ErrNotEnrolled
	}
	if enrollment.Status != domain.EnrollmentStatusActive && enrollment.Status != domain.EnrollmentStatusCompleted {
		return nil, ErrNotEnrolled
	}

	// Validate rating
	if input.Rating < 1 || input.Rating > 5 {
		return nil, ErrInvalidReviewRating
	}

	// Prevent duplicate review
	existing, err := s.repo.GetReviewByCourseAndUser(ctx, courseID, userID)
	if err == nil && existing != nil {
		return nil, ErrDuplicateReview
	}

	review := &domain.CourseReview{
		CourseID: courseID,
		UserID:   userID,
		Rating:   input.Rating,
		Title:    strings.TrimSpace(input.Title),
		Comment:  strings.TrimSpace(input.Comment),
	}

	if err := s.repo.CreateReview(ctx, review); err != nil {
		return nil, fmt.Errorf("failed to create review: %w", err)
	}
	return review, nil
}

func (s *courseService) UpdateReview(ctx context.Context, userID uuid.UUID, reviewID uuid.UUID, input UpdateReviewInput) (*domain.CourseReview, error) {
	review, err := s.repo.GetReviewByID(ctx, reviewID)
	if err != nil {
		return nil, ErrDuplicateReview
	}
	if review.UserID != userID {
		return nil, ErrDuplicateReview
	}

	if input.Rating != 0 {
		if input.Rating < 1 || input.Rating > 5 {
			return nil, ErrInvalidReviewRating
		}
		review.Rating = input.Rating
	}
	if input.Title != "" {
		review.Title = strings.TrimSpace(input.Title)
	}
	if input.Comment != "" {
		review.Comment = strings.TrimSpace(input.Comment)
	}

	if err := s.repo.UpdateReview(ctx, review); err != nil {
		return nil, fmt.Errorf("failed to update review: %w", err)
	}
	return review, nil
}

func (s *courseService) ListReviews(ctx context.Context, courseID uuid.UUID) ([]domain.CourseReview, error) {
	return s.repo.ListReviewsByCourse(ctx, courseID)
}

// ListMyReviews returns the learner's own reviews with course titles,
// newest first. Scoped to the requester by construction.
func (s *courseService) ListMyReviews(ctx context.Context, userID uuid.UUID) ([]domain.UserCourseReview, error) {
	return s.repo.ListReviewsByUser(ctx, userID)
}

func (s *courseService) ListCategories(ctx context.Context) ([]domain.CourseCategory, error) {
	return s.repo.ListCategories(ctx)
}

// ---------- Materials ----------

func (s *courseService) CreateCourseMaterial(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID, input CreateMaterialInput) (*domain.CourseMaterial, error) {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.EducatorID != educatorID {
		return nil, ErrCourseNotFound
	}
	if err := requireEditableCourse(course); err != nil {
		return nil, err
	}

	if err := validateMaterial(input); err != nil {
		return nil, err
	}

	material := &domain.CourseMaterial{
		CourseID: courseID,
		Title:    strings.TrimSpace(input.Title),
		FileURL:  strings.TrimSpace(input.FileURL),
		FileType: strings.TrimSpace(input.FileType),
		FileSize: input.FileSize,
	}

	if err := s.repo.CreateCourseMaterial(ctx, material); err != nil {
		return nil, fmt.Errorf("failed to create course material: %w", err)
	}
	return material, nil
}

func (s *courseService) DeleteCourseMaterial(ctx context.Context, educatorID uuid.UUID, materialID uuid.UUID) error {
	material, err := s.repo.GetCourseMaterialByID(ctx, materialID)
	if err != nil {
		return ErrCourseNotFound
	}
	course, err := s.repo.GetCourseByID(ctx, material.CourseID)
	if err != nil {
		return ErrCourseNotFound
	}
	if course.EducatorID != educatorID {
		return ErrCourseNotFound
	}
	if err := requireEditableCourse(course); err != nil {
		return err
	}
	if err := s.repo.SoftDeleteCourseMaterial(ctx, materialID); err != nil {
		return err
	}
	if store, err := s.requireStore(); err == nil {
		s.deleteStoredObject(ctx, store, material.StorageKey)
	}
	return nil
}

func (s *courseService) ListCourseMaterials(ctx context.Context, courseID uuid.UUID, userID uuid.UUID) ([]domain.CourseMaterial, error) {
	// Verify access using CanViewCourseContent (respects premium entitlements)
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	canView, err := s.CanViewCourseContent(ctx, userID, courseID)
	if err != nil {
		return nil, err
	}
	if !canView {
		// An unpublished course has no public surface at all: not even
		// material titles are disclosed to unauthorized viewers.
		// Published courses keep the previous titles-only public view.
		if course.Status != domain.CourseStatusPublished {
			return nil, ErrCourseNotFound
		}
		// Return titles only for public viewing (no file URLs)
		materials, err := s.repo.ListCourseMaterialsByCourse(ctx, courseID)
		if err != nil {
			return nil, err
		}
		var public []domain.CourseMaterial
		for _, m := range materials {
			public = append(public, domain.CourseMaterial{
				ID:    m.ID,
				Title: m.Title,
			})
		}
		return public, nil
	}
	return s.repo.ListCourseMaterialsByCourse(ctx, courseID)
}

func (s *courseService) CreateLessonMaterial(ctx context.Context, educatorID uuid.UUID, lessonID uuid.UUID, input CreateMaterialInput) (*domain.LessonMaterial, error) {
	lesson, err := s.repo.GetLessonByID(ctx, lessonID)
	if err != nil {
		return nil, ErrLessonNotFound
	}
	module, err := s.repo.GetModuleByID(ctx, lesson.ModuleID)
	if err != nil {
		return nil, ErrLessonNotFound
	}
	course, err := s.repo.GetCourseByID(ctx, module.CourseID)
	if err != nil {
		return nil, ErrLessonNotFound
	}
	if course.EducatorID != educatorID {
		return nil, ErrLessonNotFound
	}
	if err := requireEditableCourse(course); err != nil {
		return nil, err
	}

	if err := validateMaterial(input); err != nil {
		return nil, err
	}

	material := &domain.LessonMaterial{
		LessonID: lessonID,
		Title:    strings.TrimSpace(input.Title),
		FileURL:  strings.TrimSpace(input.FileURL),
		FileType: strings.TrimSpace(input.FileType),
		FileSize: input.FileSize,
	}

	if err := s.repo.CreateLessonMaterial(ctx, material); err != nil {
		return nil, fmt.Errorf("failed to create lesson material: %w", err)
	}
	return material, nil
}

func (s *courseService) DeleteLessonMaterial(ctx context.Context, educatorID uuid.UUID, materialID uuid.UUID) error {
	material, err := s.repo.GetLessonMaterialByID(ctx, materialID)
	if err != nil {
		return ErrLessonNotFound
	}
	lesson, err := s.repo.GetLessonByID(ctx, material.LessonID)
	if err != nil {
		return ErrLessonNotFound
	}
	module, err := s.repo.GetModuleByID(ctx, lesson.ModuleID)
	if err != nil {
		return ErrLessonNotFound
	}
	course, err := s.repo.GetCourseByID(ctx, module.CourseID)
	if err != nil {
		return ErrLessonNotFound
	}
	if course.EducatorID != educatorID {
		return ErrLessonNotFound
	}
	if err := requireEditableCourse(course); err != nil {
		return err
	}
	if err := s.repo.SoftDeleteLessonMaterial(ctx, materialID); err != nil {
		return err
	}
	if store, err := s.requireStore(); err == nil {
		s.deleteStoredObject(ctx, store, material.StorageKey)
	}
	return nil
}

func (s *courseService) ListLessonMaterials(ctx context.Context, lessonID uuid.UUID, userID uuid.UUID) ([]domain.LessonMaterial, error) {
	lesson, err := s.repo.GetLessonByID(ctx, lessonID)
	if err != nil {
		return nil, ErrLessonNotFound
	}
	module, err := s.repo.GetModuleByID(ctx, lesson.ModuleID)
	if err != nil {
		return nil, ErrLessonNotFound
	}
	course, err := s.repo.GetCourseByID(ctx, module.CourseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}

	// Verify access
	canView, err := s.CanViewCourseContent(ctx, userID, module.CourseID)
	if err != nil {
		return nil, err
	}
	if !canView {
		// An unpublished course has no public surface at all: not even
		// material titles are disclosed to unauthorized viewers.
		// Published courses keep the previous titles-only public view.
		if course.Status != domain.CourseStatusPublished {
			return nil, ErrCourseNotFound
		}
		// Return titles only
		materials, err := s.repo.ListLessonMaterialsByLesson(ctx, lessonID)
		if err != nil {
			return nil, err
		}
		var public []domain.LessonMaterial
		for _, m := range materials {
			public = append(public, domain.LessonMaterial{
				ID:    m.ID,
				Title: m.Title,
			})
		}
		return public, nil
	}
	return s.repo.ListLessonMaterialsByLesson(ctx, lessonID)
}

// ---------- Helper functions ----------

func (s *courseService) validateEducatorInInstitution(ctx context.Context, educatorID, institutionID uuid.UUID) (bool, error) {
	return s.repo.ValidateEducatorInInstitution(ctx, educatorID, institutionID)
}

func (s *courseService) CanViewCourseContent(ctx context.Context, userID uuid.UUID, courseID uuid.UUID) (bool, error) {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return false, nil
	}
	// The educator owner, platform admins, and institution representatives
	// of the course's institution may inspect course content (this also
	// covers GetLesson/ListLessons and the materials listings, which all
	// gate through here).
	if canInspect, err := s.canInspectCourse(ctx, course, userID); err != nil {
		return false, err
	} else if canInspect {
		return true, nil
	}

	// Check if user has premium entitlement for this course
	hasEntitlement, err := s.repo.HasCourseEntitlement(ctx, courseID, userID)
	if err != nil {
		return false, err
	}
	if hasEntitlement {
		return true, nil
	}

	// For free courses, an active OR completed enrollment grants access
	// (a learner who finished the course must keep being able to review it).
	if course.AccessType == domain.CourseAccessTypeFree {
		enrollment, err := s.repo.GetEnrollmentByCourseAndLearner(ctx, courseID, userID)
		if err == nil && enrollment != nil && (enrollment.Status == domain.EnrollmentStatusActive || enrollment.Status == domain.EnrollmentStatusCompleted) {
			return true, nil
		}
	}

	// For premium courses, enrollment alone does NOT grant access - entitlement required
	return false, nil
}

func (s *courseService) IsPreviewContent(ctx context.Context, filePath string) (bool, error) {
	// Parse the file path to determine if it's preview content
	// Expected format: courses/{courseId}/materials/{materialId} or courses/{courseId}/lessons/{lessonId}/materials/{materialId}
	// (ServePrivateFile passes the cleaned relative path; tolerate a
	// leading slash so a direct caller cannot bypass the course check
	// by smuggling one in.)
	filePath = strings.TrimPrefix(filePath, "/")
	pathParts := strings.Split(filePath, "/")
	if len(pathParts) < 2 || pathParts[0] != "courses" {
		return false, nil
	}

	// If it's a course material directly, it's not preview (course materials are not preview-able)
	if len(pathParts) == 3 && pathParts[2] == "materials" {
		return false, nil
	}

	// If it's a lesson material, check if the lesson is preview
	if len(pathParts) >= 5 && pathParts[2] == "lessons" && pathParts[4] == "materials" {
		lessonIDStr := pathParts[3]
		lessonID, err := uuid.Parse(lessonIDStr)
		if err != nil {
			return false, nil
		}

		lesson, err := s.repo.GetLessonByID(ctx, lessonID)
		if err != nil {
			return false, nil
		}

		// Preview files are public only for published courses. A preview
		// lesson of a draft / in-review course must not let an
		// unauthorized viewer fetch its files through the private-file
		// bypass in ServePrivateFile.
		module, err := s.repo.GetModuleByID(ctx, lesson.ModuleID)
		if err != nil {
			return false, nil
		}
		course, err := s.repo.GetCourseByID(ctx, module.CourseID)
		if err != nil {
			return false, nil
		}
		return lesson.IsPreview && course.Status == domain.CourseStatusPublished, nil
	}

	return false, nil
}

// SubmitCourseForReview allows an educator to submit their course for admin review.
func (s *courseService) SubmitCourseForReview(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID) (*domain.Course, error) {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.EducatorID != educatorID {
		return nil, ErrCourseNotFound
	}

	// Validate status transition
	if course.Status != domain.CourseStatusDraft && course.Status != domain.CourseStatusRevisionRequired {
		return nil, ErrInvalidStatusTransition
	}

	// Validate course has minimum required information - collect all validation errors
	validationErr := &PublishValidationError{}
	if strings.TrimSpace(course.Title) == "" {
		validationErr.MissingTitle = true
	}
	if strings.TrimSpace(course.Description) == "" {
		validationErr.MissingDescription = true
	}

	// Category is mandatory
	if course.CategoryID == nil {
		validationErr.MissingCategory = true
	}

	// Require at least one module with at least one lesson
	modules, err := s.repo.ListModulesByCourse(ctx, courseID)
	if err != nil {
		return nil, fmt.Errorf("failed to list modules: %w", err)
	}
	if len(modules) == 0 {
		validationErr.MissingModules = true
	} else {
		hasLesson := false
		for _, m := range modules {
			lessons, err := s.repo.ListLessonsByModule(ctx, m.ID)
			if err != nil {
				return nil, fmt.Errorf("failed to list lessons: %w", err)
			}
			if len(lessons) > 0 {
				hasLesson = true
				break
			}
		}
		if !hasLesson {
			validationErr.MissingLessons = true
		}
	}

	if validationErr.HasErrors() {
		return nil, validationErr
	}

	// Update status to pending_review.
	// Previous review metadata is intentionally NOT cleared on resubmission:
	// ReviewedBy/At/Decision/Feedback keep the latest review for display,
	// and the full trail lives in course_review_history.
	prevStatus := course.Status
	course.Status = domain.CourseStatusPendingReview
	if err := s.repo.WithTransaction(ctx, func(txCtx context.Context) error {
		if err := s.repo.UpdateCourse(txCtx, course); err != nil {
			return fmt.Errorf("failed to submit course for review: %w", err)
		}
		// P3: the version under review is exactly the edited content.
		if course.CurrentVersionID != nil {
			if err := s.repo.ReplaceCourseVersionContent(txCtx, courseID, *course.CurrentVersionID); err != nil {
				return fmt.Errorf("failed to snapshot version content: %w", err)
			}
		}
		if err := s.recordVersionedReviewHistory(txCtx, course, prevStatus, domain.CourseStatusPendingReview, educatorID, "educator", "submitted_for_review", ""); err != nil {
			return err
		}
		s.setCurrentVersionStatus(txCtx, course, domain.VersionStatusPendingReview, nil, "")
		return nil
	}); err != nil {
		return nil, err
	}

	// Notify educator
	go s.notifyEducator(ctx, course.EducatorID, "course_submitted_for_review", fmt.Sprintf("Your course '%s' has been submitted for admin review.", course.Title))

	return course, nil
}

// SubmitCourseForInstitutionReview allows an educator to submit their draft course for institution review.
func (s *courseService) SubmitCourseForInstitutionReview(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID) (*domain.Course, error) {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.EducatorID != educatorID {
		return nil, ErrCourseNotFound
	}

	// Validate status transition - only draft or revision_required courses can be submitted
	if course.Status != domain.CourseStatusDraft && course.Status != domain.CourseStatusRevisionRequired {
		return nil, ErrInvalidStatusTransition
	}

	// Validate course has minimum required information - collect all validation errors
	validationErr := &PublishValidationError{}
	if strings.TrimSpace(course.Title) == "" {
		validationErr.MissingTitle = true
	}
	if strings.TrimSpace(course.Description) == "" {
		validationErr.MissingDescription = true
	}

	// Category is mandatory
	if course.CategoryID == nil {
		validationErr.MissingCategory = true
	}

	// Require at least one module with at least one lesson
	modules, err := s.repo.ListModulesByCourse(ctx, courseID)
	if err != nil {
		return nil, fmt.Errorf("failed to list modules: %w", err)
	}
	if len(modules) == 0 {
		validationErr.MissingModules = true
	} else {
		hasLesson := false
		for _, m := range modules {
			lessons, err := s.repo.ListLessonsByModule(ctx, m.ID)
			if err != nil {
				return nil, fmt.Errorf("failed to list lessons: %w", err)
			}
			if len(lessons) > 0 {
				hasLesson = true
				break
			}
		}
		if !hasLesson {
			validationErr.MissingLessons = true
		}
	}

	if validationErr.HasErrors() {
		return nil, validationErr
	}

	// Update status to institution_pending_review.
	// Previous review metadata is intentionally NOT cleared on resubmission:
	// ReviewedBy/At/Decision/Feedback keep the latest review for display,
	// and the full trail lives in course_review_history.
	prevStatus := course.Status
	course.Status = domain.CourseStatusInstitutionPendingReview
	if err := s.repo.WithTransaction(ctx, func(txCtx context.Context) error {
		if err := s.repo.UpdateCourse(txCtx, course); err != nil {
			return fmt.Errorf("failed to submit course for institution review: %w", err)
		}
		if course.CurrentVersionID != nil {
			if err := s.repo.ReplaceCourseVersionContent(txCtx, courseID, *course.CurrentVersionID); err != nil {
				return fmt.Errorf("failed to snapshot version content: %w", err)
			}
		}
		if err := s.recordVersionedReviewHistory(txCtx, course, prevStatus, domain.CourseStatusInstitutionPendingReview, educatorID, "educator", "submitted_for_institution_review", ""); err != nil {
			return err
		}
		s.setCurrentVersionStatus(txCtx, course, domain.VersionStatusPendingReview, nil, "")
		return nil
	}); err != nil {
		return nil, err
	}

	// Notify educator. Institution representatives cannot be notified from
	// here: the course module has no repository method to enumerate the
	// representative user IDs of an institution (that lookup would need the
	// institution module), so submission currently notifies only the educator.
	go s.notifyEducator(ctx, course.EducatorID, "course_submitted_for_institution_review", fmt.Sprintf("Your course '%s' has been submitted for institution review.", course.Title))

	return course, nil
}

// ListPendingReviewCourses returns courses pending admin review.
func (s *courseService) ListPendingReviewCourses(ctx context.Context, adminID uuid.UUID, offset, limit int) ([]domain.Course, int64, error) {
	// Admin authorization is handled by middleware
	courses, total, err := s.repo.ListPendingReviewCourses(ctx, offset, limit)
	if err != nil {
		return nil, 0, err
	}
	populateThumbnailURLs(courses)
	return courses, total, nil
}

// ApproveCourse approves a pending review course.
//
// Blocker fix (v2 publish): the whole approval runs in one transaction.
// Publishing v2 used to fail silently on real PostgreSQL — the old
// published v1 was never demoted, so v2 hit the partial unique index
// uq_course_versions_one_published, and the error was swallowed
// (`_ = UpdateCourseVersion`) while the API still returned success and
// the course status already said "published". Now the previous published
// version (if any, and different from the one being approved) is demoted
// to archived in the same transaction before the new version is
// published, and every version-update error aborts the approval instead
// of being swallowed — the course stays pending_review and the admin
// sees the failure. Learner enrollments are untouched, so learners
// already enrolled stay pinned to the version they enrolled in.
func (s *courseService) ApproveCourse(ctx context.Context, adminID uuid.UUID, courseID uuid.UUID) (*domain.Course, error) {
	var course *domain.Course
	if err := s.repo.WithTransaction(ctx, func(txCtx context.Context) error {
		approved, err := s.repo.UpdateCourseStatusWithReview(txCtx, courseID, domain.CourseStatusPendingReview, domain.CourseStatusPublished, adminID, "approved", "")
		if err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return ErrCourseNotPendingReview
			}
			return err
		}
		course = approved

		// P3: publish the current version (immutable from here on) and pin
		// the course to it. The partial unique index guarantees at most one
		// published version per course.
		if course.CurrentVersionID == nil {
			return nil
		}
		version, err := s.repo.GetCourseVersionByID(txCtx, *course.CurrentVersionID)
		if err != nil || version == nil {
			return fmt.Errorf("failed to load current course version: %w", err)
		}
		// Demote the previously published version first, so the unique
		// index never sees two published versions for this course.
		// A superseded version becomes archived, never deleted; its
		// learners stay pinned to it through their enrollments.
		if old, err := s.repo.GetPublishedCourseVersion(txCtx, courseID); err == nil && old != nil && old.ID != version.ID {
			old.Status = domain.VersionStatusArchived
			if err := s.repo.UpdateCourseVersion(txCtx, old); err != nil {
				return fmt.Errorf("failed to demote previous published version: %w", err)
			}
		} else if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
			return fmt.Errorf("failed to check previous published version: %w", err)
		}
		version.Status = domain.VersionStatusPublished
		version.ReviewedBy = &adminID
		if err := s.repo.UpdateCourseVersion(txCtx, version); err != nil {
			return fmt.Errorf("failed to publish course version: %w", err)
		}
		course.PublishedVersionID = &version.ID
		if err := s.repo.UpdateCourse(txCtx, course); err != nil {
			return fmt.Errorf("failed to pin published course version: %w", err)
		}
		return nil
	}); err != nil {
		return nil, err
	}

	// Notify educator
	go s.notifyEducator(ctx, course.EducatorID, "course_approved", fmt.Sprintf("Your course '%s' has been approved and published.", course.Title))

	return course, nil
}

// RequestCourseRevisions requests revisions for a pending review course.
func (s *courseService) RequestCourseRevisions(ctx context.Context, adminID uuid.UUID, courseID uuid.UUID, feedback string) (*domain.Course, error) {
	if strings.TrimSpace(feedback) == "" {
		return nil, ErrReviewFeedbackRequired
	}

	course, err := s.repo.UpdateCourseStatusWithReview(ctx, courseID, domain.CourseStatusPendingReview, domain.CourseStatusRevisionRequired, adminID, "revision_requested", feedback)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrCourseNotPendingReview
		}
		return nil, err
	}
	s.setCurrentVersionStatus(ctx, course, domain.VersionStatusRevisionRequired, &adminID, feedback)

	// Notify educator
	go s.notifyEducator(ctx, course.EducatorID, "course_revision_requested", fmt.Sprintf("Your course '%s' requires revisions: %s", course.Title, feedback))

	return course, nil
}

// RejectCourse rejects a pending review course.
func (s *courseService) RejectCourse(ctx context.Context, adminID uuid.UUID, courseID uuid.UUID, reason string) (*domain.Course, error) {
	if strings.TrimSpace(reason) == "" {
		return nil, ErrReviewFeedbackRequired
	}

	course, err := s.repo.UpdateCourseStatusWithReview(ctx, courseID, domain.CourseStatusPendingReview, domain.CourseStatusRejected, adminID, "rejected", reason)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrCourseNotPendingReview
		}
		return nil, err
	}
	// P3: the rejected version is immutable from here on; the educator
	// can only create a new draft version from it (CreateNewDraftVersion).
	s.setCurrentVersionStatus(ctx, course, domain.VersionStatusRejected, &adminID, reason)

	// Notify educator
	go s.notifyEducator(ctx, course.EducatorID, "course_rejected", fmt.Sprintf("Your course '%s' has been rejected: %s", course.Title, reason))

	return course, nil
}

// ---------- Institution-level course review workflow ----------

// ListInstitutionPendingReviewCourses returns courses pending institution review.
func (s *courseService) ListInstitutionPendingReviewCourses(ctx context.Context, representativeID uuid.UUID, institutionID uuid.UUID, offset, limit int) ([]domain.Course, int64, error) {
	// Verify representative has the representative role for this institution
	isRep, err := s.repo.HasInstitutionRole(ctx, institutionID, representativeID, "institution_representative")
	if err != nil {
		return nil, 0, err
	}
	if !isRep {
		return nil, 0, ErrNotInstitutionRepresentative
	}

	courses, total, err := s.repo.ListInstitutionPendingReviewCourses(ctx, institutionID, offset, limit)
	if err != nil {
		return nil, 0, err
	}
	populateThumbnailURLs(courses)
	return courses, total, nil
}

// ApproveCourseByInstitution approves a course pending institution review.
func (s *courseService) ApproveCourseByInstitution(ctx context.Context, representativeID uuid.UUID, institutionID uuid.UUID, courseID uuid.UUID) (*domain.Course, error) {
	// Verify representative has the representative role for this institution
	isRep, err := s.repo.HasInstitutionRole(ctx, institutionID, representativeID, "institution_representative")
	if err != nil {
		return nil, err
	}
	if !isRep {
		return nil, ErrNotInstitutionRepresentative
	}

	// Get course and verify it belongs to the institution
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.InstitutionID == nil || *course.InstitutionID != institutionID {
		return nil, ErrCourseNotFound
	}

	// Validate status - must be institution_pending_review
	if course.Status != domain.CourseStatusInstitutionPendingReview {
		return nil, ErrCourseNotInstitutionPendingReview
	}

	// Update status to pending_review (admin review) or published if no admin review needed
	// For now, we'll send it to admin review (pending_review)
	course, err = s.repo.UpdateCourseStatusWithReview(ctx, courseID, domain.CourseStatusInstitutionPendingReview, domain.CourseStatusPendingReview, representativeID, "institution_approved", "")
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrCourseNotInstitutionPendingReview
		}
		return nil, err
	}

	// Notify educator
	go s.notifyEducator(ctx, course.EducatorID, "course_institution_approved", fmt.Sprintf("Your course '%s' has been approved by your institution and is now pending admin review.", course.Title))

	return course, nil
}

// RequestCourseRevisionsByInstitution requests revisions for a course pending institution review.
func (s *courseService) RequestCourseRevisionsByInstitution(ctx context.Context, representativeID uuid.UUID, institutionID uuid.UUID, courseID uuid.UUID, feedback string) (*domain.Course, error) {
	// Verify representative has the representative role for this institution
	isRep, err := s.repo.HasInstitutionRole(ctx, institutionID, representativeID, "institution_representative")
	if err != nil {
		return nil, err
	}
	if !isRep {
		return nil, ErrNotInstitutionRepresentative
	}

	if strings.TrimSpace(feedback) == "" {
		return nil, ErrReviewFeedbackRequired
	}

	// Get course and verify it belongs to the institution
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.InstitutionID == nil || *course.InstitutionID != institutionID {
		return nil, ErrCourseNotFound
	}

	// Validate status - must be institution_pending_review
	if course.Status != domain.CourseStatusInstitutionPendingReview {
		return nil, ErrCourseNotInstitutionPendingReview
	}

	// Update status to revision_required (back to educator)
	course, err = s.repo.UpdateCourseStatusWithReview(ctx, courseID, domain.CourseStatusInstitutionPendingReview, domain.CourseStatusRevisionRequired, representativeID, "institution_revision_requested", feedback)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrCourseNotInstitutionPendingReview
		}
		return nil, err
	}

	// Notify educator
	go s.notifyEducator(ctx, course.EducatorID, "course_institution_revision_requested", fmt.Sprintf("Your course '%s' requires revisions by your institution: %s", course.Title, feedback))

	return course, nil
}

// RejectCourseByInstitution rejects a course pending institution review.
func (s *courseService) RejectCourseByInstitution(ctx context.Context, representativeID uuid.UUID, institutionID uuid.UUID, courseID uuid.UUID, reason string) (*domain.Course, error) {
	// Verify representative has the representative role for this institution
	isRep, err := s.repo.HasInstitutionRole(ctx, institutionID, representativeID, "institution_representative")
	if err != nil {
		return nil, err
	}
	if !isRep {
		return nil, ErrNotInstitutionRepresentative
	}

	if strings.TrimSpace(reason) == "" {
		return nil, ErrReviewFeedbackRequired
	}

	// Get course and verify it belongs to the institution
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.InstitutionID == nil || *course.InstitutionID != institutionID {
		return nil, ErrCourseNotFound
	}

	// Validate status - must be institution_pending_review
	if course.Status != domain.CourseStatusInstitutionPendingReview {
		return nil, ErrCourseNotInstitutionPendingReview
	}

	// Update status to rejected
	course, err = s.repo.UpdateCourseStatusWithReview(ctx, courseID, domain.CourseStatusInstitutionPendingReview, domain.CourseStatusRejected, representativeID, "institution_rejected", reason)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrCourseNotInstitutionPendingReview
		}
		return nil, err
	}

	// Notify educator
	go s.notifyEducator(ctx, course.EducatorID, "course_institution_rejected", fmt.Sprintf("Your course '%s' has been rejected by your institution: %s", course.Title, reason))

	return course, nil
}

// notifyEducator sends a notification to the educator (async, best effort).
func (s *courseService) notifyEducator(ctx context.Context, educatorID uuid.UUID, notificationType, message string) {
	if s.notifRepo == nil {
		return
	}

	notif := &notifDomain.Notification{
		UserID:  educatorID,
		Title:   notificationType,
		Message: message,
		Type:    notificationType,
	}

	// Fire and forget - best effort notification
	_ = s.notifRepo.Create(ctx, notif)
}

func validateMaterial(input CreateMaterialInput) error {
	if strings.TrimSpace(input.Title) == "" {
		return ErrInvalidFileSize
	}
	if strings.TrimSpace(input.FileURL) == "" {
		return ErrInvalidFileSize
	}
	if input.FileSize < 0 {
		return ErrInvalidFileSize
	}
	if !AllowedMaterialFileTypes[strings.ToLower(input.FileType)] {
		return ErrInvalidFileType
	}
	if input.FileSize > MaxMaterialFileSize {
		return ErrInvalidFileSize
	}
	return nil
}

func generateCertificateNumber(enrollmentID uuid.UUID) string {
	return fmt.Sprintf("CERT-%s", enrollmentID.String()[:8])
}

func isValidLevel(level string) bool {
	switch level {
	case domain.CourseLevelBeginner, domain.CourseLevelIntermediate, domain.CourseLevelAdvanced:
		return true
	default:
		return false
	}
}

// ---------- Course versions (P3) ----------

// CreateNewDraftVersion clones the published version — or the rejected
// version — into a new draft version and returns the course to draft, so
// its content can be edited and must be approved again (all_changes).
// The source version is never modified; rejected versions stay immutable
// (the new draft is a separate row). Existing learners stay pinned to
// their enrolled version. While the new draft is under review the course
// is unlisted (status draft); the published version's learners keep
// access through their enrollments.
func (s *courseService) CreateNewDraftVersion(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID) (*domain.CourseVersion, error) {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.EducatorID != educatorID {
		return nil, ErrCourseNotFound
	}
	if course.Status != domain.CourseStatusPublished && course.Status != domain.CourseStatusRejected {
		return nil, fmt.Errorf("%w: a new draft version can only be created from a published or rejected course (status is %q)", ErrInvalidStatusTransition, course.Status)
	}
	var source *domain.CourseVersion
	if course.Status == domain.CourseStatusPublished {
		source, err = s.repo.GetPublishedCourseVersion(ctx, courseID)
	} else {
		source, err = s.repo.GetCurrentCourseVersion(ctx, courseID)
	}
	if err != nil || source == nil {
		return nil, ErrNoVersionToClone
	}
	versions, err := s.repo.ListCourseVersions(ctx, courseID)
	if err != nil {
		return nil, err
	}
	nextNumber := 1
	for _, v := range versions {
		if v.VersionNumber >= nextNumber {
			nextNumber = v.VersionNumber + 1
		}
	}
	var newVersion *domain.CourseVersion
	if err := s.repo.WithTransaction(ctx, func(txCtx context.Context) error {
		newVersion = &domain.CourseVersion{
			CourseID:      courseID,
			VersionNumber: nextNumber,
			Status:        domain.VersionStatusDraft,
			CreatedBy:     &educatorID,
		}
		if err := s.repo.CreateCourseVersion(txCtx, newVersion); err != nil {
			return fmt.Errorf("failed to create draft version: %w", err)
		}
		if err := s.repo.CloneCourseVersionContent(txCtx, source.ID, newVersion.ID); err != nil {
			return fmt.Errorf("failed to clone version content: %w", err)
		}
		prevStatus := course.Status
		course.Status = domain.CourseStatusDraft
		course.CurrentVersionID = &newVersion.ID
		if err := s.repo.UpdateCourse(txCtx, course); err != nil {
			return fmt.Errorf("failed to return course to draft: %w", err)
		}
		return s.recordVersionedReviewHistory(txCtx, course, prevStatus, domain.CourseStatusDraft, educatorID, "educator", "new_draft_version", fmt.Sprintf("New draft version %d created from version %d.", nextNumber, source.VersionNumber))
	}); err != nil {
		return nil, err
	}
	return newVersion, nil
}

func (s *courseService) ListCourseVersions(ctx context.Context, courseID uuid.UUID, requesterID uuid.UUID) ([]domain.CourseVersion, error) {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.Status != domain.CourseStatusPublished {
		canInspect, err := s.canInspectCourse(ctx, course, requesterID)
		if err != nil {
			return nil, err
		}
		if !canInspect {
			return nil, ErrCourseNotFound
		}
	}
	return s.repo.ListCourseVersions(ctx, courseID)
}

func (s *courseService) GetCourseVersion(ctx context.Context, courseID uuid.UUID, versionID uuid.UUID, requesterID uuid.UUID) (*domain.CourseVersion, error) {
	if _, err := s.ListCourseVersions(ctx, courseID, requesterID); err != nil {
		return nil, err
	}
	version, err := s.repo.GetCourseVersionByID(ctx, versionID)
	if err != nil {
		return nil, ErrVersionNotFound
	}
	if version.CourseID != courseID {
		return nil, ErrVersionNotFound
	}
	return version, nil
}

// ---------- Object-storage uploads (P2) ----------

func (s *courseService) requireStore() (storage.Store, error) {
	if s.store == nil {
		return nil, ErrStorageNotConfigured
	}
	return s.store, nil
}

func sanitizeFileName(name string) string {
	base := name
	if idx := strings.LastIndexAny(base, "/\\"); idx >= 0 {
		base = base[idx+1:]
	}
	base = strings.TrimSpace(base)
	if base == "" || base == "." || base == ".." {
		return "file"
	}
	return base
}

func storageKeyFor(courseID uuid.UUID, kind, fileName string) string {
	return fmt.Sprintf("courses/%s/%s/%s-%s", courseID.String(), kind, uuid.NewString(), sanitizeFileName(fileName))
}

func proxyFileURL(storageKey string) string {
	return "/api/v1/courses/uploads/private/" + storageKey
}

// registerPendingUpload records a pending upload in the ledger so the
// sweeper can clean it up if it is never attached to a material.
func (s *courseService) registerPendingUpload(ctx context.Context, store storage.Store, key, ownerType string, ownerID uuid.UUID, input UploadFileInput, checksum string) {
	_ = s.repo.CreateStorageUpload(ctx, &domain.StorageUpload{
		StorageKey:    key,
		StorageDriver: store.Driver(),
		OwnerType:     ownerType,
		OwnerID:       &ownerID,
		FileName:      sanitizeFileName(input.FileName),
		FileType:      sniffedMIME(input.Data),
		FileSize:      int64(len(input.Data)),
		Checksum:      checksum,
		Status:        domain.UploadStatusPending,
	})
}

func (s *courseService) confirmUpload(ctx context.Context, key string) {
	if upload, err := s.repo.GetStorageUploadByKey(ctx, key); err == nil && upload != nil {
		upload.Status = domain.UploadStatusConfirmed
		_ = s.repo.UpdateStorageUpload(ctx, upload)
	}
}

func (s *courseService) deleteStoredObject(ctx context.Context, store storage.Store, key string) {
	if key == "" {
		return
	}
	// Best effort: a missing object is already gone; other failures leave
	// the row soft-deleted and the object for the orphan sweeper.
	_ = store.Delete(ctx, key)
}

func (s *courseService) UploadCourseMaterialFile(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID, input UploadFileInput) (*domain.CourseMaterial, error) {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.EducatorID != educatorID {
		return nil, ErrCourseNotFound
	}
	if err := requireEditableCourse(course); err != nil {
		return nil, err
	}
	store, err := s.requireStore()
	if err != nil {
		return nil, err
	}
	if len(input.Data) == 0 || len(input.Data) > MaxMaterialFileSize {
		return nil, fmt.Errorf("%w: material must be non-empty and at most 50 MB", ErrInvalidUpload)
	}
	mime := sniffedMIME(input.Data)
	if !AllowedMaterialFileTypes[mime] {
		return nil, fmt.Errorf("%w: file type %q is not allowed", ErrInvalidFileType, mime)
	}
	title := strings.TrimSpace(input.FileName)
	if title == "" {
		return nil, fmt.Errorf("%w: file name is required", ErrInvalidUpload)
	}
	key := storageKeyFor(courseID, "materials", input.FileName)
	s.registerPendingUpload(ctx, store, key, "course_material", courseID, input, "")
	checksum, err := store.Put(ctx, key, input.Data, mime)
	if err != nil {
		return nil, fmt.Errorf("failed to store material: %w", err)
	}
	material := &domain.CourseMaterial{
		CourseID:      courseID,
		Title:         sanitizeFileName(input.FileName),
		FileURL:       proxyFileURL(key),
		StorageKey:    key,
		StorageDriver: store.Driver(),
		Checksum:      checksum,
		FileType:      mime,
		FileSize:      int64(len(input.Data)),
		UploadStatus:  domain.UploadStatusConfirmed,
	}
	if err := s.repo.CreateCourseMaterial(ctx, material); err != nil {
		s.deleteStoredObject(ctx, store, key)
		return nil, fmt.Errorf("failed to create course material: %w", err)
	}
	s.confirmUpload(ctx, key)
	return material, nil
}

func (s *courseService) UploadLessonMaterialFile(ctx context.Context, educatorID uuid.UUID, lessonID uuid.UUID, input UploadFileInput) (*domain.LessonMaterial, error) {
	lesson, err := s.repo.GetLessonByID(ctx, lessonID)
	if err != nil {
		return nil, ErrLessonNotFound
	}
	module, err := s.repo.GetModuleByID(ctx, lesson.ModuleID)
	if err != nil {
		return nil, ErrLessonNotFound
	}
	course, err := s.repo.GetCourseByID(ctx, module.CourseID)
	if err != nil {
		return nil, ErrLessonNotFound
	}
	if course.EducatorID != educatorID {
		return nil, ErrLessonNotFound
	}
	if err := requireEditableCourse(course); err != nil {
		return nil, err
	}
	store, err := s.requireStore()
	if err != nil {
		return nil, err
	}
	if len(input.Data) == 0 || len(input.Data) > MaxMaterialFileSize {
		return nil, fmt.Errorf("%w: material must be non-empty and at most 50 MB", ErrInvalidUpload)
	}
	mime := sniffedMIME(input.Data)
	if !AllowedMaterialFileTypes[mime] {
		return nil, fmt.Errorf("%w: file type %q is not allowed", ErrInvalidFileType, mime)
	}
	key := storageKeyFor(course.ID, "lessons/"+lessonID.String()+"/materials", input.FileName)
	s.registerPendingUpload(ctx, store, key, "lesson_material", lessonID, input, "")
	checksum, err := store.Put(ctx, key, input.Data, mime)
	if err != nil {
		return nil, fmt.Errorf("failed to store material: %w", err)
	}
	material := &domain.LessonMaterial{
		LessonID:      lessonID,
		Title:         sanitizeFileName(input.FileName),
		FileURL:       proxyFileURL(key),
		StorageKey:    key,
		StorageDriver: store.Driver(),
		Checksum:      checksum,
		FileType:      mime,
		FileSize:      int64(len(input.Data)),
		UploadStatus:  domain.UploadStatusConfirmed,
	}
	if err := s.repo.CreateLessonMaterial(ctx, material); err != nil {
		s.deleteStoredObject(ctx, store, key)
		return nil, fmt.Errorf("failed to create lesson material: %w", err)
	}
	s.confirmUpload(ctx, key)
	return material, nil
}

// UploadCourseCover stores a cover image (JPEG/PNG/WebP, <= 5 MB),
// replacing any previous cover object. The old object is deleted after
// the new one is stored (safe replacement); the course row keeps only
// the storage key — never a public URL.
func (s *courseService) UploadCourseCover(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID, input UploadFileInput) (*domain.Course, error) {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.EducatorID != educatorID {
		return nil, ErrCourseNotFound
	}
	if err := requireEditableCourse(course); err != nil {
		return nil, err
	}
	store, err := s.requireStore()
	if err != nil {
		return nil, err
	}
	if len(input.Data) == 0 || len(input.Data) > MaxCoverFileSize {
		return nil, fmt.Errorf("%w: cover image must be non-empty and at most 5 MB", ErrInvalidUpload)
	}
	mime := sniffedMIME(input.Data)
	if !AllowedCoverFileTypes[mime] {
		return nil, fmt.Errorf("%w: cover images must be JPEG, PNG or WebP (got %q)", ErrInvalidFileType, mime)
	}
	key := storageKeyFor(courseID, "cover", input.FileName)
	s.registerPendingUpload(ctx, store, key, "course_cover", courseID, input, "")
	checksum, err := store.Put(ctx, key, input.Data, mime)
	if err != nil {
		return nil, fmt.Errorf("failed to store cover image: %w", err)
	}
	oldKey := course.ThumbnailStorageKey
	course.ThumbnailStorageKey = key
	course.ThumbnailStorageDriver = store.Driver()
	course.ThumbnailChecksum = checksum
	course.ThumbnailFileType = mime
	course.ThumbnailFileSize = int64(len(input.Data))
	course.ThumbnailUploadStatus = domain.UploadStatusConfirmed
	if err := s.repo.UpdateCourse(ctx, course); err != nil {
		s.deleteStoredObject(ctx, store, key)
		return nil, fmt.Errorf("failed to save cover image: %w", err)
	}
	// Safe replacement: delete the previous cover object now that the
	// new one is persisted.
	if oldKey != "" && oldKey != key {
		s.deleteStoredObject(ctx, store, oldKey)
	}
	s.confirmUpload(ctx, key)
	populateThumbnailURL(course)
	return course, nil
}

// CourseCover is an opened uploaded cover image plus the metadata the
// handler needs to stream it (content type, cache policy, ETag). The
// storage key is deliberately not part of it.
type CourseCover struct {
	Reader      io.ReadCloser
	ContentType string
	// Checksum is the stored SHA-256 of the image bytes, used as the
	// ETag and as the thumbnail_url cache-busting version.
	Checksum string
	FileSize int64
	// Published reports whether the course is published, which decides
	// the cache policy: public for published covers, private/no-store
	// for unpublished ones.
	Published bool
}

// courseCoverURL derives the cover-serving endpoint path for a course,
// or "" when the course has no confirmed uploaded cover (the frontend
// then keeps its AI-cover / tint fallback). The ?v= version is a prefix
// of the image checksum, so a replaced cover gets a fresh URL and the
// published response can be cached immutably. The storage key itself
// never appears in the URL.
func courseCoverURL(course *domain.Course) string {
	if course == nil || course.ThumbnailStorageKey == "" ||
		course.ThumbnailUploadStatus != domain.UploadStatusConfirmed {
		return ""
	}
	url := "/api/v1/courses/" + course.ID.String() + "/cover"
	if len(course.ThumbnailChecksum) >= 16 {
		url += "?v=" + course.ThumbnailChecksum[:16]
	}
	return url
}

// populateThumbnailURL fills the computed ThumbnailURL on one course.
func populateThumbnailURL(course *domain.Course) {
	if course == nil {
		return
	}
	course.ThumbnailURL = courseCoverURL(course)
}

// populateThumbnailURLs fills ThumbnailURL on a course list in place.
func populateThumbnailURLs(courses []domain.Course) {
	for i := range courses {
		populateThumbnailURL(&courses[i])
	}
}

// GetCourseCover authorizes and opens a course's uploaded cover image.
// Published covers are public marketing images; unpublished covers use
// exactly the GetCourse inspection audience (educator owner, platform
// admin, institution representative of the course's institution) and
// answer ErrCourseNotFound to everyone else, so a draft course's cover
// cannot be probed. A course with no uploaded cover is also
// ErrCourseNotFound. The object is streamed from the store through the
// backend — never a presigned or permanent public URL.
func (s *courseService) GetCourseCover(ctx context.Context, requesterID uuid.UUID, courseID uuid.UUID) (*CourseCover, error) {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	published := course.Status == domain.CourseStatusPublished
	if !published {
		canInspect, err := s.canInspectCourse(ctx, course, requesterID)
		if err != nil {
			return nil, err
		}
		if !canInspect {
			return nil, ErrCourseNotFound
		}
	}
	if course.ThumbnailStorageKey == "" ||
		course.ThumbnailUploadStatus != domain.UploadStatusConfirmed {
		return nil, ErrCourseNotFound
	}
	store, err := s.requireStore()
	if err != nil {
		return nil, err
	}
	reader, err := store.Get(ctx, course.ThumbnailStorageKey)
	if err != nil {
		if errors.Is(err, storage.ErrObjectNotFound) {
			return nil, ErrCourseNotFound
		}
		return nil, err
	}
	// The stored type was sniffed from the bytes at upload time; only
	// ever serve the allowed cover types back.
	contentType := course.ThumbnailFileType
	if !AllowedCoverFileTypes[contentType] {
		contentType = "application/octet-stream"
	}
	return &CourseCover{
		Reader:      reader,
		ContentType: contentType,
		Checksum:    course.ThumbnailChecksum,
		FileSize:    course.ThumbnailFileSize,
		Published:   published,
	}, nil
}

// GetPrivateObject authorizes and opens a stored object for the
// ServePrivateFile proxy. The caller (handler) has already parsed the
// course ID from the key; the service re-checks CanViewCourseContent so
// the proxy cannot be bypassed, and never returns a public URL.
func (s *courseService) GetPrivateObject(ctx context.Context, userID uuid.UUID, storageKey string) (io.ReadCloser, string, error) {
	store, err := s.requireStore()
	if err != nil {
		return nil, "", err
	}
	cleaned, err := storage.CleanKey(storageKey)
	if err != nil {
		return nil, "", err
	}
	parts := strings.Split(cleaned, "/")
	if len(parts) < 2 || parts[0] != "courses" {
		return nil, "", fmt.Errorf("%w: path must start with courses/{courseId}/", ErrInvalidUpload)
	}
	courseID, err := uuid.Parse(parts[1])
	if err != nil {
		return nil, "", fmt.Errorf("%w: invalid course ID in path", ErrInvalidUpload)
	}
	canView, err := s.CanViewCourseContent(ctx, userID, courseID)
	if err != nil {
		return nil, "", err
	}
	if !canView {
		if isPreview, err := s.IsPreviewContent(ctx, cleaned); err != nil || !isPreview {
			return nil, "", ErrUnauthorizedContentAccess
		}
	}
	reader, err := store.Get(ctx, cleaned)
	if err != nil {
		if errors.Is(err, storage.ErrObjectNotFound) {
			return nil, "", ErrCourseNotFound
		}
		return nil, "", err
	}
	contentType := "application/octet-stream"
	if ext := strings.ToLower(cleaned[strings.LastIndex(cleaned, ".")+1:]); strings.Contains(cleaned, ".") {
		switch ext {
		case "pdf":
			contentType = "application/pdf"
		case "jpg", "jpeg":
			contentType = "image/jpeg"
		case "png":
			contentType = "image/png"
		case "gif":
			contentType = "image/gif"
		case "webp":
			contentType = "image/webp"
		case "mp4":
			contentType = "video/mp4"
		case "zip":
			contentType = "application/zip"
		}
	}
	return reader, contentType, nil
}

// CleanupOrphanUploads deletes pending uploads older than 24h together
// with their objects (P2 sweeper) and returns how many were removed.
// Confirmed uploads are never touched.
func (s *courseService) CleanupOrphanUploads(ctx context.Context) (int, error) {
	store, err := s.requireStore()
	if err != nil {
		return 0, err
	}
	cutoff := time.Now().Add(-24 * time.Hour)
	pending, err := s.repo.ListPendingStorageUploadsOlderThan(ctx, cutoff)
	if err != nil {
		return 0, err
	}
	removed := 0
	for _, upload := range pending {
		// Delete the object first (missing objects are already gone),
		// then drop the ledger row and mark it orphaned in passing.
		_ = store.Delete(ctx, upload.StorageKey)
		if err := s.repo.DeleteStorageUpload(ctx, upload.ID); err != nil {
			continue
		}
		removed++
	}
	return removed, nil
}

// ---------- Course entitlements (admin) ----------

// GrantEntitlement grants a premium entitlement to a learner for a course.
func (s *courseService) GrantEntitlement(ctx context.Context, adminID uuid.UUID, courseID, learnerID uuid.UUID) (*domain.CourseEntitlement, error) {
	// Verify course exists and is premium
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.AccessType != domain.CourseAccessTypePremium {
		return nil, ErrCourseNotPremium
	}

	// Check if entitlement already exists (active)
	hasEntitlement, err := s.repo.HasCourseEntitlement(ctx, courseID, learnerID)
	if err != nil {
		return nil, err
	}
	if hasEntitlement {
		return nil, ErrEntitlementAlreadyExists
	}

	// Check if there's a soft-deleted (revoked) entitlement to reactivate
	existingEntitlement, err := s.repo.GetCourseEntitlement(ctx, courseID, learnerID)
	if err == nil && existingEntitlement != nil {
		// Reactivate the revoked entitlement
		now := time.Now()
		existingEntitlement.GrantedBy = adminID
		existingEntitlement.GrantedAt = now
		existingEntitlement.RevokedAt = nil
		existingEntitlement.DeletedAt = gorm.DeletedAt{}
		existingEntitlement.UpdatedAt = now

		if err := s.repo.UpdateCourseEntitlement(ctx, existingEntitlement); err != nil {
			return nil, fmt.Errorf("failed to reactivate entitlement: %w", err)
		}

		// Notify learner
		go s.notifyLearner(ctx, learnerID, "entitlement_granted", fmt.Sprintf("You have been granted access to premium course '%s'.", course.Title))

		return existingEntitlement, nil
	}

	// Create new entitlement
	entitlement := &domain.CourseEntitlement{
		ID:        uuid.New(),
		CourseID:  courseID,
		LearnerID: learnerID,
		GrantedBy: adminID,
		GrantedAt: time.Now(),
	}

	if err := s.repo.CreateCourseEntitlement(ctx, entitlement); err != nil {
		return nil, fmt.Errorf("failed to create entitlement: %w", err)
	}

	// Notify learner
	go s.notifyLearner(ctx, learnerID, "entitlement_granted", fmt.Sprintf("You have been granted access to premium course '%s'.", course.Title))

	return entitlement, nil
}

// RevokeEntitlement revokes a learner's premium entitlement for a course.
func (s *courseService) RevokeEntitlement(ctx context.Context, adminID uuid.UUID, courseID, learnerID uuid.UUID) error {
	// Verify course exists and is premium
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return ErrCourseNotFound
	}
	if course.AccessType != domain.CourseAccessTypePremium {
		return ErrCourseNotPremium
	}

	// Check if entitlement exists
	hasEntitlement, err := s.repo.HasCourseEntitlement(ctx, courseID, learnerID)
	if err != nil {
		return err
	}
	if !hasEntitlement {
		return ErrEntitlementNotFound
	}

	// Get the entitlement to revoke
	entitlement, err := s.repo.GetCourseEntitlement(ctx, courseID, learnerID)
	if err != nil {
		return err
	}

	// Soft delete (revoke) the entitlement
	now := time.Now()
	entitlement.RevokedAt = &now
	entitlement.UpdatedAt = now

	if err := s.repo.UpdateCourseEntitlement(ctx, entitlement); err != nil {
		return fmt.Errorf("failed to revoke entitlement: %w", err)
	}

	// Notify learner
	go s.notifyLearner(ctx, learnerID, "entitlement_revoked", fmt.Sprintf("Your access to premium course '%s' has been revoked.", course.Title))

	return nil
}

// ListEntitlements lists all entitlements for a premium course.
func (s *courseService) ListEntitlements(ctx context.Context, adminID uuid.UUID, courseID uuid.UUID, offset, limit int) ([]domain.CourseEntitlement, int64, error) {
	// Verify course exists and is premium
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, 0, ErrCourseNotFound
	}
	if course.AccessType != domain.CourseAccessTypePremium {
		return nil, 0, ErrCourseNotPremium
	}

	return s.repo.ListCourseEntitlements(ctx, courseID, offset, limit)
}

// GetEntitlement retrieves a specific entitlement for a learner in a course.
func (s *courseService) GetEntitlement(ctx context.Context, adminID uuid.UUID, courseID, learnerID uuid.UUID) (*domain.CourseEntitlement, error) {
	// Verify course exists and is premium
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return nil, ErrCourseNotFound
	}
	if course.AccessType != domain.CourseAccessTypePremium {
		return nil, ErrCourseNotPremium
	}

	// Check if entitlement exists (including revoked)
	entitlement, err := s.repo.GetCourseEntitlement(ctx, courseID, learnerID)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrEntitlementNotFound
		}
		return nil, err
	}
	return entitlement, nil
}

// notifyLearner sends a notification to the learner (async, best effort).
func (s *courseService) notifyLearner(ctx context.Context, learnerID uuid.UUID, notificationType, message string) {
	if s.notifRepo == nil {
		return
	}

	notif := &notifDomain.Notification{
		UserID:  learnerID,
		Title:   notificationType,
		Message: message,
		Type:    notificationType,
	}

	// Fire and forget - best effort notification
	_ = s.notifRepo.Create(ctx, notif)
}
