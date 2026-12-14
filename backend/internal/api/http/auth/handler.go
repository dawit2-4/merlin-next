package auth

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/middleware"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/response"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/security"
	"github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/auth/service"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type Handler struct {
	service    service.Service
	jwtManager *security.JWTManager
}

func NewHandler(service service.Service, jwtManager ...*security.JWTManager) *Handler {
	var jm *security.JWTManager
	if len(jwtManager) > 0 {
		jm = jwtManager[0]
	}
	return &Handler{service: service, jwtManager: jm}
}

func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	rg.POST("/uploads", h.UploadDocument)
	auth := rg.Group("/auth")
	{
		auth.POST("/register", h.Register)
		auth.POST("/login", h.Login)
		auth.GET("/lockout-status", h.CheckLockoutStatus)
		// Full user record incl. profiles (email, phone, date of birth):
		// authenticated and owner-only. The handler also fails closed
		// without a user context, so the no-JWT branch below can never
		// serve it anonymously.
		if h.jwtManager != nil {
			authUsers := auth.Group("", middleware.Authenticate(h.jwtManager))
			authUsers.GET("/users/:id", h.GetUserWithProfiles)
		} else {
			auth.GET("/users/:id", h.GetUserWithProfiles)
		}
		auth.POST("/verify-email", h.VerifyEmail)
		auth.GET("/verify-email", h.VerifyEmailGet)
		auth.POST("/resend-verification", h.ResendVerification)
		auth.POST("/upload", h.UploadDocument)

		profiles := auth.Group("/profiles")
		{
			profiles.POST("/learner/:userId", h.CreateLearnerProfile)
			profiles.POST("/educator/:userId", h.CreateEducatorProfile)
			profiles.POST("/parent/:userId", h.CreateParentProfile)
			profiles.POST("/link-parent", h.LinkParent)

			// Authenticated Institution Representative Profile
			if h.jwtManager != nil {
				authProfiles := profiles.Group("", middleware.Authenticate(h.jwtManager))
				authProfiles.POST("/institution-representative/:user_id", h.CreateInstitutionRepresentativeProfile)
				authProfiles.POST("/institution-representative", h.CreateInstitutionRepresentativeProfile)
				authProfiles.GET("/institution-representative/me", h.GetMyInstitutionRepresentativeProfile)
				authProfiles.GET("/institution-representative", h.GetMyInstitutionRepresentativeProfile)
				// Edit own learner profile (owner-only via JWT user ID;
				// the handler also fails closed without a user context).
				authProfiles.PATCH("/learner/me", h.UpdateMyLearnerProfile)
			} else {
				profiles.POST("/institution-representative/:user_id", h.CreateInstitutionRepresentativeProfile)
				profiles.POST("/institution-representative", h.CreateInstitutionRepresentativeProfile)
				profiles.GET("/institution-representative/me", h.GetMyInstitutionRepresentativeProfile)
				profiles.GET("/institution-representative", h.GetMyInstitutionRepresentativeProfile)
				profiles.PATCH("/learner/me", h.UpdateMyLearnerProfile)
			}
		}

		// Dedicated Institution Representative Profiles endpoints:
		// POST /api/v1/institution-representative-profiles
		// GET  /api/v1/institution-representative-profiles/me
		if h.jwtManager != nil {
			repGroup := rg.Group("/institution-representative-profiles", middleware.Authenticate(h.jwtManager))
			repGroup.POST("", h.CreateInstitutionRepresentativeProfile)
			repGroup.GET("/me", h.GetMyInstitutionRepresentativeProfile)
			repGroup.GET("", h.GetMyInstitutionRepresentativeProfile)
		} else {
			repGroup := rg.Group("/institution-representative-profiles")
			repGroup.POST("", h.CreateInstitutionRepresentativeProfile)
			repGroup.GET("/me", h.GetMyInstitutionRepresentativeProfile)
			repGroup.GET("", h.GetMyInstitutionRepresentativeProfile)
		}
	}
}

// Register godoc
// @Summary      Register a new user
// @Description  Create a new user account with email and password complexity check (min 8 chars, 1 uppercase, 1 lowercase, 1 digit, 1 special char)
// @Tags         auth
// @Accept       json
// @Produce      json
// @Param        request body RegisterRequest true "Registration payload"
// @Success      201 {object} response.Response{data=domain.User}
// @Failure      400 {object} response.Response
// @Failure      409 {object} response.Response
// @Failure      422 {object} response.Response
// @Router       /auth/register [post]
func (h *Handler) Register(c *gin.Context) {
	var req RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	user, err := h.service.Register(c.Request.Context(), req.Email, req.Password, req.PhoneNumber)
	if err != nil {
		if errors.Is(err, domain.ErrInvalidPasswordComplexity) || errors.Is(err, domain.ErrInvalidEmailFormat) {
			response.Error(c, http.StatusUnprocessableEntity, "Validation failed", err.Error())
			return
		}
		if errors.Is(err, domain.ErrEmailAlreadyExists) {
			response.Error(c, http.StatusConflict, "This email address is already registered", domain.ErrEmailAlreadyExists.Error())
			return
		}
		if errors.Is(err, domain.ErrPhoneAlreadyExists) {
			response.Error(c, http.StatusConflict, "This phone number is already registered", domain.ErrPhoneAlreadyExists.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to register user", err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "User registered successfully", user)
}

// Login godoc
// @Summary      Login user
// @Description  Authenticate user with email and password, returning JWT access token
// @Tags         auth
// @Accept       json
// @Produce      json
// @Param        request body LoginRequest true "Login credentials"
// @Success      200 {object} response.Response{data=LoginResponse}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Router       /auth/login [post]
func (h *Handler) Login(c *gin.Context) {
	var req LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.Error(c, http.StatusUnauthorized, "Invalid email or password. Please verify your credentials and try again.", domain.ErrInvalidCredentials.Error())
		return
	}

	result, err := h.service.Login(c.Request.Context(), req.Email, req.Password)
	if err != nil {
		if errors.Is(err, domain.ErrAccountLocked) {
			response.Error(c, http.StatusTooManyRequests, "Too many failed login attempts. Please come back after 5 minutes.", domain.ErrAccountLocked.Error())
			return
		}
		if errors.Is(err, domain.ErrInvalidCredentials) {
			response.Error(c, http.StatusUnauthorized, "Invalid email or password. Please verify your credentials and try again.", domain.ErrInvalidCredentials.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Login failed", err.Error())
		return
	}

	resp := LoginResponse{
		User:        result.User,
		AccessToken: result.AccessToken,
		TokenType:   result.TokenType,
		ExpiresIn:   result.ExpiresIn,
	}

	response.Success(c, http.StatusOK, "Login successful", resp)
}

type LockoutStatusResponse struct {
	Locked bool `json:"locked"`
}

// CheckLockoutStatus godoc
// @Summary      Check account lockout status
// @Description  Check whether a user account is temporarily locked due to consecutive failed login attempts
// @Tags         auth
// @Produce      json
// @Param        email query string false "User email address"
// @Success      200 {object} response.Response{data=LockoutStatusResponse}
// @Router       /auth/lockout-status [get]
func (h *Handler) CheckLockoutStatus(c *gin.Context) {
	email := strings.TrimSpace(strings.ToLower(c.Query("email")))
	if email == "" {
		response.Success(c, http.StatusOK, "Lockout status checked", LockoutStatusResponse{Locked: false})
		return
	}

	locked, err := h.service.IsAccountLocked(c.Request.Context(), email)
	if err != nil {
		response.Success(c, http.StatusOK, "Lockout status checked", LockoutStatusResponse{Locked: false})
		return
	}

	response.Success(c, http.StatusOK, "Lockout status checked", LockoutStatusResponse{Locked: locked})
}

// VerifyEmail godoc
// @Summary      Verify user email
// @Description  Confirm user email using either a 6-digit code or token
// @Tags         auth
// @Accept       json
// @Produce      json
// @Param        request body VerifyEmailRequest true "Verification payload"
// @Success      200 {object} response.Response{data=domain.User}
// @Failure      400 {object} response.Response
// @Router       /auth/verify-email [post]
func (h *Handler) VerifyEmail(c *gin.Context) {
	var req VerifyEmailRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	user, err := h.service.VerifyEmail(c.Request.Context(), req.Email, req.Code)
	if err != nil {
		if errors.Is(err, domain.ErrInvalidVerificationCode) {
			response.Error(c, http.StatusBadRequest, "Verification failed", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to verify email", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Email verified successfully", user)
}

// VerifyEmailGet godoc
// @Summary      Verify email via link redirect
// @Description  Redirect user from verification email link directly to frontend OTP verification page
// @Tags         auth
// @Param        email query string false "User email address"
// @Success      307 {string} string "Temporary Redirect"
// @Router       /auth/verify-email [get]
func (h *Handler) VerifyEmailGet(c *gin.Context) {
	email := c.Query("email")
	c.Redirect(http.StatusTemporaryRedirect, "http://localhost:3000/verify-email?email="+email)
}

// ResendVerification godoc
// @Summary      Resend email verification
// @Description  Dispatch a fresh verification code and email to user inbox
// @Tags         auth
// @Accept       json
// @Produce      json
// @Param        request body ResendVerificationRequest true "Email payload"
// @Success      200 {object} response.Response
// @Failure      400 {object} response.Response
// @Router       /auth/resend-verification [post]
func (h *Handler) ResendVerification(c *gin.Context) {
	var req ResendVerificationRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	if err := h.service.ResendVerification(c.Request.Context(), req.Email); err != nil {
		if errors.Is(err, domain.ErrEmailAlreadyVerified) {
			response.Error(c, http.StatusBadRequest, "Already verified", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to resend verification email", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Verification email dispatched successfully", nil)
}

// GetUserWithProfiles godoc
// @Summary      Get user by ID
// @Description  Get user account details along with any attached profiles (Learner, Educator, Parent). Owner-only: the authenticated user may only retrieve their own record. Admins use /admin/users/{id} instead.
// @Tags         auth
// @Produce      json
// @Param        id path string true "User UUID"
// @Success      200 {object} response.Response{data=domain.User}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Router       /auth/users/{id} [get]
func (h *Handler) GetUserWithProfiles(c *gin.Context) {
	// The response carries private information (email, phone, date of
	// birth, verification documents), so it is owner-only and fails
	// closed without an authenticated user context.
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

	idStr := c.Param("id")
	userID, err := uuid.Parse(idStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid user ID format", err.Error())
		return
	}
	if userID != authUserID {
		response.Error(c, http.StatusForbidden, "Forbidden", "You can only access your own account")
		return
	}

	user, err := h.service.GetUserWithProfiles(c.Request.Context(), userID)
	if err != nil {
		if errors.Is(err, domain.ErrUserNotFound) {
			response.Error(c, http.StatusNotFound, "User not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to fetch user", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "User retrieved successfully", user)
}

// CreateLearnerProfile godoc
// @Summary      Create learner profile
// @Description  Attach a learner/student profile to an existing user account
// @Tags         auth
// @Accept       json
// @Produce      json
// @Param        userId path string true "User UUID"
// @Param        request body CreateLearnerProfileRequest true "Learner profile payload"
// @Success      201 {object} response.Response{data=domain.LearnerProfile}
// @Failure      400 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      409 {object} response.Response
// @Router       /auth/profiles/learner/{userId} [post]
func (h *Handler) CreateLearnerProfile(c *gin.Context) {
	userID, err := uuid.Parse(c.Param("userId"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid user ID format", err.Error())
		return
	}

	var req CreateLearnerProfileRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	// Support both "2006-01-02" and RFC3339 formats
	cleanDob := strings.TrimSpace(req.DateOfBirth)
	dob, err := time.Parse("2006-01-02", cleanDob)
	if err != nil {
		dob, err = time.Parse(time.RFC3339, cleanDob)
		if err != nil {
			response.Error(c, http.StatusBadRequest, "Invalid date of birth format. Use YYYY-MM-DD or RFC3339", err.Error())
			return
		}
	}

	profile, err := h.service.CreateLearnerProfile(c.Request.Context(), userID, service.CreateLearnerInput{
		FirstName:                req.FirstName,
		LastName:                 req.LastName,
		GradeLevel:               req.GradeLevel,
		DateOfBirth:              dob,
		VerificationDocumentURL:  req.VerificationDocumentURL,
		VerificationDocumentName: req.VerificationDocumentName,
		VerificationDocumentType: req.VerificationDocumentType,
	})
	if err != nil {
		if errors.Is(err, domain.ErrUserNotFound) {
			response.Error(c, http.StatusNotFound, err.Error(), err.Error())
			return
		}
		if errors.Is(err, domain.ErrProfileAlreadyExists) {
			response.Error(c, http.StatusConflict, err.Error(), err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to create learner profile", err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Learner profile created successfully", profile)
}

// CreateEducatorProfile godoc
// @Summary      Create educator profile
// @Description  Attach an educator profile to an existing user account
// @Tags         auth
// @Accept       json
// @Produce      json
// @Param        userId path string true "User UUID"
// @Param        request body CreateEducatorProfileRequest true "Educator profile payload"
// @Success      201 {object} response.Response{data=domain.EducatorProfile}
// @Failure      400 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      409 {object} response.Response
// @Router       /auth/profiles/educator/{userId} [post]
func (h *Handler) CreateEducatorProfile(c *gin.Context) {
	userID, err := uuid.Parse(c.Param("userId"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid user ID format", err.Error())
		return
	}

	var req CreateEducatorProfileRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	profile, err := h.service.CreateEducatorProfile(c.Request.Context(), userID, service.CreateEducatorInput{
		DisplayName:          req.DisplayName,
		Headline:             req.Headline,
		Bio:                  req.Bio,
		QualificationSummary: req.QualificationSummary,
		YearsOfExperience:    req.YearsOfExperience,
	})
	if err != nil {
		if errors.Is(err, domain.ErrUserNotFound) {
			response.Error(c, http.StatusNotFound, err.Error(), err.Error())
			return
		}
		if errors.Is(err, domain.ErrProfileAlreadyExists) {
			response.Error(c, http.StatusConflict, err.Error(), err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to create educator profile", err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Educator profile created successfully", profile)
}

// CreateParentProfile godoc
// @Summary      Create parent profile
// @Description  Attach a parent profile to an existing user account
// @Tags         auth
// @Produce      json
// @Param        userId path string true "User UUID"
// @Success      201 {object} response.Response{data=domain.ParentProfile}
// @Failure      400 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      409 {object} response.Response
// @Router       /auth/profiles/parent/{userId} [post]
func (h *Handler) CreateParentProfile(c *gin.Context) {
	userID, err := uuid.Parse(c.Param("userId"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid user ID format", err.Error())
		return
	}

	profile, err := h.service.CreateParentProfile(c.Request.Context(), userID)
	if err != nil {
		if errors.Is(err, domain.ErrUserNotFound) {
			response.Error(c, http.StatusNotFound, err.Error(), err.Error())
			return
		}
		if errors.Is(err, domain.ErrProfileAlreadyExists) {
			response.Error(c, http.StatusConflict, err.Error(), err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to create parent profile", err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Parent profile created successfully", profile)
}

// CreateInstitutionRepresentativeProfile godoc
// @Summary      Create institution representative profile
// @Description  Create an institution representative profile for the authenticated user. User ID is extracted from authentication token.
// @Tags         auth
// @Produce      json
// @Security     BearerAuth
// @Param        user_id path string false "User UUID (must match authenticated user if provided)"
// @Success      201 {object} response.Response{data=internal_modules_auth_domain.InstitutionRepresentativeProfile}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      409 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /auth/profiles/institution-representative/{user_id} [post]
func (h *Handler) CreateInstitutionRepresentativeProfile(c *gin.Context) {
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

	// If user_id is provided in the URL path, verify that it matches the authenticated user ID
	paramUserID := c.Param("user_id")
	if paramUserID == "" {
		paramUserID = c.Param("userId")
	}
	if paramUserID != "" {
		parsedParamID, err := uuid.Parse(paramUserID)
		if err != nil {
			response.Error(c, http.StatusBadRequest, "Invalid user ID format in path", err.Error())
			return
		}
		if parsedParamID != authUserID {
			response.Error(c, http.StatusForbidden, "Forbidden", "Cannot create institution representative profile for another user")
			return
		}
	}

	profile, err := h.service.CreateInstitutionRepresentativeProfile(c.Request.Context(), authUserID)
	if err != nil {
		if errors.Is(err, domain.ErrUserNotFound) {
			response.Error(c, http.StatusNotFound, "User not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrProfileAlreadyExists) {
			response.Error(c, http.StatusConflict, "Profile already exists", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to create institution representative profile", err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Institution representative profile created successfully", profile)
}

// GetMyInstitutionRepresentativeProfile godoc
// @Summary      Get my institution representative profile
// @Description  Get the authenticated user's institution representative profile
// @Tags         auth
// @Produce      json
// @Security     BearerAuth
// @Success      200 {object} response.Response{data=internal_modules_auth_domain.InstitutionRepresentativeProfile}
// @Failure      401 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /institution-representative-profiles/me [get]
func (h *Handler) GetMyInstitutionRepresentativeProfile(c *gin.Context) {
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

	profile, err := h.service.GetInstitutionRepresentativeProfile(c.Request.Context(), authUserID)
	if err != nil {
		if errors.Is(err, domain.ErrInstitutionRepNotFound) || errors.Is(err, domain.ErrUserNotFound) {
			response.Error(c, http.StatusNotFound, "Institution representative profile not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve institution representative profile", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Institution representative profile retrieved successfully", profile)
}

// UpdateMyLearnerProfile godoc
// @Summary      Update my learner profile
// @Description  Edit the signed-in learner's own profile (first name, last name, grade level). Owner-only: the profile is resolved from the JWT user ID, never a client-supplied ID. Email and date of birth are not editable here.
// @Tags         auth
// @Accept       json
// @Produce      json
// @Param        request body UpdateLearnerProfileRequest true "Editable learner profile fields"
// @Success      200 {object} response.Response{data=domain.LearnerProfile}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      404 {object} response.Response
// @Router       /auth/profiles/learner/me [patch]
func (h *Handler) UpdateMyLearnerProfile(c *gin.Context) {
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

	// Strict decoding: unknown fields (email, date_of_birth,
	// verification_status, user_id, ...) and wrong types are rejected
	// outright instead of being silently ignored, so a manipulated
	// payload can never smuggle a protected field past this endpoint.
	var req UpdateLearnerProfileRequest
	decoder := json.NewDecoder(c.Request.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	profile, err := h.service.UpdateLearnerProfile(c.Request.Context(), authUserID, service.UpdateLearnerProfileInput{
		FirstName:  req.FirstName,
		LastName:   req.LastName,
		GradeLevel: req.GradeLevel,
	})
	if err != nil {
		if errors.Is(err, domain.ErrLearnerNotFound) || errors.Is(err, domain.ErrUserNotFound) {
			response.Error(c, http.StatusNotFound, "Learner profile not found", err.Error())
			return
		}
		if errors.Is(err, domain.ErrInvalidProfileField) {
			response.Error(c, http.StatusBadRequest, "Invalid profile field", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to update learner profile", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Learner profile updated successfully", profile)
}

// LinkParent godoc
// @Summary      Link parent to learner
// @Description  Associate a parent profile with a learner profile (max 2 parents per learner)
// @Tags         auth
// @Accept       json
// @Produce      json
// @Param        request body LinkParentRequest true "Parent-learner link payload"
// @Success      200 {object} response.Response
// @Failure      400 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      409 {object} response.Response
// @Router       /auth/profiles/link-parent [post]
func (h *Handler) LinkParent(c *gin.Context) {
	var req LinkParentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	err := h.service.LinkParentToLearner(c.Request.Context(), req.LearnerProfileID, req.ParentProfileID, req.RelationshipType)
	if err != nil {
		if errors.Is(err, domain.ErrLearnerNotFound) || errors.Is(err, domain.ErrParentNotFound) {
			response.Error(c, http.StatusNotFound, err.Error(), err.Error())
			return
		}
		if errors.Is(err, domain.ErrMaxParentsReached) || errors.Is(err, domain.ErrParentAlreadyLinked) || errors.Is(err, domain.ErrSelfParentLinkInvalid) {
			response.Error(c, http.StatusConflict, err.Error(), err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to link parent to learner", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Parent linked to learner successfully", nil)
}

type UploadResponse struct {
	FileURL  string `json:"file_url"`
	FileName string `json:"file_name"`
	FileSize int64  `json:"file_size"`
}

// UploadDocument godoc
// @Summary      Upload verification or educational document
// @Description  Upload an allowed document (PDF, PNG, JPG, JPEG, WEBP, DOC, DOCX) up to 10MB
// @Tags         auth
// @Accept       multipart/form-data
// @Produce      json
// @Param        file formData file true "Document file to upload"
// @Success      200 {object} response.Response{data=UploadResponse}
// @Failure      400 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /auth/upload [post]
// @Router       /uploads [post]
func (h *Handler) UploadDocument(c *gin.Context) {
	file, err := c.FormFile("file")
	if err != nil {
		response.Error(c, http.StatusBadRequest, "No file uploaded", err.Error())
		return
	}

	// 10 MB limit check
	if file.Size > 10*1024*1024 {
		response.Error(c, http.StatusBadRequest, "File size exceeds 10MB limit", "File size too large")
		return
	}

	// Check allowed extensions
	ext := strings.ToLower(filepath.Ext(file.Filename))
	allowed := map[string]bool{
		".pdf": true, ".png": true, ".jpg": true, ".jpeg": true, ".webp": true, ".doc": true, ".docx": true,
	}
	if !allowed[ext] {
		response.Error(c, http.StatusBadRequest, "Invalid file format", "Allowed formats: PDF, PNG, JPG, JPEG, WEBP, DOC, DOCX")
		return
	}

	// Ensure upload directory exists
	uploadDir := "./uploads/documents"
	if err := os.MkdirAll(uploadDir, 0755); err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to create upload directory", err.Error())
		return
	}

	// Generate safe filename: <uuid>_<clean_filename>
	cleanName := filepath.Base(file.Filename)
	// replace spaces with underscores
	cleanName = strings.ReplaceAll(cleanName, " ", "_")
	uniqueFilename := fmt.Sprintf("%s_%s", uuid.New().String(), cleanName)
	dst := filepath.Join(uploadDir, uniqueFilename)

	if err := c.SaveUploadedFile(file, dst); err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to save file", err.Error())
		return
	}

	fileURL := fmt.Sprintf("/uploads/documents/%s", uniqueFilename)

	response.Success(c, http.StatusOK, "File uploaded successfully", gin.H{
		"file_url":  fileURL,
		"file_name": file.Filename,
		"file_size": file.Size,
	})
}
