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

// RegisterPublicRoutes registers endpoints accessible without prior authentication (public invitation validation & decline).
func (h *Handler) RegisterPublicRoutes(rg *gin.RouterGroup) {
	rg.GET("/invitations/validate", h.ValidateInvitation)
	rg.POST("/invitations/decline", h.DeclineInvitation)
}

// RegisterRoutes registers institution endpoints on the router group.
func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	rg.POST("/institutions", h.RegisterInstitution)
	rg.GET("/institutions/me", h.GetMyInstitution)
	rg.GET("/institutions/:institution_id", h.GetInstitutionByID)
	rg.POST("/institutions/:institution_id/verification-requests", h.SubmitVerificationRequest)

	// Educator Invitations
	rg.POST("/institutions/:institution_id/invitations", h.CreateInvitation)
	rg.GET("/institutions/:institution_id/invitations", h.ListInvitations)
	// Roles & Permissions Management
	rg.GET("/institutions/:institution_id/roles", h.GetInstitutionRoles)
	rg.POST("/institutions/:institution_id/roles", h.CreateInstitutionRole)
	rg.GET("/institutions/:institution_id/permissions", h.GetInstitutionPermissions)
	rg.PUT("/institutions/:institution_id/roles/:role_id/permissions", h.UpdateRolePermissions)
	rg.PUT("/institutions/:institution_id/roles/:role_id/permissions/:permission_id", h.ToggleRolePermission)
	rg.PATCH("/institutions/:institution_id/roles/:role_id/permissions/:permission_id", h.ToggleRolePermission)
	rg.POST("/institutions/:institution_id/invitations/:invitation_id/resend", h.ResendInvitation)
	rg.POST("/institutions/:institution_id/invitations/:invitation_id/revoke", h.RevokeInvitation)
	rg.POST("/invitations/accept", h.AcceptInvitation)

	// Member Management
	rg.GET("/institutions/:institution_id/members", h.ListMembers)
	rg.GET("/institutions/:institution_id/members/:member_id", h.GetMemberByID)
	rg.PATCH("/institutions/:institution_id/members/:member_id/status", h.UpdateMemberStatus)
	rg.PUT("/institutions/:institution_id/members/:member_id/roles", h.AssignMemberRole)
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

		// Institution Role Provisioning & Platform Role Assignment
		admin.GET("/institutions/:institution_id/roles", h.ListAdminInstitutionRoles)
		admin.POST("/institutions/:institution_id/roles", h.AssignAdminInstitutionRole)
		admin.DELETE("/institutions/:institution_id/roles/:role_id", h.DeleteAdminInstitutionRole)
		admin.POST("/roles/:role_id/assign-institutions", h.AssignPlatformRoleToInstitutions)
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

func toInvitationResponseData(inv *domain.InstitutionEducatorInvitation) InvitationResponseData {
	roleName := "Educator"
	if inv.Role != nil && inv.Role.Name != "" {
		roleName = inv.Role.Name
	}
	inviterEmail := ""
	if inv.Inviter != nil {
		inviterEmail = inv.Inviter.Email
	}

	var acceptedAtStr *string
	if inv.AcceptedAt != nil {
		s := inv.AcceptedAt.Format(time.RFC3339)
		acceptedAtStr = &s
	}

	var revokedAtStr *string
	if inv.RevokedAt != nil {
		s := inv.RevokedAt.Format(time.RFC3339)
		revokedAtStr = &s
	}

	return InvitationResponseData{
		ID:             inv.ID,
		InstitutionID:  inv.InstitutionID,
		Email:          inv.Email,
		MembershipType: inv.MembershipType,
		RoleID:         inv.RoleID,
		RoleName:       roleName,
		Status:         inv.Status,
		ExpiresAt:      inv.ExpiresAt.Format(time.RFC3339),
		AcceptedAt:     acceptedAtStr,
		RevokedAt:      revokedAtStr,
		CreatedAt:      inv.CreatedAt.Format(time.RFC3339),
		InvitedByEmail: inviterEmail,
	}
}

// CreateInvitation godoc
// @Summary      Invite an educator to an institution
// @Description  Allows authorized institution administrators to invite an educator via email.
// @Tags         institutions
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        institution_id path string true "Institution UUID"
// @Param        request body CreateInvitationRequest true "Invitation request payload"
// @Success      201 {object} response.Response{data=InvitationResponseData}
// @Router       /institutions/{institution_id}/invitations [post]
func (h *Handler) CreateInvitation(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	authUserID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID is invalid")
		return
	}

	instIDStr := c.Param("institution_id")
	institutionID, err := uuid.Parse(instIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", err.Error())
		return
	}

	var req CreateInvitationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request payload", err.Error())
		return
	}

	inv, _, err := h.service.InviteEducator(c.Request.Context(), authUserID, institutionID, service.InviteEducatorInput{
		Email:          req.Email,
		MembershipType: req.MembershipType,
		RoleID:         req.RoleID,
	})
	if err != nil {
		if errors.Is(err, domain.ErrUnauthorizedToInvite) || errors.Is(err, domain.ErrUnauthorizedInstitutionAccess) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionNotFound) {
			response.Error(c, http.StatusNotFound, "Institution not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrMemberAlreadyExists) || errors.Is(err, domain.ErrDuplicateActiveInvitation) {
			response.Error(c, http.StatusConflict, "Conflict", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInvalidInvitationEmail) ||
			errors.Is(err, domain.ErrInvalidMembershipType) ||
			errors.Is(err, domain.ErrInstitutionRoleNotFound) ||
			errors.Is(err, domain.ErrCannotInviteAsRepresentative) {
			response.Error(c, http.StatusBadRequest, "Validation error", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to create invitation", err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Invitation created and email sent successfully", toInvitationResponseData(inv))
}

// ListInvitations godoc
// @Summary      List educator invitations for an institution
// @Description  Retrieve filtered, paginated list of educator invitations for an institution.
// @Tags         institutions
// @Produce      json
// @Security     BearerAuth
// @Param        institution_id path string true "Institution UUID"
// @Param        page query int false "Page number" default(1)
// @Param        limit query int false "Page size limit" default(20)
// @Param        status query string false "Filter by invitation status (pending, accepted, expired, revoked)"
// @Param        search query string false "Search by educator email"
// @Success      200 {object} response.Response
// @Router       /institutions/{institution_id}/invitations [get]
func (h *Handler) ListInvitations(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	authUserID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID is invalid")
		return
	}

	instIDStr := c.Param("institution_id")
	institutionID, err := uuid.Parse(instIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", err.Error())
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))
	status := c.Query("status")
	membershipType := c.Query("membership_type")
	roleIDStr := c.Query("role_id")
	var roleID *uuid.UUID
	if roleIDStr != "" && roleIDStr != "all" {
		if parsed, err := uuid.Parse(roleIDStr); err == nil {
			roleID = &parsed
		}
	}
	search := c.Query("search")

	filter := domain.InvitationFilter{
		Page:           page,
		Limit:          limit,
		Status:         status,
		MembershipType: membershipType,
		RoleID:         roleID,
		Search:         search,
	}

	invs, total, err := h.service.ListInvitations(c.Request.Context(), authUserID, institutionID, filter)
	if err != nil {
		if errors.Is(err, domain.ErrUnauthorizedInstitutionAccess) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionNotFound) {
			response.Error(c, http.StatusNotFound, "Institution not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to list invitations", err.Error())
		return
	}

	items := make([]InvitationResponseData, len(invs))
	for i := range invs {
		items[i] = toInvitationResponseData(&invs[i])
	}

	totalPages := 0
	if limit > 0 {
		totalPages = int(total) / limit
		if int(total)%limit != 0 {
			totalPages++
		}
	}

	response.Success(c, http.StatusOK, "Invitations retrieved successfully", gin.H{
		"items":       items,
		"total":       total,
		"page":        page,
		"limit":       limit,
		"total_pages": totalPages,
	})
}

// GetInstitutionRoles godoc
// @Summary      Get available institution roles
// @Description  List institution-scoped roles available for assignment.
// @Tags         institutions
// @Produce      json
// @Security     BearerAuth
// @Param        institution_id path string true "Institution UUID"
// @Success      200 {object} response.Response{data=[]InstitutionRoleItem}
// @Router       /institutions/{institution_id}/roles [get]
func (h *Handler) GetInstitutionRoles(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	authUserID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID is invalid")
		return
	}

	instIDStr := c.Param("institution_id")
	institutionID, err := uuid.Parse(instIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", err.Error())
		return
	}

	roles, err := h.service.GetInstitutionRoles(c.Request.Context(), authUserID, institutionID)
	if err != nil {
		if errors.Is(err, domain.ErrUnauthorizedInstitutionAccess) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionNotFound) {
			response.Error(c, http.StatusNotFound, "Institution not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve roles", err.Error())
		return
	}

	items := make([]InstitutionRoleItem, 0, len(roles))
	for _, r := range roles {
		items = append(items, toRoleItem(&r))
	}

	response.Success(c, http.StatusOK, "Roles retrieved successfully", items)
}

// CreateInstitutionRole godoc
// @Summary      Create role scoped to institution
// @Description  Institution representative creates a new role with specific permissions.
// @Tags         institutions
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        institution_id path string true "Institution UUID"
// @Param        request body AssignInstitutionRoleRequest true "Role details"
// @Success      201 {object} response.Response{data=InstitutionRoleItem}
// @Router       /institutions/{institution_id}/roles [post]
func (h *Handler) CreateInstitutionRole(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	authUserID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID is invalid")
		return
	}

	instIDStr := c.Param("institution_id")
	institutionID, err := uuid.Parse(instIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", err.Error())
		return
	}

	var req AssignInstitutionRoleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request payload", err.Error())
		return
	}

	desc := ""
	if req.Description != nil {
		desc = *req.Description
	}

	slug := req.Slug
	if slug == "" {
		slug = strings.ToLower(strings.ReplaceAll(strings.TrimSpace(req.Name), " ", "-"))
	}

	role, err := h.service.CreateInstitutionRole(c.Request.Context(), authUserID, institutionID, req.Name, slug, desc, req.PermissionIDs)
	if err != nil {
		if errors.Is(err, domain.ErrUnauthorizedInstitutionAccess) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionNotFound) {
			response.Error(c, http.StatusNotFound, "Institution not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrRoleNameRequired) {
			response.Error(c, http.StatusBadRequest, "Role name is required", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to create institution role", err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Role created successfully", toRoleItem(role))
}

// GetInstitutionPermissions godoc
// @Summary      Get available permissions
// @Description  List all platform permissions that can be assigned to institution roles.
// @Tags         institutions
// @Produce      json
// @Security     BearerAuth
// @Param        institution_id path string true "Institution UUID"
// @Success      200 {object} response.Response{data=[]InstitutionPermissionItem}
// @Router       /institutions/{institution_id}/permissions [get]
func (h *Handler) GetInstitutionPermissions(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	authUserID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID is invalid")
		return
	}

	instIDStr := c.Param("institution_id")
	institutionID, err := uuid.Parse(instIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", err.Error())
		return
	}

	perms, err := h.service.GetInstitutionPermissions(c.Request.Context(), authUserID, institutionID)
	if err != nil {
		if errors.Is(err, domain.ErrUnauthorizedInstitutionAccess) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionNotFound) {
			response.Error(c, http.StatusNotFound, "Institution not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve permissions", err.Error())
		return
	}

	items := make([]InstitutionPermissionItem, 0, len(perms))
	for _, p := range perms {
		items = append(items, InstitutionPermissionItem{
			ID:          p.ID,
			Code:        p.Code,
			Module:      p.Module,
			Description: p.Description,
		})
	}

	response.Success(c, http.StatusOK, "Permissions retrieved successfully", items)
}

// UpdateRolePermissions godoc
// @Summary      Update role permissions
// @Description  Replace the full set of permissions assigned to an institution role.
// @Tags         institutions
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        institution_id path string true "Institution UUID"
// @Param        role_id        path string true "Role UUID"
// @Param        request        body UpdateRolePermissionsRequest true "Role permissions"
// @Success      200 {object} response.Response{data=InstitutionRoleItem}
// @Router       /institutions/{institution_id}/roles/{role_id}/permissions [put]
func (h *Handler) UpdateRolePermissions(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	authUserID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID is invalid")
		return
	}

	instIDStr := c.Param("institution_id")
	institutionID, err := uuid.Parse(instIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", err.Error())
		return
	}

	roleIDStr := c.Param("role_id")
	roleID, err := uuid.Parse(roleIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid role ID", err.Error())
		return
	}

	var req UpdateRolePermissionsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request payload", err.Error())
		return
	}

	updatedRole, err := h.service.UpdateRolePermissions(c.Request.Context(), authUserID, institutionID, roleID, req.PermissionIDs)
	if err != nil {
		if errors.Is(err, domain.ErrUnauthorizedInstitutionAccess) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionRoleNotFound) {
			response.Error(c, http.StatusNotFound, "Role not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionNotFound) {
			response.Error(c, http.StatusNotFound, "Institution not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrCannotRevokeAdminPermission) {
			response.Error(c, http.StatusBadRequest, "Operation not permitted", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to update role permissions", err.Error())
		return
	}

	item := toRoleItem(updatedRole)
	response.Success(c, http.StatusOK, "Role permissions updated successfully", item)
}

// ToggleRolePermission godoc
// @Summary      Toggle role permission
// @Description  Grant or revoke a specific permission for an institution role.
// @Tags         institutions
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        institution_id path string true "Institution UUID"
// @Param        role_id        path string true "Role UUID"
// @Param        permission_id  path int    true "Permission ID"
// @Param        request        body ToggleRolePermissionRequest true "Toggle state"
// @Success      200 {object} response.Response{data=InstitutionRoleItem}
// @Router       /institutions/{institution_id}/roles/{role_id}/permissions/{permission_id} [put]
func (h *Handler) ToggleRolePermission(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	authUserID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID is invalid")
		return
	}

	instIDStr := c.Param("institution_id")
	institutionID, err := uuid.Parse(instIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", err.Error())
		return
	}

	roleIDStr := c.Param("role_id")
	roleID, err := uuid.Parse(roleIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid role ID", err.Error())
		return
	}

	permIDStr := c.Param("permission_id")
	permID, err := strconv.Atoi(permIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid permission ID", err.Error())
		return
	}

	var req ToggleRolePermissionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request payload", err.Error())
		return
	}

	updatedRole, err := h.service.ToggleRolePermission(c.Request.Context(), authUserID, institutionID, roleID, permID, req.Granted)
	if err != nil {
		if errors.Is(err, domain.ErrUnauthorizedInstitutionAccess) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionRoleNotFound) {
			response.Error(c, http.StatusNotFound, "Role not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrPermissionNotFound) {
			response.Error(c, http.StatusNotFound, "Permission not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionNotFound) {
			response.Error(c, http.StatusNotFound, "Institution not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrCannotRevokeAdminPermission) {
			response.Error(c, http.StatusBadRequest, "Operation not permitted", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to toggle role permission", err.Error())
		return
	}

	item := toRoleItem(updatedRole)
	response.Success(c, http.StatusOK, "Role permission updated successfully", item)
}

func toRoleItem(r *domain.InstitutionRole) InstitutionRoleItem {
	if r == nil {
		return InstitutionRoleItem{}
	}
	desc := ""
	if r.Description != nil {
		desc = *r.Description
	}
	perms := make([]InstitutionPermissionItem, 0, len(r.Permissions))
	for _, p := range r.Permissions {
		perms = append(perms, InstitutionPermissionItem{
			ID:          p.ID,
			Code:        p.Code,
			Module:      p.Module,
			Description: p.Description,
		})
	}
	return InstitutionRoleItem{
		ID:          r.ID,
		Name:        r.Name,
		Slug:        r.Slug,
		Description: desc,
		Permissions: perms,
	}
}

// ValidateInvitation godoc
// @Summary      Validate invitation token
// @Description  Public endpoint to validate an educator invitation token and retrieve safe summary details.
// @Tags         invitations
// @Produce      json
// @Param        token query string true "Raw invitation token"
// @Success      200 {object} response.Response{data=service.InvitationValidationData}
// @Router       /invitations/validate [get]
func (h *Handler) ValidateInvitation(c *gin.Context) {
	token := strings.TrimSpace(c.Query("token"))
	if token == "" {
		response.Error(c, http.StatusBadRequest, "Missing token", "token query parameter is required")
		return
	}

	valData, err := h.service.ValidateInvitation(c.Request.Context(), token)
	if err != nil {
		if errors.Is(err, domain.ErrInvitationNotFound) {
			response.Error(c, http.StatusNotFound, "Invitation not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInvitationExpired) {
			response.Error(c, http.StatusGone, "Invitation has expired", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInvitationAlreadyAccepted) {
			response.Error(c, http.StatusConflict, "Invitation has already been accepted", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInvitationRevoked) {
			response.Error(c, http.StatusGone, "Invitation has been revoked", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to validate invitation", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Invitation validated successfully", valData)
}

// AcceptInvitation godoc
// @Summary      Accept educator invitation
// @Description  Accept an invitation and become an active member of the institution with the assigned role.
// @Tags         invitations
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        request body AcceptInvitationRequest true "Accept invitation payload"
// @Success      200 {object} response.Response
// @Router       /invitations/accept [post]
func (h *Handler) AcceptInvitation(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	authUserID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID is invalid")
		return
	}

	var req AcceptInvitationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request payload", err.Error())
		return
	}

	mem, err := h.service.AcceptInvitation(c.Request.Context(), authUserID, req.Token)
	if err != nil {
		if errors.Is(err, domain.ErrInvitationNotFound) {
			response.Error(c, http.StatusNotFound, "Invitation not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInvitationExpired) {
			response.Error(c, http.StatusGone, "Invitation has expired", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInvitationAlreadyAccepted) {
			response.Error(c, http.StatusConflict, "Invitation has already been accepted", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInvitationRevoked) {
			response.Error(c, http.StatusGone, "Invitation has been revoked", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInvitationEmailMismatch) {
			response.Error(c, http.StatusForbidden, "Email mismatch", err.Error())
			return
		}
		if errors.Is(err, domain.ErrMemberAlreadyExists) {
			response.Error(c, http.StatusConflict, "Already a member", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to accept invitation", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Invitation accepted successfully", mem)
}

// DeclineInvitation godoc
// @Summary      Decline educator invitation
// @Description  Decline an educator invitation.
// @Tags         invitations
// @Accept       json
// @Produce      json
// @Param        request body DeclineInvitationRequest true "Decline invitation payload"
// @Success      200 {object} response.Response
// @Router       /invitations/decline [post]
func (h *Handler) DeclineInvitation(c *gin.Context) {
	token := strings.TrimSpace(c.Query("token"))
	if token == "" {
		var req DeclineInvitationRequest
		if err := c.ShouldBindJSON(&req); err == nil {
			token = req.Token
		}
	}
	if token == "" {
		response.Error(c, http.StatusBadRequest, "Missing token", "invitation token is required")
		return
	}

	err := h.service.DeclineInvitation(c.Request.Context(), token)
	if err != nil {
		if errors.Is(err, domain.ErrInvitationNotFound) {
			response.Error(c, http.StatusNotFound, "Invitation not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInvitationExpired) {
			response.Error(c, http.StatusGone, "Invitation has expired", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInvitationAlreadyAccepted) {
			response.Error(c, http.StatusConflict, "Invitation has already been accepted", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to decline invitation", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Invitation declined successfully", nil)
}

// ResendInvitation godoc
// @Summary      Resend educator invitation
// @Description  Generates a fresh invitation token, updates expiration, and sends a new invitation email.
// @Tags         institutions
// @Produce      json
// @Security     BearerAuth
// @Param        institution_id path string true "Institution UUID"
// @Param        invitation_id path string true "Invitation UUID"
// @Success      200 {object} response.Response{data=InvitationResponseData}
// @Router       /institutions/{institution_id}/invitations/{invitation_id}/resend [post]
func (h *Handler) ResendInvitation(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	authUserID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID is invalid")
		return
	}

	instIDStr := c.Param("institution_id")
	institutionID, err := uuid.Parse(instIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", err.Error())
		return
	}

	invIDStr := c.Param("invitation_id")
	invitationID, err := uuid.Parse(invIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid invitation ID", err.Error())
		return
	}

	inv, _, err := h.service.ResendInvitation(c.Request.Context(), authUserID, institutionID, invitationID)
	if err != nil {
		if errors.Is(err, domain.ErrUnauthorizedToInvite) || errors.Is(err, domain.ErrUnauthorizedInstitutionAccess) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInvitationNotFound) {
			response.Error(c, http.StatusNotFound, "Invitation not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInvitationAlreadyAccepted) || errors.Is(err, domain.ErrMemberAlreadyExists) {
			response.Error(c, http.StatusConflict, "Conflict", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to resend invitation", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Invitation resent successfully", toInvitationResponseData(inv))
}

// RevokeInvitation godoc
// @Summary      Revoke educator invitation
// @Description  Revokes a pending invitation so that it can no longer be used.
// @Tags         institutions
// @Produce      json
// @Security     BearerAuth
// @Param        institution_id path string true "Institution UUID"
// @Param        invitation_id path string true "Invitation UUID"
// @Success      200 {object} response.Response
// @Router       /institutions/{institution_id}/invitations/{invitation_id}/revoke [post]
func (h *Handler) RevokeInvitation(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	authUserID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID is invalid")
		return
	}

	instIDStr := c.Param("institution_id")
	institutionID, err := uuid.Parse(instIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", err.Error())
		return
	}

	invIDStr := c.Param("invitation_id")
	invitationID, err := uuid.Parse(invIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid invitation ID", err.Error())
		return
	}

	err = h.service.RevokeInvitation(c.Request.Context(), authUserID, institutionID, invitationID)
	if err != nil {
		if errors.Is(err, domain.ErrUnauthorizedToInvite) || errors.Is(err, domain.ErrUnauthorizedInstitutionAccess) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInvitationNotFound) {
			response.Error(c, http.StatusNotFound, "Invitation not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInvitationAlreadyAccepted) {
			response.Error(c, http.StatusConflict, "Cannot revoke already accepted invitation", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to revoke invitation", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Invitation revoked successfully", nil)
}

// ListMembers godoc
// @Summary      List institution members
// @Description  List members belonging strictly to the institution with status, role, type filters and pagination.
// @Tags         institutions
// @Produce      json
// @Security     BearerAuth
// @Param        institution_id path string true "Institution UUID"
// @Param        page query int false "Page number"
// @Param        limit query int false "Page size"
// @Param        status query string false "Filter by status (active, pending, suspended, revoked, all)"
// @Param        membership_type query string false "Filter by membership type (employee, contractor, guest)"
// @Param        role query string false "Filter by role slug"
// @Param        type query string false "Filter by type (employee, educator, learner, all)"
// @Param        search query string false "Search query"
// @Success      200 {object} response.Response{data=ListMembersResponseData}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Router       /institutions/{institution_id}/members [get]
func (h *Handler) ListMembers(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	authUserID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID is invalid")
		return
	}

	instIDStr := c.Param("institution_id")
	institutionID, err := uuid.Parse(instIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", err.Error())
		return
	}

	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))
	status := c.Query("status")
	membershipType := c.Query("membership_type")
	role := c.Query("role")
	mType := c.Query("type")
	search := c.Query("search")

	filter := domain.InstitutionMemberFilter{
		Page:           page,
		Limit:          limit,
		Status:         status,
		MembershipType: membershipType,
		RoleSlug:       role,
		Type:           mType,
		Search:         search,
	}

	members, total, err := h.service.ListMembers(c.Request.Context(), authUserID, institutionID, filter)
	if err != nil {
		if errors.Is(err, domain.ErrUnauthorizedInstitutionAccess) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionNotFound) {
			response.Error(c, http.StatusNotFound, "Institution not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to list members", err.Error())
		return
	}

	items := make([]InstitutionMemberResponse, len(members))
	for i, m := range members {
		var joinedStr *string
		if m.JoinedAt != nil {
			s := m.JoinedAt.Format(time.RFC3339)
			joinedStr = &s
		}
		var endedStr *string
		if m.EndedAt != nil {
			s := m.EndedAt.Format(time.RFC3339)
			endedStr = &s
		}

		roles := make([]InstitutionRoleItem, len(m.Roles))
		for ri, r := range m.Roles {
			desc := ""
			if r.Description != nil {
				desc = *r.Description
			}
			roles[ri] = InstitutionRoleItem{
				ID:          r.ID,
				Name:        r.Name,
				Slug:        r.Slug,
				Description: desc,
			}
		}

		items[i] = InstitutionMemberResponse{
			ID:                   m.ID,
			InstitutionID:        m.InstitutionID,
			UserID:               m.UserID,
			Email:                m.Email,
			Name:                 m.Name,
			AvatarURL:            m.AvatarURL,
			Status:               m.Status,
			MembershipType:       m.MembershipType,
			Roles:                roles,
			PrimaryRole:          m.PrimaryRole,
			Department:           m.Department,
			Phone:                m.Phone,
			Bio:                  m.Bio,
			Headline:             m.Headline,
			YearsOfExperience:    m.YearsOfExperience,
			QualificationSummary: m.QualificationSummary,
			Reason:               m.Reason,
			JoinedAt:             joinedStr,
			EndedAt:              endedStr,
			CreatedAt:            m.CreatedAt.Format(time.RFC3339),
			UpdatedAt:            m.UpdatedAt.Format(time.RFC3339),
		}
	}

	totalPages := 0
	if limit > 0 {
		totalPages = int(total) / limit
		if int(total)%limit != 0 {
			totalPages++
		}
	}

	response.Success(c, http.StatusOK, "Members retrieved successfully", ListMembersResponseData{
		Items:      items,
		Total:      total,
		Page:       page,
		Limit:      limit,
		TotalPages: totalPages,
	})
}

// GetMemberByID godoc
// @Summary      Get single institution member details
// @Description  Get detailed information for a specific member strictly within the institution.
// @Tags         institutions
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        institution_id path string true "Institution UUID"
// @Param        member_id path string true "Membership UUID"
// @Success      200 {object} response.Response{data=InstitutionMemberResponse}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Router       /institutions/{institution_id}/members/{member_id} [get]
func (h *Handler) GetMemberByID(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	authUserID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID is invalid")
		return
	}

	instIDStr := c.Param("institution_id")
	institutionID, err := uuid.Parse(instIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", err.Error())
		return
	}

	memberIDStr := c.Param("member_id")
	memberID, err := uuid.Parse(memberIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid member ID", err.Error())
		return
	}

	m, err := h.service.GetMemberByID(c.Request.Context(), authUserID, institutionID, memberID)
	if err != nil {
		if errors.Is(err, domain.ErrUnauthorizedInstitutionAccess) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionNotFound) {
			response.Error(c, http.StatusNotFound, "Institution not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionMembershipNotFound) {
			response.Error(c, http.StatusNotFound, "Member not found in this institution", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve member details", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Member retrieved successfully", toMemberResponse(m))
}

// UpdateMemberStatus godoc
// @Summary      Update institution member status
// @Description  Update member status (active, suspended, revoked).
// @Tags         institutions
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        institution_id path string true "Institution UUID"
// @Param        member_id path string true "Membership UUID"
// @Param        request body UpdateMemberStatusRequest true "Status update payload"
// @Success      200 {object} response.Response
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Router       /institutions/{institution_id}/members/{member_id}/status [patch]
func (h *Handler) UpdateMemberStatus(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	authUserID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID is invalid")
		return
	}

	instIDStr := c.Param("institution_id")
	institutionID, err := uuid.Parse(instIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", err.Error())
		return
	}

	memberIDStr := c.Param("member_id")
	memberID, err := uuid.Parse(memberIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid member ID", err.Error())
		return
	}

	var req UpdateMemberStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request body", err.Error())
		return
	}

	var reasonStr []string
	if req.Reason != nil && strings.TrimSpace(*req.Reason) != "" {
		reasonStr = append(reasonStr, strings.TrimSpace(*req.Reason))
	}

	err = h.service.UpdateMemberStatus(c.Request.Context(), authUserID, institutionID, memberID, req.Status, reasonStr...)
	if err != nil {
		if errors.Is(err, domain.ErrUnauthorizedInstitutionAccess) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionNotFound) {
			response.Error(c, http.StatusNotFound, "Institution not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionMembershipNotFound) {
			response.Error(c, http.StatusNotFound, "Member not found in this institution", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInvalidMemberStatus) {
			response.Error(c, http.StatusBadRequest, "Invalid status", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to update member status", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Member status updated successfully", nil)
}

// toMemberResponse maps domain.InstitutionMember to InstitutionMemberResponse.
func toMemberResponse(m *domain.InstitutionMember) InstitutionMemberResponse {
	if m == nil {
		return InstitutionMemberResponse{}
	}
	var joinedStr *string
	if m.JoinedAt != nil {
		s := m.JoinedAt.Format(time.RFC3339)
		joinedStr = &s
	}
	var endedStr *string
	if m.EndedAt != nil {
		s := m.EndedAt.Format(time.RFC3339)
		endedStr = &s
	}

	roles := make([]InstitutionRoleItem, len(m.Roles))
	for ri, r := range m.Roles {
		desc := ""
		if r.Description != nil {
			desc = *r.Description
		}
		roles[ri] = InstitutionRoleItem{
			ID:          r.ID,
			Name:        r.Name,
			Slug:        r.Slug,
			Description: desc,
		}
	}

	return InstitutionMemberResponse{
		ID:                   m.ID,
		InstitutionID:        m.InstitutionID,
		UserID:               m.UserID,
		Email:                m.Email,
		Name:                 m.Name,
		AvatarURL:            m.AvatarURL,
		Status:               m.Status,
		MembershipType:       m.MembershipType,
		Roles:                roles,
		PrimaryRole:          m.PrimaryRole,
		Department:           m.Department,
		Phone:                m.Phone,
		Bio:                  m.Bio,
		Headline:             m.Headline,
		YearsOfExperience:    m.YearsOfExperience,
		QualificationSummary: m.QualificationSummary,
		Reason:               m.Reason,
		JoinedAt:             joinedStr,
		EndedAt:              endedStr,
		CreatedAt:            m.CreatedAt.Format(time.RFC3339),
		UpdatedAt:            m.UpdatedAt.Format(time.RFC3339),
	}
}

// ListAdminInstitutionRoles godoc
// @Summary      List roles provisioned for an institution (Admin)
// @Description  Platform administrator retrieves all roles belonging to a specific institution.
// @Tags         admin
// @Produce      json
// @Security     BearerAuth
// @Param        institution_id path string true "Institution UUID"
// @Success      200 {object} response.Response{data=[]InstitutionRoleItem}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/institutions/{institution_id}/roles [get]
func (h *Handler) ListAdminInstitutionRoles(c *gin.Context) {
	instIDStr := c.Param("institution_id")
	institutionID, err := uuid.Parse(instIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", err.Error())
		return
	}

	roles, err := h.service.GetRolesByInstitutionID(c.Request.Context(), institutionID)
	if err != nil {
		if errors.Is(err, domain.ErrInstitutionNotFound) {
			response.Error(c, http.StatusNotFound, "Institution not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve roles", err.Error())
		return
	}

	items := make([]InstitutionRoleItem, 0, len(roles))
	for _, r := range roles {
		items = append(items, toRoleItem(&r))
	}

	response.Success(c, http.StatusOK, "Institution roles retrieved successfully", items)
}

// AssignAdminInstitutionRole godoc
// @Summary      Assign or provision role to an institution (Admin)
// @Description  Platform administrator provisions a platform or custom role to a specific institution.
// @Tags         admin
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        institution_id path string true "Institution UUID"
// @Param        request body AssignInstitutionRoleRequest true "Role assignment details"
// @Success      200 {object} response.Response{data=InstitutionRoleItem}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/institutions/{institution_id}/roles [post]
func (h *Handler) AssignAdminInstitutionRole(c *gin.Context) {
	instIDStr := c.Param("institution_id")
	institutionID, err := uuid.Parse(instIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", err.Error())
		return
	}

	var req AssignInstitutionRoleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request payload", err.Error())
		return
	}

	if req.PlatformRoleID != nil && *req.PlatformRoleID > 0 {
		assigned, err := h.service.AssignPlatformRoleToInstitutions(c.Request.Context(), *req.PlatformRoleID, []uuid.UUID{institutionID})
		if err != nil {
			if errors.Is(err, domain.ErrPlatformRoleNotFound) {
				response.Error(c, http.StatusNotFound, "Platform role not found", err.Error())
				return
			}
			if errors.Is(err, domain.ErrInstitutionNotFound) {
				response.Error(c, http.StatusNotFound, "Institution not found", err.Error())
				return
			}
			response.Error(c, http.StatusInternalServerError, "Failed to assign platform role to institution", err.Error())
			return
		}
		if len(assigned) > 0 {
			response.Success(c, http.StatusOK, "Role assigned to institution successfully", toRoleItem(assigned[0]))
			return
		}
	}

	desc := ""
	if req.Description != nil {
		desc = *req.Description
	}

	role, err := h.service.AssignRoleToInstitution(c.Request.Context(), institutionID, req.Name, req.Slug, desc, req.PermissionIDs)
	if err != nil {
		if errors.Is(err, domain.ErrInstitutionNotFound) {
			response.Error(c, http.StatusNotFound, "Institution not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrRoleNameRequired) {
			response.Error(c, http.StatusBadRequest, "Role name is required", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to assign role to institution", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Role assigned to institution successfully", toRoleItem(role))
}

// DeleteAdminInstitutionRole godoc
// @Summary      Delete role from an institution (Admin)
// @Description  Platform administrator removes an institution role if eligible.
// @Tags         admin
// @Produce      json
// @Security     BearerAuth
// @Param        institution_id path string true "Institution UUID"
// @Param        role_id path string true "Role UUID"
// @Success      200 {object} response.Response
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      409 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/institutions/{institution_id}/roles/{role_id} [delete]
func (h *Handler) DeleteAdminInstitutionRole(c *gin.Context) {
	instIDStr := c.Param("institution_id")
	institutionID, err := uuid.Parse(instIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", err.Error())
		return
	}

	roleIDStr := c.Param("role_id")
	roleID, err := uuid.Parse(roleIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid role ID", err.Error())
		return
	}

	err = h.service.DeleteInstitutionRole(c.Request.Context(), institutionID, roleID)
	if err != nil {
		if errors.Is(err, domain.ErrInstitutionNotFound) {
			response.Error(c, http.StatusNotFound, "Institution not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionRoleNotFound) {
			response.Error(c, http.StatusNotFound, "Institution role not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrCannotDeleteSystemRole) {
			response.Error(c, http.StatusBadRequest, "Cannot delete standard system role", err.Error())
			return
		}
		if errors.Is(err, domain.ErrRoleInUse) {
			response.Error(c, http.StatusConflict, "Role is currently assigned to one or more members", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to delete institution role", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Institution role deleted successfully", nil)
}

// AssignPlatformRoleToInstitutions godoc
// @Summary      Batch assign platform role to institutions (Admin)
// @Description  Assign a platform role and sync its permissions across multiple institutions.
// @Tags         admin
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        role_id path int true "Platform Role ID"
// @Param        request body BatchAssignPlatformRoleRequest true "Target institutions"
// @Success      200 {object} response.Response
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/roles/{role_id}/assign-institutions [post]
func (h *Handler) AssignPlatformRoleToInstitutions(c *gin.Context) {
	roleIDStr := c.Param("role_id")
	roleID, err := strconv.Atoi(roleIDStr)
	if err != nil || roleID <= 0 {
		response.Error(c, http.StatusBadRequest, "Invalid platform role ID", "Role ID must be a positive integer")
		return
	}

	var req BatchAssignPlatformRoleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request payload", err.Error())
		return
	}

	if len(req.InstitutionIDs) == 0 {
		response.Error(c, http.StatusBadRequest, "Invalid request payload", "At least one institution ID is required")
		return
	}

	roles, err := h.service.AssignPlatformRoleToInstitutions(c.Request.Context(), roleID, req.InstitutionIDs)
	if err != nil {
		if errors.Is(err, domain.ErrPlatformRoleNotFound) {
			response.Error(c, http.StatusNotFound, "Platform role not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to batch assign platform role to institutions", err.Error())
		return
	}

	items := make([]InstitutionRoleItem, 0, len(roles))
	for _, r := range roles {
		if r != nil {
			items = append(items, toRoleItem(r))
		}
	}

	response.Success(c, http.StatusOK, "Platform role assigned to institutions successfully", gin.H{
		"assigned_count": len(items),
		"roles":          items,
	})
}

// AssignMemberRole godoc
// @Summary      Assign role to educator member
// @Description  Institution representative assigns/changes an educator's role within the institution.
// @Tags         institutions
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        institution_id path string true "Institution UUID"
// @Param        member_id path string true "Member UUID"
// @Param        request body AssignMemberRoleRequest true "Role assignment"
// @Success      200 {object} response.Response{data=InstitutionMemberResponse}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /institutions/{institution_id}/members/{member_id}/roles [put]
func (h *Handler) AssignMemberRole(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	authUserID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID is invalid")
		return
	}

	instIDStr := c.Param("institution_id")
	institutionID, err := uuid.Parse(instIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid institution ID", err.Error())
		return
	}

	memberIDStr := c.Param("member_id")
	memberID, err := uuid.Parse(memberIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid member ID", err.Error())
		return
	}

	var req AssignMemberRoleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid request payload", err.Error())
		return
	}

	updatedMember, err := h.service.AssignMemberRole(c.Request.Context(), authUserID, institutionID, memberID, req.RoleID)
	if err != nil {
		if errors.Is(err, domain.ErrUnauthorizedInstitutionAccess) {
			response.Error(c, http.StatusForbidden, "Forbidden", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionNotFound) {
			response.Error(c, http.StatusNotFound, "Institution not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionMembershipNotFound) {
			response.Error(c, http.StatusNotFound, "Member not found in this institution", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInstitutionRoleNotFound) {
			response.Error(c, http.StatusNotFound, "Role not found in this institution", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to assign member role", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Member role assigned successfully", toMemberResponse(updatedMember))
}



