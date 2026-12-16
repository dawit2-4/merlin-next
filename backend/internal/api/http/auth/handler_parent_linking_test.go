package auth_test

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/security"
	"github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	authService "github.com/adadiko-org/NEXT/backend/internal/modules/auth/service"
	"github.com/google/uuid"
)

func doRequest(router http.Handler, method, path, token string, body any) *httptest.ResponseRecorder {
	var reader *bytes.Reader
	if body != nil {
		raw, _ := json.Marshal(body)
		reader = bytes.NewReader(raw)
	} else {
		reader = bytes.NewReader(nil)
	}
	req := httptest.NewRequest(method, path, reader)
	req.Header.Set("Content-Type", "application/json")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, req)
	return rec
}

// Every parent-linking endpoint rejects unauthenticated callers, and the
// old unauthenticated ID-based link-parent endpoint no longer exists.
func TestParentLinkingEndpointsRequireAuth(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	router := setupTestRouter(&mockAuthService{}, jwtManager)

	endpoints := []struct {
		method, path string
		body         any
	}{
		{http.MethodPost, "/api/v1/auth/profiles/learner/me/link-code", nil},
		{http.MethodGet, "/api/v1/auth/profiles/learner/me/parents", nil},
		{http.MethodDelete, "/api/v1/auth/profiles/learner/me/parents/" + uuid.New().String(), nil},
		{http.MethodPost, "/api/v1/auth/profiles/parent/me/redeem-link-code", map[string]string{"code": "ABCD-EFGH"}},
		{http.MethodGet, "/api/v1/auth/profiles/parent/me/children", nil},
		{http.MethodGet, "/api/v1/auth/profiles/parent/me/children/" + uuid.New().String(), nil},
		{http.MethodDelete, "/api/v1/auth/profiles/parent/me/children/" + uuid.New().String(), nil},
	}
	for _, ep := range endpoints {
		rec := doRequest(router, ep.method, ep.path, "", ep.body)
		if rec.Code != http.StatusUnauthorized {
			t.Errorf("%s %s without token: expected 401, got %d (%s)", ep.method, ep.path, rec.Code, rec.Body.String())
		}
	}

	// The removed hole: ID-based linking must not be usable, with or
	// without a token.
	payload := map[string]string{
		"learner_profile_id": uuid.New().String(),
		"parent_profile_id":  uuid.New().String(),
	}
	if rec := doRequest(router, http.MethodPost, "/api/v1/auth/profiles/link-parent", "", payload); rec.Code != http.StatusNotFound {
		t.Errorf("old link-parent without token: expected 404, got %d", rec.Code)
	}
	token := generateValidToken(t, jwtManager, uuid.New(), "parent@example.com")
	if rec := doRequest(router, http.MethodPost, "/api/v1/auth/profiles/link-parent", token, payload); rec.Code != http.StatusNotFound {
		t.Errorf("old link-parent with token: expected 404, got %d", rec.Code)
	}
}

func TestParentLinkingAuthenticatedFlow(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID, "learner@example.com")

	var generateUserID, redeemUserID uuid.UUID
	mockSvc := &mockAuthService{
		generateLinkCodeFn: func(ctx context.Context, uid uuid.UUID) (*authService.GeneratedParentLinkCode, error) {
			generateUserID = uid
			return &authService.GeneratedParentLinkCode{Code: "ABCD-EFGH", ExpiresAt: time.Now().Add(24 * time.Hour)}, nil
		},
		redeemLinkCodeFn: func(ctx context.Context, uid uuid.UUID, code, relationshipType string) (*domain.LinkedChild, error) {
			redeemUserID = uid
			if code != "ABCD-EFGH" || relationshipType != "mother" {
				t.Errorf("unexpected redeem args code=%q relationship=%q", code, relationshipType)
			}
			return &domain.LinkedChild{LearnerProfileID: uuid.New(), FirstName: "Leo", LastName: "Student"}, nil
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	rec := doRequest(router, http.MethodPost, "/api/v1/auth/profiles/learner/me/link-code", token, nil)
	if rec.Code != http.StatusCreated {
		t.Fatalf("generate: expected 201, got %d (%s)", rec.Code, rec.Body.String())
	}
	if generateUserID != userID {
		t.Fatalf("generate must resolve learner from JWT, got %s", generateUserID)
	}

	rec = doRequest(router, http.MethodPost, "/api/v1/auth/profiles/parent/me/redeem-link-code", token,
		map[string]string{"code": "ABCD-EFGH", "relationship_type": "mother"})
	if rec.Code != http.StatusCreated {
		t.Fatalf("redeem: expected 201, got %d (%s)", rec.Code, rec.Body.String())
	}
	if redeemUserID != userID {
		t.Fatalf("redeem must resolve parent from JWT, got %s", redeemUserID)
	}

	for _, ep := range []struct{ method, path string }{
		{http.MethodGet, "/api/v1/auth/profiles/learner/me/parents"},
		{http.MethodDelete, "/api/v1/auth/profiles/learner/me/parents/" + uuid.New().String()},
		{http.MethodGet, "/api/v1/auth/profiles/parent/me/children"},
		{http.MethodDelete, "/api/v1/auth/profiles/parent/me/children/" + uuid.New().String()},
	} {
		if rec := doRequest(router, ep.method, ep.path, token, nil); rec.Code != http.StatusOK {
			t.Errorf("%s %s: expected 200, got %d (%s)", ep.method, ep.path, rec.Code, rec.Body.String())
		}
	}
}

func TestParentLinkingErrorMapping(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	token := generateValidToken(t, jwtManager, uuid.New(), "parent@example.com")

	cases := []struct {
		err  error
		want int
	}{
		{domain.ErrLinkCodeInvalid, http.StatusBadRequest},
		{domain.ErrLinkCodeExpired, http.StatusBadRequest},
		{domain.ErrLinkCodeUsed, http.StatusBadRequest},
		{domain.ErrParentAlreadyLinked, http.StatusConflict},
		{domain.ErrMaxParentsReached, http.StatusConflict},
		{domain.ErrSelfParentLinkInvalid, http.StatusConflict},
		{domain.ErrParentNotFound, http.StatusNotFound},
		{domain.ErrLinkCodeRateLimited, http.StatusTooManyRequests},
	}
	for _, tc := range cases {
		mockSvc := &mockAuthService{
			redeemLinkCodeFn: func(ctx context.Context, uid uuid.UUID, code, relationshipType string) (*domain.LinkedChild, error) {
				return nil, tc.err
			},
		}
		router := setupTestRouter(mockSvc, jwtManager)
		rec := doRequest(router, http.MethodPost, "/api/v1/auth/profiles/parent/me/redeem-link-code", token,
			map[string]string{"code": "ABCD-EFGH"})
		if rec.Code != tc.want {
			t.Errorf("redeem error %v: expected %d, got %d", tc.err, tc.want, rec.Code)
		}
	}

	// Unlinked child progress is 404 (link enforced in the service).
	router := setupTestRouter(&mockAuthService{}, jwtManager)
	rec := doRequest(router, http.MethodGet, "/api/v1/auth/profiles/parent/me/children/"+uuid.New().String(), token, nil)
	if rec.Code != http.StatusNotFound {
		t.Errorf("unlinked child progress: expected 404, got %d", rec.Code)
	}
}
