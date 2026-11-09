package notification_test

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	notifDelivery "github.com/adadiko-org/NEXT/backend/internal/api/http/notification"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/middleware"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/security"
	"github.com/adadiko-org/NEXT/backend/internal/modules/notification/domain"
	notifService "github.com/adadiko-org/NEXT/backend/internal/modules/notification/service"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type mockNotifService struct {
	createFn      func(ctx context.Context, notif *domain.Notification) error
	listFn        func(ctx context.Context, userID uuid.UUID, limit, offset int) (*notifService.NotificationListResult, error)
	markAsReadFn  func(ctx context.Context, notifID uuid.UUID, userID uuid.UUID) error
	markAllReadFn func(ctx context.Context, userID uuid.UUID) error
}

func (m *mockNotifService) Create(ctx context.Context, notif *domain.Notification) error {
	if m.createFn != nil {
		return m.createFn(ctx, notif)
	}
	return nil
}

func (m *mockNotifService) ListForUser(ctx context.Context, userID uuid.UUID, limit, offset int) (*notifService.NotificationListResult, error) {
	if m.listFn != nil {
		return m.listFn(ctx, userID, limit, offset)
	}
	return &notifService.NotificationListResult{
		Notifications: []domain.Notification{
			{
				ID:        uuid.New(),
				UserID:    userID,
				Title:     "Institution Verification Approved",
				Message:   "Your institution has been approved.",
				Type:      domain.NotificationTypeInstitutionApproved,
				IsRead:    false,
				CreatedAt: time.Now(),
			},
		},
		Total:  1,
		Unread: 1,
	}, nil
}

func (m *mockNotifService) MarkAsRead(ctx context.Context, notifID uuid.UUID, userID uuid.UUID) error {
	if m.markAsReadFn != nil {
		return m.markAsReadFn(ctx, notifID, userID)
	}
	return nil
}

func (m *mockNotifService) MarkAllAsRead(ctx context.Context, userID uuid.UUID) error {
	if m.markAllReadFn != nil {
		return m.markAllReadFn(ctx, userID)
	}
	return nil
}

func setupNotifRouter(svc notifService.Service, jwtManager *security.JWTManager) *gin.Engine {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	apiV1 := r.Group("/api/v1")

	authGroup := apiV1.Group("")
	authGroup.Use(middleware.Authenticate(jwtManager))

	handler := notifDelivery.NewHandler(svc)
	handler.RegisterRoutes(authGroup)
	return r
}

func generateValidToken(t *testing.T, jwtManager *security.JWTManager, userID uuid.UUID) string {
	t.Helper()
	token, _, err := jwtManager.GenerateToken(userID, "user@test.org")
	if err != nil {
		t.Fatalf("failed to generate token: %v", err)
	}
	return token
}

func TestListNotifications_RequiresAuth(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	svc := &mockNotifService{}
	router := setupNotifRouter(svc, jwtManager)

	req := httptest.NewRequest(http.MethodGet, "/api/v1/notifications", nil)
	rec := httptest.NewRecorder()

	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("expected status 401 Unauthorized, got %d", rec.Code)
	}
}

func TestListNotifications_Success(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID)

	svc := &mockNotifService{}
	router := setupNotifRouter(svc, jwtManager)

	req := httptest.NewRequest(http.MethodGet, "/api/v1/notifications", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	rec := httptest.NewRecorder()

	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d: %s", rec.Code, rec.Body.String())
	}

	var res map[string]interface{}
	if err := json.Unmarshal(rec.Body.Bytes(), &res); err != nil {
		t.Fatalf("failed to decode response: %v", err)
	}

	data, ok := res["data"].(map[string]interface{})
	if !ok {
		t.Fatalf("expected data object, got %v", res["data"])
	}

	if data["total"] != float64(1) || data["unread"] != float64(1) {
		t.Fatalf("unexpected list data: %v", data)
	}
}

func TestMarkAsRead_Success(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID)

	notifID := uuid.New()
	called := false
	svc := &mockNotifService{
		markAsReadFn: func(ctx context.Context, nID, uID uuid.UUID) error {
			if nID == notifID && uID == userID {
				called = true
			}
			return nil
		},
	}
	router := setupNotifRouter(svc, jwtManager)

	req := httptest.NewRequest(http.MethodPatch, "/api/v1/notifications/"+notifID.String()+"/read", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	rec := httptest.NewRecorder()

	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d: %s", rec.Code, rec.Body.String())
	}

	if !called {
		t.Fatalf("expected MarkAsRead to be called with matching IDs")
	}
}

func TestMarkAllAsRead_Success(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID)

	called := false
	svc := &mockNotifService{
		markAllReadFn: func(ctx context.Context, uID uuid.UUID) error {
			if uID == userID {
				called = true
			}
			return nil
		},
	}
	router := setupNotifRouter(svc, jwtManager)

	req := httptest.NewRequest(http.MethodPatch, "/api/v1/notifications/mark-all-read", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	rec := httptest.NewRecorder()

	router.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d: %s", rec.Code, rec.Body.String())
	}

	if !called {
		t.Fatalf("expected MarkAllAsRead to be called")
	}
}
