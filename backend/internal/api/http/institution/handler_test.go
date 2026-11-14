package institution_test

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"os"
	"sync"
	"testing"
	"time"

	instDelivery "github.com/adadiko-org/NEXT/backend/internal/api/http/institution"
	emailInfra "github.com/adadiko-org/NEXT/backend/internal/infrastructure/email"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/middleware"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/security"
	authDomain "github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/institution/domain"
	instRepo "github.com/adadiko-org/NEXT/backend/internal/modules/institution/repository"
	instService "github.com/adadiko-org/NEXT/backend/internal/modules/institution/service"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

type mockService struct {
	registerFn           func(ctx context.Context, userID uuid.UUID, input instService.RegisterInstitutionInput) (*domain.Institution, error)
	submitVerificationFn func(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, input instService.SubmitVerificationInput) (*domain.InstitutionVerificationRequest, error)
}

func (m *mockService) RegisterInstitution(ctx context.Context, userID uuid.UUID, input instService.RegisterInstitutionInput) (*domain.Institution, error) {
	if m.registerFn != nil {
		return m.registerFn(ctx, userID, input)
	}
	instID := uuid.New()
	repID := uuid.New()
	email := input.ContactEmail
	phone := input.ContactPhone
	region := input.Region
	city := input.City
	address := input.Address

	return &domain.Institution{
		ID:               instID,
		Name:             input.Name,
		Slug:             domain.GenerateSlug(input.Name),
		InstitutionType:  input.InstitutionType,
		Status:           domain.InstitutionStatusPending,
		RepresentativeID: &repID,
		Profile: &domain.InstitutionProfile{
			InstitutionID: instID,
			ContactEmail:  &email,
			ContactPhone:  &phone,
			Region:        &region,
			City:          &city,
			Address:       &address,
		},
	}, nil
}

func (m *mockService) GetInstitutionByID(ctx context.Context, id uuid.UUID) (*domain.Institution, error) {
	return nil, nil
}

func (m *mockService) GetInstitutionBySlug(ctx context.Context, slug string) (*domain.Institution, error) {
	return nil, nil
}

func (m *mockService) SubmitVerificationRequest(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, input instService.SubmitVerificationInput) (*domain.InstitutionVerificationRequest, error) {
	if m.submitVerificationFn != nil {
		return m.submitVerificationFn(ctx, authUserID, institutionID, input)
	}
	now := time.Now().UTC()
	repID := uuid.New()
	return &domain.InstitutionVerificationRequest{
		ID:               uuid.New(),
		InstitutionID:    institutionID,
		SubmittedBy:      &repID,
		SubmittedByEmail: "representative@test.org",
		Status:           domain.VerificationRequestStatusPending,
		SubmittedAt:      now,
		Documents: []domain.InstitutionVerificationDocument{
			{
				ID:           uuid.New(),
				DocumentType: domain.DocumentTypeRegistrationCertificate,
				DocumentName: "registration-certificate.pdf",
				ReviewStatus: domain.DocumentReviewStatusPending,
			},
			{
				ID:           uuid.New(),
				DocumentType: domain.DocumentTypeOperationLicense,
				DocumentName: "operation-license.pdf",
				ReviewStatus: domain.DocumentReviewStatusPending,
			},
		},
	}, nil
}

func (m *mockService) GetInstitutionForUser(ctx context.Context, userID uuid.UUID) (*domain.Institution, error) {
	return nil, nil
}

func (m *mockService) ListVerificationRequests(ctx context.Context, filter domain.AdminVerificationFilter) ([]domain.AdminVerificationRequestItem, int64, error) {
	return nil, 0, nil
}

func (m *mockService) GetVerificationRequestDetails(ctx context.Context, requestID uuid.UUID) (*domain.InstitutionVerificationRequest, error) {
	return nil, nil
}

func (m *mockService) GetVerificationDocumentByID(ctx context.Context, docID uuid.UUID) (*domain.InstitutionVerificationDocument, error) {
	return nil, nil
}

func (m *mockService) ReviewVerificationDocument(ctx context.Context, docID uuid.UUID, adminID uuid.UUID, status string, notes *string) (*domain.InstitutionVerificationDocument, error) {
	return nil, nil
}

func (m *mockService) ApplyFinalDecision(ctx context.Context, requestID uuid.UUID, adminID uuid.UUID, decision string, notes *string, reason *string) (*domain.InstitutionVerificationRequest, error) {
	return nil, nil
}

func (m *mockService) GetVerificationSummary(ctx context.Context) (*domain.VerificationSummary, error) {
	return &domain.VerificationSummary{}, nil
}

func (m *mockService) ListInstitutionsForAdmin(ctx context.Context, filter domain.AdminInstitutionListFilter) ([]domain.AdminInstitutionListItem, int64, error) {
	return []domain.AdminInstitutionListItem{}, 0, nil
}

func (m *mockService) GetAdminInstitutionDetail(ctx context.Context, institutionID uuid.UUID) (*domain.AdminInstitutionDetail, error) {
	return &domain.AdminInstitutionDetail{
		Institution: &domain.Institution{ID: institutionID},
	}, nil
}

func (m *mockService) HasInstitutionPermission(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID, permissionCode string) (bool, error) {
	return true, nil
}

func (m *mockService) HasInstitutionRole(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID, roleSlug string) (bool, error) {
	return true, nil
}

func (m *mockService) AssignInstitutionRole(ctx context.Context, institutionID uuid.UUID, targetUserID uuid.UUID, roleSlug string, assignedBy *uuid.UUID) error {
	return nil
}

func (m *mockService) RevokeInstitutionRole(ctx context.Context, institutionID uuid.UUID, targetUserID uuid.UUID, roleSlug string) error {
	return nil
}

func (m *mockService) GetMemberRoles(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID) ([]string, error) {
	return []string{domain.InstitutionRoleRepresentativeSlug}, nil
}

func (m *mockService) GetMemberPermissions(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID) ([]string, error) {
	return []string{domain.PermissionInstitutionProfileRead, domain.PermissionInstitutionProfileWrite}, nil
}

func (m *mockService) InviteEducator(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, input instService.InviteEducatorInput) (*domain.InstitutionEducatorInvitation, string, error) {
	return nil, "", nil
}

func (m *mockService) ListInvitations(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, filter domain.InvitationFilter) ([]domain.InstitutionEducatorInvitation, int64, error) {
	return nil, 0, nil
}

func (m *mockService) ValidateInvitation(ctx context.Context, rawToken string) (*instService.InvitationValidationData, error) {
	return nil, nil
}

func (m *mockService) AcceptInvitation(ctx context.Context, authUserID uuid.UUID, rawToken string) (*domain.EducatorInstitutionMembership, error) {
	return nil, nil
}

func (m *mockService) DeclineInvitation(ctx context.Context, rawToken string) error {
	return nil
}

func (m *mockService) ResendInvitation(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, invitationID uuid.UUID) (*domain.InstitutionEducatorInvitation, string, error) {
	return nil, "", nil
}

func (m *mockService) RevokeInvitation(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, invitationID uuid.UUID) error {
	return nil
}

func (m *mockService) GetInstitutionRoles(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID) ([]domain.InstitutionRole, error) {
	return nil, nil
}

func (m *mockService) ListMembers(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, filter domain.InstitutionMemberFilter) ([]domain.InstitutionMember, int64, error) {
	return nil, 0, nil
}

func (m *mockService) GetMemberByID(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, memberID uuid.UUID) (*domain.InstitutionMember, error) {
	return nil, nil
}

func (m *mockService) UpdateMemberStatus(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, memberID uuid.UUID, status string, reason ...string) error {
	return nil
}

func (m *mockService) GetInstitutionPermissions(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID) ([]domain.Permission, error) {
	return nil, nil
}

func (m *mockService) UpdateRolePermissions(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, roleID uuid.UUID, permissionIDs []int) (*domain.InstitutionRole, error) {
	return &domain.InstitutionRole{ID: roleID, InstitutionID: institutionID}, nil
}

func (m *mockService) ToggleRolePermission(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, roleID uuid.UUID, permissionID int, granted bool) (*domain.InstitutionRole, error) {
	return &domain.InstitutionRole{ID: roleID, InstitutionID: institutionID}, nil
}

func (m *mockService) GetRolesByInstitutionID(ctx context.Context, institutionID uuid.UUID) ([]domain.InstitutionRole, error) {
	return nil, nil
}

func (m *mockService) AssignRoleToInstitution(ctx context.Context, institutionID uuid.UUID, name string, slug string, description string, permissionIDs []int) (*domain.InstitutionRole, error) {
	return nil, nil
}

func (m *mockService) AssignPlatformRoleToInstitutions(ctx context.Context, platformRoleID int, institutionIDs []uuid.UUID) ([]*domain.InstitutionRole, error) {
	return nil, nil
}

func (m *mockService) DeleteInstitutionRole(ctx context.Context, institutionID uuid.UUID, roleID uuid.UUID) error {
	return nil
}

func (m *mockService) CreateInstitutionRole(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, name string, slug string, description string, permissionIDs []int) (*domain.InstitutionRole, error) {
	return nil, nil
}

func (m *mockService) AssignMemberRole(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, memberID uuid.UUID, roleID uuid.UUID) (*domain.InstitutionMember, error) {
	return nil, nil
}


func (m *mockService) SetMailer(mailer emailInfra.Mailer)               {}
func (m *mockService) SetUserRepo(ur authDomain.UserRepository)        {}
func (m *mockService) SetProfileRepo(pr authDomain.ProfileRepository) {}
func (m *mockService) SetAppURL(url string)                            {}

func setupTestRouter(svc instService.Service, jwtManager *security.JWTManager) *gin.Engine {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	apiV1 := r.Group("/api/v1")
	instGroup := apiV1.Group("")
	instGroup.Use(middleware.Authenticate(jwtManager))

	handler := instDelivery.NewHandler(svc)
	handler.RegisterRoutes(instGroup)
	return r
}

func generateValidToken(t *testing.T, jwtManager *security.JWTManager, userID uuid.UUID) string {
	t.Helper()
	token, _, err := jwtManager.GenerateToken(userID, "rep@test.org")
	if err != nil {
		t.Fatalf("failed to generate jwt token: %v", err)
	}
	return token
}

func TestRegisterInstitution_Success(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID)

	mockSvc := &mockService{}
	router := setupTestRouter(mockSvc, jwtManager)

	reqPayload := instDelivery.RegisterInstitutionRequest{
		Name:            "ABC University",
		InstitutionType: "university",
		ContactEmail:    "info@abcuniversity.edu",
		ContactPhone:    "+251911123456",
		Region:          "Addis Ababa",
		City:            "Addis Ababa",
		Address:         "Bole, Addis Ababa",
	}
	body, _ := json.Marshal(reqPayload)

	req, _ := http.NewRequest(http.MethodPost, "/api/v1/institutions", bytes.NewBuffer(body))
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")

	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected status 201 Created, got %d. Body: %s", w.Code, w.Body.String())
	}

	var resp struct {
		Success bool                                   `json:"success"`
		Message string                                 `json:"message"`
		Error   any                                    `json:"error"`
		Data    instDelivery.InstitutionRegistrationData `json:"data"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("failed to parse json response: %v", err)
	}

	if !resp.Success {
		t.Errorf("expected success true, got false")
	}
	if resp.Error != nil {
		t.Errorf("expected error null, got %v", resp.Error)
	}
	if resp.Message != "Institution registered successfully. Awaiting verification and approval." {
		t.Errorf("unexpected message: %s", resp.Message)
	}
	if resp.Data.Name != "ABC University" {
		t.Errorf("expected name ABC University, got %s", resp.Data.Name)
	}
	if resp.Data.Slug != "abc-university" {
		t.Errorf("expected slug abc-university, got %s", resp.Data.Slug)
	}
	if resp.Data.InstitutionType != "university" {
		t.Errorf("expected institution_type university, got %s", resp.Data.InstitutionType)
	}
	if resp.Data.Status != domain.InstitutionStatusPending {
		t.Errorf("expected status pending, got %s", resp.Data.Status)
	}
	if resp.Data.Profile.ContactEmail != "info@abcuniversity.edu" {
		t.Errorf("expected profile email info@abcuniversity.edu, got %s", resp.Data.Profile.ContactEmail)
	}
	if resp.Data.Profile.ContactPhone != "+251911123456" {
		t.Errorf("expected profile phone +251911123456, got %s", resp.Data.Profile.ContactPhone)
	}
	if resp.Data.Profile.Region != "Addis Ababa" || resp.Data.Profile.City != "Addis Ababa" {
		t.Errorf("expected Addis Ababa region and city")
	}
}

func TestRegisterInstitution_Unauthorized(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	mockSvc := &mockService{}
	router := setupTestRouter(mockSvc, jwtManager)

	reqPayload := map[string]string{
		"name": "ABC University",
	}
	body, _ := json.Marshal(reqPayload)

	// 1. Missing Authorization header
	req, _ := http.NewRequest(http.MethodPost, "/api/v1/institutions", bytes.NewBuffer(body))
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401 Unauthorized for missing token, got %d", w.Code)
	}

	// 2. Invalid Token Format
	req, _ = http.NewRequest(http.MethodPost, "/api/v1/institutions", bytes.NewBuffer(body))
	req.Header.Set("Authorization", "InvalidHeaderToken")
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401 Unauthorized for invalid header format, got %d", w.Code)
	}

	// 3. Tampered Token
	req, _ = http.NewRequest(http.MethodPost, "/api/v1/institutions", bytes.NewBuffer(body))
	req.Header.Set("Authorization", "Bearer invalid.jwt.token")
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401 Unauthorized for tampered token, got %d", w.Code)
	}
}

func TestRegisterInstitution_Forbidden_NoRepresentativeProfile(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID)

	mockSvc := &mockService{
		registerFn: func(ctx context.Context, uID uuid.UUID, input instService.RegisterInstitutionInput) (*domain.Institution, error) {
			return nil, domain.ErrRepresentativeProfileRequired
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	reqPayload := instDelivery.RegisterInstitutionRequest{
		Name:            "ABC University",
		InstitutionType: "university",
		ContactEmail:    "info@abcuniversity.edu",
		ContactPhone:    "+251911123456",
		Region:          "Addis Ababa",
		City:            "Addis Ababa",
		Address:         "Bole, Addis Ababa",
	}
	body, _ := json.Marshal(reqPayload)

	req, _ := http.NewRequest(http.MethodPost, "/api/v1/institutions", bytes.NewBuffer(body))
	req.Header.Set("Authorization", "Bearer "+token)

	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusForbidden {
		t.Fatalf("expected 403 Forbidden, got %d. Body: %s", w.Code, w.Body.String())
	}
}

func TestRegisterInstitution_BadRequest_MissingAndInvalidFields(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID)

	mockSvc := &mockService{}
	router := setupTestRouter(mockSvc, jwtManager)

	tests := []struct {
		name    string
		payload map[string]string
	}{
		{
			name: "Missing name",
			payload: map[string]string{
				"institution_type": "university",
				"contact_email":    "info@abcuniversity.edu",
				"contact_phone":    "+251911123456",
				"region":           "Addis Ababa",
				"city":             "Addis Ababa",
				"address":          "Bole",
			},
		},
		{
			name: "Missing institution_type",
			payload: map[string]string{
				"name":          "ABC University",
				"contact_email": "info@abcuniversity.edu",
				"contact_phone": "+251911123456",
				"region":        "Addis Ababa",
				"city":          "Addis Ababa",
				"address":       "Bole",
			},
		},
		{
			name: "Invalid email",
			payload: map[string]string{
				"name":             "ABC University",
				"institution_type": "university",
				"contact_email":    "invalid-email",
				"contact_phone":    "+251911123456",
				"region":           "Addis Ababa",
				"city":             "Addis Ababa",
				"address":          "Bole",
			},
		},
		{
			name: "Missing address",
			payload: map[string]string{
				"name":             "ABC University",
				"institution_type": "university",
				"contact_email":    "info@abcuniversity.edu",
				"contact_phone":    "+251911123456",
				"region":           "Addis Ababa",
				"city":             "Addis Ababa",
			},
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			body, _ := json.Marshal(tc.payload)
			req, _ := http.NewRequest(http.MethodPost, "/api/v1/institutions", bytes.NewBuffer(body))
			req.Header.Set("Authorization", "Bearer "+token)
			req.Header.Set("Content-Type", "application/json")

			w := httptest.NewRecorder()
			router.ServeHTTP(w, req)

			if w.Code != http.StatusBadRequest {
				t.Errorf("expected 400 Bad Request for %s, got %d. Body: %s", tc.name, w.Code, w.Body.String())
			}
		})
	}
}

func TestRegisterInstitution_BadRequest_UnsupportedInstitutionType(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID)

	mockSvc := &mockService{
		registerFn: func(ctx context.Context, uID uuid.UUID, input instService.RegisterInstitutionInput) (*domain.Institution, error) {
			return nil, domain.ErrInvalidInstitutionType
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	reqPayload := instDelivery.RegisterInstitutionRequest{
		Name:            "ABC University",
		InstitutionType: "unsupported_type",
		ContactEmail:    "info@abcuniversity.edu",
		ContactPhone:    "+251911123456",
		Region:          "Addis Ababa",
		City:            "Addis Ababa",
		Address:         "Bole, Addis Ababa",
	}
	body, _ := json.Marshal(reqPayload)

	req, _ := http.NewRequest(http.MethodPost, "/api/v1/institutions", bytes.NewBuffer(body))
	req.Header.Set("Authorization", "Bearer "+token)

	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 Bad Request on unsupported type, got %d. Body: %s", w.Code, w.Body.String())
	}
}

func TestRegisterInstitution_Conflict_Slug(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID)

	mockSvc := &mockService{
		registerFn: func(ctx context.Context, uID uuid.UUID, input instService.RegisterInstitutionInput) (*domain.Institution, error) {
			return nil, domain.ErrSlugConflict
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	reqPayload := instDelivery.RegisterInstitutionRequest{
		Name:            "ABC University",
		InstitutionType: "university",
		ContactEmail:    "info@abcuniversity.edu",
		ContactPhone:    "+251911123456",
		Region:          "Addis Ababa",
		City:            "Addis Ababa",
		Address:         "Bole, Addis Ababa",
	}
	body, _ := json.Marshal(reqPayload)

	req, _ := http.NewRequest(http.MethodPost, "/api/v1/institutions", bytes.NewBuffer(body))
	req.Header.Set("Authorization", "Bearer "+token)

	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusConflict {
		t.Fatalf("expected 409 Conflict, got %d. Body: %s", w.Code, w.Body.String())
	}
}

func TestRegisterInstitution_InternalServerError(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID)

	mockSvc := &mockService{
		registerFn: func(ctx context.Context, uID uuid.UUID, input instService.RegisterInstitutionInput) (*domain.Institution, error) {
			return nil, errors.New("unexpected database error")
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	reqPayload := instDelivery.RegisterInstitutionRequest{
		Name:            "ABC University",
		InstitutionType: "university",
		ContactEmail:    "info@abcuniversity.edu",
		ContactPhone:    "+251911123456",
		Region:          "Addis Ababa",
		City:            "Addis Ababa",
		Address:         "Bole, Addis Ababa",
	}
	body, _ := json.Marshal(reqPayload)

	req, _ := http.NewRequest(http.MethodPost, "/api/v1/institutions", bytes.NewBuffer(body))
	req.Header.Set("Authorization", "Bearer "+token)

	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusInternalServerError {
		t.Fatalf("expected 500 Internal Server Error, got %d. Body: %s", w.Code, w.Body.String())
	}
}

func TestRegisterInstitution_IgnoresRequestBodyUserID(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	authUserID := uuid.New()
	spoofedUserID := uuid.New()
	token := generateValidToken(t, jwtManager, authUserID)

	var capturedUserID uuid.UUID
	mockSvc := &mockService{
		registerFn: func(ctx context.Context, uID uuid.UUID, input instService.RegisterInstitutionInput) (*domain.Institution, error) {
			capturedUserID = uID
			instID := uuid.New()
			email := input.ContactEmail
			return &domain.Institution{
				ID:              instID,
				Name:            input.Name,
				Slug:            "abc-university",
				InstitutionType: input.InstitutionType,
				Status:          domain.InstitutionStatusPending,
				Profile: &domain.InstitutionProfile{
					InstitutionID: instID,
					ContactEmail:  &email,
				},
			}, nil
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	payload := map[string]string{
		"user_id":          spoofedUserID.String(),
		"name":             "ABC University",
		"institution_type": "university",
		"contact_email":    "info@abcuniversity.edu",
		"contact_phone":    "+251911123456",
		"region":           "Addis Ababa",
		"city":             "Addis Ababa",
		"address":          "Bole",
	}
	body, _ := json.Marshal(payload)

	req, _ := http.NewRequest(http.MethodPost, "/api/v1/institutions", bytes.NewBuffer(body))
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")

	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created, got %d", w.Code)
	}
	if capturedUserID != authUserID {
		t.Fatalf("expected authenticated user ID %s, but got spoofed ID %s", authUserID, capturedUserID)
	}
}

func setupTestDB(t *testing.T) *gorm.DB {
	dsn := "host=localhost port=5432 user=postgres password=postgres dbname=adadiko_db sslmode=disable"
	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Silent),
	})
	if err != nil {
		t.Skipf("Skipping integration test; postgres connection failed: %v", err)
	}
	return db
}

func TestRegisterInstitution_EndToEndAndConcurrency(t *testing.T) {
	db := setupTestDB(t)
	ctx := context.Background()

	// 1. Create a real test user and representative profile in PostgreSQL
	testUser := authDomain.User{
		ID:           uuid.New(),
		Email:        "inst-rep-e2e-" + uuid.New().String()[:8] + "@adadiko.test",
		PasswordHash: "hashed_pwd",
	}
	if err := db.WithContext(ctx).Create(&testUser).Error; err != nil {
		t.Fatalf("failed to create test user: %v", err)
	}
	defer func() {
		db.WithContext(ctx).Where("user_id = ?", testUser.ID).Delete(&authDomain.InstitutionRepresentativeProfile{})
		db.WithContext(ctx).Delete(&testUser)
	}()

	repProfile := authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: testUser.ID,
	}
	if err := db.WithContext(ctx).Create(&repProfile).Error; err != nil {
		t.Fatalf("failed to create test representative profile: %v", err)
	}

	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	token := generateValidToken(t, jwtManager, testUser.ID)

	repo := instRepo.NewGormInstitutionRepository(db)
	svc := instService.NewService(repo)
	router := setupTestRouter(svc, jwtManager)

	// 2. Register an institution via HTTP
	instName := "Adadi Institute " + uuid.New().String()[:6]
	reqPayload := instDelivery.RegisterInstitutionRequest{
		Name:            instName,
		InstitutionType: "university",
		ContactEmail:    "registrar@adadi.edu",
		ContactPhone:    "+251911888999",
		Region:          "Addis Ababa",
		City:            "Addis Ababa",
		Address:         "Churchill Avenue",
	}
	body, _ := json.Marshal(reqPayload)

	req, _ := http.NewRequest(http.MethodPost, "/api/v1/institutions", bytes.NewBuffer(body))
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")

	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created, got %d. Body: %s", w.Code, w.Body.String())
	}

	var resp struct {
		Success bool                                   `json:"success"`
		Message string                                 `json:"message"`
		Data    instDelivery.InstitutionRegistrationData `json:"data"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("failed to parse response: %v", err)
	}

	createdInstID := resp.Data.ID
	defer func() {
		// Clean up created institution (cascades to profile)
		db.WithContext(ctx).Where("id = ?", createdInstID).Delete(&domain.Institution{})
	}()

	if resp.Data.Status != "pending" {
		t.Errorf("expected pending status, got %s", resp.Data.Status)
	}

	// 3. Verify in database: Institution record and InstitutionProfile record exist and link correctly
	var dbInst domain.Institution
	if err := db.WithContext(ctx).Preload("Profile").Where("id = ?", createdInstID).First(&dbInst).Error; err != nil {
		t.Fatalf("failed to query institution from DB: %v", err)
	}

	// 4. Test Verification Request Submission immediately following Registration
	verifURL := "/api/v1/institutions/" + createdInstID.String() + "/verification-requests"
	fields := defaultValidVerificationFields()
	files := defaultValidVerificationFiles()

	verifReq, err := createMultipartVerificationRequest(verifURL, token, fields, files)
	if err != nil {
		t.Fatalf("failed to create multipart request: %v", err)
	}

	wVerif := httptest.NewRecorder()
	router.ServeHTTP(wVerif, verifReq)

	if wVerif.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created on verification submission for newly registered institution, got %d. Body: %s", wVerif.Code, wVerif.Body.String())
	}
	if dbInst.RepresentativeID == nil || *dbInst.RepresentativeID != repProfile.ID {
		t.Errorf("expected representative ID %s in DB, got %v", repProfile.ID, dbInst.RepresentativeID)
	}
	if dbInst.Profile == nil {
		t.Fatalf("expected preloaded profile from DB to be non-nil")
	}
	if *dbInst.Profile.ContactEmail != "registrar@adadi.edu" {
		t.Errorf("expected DB profile email registrar@adadi.edu, got %s", *dbInst.Profile.ContactEmail)
	}

	// 4. Concurrency Test: Register 5 institutions with the EXACT same name concurrently
	const concurrencyCount = 5
	var wg sync.WaitGroup
	statusCodes := make([]int, concurrencyCount)
	createdIDs := make([]uuid.UUID, concurrencyCount)

	concurName := "Concurrent Tech Institute " + uuid.New().String()[:6]

	for i := 0; i < concurrencyCount; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			payload := instDelivery.RegisterInstitutionRequest{
				Name:            concurName,
				InstitutionType: "college",
				ContactEmail:    "concur@tech.edu",
				ContactPhone:    "+251911000111",
				Region:          "Oromia",
				City:            "Adama",
				Address:         "Tech Park",
			}
			b, _ := json.Marshal(payload)
			r, _ := http.NewRequest(http.MethodPost, "/api/v1/institutions", bytes.NewBuffer(b))
			r.Header.Set("Authorization", "Bearer "+token)
			r.Header.Set("Content-Type", "application/json")

			rec := httptest.NewRecorder()
			router.ServeHTTP(rec, r)
			statusCodes[idx] = rec.Code

			if rec.Code == http.StatusCreated {
				var cr struct {
					Data instDelivery.InstitutionRegistrationData `json:"data"`
				}
				_ = json.Unmarshal(rec.Body.Bytes(), &cr)
				createdIDs[idx] = cr.Data.ID
			}
		}(i)
	}
	wg.Wait()

	// Clean up concurrent institutions
	defer func() {
		for _, id := range createdIDs {
			if id != uuid.Nil {
				db.WithContext(ctx).Where("id = ?", id).Delete(&domain.Institution{})
			}
		}
	}()

	// Ensure all concurrent registrations succeeded without crashing or colliding
	for idx, code := range statusCodes {
		if code != http.StatusCreated {
			t.Errorf("concurrent request %d failed with status %d", idx, code)
		}
	}
}

func TestInstitutionRegistrationAndVerificationFlow_RecoveryAndPermissions(t *testing.T) {
	db := setupTestDB(t)
	ctx := context.Background()

	// 1. Create representative user 1
	user1 := authDomain.User{
		ID:           uuid.New(),
		Email:        "rep-flow1-" + uuid.New().String()[:8] + "@adadiko.test",
		PasswordHash: "hashed_pwd",
	}
	if err := db.WithContext(ctx).Create(&user1).Error; err != nil {
		t.Fatalf("failed to create user1: %v", err)
	}
	defer func() {
		db.WithContext(ctx).Where("user_id = ?", user1.ID).Delete(&authDomain.InstitutionRepresentativeProfile{})
		db.WithContext(ctx).Delete(&user1)
	}()

	repProfile1 := authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: user1.ID,
	}
	if err := db.WithContext(ctx).Create(&repProfile1).Error; err != nil {
		t.Fatalf("failed to create repProfile1: %v", err)
	}

	// 2. Create representative user 2 (for authorization tests)
	user2 := authDomain.User{
		ID:           uuid.New(),
		Email:        "rep-flow2-" + uuid.New().String()[:8] + "@adadiko.test",
		PasswordHash: "hashed_pwd",
	}
	if err := db.WithContext(ctx).Create(&user2).Error; err != nil {
		t.Fatalf("failed to create user2: %v", err)
	}
	defer func() {
		db.WithContext(ctx).Where("user_id = ?", user2.ID).Delete(&authDomain.InstitutionRepresentativeProfile{})
		db.WithContext(ctx).Delete(&user2)
	}()

	repProfile2 := authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: user2.ID,
	}
	if err := db.WithContext(ctx).Create(&repProfile2).Error; err != nil {
		t.Fatalf("failed to create repProfile2: %v", err)
	}

	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	token1 := generateValidToken(t, jwtManager, user1.ID)
	token2 := generateValidToken(t, jwtManager, user2.ID)

	repo := instRepo.NewGormInstitutionRepository(db)
	svc := instService.NewService(repo)
	router := setupTestRouter(svc, jwtManager)

	// Step 1: Register Institution as user 1
	instName := "Highland Academy " + uuid.New().String()[:6]
	regPayload := instDelivery.RegisterInstitutionRequest{
		Name:            instName,
		InstitutionType: "high_school",
		ContactEmail:    "info@highland.edu",
		ContactPhone:    "+251911222333",
		Region:          "Addis Ababa",
		City:            "Addis Ababa",
		Address:         "Yeka Sub-city",
	}
	body, _ := json.Marshal(regPayload)
	req1, _ := http.NewRequest(http.MethodPost, "/api/v1/institutions", bytes.NewBuffer(body))
	req1.Header.Set("Authorization", "Bearer "+token1)
	req1.Header.Set("Content-Type", "application/json")
	w1 := httptest.NewRecorder()
	router.ServeHTTP(w1, req1)

	if w1.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created on registration, got %d. Body: %s", w1.Code, w1.Body.String())
	}

	var regResp struct {
		Data instDelivery.InstitutionRegistrationData `json:"data"`
	}
	_ = json.Unmarshal(w1.Body.Bytes(), &regResp)
	createdInstID := regResp.Data.ID
	if createdInstID == uuid.Nil {
		t.Fatalf("expected non-nil institution ID returned in registration response")
	}

	defer func() {
		db.WithContext(ctx).Unscoped().Where("institution_id = ?", createdInstID).Delete(&domain.InstitutionVerificationRequest{})
		db.WithContext(ctx).Where("id = ?", createdInstID).Delete(&domain.Institution{})
	}()

	// Step 2: Onboarding recovery via GET /api/v1/institutions/me
	meReq, _ := http.NewRequest(http.MethodGet, "/api/v1/institutions/me", nil)
	meReq.Header.Set("Authorization", "Bearer "+token1)
	wMe := httptest.NewRecorder()
	router.ServeHTTP(wMe, meReq)
	if wMe.Code != http.StatusOK {
		t.Fatalf("expected 200 OK for /institutions/me, got %d. Body: %s", wMe.Code, wMe.Body.String())
	}
	var meResp struct {
		Data domain.Institution `json:"data"`
	}
	_ = json.Unmarshal(wMe.Body.Bytes(), &meResp)
	if meResp.Data.ID != createdInstID {
		t.Fatalf("recovered institution ID %s does not match created ID %s", meResp.Data.ID, createdInstID)
	}

	// Step 3: Prevent duplicate institution creation if representative registers again
	dupReq, _ := http.NewRequest(http.MethodPost, "/api/v1/institutions", bytes.NewBuffer(body))
	dupReq.Header.Set("Authorization", "Bearer "+token1)
	dupReq.Header.Set("Content-Type", "application/json")
	wDup := httptest.NewRecorder()
	router.ServeHTTP(wDup, dupReq)
	if wDup.Code != http.StatusCreated && wDup.Code != http.StatusOK {
		t.Fatalf("expected success on duplicate registration call, got %d", wDup.Code)
	}
	var dupResp struct {
		Data instDelivery.InstitutionRegistrationData `json:"data"`
	}
	_ = json.Unmarshal(wDup.Body.Bytes(), &dupResp)
	if dupResp.Data.ID != createdInstID {
		t.Fatalf("expected existing institution ID %s, got %s", createdInstID, dupResp.Data.ID)
	}

	// Step 4: User 2 cannot submit verification for user 1's institution (403 Forbidden)
	unauthVerifURL := "/api/v1/institutions/" + createdInstID.String() + "/verification-requests"
	unauthReq, _ := createMultipartVerificationRequest(unauthVerifURL, token2, defaultValidVerificationFields(), defaultValidVerificationFiles())
	wUnauth := httptest.NewRecorder()
	router.ServeHTTP(wUnauth, unauthReq)
	if wUnauth.Code != http.StatusForbidden {
		t.Fatalf("expected 403 Forbidden when unauthorized user submits for institution, got %d. Body: %s", wUnauth.Code, wUnauth.Body.String())
	}

	// Step 5: Submitting for non-existent institution returns 404 Not Found
	nonExistentURL := "/api/v1/institutions/" + uuid.New().String() + "/verification-requests"
	nonExistentReq, _ := createMultipartVerificationRequest(nonExistentURL, token1, defaultValidVerificationFields(), defaultValidVerificationFiles())
	wNotFound := httptest.NewRecorder()
	router.ServeHTTP(wNotFound, nonExistentReq)
	if wNotFound.Code != http.StatusNotFound {
		t.Fatalf("expected 404 Not Found for non-existent institution, got %d. Body: %s", wNotFound.Code, wNotFound.Body.String())
	}

	// Step 6: User 1 submits verification request successfully using createdInstID (201 Created)
	verifReq, _ := createMultipartVerificationRequest(unauthVerifURL, token1, defaultValidVerificationFields(), defaultValidVerificationFiles())
	wVerif := httptest.NewRecorder()
	router.ServeHTTP(wVerif, verifReq)
	if wVerif.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created on valid verification submission, got %d. Body: %s", wVerif.Code, wVerif.Body.String())
	}

	// Step 7: Duplicate submission on same institution is rejected with 409 Conflict
	dupVerifReq, _ := createMultipartVerificationRequest(unauthVerifURL, token1, defaultValidVerificationFields(), defaultValidVerificationFiles())
	wDupVerif := httptest.NewRecorder()
	router.ServeHTTP(wDupVerif, dupVerifReq)
	if wDupVerif.Code != http.StatusConflict {
		t.Fatalf("expected 409 Conflict on duplicate verification submission, got %d. Body: %s", wDupVerif.Code, wDupVerif.Body.String())
	}
}

type filePayload struct {
	filename string
	content  []byte
}

func createMultipartVerificationRequest(
	url string,
	token string,
	fields map[string]string,
	files map[string]filePayload,
) (*http.Request, error) {
	body := &bytes.Buffer{}
	writer := multipart.NewWriter(body)

	for k, v := range fields {
		if err := writer.WriteField(k, v); err != nil {
			return nil, err
		}
	}

	for fieldName, fileData := range files {
		part, err := writer.CreateFormFile(fieldName, fileData.filename)
		if err != nil {
			return nil, err
		}
		if _, err := part.Write(fileData.content); err != nil {
			return nil, err
		}
	}

	if err := writer.Close(); err != nil {
		return nil, err
	}

	req, err := http.NewRequest(http.MethodPost, url, body)
	if err != nil {
		return nil, err
	}

	req.Header.Set("Content-Type", writer.FormDataContentType())
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	return req, nil
}

func defaultValidVerificationFields() map[string]string {
	return map[string]string{
		"legal_name":                                  "Global Institute of Technology Ltd.",
		"registration_number":                         "REG-GIT-2024-001",
		"registration_date":                           "2024-01-15",
		"registration_certificate_issuing_authority": "Ministry of Higher Education",
		"registration_certificate_document_number":   "CERT-9988",
		"registration_certificate_issue_date":        "2024-01-15",
		"registration_certificate_expiry_date":       "2027-01-15",
		"operation_license_issuing_authority":         "Licensing & Accreditation Agency",
		"operation_license_document_number":           "LIC-7766",
		"operation_license_issue_date":                "2024-01-15",
		"operation_license_expiry_date":               "2027-01-15",
	}
}

func defaultValidVerificationFiles() map[string]filePayload {
	return map[string]filePayload{
		"registration_certificate": {
			filename: "registration_certificate.pdf",
			content:  []byte("%PDF-1.4 test certificate content %%EOF"),
		},
		"operation_license": {
			filename: "operation_license.png",
			content:  []byte("\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"),
		},
	}
}

func TestSubmitVerificationRequest_Success(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID)

	mockSvc := &mockService{}
	router := setupTestRouter(mockSvc, jwtManager)

	instID := uuid.New()
	url := "/api/v1/institutions/" + instID.String() + "/verification-requests"

	fields := defaultValidVerificationFields()
	files := defaultValidVerificationFiles()

	req, err := createMultipartVerificationRequest(url, token, fields, files)
	if err != nil {
		t.Fatalf("failed to create multipart request: %v", err)
	}

	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected status 201 Created, got %d. Body: %s", w.Code, w.Body.String())
	}

	var resp struct {
		Success bool                                              `json:"success"`
		Message string                                            `json:"message"`
		Data    instDelivery.VerificationSubmissionResponseData `json:"data"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("failed to parse response json: %v", err)
	}

	if !resp.Success {
		t.Errorf("expected success: true, got false")
	}
	if resp.Data.ID == uuid.Nil {
		t.Errorf("expected non-nil request UUID")
	}
	if resp.Data.InstitutionID != instID {
		t.Errorf("expected institution ID %s, got %s", instID, resp.Data.InstitutionID)
	}
	if resp.Data.Status != "pending" {
		t.Errorf("expected pending status, got %s", resp.Data.Status)
	}
	if len(resp.Data.Documents) != 2 {
		t.Fatalf("expected 2 documents in response, got %d", len(resp.Data.Documents))
	}

	// Verify documents format
	for _, doc := range resp.Data.Documents {
		if doc.ID == uuid.Nil {
			t.Errorf("expected valid doc UUID")
		}
		if doc.ReviewStatus != "pending" {
			t.Errorf("expected pending review status, got %s", doc.ReviewStatus)
		}
	}

	// Verify no internal storage paths or document_url leaked
	bodyStr := w.Body.String()
	if bytes.Contains([]byte(bodyStr), []byte("document_url")) {
		t.Errorf("response must not contain document_url: %s", bodyStr)
	}
	if bytes.Contains([]byte(bodyStr), []byte("/uploads/")) {
		t.Errorf("response must not leak storage path /uploads/: %s", bodyStr)
	}
}

func TestSubmitVerificationRequest_Unauthorized(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	mockSvc := &mockService{}
	router := setupTestRouter(mockSvc, jwtManager)

	instID := uuid.New()
	url := "/api/v1/institutions/" + instID.String() + "/verification-requests"

	// Request without authorization token
	req, _ := createMultipartVerificationRequest(url, "", defaultValidVerificationFields(), defaultValidVerificationFiles())
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 Unauthorized, got %d", w.Code)
	}
}

func TestSubmitVerificationRequest_Forbidden(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID)

	mockSvc := &mockService{
		submitVerificationFn: func(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, input instService.SubmitVerificationInput) (*domain.InstitutionVerificationRequest, error) {
			return nil, domain.ErrRepresentativeUnauthorized
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	instID := uuid.New()
	url := "/api/v1/institutions/" + instID.String() + "/verification-requests"

	req, _ := createMultipartVerificationRequest(url, token, defaultValidVerificationFields(), defaultValidVerificationFiles())
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusForbidden {
		t.Fatalf("expected 403 Forbidden, got %d", w.Code)
	}
}

func TestSubmitVerificationRequest_NotFound(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID)

	mockSvc := &mockService{
		submitVerificationFn: func(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, input instService.SubmitVerificationInput) (*domain.InstitutionVerificationRequest, error) {
			return nil, domain.ErrInstitutionNotFound
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	instID := uuid.New()
	url := "/api/v1/institutions/" + instID.String() + "/verification-requests"

	req, _ := createMultipartVerificationRequest(url, token, defaultValidVerificationFields(), defaultValidVerificationFiles())
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404 Not Found, got %d", w.Code)
	}
}

func TestSubmitVerificationRequest_Conflict(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID)

	mockSvc := &mockService{
		submitVerificationFn: func(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, input instService.SubmitVerificationInput) (*domain.InstitutionVerificationRequest, error) {
			return nil, domain.ErrActiveVerificationRequestExists
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	instID := uuid.New()
	url := "/api/v1/institutions/" + instID.String() + "/verification-requests"

	req, _ := createMultipartVerificationRequest(url, token, defaultValidVerificationFields(), defaultValidVerificationFiles())
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusConflict {
		t.Fatalf("expected 409 Conflict, got %d", w.Code)
	}
}

func TestSubmitVerificationRequest_AlreadyVerified(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID)

	mockSvc := &mockService{
		submitVerificationFn: func(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, input instService.SubmitVerificationInput) (*domain.InstitutionVerificationRequest, error) {
			return nil, domain.ErrInstitutionAlreadyVerified
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	instID := uuid.New()
	url := "/api/v1/institutions/" + instID.String() + "/verification-requests"

	req, _ := createMultipartVerificationRequest(url, token, defaultValidVerificationFields(), defaultValidVerificationFiles())
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 Bad Request, got %d", w.Code)
	}
}

func TestSubmitVerificationRequest_PayloadTooLarge(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID)

	mockSvc := &mockService{
		submitVerificationFn: func(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, input instService.SubmitVerificationInput) (*domain.InstitutionVerificationRequest, error) {
			return nil, domain.ErrDocumentTooLarge
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	instID := uuid.New()
	url := "/api/v1/institutions/" + instID.String() + "/verification-requests"

	req, _ := createMultipartVerificationRequest(url, token, defaultValidVerificationFields(), defaultValidVerificationFiles())
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusRequestEntityTooLarge {
		t.Fatalf("expected 413 Payload Too Large, got %d", w.Code)
	}
}

func TestSubmitVerificationRequest_UnsupportedMediaType(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID)

	mockSvc := &mockService{
		submitVerificationFn: func(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, input instService.SubmitVerificationInput) (*domain.InstitutionVerificationRequest, error) {
			return nil, domain.ErrUnsupportedDocumentFormat
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	instID := uuid.New()
	url := "/api/v1/institutions/" + instID.String() + "/verification-requests"

	req, _ := createMultipartVerificationRequest(url, token, defaultValidVerificationFields(), defaultValidVerificationFiles())
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusUnsupportedMediaType {
		t.Fatalf("expected 415 Unsupported Media Type, got %d", w.Code)
	}
}

func TestSubmitVerificationRequest_BadRequestValidationErrors(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID)
	mockSvc := &mockService{}
	router := setupTestRouter(mockSvc, jwtManager)

	instID := uuid.New()
	baseURL := "/api/v1/institutions/" + instID.String() + "/verification-requests"

	tests := []struct {
		name       string
		url        string
		modFields  func(map[string]string)
		modFiles   func(map[string]filePayload)
		serviceErr error
	}{
		{
			name: "invalid institution uuid in URL",
			url:  "/api/v1/institutions/not-a-valid-uuid/verification-requests",
		},
		{
			name: "missing legal name",
			modFields: func(f map[string]string) {
				delete(f, "legal_name")
			},
		},
		{
			name: "empty legal name",
			modFields: func(f map[string]string) {
				f["legal_name"] = "   "
			},
		},
		{
			name: "missing registration number",
			modFields: func(f map[string]string) {
				delete(f, "registration_number")
			},
		},
		{
			name: "missing registration date",
			modFields: func(f map[string]string) {
				delete(f, "registration_date")
			},
		},
		{
			name: "invalid registration date format",
			modFields: func(f map[string]string) {
				f["registration_date"] = "15/01/2024" // not YYYY-MM-DD
			},
		},
		{
			name: "missing registration certificate file",
			modFiles: func(files map[string]filePayload) {
				delete(files, "registration_certificate")
			},
		},
		{
			name: "missing registration certificate issuing authority",
			modFields: func(f map[string]string) {
				delete(f, "registration_certificate_issuing_authority")
			},
		},
		{
			name: "missing operation license file",
			modFiles: func(files map[string]filePayload) {
				delete(files, "operation_license")
			},
		},
		{
			name: "missing operation license issuing authority",
			modFields: func(f map[string]string) {
				delete(f, "operation_license_issuing_authority")
			},
		},
		{
			name: "invalid registration certificate issue date format",
			modFields: func(f map[string]string) {
				f["registration_certificate_issue_date"] = "invalid-date"
			},
		},
		{
			name: "invalid operation license expiry date format",
			modFields: func(f map[string]string) {
				f["operation_license_expiry_date"] = "invalid-date"
			},
		},
		{
			name: "future registration date from service",
			serviceErr: domain.ErrFutureRegistrationDate,
		},
		{
			name: "expiry date before issue date from service",
			serviceErr: domain.ErrInvalidDates,
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			if tc.serviceErr != nil {
				mockSvc.submitVerificationFn = func(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, input instService.SubmitVerificationInput) (*domain.InstitutionVerificationRequest, error) {
					return nil, tc.serviceErr
				}
			} else {
				mockSvc.submitVerificationFn = nil
			}

			reqURL := baseURL
			if tc.url != "" {
				reqURL = tc.url
			}

			fields := defaultValidVerificationFields()
			if tc.modFields != nil {
				tc.modFields(fields)
			}

			files := defaultValidVerificationFiles()
			if tc.modFiles != nil {
				tc.modFiles(files)
			}

			req, err := createMultipartVerificationRequest(reqURL, token, fields, files)
			if err != nil {
				t.Fatalf("failed to create request: %v", err)
			}

			w := httptest.NewRecorder()
			router.ServeHTTP(w, req)

			if w.Code != http.StatusBadRequest {
				t.Errorf("expected 400 Bad Request, got %d. Body: %s", w.Code, w.Body.String())
			}
		})
	}
}

func TestSubmitVerificationRequest_EndToEndAndConcurrency(t *testing.T) {
	db := setupTestDB(t)
	ctx := context.Background()

	defer func() {
		_ = os.RemoveAll("./uploads")
	}()

	// 1. Create a real test user and representative profile in PostgreSQL
	testUser := authDomain.User{
		ID:           uuid.New(),
		Email:        "inst-verif-e2e-" + uuid.New().String()[:8] + "@adadiko.test",
		PasswordHash: "hashed_pwd",
	}
	if err := db.WithContext(ctx).Create(&testUser).Error; err != nil {
		t.Fatalf("failed to create test user: %v", err)
	}
	defer func() {
		db.WithContext(ctx).Where("user_id = ?", testUser.ID).Delete(&authDomain.InstitutionRepresentativeProfile{})
		db.WithContext(ctx).Delete(&testUser)
	}()

	repProfile := authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: testUser.ID,
	}
	if err := db.WithContext(ctx).Create(&repProfile).Error; err != nil {
		t.Fatalf("failed to create test representative profile: %v", err)
	}

	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	token := generateValidToken(t, jwtManager, testUser.ID)

	repo := instRepo.NewGormInstitutionRepository(db)
	svc := instService.NewService(repo)
	router := setupTestRouter(svc, jwtManager)

	// 2. Register an institution
	instName := "National Polytechnic " + uuid.New().String()[:6]
	regInput := instService.RegisterInstitutionInput{
		Name:            instName,
		InstitutionType: "college",
		ContactEmail:    "info@polytech.edu",
		ContactPhone:    "+251911999888",
		Region:          "Addis Ababa",
		City:            "Addis Ababa",
		Address:         "Polytechnic Campus",
	}
	createdInst, err := svc.RegisterInstitution(ctx, testUser.ID, regInput)
	if err != nil {
		t.Fatalf("failed to register institution: %v", err)
	}

	defer func() {
		// Clean up created verification requests and documents
		db.WithContext(ctx).Unscoped().Where("institution_id = ?", createdInst.ID).Delete(&domain.InstitutionVerificationRequest{})
		db.WithContext(ctx).Where("id = ?", createdInst.ID).Delete(&domain.Institution{})
	}()

	// 3. Submit verification request via HTTP endpoint
	url := "/api/v1/institutions/" + createdInst.ID.String() + "/verification-requests"
	fields := defaultValidVerificationFields()
	files := defaultValidVerificationFiles()

	req, err := createMultipartVerificationRequest(url, token, fields, files)
	if err != nil {
		t.Fatalf("failed to create request: %v", err)
	}

	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created, got %d. Body: %s", w.Code, w.Body.String())
	}

	var resp struct {
		Success bool                                              `json:"success"`
		Message string                                            `json:"message"`
		Data    instDelivery.VerificationSubmissionResponseData `json:"data"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("failed to parse response: %v", err)
	}

	if resp.Data.ID == uuid.Nil {
		t.Fatal("expected valid verification request ID")
	}

	// 4. Verify Database State
	var dbReq domain.InstitutionVerificationRequest
	if err := db.WithContext(ctx).Preload("Documents").Where("id = ?", resp.Data.ID).First(&dbReq).Error; err != nil {
		t.Fatalf("failed to fetch verification request from DB: %v", err)
	}
	if dbReq.Status != domain.VerificationRequestStatusPending {
		t.Errorf("expected DB request status pending, got %s", dbReq.Status)
	}
	if len(dbReq.Documents) != 2 {
		t.Fatalf("expected 2 documents in DB, got %d", len(dbReq.Documents))
	}

	// Verify profile legal details updated in DB
	var dbProfile domain.InstitutionProfile
	if err := db.WithContext(ctx).Where("institution_id = ?", createdInst.ID).First(&dbProfile).Error; err != nil {
		t.Fatalf("failed to fetch profile from DB: %v", err)
	}
	if dbProfile.LegalName == nil || *dbProfile.LegalName != "Global Institute of Technology Ltd." {
		t.Errorf("expected DB profile legal name, got %v", dbProfile.LegalName)
	}
	if dbProfile.RegistrationNumber == nil || *dbProfile.RegistrationNumber != "REG-GIT-2024-001" {
		t.Errorf("expected DB profile reg number, got %v", dbProfile.RegistrationNumber)
	}
	if dbProfile.VerificationStatus != "pending" {
		t.Errorf("expected DB profile verification status pending, got %s", dbProfile.VerificationStatus)
	}

	// 4b. Test resubmission after requires_information:
	// Set the request to requires_information
	adminUser := authDomain.User{ID: uuid.New(), Email: "admin-" + uuid.New().String()[:6] + "@test.com"}
	_ = db.WithContext(ctx).Create(&adminUser)
	defer db.WithContext(ctx).Delete(&adminUser)

	adminNotes := "Please upload higher resolution scan of license"
	now := time.Now().UTC()
	if err := db.WithContext(ctx).Model(&domain.InstitutionVerificationRequest{}).Where("id = ?", resp.Data.ID).Updates(map[string]interface{}{
		"status":       domain.VerificationRequestStatusRequiresInformation,
		"reviewed_by":  adminUser.ID,
		"reviewed_at":  now,
		"review_notes": adminNotes,
	}).Error; err != nil {
		t.Fatalf("failed to update status to requires_information: %v", err)
	}

	// Representative resubmits updated verification request
	updatedFields := defaultValidVerificationFields()
	updatedFields["legal_name"] = "Global Institute of Technology Corporation"
	resubmitReq, err := createMultipartVerificationRequest(url, token, updatedFields, defaultValidVerificationFiles())
	if err != nil {
		t.Fatalf("failed to create resubmit request: %v", err)
	}

	wResubmit := httptest.NewRecorder()
	router.ServeHTTP(wResubmit, resubmitReq)
	if wResubmit.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created on resubmission, got %d. Body: %s", wResubmit.Code, wResubmit.Body.String())
	}

	var resubmitResp struct {
		Success bool                                            `json:"success"`
		Data    instDelivery.VerificationSubmissionResponseData `json:"data"`
	}
	if err := json.Unmarshal(wResubmit.Body.Bytes(), &resubmitResp); err != nil {
		t.Fatalf("failed to decode resubmit response: %v", err)
	}
	if resubmitResp.Data.ID != resp.Data.ID {
		t.Fatalf("expected resubmitted request to preserve ID %s, got %s", resp.Data.ID, resubmitResp.Data.ID)
	}

	// Verify DB state after resubmission
	var dbReqResubmitted domain.InstitutionVerificationRequest
	if err := db.WithContext(ctx).Preload("Documents").Where("id = ?", resp.Data.ID).First(&dbReqResubmitted).Error; err != nil {
		t.Fatalf("failed to fetch resubmitted request: %v", err)
	}
	if dbReqResubmitted.Status != domain.VerificationRequestStatusPending {
		t.Errorf("expected resubmitted request status pending, got %s", dbReqResubmitted.Status)
	}
	if dbReqResubmitted.ReviewedBy != nil || dbReqResubmitted.ReviewedAt != nil {
		t.Errorf("expected reviewed_by and reviewed_at to be reset to nil")
	}
	if len(dbReqResubmitted.Documents) != 2 {
		t.Errorf("expected exactly 2 documents, got %d", len(dbReqResubmitted.Documents))
	}

	// 5. Concurrency Test on a fresh institution:
	// Register a new institution and submit 3 verification requests concurrently.
	// Exactly ONE must succeed (201 Created), and the others must return 409 Conflict!
	testUser2 := authDomain.User{
		ID:           uuid.New(),
		Email:        "inst-rep-concur-" + uuid.New().String()[:8] + "@adadiko.test",
		PasswordHash: "hashed_pwd",
	}
	if err := db.WithContext(ctx).Create(&testUser2).Error; err != nil {
		t.Fatalf("failed to create testUser2: %v", err)
	}
	defer func() {
		db.WithContext(ctx).Where("user_id = ?", testUser2.ID).Delete(&authDomain.InstitutionRepresentativeProfile{})
		db.WithContext(ctx).Delete(&testUser2)
	}()

	repProfile2 := authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: testUser2.ID,
	}
	if err := db.WithContext(ctx).Create(&repProfile2).Error; err != nil {
		t.Fatalf("failed to create repProfile2: %v", err)
	}

	token2 := generateValidToken(t, jwtManager, testUser2.ID)

	instNameConcur := "Concurrent Academy " + uuid.New().String()[:6]
	concurInst, err := svc.RegisterInstitution(ctx, testUser2.ID, instService.RegisterInstitutionInput{
		Name:            instNameConcur,
		InstitutionType: "college",
		ContactEmail:    "concur@academy.edu",
		ContactPhone:    "+251911444555",
		Region:          "Addis Ababa",
		City:            "Addis Ababa",
		Address:         "Campus A",
	})
	if err != nil {
		t.Fatalf("failed to create second institution for concurrency: %v", err)
	}
	defer func() {
		db.WithContext(ctx).Unscoped().Where("institution_id = ?", concurInst.ID).Delete(&domain.InstitutionVerificationRequest{})
		db.WithContext(ctx).Where("id = ?", concurInst.ID).Delete(&domain.Institution{})
	}()

	concurURL := "/api/v1/institutions/" + concurInst.ID.String() + "/verification-requests"
	const concurrentSubmissions = 3
	var wg sync.WaitGroup
	statusCodes := make([]int, concurrentSubmissions)

	for i := 0; i < concurrentSubmissions; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			concurReq, reqErr := createMultipartVerificationRequest(concurURL, token2, defaultValidVerificationFields(), defaultValidVerificationFiles())
			if reqErr != nil {
				return
			}
			rec := httptest.NewRecorder()
			router.ServeHTTP(rec, concurReq)
			statusCodes[idx] = rec.Code
		}(i)
	}
	wg.Wait()

	count201 := 0
	count409 := 0
	for _, code := range statusCodes {
		if code == http.StatusCreated {
			count201++
		} else if code == http.StatusConflict {
			count409++
		}
	}

	if count201 != 1 {
		t.Errorf("expected exactly one 201 Created among concurrent submissions, got %d. Codes: %v", count201, statusCodes)
	}
	if count409 != concurrentSubmissions-1 {
		t.Errorf("expected %d 409 Conflict codes among concurrent submissions, got %d. Codes: %v", concurrentSubmissions-1, count409, statusCodes)
	}
}
