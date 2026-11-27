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
	"application/pdf":  true,
	"image/jpeg":       true,
	"image/png":        true,
	"image/gif":        true,
	"video/mp4":        true,
	"video/quicktime":  true,
	"audio/mpeg":       true,
	"audio/wav":        true,
	"application/zip":  true,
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
	ListCourseModules(ctx context.Context, courseID uuid.UUID) ([]domain.CourseModule, error)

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

	// Course entitlements (admin)
	GrantEntitlement(ctx context.Context, adminID uuid.UUID, courseID, learnerID uuid.UUID) (*domain.CourseEntitlement, error)
	RevokeEntitlement(ctx context.Context, adminID uuid.UUID, courseID, learnerID uuid.UUID) error
	ListEntitlements(ctx context.Context, adminID uuid.UUID, courseID uuid.UUID, offset, limit int) ([]domain.CourseEntitlement, int64, error)
	GetEntitlement(ctx context.Context, adminID uuid.UUID, courseID, learnerID uuid.UUID) (*domain.CourseEntitlement, error)
}

// Input types

type CreateCourseInput struct {
	Title            string    `json:"title"`
	Slug             string    `json:"slug"`
	Description      string    `json:"description"`
	ShortDescription string    `json:"short_description"`
	CategoryID       *uuid.UUID `json:"category_id"`
	InstitutionID    uuid.UUID `json:"institution_id"`
	Price            *float64  `json:"price"`
	Currency         string    `json:"currency"`
	Level            string    `json:"level"`
}

type UpdateCourseInput struct {
	Title            string    `json:"title"`
	Slug             string    `json:"slug"`
	Description      string    `json:"description"`
	ShortDescription string    `json:"short_description"`
	CategoryID       *uuid.UUID `json:"category_id"`
	Price            *float64  `json:"price"`
	Currency         string    `json:"currency"`
	Level            string    `json:"level"`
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
	ErrCourseNotFound          = errors.New("course not found")
	ErrCourseNotPublished      = errors.New("course is not published")
	ErrDuplicateEnrollment     = errors.New("duplicate enrollment")
	ErrNotEnrolled             = errors.New("not enrolled in this course")
	ErrDuplicateReview         = errors.New("duplicate review")
	ErrEducatorNotInInstitution = errors.New("educator is not associated with this institution")
	ErrCertificateAlreadyIssued = errors.New("certificate already issued")
	ErrLessonNotFound          = errors.New("lesson not found")
	ErrInvalidProgress         = errors.New("invalid progress value")
	ErrUnauthorizedContentAccess = errors.New("unauthorized content access")
	ErrEnrollmentMismatch      = errors.New("lesson does not belong to the enrollment's course")
	ErrInvalidFileType         = errors.New("invalid file type")
	ErrInvalidFileSize         = errors.New("invalid file size")
	ErrInvalidReviewRating     = errors.New("rating must be between 1 and 5")
	ErrPublishValidation       = errors.New("publish validation failed")
	ErrUnauthenticated         = errors.New("authentication required")
	ErrUnauthorized            = errors.New("unauthorized access")
	ErrInvalidStatusTransition = errors.New("invalid status transition")
	ErrReviewFeedbackRequired  = errors.New("review feedback is required")
	ErrCannotReviewOwnCourse   = errors.New("cannot review own course")
	ErrCourseNotPendingReview  = errors.New("course is not pending review")
	ErrReviewConflict          = errors.New("concurrent review conflict")
	ErrEntitlementAlreadyExists = errors.New("entitlement already exists")
	ErrCourseNotPremium        = errors.New("course is not premium")
	ErrEntitlementNotFound     = errors.New("entitlement not found")
	ErrCannotRevokeNonPremium  = errors.New("cannot revoke entitlement for non-premium course")
	ErrInstitutionRepresentativeNotFound = errors.New("institution representative not found")
	ErrNotInstitutionRepresentative = errors.New("user is not an institution representative")
	ErrCourseNotInstitutionPendingReview = errors.New("course is not pending institution review")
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
	repo     domain.CourseRepository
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
	// Public visibility: draft/archived courses only visible to educator
	if course.Status != domain.CourseStatusPublished && course.EducatorID != requesterID {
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

	course.Status = domain.CourseStatusPublished
	if err := s.repo.UpdateCourse(ctx, course); err != nil {
		return nil, fmt.Errorf("failed to publish course: %w", err)
	}
	return course, nil
}

func (s *courseService) ArchiveCourse(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID) error {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return ErrCourseNotFound
	}
	if course.EducatorID != educatorID {
		return ErrCourseNotFound
	}

	course.Status = domain.CourseStatusArchived
	return s.repo.UpdateCourse(ctx, course)
}

func (s *courseService) SoftDeleteCourse(ctx context.Context, educatorID uuid.UUID, courseID uuid.UUID) error {
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return ErrCourseNotFound
	}
	if course.EducatorID != educatorID {
		return ErrCourseNotFound
	}
	return s.repo.SoftDeleteCourseCascade(ctx, courseID)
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
	return s.repo.SoftDeleteModuleCascade(ctx, moduleID)
}

func (s *courseService) ListCourseModules(ctx context.Context, courseID uuid.UUID) ([]domain.CourseModule, error) {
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
	return s.repo.SoftDeleteLesson(ctx, lessonID)
}

func (s *courseService) GetLesson(ctx context.Context, lessonID uuid.UUID, userID uuid.UUID, enrollmentID *uuid.UUID) (*domain.Lesson, error) {
	lesson, err := s.repo.GetLessonContent(ctx, lessonID)
	if err != nil {
		return nil, ErrLessonNotFound
	}

	// Preview lessons are visible to everyone
	if lesson.IsPreview {
		return lesson, nil
	}

	// Non-preview lessons require enrollment or course ownership
	module, err := s.repo.GetModuleByID(ctx, lesson.ModuleID)
	if err != nil {
		return nil, ErrLessonNotFound
	}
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

	// Prevent duplicate enrollment
	existing, err := s.repo.GetEnrollmentByCourseAndLearner(ctx, courseID, learnerID)
	if err == nil && existing != nil {
		return nil, ErrDuplicateEnrollment
	}

	enrollment := &domain.Enrollment{
		CourseID:    courseID,
		LearnerID:   learnerID,
		Status:      domain.EnrollmentStatusActive,
		EnrolledAt:  time.Now(),
		Progress:    0,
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
func (s *courseService) recalculateEnrollmentProgress(ctx context.Context, enrollment *domain.Enrollment) error {
	// Get all active (non-soft-deleted) lessons for the course across all modules
	modules, err := s.repo.ListModulesByCourse(ctx, enrollment.CourseID)
	if err != nil {
		return err
	}

	var totalActive int
	var completedCount int
	for _, m := range modules {
		moduleLessons, err := s.repo.ListLessonsByModule(ctx, m.ID)
		if err != nil {
			return err
		}
		for _, l := range moduleLessons {
			totalActive++
			progress, err := s.repo.GetLessonProgress(ctx, enrollment.ID, l.ID)
			if err == nil && progress.IsCompleted {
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
		EnrollmentID:     enrollmentID,
		CertificateURL:   fmt.Sprintf("/certificates/%s.pdf", certNumber),
		CertificateNumber: certNumber,
		IssuedAt:         time.Now(),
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
		CourseID:  courseID,
		UserID:    userID,
		Rating:    input.Rating,
		Title:     strings.TrimSpace(input.Title),
		Comment:   strings.TrimSpace(input.Comment),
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
	return s.repo.SoftDeleteCourseMaterial(ctx, materialID)
}

func (s *courseService) ListCourseMaterials(ctx context.Context, courseID uuid.UUID, userID uuid.UUID) ([]domain.CourseMaterial, error) {
	// Verify access using CanViewCourseContent (respects premium entitlements)
	if _, err := s.repo.GetCourseByID(ctx, courseID); err != nil {
		return nil, ErrCourseNotFound
	}
	canView, err := s.CanViewCourseContent(ctx, userID, courseID)
	if err != nil {
		return nil, err
	}
	if !canView {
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

	// Verify access
	canView, err := s.CanViewCourseContent(ctx, userID, module.CourseID)
	if err != nil {
		return nil, err
	}
	if !canView {
		// Return titles only
		materials, err := s.repo.ListLessonMaterialsByLesson(ctx, lessonID)
		if err != nil {
			return nil, err
		}
		var public []domain.LessonMaterial
		for _, m := range materials {
			public = append(public, domain.LessonMaterial{
				ID:   m.ID,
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
	// Check if user is the course educator
	course, err := s.repo.GetCourseByID(ctx, courseID)
	if err != nil {
		return false, nil
	}
	if course.EducatorID == userID {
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

	// For free courses, active enrollment grants access
	if course.AccessType == domain.CourseAccessTypeFree {
		enrollment, err := s.repo.GetEnrollmentByCourseAndLearner(ctx, courseID, userID)
		if err == nil && enrollment != nil && enrollment.Status == domain.EnrollmentStatusActive {
			return true, nil
		}
	}

	// For premium courses, enrollment alone does NOT grant access - entitlement required
	return false, nil
}

func (s *courseService) IsPreviewContent(ctx context.Context, filePath string) (bool, error) {
	// Parse the file path to determine if it's preview content
	// Expected format: courses/{courseId}/materials/{materialId} or courses/{courseId}/lessons/{lessonId}/materials/{materialId}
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

		return lesson.IsPreview, nil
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

	// Update status to pending_review
	course.Status = domain.CourseStatusPendingReview
	// Clear previous review metadata on resubmission
	course.ReviewedBy = nil
	course.ReviewedAt = nil
	course.ReviewDecision = ""
	course.ReviewFeedback = ""

	if err := s.repo.UpdateCourse(ctx, course); err != nil {
		return nil, fmt.Errorf("failed to submit course for review: %w", err)
	}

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

	// Update status to institution_pending_review
	course.Status = domain.CourseStatusInstitutionPendingReview
	// Clear previous review metadata on resubmission
	course.ReviewedBy = nil
	course.ReviewedAt = nil
	course.ReviewDecision = ""
	course.ReviewFeedback = ""

	if err := s.repo.UpdateCourse(ctx, course); err != nil {
		return nil, fmt.Errorf("failed to submit course for institution review: %w", err)
	}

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
