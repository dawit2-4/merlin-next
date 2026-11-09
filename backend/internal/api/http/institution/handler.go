package institution

import (
	"errors"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/response"
	"github.com/adadiko-org/NEXT/backend/internal/modules/institution/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/institution/service"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// Handler handles HTTP requests for institution management.
type Handler struct {
	service service.Service
}

// NewHandler constructs a new institution Handler.
func NewHandler(service service.Service) *Handler {
	return &Handler{service: service}
}

// RegisterRoutes registers institution endpoints on the router group.
func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	rg.POST("/institutions", h.RegisterInstitution)
	rg.GET("/institutions/me", h.GetMyInstitution)
	rg.GET("/institutions/:institution_id", h.GetInstitutionByID)
	rg.POST("/institutions/:institution_id/verification-requests", h.SubmitVerificationRequest)
}

// RegisterAdminRoutes registers institution review and verification administration endpoints.
func (h *Handler) RegisterAdminRoutes(rg *gin.RouterGroup) {
	admin := rg.Group("/admin")
	{
		admin.GET("/institutions", h.ListAdminInstitutions)
		admin.GET("/institutions/:institution_id", h.GetAdminInstitutionDetails)
		admin.GET("/institution-verification-requests", h.ListAdminVerificationRequests)
		admin.GET("/institution-verification-requests/summary", h.GetVerificationSummary)
		admin.GET("/institution-verification-requests/:request_id", h.GetAdminVerificationRequestDetails)
		admin.GET("/institution-verification-documents/:document_id/download", h.DownloadVerificationDocument)
		admin.PATCH("/institution-verification-documents/:document_id/review", h.ReviewVerificationDocument)
		admin.PATCH("/institution-verification-requests/:request_id/decision", h.ApplyFinalDecision)
	}
}

// RegisterInstitution godoc
// @Summary      Register a new institution
// @Description  Register an institution with an associated profile. Requires authenticated user with an institution representative profile.
// @Tags         institutions
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        request body RegisterInstitutionRequest true "Institution registration payload"
// @Success      201 {object} response.Response{data=InstitutionRegistrationData}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      409 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /institutions [post]
func (h *Handler) RegisterInstitution(c *gin.Context) {
	// 1. Retrieve authenticated user ID from context
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}

	authUserID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID format is invalid")
		return
	}

	// 2. Bind and validate request body
	var req RegisterInstitutionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request payload", err.Error())
		return
	}

	// 3. Delegate to service layer
	input := service.RegisterInstitutionInput{
		Name:            req.Name,
		InstitutionType: req.InstitutionType,
		ContactEmail:    req.ContactEmail,
		ContactPhone:    req.ContactPhone,
		Region:          req.Region,
		City:            req.City,
		Address:         req.Address,
	}

	inst, err := h.service.RegisterInstitution(c.Request.Context(), authUserID, input)
	if err != nil {
		if errors.Is(err, domain.ErrRepresentativeProfileRequired) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInvalidInstitutionType) ||
			errors.Is(err, domain.ErrInvalidInstitutionName) ||
			errors.Is(err, domain.ErrInvalidContactEmail) ||
			errors.Is(err, domain.ErrInvalidContactPhone) ||
			errors.Is(err, domain.ErrInvalidRegion) ||
			errors.Is(err, domain.ErrInvalidCity) ||
			errors.Is(err, domain.ErrInvalidAddress) {
			response.Error(c, http.StatusBadRequest, "Validation error", err.Error())
			return
		}
		if errors.Is(err, domain.ErrSlugConflict) {
			response.Error(c, http.StatusConflict, "Conflict", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to register institution", err.Error())
		return
	}

	// 4. Build standard success response payload
	var profileData InstitutionProfileData
	if inst.Profile != nil {
		profileData = InstitutionProfileData{
			InstitutionID: inst.Profile.InstitutionID,
			ContactEmail:  derefString(inst.Profile.ContactEmail),
			ContactPhone:  derefString(inst.Profile.ContactPhone),
			Region:        derefString(inst.Profile.Region),
			City:          derefString(inst.Profile.City),
			Address:       derefString(inst.Profile.Address),
		}
	}

	respData := InstitutionRegistrationData{
		ID:              inst.ID,
		Name:            inst.Name,
		Slug:            inst.Slug,
		InstitutionType: inst.InstitutionType,
		Status:          inst.Status,
		Profile:         profileData,
	}

	response.Success(c, http.StatusCreated, "Institution registered successfully. Awaiting verification and approval.", respData)
}

func derefString(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}

// SubmitVerificationRequest godoc
// @Summary      Submit institution verification request
// @Description  Submit legal information and required verification documents (registration certificate and operating license) for platform administrator review.
// @Tags         institutions
// @Accept       multipart/form-data
// @Produce      json
// @Security     BearerAuth
// @Param        institution_id path string true "Institution UUID"
// @Param        legal_name formData string true "Institution legal registered name"
// @Param        registration_number formData string true "Official commercial registration number"
// @Param        registration_date formData string true "Date of legal registration (YYYY-MM-DD)"
// @Param        registration_certificate formData file true "Registration certificate document (PDF, JPEG, PNG, max 10MB)"
// @Param        registration_certificate_issuing_authority formData string true "Registration certificate issuing authority"
// @Param        registration_certificate_document_number formData string false "Registration certificate document number"
// @Param        registration_certificate_issue_date formData string false "Certificate issue date (YYYY-MM-DD)"
// @Param        registration_certificate_expiry_date formData string false "Certificate expiry date (YYYY-MM-DD)"
// @Param        operation_license formData file true "Operating license document (PDF, JPEG, PNG, max 10MB)"
// @Param        operation_license_issuing_authority formData string true "Operating license issuing authority"
// @Param        operation_license_document_number formData string false "Operating license document number"
// @Param        operation_license_issue_date formData string false "License issue date (YYYY-MM-DD)"
// @Param        operation_license_expiry_date formData string false "License expiry date (YYYY-MM-DD)"
// @Success      201 {object} response.Response{data=VerificationSubmissionResponseData}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      409 {object} response.Response
// @Failure      413 {object} response.Response
// @Failure      415 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /institutions/{institution_id}/verification-requests [post]
func (h *Handler) SubmitVerificationRequest(c *gin.Context) {
	// 1. Retrieve authenticated user ID
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	authUserID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID format is invalid")
		return
	}

	// 2. Parse institution ID from URL path
	institutionIDStr := c.Param("institution_id")
	institutionID, err := uuid.Parse(institutionIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID format", err.Error())
		return
	}

	// 3. Parse multipart form with 32MB limit
	if err := c.Request.ParseMultipartForm(32 << 20); err != nil {
		response.Error(c, http.StatusBadRequest, "Failed to parse multipart form", err.Error())
		return
	}

	// 4. Extract Legal Information
	legalName := strings.TrimSpace(c.PostForm("legal_name"))
	regNumber := strings.TrimSpace(c.PostForm("registration_number"))
	regDateStr := strings.TrimSpace(c.PostForm("registration_date"))

	if legalName == "" || regNumber == "" || regDateStr == "" {
		response.Error(c, http.StatusBadRequest, "Missing required legal fields", "legal_name, registration_number, and registration_date are required")
		return
	}

	regDate, err := parseDate(regDateStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid registration date", "registration_date must be in valid YYYY-MM-DD format")
		return
	}

	// 5. Extract Registration Certificate
	regCertFile, err := c.FormFile("registration_certificate")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Missing registration certificate file", "registration_certificate file is required")
		return
	}
	regCertAuth := strings.TrimSpace(c.PostForm("registration_certificate_issuing_authority"))
	if regCertAuth == "" {
		response.Error(c, http.StatusBadRequest, "Missing registration certificate authority", "registration_certificate_issuing_authority is required")
		return
	}

	var regCertDocNum *string
	if val := strings.TrimSpace(c.PostForm("registration_certificate_document_number")); val != "" {
		regCertDocNum = &val
	}
	regCertIssueDate, err := parseOptionalDate(c.PostForm("registration_certificate_issue_date"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid registration certificate issue date", err.Error())
		return
	}
	regCertExpiryDate, err := parseOptionalDate(c.PostForm("registration_certificate_expiry_date"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid registration certificate expiry date", err.Error())
		return
	}

	// 6. Extract Operating License
	opLicenseFile, err := c.FormFile("operation_license")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Missing operation license file", "operation_license file is required")
		return
	}
	opLicenseAuth := strings.TrimSpace(c.PostForm("operation_license_issuing_authority"))
	if opLicenseAuth == "" {
		response.Error(c, http.StatusBadRequest, "Missing operation license authority", "operation_license_issuing_authority is required")
		return
	}

	var opLicenseDocNum *string
	if val := strings.TrimSpace(c.PostForm("operation_license_document_number")); val != "" {
		opLicenseDocNum = &val
	}
	opLicenseIssueDate, err := parseOptionalDate(c.PostForm("operation_license_issue_date"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid operation license issue date", err.Error())
		return
	}
	opLicenseExpiryDate, err := parseOptionalDate(c.PostForm("operation_license_expiry_date"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid operation license expiry date", err.Error())
		return
	}

	// 7. Call Service Layer
	input := service.SubmitVerificationInput{
		LegalName:          legalName,
		RegistrationNumber: regNumber,
		RegistrationDate:   regDate,
		RegistrationCertificate: service.DocumentUploadInput{
			Header:           regCertFile,
			IssuingAuthority: regCertAuth,
			DocumentNumber:   regCertDocNum,
			IssueDate:        regCertIssueDate,
			ExpiryDate:       regCertExpiryDate,
		},
		OperationLicense: service.DocumentUploadInput{
			Header:           opLicenseFile,
			IssuingAuthority: opLicenseAuth,
			DocumentNumber:   opLicenseDocNum,
			IssueDate:        opLicenseIssueDate,
			ExpiryDate:       opLicenseExpiryDate,
		},
	}

	verifReq, err := h.service.SubmitVerificationRequest(c.Request.Context(), authUserID, institutionID, input)
	if err != nil {
		if errors.Is(err, domain.ErrRepresentativeProfileRequired) || errors.Is(err, domain.ErrRepresentativeUnauthorized) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionNotFound) {
			response.Error(c, http.StatusNotFound, "Institution not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionAlreadyVerified) {
			response.Error(c, http.StatusBadRequest, "Institution already verified", err.Error())
			return
		}
		if errors.Is(err, domain.ErrActiveVerificationRequestExists) {
			response.Error(c, http.StatusConflict, "Active verification request exists", err.Error())
			return
		}
		if errors.Is(err, domain.ErrDocumentTooLarge) {
			response.Error(c, http.StatusRequestEntityTooLarge, "File too large", err.Error())
			return
		}
		if errors.Is(err, domain.ErrUnsupportedDocumentFormat) {
			response.Error(c, http.StatusUnsupportedMediaType, "Unsupported media type", err.Error())
			return
		}
		if errors.Is(err, domain.ErrMissingLegalInformation) ||
			errors.Is(err, domain.ErrMissingRegistrationCertificate) ||
			errors.Is(err, domain.ErrMissingOperationLicense) ||
			errors.Is(err, domain.ErrInvalidRegistrationDate) ||
			errors.Is(err, domain.ErrFutureRegistrationDate) ||
			errors.Is(err, domain.ErrInvalidDates) ||
			errors.Is(err, domain.ErrEmptyDocumentFile) {
			response.Error(c, http.StatusBadRequest, "Validation error", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to submit verification request", err.Error())
		return
	}

	// 8. Build Response
	var docItems []VerificationDocumentResponseItem
	for _, d := range verifReq.Documents {
		docItems = append(docItems, VerificationDocumentResponseItem{
			ID:           d.ID,
			DocumentType: d.DocumentType,
			DocumentName: d.DocumentName,
			ReviewStatus: d.ReviewStatus,
		})
	}

	respData := VerificationSubmissionResponseData{
		ID:            verifReq.ID,
		InstitutionID: verifReq.InstitutionID,
		SubmittedBy:   verifReq.SubmittedBy,
		Status:        verifReq.Status,
		SubmittedAt:   verifReq.SubmittedAt.Format(time.RFC3339),
		Documents:     docItems,
	}

	response.Success(c, http.StatusCreated, "Institution verification request submitted successfully. Awaiting platform administrator review.", respData)
}

func parseDate(s string) (time.Time, error) {
	s = strings.TrimSpace(s)
	if s == "" {
		return time.Time{}, errors.New("date string is empty")
	}
	layouts := []string{"2006-01-02", time.RFC3339, "2006/01/02"}
	for _, layout := range layouts {
		if t, err := time.Parse(layout, s); err == nil {
			return t, nil
		}
	}
	return time.Time{}, errors.New("invalid date format, expected YYYY-MM-DD")
}

func parseOptionalDate(s string) (*time.Time, error) {
	s = strings.TrimSpace(s)
	if s == "" {
		return nil, nil
	}
	t, err := parseDate(s)
	if err != nil {
		return nil, err
	}
	return &t, nil
}

// GetMyInstitution retrieves the institution owned/represented by the authenticated user.
func (h *Handler) GetMyInstitution(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	authUserID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID format is invalid")
		return
	}

	inst, err := h.service.GetInstitutionForUser(c.Request.Context(), authUserID)
	if err != nil {
		if errors.Is(err, domain.ErrRepresentativeProfileRequired) || errors.Is(err, domain.ErrInstitutionNotFound) {
			response.Error(c, http.StatusNotFound, "Institution not found", "No institution found for this representative")
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve institution", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Institution retrieved successfully", inst)
}

// GetInstitutionByID retrieves an institution by ID.
func (h *Handler) GetInstitutionByID(c *gin.Context) {
	idStr := c.Param("institution_id")
	institutionID, err := uuid.Parse(idStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", "institution_id must be a valid UUID")
		return
	}

	inst, err := h.service.GetInstitutionByID(c.Request.Context(), institutionID)
	if err != nil {
		if errors.Is(err, domain.ErrInstitutionNotFound) {
			response.Error(c, http.StatusNotFound, "Institution not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve institution", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Institution retrieved successfully", inst)
}

// VerificationRequestListResponse represents paginated verification requests for administrators.
type VerificationRequestListResponse struct {
	Requests   []domain.AdminVerificationRequestItem `json:"requests"`
	Total      int64                                 `json:"total"`
	Page       int                                   `json:"page"`
	Limit      int                                   `json:"limit"`
	TotalPages int                                   `json:"total_pages"`
}

// AdminInstitutionListResponse represents paginated institution list for administrators.
type AdminInstitutionListResponse struct {
	Institutions []domain.AdminInstitutionListItem `json:"institutions"`
	Total        int64                             `json:"total"`
	Page         int                               `json:"page"`
	Limit        int                               `json:"limit"`
	TotalPages   int                               `json:"total_pages"`
}

// ReviewDocumentRequest contains the review status and optional notes for an individual document.
type ReviewDocumentRequest struct {
	Status string  `json:"status" binding:"required"`
	Notes  *string `json:"notes"`
}

// ApplyDecisionRequest contains the final decision for an institution verification request.
type ApplyDecisionRequest struct {
	Decision string  `json:"decision" binding:"required"`
	Notes    *string `json:"notes"`
	Reason   *string `json:"reason"`
}

// ListAdminVerificationRequests lists verification requests for administrator review.
func (h *Handler) ListAdminVerificationRequests(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "10"))
	status := c.Query("status")
	search := c.Query("search")
	sortBy := c.DefaultQuery("sort_by", "submitted_at")
	sortOrder := c.DefaultQuery("sort_order", "desc")
	excludeApprovedStr := c.DefaultQuery("exclude_approved", "true")
	excludeApproved := excludeApprovedStr != "false"

	filter := domain.AdminVerificationFilter{
		Page:            page,
		Limit:           limit,
		Status:          status,
		Search:          search,
		SortBy:          sortBy,
		SortOrder:       sortOrder,
		ExcludeApproved: excludeApproved,
	}

	requests, total, err := h.service.ListVerificationRequests(c.Request.Context(), filter)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve verification requests", err.Error())
		return
	}

	totalPages := 0
	if limit > 0 {
		totalPages = int((total + int64(limit) - 1) / int64(limit))
	}

	response.Success(c, http.StatusOK, "Verification requests retrieved successfully", VerificationRequestListResponse{
		Requests:   requests,
		Total:      total,
		Page:       page,
		Limit:      limit,
		TotalPages: totalPages,
	})
}

// ListAdminInstitutions retrieves all registered institutions with filtering, sorting, and pagination.
func (h *Handler) ListAdminInstitutions(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "10"))
	search := c.Query("search")
	operationalStatus := c.Query("operational_status")
	verificationStatus := c.Query("verification_status")
	institutionType := c.Query("institution_type")
	sortBy := c.DefaultQuery("sort_by", "created_at")
	sortOrder := c.DefaultQuery("sort_order", "desc")

	filter := domain.AdminInstitutionListFilter{
		Page:               page,
		Limit:              limit,
		Search:             search,
		OperationalStatus:  operationalStatus,
		VerificationStatus: verificationStatus,
		InstitutionType:    institutionType,
		SortBy:             sortBy,
		SortOrder:          sortOrder,
	}

	institutions, total, err := h.service.ListInstitutionsForAdmin(c.Request.Context(), filter)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve institutions", err.Error())
		return
	}

	totalPages := 0
	if limit > 0 {
		totalPages = int((total + int64(limit) - 1) / int64(limit))
	}

	response.Success(c, http.StatusOK, "Institutions retrieved successfully", AdminInstitutionListResponse{
		Institutions: institutions,
		Total:        total,
		Page:         page,
		Limit:        limit,
		TotalPages:   totalPages,
	})
}

// GetAdminInstitutionDetails retrieves full details of an institution for administrator review.
func (h *Handler) GetAdminInstitutionDetails(c *gin.Context) {
	instIDStr := c.Param("institution_id")
	instID, err := uuid.Parse(instIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", "institution_id must be a valid UUID")
		return
	}

	detail, err := h.service.GetAdminInstitutionDetail(c.Request.Context(), instID)
	if err != nil {
		if errors.Is(err, domain.ErrInstitutionNotFound) {
			response.Error(c, http.StatusNotFound, "Institution not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve institution details", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Institution details retrieved successfully", detail)
}

// GetAdminVerificationRequestDetails retrieves full details of an institution verification request.
func (h *Handler) GetAdminVerificationRequestDetails(c *gin.Context) {
	reqIDStr := c.Param("request_id")
	reqID, err := uuid.Parse(reqIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request ID", "request_id must be a valid UUID")
		return
	}

	details, err := h.service.GetVerificationRequestDetails(c.Request.Context(), reqID)
	if err != nil {
		if errors.Is(err, domain.ErrVerificationRequestNotFound) {
			response.Error(c, http.StatusNotFound, "Verification request not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve verification request details", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Verification request details retrieved successfully", details)
}

// GetVerificationSummary returns counts of verification requests by review state.
func (h *Handler) GetVerificationSummary(c *gin.Context) {
	summary, err := h.service.GetVerificationSummary(c.Request.Context())
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve verification summary", err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Verification summary retrieved successfully", summary)
}

// DownloadVerificationDocument safely downloads a verification document file.
func (h *Handler) DownloadVerificationDocument(c *gin.Context) {
	docIDStr := c.Param("document_id")
	docID, err := uuid.Parse(docIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid document ID", "document_id must be a valid UUID")
		return
	}

	doc, err := h.service.GetVerificationDocumentByID(c.Request.Context(), docID)
	if err != nil {
		if errors.Is(err, domain.ErrVerificationDocumentNotFound) {
			response.Error(c, http.StatusNotFound, "Verification document not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve document", err.Error())
		return
	}

	baseDir, err := filepath.Abs("./uploads/documents")
	if err != nil {
		baseDir = "./uploads/documents"
	}
	cleanBase := filepath.Base(doc.DocumentURL)
	fullPath := filepath.Join(baseDir, cleanBase)

	// Guard against directory traversal
	if !strings.HasPrefix(filepath.Clean(fullPath), filepath.Clean(baseDir)) {
		response.Error(c, http.StatusForbidden, "Forbidden", "Invalid document path")
		return
	}

	if _, err := os.Stat(fullPath); os.IsNotExist(err) {
		response.Error(c, http.StatusNotFound, "Document file not found on disk", "File does not exist")
		return
	}

	disposition := "attachment"
	if c.Query("inline") == "true" {
		disposition = "inline"
	}
	c.Header("Content-Disposition", fmt.Sprintf("%s; filename=%q", disposition, doc.DocumentName))
	c.Header("Content-Type", doc.MimeType)
	c.File(fullPath)
}

// ReviewVerificationDocument reviews an individual verification document (approved or rejected).
func (h *Handler) ReviewVerificationDocument(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	adminID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID format is invalid")
		return
	}

	docIDStr := c.Param("document_id")
	docID, err := uuid.Parse(docIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid document ID", "document_id must be a valid UUID")
		return
	}

	var req ReviewDocumentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request payload", err.Error())
		return
	}

	updatedDoc, err := h.service.ReviewVerificationDocument(c.Request.Context(), docID, adminID, req.Status, req.Notes)
	if err != nil {
		if errors.Is(err, domain.ErrVerificationDocumentNotFound) {
			response.Error(c, http.StatusNotFound, "Verification document not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInvalidReviewStatus) || errors.Is(err, domain.ErrReviewNotesRequired) {
			response.Error(c, http.StatusBadRequest, "Validation error", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to review verification document", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Verification document reviewed successfully", updatedDoc)
}

// ApplyFinalDecision applies the final decision for an institution verification request.
func (h *Handler) ApplyFinalDecision(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	adminID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID format is invalid")
		return
	}

	reqIDStr := c.Param("request_id")
	reqID, err := uuid.Parse(reqIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request ID", "request_id must be a valid UUID")
		return
	}

	var req ApplyDecisionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request payload", err.Error())
		return
	}

	updatedReq, err := h.service.ApplyFinalDecision(c.Request.Context(), reqID, adminID, req.Decision, req.Notes, req.Reason)
	if err != nil {
		if errors.Is(err, domain.ErrVerificationRequestNotFound) {
			response.Error(c, http.StatusNotFound, "Verification request not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInvalidDecision) ||
			errors.Is(err, domain.ErrReviewNotesRequired) ||
			errors.Is(err, domain.ErrIncompleteDocumentReview) {
			response.Error(c, http.StatusBadRequest, "Validation error", err.Error())
			return
		}
		if errors.Is(err, domain.ErrVerificationRequestAlreadyFinalized) {
			response.Error(c, http.StatusConflict, "Request already finalized", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to apply verification decision", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Verification decision applied successfully", updatedReq)
}
