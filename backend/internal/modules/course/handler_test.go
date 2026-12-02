package course

import (
	"testing"

	"github.com/gin-gonic/gin"
)

// TestEducatorPublishIsNotRouted pins the lifecycle decision that the
// educator PublishCourse endpoint must stay unreachable over HTTP: it would
// let an educator publish any draft bypassing institution and platform
// review. The only publish path is the platform-admin ApproveCourse
// (pending_review -> published). RegisterAuthenticatedRoutes is currently
// unused by router.go (routes are registered manually there), but it must
// stay in sync — so this test asserts on it, and the same route must not
// appear in router.go either (verified by inspection/grep in review).
func TestEducatorPublishIsNotRouted(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	h := NewHandler(nil)
	h.RegisterAuthenticatedRoutes(router.Group("/api/v1"))

	routes := router.Routes()
	hasRoute := func(method, path string) bool {
		for _, r := range routes {
			if r.Method == method && r.Path == path {
				return true
			}
		}
		return false
	}

	if hasRoute("POST", "/api/v1/courses/:id/publish") {
		t.Error("POST /api/v1/courses/:id/publish must NOT be registered: educator publish bypasses review")
	}

	// The lifecycle routes that replace it must be registered.
	for _, want := range []struct{ method, path string }{
		{"DELETE", "/api/v1/courses/:id"},
		{"POST", "/api/v1/courses/:id/withdraw"},
		{"GET", "/api/v1/courses/:id/review-history"},
		{"POST", "/api/v1/courses/:id/archive"},
	} {
		if !hasRoute(want.method, want.path) {
			t.Errorf("expected %s %s to be registered", want.method, want.path)
		}
	}
}
