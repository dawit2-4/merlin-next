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

type mockRolePermService struct {
	mockService
	getPermissionsFn func(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID) ([]domain.Permission, error)
	updateRolePermsFn func(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, roleID uuid.UUID, permissionIDs []int) (*domain.InstitutionRole, error)
	toggleRolePermFn func(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, roleID uuid.UUID, permissionID int, granted bool) (*domain.InstitutionRole, error)
}

func (m *mockRolePermService) GetInstitutionPermissions(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID) ([]domain.Permission, error) {
	if m.getPermissionsFn != nil {
		return m.getPermissionsFn(ctx, authUserID, institutionID)
	}
	return []domain.Permission{
		{ID: 1, Code: "institution:profile:read", Module: "institution", Description: "View profile"},
		{ID: 2, Code: "institution:roles:manage", Module: "institution", Description: "Manage roles"},
	}, nil
}

func (m *mockRolePermService) UpdateRolePermissions(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, roleID uuid.UUID, permissionIDs []int) (*domain.InstitutionRole, error) {
	if m.updateRolePermsFn != nil {
		return m.updateRolePermsFn(ctx, authUserID, institutionID, roleID, permissionIDs)
	}
	return &domain.InstitutionRole{
		ID:            roleID,
		InstitutionID: institutionID,
		Name:          "Educator",
		Slug:          "institution_educator",
	}, nil
}

func (m *mockRolePermService) ToggleRolePermission(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, roleID uuid.UUID, permissionID int, granted bool) (*domain.InstitutionRole, error) {
	if m.toggleRolePermFn != nil {
		return m.toggleRolePermFn(ctx, authUserID, institutionID, roleID, permissionID, granted)
	}
	return &domain.InstitutionRole{
		ID:            roleID,
		InstitutionID: institutionID,
		Name:          "Educator",
		Slug:          "institution_educator",
		Permissions: []domain.Permission{
			{ID: permissionID, Code: "institution:profile:read", Module: "institution"},
		},
	}, nil
}

func setupRolePermRouter(svc instService.Service, jwtManager *security.JWTManager) *gin.Engine {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	apiV1 := r.Group("/api/v1")

	authGroup := apiV1.Group("")
	authGroup.Use(middleware.Authenticate(jwtManager))

	handler := instDelivery.NewHandler(svc)
	handler.RegisterRoutes(authGroup)

	return r
}

func TestRolePermissionsHandlers(t *testing.T) {
	jwtManager := security.NewJWTManager("test-secret-key-32-chars-minimum-ok", 24*time.Hour)
	adminUserID := uuid.New()
	adminToken, _, _ := jwtManager.GenerateToken(adminUserID, "admin@adadiko.test")

	institutionID := uuid.New()
	roleID := uuid.New()

	t.Run("GET /institutions/:id/permissions - Returns 200 with available permissions", func(t *testing.T) {
		svc := &mockRolePermService{}
		router := setupRolePermRouter(svc, jwtManager)

		req, _ := http.NewRequest(http.MethodGet, "/api/v1/institutions/"+institutionID.String()+"/permissions", nil)
		req.Header.Set("Authorization", "Bearer "+adminToken)

		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected status 200, got %d: %s", w.Code, w.Body.String())
		}

		var res struct {
			Success bool                                 `json:"success"`
			Data    []instDelivery.InstitutionPermissionItem `json:"data"`
		}
		if err := json.Unmarshal(w.Body.Bytes(), &res); err != nil {
			t.Fatalf("failed to decode response: %v", err)
		}
		if !res.Success || len(res.Data) != 2 {
			t.Fatalf("unexpected response payload: %+v", res)
		}
	})

	t.Run("PUT /institutions/:id/roles/:role_id/permissions - Returns 200 on batch update", func(t *testing.T) {
		svc := &mockRolePermService{}
		router := setupRolePermRouter(svc, jwtManager)

		payload := instDelivery.UpdateRolePermissionsRequest{
			PermissionIDs: []int{1, 2},
		}
		body, _ := json.Marshal(payload)

		url := "/api/v1/institutions/" + institutionID.String() + "/roles/" + roleID.String() + "/permissions"
		req, _ := http.NewRequest(http.MethodPut, url, bytes.NewBuffer(body))
		req.Header.Set("Authorization", "Bearer "+adminToken)
		req.Header.Set("Content-Type", "application/json")

		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected status 200, got %d: %s", w.Code, w.Body.String())
		}
	})

	t.Run("PUT /institutions/:id/roles/:role_id/permissions/:permission_id - Returns 200 on toggle", func(t *testing.T) {
		svc := &mockRolePermService{}
		router := setupRolePermRouter(svc, jwtManager)

		payload := instDelivery.ToggleRolePermissionRequest{
			Granted: true,
		}
		body, _ := json.Marshal(payload)

		url := "/api/v1/institutions/" + institutionID.String() + "/roles/" + roleID.String() + "/permissions/1"
		req, _ := http.NewRequest(http.MethodPut, url, bytes.NewBuffer(body))
		req.Header.Set("Authorization", "Bearer "+adminToken)
		req.Header.Set("Content-Type", "application/json")

		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected status 200, got %d: %s", w.Code, w.Body.String())
		}
	})
}
