package auth_test

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"sync"
	"testing"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/api/http/auth"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/security"
	"github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	authDomain "github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/auth/repository"
	authService "github.com/adadiko-org/NEXT/backend/internal/modules/auth/service"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

// mockAuthService allows custom behavior for tests.
type mockAuthService struct {
	createRepProfileFn     func(ctx context.Context, userID uuid.UUID) (*domain.InstitutionRepresentativeProfile, error)
	getUserWithProfilesFn  func(ctx context.Context, id uuid.UUID) (*domain.User, error)
	updateLearnerProfileFn func(ctx context.Context, userID uuid.UUID, input authService.UpdateLearnerProfileInput) (*domain.LearnerProfile, error)
	generateLinkCodeFn     func(ctx context.Context, userID uuid.UUID) (*authService.GeneratedParentLinkCode, error)
	redeemLinkCodeFn       func(ctx context.Context, userID uuid.UUID, code, relationshipType string) (*domain.LinkedChild, error)
	listMyChildrenFn       func(ctx context.Context, userID uuid.UUID) ([]domain.LinkedChild, error)
	getMyChildProgressFn   func(ctx context.Context, userID, learnerProfileID uuid.UUID) (*domain.LinkedChild, error)
}

func (m *mockAuthService) Register(ctx context.Context, email, password string, phoneNumber *string) (*domain.User, error) {
	return nil, nil
}
func (m *mockAuthService) Login(ctx context.Context, email, password string) (*authService.LoginResult, error) {
	return nil, nil
}
func (m *mockAuthService) GetUserByID(ctx context.Context, id uuid.UUID) (*domain.User, error) {
	return nil, nil
}
func (m *mockAuthService) GetUserWithProfiles(ctx context.Context, id uuid.UUID) (*domain.User, error) {
	if m.getUserWithProfilesFn != nil {
		return m.getUserWithProfilesFn(ctx, id)
	}
	return nil, nil
}
func (m *mockAuthService) VerifyEmail(ctx context.Context, email, code string) (*domain.User, error) {
	return nil, nil
}
func (m *mockAuthService) ResendVerification(ctx context.Context, email string) error {
	return nil
}
func (m *mockAuthService) CreateLearnerProfile(ctx context.Context, userID uuid.UUID, input authService.CreateLearnerInput) (*domain.LearnerProfile, error) {
	return nil, nil
}
func (m *mockAuthService) UpdateLearnerProfile(ctx context.Context, userID uuid.UUID, input authService.UpdateLearnerProfileInput) (*domain.LearnerProfile, error) {
	if m.updateLearnerProfileFn != nil {
		return m.updateLearnerProfileFn(ctx, userID, input)
	}
	return nil, nil
}
func (m *mockAuthService) CreateEducatorProfile(ctx context.Context, userID uuid.UUID, input authService.CreateEducatorInput) (*domain.EducatorProfile, error) {
	return nil, nil
}
func (m *mockAuthService) CreateParentProfile(ctx context.Context, userID uuid.UUID) (*domain.ParentProfile, error) {
	return nil, nil
}
func (m *mockAuthService) CreateInstitutionRepresentativeProfile(ctx context.Context, userID uuid.UUID) (*domain.InstitutionRepresentativeProfile, error) {
	if m.createRepProfileFn != nil {
		return m.createRepProfileFn(ctx, userID)
	}
	now := time.Now()
	return &domain.InstitutionRepresentativeProfile{
		ID:        uuid.New(),
		UserID:    userID,
		CreatedAt: now,
		UpdatedAt: now,
	}, nil
}
func (m *mockAuthService) GetInstitutionRepresentativeProfile(ctx context.Context, userID uuid.UUID) (*domain.InstitutionRepresentativeProfile, error) {
	now := time.Now()
	return &domain.InstitutionRepresentativeProfile{
		ID:        uuid.New(),
		UserID:    userID,
		CreatedAt: now,
		UpdatedAt: now,
	}, nil
}
func (m *mockAuthService) LinkParentToLearner(ctx context.Context, learnerProfileID, parentProfileID uuid.UUID, relationshipType string) error {
	return nil
}
func (m *mockAuthService) GetLearnerParents(ctx context.Context, learnerProfileID uuid.UUID) ([]domain.ParentProfile, error) {
	return nil, nil
}
func (m *mockAuthService) GetParentLearners(ctx context.Context, parentProfileID uuid.UUID) ([]domain.LearnerProfile, error) {
	return nil, nil
}
func (m *mockAuthService) IsAccountLocked(ctx context.Context, email string) (bool, error) {
	return false, nil
}
func (m *mockAuthService) GenerateParentLinkCode(ctx context.Context, userID uuid.UUID) (*authService.GeneratedParentLinkCode, error) {
	if m.generateLinkCodeFn != nil {
		return m.generateLinkCodeFn(ctx, userID)
	}
	return &authService.GeneratedParentLinkCode{Code: "ABCD-EFGH", ExpiresAt: time.Now().Add(24 * time.Hour)}, nil
}
func (m *mockAuthService) RedeemParentLinkCode(ctx context.Context, userID uuid.UUID, code, relationshipType string) (*domain.LinkedChild, error) {
	if m.redeemLinkCodeFn != nil {
		return m.redeemLinkCodeFn(ctx, userID, code, relationshipType)
	}
	return &domain.LinkedChild{LearnerProfileID: uuid.New(), FirstName: "Leo", LastName: "Student"}, nil
}
func (m *mockAuthService) ListMyParents(ctx context.Context, userID uuid.UUID) ([]domain.LinkedParent, error) {
	return []domain.LinkedParent{}, nil
}
func (m *mockAuthService) ListMyChildren(ctx context.Context, userID uuid.UUID) ([]domain.LinkedChild, error) {
	if m.listMyChildrenFn != nil {
		return m.listMyChildrenFn(ctx, userID)
	}
	return []domain.LinkedChild{}, nil
}
func (m *mockAuthService) GetMyChildProgress(ctx context.Context, userID, learnerProfileID uuid.UUID) (*domain.LinkedChild, error) {
	if m.getMyChildProgressFn != nil {
		return m.getMyChildProgressFn(ctx, userID, learnerProfileID)
	}
	return nil, domain.ErrParentLinkNotFound
}
func (m *mockAuthService) UnlinkParent(ctx context.Context, userID, parentProfileID uuid.UUID) error {
	return nil
}
func (m *mockAuthService) UnlinkChild(ctx context.Context, userID, learnerProfileID uuid.UUID) error {
	return nil
}

func setupTestRouter(svc authService.Service, jwtManager *security.JWTManager) *gin.Engine {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	apiV1 := r.Group("/api/v1")
	handler := auth.NewHandler(svc, jwtManager)
	handler.RegisterRoutes(apiV1)
	return r
}

func generateValidToken(t *testing.T, jwtManager *security.JWTManager, userID uuid.UUID, email string) string {
	t.Helper()
	token, _, err := jwtManager.GenerateToken(userID, email)
	if err != nil {
		t.Fatalf("failed to generate token: %v", err)
	}
	return token
}

func TestCreateInstitutionRepresentativeProfile_Success(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	userEmail := "rep@example.com"
	token := generateValidToken(t, jwtManager, userID, userEmail)

	var capturedUserID uuid.UUID
	mockSvc := &mockAuthService{
		createRepProfileFn: func(ctx context.Context, uID uuid.UUID) (*domain.InstitutionRepresentativeProfile, error) {
			capturedUserID = uID
			now := time.Now()
			return &domain.InstitutionRepresentativeProfile{
				ID:        uuid.New(),
				UserID:    uID,
				CreatedAt: now,
				UpdatedAt: now,
			}, nil
		},
	}

	router := setupTestRouter(mockSvc, jwtManager)

	// POST /api/v1/auth/profiles/institution-representative/:user_id
	req, _ := http.NewRequest(http.MethodPost, "/api/v1/auth/profiles/institution-representative/"+userID.String(), nil)
	req.Header.Set("Authorization", "Bearer "+token)

	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created, got %d. Body: %s", w.Code, w.Body.String())
	}

	if capturedUserID != userID {
		t.Errorf("expected service to be called with user ID %s, got %s", userID, capturedUserID)
	}

	var resp struct {
		Success bool                                    `json:"success"`
		Message string                                  `json:"message"`
		Data    domain.InstitutionRepresentativeProfile `json:"data"`
	}
	if err := json.Unmarshal(w.Body.Bytes(), &resp); err != nil {
		t.Fatalf("failed to parse response JSON: %v", err)
	}

	if !resp.Success {
		t.Errorf("expected success true, got false")
	}
	if resp.Message != "Institution representative profile created successfully" {
		t.Errorf("unexpected message: %s", resp.Message)
	}
	if resp.Data.UserID != userID {
		t.Errorf("expected data.user_id %s, got %s", userID, resp.Data.UserID)
	}
	if resp.Data.ID == uuid.Nil {
		t.Errorf("expected non-nil profile ID")
	}
}

func TestCreateInstitutionRepresentativeProfile_WithoutPathUserID(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID, "rep@example.com")

	mockSvc := &mockAuthService{}
	router := setupTestRouter(mockSvc, jwtManager)

	// POST /api/v1/auth/profiles/institution-representative (no path param)
	req, _ := http.NewRequest(http.MethodPost, "/api/v1/auth/profiles/institution-representative", nil)
	req.Header.Set("Authorization", "Bearer "+token)

	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created, got %d. Body: %s", w.Code, w.Body.String())
	}
}

func TestCreateInstitutionRepresentativeProfile_DirectRoute(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID, "rep@example.com")

	mockSvc := &mockAuthService{}
	router := setupTestRouter(mockSvc, jwtManager)

	// POST /api/v1/institution-representative-profiles
	req, _ := http.NewRequest(http.MethodPost, "/api/v1/institution-representative-profiles", nil)
	req.Header.Set("Authorization", "Bearer "+token)

	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created on direct route, got %d. Body: %s", w.Code, w.Body.String())
	}

	// GET /api/v1/institution-representative-profiles/me
	getReq, _ := http.NewRequest(http.MethodGet, "/api/v1/institution-representative-profiles/me", nil)
	getReq.Header.Set("Authorization", "Bearer "+token)

	getW := httptest.NewRecorder()
	router.ServeHTTP(getW, getReq)

	if getW.Code != http.StatusOK {
		t.Fatalf("expected 200 OK on get me, got %d. Body: %s", getW.Code, getW.Body.String())
	}
}

func TestCreateInstitutionRepresentativeProfile_Unauthorized(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	mockSvc := &mockAuthService{}
	router := setupTestRouter(mockSvc, jwtManager)

	// 1. Missing Authorization header
	req, _ := http.NewRequest(http.MethodPost, "/api/v1/auth/profiles/institution-representative/"+userID.String(), nil)
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401 Unauthorized for missing header, got %d", w.Code)
	}

	// 2. Invalid Token Format
	req, _ = http.NewRequest(http.MethodPost, "/api/v1/auth/profiles/institution-representative/"+userID.String(), nil)
	req.Header.Set("Authorization", "InvalidFormatToken")
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401 Unauthorized for invalid format, got %d", w.Code)
	}

	// 3. Invalid/Tampered Token
	req, _ = http.NewRequest(http.MethodPost, "/api/v1/auth/profiles/institution-representative/"+userID.String(), nil)
	req.Header.Set("Authorization", "Bearer tampered.token.here")
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Errorf("expected 401 Unauthorized for tampered token, got %d", w.Code)
	}
}

func TestCreateInstitutionRepresentativeProfile_Forbidden_UserMismatch(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	authUserID := uuid.New()
	targetUserID := uuid.New() // Different user!
	token := generateValidToken(t, jwtManager, authUserID, "rep@example.com")

	mockSvc := &mockAuthService{}
	router := setupTestRouter(mockSvc, jwtManager)

	req, _ := http.NewRequest(http.MethodPost, "/api/v1/auth/profiles/institution-representative/"+targetUserID.String(), nil)
	req.Header.Set("Authorization", "Bearer "+token)

	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusForbidden {
		t.Fatalf("expected 403 Forbidden on user mismatch, got %d. Body: %s", w.Code, w.Body.String())
	}
}

func TestCreateInstitutionRepresentativeProfile_BadRequest_InvalidUUIDPath(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	authUserID := uuid.New()
	token := generateValidToken(t, jwtManager, authUserID, "rep@example.com")

	mockSvc := &mockAuthService{}
	router := setupTestRouter(mockSvc, jwtManager)

	req, _ := http.NewRequest(http.MethodPost, "/api/v1/auth/profiles/institution-representative/not-a-valid-uuid", nil)
	req.Header.Set("Authorization", "Bearer "+token)

	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 Bad Request on invalid UUID in path, got %d. Body: %s", w.Code, w.Body.String())
	}
}

func TestCreateInstitutionRepresentativeProfile_Conflict_AlreadyExists(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	authUserID := uuid.New()
	token := generateValidToken(t, jwtManager, authUserID, "rep@example.com")

	mockSvc := &mockAuthService{
		createRepProfileFn: func(ctx context.Context, uID uuid.UUID) (*domain.InstitutionRepresentativeProfile, error) {
			return nil, domain.ErrProfileAlreadyExists
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	req, _ := http.NewRequest(http.MethodPost, "/api/v1/auth/profiles/institution-representative/"+authUserID.String(), nil)
	req.Header.Set("Authorization", "Bearer "+token)

	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusConflict {
		t.Fatalf("expected 409 Conflict, got %d. Body: %s", w.Code, w.Body.String())
	}
}

func TestCreateInstitutionRepresentativeProfile_NotFound_UserDoesNotExist(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	authUserID := uuid.New()
	token := generateValidToken(t, jwtManager, authUserID, "rep@example.com")

	mockSvc := &mockAuthService{
		createRepProfileFn: func(ctx context.Context, uID uuid.UUID) (*domain.InstitutionRepresentativeProfile, error) {
			return nil, domain.ErrUserNotFound
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	req, _ := http.NewRequest(http.MethodPost, "/api/v1/auth/profiles/institution-representative/"+authUserID.String(), nil)
	req.Header.Set("Authorization", "Bearer "+token)

	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusNotFound {
		t.Fatalf("expected 404 Not Found, got %d. Body: %s", w.Code, w.Body.String())
	}
}

func TestCreateInstitutionRepresentativeProfile_InternalServerError(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	authUserID := uuid.New()
	token := generateValidToken(t, jwtManager, authUserID, "rep@example.com")

	mockSvc := &mockAuthService{
		createRepProfileFn: func(ctx context.Context, uID uuid.UUID) (*domain.InstitutionRepresentativeProfile, error) {
			return nil, errors.New("unexpected database disk failure")
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	req, _ := http.NewRequest(http.MethodPost, "/api/v1/auth/profiles/institution-representative/"+authUserID.String(), nil)
	req.Header.Set("Authorization", "Bearer "+token)

	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusInternalServerError {
		t.Fatalf("expected 500 Internal Server Error, got %d. Body: %s", w.Code, w.Body.String())
	}
}

func TestCreateInstitutionRepresentativeProfile_IgnoresRequestBody(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	authUserID := uuid.New()
	spoofedUserID := uuid.New()
	token := generateValidToken(t, jwtManager, authUserID, "rep@example.com")

	var receivedUserID uuid.UUID
	mockSvc := &mockAuthService{
		createRepProfileFn: func(ctx context.Context, uID uuid.UUID) (*domain.InstitutionRepresentativeProfile, error) {
			receivedUserID = uID
			now := time.Now()
			return &domain.InstitutionRepresentativeProfile{
				ID:        uuid.New(),
				UserID:    uID,
				CreatedAt: now,
				UpdatedAt: now,
			}, nil
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	// Attempt to inject a spoofed user_id in the JSON body
	bodyData, _ := json.Marshal(map[string]string{
		"user_id": spoofedUserID.String(),
	})
	req, _ := http.NewRequest(http.MethodPost, "/api/v1/auth/profiles/institution-representative", bytes.NewBuffer(bodyData))
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")

	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created, got %d. Body: %s", w.Code, w.Body.String())
	}
	if receivedUserID != authUserID {
		t.Fatalf("expected authenticated user ID %s to be used, but got spoofed ID %s", authUserID, receivedUserID)
	}
}

func setupTestDB(t *testing.T) *gorm.DB {
	dsn := "host=localhost port=5432 user=postgres password=postgres dbname=adadiko_db sslmode=disable"
	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Silent),
	})
	if err != nil {
		t.Skipf("Skipping database integration test: postgres connection failed: %v", err)
	}
	return db
}

func TestCreateInstitutionRepresentativeProfile_EndToEndAndConcurrency(t *testing.T) {
	db := setupTestDB(t)
	ctx := context.Background()

	// 1. Create a test user in PostgreSQL
	testUser := authDomain.User{
		ID:           uuid.New(),
		Email:        "e2e-rep-" + uuid.New().String()[:8] + "@adadiko.test",
		PasswordHash: "hashed_dummy_pw",
	}
	if err := db.WithContext(ctx).Create(&testUser).Error; err != nil {
		t.Fatalf("failed to create test user: %v", err)
	}
	defer func() {
		db.WithContext(ctx).Where("user_id = ?", testUser.ID).Delete(&authDomain.InstitutionRepresentativeProfile{})
		db.WithContext(ctx).Delete(&testUser)
	}()

	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	token := generateValidToken(t, jwtManager, testUser.ID, testUser.Email)

	gormRepo := repository.NewGormAuthRepository(db)
	svc := authService.NewService(gormRepo, gormRepo, jwtManager, nil)
	router := setupTestRouter(svc, jwtManager)

	// 2. First request succeeds (201 Created)
	req1, _ := http.NewRequest(http.MethodPost, "/api/v1/auth/profiles/institution-representative/"+testUser.ID.String(), nil)
	req1.Header.Set("Authorization", "Bearer "+token)
	w1 := httptest.NewRecorder()
	router.ServeHTTP(w1, req1)

	if w1.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created on first request, got %d. Body: %s", w1.Code, w1.Body.String())
	}

	// Verify profile is in DB
	var dbProfile authDomain.InstitutionRepresentativeProfile
	if err := db.WithContext(ctx).Where("user_id = ?", testUser.ID).First(&dbProfile).Error; err != nil {
		t.Fatalf("failed to query profile from DB: %v", err)
	}
	if dbProfile.UserID != testUser.ID {
		t.Errorf("expected DB profile UserID %s, got %s", testUser.ID, dbProfile.UserID)
	}

	// 3. Second request fails with 409 Conflict
	req2, _ := http.NewRequest(http.MethodPost, "/api/v1/auth/profiles/institution-representative/"+testUser.ID.String(), nil)
	req2.Header.Set("Authorization", "Bearer "+token)
	w2 := httptest.NewRecorder()
	router.ServeHTTP(w2, req2)

	if w2.Code != http.StatusConflict {
		t.Fatalf("expected 409 Conflict on duplicate request, got %d. Body: %s", w2.Code, w2.Body.String())
	}

	// 4. Test Concurrency Safety with a new user
	concurrentUser := authDomain.User{
		ID:           uuid.New(),
		Email:        "concur-rep-" + uuid.New().String()[:8] + "@adadiko.test",
		PasswordHash: "hashed_dummy_pw",
	}
	if err := db.WithContext(ctx).Create(&concurrentUser).Error; err != nil {
		t.Fatalf("failed to create concurrent test user: %v", err)
	}
	defer func() {
		db.WithContext(ctx).Where("user_id = ?", concurrentUser.ID).Delete(&authDomain.InstitutionRepresentativeProfile{})
		db.WithContext(ctx).Delete(&concurrentUser)
	}()

	concurToken := generateValidToken(t, jwtManager, concurrentUser.ID, concurrentUser.Email)

	const concurrencyCount = 10
	var wg sync.WaitGroup
	statusCodes := make([]int, concurrencyCount)

	for i := 0; i < concurrencyCount; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			req, _ := http.NewRequest(http.MethodPost, "/api/v1/auth/profiles/institution-representative", nil)
			req.Header.Set("Authorization", "Bearer "+concurToken)
			w := httptest.NewRecorder()
			router.ServeHTTP(w, req)
			statusCodes[idx] = w.Code
		}(i)
	}
	wg.Wait()

	createdCount := 0
	conflictCount := 0
	for _, code := range statusCodes {
		if code == http.StatusCreated {
			createdCount++
		} else if code == http.StatusConflict {
			conflictCount++
		} else {
			t.Errorf("unexpected status code during concurrent creation: %d", code)
		}
	}

	if createdCount != 1 {
		t.Errorf("expected exactly 1 created profile among concurrent requests, got %d (conflicts: %d)", createdCount, conflictCount)
	}

	// Verify only 1 profile exists in DB
	var count int64
	db.WithContext(ctx).Model(&authDomain.InstitutionRepresentativeProfile{}).Where("user_id = ?", concurrentUser.ID).Count(&count)
	if count != 1 {
		t.Errorf("expected exactly 1 record in database, found %d", count)
	}
}

func TestDirectInstitutionRepresentativeProfileRoutes(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID, "rep-direct@example.com")

	var createdForUser uuid.UUID
	profileID := uuid.New()
	now := time.Now()

	mockSvc := &mockAuthService{
		createRepProfileFn: func(ctx context.Context, uID uuid.UUID) (*domain.InstitutionRepresentativeProfile, error) {
			createdForUser = uID
			return &domain.InstitutionRepresentativeProfile{
				ID:        profileID,
				UserID:    uID,
				CreatedAt: now,
				UpdatedAt: now,
			}, nil
		},
	}

	router := setupTestRouter(mockSvc, jwtManager)

	// 1. POST /api/v1/institution-representative-profiles
	postReq, _ := http.NewRequest(http.MethodPost, "/api/v1/institution-representative-profiles", nil)
	postReq.Header.Set("Authorization", "Bearer "+token)
	postRecorder := httptest.NewRecorder()
	router.ServeHTTP(postRecorder, postReq)

	if postRecorder.Code != http.StatusCreated {
		t.Fatalf("expected 201 Created on POST /institution-representative-profiles, got %d. Body: %s",
			postRecorder.Code, postRecorder.Body.String())
	}
	if createdForUser != userID {
		t.Fatalf("expected createdForUser to match authenticated user %s, got %s", userID, createdForUser)
	}

	// 2. GET /api/v1/institution-representative-profiles/me
	getReq, _ := http.NewRequest(http.MethodGet, "/api/v1/institution-representative-profiles/me", nil)
	getReq.Header.Set("Authorization", "Bearer "+token)
	getRecorder := httptest.NewRecorder()
	router.ServeHTTP(getRecorder, getReq)

	if getRecorder.Code != http.StatusOK {
		t.Fatalf("expected 200 OK on GET /institution-representative-profiles/me, got %d. Body: %s",
			getRecorder.Code, getRecorder.Body.String())
	}

	// 3. Unauthenticated request to /me returns 401
	unauthReq, _ := http.NewRequest(http.MethodGet, "/api/v1/institution-representative-profiles/me", nil)
	unauthRecorder := httptest.NewRecorder()
	router.ServeHTTP(unauthRecorder, unauthReq)

	if unauthRecorder.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 Unauthorized without auth header, got %d", unauthRecorder.Code)
	}
}

// ---------- Hardening: GET /auth/users/:id is authenticated + owner-only ----------

// The full user record carries email, phone, date of birth and
// verification documents, so it must never be served anonymously or to
// another user. Admins have their own /admin/users/:id endpoint.
func TestGetUserWithProfiles_RequiresAuthAndOwnership(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	ownerID := uuid.New()
	otherID := uuid.New()
	ownerToken := generateValidToken(t, jwtManager, ownerID, "owner@example.com")

	serviceCalls := 0
	mockSvc := &mockAuthService{
		getUserWithProfilesFn: func(ctx context.Context, id uuid.UUID) (*domain.User, error) {
			serviceCalls++
			return &domain.User{ID: id, Email: "owner@example.com"}, nil
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	// Unauthenticated: 401, service never reached.
	req, _ := http.NewRequest(http.MethodGet, "/api/v1/auth/users/"+ownerID.String(), nil)
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Errorf("unauthenticated: expected 401, got %d. Body: %s", w.Code, w.Body.String())
	}
	if serviceCalls != 0 {
		t.Errorf("unauthenticated request reached the service (%d calls)", serviceCalls)
	}

	// Authenticated as someone else: 403, service never reached.
	req, _ = http.NewRequest(http.MethodGet, "/api/v1/auth/users/"+otherID.String(), nil)
	req.Header.Set("Authorization", "Bearer "+ownerToken)
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusForbidden {
		t.Errorf("other account: expected 403, got %d. Body: %s", w.Code, w.Body.String())
	}
	if serviceCalls != 0 {
		t.Errorf("cross-account request reached the service (%d calls)", serviceCalls)
	}

	// Own account: 200.
	req, _ = http.NewRequest(http.MethodGet, "/api/v1/auth/users/"+ownerID.String(), nil)
	req.Header.Set("Authorization", "Bearer "+ownerToken)
	w = httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("own account: expected 200, got %d. Body: %s", w.Code, w.Body.String())
	}
	if serviceCalls != 1 {
		t.Errorf("own-account request: service calls = %d, want 1", serviceCalls)
	}
}

// ---------- Hardening: PATCH /auth/profiles/learner/me payload rules ----------

func TestUpdateMyLearnerProfile_RequiresAuth(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	serviceCalls := 0
	mockSvc := &mockAuthService{
		updateLearnerProfileFn: func(ctx context.Context, userID uuid.UUID, input authService.UpdateLearnerProfileInput) (*domain.LearnerProfile, error) {
			serviceCalls++
			return &domain.LearnerProfile{ID: uuid.New(), UserID: userID}, nil
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	req, _ := http.NewRequest(http.MethodPatch, "/api/v1/auth/profiles/learner/me",
		bytes.NewBufferString(`{"first_name":"Aster"}`))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusUnauthorized {
		t.Errorf("unauthenticated: expected 401, got %d. Body: %s", w.Code, w.Body.String())
	}
	if serviceCalls != 0 {
		t.Errorf("unauthenticated request reached the service (%d calls)", serviceCalls)
	}
}

// Protected fields smuggled into the payload (email, date of birth,
// verification state, a foreign user_id) and wrong-typed values must be
// rejected before the service is ever called.
func TestUpdateMyLearnerProfile_RejectsProtectedAndInvalidFields(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID, "learner@example.com")

	serviceCalls := 0
	mockSvc := &mockAuthService{
		updateLearnerProfileFn: func(ctx context.Context, uID uuid.UUID, input authService.UpdateLearnerProfileInput) (*domain.LearnerProfile, error) {
			serviceCalls++
			return &domain.LearnerProfile{ID: uuid.New(), UserID: uID}, nil
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	payloads := map[string]string{
		"email change":           `{"email":"attacker@example.com"}`,
		"date of birth change":   `{"date_of_birth":"2000-01-01"}`,
		"verification bypass":    `{"grade_level":"Grade 12","verification_status":"approved","grade_level_verified":true}`,
		"foreign user id":        `{"user_id":"` + uuid.New().String() + `","first_name":"Aster"}`,
		"wrong type first name":  `{"first_name":123}`,
		"wrong type grade level": `{"grade_level":10}`,
		"unknown field":          `{"nickname":"Ash"}`,
		"malformed json":         `{"first_name":`,
	}
	for name, payload := range payloads {
		req, _ := http.NewRequest(http.MethodPatch, "/api/v1/auth/profiles/learner/me",
			bytes.NewBufferString(payload))
		req.Header.Set("Authorization", "Bearer "+token)
		req.Header.Set("Content-Type", "application/json")
		w := httptest.NewRecorder()
		router.ServeHTTP(w, req)
		if w.Code == http.StatusOK {
			t.Errorf("%s: expected rejection, got 200. Body: %s", name, w.Body.String())
		}
	}
	if serviceCalls != 0 {
		t.Errorf("rejected payloads reached the service (%d calls)", serviceCalls)
	}
}

func TestUpdateMyLearnerProfile_ValidPayloadForwarded(t *testing.T) {
	jwtManager := security.NewJWTManager("test-jwt-secret-key-32-bytes-long!", time.Hour)
	userID := uuid.New()
	token := generateValidToken(t, jwtManager, userID, "learner@example.com")

	var capturedUserID uuid.UUID
	var capturedInput authService.UpdateLearnerProfileInput
	mockSvc := &mockAuthService{
		updateLearnerProfileFn: func(ctx context.Context, uID uuid.UUID, input authService.UpdateLearnerProfileInput) (*domain.LearnerProfile, error) {
			capturedUserID = uID
			capturedInput = input
			return &domain.LearnerProfile{ID: uuid.New(), UserID: uID}, nil
		},
	}
	router := setupTestRouter(mockSvc, jwtManager)

	req, _ := http.NewRequest(http.MethodPatch, "/api/v1/auth/profiles/learner/me",
		bytes.NewBufferString(`{"first_name":"Aster","last_name":"Bekele","grade_level":"Grade 10"}`))
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	if w.Code != http.StatusOK {
		t.Fatalf("valid payload: expected 200, got %d. Body: %s", w.Code, w.Body.String())
	}
	// The profile updated is always the JWT user's — there is no ID in
	// the path or body that could redirect the update.
	if capturedUserID != userID {
		t.Errorf("service called with user %s, want JWT user %s", capturedUserID, userID)
	}
	if capturedInput.FirstName == nil || *capturedInput.FirstName != "Aster" ||
		capturedInput.LastName == nil || *capturedInput.LastName != "Bekele" ||
		capturedInput.GradeLevel == nil || *capturedInput.GradeLevel != "Grade 10" {
		t.Errorf("forwarded input = %+v, want the three safe fields", capturedInput)
	}
}
