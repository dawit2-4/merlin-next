package service

import (
	"context"
	"errors"
	"fmt"
	"math"
	"sort"
	"strings"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/modules/course/domain"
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
	GetEnrollment(ctx context.Context, enrollmentID uuid.UUID, userID uuid.UUID) (*domain.Enrollment, error)
	ListEnrollments(ctx context.Context, learnerID uuid.UUID) ([]domain.Enrollment, error)

	// Lesson progress
	UpdateLessonProgress(ctx context.Context, userID uuid.UUID, enrollmentID uuid.UUID, lessonID uuid.UUID, completed bool) (*domain.LessonProgress, error)
	GetLessonProgress(ctx context.Context, userID uuid.UUID, enrollmentID uuid.UUID, lessonID uuid.UUID) (*domain.LessonProgress, error)
	// GetEnrollmentProgress recalculates and returns the persisted progress
	// percentage for an enrollment (completed/total lessons * 100).
	GetEnrollmentProgress(ctx context.Context, userID uuid.UUID, enrollmentID uuid.UUID) (int, error)

	// Certificates
	IssueCertificate(ctx context.Context, userID uuid.UUID, enrollmentID uuid.UUID) (*domain.CourseCertificate, error)
	GetCertificate(ctx context.Context, userID uuid.UUID, enrollmentID uuid.UUID) (*domain.CourseCertificate, error)

	// Reviews
	CreateReview(ctx context.Context, userID uuid.UUID, courseID uuid.UUID, input CreateReviewInput) (*domain.CourseReview, error)
	UpdateReview(ctx context.Context, userID uuid.UUID, reviewID uuid.UUID, input UpdateReviewInput) (*domain.CourseReview, error)
	ListReviews(ctx context.Context, courseID uuid.UUID) ([]domain.CourseReview, error)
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
	InstitutionID    uuid.UUID  `json:"institution_id"`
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
	Price            *float64   `json:"price"`
	Currency         string     `json:"currency"`
	Level            string     `json:"level"`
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
}

// NewService creates a new course Service with optional notification repository.
func NewService(repo domain.CourseRepository, notifRepo ...notifDomain.NotificationRepository) Service {
	s := &courseService{repo: repo}
	if len(notifRepo) > 0 {
		s.notifRepo = notifRepo[0]
	}
	return s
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
	if requesterID == uuid.Nil {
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
	return s.isInstitutionRepresentative(ctx, course.InstitutionID, requesterID)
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
	// Validate educator is associated with the institution
	ok, err := s.validateEducatorInInstitution(ctx, educatorID, input.InstitutionID)
	if err != nil {
		return nil, err
	}
	if !ok {
		return nil, ErrEducatorNotInInstitution
	}

	// Validate level
	if input.Level == "" {
		input.Level = domain.CourseLevelBeginner
	}
	if !isValidLevel(input.Level) {
		return nil, ErrPublishValidation
	}

	// New courses start as draft - educator must explicitly submit for institution review
	initialStatus := domain.CourseStatusDraft

	course := &domain.Course{
		Title:            strings.TrimSpace(input.Title),
		Slug:             strings.TrimSpace(input.Slug),
		Description:      strings.TrimSpace(input.Description),
		ShortDescription: strings.TrimSpace(input.ShortDescription),
		CategoryID:       input.CategoryID,
		InstitutionID:    input.InstitutionID,
		EducatorID:       educatorID,
		Price:            input.Price,
		Currency:         input.Currency,
		Status:           initialStatus,
		Level:            input.Level,
	}

	if err := s.repo.CreateCourse(ctx, course); err != nil {
		return nil, fmt.Errorf("failed to create course: %w", err)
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

	course.Title = strings.TrimSpace(input.Title)
	course.Slug = strings.TrimSpace(input.Slug)
	course.Description = strings.TrimSpace(input.Description)
	course.ShortDescription = strings.TrimSpace(input.ShortDescription)
	if input.CategoryID != nil {
		course.CategoryID = input.CategoryID
	}
	if input.Price != nil {
		course.Price = input.Price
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
		isRep, err := s.isInstitutionRepresentative(ctx, course.InstitutionID, requesterID)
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
		isRep, err := s.isInstitutionRepresentative(ctx, course.InstitutionID, requesterID)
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

	return s.repo.ListCourses(ctx, offset, limit, filters)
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

	// Prevent duplicate enrollment
	existing, err := s.repo.GetEnrollmentByCourseAndLearner(ctx, courseID, learnerID)
	if err == nil && existing != nil {
		return nil, ErrDuplicateEnrollment
	}

	enrollment := &domain.Enrollment{
		CourseID:   courseID,
		LearnerID:  learnerID,
		Status:     domain.EnrollmentStatusActive,
		EnrolledAt: time.Now(),
		Progress:   0,
	}

	if err := s.repo.CreateEnrollment(ctx, enrollment); err != nil {
		return nil, fmt.Errorf("failed to create enrollment: %w", err)
	}
	return enrollment, nil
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
func (s *courseService) recalculateEnrollmentProgress(ctx context.Context, enrollment *domain.Enrollment) error {
	// Collect all active (non-soft-deleted) lesson IDs for the course.
	modules, err := s.repo.ListModulesByCourse(ctx, enrollment.CourseID)
	if err != nil {
		return err
	}

	lessonIDs := make(map[uuid.UUID]struct{})
	var totalActive int
	for _, m := range modules {
		moduleLessons, err := s.repo.ListLessonsByModule(ctx, m.ID)
		if err != nil {
			return err
		}
		for _, l := range moduleLessons {
			totalActive++
			lessonIDs[l.ID] = struct{}{}
		}
	}

	// Single query for the enrollment's completed lesson IDs; count only
	// those that still belong to this course.
	var completedCount int
	if totalActive > 0 {
		completedIDs, err := s.repo.ListCompletedLessonIDs(ctx, enrollment.ID)
		if err != nil {
			return err
		}
		for _, id := range completedIDs {
			if _, ok := lessonIDs[id]; ok {
				completedCount++
			}
		}
	}

	var progress int
	if totalActive > 0 {
		progress = int(math.Round(float64(completedCount) / float64(totalActive) * 100))
	} else {
		progress = 0
	}

	enrollment.Progress = progress

	// Auto-complete enrollment when all active lessons are completed
	if totalActive > 0 && completedCount == totalActive && enrollment.Status != domain.EnrollmentStatusCompleted {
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
	return s.repo.SoftDeleteCourseMaterial(ctx, materialID)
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
	return s.repo.SoftDeleteLessonMaterial(ctx, materialID)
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
		return s.recordReviewHistory(txCtx, courseID, prevStatus, domain.CourseStatusPendingReview, educatorID, "educator", "submitted_for_review", "")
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
		return s.recordReviewHistory(txCtx, courseID, prevStatus, domain.CourseStatusInstitutionPendingReview, educatorID, "educator", "submitted_for_institution_review", "")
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
	return s.repo.ListPendingReviewCourses(ctx, offset, limit)
}

// ApproveCourse approves a pending review course.
func (s *courseService) ApproveCourse(ctx context.Context, adminID uuid.UUID, courseID uuid.UUID) (*domain.Course, error) {
	course, err := s.repo.UpdateCourseStatusWithReview(ctx, courseID, domain.CourseStatusPendingReview, domain.CourseStatusPublished, adminID, "approved", "")
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrCourseNotPendingReview
		}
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

	return s.repo.ListInstitutionPendingReviewCourses(ctx, institutionID, offset, limit)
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
	if course.InstitutionID != institutionID {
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
	if course.InstitutionID != institutionID {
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
	if course.InstitutionID != institutionID {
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
