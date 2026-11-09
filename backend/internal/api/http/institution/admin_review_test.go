package institution_test

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	instDelivery "github.com/adadiko-org/NEXT/backend/internal/api/http/institution"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/middleware"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/security"
	"github.com/adadiko-org/NEXT/backend/internal/modules/institution/domain"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type mockAdminReviewService struct {
	mockService
	listReqsFn           func(ctx context.Context, filter domain.AdminVerificationFilter) ([]domain.AdminVerificationRequestItem, int64, error)
	getDetailsFn         func(ctx context.Context, requestID uuid.UUID) (*domain.InstitutionVerificationRequest, error)
	getDocFn             func(ctx context.Context, docID uuid.UUID) (*domain.InstitutionVerificationDocument, error)
	reviewDocFn          func(ctx context.Context, docID uuid.UUID, adminID uuid.UUID, status string, notes *string) (*domain.InstitutionVerificationDocument, error)
	decisionFn           func(ctx context.Context, requestID uuid.UUID, adminID uuid.UUID, decision string, notes *string, reason *string) (*domain.InstitutionVerificationRequest, error)
	myInstFn             func(ctx context.Context, userID uuid.UUID) (*domain.Institution, error)
	summaryFn            func(ctx context.Context) (*domain.VerificationSummary, error)
	listInstitutionsFn   func(ctx context.Context, filter domain.AdminInstitutionListFilter) ([]domain.AdminInstitutionListItem, int64, error)
	getAdminInstDetailFn func(ctx context.Context, institutionID uuid.UUID) (*domain.AdminInstitutionDetail, error)
}

func (m *mockAdminReviewService) GetVerificationSummary(ctx context.Context) (*domain.VerificationSummary, error) {
	if m.summaryFn != nil {
		return m.summaryFn(ctx)
	}
	return &domain.VerificationSummary{
		Total:         5,
		PendingReview: 2,
		Pending:       2,
		Approved:      2,
		Rejected:      1,
	}, nil
}

func (m *mockAdminReviewService) ListVerificationRequests(ctx context.Context, filter domain.AdminVerificationFilter) ([]domain.AdminVerificationRequestItem, int64, error) {
	if m.listReqsFn != nil {
		return m.listReqsFn(ctx, filter)
	}
	return []domain.AdminVerificationRequestItem{}, 0, nil
}

func (m *mockAdminReviewService) GetVerificationRequestDetails(ctx context.Context, requestID uuid.UUID) (*domain.InstitutionVerificationRequest, error) {
	if m.getDetailsFn != nil {
		return m.getDetailsFn(ctx, requestID)
	}
	return &domain.InstitutionVerificationRequest{ID: requestID}, nil
}

func (m *mockAdminReviewService) GetVerificationDocumentByID(ctx context.Context, docID uuid.UUID) (*domain.InstitutionVerificationDocument, error) {
	if m.getDocFn != nil {
		return m.getDocFn(ctx, docID)
	}
	return &domain.InstitutionVerificationDocument{ID: docID}, nil
}

func (m *mockAdminReviewService) ReviewVerificationDocument(ctx context.Context, docID uuid.UUID, adminID uuid.UUID, status string, notes *string) (*domain.InstitutionVerificationDocument, error) {
	if m.reviewDocFn != nil {
		return m.reviewDocFn(ctx, docID, adminID, status, notes)
	}
	now := time.Now()
	return &domain.InstitutionVerificationDocument{
		ID:           docID,
		ReviewStatus: status,
		ReviewedBy:   &adminID,
		ReviewedAt:   &now,
		ReviewNotes:  notes,
	}, nil
}

func (m *mockAdminReviewService) ApplyFinalDecision(ctx context.Context, requestID uuid.UUID, adminID uuid.UUID, decision string, notes *string, reason *string) (*domain.InstitutionVerificationRequest, error) {
	if m.decisionFn != nil {
		return m.decisionFn(ctx, requestID, adminID, decision, notes, reason)
	}
	now := time.Now()
	return &domain.InstitutionVerificationRequest{
		ID:              requestID,
		Status:          decision,
		ReviewedBy:      &adminID,
		ReviewedAt:      &now,
		ReviewNotes:     notes,
		RejectionReason: reason,
	}, nil
}

func (m *mockAdminReviewService) GetInstitutionForUser(ctx context.Context, userID uuid.UUID) (*domain.Institution, error) {
	if m.myInstFn != nil {
		return m.myInstFn(ctx, userID)
	}
	return &domain.Institution{ID: uuid.New(), Name: "Test Academy"}, nil
}

func (m *mockAdminReviewService) ListInstitutionsForAdmin(ctx context.Context, filter domain.AdminInstitutionListFilter) ([]domain.AdminInstitutionListItem, int64, error) {
	if m.listInstitutionsFn != nil {
		return m.listInstitutionsFn(ctx, filter)
	}
	return []domain.AdminInstitutionListItem{}, 0, nil
}

func (m *mockAdminReviewService) GetAdminInstitutionDetail(ctx context.Context, institutionID uuid.UUID) (*domain.AdminInstitutionDetail, error) {
	if m.getAdminInstDetailFn != nil {
		return m.getAdminInstDetailFn(ctx, institutionID)
	}
	return &domain.AdminInstitutionDetail{
		Institution: &domain.Institution{
			ID:   institutionID,
			Name: "Test Institution",
		},
	}, nil
}

func (m *mockAdminReviewService) HasInstitutionPermission(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID, permissionCode string) (bool, error) {
	return true, nil
}

func (m *mockAdminReviewService) HasInstitutionRole(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID, roleSlug string) (bool, error) {
	return true, nil
}

func (m *mockAdminReviewService) AssignInstitutionRole(ctx context.Context, institutionID uuid.UUID, targetUserID uuid.UUID, roleSlug string, assignedBy *uuid.UUID) error {
	return nil
}

func (m *mockAdminReviewService) RevokeInstitutionRole(ctx context.Context, institutionID uuid.UUID, targetUserID uuid.UUID, roleSlug string) error {
	return nil
}

func (m *mockAdminReviewService) GetMemberRoles(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID) ([]string, error) {
	return []string{domain.InstitutionRoleRepresentativeSlug}, nil
}

func (m *mockAdminReviewService) GetMemberPermissions(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID) ([]string, error) {
	return []string{domain.PermissionInstitutionProfileRead, domain.PermissionInstitutionProfileWrite}, nil
}

func setupAdminReviewRouter(svc *mockAdminReviewService, jwtManager *security.JWTManager) *gin.Engine {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	apiV1 := r.Group("/api/v1")

	authGroup := apiV1.Group("")
	authGroup.Use(middleware.Authenticate(jwtManager))

	handler := instDelivery.NewHandler(svc)
	handler.RegisterRoutes(authGroup)
	handler.RegisterAdminRoutes(authGroup)
	return r
}

func TestListAdminVerificationRequests(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	adminID := uuid.New()
	token := generateValidToken(t, jwtManager, adminID)

	reqID := uuid.New()
	instID := uuid.New()
	var capturedFilter domain.AdminVerificationFilter
	svc := &mockAdminReviewService{
		listReqsFn: func(ctx context.Context, filter domain.AdminVerificationFilter) ([]domain.AdminVerificationRequestItem, int64, error) {
			capturedFilter = filter
			return []domain.AdminVerificationRequestItem{
				{
					ID:                 reqID,
					InstitutionID:      instID,
					InstitutionName:    "Hawassa University",
					LegalName:          "Hawassa University Ltd",
					RegistrationNumber: "HU-12345",
					InstitutionType:    "university",
					SubmittedBy:        "rep@hu.edu.et",
					Status:             "pending",
					TotalDocuments:     2,
					ApprovedDocuments:  0,
					RejectedDocuments:  0,
					PendingDocuments:   2,
				},
			}, 1, nil
		},
	}

	router := setupAdminReviewRouter(svc, jwtManager)
	req := httptest.NewRequest(http.MethodGet, "/api/v1/admin/institution-verification-requests?page=1&limit=10&status=pending", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	rec := httptest.NewRecorder()

	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d: %s", rec.Code, rec.Body.String())
	}

	var body map[string]interface{}
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("failed to decode response: %v", err)
	}

	if body["success"] != true {
		t.Fatalf("expected success: true, got %v", body["success"])
	}

	// Verify default exclude_approved is true
	if !capturedFilter.ExcludeApproved {
		t.Fatalf("expected default ExcludeApproved to be true, got %v", capturedFilter.ExcludeApproved)
	}

	// Verify explicit exclude_approved=false
	req2 := httptest.NewRequest(http.MethodGet, "/api/v1/admin/institution-verification-requests?exclude_approved=false", nil)
	req2.Header.Set("Authorization", "Bearer "+token)
	rec2 := httptest.NewRecorder()
	router.ServeHTTP(rec2, req2)
	if capturedFilter.ExcludeApproved {
		t.Fatalf("expected ExcludeApproved to be false when requested, got %v", capturedFilter.ExcludeApproved)
	}
}

func TestGetAdminVerificationRequestDetails(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	adminID := uuid.New()
	token := generateValidToken(t, jwtManager, adminID)

	reqID := uuid.New()
	svc := &mockAdminReviewService{
		getDetailsFn: func(ctx context.Context, id uuid.UUID) (*domain.InstitutionVerificationRequest, error) {
			if id != reqID {
				return nil, domain.ErrVerificationRequestNotFound
			}
			return &domain.InstitutionVerificationRequest{
				ID:     reqID,
				Status: "pending",
			}, nil
		},
	}

	router := setupAdminReviewRouter(svc, jwtManager)
	req := httptest.NewRequest(http.MethodGet, "/api/v1/admin/institution-verification-requests/"+reqID.String(), nil)
	req.Header.Set("Authorization", "Bearer "+token)
	rec := httptest.NewRecorder()

	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d: %s", rec.Code, rec.Body.String())
	}
}

func TestGetVerificationSummary(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	adminID := uuid.New()
	token := generateValidToken(t, jwtManager, adminID)

	svc := &mockAdminReviewService{}
	router := setupAdminReviewRouter(svc, jwtManager)

	req := httptest.NewRequest(http.MethodGet, "/api/v1/admin/institution-verification-requests/summary", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	rec := httptest.NewRecorder()

	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d: %s", rec.Code, rec.Body.String())
	}

	var res map[string]interface{}
	if err := json.Unmarshal(rec.Body.Bytes(), &res); err != nil {
		t.Fatalf("failed to unmarshal response: %v", err)
	}

	data, ok := res["data"].(map[string]interface{})
	if !ok {
		t.Fatalf("expected data object, got %v", res["data"])
	}

	if data["total"] != float64(5) || data["pending_review"] != float64(2) {
		t.Fatalf("unexpected summary data: %v", data)
	}
}

func TestDownloadVerificationDocument_RequiresAuth(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	svc := &mockAdminReviewService{}
	router := setupAdminReviewRouter(svc, jwtManager)

	docID := uuid.New()
	// No Authorization header provided
	req := httptest.NewRequest(http.MethodGet, "/api/v1/admin/institution-verification-documents/"+docID.String()+"/download", nil)
	rec := httptest.NewRecorder()

	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("expected status 401 Unauthorized when missing auth header, got %d: %s", rec.Code, rec.Body.String())
	}
}

func TestReviewVerificationDocument(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	adminID := uuid.New()
	token := generateValidToken(t, jwtManager, adminID)

	docID := uuid.New()
	svc := &mockAdminReviewService{}

	router := setupAdminReviewRouter(svc, jwtManager)

	payload := map[string]interface{}{
		"status": "approved",
		"notes":  "Valid certificate",
	}
	bodyBytes, _ := json.Marshal(payload)

	req := httptest.NewRequest(http.MethodPatch, "/api/v1/admin/institution-verification-documents/"+docID.String()+"/review", bytes.NewReader(bodyBytes))
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()

	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d: %s", rec.Code, rec.Body.String())
	}
}

func TestApplyFinalDecision(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	adminID := uuid.New()
	token := generateValidToken(t, jwtManager, adminID)

	reqID := uuid.New()
	svc := &mockAdminReviewService{}

	router := setupAdminReviewRouter(svc, jwtManager)

	payload := map[string]interface{}{
		"decision": "approved",
		"notes":    "All legal documents validated",
	}
	bodyBytes, _ := json.Marshal(payload)

	req := httptest.NewRequest(http.MethodPatch, "/api/v1/admin/institution-verification-requests/"+reqID.String()+"/decision", bytes.NewReader(bodyBytes))
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()

	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d: %s", rec.Code, rec.Body.String())
	}
}

func TestGetMyInstitution(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID)

	svc := &mockAdminReviewService{
		myInstFn: func(ctx context.Context, uID uuid.UUID) (*domain.Institution, error) {
			return &domain.Institution{
				ID:   uuid.New(),
				Name: "Addis Ababa Academy",
			}, nil
		},
	}

	router := setupAdminReviewRouter(svc, jwtManager)
	req := httptest.NewRequest(http.MethodGet, "/api/v1/institutions/me", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	rec := httptest.NewRecorder()

	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d: %s", rec.Code, rec.Body.String())
	}
}

func TestListAdminInstitutions(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	adminID := uuid.New()
	token := generateValidToken(t, jwtManager, adminID)

	instID := uuid.New()
	svc := &mockAdminReviewService{
		listInstitutionsFn: func(ctx context.Context, filter domain.AdminInstitutionListFilter) ([]domain.AdminInstitutionListItem, int64, error) {
			return []domain.AdminInstitutionListItem{
				{
					ID:                 instID,
					Name:               "Addis Ababa University",
					Slug:               "addis-ababa-university",
					InstitutionType:    "university",
					OperationalStatus:  "active",
					VerificationStatus: "verified",
					LegalName:          "Addis Ababa University Legal",
					RegistrationNumber: "AAU-12345",
					ContactEmail:       "info@aau.edu.et",
					ContactPhone:       "+251911223344",
					CreatedAt:          time.Now(),
				},
			}, 1, nil
		},
	}

	router := setupAdminReviewRouter(svc, jwtManager)
	req := httptest.NewRequest(http.MethodGet, "/api/v1/admin/institutions?page=1&limit=10&operational_status=active", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	rec := httptest.NewRecorder()

	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d: %s", rec.Code, rec.Body.String())
	}

	var res struct {
		Success bool `json:"success"`
		Data    struct {
			Institutions []domain.AdminInstitutionListItem `json:"institutions"`
			Total        int64                             `json:"total"`
		} `json:"data"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &res); err != nil {
		t.Fatalf("failed to decode response: %v", err)
	}
	if !res.Success || len(res.Data.Institutions) != 1 || res.Data.Institutions[0].ID != instID {
		t.Fatalf("unexpected institutions response: %+v", res)
	}
}

func TestGetAdminInstitutionDetails(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	adminID := uuid.New()
	token := generateValidToken(t, jwtManager, adminID)

	instID := uuid.New()
	legalName := "Addis Ababa University Legal"
	regNum := "AAU-12345"
	svc := &mockAdminReviewService{
		getAdminInstDetailFn: func(ctx context.Context, id uuid.UUID) (*domain.AdminInstitutionDetail, error) {
			if id == instID {
				return &domain.AdminInstitutionDetail{
					Institution: &domain.Institution{
						ID:              instID,
						Name:            "Addis Ababa University",
						Slug:            "addis-ababa-university",
						InstitutionType: "university",
						Status:          "active",
					},
					Profile: &domain.InstitutionProfile{
						InstitutionID:      instID,
						LegalName:          &legalName,
						RegistrationNumber: &regNum,
						VerificationStatus: "verified",
					},
				}, nil
			}
			return nil, domain.ErrInstitutionNotFound
		},
	}

	router := setupAdminReviewRouter(svc, jwtManager)

	// Test found
	req := httptest.NewRequest(http.MethodGet, "/api/v1/admin/institutions/"+instID.String(), nil)
	req.Header.Set("Authorization", "Bearer "+token)
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d: %s", rec.Code, rec.Body.String())
	}

	// Test not found
	reqNotFound := httptest.NewRequest(http.MethodGet, "/api/v1/admin/institutions/"+uuid.New().String(), nil)
	reqNotFound.Header.Set("Authorization", "Bearer "+token)
	recNotFound := httptest.NewRecorder()
	router.ServeHTTP(recNotFound, reqNotFound)

	if recNotFound.Code != http.StatusNotFound {
		t.Fatalf("expected status 404, got %d: %s", recNotFound.Code, recNotFound.Body.String())
	}
}
