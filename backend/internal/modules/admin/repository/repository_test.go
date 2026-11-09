package repository_test

import (
	"context"
	"strings"
	"testing"

	adminDomain "github.com/adadiko-org/NEXT/backend/internal/modules/admin/domain"
	adminRepo "github.com/adadiko-org/NEXT/backend/internal/modules/admin/repository"
	authDomain "github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/google/uuid"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func setupAdminTestDB(t *testing.T) *gorm.DB {
	dsn := "host=localhost port=5432 user=postgres password=postgres dbname=adadiko_db sslmode=disable"
	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Silent),
	})
	if err != nil {
		t.Skipf("Skipping integration test; postgres connection failed: %v", err)
	}
	return db
}

func TestListUsers_MultipleRolesAndEmptyRoleState(t *testing.T) {
	db := setupAdminTestDB(t)
	ctx := context.Background()
	repo := adminRepo.NewGormAdminRepository(db)

	// 1. Create a user with multiple platform roles
	multiRoleUser := authDomain.User{
		ID:            uuid.New(),
		Email:         "multi-role-" + uuid.New().String()[:8] + "@adadiko.test",
		PasswordHash:  "hashed_pwd",
		EmailVerified: true,
	}
	if err := db.WithContext(ctx).Create(&multiRoleUser).Error; err != nil {
		t.Fatalf("failed to create multiRoleUser: %v", err)
	}
	defer db.WithContext(ctx).Delete(&multiRoleUser)

	// Fetch existing roles: student (id=2), content-creator (id=3), or insert if needed
	var roleIDs []int
	_ = db.WithContext(ctx).Table("roles").Limit(2).Pluck("id", &roleIDs).Error
	if len(roleIDs) < 2 {
		t.Fatalf("expected at least 2 platform roles in roles table")
	}

	for _, rID := range roleIDs {
		_ = db.WithContext(ctx).Exec("INSERT INTO user_roles (user_id, role_id, assigned_at) VALUES (?, ?, CURRENT_TIMESTAMP) ON CONFLICT DO NOTHING", multiRoleUser.ID, rID)
	}
	defer db.WithContext(ctx).Exec("DELETE FROM user_roles WHERE user_id = ?", multiRoleUser.ID)

	// 2. Create a user with NO platform roles
	noRoleUser := authDomain.User{
		ID:            uuid.New(),
		Email:         "no-role-" + uuid.New().String()[:8] + "@adadiko.test",
		PasswordHash:  "hashed_pwd",
		EmailVerified: true,
	}
	if err := db.WithContext(ctx).Create(&noRoleUser).Error; err != nil {
		t.Fatalf("failed to create noRoleUser: %v", err)
	}
	defer db.WithContext(ctx).Delete(&noRoleUser)

	// Also attach an InstitutionRepresentativeProfile to noRoleUser
	repProfile := authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: noRoleUser.ID,
	}
	if err := db.WithContext(ctx).Create(&repProfile).Error; err != nil {
		t.Fatalf("failed to create repProfile: %v", err)
	}
	defer db.WithContext(ctx).Delete(&repProfile)

	// 3. Query ListUsers filtered by multiRoleUser's email
	multiItems, totalMulti, err := repo.ListUsers(ctx, adminDomain.UserFilter{
		Search: multiRoleUser.Email,
		Page:   1,
		Limit:  10,
	})
	if err != nil {
		t.Fatalf("ListUsers failed: %v", err)
	}
	if totalMulti != 1 || len(multiItems) != 1 {
		t.Fatalf("expected exactly 1 item for multiRoleUser, got total=%d items=%d", totalMulti, len(multiItems))
	}

	foundMulti := multiItems[0]
	if len(foundMulti.Roles) < 2 {
		t.Errorf("expected multiRoleUser to have at least 2 roles returned, got %d: %v", len(foundMulti.Roles), foundMulti.Roles)
	}

	// Verify roles are deduplicated
	seen := make(map[string]bool)
	for _, r := range foundMulti.Roles {
		if seen[strings.ToLower(r)] {
			t.Errorf("found duplicate role %s in user's roles: %v", r, foundMulti.Roles)
		}
		seen[strings.ToLower(r)] = true
	}

	// 4. Query ListUsers filtered by noRoleUser's email
	noRoleItems, totalNoRole, err := repo.ListUsers(ctx, adminDomain.UserFilter{
		Search: noRoleUser.Email,
		Page:   1,
		Limit:  10,
	})
	if err != nil {
		t.Fatalf("ListUsers failed: %v", err)
	}
	if totalNoRole != 1 || len(noRoleItems) != 1 {
		t.Fatalf("expected exactly 1 item for noRoleUser, got total=%d items=%d", totalNoRole, len(noRoleItems))
	}

	foundNoRole := noRoleItems[0]
	// Crucial check: User with no platform roles MUST have empty Roles slice (NOT fallback to "student")
	if len(foundNoRole.Roles) != 0 {
		t.Errorf("expected noRoleUser to have 0 platform roles, got %d: %v", len(foundNoRole.Roles), foundNoRole.Roles)
	}

	// Check HasInstitutionRepresentativeProfile is populated
	if !foundNoRole.HasInstitutionRepresentativeProfile {
		t.Errorf("expected HasInstitutionRepresentativeProfile to be true for rep user")
	}

	// 5. Test GetUser single fetch
	singleMulti, err := repo.GetUser(ctx, multiRoleUser.ID)
	if err != nil {
		t.Fatalf("GetUser failed for multiRoleUser: %v", err)
	}
	if len(singleMulti.Roles) < 2 {
		t.Errorf("expected GetUser to return all roles, got: %v", singleMulti.Roles)
	}

	singleNoRole, err := repo.GetUser(ctx, noRoleUser.ID)
	if err != nil {
		t.Fatalf("GetUser failed for noRoleUser: %v", err)
	}
	if len(singleNoRole.Roles) != 0 {
		t.Errorf("expected GetUser for noRoleUser to have 0 roles (empty state), got: %v", singleNoRole.Roles)
	}
	if !singleNoRole.HasInstitutionRepresentativeProfile {
		t.Errorf("expected GetUser to have HasInstitutionRepresentativeProfile=true")
	}
}
