package course

import (
	"errors"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"

	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/response"
	"github.com/adadiko-org/NEXT/backend/internal/modules/course/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/course/service"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// Handler handles HTTP requests for course management.
type Handler struct {
	service service.Service
	// storeFallback, when true, lets ServePrivateFile stream objects from
	// the object store (S3/MinIO) when they are not on local disk. The
	// router enables it only when STORAGE_DRIVER=s3; with the local driver
	// every object is a file under ./uploads/private already.
	storeFallback bool
}

// EnableStoreFallback turns on object-store streaming in ServePrivateFile.
func (h *Handler) EnableStoreFallback() { h.storeFallback = true }

// NewHandler constructs a new course Handler.
func NewHandler(service service.Service) *Handler {
	return &Handler{service: service}
}

// RegisterRoutes registers course endpoints on the router group.
func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	// Public routes (read-only, limited fields)
	rg.GET("/courses", h.ListCourses)
	rg.GET("/courses/:id", h.GetCourse)
	rg.GET("/courses/:id/cover", h.GetCourseCover)
	rg.GET("/courses/:id/modules", h.ListCourseModules)
	rg.GET("/courses/:id/modules/:moduleId/lessons", h.ListLessons)
	rg.GET("/courses/:id/reviews", h.ListCourseReviews)
	rg.GET("/courses/:id/materials", h.ListCourseMaterials)
	rg.GET("/courses/:id/modules/:moduleId/lessons/:lessonId/materials", h.ListLessonMaterials)
}

// RegisterAuthenticatedRoutes registers authenticated course endpoints.
//
// NOTE: this function is currently unused — router.go registers course routes
// manually. It is kept as documentation of the authenticated surface, but it
// must stay in sync with router.go. The educator publish route is
// deliberately NOT registered here (or in router.go): PublishCourse would let
// an educator publish any draft bypassing institution and platform review.
// The only publish path is the platform-admin ApproveCourse
// (pending_review -> published).
func (h *Handler) RegisterAuthenticatedRoutes(rg *gin.RouterGroup) {
	rg.POST("/courses", h.CreateCourse)
	rg.PUT("/courses/:id", h.UpdateCourse)
	rg.DELETE("/courses/:id", h.DeleteCourse)
	rg.POST("/courses/:id/archive", h.ArchiveCourse)
	rg.POST("/courses/:id/withdraw", h.WithdrawCourse)
	rg.GET("/courses/:id/review-history", h.ListCourseReviewHistory)
	rg.POST("/courses/:id/modules", h.CreateCourseModule)
	rg.PUT("/courses/:id/modules/:moduleId", h.UpdateCourseModule)
	rg.DELETE("/courses/:id/modules/:moduleId", h.DeleteCourseModule)
	rg.POST("/courses/:id/modules/:moduleId/lessons", h.CreateLesson)
	rg.PUT("/courses/:id/modules/:moduleId/lessons/:lessonId", h.UpdateLesson)
	rg.DELETE("/courses/:id/modules/:moduleId/lessons/:lessonId", h.DeleteLesson)
	rg.GET("/courses/:id/modules/:moduleId/lessons/:lessonId", h.GetLesson)
	rg.GET("/courses/:id/students", h.ListCourseStudents)
	rg.GET("/courses/my-reviews", h.ListMyReviews)
	rg.POST("/courses/:id/enroll", h.EnrollInCourse)
	rg.GET("/enrollments", h.ListEnrollments)
	rg.GET("/enrollments/progress", h.ListEnrollmentProgress)
	rg.GET("/enrollments/:enrollmentId", h.GetEnrollment)
	rg.POST("/enrollments/:enrollmentId/lessons/:lessonId/progress", h.UpdateLessonProgress)
	rg.GET("/enrollments/:enrollmentId/lessons/:lessonId/progress", h.GetLessonProgress)
	rg.POST("/enrollments/:enrollmentId/certificate", h.IssueCertificate)
	rg.GET("/enrollments/:enrollmentId/certificate", h.GetCertificate)
	rg.POST("/courses/:id/reviews", h.CreateReview)
	rg.PUT("/courses/:id/reviews/:reviewId", h.UpdateReview)
	rg.POST("/courses/:id/materials", h.CreateCourseMaterial)
	rg.DELETE("/courses/:id/materials/:materialId", h.DeleteCourseMaterial)
	rg.POST("/courses/:id/modules/:moduleId/lessons/:lessonId/materials", h.CreateLessonMaterial)
	rg.DELETE("/courses/:id/modules/:moduleId/lessons/:lessonId/materials/:materialId", h.DeleteLessonMaterial)
	// Private file serving (authenticated).
	rg.GET("/files/private/*filepath", h.ServePrivateFile)
}

// -------- Category list handlers --------

func (h *Handler) ListAllCategories(c *gin.Context) {
	categories, err := h.service.ListCategories(c.Request.Context())
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to list categories", err.Error())
		return
	}

	// Transform to the format expected by the frontend
	catOptions := make([]map[string]string, len(categories))
	for i, cat := range categories {
		catOptions[i] = map[string]string{
			"id":   cat.ID.String(),
			"name": cat.Name,
		}
	}

	response.Success(c, http.StatusOK, "Categories retrieved successfully", catOptions)
}

func (h *Handler) ListCourseCategories(c *gin.Context) {
	categories, err := h.service.ListCategories(c.Request.Context())
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to list categories", err.Error())
		return
	}

	// Transform to the format expected by the frontend
	catOptions := make([]map[string]string, len(categories))
	for i, cat := range categories {
		catOptions[i] = map[string]string{
			"id":   cat.ID.String(),
			"name": cat.Name,
		}
	}

	response.Success(c, http.StatusOK, "Categories retrieved successfully", catOptions)
}

// -------- Review workflow request/response types --------

type submitCourseForReviewRequest struct {
	// No additional fields needed - course ID is in URL
}

type submitCourseForInstitutionReviewRequest struct {
	// No additional fields needed - course ID is in URL
}

type approveCourseRequest struct {
	// No additional fields needed - course ID is in URL
}

type requestRevisionsRequest struct {
	Feedback string `json:"feedback" binding:"required"`
}

type rejectCourseRequest struct {
	Reason string `json:"reason" binding:"required"`
}

// Institution review workflow request types
type institutionApproveCourseRequest struct {
	// No additional fields needed - course ID is in URL
}

type institutionRequestRevisionsRequest struct {
	Feedback string `json:"feedback" binding:"required"`
}

type institutionRejectCourseRequest struct {
	Reason string `json:"reason" binding:"required"`
}

type listInstitutionPendingReviewResponse struct {
	Courses []interface{} `json:"courses"`
	Total   int64         `json:"total"`
	Offset  int           `json:"offset"`
	Limit   int           `json:"limit"`
}

type grantEntitlementRequest struct {
	LearnerID string `json:"learner_id" binding:"required"`
}

type listEntitlementsResponse struct {
	Entitlements []interface{} `json:"entitlements"`
	Total        int64         `json:"total"`
	Offset       int           `json:"offset"`
	Limit        int           `json:"limit"`
}

type listPendingReviewResponse struct {
	Courses []interface{} `json:"courses"`
	Total   int64         `json:"total"`
	Offset  int           `json:"offset"`
	Limit   int           `json:"limit"`
}

// -------- Request/Response types --------

type createCourseRequest struct {
	Title            string     `json:"title" binding:"required"`
	ProviderType     string     `json:"provider_type"`
	SkillsStage      string     `json:"skills_stage"`
	LearningObjectives []string `json:"learning_objectives"`
	Slug             string     `json:"slug" binding:"required"`
	Description      string     `json:"description" binding:"required"`
	ShortDescription string     `json:"short_description"`
	CategoryID       *uuid.UUID `json:"category_id"`
	InstitutionID    *uuid.UUID `json:"institution_id"`
	Price            *float64   `json:"price"`
	Currency         string     `json:"currency"`
	Level            string     `json:"level"`
}

type updateCourseRequest struct {
	Title            string     `json:"title"`
	SkillsStage      string     `json:"skills_stage"`
	LearningObjectives []string `json:"learning_objectives"`
	Slug             string     `json:"slug"`
	Description      string     `json:"description"`
	ShortDescription string     `json:"short_description"`
	CategoryID       *uuid.UUID `json:"category_id"`
	Price            *float64   `json:"price"`
	Currency         string     `json:"currency"`
	Level            string     `json:"level"`
}

type createModuleRequest struct {
	Title       string `json:"title" binding:"required"`
	Description string `json:"description"`
	OrderIndex  int    `json:"order_index"`
}

type updateModuleRequest struct {
	Title       string `json:"title"`
	Description string `json:"description"`
	OrderIndex  int    `json:"order_index"`
}

type createLessonRequest struct {
	Title       string `json:"title" binding:"required"`
	Content     string `json:"content"`
	VideoURL    string `json:"video_url"`
	DurationMin int    `json:"duration_min"`
	OrderIndex  int    `json:"order_index"`
	IsPreview   bool   `json:"is_preview"`
}

type updateLessonRequest struct {
	Title       string `json:"title"`
	Content     string `json:"content"`
	VideoURL    string `json:"video_url"`
	DurationMin *int   `json:"duration_min"`
	OrderIndex  *int   `json:"order_index"`
	IsPreview   *bool  `json:"is_preview"`
}

type createReviewRequest struct {
	Rating  int    `json:"rating" binding:"required,min=1,max=5"`
	Title   string `json:"title"`
	Comment string `json:"comment"`
}

type updateReviewRequest struct {
	Rating  int    `json:"rating" binding:"min=1,max=5"`
	Title   string `json:"title"`
	Comment string `json:"comment"`
}

type createMaterialRequest struct {
	Title    string `json:"title" binding:"required"`
	FileURL  string `json:"file_url" binding:"required"`
	FileType string `json:"file_type" binding:"required"`
	FileSize int64  `json:"file_size"`
}

type updateProgressRequest struct {
	Completed bool `json:"completed" binding:"required"`
}

// -------- Helper functions --------

func getUserID(c *gin.Context) (uuid.UUID, bool) {
	val, exists := c.Get("userID")
	if !exists {
		return uuid.Nil, false
	}
	id, ok := val.(uuid.UUID)
	return id, ok
}

func parseUUIDParam(c *gin.Context, param string) (uuid.UUID, error) {
	idStr := c.Param(param)
	return uuid.Parse(idStr)
}

func paginate(c *gin.Context) (int, int) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "10"))
	if page < 1 {
		page = 1
	}
	if limit < 1 || limit > 100 {
		limit = 10
	}
	offset := (page - 1) * limit
	return offset, limit
}

// -------- Course handlers --------

// CreateCourse godoc
// @Summary      Create a new course
// @Description  Create a course. Requires educator authenticated and associated with the institution.
// @Tags         courses
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        request body createCourseRequest true "Course creation payload"
// @Success      201 {object} response.Response{data=domain.Course}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /courses [post]
func (h *Handler) CreateCourse(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	var req createCourseRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	input := service.CreateCourseInput{
		Title:            req.Title,
		Slug:             req.Slug,
		Description:      req.Description,
		ShortDescription: req.ShortDescription,
		CategoryID:       req.CategoryID,
		InstitutionID:    req.InstitutionID,
		ProviderType:     req.ProviderType,
		SkillsStage:      req.SkillsStage,
		LearningObjectives: req.LearningObjectives,
		Price:            req.Price,
		Currency:         req.Currency,
		Level:            req.Level,
	}

	course, err := h.service.CreateCourse(c.Request.Context(), userID, input)
	if err != nil {
		if errors.Is(err, service.ErrEducatorNotInInstitution) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		if errors.Is(err, service.ErrDuplicateSlug) {
			response.Error(c, http.StatusConflict, "Course slug is already in use", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidProviderType) || errors.Is(err, service.ErrInvalidSkillsStage) || errors.Is(err, service.ErrInvalidLearningObjectives) {
			response.Error(c, http.StatusBadRequest, "Invalid course data", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to create course", err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Course created successfully", course)
}

// GetCourse godoc
// @Summary      Get a course by ID
// @Description  Get course details. Draft/archived courses only visible to the educator.
// @Tags         courses
// @Accept       json
// @Produce      json
// @Param        id path string true "Course UUID"
// @Success      200 {object} response.Response{data=domain.Course}
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /courses/{id} [get]
func (h *Handler) GetCourse(c *gin.Context) {
	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	var userID uuid.UUID
	if val, exists := c.Get("userID"); exists {
		if id, ok := val.(uuid.UUID); ok {
			userID = id
		}
	}

	course, err := h.service.GetCourse(c.Request.Context(), courseID, userID)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve course", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Course retrieved successfully", course)
}

func (h *Handler) UpdateCourse(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	var req updateCourseRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	input := service.UpdateCourseInput{
		Title:              req.Title,
		Slug:               req.Slug,
		Description:        req.Description,
		ShortDescription:   req.ShortDescription,
		CategoryID:         req.CategoryID,
		SkillsStage:        req.SkillsStage,
		LearningObjectives: req.LearningObjectives,
		Price:              req.Price,
		Currency:           req.Currency,
		Level:              req.Level,
	}

	course, err := h.service.UpdateCourse(c.Request.Context(), userID, courseID, input)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidStatusTransition) {
			response.Error(c, http.StatusBadRequest, "Course cannot be edited in its current status", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to update course", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Course updated successfully", course)
}

// PublishCourse is intentionally UNROUTED: it is not registered in router.go
// nor in RegisterAuthenticatedRoutes, because it would let an educator
// publish any draft bypassing institution and platform review. The only
// publish path is the platform-admin ApproveCourse (pending_review ->
// published). This handler is kept so the service validation behaviour stays
// testable; do not re-register it without a review-gate redesign.
func (h *Handler) PublishCourse(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	course, err := h.service.PublishCourse(c.Request.Context(), userID, courseID)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		// Check for structured validation error
		var validationErr *service.PublishValidationError
		if errors.As(err, &validationErr) {
			response.ValidationError(c, validationErr)
			return
		}
		if errors.Is(err, service.ErrPublishValidation) {
			response.Error(c, http.StatusBadRequest, "Publish validation failed", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to publish course", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Course published successfully", course)
}

func (h *Handler) ArchiveCourse(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	if err := h.service.ArchiveCourse(c.Request.Context(), userID, courseID); err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to archive course", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Course archived successfully", nil)
}

// DeleteCourse godoc
// @Summary      Delete a course
// @Description  Soft-delete a draft, revision_required or rejected course with zero enrollments. Educator owner or institution representative of the course's institution. Awaiting-review courses must be withdrawn first; published or enrolled courses must be archived, not deleted.
// @Tags         courses
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "Course UUID"
// @Success      200 {object} response.Response
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /courses/{id} [delete]
func (h *Handler) DeleteCourse(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	if err := h.service.SoftDeleteCourse(c.Request.Context(), userID, courseID); err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrCourseMustBeWithdrawn) {
			response.Error(c, http.StatusBadRequest, "Course must be withdrawn from review first", err.Error())
			return
		}
		if errors.Is(err, service.ErrCourseMustBeArchived) {
			response.Error(c, http.StatusBadRequest, "Course must be archived, not deleted", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidStatusTransition) {
			response.Error(c, http.StatusBadRequest, "Course cannot be deleted in its current status", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to delete course", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Course deleted successfully", nil)
}

// WithdrawCourse godoc
// @Summary      Withdraw a course from review
// @Description  Return an awaiting-review (inst_pending_review or pending_review) course to draft. Educator owner only.
// @Tags         courses
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "Course UUID"
// @Success      200 {object} response.Response{data=domain.Course}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /courses/{id}/withdraw [post]
func (h *Handler) WithdrawCourse(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	course, err := h.service.WithdrawCourse(c.Request.Context(), userID, courseID)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidStatusTransition) {
			response.Error(c, http.StatusBadRequest, "Course is not awaiting review", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to withdraw course", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Course withdrawn successfully", course)
}

// ListCourseReviewHistory godoc
// @Summary      List a course's review history
// @Description  Append-only history of every status transition for a course, oldest first. Educator owner, institution representative of the course's institution, or platform admin only.
// @Tags         courses
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "Course UUID"
// @Success      200 {object} response.Response{data=[]domain.CourseReviewHistory}
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /courses/{id}/review-history [get]
func (h *Handler) ListCourseReviewHistory(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	history, err := h.service.GetCourseReviewHistory(c.Request.Context(), courseID, userID)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrUnauthorized) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to list review history", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Review history retrieved successfully", history)
}

// -------- Module handlers --------

func (h *Handler) CreateCourseModule(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	var req createModuleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	input := service.CreateModuleInput{
		Title:       req.Title,
		Description: req.Description,
		OrderIndex:  req.OrderIndex,
	}

	module, err := h.service.CreateCourseModule(c.Request.Context(), userID, courseID, input)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) || errors.Is(err, service.ErrLessonNotFound) {
			response.Error(c, http.StatusNotFound, "Not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidStatusTransition) {
			response.Error(c, http.StatusBadRequest, "Course cannot be edited in its current status", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to create module", err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Module created successfully", module)
}

func (h *Handler) UpdateCourseModule(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	moduleID, err := parseUUIDParam(c, "moduleId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid module ID", "moduleId must be a valid UUID")
		return
	}

	var req updateModuleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	input := service.UpdateModuleInput{
		Title:       req.Title,
		Description: req.Description,
		OrderIndex:  req.OrderIndex,
	}

	module, err := h.service.UpdateCourseModule(c.Request.Context(), userID, moduleID, input)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) || errors.Is(err, service.ErrLessonNotFound) {
			response.Error(c, http.StatusNotFound, "Not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidStatusTransition) {
			response.Error(c, http.StatusBadRequest, "Course cannot be edited in its current status", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to update module", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Module updated successfully", module)
}

func (h *Handler) DeleteCourseModule(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	moduleID, err := parseUUIDParam(c, "moduleId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid module ID", "moduleId must be a valid UUID")
		return
	}

	if err := h.service.DeleteCourseModule(c.Request.Context(), userID, moduleID); err != nil {
		if errors.Is(err, service.ErrCourseNotFound) || errors.Is(err, service.ErrLessonNotFound) {
			response.Error(c, http.StatusNotFound, "Not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidStatusTransition) {
			response.Error(c, http.StatusBadRequest, "Course cannot be edited in its current status", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to delete module", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Module deleted successfully", nil)
}

// -------- Lesson handlers --------

func (h *Handler) CreateLesson(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	moduleID, err := parseUUIDParam(c, "moduleId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid module ID", "moduleId must be a valid UUID")
		return
	}

	var req createLessonRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	input := service.CreateLessonInput{
		Title:       req.Title,
		Content:     req.Content,
		VideoURL:    req.VideoURL,
		DurationMin: req.DurationMin,
		OrderIndex:  req.OrderIndex,
		IsPreview:   req.IsPreview,
	}

	lesson, err := h.service.CreateLesson(c.Request.Context(), userID, moduleID, input)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) || errors.Is(err, service.ErrLessonNotFound) {
			response.Error(c, http.StatusNotFound, "Not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidStatusTransition) {
			response.Error(c, http.StatusBadRequest, "Course cannot be edited in its current status", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to create lesson", err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Lesson created successfully", lesson)
}

func (h *Handler) UpdateLesson(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	lessonID, err := parseUUIDParam(c, "lessonId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid lesson ID", "lessonId must be a valid UUID")
		return
	}

	var req updateLessonRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	input := service.UpdateLessonInput{
		Title:      req.Title,
		Content:    req.Content,
		VideoURL:   req.VideoURL,
		OrderIndex: 0,
		IsPreview:  req.IsPreview,
	}
	if req.DurationMin != nil {
		d := *req.DurationMin
		input.DurationMin = d
	}
	if req.OrderIndex != nil {
		input.OrderIndex = *req.OrderIndex
	}

	lesson, err := h.service.UpdateLesson(c.Request.Context(), userID, lessonID, input)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) || errors.Is(err, service.ErrLessonNotFound) {
			response.Error(c, http.StatusNotFound, "Not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidStatusTransition) {
			response.Error(c, http.StatusBadRequest, "Course cannot be edited in its current status", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to update lesson", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Lesson updated successfully", lesson)
}

func (h *Handler) DeleteLesson(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	lessonID, err := parseUUIDParam(c, "lessonId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid lesson ID", "lessonId must be a valid UUID")
		return
	}

	if err := h.service.DeleteLesson(c.Request.Context(), userID, lessonID); err != nil {
		if errors.Is(err, service.ErrCourseNotFound) || errors.Is(err, service.ErrLessonNotFound) {
			response.Error(c, http.StatusNotFound, "Not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidStatusTransition) {
			response.Error(c, http.StatusBadRequest, "Course cannot be edited in its current status", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to delete lesson", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Lesson deleted successfully", nil)
}

func (h *Handler) GetLesson(c *gin.Context) {
	lessonID, err := parseUUIDParam(c, "lessonId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid lesson ID", "lessonId must be a valid UUID")
		return
	}

	var userID uuid.UUID
	var enrollmentID *uuid.UUID
	if val, exists := c.Get("userID"); exists {
		if id, ok := val.(uuid.UUID); ok {
			userID = id
		}
	}
	// enrollmentID is optional for GetLesson

	lesson, err := h.service.GetLesson(c.Request.Context(), lessonID, userID, enrollmentID)
	if err != nil {
		if errors.Is(err, service.ErrLessonNotFound) {
			response.Error(c, http.StatusNotFound, "Lesson not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrUnauthorizedContentAccess) {
			response.Error(c, http.StatusForbidden, "Access denied", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve lesson", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Lesson retrieved successfully", lesson)
}

// -------- List handlers --------

// parseCourseListFilters reads the public list query parameters into the
// filter map the service/repository understand. Unknown or invalid values
// are ignored (never an error): the catalogue must stay browsable even
// with a mistyped query string, and the repository only applies generic
// equality filters for these keys, so an allowlist is all the validation
// needed here. access_type is already supported by the handler and the
// repository; skills_stage and provider_type were added for the Explore
// Courses filters (age range = Skills stage, provider type).
func parseCourseListFilters(c *gin.Context) map[string]interface{} {
	filters := map[string]interface{}{}

	if status := c.Query("status"); status != "" {
		filters["status"] = status
	}
	if educatorIDStr := c.Query("educator_id"); educatorIDStr != "" {
		if _, err := uuid.Parse(educatorIDStr); err == nil {
			filters["educator_id"] = educatorIDStr
		}
	}
	if institutionIDStr := c.Query("institution_id"); institutionIDStr != "" {
		if _, err := uuid.Parse(institutionIDStr); err == nil {
			filters["institution_id"] = institutionIDStr
		}
	}
	if categoryIDStr := c.Query("category_id"); categoryIDStr != "" {
		if _, err := uuid.Parse(categoryIDStr); err == nil {
			filters["category_id"] = categoryIDStr
		}
	}
	if search := c.Query("search"); search != "" {
		filters["search"] = search
	}
	if accessType := c.Query("access_type"); accessType != "" {
		filters["access_type"] = accessType
	}
	if stage := c.Query("skills_stage"); stage != "" {
		switch stage {
		case domain.SkillsStage1, domain.SkillsStage2, domain.SkillsStage3, domain.SkillsStage4:
			filters["skills_stage"] = stage
		}
	}
	if providerType := c.Query("provider_type"); providerType != "" {
		switch providerType {
		case domain.ProviderTypeInstitution, domain.ProviderTypeIndependent:
			filters["provider_type"] = providerType
		}
	}

	return filters
}

func (h *Handler) ListCourses(c *gin.Context) {
	offset, limit := paginate(c)

	var userID uuid.UUID
	isAuthenticated := false
	if val, exists := c.Get("userID"); exists {
		if id, ok := val.(uuid.UUID); ok {
			userID = id
			isAuthenticated = true
		}
	}

	filters := parseCourseListFilters(c)

	courses, total, err := h.service.ListCourses(c.Request.Context(), userID, isAuthenticated, offset, limit, filters)
	if err != nil {
		switch {
		case errors.Is(err, service.ErrEducatorNotInInstitution):
			response.Error(c, http.StatusForbidden, "Unauthorized access", err.Error())
			return
		case errors.Is(err, service.ErrUnauthorized):
			response.Error(c, http.StatusForbidden, "Unauthorized access", err.Error())
			return
		default:
			response.Error(c, http.StatusInternalServerError, "Failed to list courses", err.Error())
			return
		}
	}

	response.Success(c, http.StatusOK, "Courses retrieved successfully", gin.H{
		"courses": courses,
		"total":   total,
		"offset":  offset,
		"limit":   limit,
	})
}

func (h *Handler) ListCourseModules(c *gin.Context) {
	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	// Optional auth: the route is public (AuthenticateOptional), but an
	// unpublished course's modules are only listed for its preview
	// audience (owner, platform admin, own-institution rep) — see
	// service.ListCourseModules.
	var userID uuid.UUID
	if val, exists := c.Get("userID"); exists {
		if id, ok := val.(uuid.UUID); ok {
			userID = id
		}
	}

	modules, err := h.service.ListCourseModules(c.Request.Context(), courseID, userID)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to list modules", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Modules retrieved successfully", modules)
}

func (h *Handler) ListLessons(c *gin.Context) {
	moduleID, err := parseUUIDParam(c, "moduleId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid module ID", "moduleId must be a valid UUID")
		return
	}

	var userID uuid.UUID
	if val, exists := c.Get("userID"); exists {
		if id, ok := val.(uuid.UUID); ok {
			userID = id
		}
	}

	lessons, err := h.service.ListLessons(c.Request.Context(), moduleID, userID, nil)
	if err != nil {
		if errors.Is(err, service.ErrLessonNotFound) {
			response.Error(c, http.StatusNotFound, "Module not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrUnauthorizedContentAccess) {
			response.Error(c, http.StatusForbidden, "Access denied", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to list lessons", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Lessons retrieved successfully", lessons)
}

func (h *Handler) ListCourseReviews(c *gin.Context) {
	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	reviews, err := h.service.ListReviews(c.Request.Context(), courseID)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to list reviews", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Reviews retrieved successfully", reviews)
}

func (h *Handler) ListCourseMaterials(c *gin.Context) {
	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	var userID uuid.UUID
	if val, exists := c.Get("userID"); exists {
		if id, ok := val.(uuid.UUID); ok {
			userID = id
		}
	}

	materials, err := h.service.ListCourseMaterials(c.Request.Context(), courseID, userID)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to list materials", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Materials retrieved successfully", materials)
}

func (h *Handler) ListLessonMaterials(c *gin.Context) {
	lessonID, err := parseUUIDParam(c, "lessonId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid lesson ID", "lessonId must be a valid UUID")
		return
	}

	var userID uuid.UUID
	if val, exists := c.Get("userID"); exists {
		if id, ok := val.(uuid.UUID); ok {
			userID = id
		}
	}

	materials, err := h.service.ListLessonMaterials(c.Request.Context(), lessonID, userID)
	if err != nil {
		if errors.Is(err, service.ErrLessonNotFound) {
			response.Error(c, http.StatusNotFound, "Lesson not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to list lesson materials", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Lesson materials retrieved successfully", materials)
}

// -------- Enrollment handlers --------

func (h *Handler) EnrollInCourse(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	enrollment, err := h.service.EnrollInCourse(c.Request.Context(), userID, courseID)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrCourseNotPublished) {
			response.Error(c, http.StatusBadRequest, "Course not published", err.Error())
			return
		}
		if errors.Is(err, service.ErrAlreadyActivelyEnrolled) || errors.Is(err, service.ErrDuplicateEnrollment) {
			response.Error(c, http.StatusConflict, "Already actively enrolled", err.Error())
			return
		}
		if errors.Is(err, service.ErrPaymentNotAvailable) {
			response.Error(c, http.StatusPaymentRequired, "Payment not available", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to enroll", err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Enrolled successfully", enrollment)
}

func (h *Handler) ListEnrollments(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	enrollments, err := h.service.ListEnrollments(c.Request.Context(), userID)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to list enrollments", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Enrollments retrieved successfully", enrollments)
}

// ListCourseStudents returns the enrolled learners of a course for its
// owner (the educator, or an institution representative of the course's
// institution). Authorization is enforced in the service.
func (h *Handler) ListCourseStudents(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	students, err := h.service.ListCourseStudents(c.Request.Context(), courseID, userID)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrUnauthorized) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to list course students", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Course students retrieved successfully", students)
}

// ListEnrollmentProgress returns the signed-in learner's enrollments with
// course titles and lesson counts for the My Progress page.
func (h *Handler) ListEnrollmentProgress(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	progress, err := h.service.ListEnrollmentProgress(c.Request.Context(), userID)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to list enrollment progress", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Enrollment progress retrieved successfully", progress)
}

// ListMyReviews returns the signed-in learner's own course reviews with
// course titles, newest first.
func (h *Handler) ListMyReviews(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	reviews, err := h.service.ListMyReviews(c.Request.Context(), userID)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to list your reviews", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Your reviews retrieved successfully", reviews)
}

func (h *Handler) GetEnrollment(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	enrollmentID, err := parseUUIDParam(c, "enrollmentId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid enrollment ID", "enrollmentId must be a valid UUID")
		return
	}

	enrollment, err := h.service.GetEnrollment(c.Request.Context(), enrollmentID, userID)
	if err != nil {
		if errors.Is(err, service.ErrNotEnrolled) {
			response.Error(c, http.StatusNotFound, "Enrollment not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve enrollment", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Enrollment retrieved successfully", enrollment)
}

// -------- Lesson progress handlers --------

func (h *Handler) UpdateLessonProgress(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	enrollmentID, err := parseUUIDParam(c, "enrollmentId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid enrollment ID", "enrollmentId must be a valid UUID")
		return
	}

	lessonID, err := parseUUIDParam(c, "lessonId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid lesson ID", "lessonId must be a valid UUID")
		return
	}

	var req updateProgressRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	progress, err := h.service.UpdateLessonProgress(c.Request.Context(), userID, enrollmentID, lessonID, req.Completed)
	if err != nil {
		if errors.Is(err, service.ErrNotEnrolled) {
			response.Error(c, http.StatusForbidden, "Not enrolled", err.Error())
			return
		}
		if errors.Is(err, service.ErrLessonNotFound) {
			response.Error(c, http.StatusNotFound, "Lesson not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrEnrollmentMismatch) {
			response.Error(c, http.StatusBadRequest, "Enrollment mismatch", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to update progress", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Progress updated successfully", progress)
}

func (h *Handler) GetLessonProgress(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	enrollmentID, err := parseUUIDParam(c, "enrollmentId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid enrollment ID", "enrollmentId must be a valid UUID")
		return
	}

	lessonID, err := parseUUIDParam(c, "lessonId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid lesson ID", "lessonId must be a valid UUID")
		return
	}

	progress, err := h.service.GetLessonProgress(c.Request.Context(), userID, enrollmentID, lessonID)
	if err != nil {
		if errors.Is(err, service.ErrNotEnrolled) {
			response.Error(c, http.StatusForbidden, "Not enrolled", err.Error())
			return
		}
		if errors.Is(err, service.ErrLessonNotFound) {
			response.Error(c, http.StatusNotFound, "Lesson not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve progress", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Progress retrieved successfully", progress)
}

// -------- Certificate handlers --------

func (h *Handler) IssueCertificate(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	enrollmentID, err := parseUUIDParam(c, "enrollmentId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid enrollment ID", "enrollmentId must be a valid UUID")
		return
	}

	cert, err := h.service.IssueCertificate(c.Request.Context(), userID, enrollmentID)
	if err != nil {
		if errors.Is(err, service.ErrNotEnrolled) {
			response.Error(c, http.StatusForbidden, "Not enrolled", err.Error())
			return
		}
		if errors.Is(err, service.ErrCertificateAlreadyIssued) {
			response.Error(c, http.StatusConflict, "Certificate already issued or enrollment not completed", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to issue certificate", err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Certificate issued successfully", cert)
}

func (h *Handler) GetCertificate(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	enrollmentID, err := parseUUIDParam(c, "enrollmentId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid enrollment ID", "enrollmentId must be a valid UUID")
		return
	}

	cert, err := h.service.GetCertificate(c.Request.Context(), userID, enrollmentID)
	if err != nil {
		if errors.Is(err, service.ErrNotEnrolled) {
			response.Error(c, http.StatusForbidden, "Not enrolled", err.Error())
			return
		}
		if errors.Is(err, service.ErrCertificateAlreadyIssued) {
			response.Error(c, http.StatusNotFound, "Certificate not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve certificate", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Certificate retrieved successfully", cert)
}

// -------- Review handlers --------

func (h *Handler) CreateReview(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	var req createReviewRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	input := service.CreateReviewInput{
		Rating:  req.Rating,
		Title:   req.Title,
		Comment: req.Comment,
	}

	review, err := h.service.CreateReview(c.Request.Context(), userID, courseID, input)
	if err != nil {
		if errors.Is(err, service.ErrNotEnrolled) {
			response.Error(c, http.StatusForbidden, "Not enrolled", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidReviewRating) {
			response.Error(c, http.StatusBadRequest, "Invalid rating", err.Error())
			return
		}
		if errors.Is(err, service.ErrDuplicateReview) {
			response.Error(c, http.StatusConflict, "Duplicate review", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to create review", err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Review created successfully", review)
}

func (h *Handler) UpdateReview(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	reviewID, err := parseUUIDParam(c, "reviewId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid review ID", "reviewId must be a valid UUID")
		return
	}

	var req updateReviewRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	input := service.UpdateReviewInput{
		Rating:  req.Rating,
		Title:   req.Title,
		Comment: req.Comment,
	}

	review, err := h.service.UpdateReview(c.Request.Context(), userID, reviewID, input)
	if err != nil {
		if errors.Is(err, service.ErrDuplicateReview) {
			response.Error(c, http.StatusNotFound, "Review not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidReviewRating) {
			response.Error(c, http.StatusBadRequest, "Invalid rating", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to update review", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Review updated successfully", review)
}

// -------- Material handlers --------

func (h *Handler) CreateCourseMaterial(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	var req createMaterialRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	input := service.CreateMaterialInput{
		Title:    req.Title,
		FileURL:  req.FileURL,
		FileType: req.FileType,
		FileSize: req.FileSize,
	}

	material, err := h.service.CreateCourseMaterial(c.Request.Context(), userID, courseID, input)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidFileType) || errors.Is(err, service.ErrInvalidFileSize) {
			response.Error(c, http.StatusBadRequest, "Invalid material", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidStatusTransition) {
			response.Error(c, http.StatusBadRequest, "Course cannot be edited in its current status", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to create material", err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Material created successfully", material)
}

func (h *Handler) DeleteCourseMaterial(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	materialID, err := parseUUIDParam(c, "materialId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid material ID", "materialId must be a valid UUID")
		return
	}

	if err := h.service.DeleteCourseMaterial(c.Request.Context(), userID, materialID); err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidStatusTransition) {
			response.Error(c, http.StatusBadRequest, "Course cannot be edited in its current status", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to delete material", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Material deleted successfully", nil)
}

func (h *Handler) CreateLessonMaterial(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	lessonID, err := parseUUIDParam(c, "lessonId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid lesson ID", "lessonId must be a valid UUID")
		return
	}

	var req createMaterialRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	input := service.CreateMaterialInput{
		Title:    req.Title,
		FileURL:  req.FileURL,
		FileType: req.FileType,
		FileSize: req.FileSize,
	}

	material, err := h.service.CreateLessonMaterial(c.Request.Context(), userID, lessonID, input)
	if err != nil {
		if errors.Is(err, service.ErrLessonNotFound) {
			response.Error(c, http.StatusNotFound, "Lesson not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidFileType) || errors.Is(err, service.ErrInvalidFileSize) {
			response.Error(c, http.StatusBadRequest, "Invalid material", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidStatusTransition) {
			response.Error(c, http.StatusBadRequest, "Course cannot be edited in its current status", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to create material", err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Material created successfully", material)
}

func (h *Handler) DeleteLessonMaterial(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	materialID, err := parseUUIDParam(c, "materialId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid material ID", "materialId must be a valid UUID")
		return
	}

	if err := h.service.DeleteLessonMaterial(c.Request.Context(), userID, materialID); err != nil {
		if errors.Is(err, service.ErrLessonNotFound) {
			response.Error(c, http.StatusNotFound, "Not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidStatusTransition) {
			response.Error(c, http.StatusBadRequest, "Course cannot be edited in its current status", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to delete material", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Material deleted successfully", nil)
}


// -------- Upload / version / enrollment-withdrawal handlers (P2–P4) --------

// readUploadFile reads the multipart "file" field, enforcing a size cap.
// The service re-validates size and sniffs the MIME type server-side.
func readUploadFile(c *gin.Context, maxBytes int64) (service.UploadFileInput, error) {
	fileHeader, err := c.FormFile("file")
	if err != nil {
		return service.UploadFileInput{}, err
	}
	if fileHeader.Size <= 0 || fileHeader.Size > maxBytes {
		return service.UploadFileInput{}, service.ErrInvalidUpload
	}
	f, err := fileHeader.Open()
	if err != nil {
		return service.UploadFileInput{}, err
	}
	defer f.Close()
	data, err := io.ReadAll(io.LimitReader(f, maxBytes+1))
	if err != nil {
		return service.UploadFileInput{}, err
	}
	if int64(len(data)) > maxBytes {
		return service.UploadFileInput{}, service.ErrInvalidUpload
	}
	return service.UploadFileInput{FileName: fileHeader.Filename, Data: data, ContentType: fileHeader.Header.Get("Content-Type")}, nil
}

func mapUploadError(c *gin.Context, err error, action string) {
	switch {
	case errors.Is(err, service.ErrCourseNotFound):
		response.Error(c, http.StatusNotFound, "Course not found", err.Error())
	case errors.Is(err, service.ErrLessonNotFound):
		response.Error(c, http.StatusNotFound, "Lesson not found", err.Error())
	case errors.Is(err, service.ErrInvalidFileType), errors.Is(err, service.ErrInvalidUpload):
		response.Error(c, http.StatusBadRequest, "Invalid upload", err.Error())
	case errors.Is(err, service.ErrInvalidStatusTransition):
		response.Error(c, http.StatusBadRequest, "Course cannot be edited in its current status", err.Error())
	case errors.Is(err, service.ErrStorageNotConfigured):
		response.Error(c, http.StatusServiceUnavailable, "Object storage is not configured", err.Error())
	default:
		response.Error(c, http.StatusInternalServerError, action, err.Error())
	}
}

// UploadCourseMaterialFile godoc
// @Summary      Upload a course material file
// @Description  Stores the file in the object store (LocalDisk/MinIO) and creates a course material with its metadata. 50 MB max, MIME allowlist enforced server-side.
// @Tags         courses
// @Accept       multipart/form-data
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "Course UUID"
// @Param        file formData file true "File to upload"
// @Success      201 {object} response.Response{data=domain.CourseMaterial}
// @Router       /courses/{id}/materials/upload [post]
func (h *Handler) UploadCourseMaterialFile(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}
	input, err := readUploadFile(c, service.MaxMaterialFileSize)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid upload", err.Error())
		return
	}
	material, err := h.service.UploadCourseMaterialFile(c.Request.Context(), userID, courseID, input)
	if err != nil {
		mapUploadError(c, err, "Failed to upload material")
		return
	}
	response.Success(c, http.StatusCreated, "Material uploaded successfully", material)
}

// UploadLessonMaterialFile godoc
// @Summary      Upload a lesson material file
// @Description  Stores the file in the object store and creates a lesson material with its metadata. 50 MB max, MIME allowlist enforced server-side.
// @Tags         courses
// @Accept       multipart/form-data
// @Produce      json
// @Security     BearerAuth
// @Param        lessonId path string true "Lesson UUID"
// @Param        file formData file true "File to upload"
// @Success      201 {object} response.Response{data=domain.LessonMaterial}
// @Router       /courses/{id}/modules/{moduleId}/lessons/{lessonId}/materials/upload [post]
func (h *Handler) UploadLessonMaterialFile(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	lessonID, err := parseUUIDParam(c, "lessonId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid lesson ID", "lessonId must be a valid UUID")
		return
	}
	input, err := readUploadFile(c, service.MaxMaterialFileSize)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid upload", err.Error())
		return
	}
	material, err := h.service.UploadLessonMaterialFile(c.Request.Context(), userID, lessonID, input)
	if err != nil {
		mapUploadError(c, err, "Failed to upload material")
		return
	}
	response.Success(c, http.StatusCreated, "Material uploaded successfully", material)
}

// UploadCourseCover godoc
// @Summary      Upload a course cover image
// @Description  Stores a cover image (JPEG/PNG/WebP, max 5 MB) and replaces any previous cover object.
// @Tags         courses
// @Accept       multipart/form-data
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "Course UUID"
// @Param        file formData file true "Cover image"
// @Success      200 {object} response.Response{data=domain.Course}
// @Router       /courses/{id}/cover [post]
func (h *Handler) UploadCourseCover(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}
	input, err := readUploadFile(c, service.MaxCoverFileSize)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid upload", err.Error())
		return
	}
	course, err := h.service.UploadCourseCover(c.Request.Context(), userID, courseID, input)
	if err != nil {
		mapUploadError(c, err, "Failed to upload cover image")
		return
	}
	response.Success(c, http.StatusOK, "Cover image uploaded successfully", course)
}

// GetCourseCover godoc
// @Summary      Get a course cover image
// @Description  Streams the uploaded cover image. Published course covers are public; unpublished course covers require the educator owner, a platform admin, or an institution representative of the course's institution. Courses without an uploaded cover return 404 so clients keep their fallback artwork.
// @Tags         courses
// @Produce      image/jpeg,image/png,image/webp
// @Param        id path string true "Course UUID"
// @Success      200 {file} file
// @Failure      404 {object} response.Response
// @Router       /courses/{id}/cover [get]
func (h *Handler) GetCourseCover(c *gin.Context) {
	// Optional auth: anonymous callers may fetch a published course's
	// cover; the service applies the unpublished-inspection rule when
	// the course is not published.
	userID, _ := getUserID(c)
	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}
	cover, err := h.service.GetCourseCover(c.Request.Context(), userID, courseID)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course cover not found", "this course has no uploaded cover image")
			return
		}
		if errors.Is(err, service.ErrStorageNotConfigured) {
			response.Error(c, http.StatusServiceUnavailable, "Object storage is not configured", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve course cover", err.Error())
		return
	}
	defer cover.Reader.Close()

	if cover.Checksum != "" {
		etag := `"` + cover.Checksum + `"`
		c.Header("ETag", etag)
		if match := c.GetHeader("If-None-Match"); match == etag || match == "*" {
			c.Status(http.StatusNotModified)
			return
		}
	}
	if cover.Published {
		// thumbnail_url carries a checksum version (?v=...), so a
		// replaced cover is a new URL and this response may be cached
		// immutably. Without a checksum version, cache briefly and
		// revalidate against the ETag.
		if c.Query("v") != "" {
			c.Header("Cache-Control", "public, max-age=31536000, immutable")
		} else {
			c.Header("Cache-Control", "public, max-age=3600, must-revalidate")
		}
	} else {
		// An unpublished cover is authorized content: shared caches
		// must never store it, and the educator may replace it while
		// editing.
		c.Header("Cache-Control", "private, no-store")
	}
	c.Header("Content-Type", cover.ContentType)
	c.Header("Content-Disposition", "inline")
	c.Header("X-Content-Type-Options", "nosniff")
	if cover.FileSize > 0 {
		c.Header("Content-Length", strconv.FormatInt(cover.FileSize, 10))
	}
	c.Status(http.StatusOK)
	if _, copyErr := io.Copy(c.Writer, cover.Reader); copyErr != nil {
		// The status and headers are already sent; nothing useful can
		// be reported to the client beyond the truncated body, which
		// the image element treats as a load failure (fallback art).
		return
	}
}

// ListCourseVersions lists a course's versions (P3). Published courses are
// public; unpublished courses use the same inspect audience as GetCourse.
func (h *Handler) ListCourseVersions(c *gin.Context) {
	userID, _ := getUserID(c)
	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}
	versions, err := h.service.ListCourseVersions(c.Request.Context(), courseID, userID)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to list course versions", err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Course versions retrieved successfully", versions)
}

// GetCourseVersion returns one version of a course (P3).
func (h *Handler) GetCourseVersion(c *gin.Context) {
	userID, _ := getUserID(c)
	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}
	versionID, err := parseUUIDParam(c, "versionId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid version ID", "versionId must be a valid UUID")
		return
	}
	version, err := h.service.GetCourseVersion(c.Request.Context(), courseID, versionID, userID)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) || errors.Is(err, service.ErrVersionNotFound) {
			response.Error(c, http.StatusNotFound, "Course version not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve course version", err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Course version retrieved successfully", version)
}

// CreateNewDraftVersion clones the published (or rejected) version into a
// new draft version (P3). The source version is never modified.
func (h *Handler) CreateNewDraftVersion(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}
	version, err := h.service.CreateNewDraftVersion(c.Request.Context(), userID, courseID)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidStatusTransition) || errors.Is(err, service.ErrNoVersionToClone) {
			response.Error(c, http.StatusBadRequest, "Cannot create a new draft version", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to create draft version", err.Error())
		return
	}
	response.Success(c, http.StatusCreated, "Draft version created successfully", version)
}

// WithdrawEnrollment withdraws the caller's own active enrollment (P4),
// freeing the single-active-enrollment slot.
func (h *Handler) WithdrawEnrollment(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	enrollmentID, err := parseUUIDParam(c, "enrollmentId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid enrollment ID", "enrollmentId must be a valid UUID")
		return
	}
	enrollment, err := h.service.WithdrawEnrollment(c.Request.Context(), userID, enrollmentID)
	if err != nil {
		if errors.Is(err, service.ErrNotEnrolled) {
			response.Error(c, http.StatusNotFound, "Enrollment not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrEnrollmentNotActive) {
			response.Error(c, http.StatusBadRequest, "Enrollment is not active", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to withdraw enrollment", err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Enrollment withdrawn successfully", enrollment)
}

// ListDuplicateActiveEnrollments returns the pre-000026 duplicate report
// (admin only). See backend/db/migrations/000026_duplicate_active_enrollments_report.sql.
func (h *Handler) ListDuplicateActiveEnrollments(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	dups, err := h.service.ListDuplicateActiveEnrollments(c.Request.Context(), userID)
	if err != nil {
		if errors.Is(err, service.ErrUnauthorized) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to list duplicate enrollments", err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Duplicate active enrollments retrieved successfully", dups)
}

// CleanupOrphanUploads runs the orphan-upload sweeper (admin only): pending
// uploads older than 24h are deleted together with their objects.
func (h *Handler) CleanupOrphanUploads(c *gin.Context) {
	removed, err := h.service.CleanupOrphanUploads(c.Request.Context())
	if err != nil {
		if errors.Is(err, service.ErrStorageNotConfigured) {
			response.Error(c, http.StatusServiceUnavailable, "Object storage is not configured", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to clean up orphan uploads", err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Orphan upload cleanup completed", map[string]int{"removed": removed})
}

// ServePrivateFile serves files from the private uploads directory with authentication and authorization.
// Only accessible to users who have access to the course content (enrolled, educator, or admin).
// Expected file path format: courses/{courseId}/materials/{materialId} or courses/{courseId}/lessons/{lessonId}/materials/{materialId}
func (h *Handler) ServePrivateFile(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	// Get the file path from the URL parameter
	filePath := c.Param("filepath")
	if filePath == "" {
		response.Error(c, http.StatusBadRequest, "File path required", "filepath parameter is empty")
		return
	}

	// Clean the path to prevent directory traversal. Gin's wildcard
	// param carries a leading slash ("/courses/..."), so strip it first:
	// without this, filepath.IsAbs rejects every routed request and no
	// private file can ever be served.
	filePath = strings.TrimPrefix(filepath.Clean(filePath), "/")
	if filepath.IsAbs(filePath) || filepath.VolumeName(filePath) != "" {
		response.Error(c, http.StatusBadRequest, "Invalid file path", "filepath must be relative")
		return
	}

	// Parse the file path to extract course ID for authorization
	// Expected format: courses/{courseId}/...
	pathParts := strings.Split(filePath, "/")
	if len(pathParts) < 2 || pathParts[0] != "courses" {
		response.Error(c, http.StatusBadRequest, "Invalid file path format", "path must start with courses/{courseId}/")
		return
	}

	courseIDStr := pathParts[1]
	courseID, err := uuid.Parse(courseIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "course ID must be a valid UUID")
		return
	}

	// Check if user has access to this course content
	canView, err := h.service.CanViewCourseContent(c.Request.Context(), userID, courseID)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to check course access", err.Error())
		return
	}
	if !canView {
		// Check if this is preview content (lessons with is_preview=true)
		// For materials, we need to check the associated lesson/course
		isPreview, err := h.service.IsPreviewContent(c.Request.Context(), filePath)
		if err != nil {
			response.Error(c, http.StatusInternalServerError, "Failed to check preview status", err.Error())
			return
		}
		if !isPreview {
			response.Error(c, http.StatusForbidden, "Access denied", "you don't have access to this course content")
			return
		}
	}

	// Ensure the file is within the private uploads directory
	privateDir := "./uploads/private"
	fullPath := filepath.Join(privateDir, filePath)

	// Verify the file exists and is within the private directory
	absPrivateDir, err := filepath.Abs(privateDir)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Server configuration error", "invalid private directory")
		return
	}

	absFullPath, err := filepath.Abs(fullPath)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid file path", "cannot resolve file path")
		return
	}

	// Security check: ensure the requested file is within the private directory
	if len(absFullPath) <= len(absPrivateDir) || absFullPath[:len(absPrivateDir)] != absPrivateDir {
		response.Error(c, http.StatusForbidden, "Access denied", "file path outside allowed directory")
		return
	}

	// Check if file exists
	info, err := os.Stat(absFullPath)
	if err != nil {
		if os.IsNotExist(err) {
			// S3/MinIO driver: the object is not on local disk. Stream it
			// from the object store through the same authorization the
			// service already checked above (GetPrivateObject re-checks
			// CanViewCourseContent / preview). No presigned public URL.
			if h.storeFallback {
				reader, contentType, objErr := h.service.GetPrivateObject(c.Request.Context(), userID, filePath)
				if objErr != nil {
					if errors.Is(objErr, service.ErrCourseNotFound) {
						response.Error(c, http.StatusNotFound, "File not found", "the requested file does not exist")
						return
					}
					if errors.Is(objErr, service.ErrUnauthorizedContentAccess) {
						response.Error(c, http.StatusForbidden, "Access denied", "you don't have access to this course content")
						return
					}
					response.Error(c, http.StatusInternalServerError, "Failed to access file", objErr.Error())
					return
				}
				defer reader.Close()
				c.Header("Content-Type", contentType)
				if _, copyErr := io.Copy(c.Writer, reader); copyErr != nil {
					return
				}
				return
			}
			response.Error(c, http.StatusNotFound, "File not found", "the requested file does not exist")
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to access file", err.Error())
		return
	}

	// Don't serve directories
	if info.IsDir() {
		response.Error(c, http.StatusForbidden, "Access denied", "cannot serve directories")
		return
	}

	// Serve the file
	c.File(absFullPath)
}

// -------- Review workflow handlers --------

// SubmitCourseForReview godoc
// @Summary      Submit a course for admin review
// @Description  Submit a draft or revision-required course for admin review. Only the course educator can submit.
// @Tags         courses
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "Course UUID"
// @Success      200 {object} response.Response{data=domain.Course}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /courses/{id}/submit-review [post]
func (h *Handler) SubmitCourseForReview(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	course, err := h.service.SubmitCourseForReview(c.Request.Context(), userID, courseID)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidStatusTransition) {
			response.Error(c, http.StatusBadRequest, "Invalid status transition", err.Error())
			return
		}
		// Check for structured validation error
		var validationErr *service.PublishValidationError
		if errors.As(err, &validationErr) {
			response.ValidationError(c, validationErr)
			return
		}
		if errors.Is(err, service.ErrPublishValidation) {
			response.Error(c, http.StatusBadRequest, "Course validation failed", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to submit course for review", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Course submitted for review successfully", course)
}

// SubmitCourseForInstitutionReview godoc
// @Summary      Submit a course for institution review
// @Description  Submit a draft or revision-required course for institution review. Only the course educator can submit.
// @Tags         courses
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "Course UUID"
// @Success      200 {object} response.Response{data=domain.Course}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /courses/{id}/submit-institution-review [post]
func (h *Handler) SubmitCourseForInstitutionReview(c *gin.Context) {
	userID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	course, err := h.service.SubmitCourseForInstitutionReview(c.Request.Context(), userID, courseID)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrInvalidStatusTransition) {
			response.Error(c, http.StatusBadRequest, "Invalid status transition", err.Error())
			return
		}
		// Check for structured validation error
		var validationErr *service.PublishValidationError
		if errors.As(err, &validationErr) {
			response.ValidationError(c, validationErr)
			return
		}
		if errors.Is(err, service.ErrPublishValidation) {
			response.Error(c, http.StatusBadRequest, "Course validation failed", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to submit course for institution review", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Course submitted for institution review successfully", course)
}

// ListPendingReviewCourses godoc
// @Summary      List courses pending admin review
// @Description  List all courses with status 'pending_review'. Admin only.
// @Tags         courses
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        page query int false "Page number" default(1)
// @Param        limit query int false "Items per page" default(10)
// @Success      200 {object} response.Response{data=listPendingReviewResponse}
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/courses/pending-review [get]
func (h *Handler) ListPendingReviewCourses(c *gin.Context) {
	// Admin authorization is handled by middleware
	offset, limit := paginate(c)

	courses, total, err := h.service.ListPendingReviewCourses(c.Request.Context(), uuid.Nil, offset, limit)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to list pending review courses", err.Error())
		return
	}

	// Transform courses to include educator info
	courseList := make([]interface{}, len(courses))
	for i, course := range courses {
		courseList[i] = course
	}

	response.Success(c, http.StatusOK, "Pending review courses retrieved successfully", listPendingReviewResponse{
		Courses: courseList,
		Total:   total,
		Offset:  offset,
		Limit:   limit,
	})
}

// ApproveCourse godoc
// @Summary      Approve a pending review course
// @Description  Approve a course with status 'pending_review' and publish it. Admin only.
// @Tags         courses
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "Course UUID"
// @Success      200 {object} response.Response{data=domain.Course}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/courses/{id}/approve [post]
func (h *Handler) ApproveCourse(c *gin.Context) {
	adminID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	course, err := h.service.ApproveCourse(c.Request.Context(), adminID, courseID)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotPendingReview) {
			response.Error(c, http.StatusBadRequest, "Course not in pending review", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to approve course", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Course approved and published successfully", course)
}

// RequestCourseRevisions godoc
// @Summary      Request revisions for a pending review course
// @Description  Request revisions for a course with status 'pending_review'. Admin only. Requires feedback.
// @Tags         courses
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "Course UUID"
// @Param        request body requestRevisionsRequest true "Revision feedback"
// @Success      200 {object} response.Response{data=domain.Course}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/courses/{id}/request-revisions [post]
func (h *Handler) RequestCourseRevisions(c *gin.Context) {
	adminID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	var req requestRevisionsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	course, err := h.service.RequestCourseRevisions(c.Request.Context(), adminID, courseID, req.Feedback)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotPendingReview) {
			response.Error(c, http.StatusBadRequest, "Course not in pending review", err.Error())
			return
		}
		if errors.Is(err, service.ErrReviewFeedbackRequired) {
			response.Error(c, http.StatusBadRequest, "Feedback required", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to request revisions", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Revisions requested successfully", course)
}

// RejectCourse godoc
// @Summary      Reject a pending review course
// @Description  Reject a course with status 'pending_review'. Admin only. Requires reason.
// @Tags         courses
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "Course UUID"
// @Param        request body rejectCourseRequest true "Rejection reason"
// @Success      200 {object} response.Response{data=domain.Course}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/courses/{id}/reject [post]
func (h *Handler) RejectCourse(c *gin.Context) {
	adminID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	var req rejectCourseRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	course, err := h.service.RejectCourse(c.Request.Context(), adminID, courseID, req.Reason)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotPendingReview) {
			response.Error(c, http.StatusBadRequest, "Course not in pending review", err.Error())
			return
		}
		if errors.Is(err, service.ErrReviewFeedbackRequired) {
			response.Error(c, http.StatusBadRequest, "Reason required", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to reject course", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Course rejected successfully", course)
}

// -------- Entitlement handlers (Admin) --------

// GrantEntitlement godoc
// @Summary      Grant premium course entitlement to a learner
// @Description  Grant a premium course entitlement to a learner. Admin only. Course must be premium type.
// @Tags         admin/courses
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "Course UUID"
// @Param        request body grantEntitlementRequest true "Learner ID"
// @Success      201 {object} response.Response{data=domain.CourseEntitlement}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      409 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/courses/{id}/entitlements [post]
func (h *Handler) GrantEntitlement(c *gin.Context) {
	adminID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	var req grantEntitlementRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	learnerID, err := uuid.Parse(req.LearnerID)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid learner ID", "learner_id must be a valid UUID")
		return
	}

	entitlement, err := h.service.GrantEntitlement(c.Request.Context(), adminID, courseID, learnerID)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrCourseNotPremium) {
			response.Error(c, http.StatusBadRequest, "Course is not premium", err.Error())
			return
		}
		if errors.Is(err, service.ErrEntitlementAlreadyExists) {
			response.Error(c, http.StatusConflict, "Entitlement already exists", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to grant entitlement", err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Entitlement granted successfully", entitlement)
}

// RevokeEntitlement godoc
// @Summary      Revoke premium course entitlement from a learner
// @Description  Revoke a premium course entitlement from a learner. Admin only. Course must be premium type.
// @Tags         admin/courses
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "Course UUID"
// @Param        learnerId path string true "Learner UUID"
// @Success      200 {object} response.Response
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/courses/{id}/entitlements/{learnerId} [delete]
func (h *Handler) RevokeEntitlement(c *gin.Context) {
	adminID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	learnerID, err := parseUUIDParam(c, "learnerId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid learner ID", "learnerId must be a valid UUID")
		return
	}

	err = h.service.RevokeEntitlement(c.Request.Context(), adminID, courseID, learnerID)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrCourseNotPremium) {
			response.Error(c, http.StatusBadRequest, "Course is not premium", err.Error())
			return
		}
		if errors.Is(err, service.ErrEntitlementNotFound) {
			response.Error(c, http.StatusNotFound, "Entitlement not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to revoke entitlement", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Entitlement revoked successfully", nil)
}

// ListEntitlements godoc
// @Summary      List all entitlements for a premium course
// @Description  List all entitlements for a premium course with pagination. Admin only.
// @Tags         admin/courses
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "Course UUID"
// @Param        page query int false "Page number" default(1)
// @Param        limit query int false "Items per page" default(10)
// @Success      200 {object} response.Response{data=listEntitlementsResponse}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/courses/{id}/entitlements [get]
func (h *Handler) ListEntitlements(c *gin.Context) {
	adminID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	offset, limit := paginate(c)

	entitlements, total, err := h.service.ListEntitlements(c.Request.Context(), adminID, courseID, offset, limit)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrCourseNotPremium) {
			response.Error(c, http.StatusBadRequest, "Course is not premium", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to list entitlements", err.Error())
		return
	}

	entitlementList := make([]interface{}, len(entitlements))
	for i, ent := range entitlements {
		entitlementList[i] = ent
	}

	response.Success(c, http.StatusOK, "Entitlements retrieved successfully", listEntitlementsResponse{
		Entitlements: entitlementList,
		Total:        total,
		Offset:       offset,
		Limit:        limit,
	})
}

// GetEntitlement godoc
// @Summary      Get a specific entitlement for a learner in a course
// @Description  Get a specific entitlement for a learner in a premium course. Admin only.
// @Tags         admin/courses
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "Course UUID"
// @Param        learnerId path string true "Learner UUID"
// @Success      200 {object} response.Response{data=domain.CourseEntitlement}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/courses/{id}/entitlements/{learnerId} [get]
func (h *Handler) GetEntitlement(c *gin.Context) {
	adminID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	learnerID, err := parseUUIDParam(c, "learnerId")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid learner ID", "learnerId must be a valid UUID")
		return
	}

	entitlement, err := h.service.GetEntitlement(c.Request.Context(), adminID, courseID, learnerID)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrCourseNotPremium) {
			response.Error(c, http.StatusBadRequest, "Course is not premium", err.Error())
			return
		}
		if errors.Is(err, service.ErrEntitlementNotFound) {
			response.Error(c, http.StatusNotFound, "Entitlement not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve entitlement", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Entitlement retrieved successfully", entitlement)
}

// -------- Institution review workflow handlers --------

// ListInstitutionPendingReviewCourses godoc
// @Summary      List courses pending institution review
// @Description  List all courses with status 'institution_pending_review' for a specific institution. Institution representative only.
// @Tags         courses
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        institutionId path string true "Institution UUID"
// @Param        page query int false "Page number" default(1)
// @Param        limit query int false "Items per page" default(10)
// @Success      200 {object} response.Response{data=listInstitutionPendingReviewResponse}
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /institutions/{institutionId}/courses/pending-review [get]
func (h *Handler) ListInstitutionPendingReviewCourses(c *gin.Context) {
	representativeID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	institutionID, err := parseUUIDParam(c, "institution_id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", "institutionId must be a valid UUID")
		return
	}

	offset, limit := paginate(c)

	courses, total, err := h.service.ListInstitutionPendingReviewCourses(c.Request.Context(), representativeID, institutionID, offset, limit)
	if err != nil {
		if errors.Is(err, service.ErrNotInstitutionRepresentative) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to list institution pending review courses", err.Error())
		return
	}

	courseList := make([]interface{}, len(courses))
	for i, course := range courses {
		courseList[i] = course
	}

	response.Success(c, http.StatusOK, "Institution pending review courses retrieved successfully", listInstitutionPendingReviewResponse{
		Courses: courseList,
		Total:   total,
		Offset:  offset,
		Limit:   limit,
	})
}

// ApproveCourseByInstitution godoc
// @Summary      Approve a course pending institution review
// @Description  Approve a course with status 'institution_pending_review' and forward it to admin review. Institution representative only.
// @Tags         courses
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        institutionId path string true "Institution UUID"
// @Param        id path string true "Course UUID"
// @Success      200 {object} response.Response{data=domain.Course}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /institutions/{institutionId}/courses/{id}/approve [post]
func (h *Handler) ApproveCourseByInstitution(c *gin.Context) {
	representativeID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	institutionID, err := parseUUIDParam(c, "institution_id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", "institutionId must be a valid UUID")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	course, err := h.service.ApproveCourseByInstitution(c.Request.Context(), representativeID, institutionID, courseID)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrNotInstitutionRepresentative) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		if errors.Is(err, service.ErrCourseNotInstitutionPendingReview) {
			response.Error(c, http.StatusBadRequest, "Course not in institution pending review", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to approve course by institution", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Course approved by institution and forwarded to admin review", course)
}

// RequestCourseRevisionsByInstitution godoc
// @Summary      Request revisions for a course pending institution review
// @Description  Request revisions for a course with status 'institution_pending_review'. Institution representative only. Requires feedback.
// @Tags         courses
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        institutionId path string true "Institution UUID"
// @Param        id path string true "Course UUID"
// @Param        request body institutionRequestRevisionsRequest true "Revision feedback"
// @Success      200 {object} response.Response{data=domain.Course}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /institutions/{institutionId}/courses/{id}/request-revisions [post]
func (h *Handler) RequestCourseRevisionsByInstitution(c *gin.Context) {
	representativeID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	institutionID, err := parseUUIDParam(c, "institution_id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", "institutionId must be a valid UUID")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	var req institutionRequestRevisionsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	course, err := h.service.RequestCourseRevisionsByInstitution(c.Request.Context(), representativeID, institutionID, courseID, req.Feedback)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrNotInstitutionRepresentative) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		if errors.Is(err, service.ErrCourseNotInstitutionPendingReview) {
			response.Error(c, http.StatusBadRequest, "Course not in institution pending review", err.Error())
			return
		}
		if errors.Is(err, service.ErrReviewFeedbackRequired) {
			response.Error(c, http.StatusBadRequest, "Feedback required", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to request revisions by institution", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Revisions requested by institution successfully", course)
}

// RejectCourseByInstitution godoc
// @Summary      Reject a course pending institution review
// @Description  Reject a course with status 'institution_pending_review'. Institution representative only. Requires reason.
// @Tags         courses
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        institutionId path string true "Institution UUID"
// @Param        id path string true "Course UUID"
// @Param        request body institutionRejectCourseRequest true "Rejection reason"
// @Success      200 {object} response.Response{data=domain.Course}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /institutions/{institutionId}/courses/{id}/reject [post]
func (h *Handler) RejectCourseByInstitution(c *gin.Context) {
	representativeID, ok := getUserID(c)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	institutionID, err := parseUUIDParam(c, "institution_id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", "institutionId must be a valid UUID")
		return
	}

	courseID, err := parseUUIDParam(c, "id")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid course ID", "id must be a valid UUID")
		return
	}

	var req institutionRejectCourseRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	course, err := h.service.RejectCourseByInstitution(c.Request.Context(), representativeID, institutionID, courseID, req.Reason)
	if err != nil {
		if errors.Is(err, service.ErrCourseNotFound) {
			response.Error(c, http.StatusNotFound, "Course not found", err.Error())
			return
		}
		if errors.Is(err, service.ErrNotInstitutionRepresentative) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		if errors.Is(err, service.ErrCourseNotInstitutionPendingReview) {
			response.Error(c, http.StatusBadRequest, "Course not in institution pending review", err.Error())
			return
		}
		if errors.Is(err, service.ErrReviewFeedbackRequired) {
			response.Error(c, http.StatusBadRequest, "Reason required", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to reject course by institution", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Course rejected by institution successfully", course)
}
