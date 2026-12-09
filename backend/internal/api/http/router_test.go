package http

import (
	"testing"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/config"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/database"
	"github.com/gin-gonic/gin"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

// TestAdminCourseRoutesLiveUnderAdminPrefix pins the Issue 3 fix: the
// admin course review endpoints must be registered under
// /api/v1/admin/courses/* — the paths the frontend calls
// (courseService listPendingReviewCourses / approveCourse /
// requestCourseRevisions / rejectCourse / entitlements) and the paths the
// Swagger @Router annotations declare. Registering them under
// /api/v1/courses/* instead left /api/v1/admin/courses/* unregistered, so
// Gin answered every admin queue/approve call with plain-text
// "404 page not found" and the frontend reported "Failed to parse
// response from server" with an empty approval queue.
//
// The router is built against a lazy *gorm.DB (no live connection is
// opened at registration time), so this test needs no database.
func TestAdminCourseRoutesLiveUnderAdminPrefix(t *testing.T) {
	gin.SetMode(gin.TestMode)

	gormDB, err := gorm.Open(postgres.Open("host=localhost user=postgres password=postgres dbname=postgres port=5432 sslmode=disable"), &gorm.Config{})
	if err != nil {
		t.Fatalf("opening lazy gorm DB failed: %v", err)
	}
	db := &database.Database{DB: gormDB}

	cfg := &config.Config{
		App:     config.AppConfig{Env: "test"},
		JWT:     config.JWTConfig{Secret: "test-secret", Expiration: time.Hour},
		Storage: config.StorageConfig{Driver: "local", LocalRoot: "./uploads/private"},
	}

	router := NewRouter(cfg, db)

	routes := router.Routes()
	hasRoute := func(method, path string) bool {
		for _, r := range routes {
			if r.Method == method && r.Path == path {
				return true
			}
		}
		return false
	}

	for _, want := range []struct{ method, path string }{
		{"GET", "/api/v1/admin/courses/pending-review"},
		{"POST", "/api/v1/admin/courses/:id/approve"},
		{"POST", "/api/v1/admin/courses/:id/request-revisions"},
		{"POST", "/api/v1/admin/courses/:id/reject"},
		{"GET", "/api/v1/admin/courses/duplicate-enrollments"},
		{"POST", "/api/v1/admin/courses/storage/cleanup"},
		{"POST", "/api/v1/admin/courses/:id/entitlements"},
		{"DELETE", "/api/v1/admin/courses/:id/entitlements/:learnerId"},
		{"GET", "/api/v1/admin/courses/:id/entitlements"},
		{"GET", "/api/v1/admin/courses/:id/entitlements/:learnerId"},
	} {
		if !hasRoute(want.method, want.path) {
			t.Errorf("expected %s %s to be registered (frontend calls this path)", want.method, want.path)
		}
	}

	// The old, wrong registration must not exist: /api/v1/courses/* is
	// the public/authenticated course area, not the admin area.
	for _, wrong := range []struct{ method, path string }{
		{"GET", "/api/v1/courses/pending-review"},
		{"POST", "/api/v1/courses/:id/approve"},
	} {
		if hasRoute(wrong.method, wrong.path) {
			t.Errorf("did not expect %s %s to be registered: admin course routes live under /api/v1/admin/courses", wrong.method, wrong.path)
		}
	}
}
