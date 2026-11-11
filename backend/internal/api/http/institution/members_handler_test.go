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
	instService "github.com/adadiko-org/NEXT/backend/internal/modules/institution/service"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type mockMemberHttpService struct {
	mockService
	listMembersFn        func(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, filter domain.InstitutionMemberFilter) ([]domain.InstitutionMember, int64, error)
	getMemberByIDFn      func(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, memberID uuid.UUID) (*domain.InstitutionMember, error)
	updateMemberStatusFn func(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, memberID uuid.UUID, status string, reason ...string) error
}

func (m *mockMemberHttpService) ListMembers(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, filter domain.InstitutionMemberFilter) ([]domain.InstitutionMember, int64, error) {
	if m.listMembersFn != nil {
		return m.listMembersFn(ctx, authUserID, institutionID, filter)
	}
	return nil, 0, nil
}

func (m *mockMemberHttpService) GetMemberByID(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, memberID uuid.UUID) (*domain.InstitutionMember, error) {
	if m.getMemberByIDFn != nil {
		return m.getMemberByIDFn(ctx, authUserID, institutionID, memberID)
	}
	return nil, nil
}

func (m *mockMemberHttpService) UpdateMemberStatus(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, memberID uuid.UUID, status string, reason ...string) error {
	if m.updateMemberStatusFn != nil {
		return m.updateMemberStatusFn(ctx, authUserID, institutionID, memberID, status, reason...)
	}
	return nil
}

func setupMemberRouter(svc instService.Service, jwtManager *security.JWTManager) *gin.Engine {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	apiV1 := r.Group("/api/v1")

	instGroup := apiV1.Group("")
	instGroup.Use(middleware.Authenticate(jwtManager))

	handler := instDelivery.NewHandler(svc)
	handler.RegisterRoutes(instGroup)

	return r
}

func TestMemberHandlers_Endpoints(t *testing.T) {
	jwtManager := security.NewJWTManager("test-secret-key-32-chars-minimum-ok", 24*time.Hour)
	adminUserID := uuid.New()
	adminToken, _, _ := jwtManager.GenerateToken(adminUserID, "admin@school.com")
	institutionID := uuid.New()
	memberID := uuid.New()

	t.Run("GET /institutions/:id/members - Success 200 with members and pagination", func(t *testing.T) {
		svc := &mockMemberHttpService{
			listMembersFn: func(ctx context.Context, authUserID uuid.UUID, instID uuid.UUID, filter domain.InstitutionMemberFilter) ([]domain.InstitutionMember, int64, error) {
				return []domain.InstitutionMember{
					{
						ID:             memberID,
						InstitutionID:  instID,
						Email:          "educator@school.com",
						Name:           "Dr. Educator",
						Status:         "active",
						MembershipType: "employee",
						PrimaryRole:    "Educator",
					},
				}, 1, nil
			},
		}
		router := setupMemberRouter(svc, jwtManager)

		req, _ := http.NewRequest(http.MethodGet, "/api/v1/institutions/"+institutionID.String()+"/members?page=1&limit=10&status=active&type=employee", nil)
		req.Header.Set("Authorization", "Bearer "+adminToken)

		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected status 200, got %d: %s", w.Code, w.Body.String())
		}

		var res struct {
			Success bool                                `json:"success"`
			Data    instDelivery.ListMembersResponseData `json:"data"`
		}
		_ = json.Unmarshal(w.Body.Bytes(), &res)
		if !res.Success || len(res.Data.Items) != 1 {
			t.Errorf("unexpected response body: %s", w.Body.String())
		}
		if res.Data.Items[0].Email != "educator@school.com" {
			t.Errorf("expected email educator@school.com, got %s", res.Data.Items[0].Email)
		}
	})

	t.Run("GET /institutions/:id/members - 401 Unauthorized without token", func(t *testing.T) {
		svc := &mockMemberHttpService{}
		router := setupMemberRouter(svc, jwtManager)

		req, _ := http.NewRequest(http.MethodGet, "/api/v1/institutions/"+institutionID.String()+"/members", nil)

		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		if w.Code != http.StatusUnauthorized {
			t.Fatalf("expected status 401, got %d", w.Code)
		}
	})

	t.Run("GET /institutions/:id/members - 403 Forbidden when unauthorized for institution", func(t *testing.T) {
		svc := &mockMemberHttpService{
			listMembersFn: func(ctx context.Context, authUserID uuid.UUID, instID uuid.UUID, filter domain.InstitutionMemberFilter) ([]domain.InstitutionMember, int64, error) {
				return nil, 0, domain.ErrUnauthorizedInstitutionAccess
			},
		}
		router := setupMemberRouter(svc, jwtManager)

		req, _ := http.NewRequest(http.MethodGet, "/api/v1/institutions/"+institutionID.String()+"/members", nil)
		req.Header.Set("Authorization", "Bearer "+adminToken)

		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		if w.Code != http.StatusForbidden {
			t.Fatalf("expected status 403, got %d: %s", w.Code, w.Body.String())
		}
	})

	t.Run("PATCH /institutions/:id/members/:member_id/status - Success 200", func(t *testing.T) {
		svc := &mockMemberHttpService{
			updateMemberStatusFn: func(ctx context.Context, authUserID uuid.UUID, instID uuid.UUID, mID uuid.UUID, status string, reason ...string) error {
				if status != "suspended" {
					t.Errorf("expected status 'suspended', got %s", status)
				}
				return nil
			},
		}
		router := setupMemberRouter(svc, jwtManager)

		body, _ := json.Marshal(instDelivery.UpdateMemberStatusRequest{
			Status: "suspended",
		})
		req, _ := http.NewRequest(http.MethodPatch, "/api/v1/institutions/"+institutionID.String()+"/members/"+memberID.String()+"/status", bytes.NewBuffer(body))
		req.Header.Set("Authorization", "Bearer "+adminToken)
		req.Header.Set("Content-Type", "application/json")

		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected status 200, got %d: %s", w.Code, w.Body.String())
		}
	})

	t.Run("GET /institutions/:id/members/:member_id - Success 200", func(t *testing.T) {
		svc := &mockMemberHttpService{
			getMemberByIDFn: func(ctx context.Context, authUserID uuid.UUID, instID uuid.UUID, mID uuid.UUID) (*domain.InstitutionMember, error) {
				return &domain.InstitutionMember{
					ID:             mID,
					InstitutionID:  instID,
					Email:          "single.educator@school.com",
					Name:           "Prof. X",
					Status:         "active",
					MembershipType: "employee",
					PrimaryRole:    "Educator",
					Phone:          "+1234567890",
					Bio:            "Mathematics instructor",
				}, nil
			},
		}
		router := setupMemberRouter(svc, jwtManager)

		req, _ := http.NewRequest(http.MethodGet, "/api/v1/institutions/"+institutionID.String()+"/members/"+memberID.String(), nil)
		req.Header.Set("Authorization", "Bearer "+adminToken)

		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected status 200, got %d: %s", w.Code, w.Body.String())
		}

		var res struct {
			Success bool                                   `json:"success"`
			Data    instDelivery.InstitutionMemberResponse `json:"data"`
		}
		_ = json.Unmarshal(w.Body.Bytes(), &res)
		if !res.Success || res.Data.Email != "single.educator@school.com" || res.Data.Phone != "+1234567890" {
			t.Errorf("unexpected response body: %s", w.Body.String())
		}
	})

	t.Run("GET /institutions/:id/members/:member_id - 404 Not Found", func(t *testing.T) {
		svc := &mockMemberHttpService{
			getMemberByIDFn: func(ctx context.Context, authUserID uuid.UUID, instID uuid.UUID, mID uuid.UUID) (*domain.InstitutionMember, error) {
				return nil, domain.ErrInstitutionMembershipNotFound
			},
		}
		router := setupMemberRouter(svc, jwtManager)

		req, _ := http.NewRequest(http.MethodGet, "/api/v1/institutions/"+institutionID.String()+"/members/"+memberID.String(), nil)
		req.Header.Set("Authorization", "Bearer "+adminToken)

		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		if w.Code != http.StatusNotFound {
			t.Fatalf("expected status 404, got %d", w.Code)
		}
	})

	t.Run("PATCH /institutions/:id/members/:member_id/status - Success 200 with reason", func(t *testing.T) {
		var capturedReason string
		svc := &mockMemberHttpService{
			updateMemberStatusFn: func(ctx context.Context, authUserID uuid.UUID, instID uuid.UUID, mID uuid.UUID, status string, reason ...string) error {
				if status != "suspended" {
					t.Errorf("expected status 'suspended', got %s", status)
				}
				if len(reason) > 0 {
					capturedReason = reason[0]
				}
				return nil
			},
		}
		router := setupMemberRouter(svc, jwtManager)

		reasonText := "Administrative review in progress"
		body, _ := json.Marshal(instDelivery.UpdateMemberStatusRequest{
			Status: "suspended",
			Reason: &reasonText,
		})
		req, _ := http.NewRequest(http.MethodPatch, "/api/v1/institutions/"+institutionID.String()+"/members/"+memberID.String()+"/status", bytes.NewBuffer(body))
		req.Header.Set("Authorization", "Bearer "+adminToken)
		req.Header.Set("Content-Type", "application/json")

		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected status 200, got %d: %s", w.Code, w.Body.String())
		}
		if capturedReason != reasonText {
			t.Errorf("expected reason '%s', got '%s'", reasonText, capturedReason)
		}
	})

	t.Run("PATCH /institutions/:id/members/:member_id/status - 400 Invalid Status", func(t *testing.T) {
		svc := &mockMemberHttpService{
			updateMemberStatusFn: func(ctx context.Context, authUserID uuid.UUID, instID uuid.UUID, mID uuid.UUID, status string, reason ...string) error {
				return domain.ErrInvalidMemberStatus
			},
		}
		router := setupMemberRouter(svc, jwtManager)

		body, _ := json.Marshal(instDelivery.UpdateMemberStatusRequest{
			Status: "invalid_status",
		})
		req, _ := http.NewRequest(http.MethodPatch, "/api/v1/institutions/"+institutionID.String()+"/members/"+memberID.String()+"/status", bytes.NewBuffer(body))
		req.Header.Set("Authorization", "Bearer "+adminToken)
		req.Header.Set("Content-Type", "application/json")

		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		if w.Code != http.StatusBadRequest {
			t.Fatalf("expected status 400, got %d: %s", w.Code, w.Body.String())
		}
	})
}
