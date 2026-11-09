package service_test

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	apiHttp "github.com/adadiko-org/NEXT/backend/internal/api/http"
	"github.com/adadiko-org/NEXT/backend/internal/config"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/database"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/security"
	authDomain "github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/institution/domain"
	instRepo "github.com/adadiko-org/NEXT/backend/internal/modules/institution/repository"
	instService "github.com/adadiko-org/NEXT/backend/internal/modules/institution/service"
	"github.com/google/uuid"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func setupRealDB(t *testing.T) *gorm.DB {
	dsn := "host=localhost port=5432 user=postgres password=postgres dbname=adadiko_db sslmode=disable"
	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Silent),
	})
	if err != nil {
		t.Skipf("Skipping integration test; postgres connection failed: %v", err)
	}
	return db
}

func TestInstitutionRepresentativeRBAC_FullLifecycle(t *testing.T) {
	db := setupRealDB(t)
	ctx := context.Background()

	repo := instRepo.NewGormInstitutionRepository(db)
	svc := instService.NewService(repo)

	// 1. Create Representative User A
	userA := authDomain.User{
		ID:            uuid.New(),
		Email:         "rep-a-" + uuid.New().String()[:8] + "@adadiko.test",
		PasswordHash:  "hashed_pwd",
		EmailVerified: true,
	}
	if err := db.WithContext(ctx).Create(&userA).Error; err != nil {
		t.Fatalf("failed to create user A: %v", err)
	}
	defer db.WithContext(ctx).Delete(&userA)

	repProfileA := authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: userA.ID,
	}
	if err := db.WithContext(ctx).Create(&repProfileA).Error; err != nil {
		t.Fatalf("failed to create rep profile A: %v", err)
	}
	defer db.WithContext(ctx).Delete(&repProfileA)

	// 2. Register Institution A
	inputA := instService.RegisterInstitutionInput{
		Name:            "Saratoga Science Academy " + uuid.New().String()[:6],
		InstitutionType: domain.InstitutionTypeHighSchool,
		ContactEmail:    "contact@saratoga.edu",
		ContactPhone:    "+1-555-019-2834",
		Region:          "California",
		City:            "Saratoga",
		Address:         "123 STEM Way",
	}

	instA, err := svc.RegisterInstitution(ctx, userA.ID, inputA)
	if err != nil {
		t.Fatalf("RegisterInstitution A failed: %v", err)
	}
	defer db.WithContext(ctx).Delete(instA)

	// 3. Verify Institution Representative Role was created and assigned to user A
	hasRepRole, err := svc.HasInstitutionRole(ctx, instA.ID, userA.ID, domain.InstitutionRoleRepresentativeSlug)
	if err != nil {
		t.Fatalf("HasInstitutionRole failed: %v", err)
	}
	if !hasRepRole {
		t.Fatalf("expected user A to have institution_representative role in institution A")
	}

	// 4. Verify all required administrative permissions are granted to user A within Institution A
	requiredPerms := []string{
		domain.PermissionInstitutionProfileRead,
		domain.PermissionInstitutionProfileWrite,
		domain.PermissionInstitutionMembersRead,
		domain.PermissionInstitutionMembersManage,
		domain.PermissionInstitutionMembersInvite,
		domain.PermissionInstitutionRolesManage,
		domain.PermissionInstitutionLearnersManage,
		domain.PermissionInstitutionProgramsManage,
		domain.PermissionInstitutionContentManage,
		domain.PermissionInstitutionAnalyticsView,
		domain.PermissionInstitutionSettingsManage,
		"content:create",
		"content:review",
		"analytics:view",
		"users:read",
		"users:write",
		"rbac:manage",
		"grade_levels:read",
		"grade_levels:write",
	}

	for _, p := range requiredPerms {
		hasPerm, err := svc.HasInstitutionPermission(ctx, instA.ID, userA.ID, p)
		if err != nil {
			t.Fatalf("HasInstitutionPermission failed for %s: %v", p, err)
		}
		if !hasPerm {
			t.Errorf("expected user A to have permission %s in Institution A", p)
		}
	}

	// 5. Strict boundary: User A must NOT have platform verification approval permission
	hasVerifApprove, err := svc.HasInstitutionPermission(ctx, instA.ID, userA.ID, "verifications:approve")
	if err != nil {
		t.Fatalf("HasInstitutionPermission failed: %v", err)
	}
	if hasVerifApprove {
		t.Fatalf("SECURITY VIOLATION: Institution representative MUST NOT have verifications:approve permission!")
	}

	// 6. Cross-Tenant Isolation: Create Institution B with Representative User B
	userB := authDomain.User{
		ID:            uuid.New(),
		Email:         "rep-b-" + uuid.New().String()[:8] + "@adadiko.test",
		PasswordHash:  "hashed_pwd",
		EmailVerified: true,
	}
	if err := db.WithContext(ctx).Create(&userB).Error; err != nil {
		t.Fatalf("failed to create user B: %v", err)
	}
	defer db.WithContext(ctx).Delete(&userB)

	repProfileB := authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: userB.ID,
	}
	if err := db.WithContext(ctx).Create(&repProfileB).Error; err != nil {
		t.Fatalf("failed to create rep profile B: %v", err)
	}
	defer db.WithContext(ctx).Delete(&repProfileB)

	inputB := instService.RegisterInstitutionInput{
		Name:            "Pacifica Tech Institute " + uuid.New().String()[:6],
		InstitutionType: domain.InstitutionTypeUniversity,
		ContactEmail:    "contact@pacifica.edu",
		ContactPhone:    "+1-555-014-9988",
		Region:          "Washington",
		City:            "Seattle",
		Address:         "456 Tech Blvd",
	}

	instB, err := svc.RegisterInstitution(ctx, userB.ID, inputB)
	if err != nil {
		t.Fatalf("RegisterInstitution B failed: %v", err)
	}
	defer db.WithContext(ctx).Delete(instB)

	// Cross-tenant verification:
	// User A in Institution B must NOT have any roles or permissions
	hasRoleInB, err := svc.HasInstitutionRole(ctx, instB.ID, userA.ID, domain.InstitutionRoleRepresentativeSlug)
	if err != nil {
		t.Fatalf("HasInstitutionRole failed: %v", err)
	}
	if hasRoleInB {
		t.Fatalf("SECURITY VIOLATION: User A from Institution A has representative role in Institution B!")
	}

	hasPermInB, err := svc.HasInstitutionPermission(ctx, instB.ID, userA.ID, domain.PermissionInstitutionProfileWrite)
	if err != nil {
		t.Fatalf("HasInstitutionPermission failed: %v", err)
	}
	if hasPermInB {
		t.Fatalf("SECURITY VIOLATION: User A from Institution A has permission in Institution B!")
	}

	// 7. Role Assignment & Revocation Lifecycle:
	// Create another member in Institution A (User C)
	userC := authDomain.User{
		ID:            uuid.New(),
		Email:         "staff-c-" + uuid.New().String()[:8] + "@adadiko.test",
		PasswordHash:  "hashed_pwd",
		EmailVerified: true,
	}
	if err := db.WithContext(ctx).Create(&userC).Error; err != nil {
		t.Fatalf("failed to create user C: %v", err)
	}
	defer db.WithContext(ctx).Delete(&userC)

	// User C initially has no role in Institution A
	hasRoleCInit, err := svc.HasInstitutionRole(ctx, instA.ID, userC.ID, domain.InstitutionRoleRepresentativeSlug)
	if err != nil || hasRoleCInit {
		t.Fatalf("expected user C to have no role in Institution A initially")
	}

	// Assign institution_representative role to User C
	err = svc.AssignInstitutionRole(ctx, instA.ID, userC.ID, domain.InstitutionRoleRepresentativeSlug, &userA.ID)
	if err != nil {
		t.Fatalf("AssignInstitutionRole failed: %v", err)
	}

	hasRoleCAfter, err := svc.HasInstitutionRole(ctx, instA.ID, userC.ID, domain.InstitutionRoleRepresentativeSlug)
	if err != nil || !hasRoleCAfter {
		t.Fatalf("expected user C to have institution_representative role after assignment")
	}

	// Test duplicate prevention: re-assigning must succeed idempotently without error or duplicates
	err = svc.AssignInstitutionRole(ctx, instA.ID, userC.ID, domain.InstitutionRoleRepresentativeSlug, &userA.ID)
	if err != nil {
		t.Fatalf("AssignInstitutionRole duplicate call failed: %v", err)
	}

	rolesC, err := svc.GetMemberRoles(ctx, instA.ID, userC.ID)
	if err != nil {
		t.Fatalf("GetMemberRoles failed: %v", err)
	}
	if len(rolesC) != 1 {
		t.Fatalf("expected exactly 1 role for User C (no duplicates), got %d: %v", len(rolesC), rolesC)
	}

	// Revoke role from User C
	err = svc.RevokeInstitutionRole(ctx, instA.ID, userC.ID, domain.InstitutionRoleRepresentativeSlug)
	if err != nil {
		t.Fatalf("RevokeInstitutionRole failed: %v", err)
	}

	hasRoleCRevoked, err := svc.HasInstitutionRole(ctx, instA.ID, userC.ID, domain.InstitutionRoleRepresentativeSlug)
	if err != nil || hasRoleCRevoked {
		t.Fatalf("expected user C to not have role after revocation")
	}

	// 8. Strict HTTP Boundary: Institution Representative User A must NOT access platform admin endpoints
	jwtManager := security.NewJWTManager("test-secret-key-at-least-32-bytes-long!", time.Hour)
	tokenA, _, err := jwtManager.GenerateToken(userA.ID, userA.Email)
	if err != nil {
		t.Fatalf("failed to generate token: %v", err)
	}

	cfg := &config.Config{
		JWT: config.JWTConfig{Secret: "test-secret-key-at-least-32-bytes-long!"},
	}
	router := apiHttp.NewRouter(cfg, &database.Database{DB: db})

	// Test access to /api/v1/admin/users
	req, _ := http.NewRequest(http.MethodGet, "/api/v1/admin/users", nil)
	req.Header.Set("Authorization", "Bearer "+tokenA)
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)

	if w.Code != http.StatusForbidden {
		t.Fatalf("SECURITY VIOLATION: Expected 403 Forbidden for institution representative accessing /admin/users, got %d (body: %s)", w.Code, w.Body.String())
	}

	// Test access to verification decision endpoint
	reqDecision, _ := http.NewRequest(http.MethodPatch, "/api/v1/admin/institution-verification-requests/"+uuid.New().String()+"/decision", nil)
	reqDecision.Header.Set("Authorization", "Bearer "+tokenA)
	wDecision := httptest.NewRecorder()
	router.ServeHTTP(wDecision, reqDecision)

	if wDecision.Code != http.StatusForbidden {
		t.Fatalf("SECURITY VIOLATION: Expected 403 Forbidden for institution representative attempting verification decision, got %d", wDecision.Code)
	}
}
