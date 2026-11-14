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

type mockAdminRolesService struct {
	mockService
	getRolesByInstIDFn          func(ctx context.Context, instID uuid.UUID) ([]domain.InstitutionRole, error)
	assignRoleToInstFn          func(ctx context.Context, instID uuid.UUID, name string, slug string, description string, perms []int) (*domain.InstitutionRole, error)
	assignPlatformRoleToInstsFn func(ctx context.Context, platformRoleID int, instIDs []uuid.UUID) ([]*domain.InstitutionRole, error)
	deleteInstRoleFn            func(ctx context.Context, instID uuid.UUID, roleID uuid.UUID) error
	assignMemberRoleFn          func(ctx context.Context, authUserID uuid.UUID, instID uuid.UUID, memberID uuid.UUID, roleID uuid.UUID) (*domain.InstitutionMember, error)
}

func (m *mockAdminRolesService) GetRolesByInstitutionID(ctx context.Context, instID uuid.UUID) ([]domain.InstitutionRole, error) {
	if m.getRolesByInstIDFn != nil {
		return m.getRolesByInstIDFn(ctx, instID)
	}
	return []domain.InstitutionRole{
		{ID: uuid.New(), InstitutionID: instID, Name: "Educator", Slug: "institution_educator"},
	}, nil
}

func (m *mockAdminRolesService) AssignRoleToInstitution(ctx context.Context, instID uuid.UUID, name string, slug string, description string, perms []int) (*domain.InstitutionRole, error) {
	if m.assignRoleToInstFn != nil {
		return m.assignRoleToInstFn(ctx, instID, name, slug, description, perms)
	}
	return &domain.InstitutionRole{
		ID:            uuid.New(),
		InstitutionID: instID,
		Name:          name,
		Slug:          slug,
	}, nil
}

func (m *mockAdminRolesService) AssignPlatformRoleToInstitutions(ctx context.Context, platformRoleID int, instIDs []uuid.UUID) ([]*domain.InstitutionRole, error) {
	if m.assignPlatformRoleToInstsFn != nil {
		return m.assignPlatformRoleToInstsFn(ctx, platformRoleID, instIDs)
	}
	var roles []*domain.InstitutionRole
	for _, id := range instIDs {
		roles = append(roles, &domain.InstitutionRole{
			ID:            uuid.New(),
			InstitutionID: id,
			Name:          "Curriculum Lead",
			Slug:          "curriculum-lead",
		})
	}
	return roles, nil
}

func (m *mockAdminRolesService) DeleteInstitutionRole(ctx context.Context, instID uuid.UUID, roleID uuid.UUID) error {
	if m.deleteInstRoleFn != nil {
		return m.deleteInstRoleFn(ctx, instID, roleID)
	}
	return nil
}

func (m *mockAdminRolesService) CreateInstitutionRole(ctx context.Context, authUserID uuid.UUID, instID uuid.UUID, name string, slug string, description string, perms []int) (*domain.InstitutionRole, error) {
	return nil, nil
}

func (m *mockAdminRolesService) AssignMemberRole(ctx context.Context, authUserID uuid.UUID, instID uuid.UUID, memberID uuid.UUID, roleID uuid.UUID) (*domain.InstitutionMember, error) {
	if m.assignMemberRoleFn != nil {
		return m.assignMemberRoleFn(ctx, authUserID, instID, memberID, roleID)
	}
	return &domain.InstitutionMember{
		ID:            memberID,
		InstitutionID: instID,
		PrimaryRole:   "Curriculum Lead",
		Roles: []domain.InstitutionRole{
			{ID: roleID, InstitutionID: instID, Name: "Curriculum Lead", Slug: "curriculum-lead"},
		},
	}, nil
}

func setupAdminRolesRouter(svc instService.Service, jwtManager *security.JWTManager) *gin.Engine {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	apiV1 := r.Group("/api/v1")

	adminGroup := apiV1.Group("")
	adminGroup.Use(middleware.Authenticate(jwtManager))

	instGroup := apiV1.Group("")
	instGroup.Use(middleware.Authenticate(jwtManager))

	handler := instDelivery.NewHandler(svc)
	handler.RegisterAdminRoutes(adminGroup)
	handler.RegisterRoutes(instGroup)

	return r
}

func TestAdminRoles_Endpoints(t *testing.T) {
	jwtManager := security.NewJWTManager("test-secret-key-32-chars-minimum-ok", 24*time.Hour)
	adminUserID := uuid.New()
	adminToken, _, _ := jwtManager.GenerateToken(adminUserID, "admin@school.com")
	instID := uuid.New()
	roleID := uuid.New()
	memberID := uuid.New()

	t.Run("GET /api/v1/admin/institutions/:institution_id/roles - 200 Success", func(t *testing.T) {
		svc := &mockAdminRolesService{}
		r := setupAdminRolesRouter(svc, jwtManager)

		req, _ := http.NewRequest(http.MethodGet, "/api/v1/admin/institutions/"+instID.String()+"/roles", nil)
		req.Header.Set("Authorization", "Bearer "+adminToken)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected status 200, got %d. Body: %s", w.Code, w.Body.String())
		}
	})

	t.Run("POST /api/v1/admin/institutions/:institution_id/roles - 200 Provision Role", func(t *testing.T) {
		svc := &mockAdminRolesService{}
		r := setupAdminRolesRouter(svc, jwtManager)

		body := map[string]interface{}{
			"name":           "Curriculum Lead",
			"slug":           "curriculum-lead",
			"description":    "Lead curriculum designer",
			"permission_ids": []int{1, 2},
		}
		raw, _ := json.Marshal(body)

		req, _ := http.NewRequest(http.MethodPost, "/api/v1/admin/institutions/"+instID.String()+"/roles", bytes.NewReader(raw))
		req.Header.Set("Authorization", "Bearer "+adminToken)
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected status 200, got %d. Body: %s", w.Code, w.Body.String())
		}
	})

	t.Run("POST /api/v1/admin/roles/:role_id/assign-institutions - 200 Batch Assign", func(t *testing.T) {
		svc := &mockAdminRolesService{}
		r := setupAdminRolesRouter(svc, jwtManager)

		body := map[string]interface{}{
			"institution_ids": []string{instID.String()},
		}
		raw, _ := json.Marshal(body)

		req, _ := http.NewRequest(http.MethodPost, "/api/v1/admin/roles/3/assign-institutions", bytes.NewReader(raw))
		req.Header.Set("Authorization", "Bearer "+adminToken)
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected status 200, got %d. Body: %s", w.Code, w.Body.String())
		}
	})

	t.Run("DELETE /api/v1/admin/institutions/:institution_id/roles/:role_id - 200 Success", func(t *testing.T) {
		svc := &mockAdminRolesService{}
		r := setupAdminRolesRouter(svc, jwtManager)

		req, _ := http.NewRequest(http.MethodDelete, "/api/v1/admin/institutions/"+instID.String()+"/roles/"+roleID.String(), nil)
		req.Header.Set("Authorization", "Bearer "+adminToken)
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected status 200, got %d. Body: %s", w.Code, w.Body.String())
		}
	})

	t.Run("PUT /api/v1/institutions/:institution_id/members/:member_id/roles - 200 Success", func(t *testing.T) {
		svc := &mockAdminRolesService{}
		r := setupAdminRolesRouter(svc, jwtManager)

		body := map[string]interface{}{
			"role_id": roleID.String(),
		}
		raw, _ := json.Marshal(body)

		req, _ := http.NewRequest(http.MethodPut, "/api/v1/institutions/"+instID.String()+"/members/"+memberID.String()+"/roles", bytes.NewReader(raw))
		req.Header.Set("Authorization", "Bearer "+adminToken)
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected status 200, got %d. Body: %s", w.Code, w.Body.String())
		}
	})
}
