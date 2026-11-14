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

type mockInvitationHttpService struct {
	mockService
	inviteEducatorFn     func(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, input instService.InviteEducatorInput) (*domain.InstitutionEducatorInvitation, string, error)
	listInvitationsFn    func(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, filter domain.InvitationFilter) ([]domain.InstitutionEducatorInvitation, int64, error)
	validateInvitationFn func(ctx context.Context, rawToken string) (*instService.InvitationValidationData, error)
	acceptInvitationFn   func(ctx context.Context, authUserID uuid.UUID, rawToken string) (*domain.EducatorInstitutionMembership, error)
	declineInvitationFn  func(ctx context.Context, rawToken string) error
	resendInvitationFn   func(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, invitationID uuid.UUID) (*domain.InstitutionEducatorInvitation, string, error)
	revokeInvitationFn   func(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, invitationID uuid.UUID) error
	getRolesFn           func(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID) ([]domain.InstitutionRole, error)
}

func (m *mockInvitationHttpService) InviteEducator(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, input instService.InviteEducatorInput) (*domain.InstitutionEducatorInvitation, string, error) {
	if m.inviteEducatorFn != nil {
		return m.inviteEducatorFn(ctx, authUserID, institutionID, input)
	}
	return nil, "", nil
}

func (m *mockInvitationHttpService) ListInvitations(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, filter domain.InvitationFilter) ([]domain.InstitutionEducatorInvitation, int64, error) {
	if m.listInvitationsFn != nil {
		return m.listInvitationsFn(ctx, authUserID, institutionID, filter)
	}
	return nil, 0, nil
}

func (m *mockInvitationHttpService) ValidateInvitation(ctx context.Context, rawToken string) (*instService.InvitationValidationData, error) {
	if m.validateInvitationFn != nil {
		return m.validateInvitationFn(ctx, rawToken)
	}
	return nil, nil
}

func (m *mockInvitationHttpService) AcceptInvitation(ctx context.Context, authUserID uuid.UUID, rawToken string) (*domain.EducatorInstitutionMembership, error) {
	if m.acceptInvitationFn != nil {
		return m.acceptInvitationFn(ctx, authUserID, rawToken)
	}
	return nil, nil
}

func (m *mockInvitationHttpService) DeclineInvitation(ctx context.Context, rawToken string) error {
	if m.declineInvitationFn != nil {
		return m.declineInvitationFn(ctx, rawToken)
	}
	return nil
}

func (m *mockInvitationHttpService) ResendInvitation(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, invitationID uuid.UUID) (*domain.InstitutionEducatorInvitation, string, error) {
	if m.resendInvitationFn != nil {
		return m.resendInvitationFn(ctx, authUserID, institutionID, invitationID)
	}
	return nil, "", nil
}

func (m *mockInvitationHttpService) RevokeInvitation(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, invitationID uuid.UUID) error {
	if m.revokeInvitationFn != nil {
		return m.revokeInvitationFn(ctx, authUserID, institutionID, invitationID)
	}
	return nil
}

func (m *mockInvitationHttpService) GetInstitutionRoles(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID) ([]domain.InstitutionRole, error) {
	if m.getRolesFn != nil {
		return m.getRolesFn(ctx, authUserID, institutionID)
	}
	return nil, nil
}

func (m *mockInvitationHttpService) GetInstitutionPermissions(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID) ([]domain.Permission, error) {
	return nil, nil
}

func (m *mockInvitationHttpService) UpdateRolePermissions(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, roleID uuid.UUID, permissionIDs []int) (*domain.InstitutionRole, error) {
	return &domain.InstitutionRole{ID: roleID, InstitutionID: institutionID}, nil
}

func (m *mockInvitationHttpService) ToggleRolePermission(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, roleID uuid.UUID, permissionID int, granted bool) (*domain.InstitutionRole, error) {
	return &domain.InstitutionRole{ID: roleID, InstitutionID: institutionID}, nil
}

func (m *mockInvitationHttpService) GetRolesByInstitutionID(ctx context.Context, institutionID uuid.UUID) ([]domain.InstitutionRole, error) {
	return nil, nil
}

func (m *mockInvitationHttpService) AssignRoleToInstitution(ctx context.Context, institutionID uuid.UUID, name string, slug string, description string, permissionIDs []int) (*domain.InstitutionRole, error) {
	return nil, nil
}

func (m *mockInvitationHttpService) AssignPlatformRoleToInstitutions(ctx context.Context, platformRoleID int, institutionIDs []uuid.UUID) ([]*domain.InstitutionRole, error) {
	return nil, nil
}

func (m *mockInvitationHttpService) DeleteInstitutionRole(ctx context.Context, institutionID uuid.UUID, roleID uuid.UUID) error {
	return nil
}

func (m *mockInvitationHttpService) CreateInstitutionRole(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, name string, slug string, description string, permissionIDs []int) (*domain.InstitutionRole, error) {
	return nil, nil
}

func (m *mockInvitationHttpService) AssignMemberRole(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, memberID uuid.UUID, roleID uuid.UUID) (*domain.InstitutionMember, error) {
	return nil, nil
}

func setupInvitationRouter(svc instService.Service, jwtManager *security.JWTManager) *gin.Engine {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	apiV1 := r.Group("/api/v1")

	handler := instDelivery.NewHandler(svc)
	handler.RegisterPublicRoutes(apiV1)

	authGroup := apiV1.Group("")
	authGroup.Use(middleware.Authenticate(jwtManager))
	handler.RegisterRoutes(authGroup)

	return r
}

func TestInvitationHandlers_Endpoints(t *testing.T) {
	jwtManager := security.NewJWTManager("test-secret-key-that-is-at-least-32-chars-long", 24*time.Hour)
	adminUserID := uuid.New()
	adminToken, _, _ := jwtManager.GenerateToken(adminUserID, "admin@adadiko.test")

	institutionID := uuid.New()
	roleID := uuid.New()

	t.Run("POST /institutions/:id/invitations - Success 201", func(t *testing.T) {
		svc := &mockInvitationHttpService{
			inviteEducatorFn: func(ctx context.Context, authUserID uuid.UUID, instID uuid.UUID, input instService.InviteEducatorInput) (*domain.InstitutionEducatorInvitation, string, error) {
				return &domain.InstitutionEducatorInvitation{
					ID:             uuid.New(),
					InstitutionID:  instID,
					Email:          input.Email,
					MembershipType: input.MembershipType,
					RoleID:         roleID,
					Status:         domain.InvitationStatusPending,
					ExpiresAt:      time.Now().Add(7 * 24 * time.Hour),
					CreatedAt:      time.Now(),
					Role:           &domain.InstitutionRole{ID: roleID, Name: "Educator"},
				}, "raw-test-token", nil
			},
		}
		router := setupInvitationRouter(svc, jwtManager)

		body, _ := json.Marshal(map[string]interface{}{
			"email":           "educator@example.com",
			"membership_type": "employee",
		})
		req, _ := http.NewRequest(http.MethodPost, "/api/v1/institutions/"+institutionID.String()+"/invitations", bytes.NewBuffer(body))
		req.Header.Set("Authorization", "Bearer "+adminToken)
		req.Header.Set("Content-Type", "application/json")

		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		if w.Code != http.StatusCreated {
			t.Fatalf("expected status 201, got %d: %s", w.Code, w.Body.String())
		}
	})

	t.Run("GET /invitations/validate - Success 200 without auth", func(t *testing.T) {
		svc := &mockInvitationHttpService{
			validateInvitationFn: func(ctx context.Context, rawToken string) (*instService.InvitationValidationData, error) {
				return &instService.InvitationValidationData{
					ID:              uuid.New(),
					InstitutionID:   institutionID,
					InstitutionName: "Test Academy",
					Email:           "educator@example.com",
					MembershipType:  "employee",
					RoleID:          roleID,
					RoleName:        "Educator",
					Status:          domain.InvitationStatusPending,
					ExpiresAt:       time.Now().Add(7 * 24 * time.Hour),
				}, nil
			},
		}
		router := setupInvitationRouter(svc, jwtManager)

		req, _ := http.NewRequest(http.MethodGet, "/api/v1/invitations/validate?token=valid-token", nil)
		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected status 200, got %d: %s", w.Code, w.Body.String())
		}
	})

	t.Run("POST /invitations/accept - Success 200 with auth", func(t *testing.T) {
		svc := &mockInvitationHttpService{
			acceptInvitationFn: func(ctx context.Context, authUserID uuid.UUID, rawToken string) (*domain.EducatorInstitutionMembership, error) {
				now := time.Now()
				return &domain.EducatorInstitutionMembership{
					ID:             uuid.New(),
					InstitutionID:  institutionID,
					UserID:         &authUserID,
					Status:         domain.MembershipStatusActive,
					MembershipType: "employee",
					JoinedAt:       &now,
				}, nil
			},
		}
		router := setupInvitationRouter(svc, jwtManager)

		body, _ := json.Marshal(map[string]interface{}{
			"token": "valid-token",
		})
		req, _ := http.NewRequest(http.MethodPost, "/api/v1/invitations/accept", bytes.NewBuffer(body))
		req.Header.Set("Authorization", "Bearer "+adminToken)
		req.Header.Set("Content-Type", "application/json")

		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected status 200, got %d: %s", w.Code, w.Body.String())
		}
	})

	t.Run("POST /invitations/decline - Success 200", func(t *testing.T) {
		svc := &mockInvitationHttpService{
			declineInvitationFn: func(ctx context.Context, rawToken string) error {
				return nil
			},
		}
		router := setupInvitationRouter(svc, jwtManager)

		body, _ := json.Marshal(map[string]interface{}{
			"token": "decline-token",
		})
		req, _ := http.NewRequest(http.MethodPost, "/api/v1/invitations/decline", bytes.NewBuffer(body))
		req.Header.Set("Content-Type", "application/json")

		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected status 200, got %d: %s", w.Code, w.Body.String())
		}
	})

	t.Run("GET /institutions/:id/roles - Success 200", func(t *testing.T) {
		svc := &mockInvitationHttpService{
			getRolesFn: func(ctx context.Context, authUserID uuid.UUID, instID uuid.UUID) ([]domain.InstitutionRole, error) {
				desc := "Teaching staff"
				return []domain.InstitutionRole{
					{
						ID:            roleID,
						InstitutionID: instID,
						Name:          "Educator",
						Slug:          domain.InstitutionRoleEducatorSlug,
						Description:   &desc,
					},
				}, nil
			},
		}
		router := setupInvitationRouter(svc, jwtManager)

		req, _ := http.NewRequest(http.MethodGet, "/api/v1/institutions/"+institutionID.String()+"/roles", nil)
		req.Header.Set("Authorization", "Bearer "+adminToken)

		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected status 200, got %d: %s", w.Code, w.Body.String())
		}
	})

	t.Run("POST /institutions/:id/invitations/:inv_id/resend - Success 200", func(t *testing.T) {
		invitationID := uuid.New()
		svc := &mockInvitationHttpService{
			resendInvitationFn: func(ctx context.Context, authUserID uuid.UUID, instID uuid.UUID, invID uuid.UUID) (*domain.InstitutionEducatorInvitation, string, error) {
				return &domain.InstitutionEducatorInvitation{
					ID:             invID,
					InstitutionID:  instID,
					Email:          "resend@example.com",
					MembershipType: "employee",
					RoleID:         roleID,
					Status:         domain.InvitationStatusPending,
					ExpiresAt:      time.Now().Add(7 * 24 * time.Hour),
					CreatedAt:      time.Now(),
					Role:           &domain.InstitutionRole{ID: roleID, Name: "Educator"},
				}, "new-raw-token", nil
			},
		}
		router := setupInvitationRouter(svc, jwtManager)

		req, _ := http.NewRequest(http.MethodPost, "/api/v1/institutions/"+institutionID.String()+"/invitations/"+invitationID.String()+"/resend", nil)
		req.Header.Set("Authorization", "Bearer "+adminToken)

		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected status 200, got %d: %s", w.Code, w.Body.String())
		}
	})

	t.Run("POST /institutions/:id/invitations/:inv_id/revoke - Success 200", func(t *testing.T) {
		invitationID := uuid.New()
		svc := &mockInvitationHttpService{
			revokeInvitationFn: func(ctx context.Context, authUserID uuid.UUID, instID uuid.UUID, invID uuid.UUID) error {
				return nil
			},
		}
		router := setupInvitationRouter(svc, jwtManager)

		req, _ := http.NewRequest(http.MethodPost, "/api/v1/institutions/"+institutionID.String()+"/invitations/"+invitationID.String()+"/revoke", nil)
		req.Header.Set("Authorization", "Bearer "+adminToken)

		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected status 200, got %d: %s", w.Code, w.Body.String())
		}
	})

	t.Run("GET /institutions/:id/invitations - Success 200 with dropdown filters", func(t *testing.T) {
		svc := &mockInvitationHttpService{
			listInvitationsFn: func(ctx context.Context, authUserID uuid.UUID, instID uuid.UUID, filter domain.InvitationFilter) ([]domain.InstitutionEducatorInvitation, int64, error) {
				if filter.Status != "pending" {
					t.Errorf("expected status filter 'pending', got '%s'", filter.Status)
				}
				if filter.MembershipType != "employee" {
					t.Errorf("expected membership_type filter 'employee', got '%s'", filter.MembershipType)
				}
				if filter.RoleID == nil || *filter.RoleID != roleID {
					t.Errorf("expected role_id filter %s, got %v", roleID, filter.RoleID)
				}
				return []domain.InstitutionEducatorInvitation{
					{
						ID:             uuid.New(),
						InstitutionID:  instID,
						Email:          "filtered@school.com",
						MembershipType: "employee",
						RoleID:         roleID,
						Status:         "pending",
					},
				}, 1, nil
			},
		}
		router := setupInvitationRouter(svc, jwtManager)

		req, _ := http.NewRequest(http.MethodGet, "/api/v1/institutions/"+institutionID.String()+"/invitations?status=pending&membership_type=employee&role_id="+roleID.String(), nil)
		req.Header.Set("Authorization", "Bearer "+adminToken)

		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)

		if w.Code != http.StatusOK {
			t.Fatalf("expected status 200, got %d: %s", w.Code, w.Body.String())
		}
	})
}
