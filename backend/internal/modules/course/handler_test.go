package course

import (
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/adadiko-org/NEXT/backend/internal/modules/course/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/course/service"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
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

/* ---------- Issue 2: preview authorization at the HTTP layer ---------- */

type stubCourseService struct {
	service.Service
	listModules  func(ctx context.Context, courseID, userID uuid.UUID) ([]domain.CourseModule, error)
	canView      func(ctx context.Context, userID, courseID uuid.UUID) (bool, error)
	isPreview    func(ctx context.Context, filePath string) (bool, error)
	getLesson    func(ctx context.Context, lessonID, userID uuid.UUID, enrollmentID *uuid.UUID) (*domain.Lesson, error)
	listStudents func(ctx context.Context, courseID, requesterID uuid.UUID) ([]domain.CourseStudent, error)
	getCover     func(ctx context.Context, requesterID, courseID uuid.UUID) (*service.CourseCover, error)
}

func (s *stubCourseService) GetCourseCover(ctx context.Context, requesterID, courseID uuid.UUID) (*service.CourseCover, error) {
	return s.getCover(ctx, requesterID, courseID)
}

func (s *stubCourseService) ListCourseStudents(ctx context.Context, courseID, requesterID uuid.UUID) ([]domain.CourseStudent, error) {
	return s.listStudents(ctx, courseID, requesterID)
}

func (s *stubCourseService) ListCourseModules(ctx context.Context, courseID, userID uuid.UUID) ([]domain.CourseModule, error) {
	return s.listModules(ctx, courseID, userID)
}

func (s *stubCourseService) CanViewCourseContent(ctx context.Context, userID, courseID uuid.UUID) (bool, error) {
	return s.canView(ctx, userID, courseID)
}

func (s *stubCourseService) IsPreviewContent(ctx context.Context, filePath string) (bool, error) {
	return s.isPreview(ctx, filePath)
}

func (s *stubCourseService) GetLesson(ctx context.Context, lessonID, userID uuid.UUID, enrollmentID *uuid.UUID) (*domain.Lesson, error) {
	return s.getLesson(ctx, lessonID, userID, enrollmentID)
}

// testUserMiddleware mimics AuthenticateOptional: a valid X-Test-User header
// sets userID, its absence leaves the request unauthenticated.
func testUserMiddleware(c *gin.Context) {
	if raw := c.GetHeader("X-Test-User"); raw != "" {
		if id, err := uuid.Parse(raw); err == nil {
			c.Set("userID", id)
		}
	}
	c.Next()
}

func TestListCourseModulesHandlerPreview(t *testing.T) {
	gin.SetMode(gin.TestMode)
	ownerID := uuid.New()
	strangerID := uuid.New()
	courseID := uuid.New()
	modules := []domain.CourseModule{
		{ID: uuid.New(), CourseID: courseID, Title: "Module 1", OrderIndex: 0},
		{ID: uuid.New(), CourseID: courseID, Title: "Module 2", OrderIndex: 1},
	}

	var seenUserID uuid.UUID
	stub := &stubCourseService{
		listModules: func(ctx context.Context, cID, userID uuid.UUID) ([]domain.CourseModule, error) {
			seenUserID = userID
			if cID != courseID {
				return nil, service.ErrCourseNotFound
			}
			// The stub mirrors the service rule: only the owner may list
			// modules of this (unpublished) course.
			if userID != ownerID {
				return nil, service.ErrCourseNotFound
			}
			return modules, nil
		},
	}
	h := NewHandler(stub)
	router := gin.New()
	router.Use(testUserMiddleware)
	router.GET("/api/v1/courses/:id/modules", h.ListCourseModules)

	// Owner gets the modules, and the handler forwarded their identity.
	req := httptest.NewRequest(http.MethodGet, "/api/v1/courses/"+courseID.String()+"/modules", nil)
	req.Header.Set("X-Test-User", ownerID.String())
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("owner: expected 200, got %d (%s)", w.Code, w.Body.String())
	}
	if seenUserID != ownerID {
		t.Errorf("handler passed userID %v to the service, want owner %v", seenUserID, ownerID)
	}
	if !strings.Contains(w.Body.String(), "Module 1") || !strings.Contains(w.Body.String(), "Module 2") {
		t.Errorf("owner response missing modules: %s", w.Body.String())
	}

	// Another authenticated user gets the same 404 as for a missing course.
	req = httptest.NewRequest(http.MethodGet, "/api/v1/courses/"+courseID.String()+"/modules", nil)
	req.Header.Set("X-Test-User", strangerID.String())
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusNotFound {
		t.Errorf("stranger: expected 404, got %d (%s)", w.Code, w.Body.String())
	}

	// Unauthenticated callers get 404 too (not the module list, not 500).
	req = httptest.NewRequest(http.MethodGet, "/api/v1/courses/"+courseID.String()+"/modules", nil)
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusNotFound {
		t.Errorf("anonymous: expected 404, got %d (%s)", w.Code, w.Body.String())
	}
}

func TestServePrivateFilePathParsingAndPreview(t *testing.T) {
	gin.SetMode(gin.TestMode)
	userID := uuid.New()
	courseID := uuid.New()
	lessonID := uuid.New()
	materialID := uuid.New()
	filePath := "/courses/" + courseID.String() + "/lessons/" + lessonID.String() + "/materials/" + materialID.String()

	stub := &stubCourseService{
		canView: func(ctx context.Context, uID, cID uuid.UUID) (bool, error) {
			return uID == userID && cID == courseID, nil
		},
		isPreview: func(ctx context.Context, path string) (bool, error) {
			// Only the preview lesson's files count as preview content.
			return strings.Contains(path, lessonID.String()), nil
		},
	}
	h := NewHandler(stub)
	router := gin.New()
	router.Use(testUserMiddleware)
	router.GET("/api/v1/courses/uploads/private/*filepath", h.ServePrivateFile)

	// Unauthenticated: 401, before any path handling.
	req := httptest.NewRequest(http.MethodGet, "/api/v1/courses/uploads/private"+filePath, nil)
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Errorf("unauthenticated: expected 401, got %d (%s)", w.Code, w.Body.String())
	}

	// Authenticated owner, file absent from disk: the request must get
	// past path parsing and authorization (404 file-not-found), proving
	// the old always-400 path bug is fixed.
	req = httptest.NewRequest(http.MethodGet, "/api/v1/courses/uploads/private"+filePath, nil)
	req.Header.Set("X-Test-User", userID.String())
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusNotFound {
		t.Errorf("owner, missing file: expected 404 file-not-found, got %d (%s)", w.Code, w.Body.String())
	}

	// Another user on a non-preview file: 403 (not 400, not the file).
	otherFile := "/courses/" + courseID.String() + "/materials/" + materialID.String()
	req = httptest.NewRequest(http.MethodGet, "/api/v1/courses/uploads/private"+otherFile, nil)
	req.Header.Set("X-Test-User", uuid.New().String())
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusForbidden {
		t.Errorf("stranger, non-preview file: expected 403, got %d (%s)", w.Code, w.Body.String())
	}

	// Another user on a preview lesson's file: the preview bypass lets
	// the request through to the filesystem check (404, not 403).
	req = httptest.NewRequest(http.MethodGet, "/api/v1/courses/uploads/private"+filePath, nil)
	req.Header.Set("X-Test-User", uuid.New().String())
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusNotFound {
		t.Errorf("stranger, preview file: expected 404 file-not-found (preview bypass), got %d (%s)", w.Code, w.Body.String())
	}

	// Directory traversal stays rejected.
	req = httptest.NewRequest(http.MethodGet, "/api/v1/courses/uploads/private/courses/"+courseID.String()+"/../../etc/passwd", nil)
	req.Header.Set("X-Test-User", userID.String())
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusBadRequest {
		t.Errorf("traversal: expected 400, got %d (%s)", w.Code, w.Body.String())
	}
}

func TestGetLessonHandlerMapsUnauthorizedTo403(t *testing.T) {
	gin.SetMode(gin.TestMode)
	lessonID := uuid.New()
	moduleID := uuid.New()
	courseID := uuid.New()

	stub := &stubCourseService{
		getLesson: func(ctx context.Context, lID, userID uuid.UUID, enrollmentID *uuid.UUID) (*domain.Lesson, error) {
			return nil, service.ErrUnauthorizedContentAccess
		},
	}
	h := NewHandler(stub)
	router := gin.New()
	router.Use(testUserMiddleware)
	router.GET("/api/v1/courses/:id/modules/:moduleId/lessons/:lessonId", h.GetLesson)

	req := httptest.NewRequest(http.MethodGet, "/api/v1/courses/"+courseID.String()+"/modules/"+moduleID.String()+"/lessons/"+lessonID.String(), nil)
	req.Header.Set("X-Test-User", uuid.New().String())
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	// Previously this fell through to 500; unauthorized content access is
	// a 403.
	if w.Code != http.StatusForbidden {
		t.Errorf("expected 403, got %d (%s)", w.Code, w.Body.String())
	}
}

// TestParseCourseListFilters pins the Explore Courses query parameters:
// skills_stage (age range = Skills stage) and provider_type are passed
// through only when they are valid values; access_type, search and the
// ID filters keep working; unknown values are ignored, never an error.
func TestParseCourseListFilters(t *testing.T) {
	gin.SetMode(gin.TestMode)

	parse := func(query string) map[string]interface{} {
		w := httptest.NewRecorder()
		c, _ := gin.CreateTestContext(w)
		c.Request = httptest.NewRequest(http.MethodGet, "/api/v1/courses?"+query, nil)
		return parseCourseListFilters(c)
	}

	filters := parse("skills_stage=stage-2&provider_type=independent&access_type=premium&search=go")
	if filters["skills_stage"] != "stage-2" {
		t.Errorf("expected skills_stage stage-2, got %v", filters["skills_stage"])
	}
	if filters["provider_type"] != "independent" {
		t.Errorf("expected provider_type independent, got %v", filters["provider_type"])
	}
	if filters["access_type"] != "premium" {
		t.Errorf("expected access_type premium, got %v", filters["access_type"])
	}
	if filters["search"] != "go" {
		t.Errorf("expected search go, got %v", filters["search"])
	}

	// Invalid stage / provider values are dropped, valid ones survive.
	filters = parse("skills_stage=stage-9&provider_type=school&skills_stage=stage-1")
	if _, ok := filters["skills_stage"]; ok {
		t.Errorf("expected invalid skills_stage to be dropped, got %v", filters["skills_stage"])
	}
	if _, ok := filters["provider_type"]; ok {
		t.Errorf("expected invalid provider_type to be dropped, got %v", filters["provider_type"])
	}

	for _, stage := range []string{"stage-1", "stage-2", "stage-3", "stage-4"} {
		filters = parse("skills_stage=" + stage)
		if filters["skills_stage"] != stage {
			t.Errorf("expected skills_stage %s, got %v", stage, filters["skills_stage"])
		}
	}
	filters = parse("provider_type=institution")
	if filters["provider_type"] != "institution" {
		t.Errorf("expected provider_type institution, got %v", filters["provider_type"])
	}
}

/* ---------- Hardening: roster endpoint status mapping + field hygiene ---------- */

// The roster handler must map service outcomes to 401/403/404/200 and
// the serialized roster must never carry learner email or date of birth.
func TestListCourseStudentsHandler(t *testing.T) {
	gin.SetMode(gin.TestMode)
	ownerID := uuid.New()
	strangerID := uuid.New()
	courseID := uuid.New()
	missingCourseID := uuid.New()

	var seenRequester uuid.UUID
	stub := &stubCourseService{
		listStudents: func(ctx context.Context, cID, requesterID uuid.UUID) ([]domain.CourseStudent, error) {
			seenRequester = requesterID
			if cID == missingCourseID {
				return nil, service.ErrCourseNotFound
			}
			if requesterID != ownerID {
				return nil, service.ErrUnauthorized
			}
			return []domain.CourseStudent{
				{EnrollmentID: uuid.New(), LearnerID: uuid.New(), LearnerName: "Aster Bekele", Status: "active", Progress: 40},
			}, nil
		},
	}
	h := NewHandler(stub)
	router := gin.New()
	router.Use(testUserMiddleware)
	router.GET("/api/v1/courses/:id/students", h.ListCourseStudents)

	get := func(path, user string) *httptest.ResponseRecorder {
		req := httptest.NewRequest(http.MethodGet, path, nil)
		if user != "" {
			req.Header.Set("X-Test-User", user)
		}
		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)
		return w
	}

	// Unauthenticated: 401 before the service is consulted.
	if w := get("/api/v1/courses/"+courseID.String()+"/students", ""); w.Code != http.StatusUnauthorized {
		t.Errorf("anonymous: expected 401, got %d (%s)", w.Code, w.Body.String())
	}

	// Authenticated non-owner: 403.
	if w := get("/api/v1/courses/"+courseID.String()+"/students", strangerID.String()); w.Code != http.StatusForbidden {
		t.Errorf("stranger: expected 403, got %d (%s)", w.Code, w.Body.String())
	}

	// Nonexistent course: 404.
	if w := get("/api/v1/courses/"+missingCourseID.String()+"/students", ownerID.String()); w.Code != http.StatusNotFound {
		t.Errorf("missing course: expected 404, got %d (%s)", w.Code, w.Body.String())
	}

	// Owner: 200, identity forwarded, and no private fields serialized.
	w := get("/api/v1/courses/"+courseID.String()+"/students", ownerID.String())
	if w.Code != http.StatusOK {
		t.Fatalf("owner: expected 200, got %d (%s)", w.Code, w.Body.String())
	}
	if seenRequester != ownerID {
		t.Errorf("handler passed requester %v to the service, want owner %v", seenRequester, ownerID)
	}
	body := w.Body.String()
	if !strings.Contains(body, "Aster Bekele") {
		t.Errorf("owner response missing roster entry: %s", body)
	}
	for _, leaked := range []string{"email", "date_of_birth", "phone"} {
		if strings.Contains(body, leaked) {
			t.Errorf("roster response leaks %q: %s", leaked, body)
		}
	}
}

// TestGetCourseCoverHandler pins the HTTP shape of cover serving:
// published covers stream publicly with immutable caching on the
// versioned URL and ETag revalidation; unpublished covers are
// private/no-store; a not-found from the service (no cover, or an
// unpublished course the caller may not inspect) is a plain 404.
func TestGetCourseCoverHandler(t *testing.T) {
	gin.SetMode(gin.TestMode)
	ownerID := uuid.New()
	courseID := uuid.New()
	png := []byte{0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A}

	newRouter := func(published bool) *gin.Engine {
		stub := &stubCourseService{
			getCover: func(ctx context.Context, requesterID, cID uuid.UUID) (*service.CourseCover, error) {
				if cID != courseID {
					return nil, service.ErrCourseNotFound
				}
				// Mirror the service rule: unpublished covers need the owner.
				if !published && requesterID != ownerID {
					return nil, service.ErrCourseNotFound
				}
				return &service.CourseCover{
					Reader:      io.NopCloser(strings.NewReader(string(png))),
					ContentType: "image/png",
					Checksum:    "0123456789abcdef0123456789abcdef",
					FileSize:    int64(len(png)),
					Published:   published,
				}, nil
			},
		}
		router := gin.New()
		router.Use(testUserMiddleware)
		router.GET("/api/v1/courses/:id/cover", NewHandler(stub).GetCourseCover)
		return router
	}

	// Published + versioned URL: public immutable cache, correct type.
	router := newRouter(true)
	req := httptest.NewRequest(http.MethodGet, "/api/v1/courses/"+courseID.String()+"/cover?v=0123456789abcdef", nil)
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("published cover: expected 200, got %d (%s)", w.Code, w.Body.String())
	}
	if got := w.Header().Get("Content-Type"); got != "image/png" {
		t.Errorf("published cover Content-Type = %q, want image/png", got)
	}
	if got := w.Header().Get("Cache-Control"); got != "public, max-age=31536000, immutable" {
		t.Errorf("published cover Cache-Control = %q", got)
	}
	if w.Body.String() != string(png) {
		t.Errorf("published cover body mismatch")
	}

	// ETag revalidation: 304 with no body.
	req = httptest.NewRequest(http.MethodGet, "/api/v1/courses/"+courseID.String()+"/cover?v=0123456789abcdef", nil)
	req.Header.Set("If-None-Match", `"0123456789abcdef0123456789abcdef"`)
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusNotModified || w.Body.Len() != 0 {
		t.Errorf("ETag revalidation: expected 304 empty, got %d (%d bytes)", w.Code, w.Body.Len())
	}

	// Unpublished: owner gets it with private/no-store; stranger and
	// anonymous get 404.
	router = newRouter(false)
	req = httptest.NewRequest(http.MethodGet, "/api/v1/courses/"+courseID.String()+"/cover?v=0123456789abcdef", nil)
	req.Header.Set("X-Test-User", ownerID.String())
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("draft cover (owner): expected 200, got %d (%s)", w.Code, w.Body.String())
	}
	if got := w.Header().Get("Cache-Control"); got != "private, no-store" {
		t.Errorf("draft cover Cache-Control = %q, want private, no-store", got)
	}
	for _, tc := range []struct {
		name string
		user string
	}{
		{"stranger", uuid.New().String()},
		{"anonymous", ""},
	} {
		req = httptest.NewRequest(http.MethodGet, "/api/v1/courses/"+courseID.String()+"/cover", nil)
		if tc.user != "" {
			req.Header.Set("X-Test-User", tc.user)
		}
		w = httptest.NewRecorder()
		router.ServeHTTP(w, req)
		if w.Code != http.StatusNotFound {
			t.Errorf("draft cover (%s): expected 404, got %d", tc.name, w.Code)
		}
	}

	// No cover / missing course: 404.
	req = httptest.NewRequest(http.MethodGet, "/api/v1/courses/"+uuid.New().String()+"/cover", nil)
	w = httptest.NewRecorder()
	newRouter(true).ServeHTTP(w, req)
	if w.Code != http.StatusNotFound {
		t.Errorf("missing course cover: expected 404, got %d", w.Code)
	}
}
