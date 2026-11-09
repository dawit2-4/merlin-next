package domain_test

import (
	"context"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/google/uuid"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
	"gorm.io/gorm/schema"
)

func setupTestDB(t *testing.T) *gorm.DB {
	dsn := "host=localhost port=5432 user=postgres password=postgres dbname=adadiko_db sslmode=disable"
	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Silent),
	})
	if err != nil {
		t.Skipf("Skipping database test: postgres connection failed: %v", err)
	}
	return db
}

func TestInstitutionRepresentativeProfile_GormSchema(t *testing.T) {
	// Test TableName
	profile := domain.InstitutionRepresentativeProfile{}
	if got := profile.TableName(); got != "institution_representative_profiles" {
		t.Errorf("TableName() = %s, want institution_representative_profiles", got)
	}

	// Test GORM schema parsing for User and InstitutionRepresentativeProfile
	cache := &sync.Map{}
	namer := schema.NamingStrategy{}

	s, err := schema.Parse(&domain.User{}, cache, namer)
	if err != nil {
		t.Fatalf("Failed to parse User schema: %v", err)
	}

	// Verify reverse 1-to-1 relationship on User
	rel, ok := s.Relationships.Relations["InstitutionRepresentativeProfile"]
	if !ok {
		t.Fatalf("User schema missing InstitutionRepresentativeProfile relationship")
	}
	if rel.Type != schema.HasOne {
		t.Errorf("Expected HasOne relationship, got %v", rel.Type)
	}

	profileSchema, err := schema.Parse(&domain.InstitutionRepresentativeProfile{}, cache, namer)
	if err != nil {
		t.Fatalf("Failed to parse InstitutionRepresentativeProfile schema: %v", err)
	}
	if len(profileSchema.PrimaryFields) != 1 || profileSchema.PrimaryFields[0].Name != "ID" {
		t.Errorf("Expected primary key ID")
	}
}

func TestInstitutionRepresentativeProfile_DatabaseConstraints(t *testing.T) {
	db := setupTestDB(t)
	ctx := context.Background()

	// 1. Setup a valid test user
	user := domain.User{
		ID:           uuid.New(),
		Email:        "rep-test-" + uuid.New().String()[:8] + "@adadiko.test",
		PasswordHash: "hashed_password",
		CreatedAt:    time.Now().UTC(),
		UpdatedAt:    time.Now().UTC(),
	}
	if err := db.WithContext(ctx).Create(&user).Error; err != nil {
		t.Fatalf("Failed to create test user: %v", err)
	}
	defer db.WithContext(ctx).Unscoped().Delete(&user)

	// Scenario 1: A user can have an institution representative profile
	repProfile := domain.InstitutionRepresentativeProfile{
		ID:        uuid.New(),
		UserID:    user.ID,
		CreatedAt: time.Now().UTC(),
		UpdatedAt: time.Now().UTC(),
	}
	if err := db.WithContext(ctx).Create(&repProfile).Error; err != nil {
		t.Fatalf("Scenario 1 failed: user should have an institution representative profile: %v", err)
	}

	// Verify GORM preload reverse relationship
	var fetchedUser domain.User
	if err := db.WithContext(ctx).
		Preload("InstitutionRepresentativeProfile").
		Where("id = ?", user.ID).
		First(&fetchedUser).Error; err != nil {
		t.Fatalf("Failed to preload InstitutionRepresentativeProfile: %v", err)
	}
	if fetchedUser.InstitutionRepresentativeProfile == nil {
		t.Fatalf("Expected preloaded InstitutionRepresentativeProfile to be non-nil")
	}
	if fetchedUser.InstitutionRepresentativeProfile.ID != repProfile.ID {
		t.Errorf("Expected profile ID %s, got %s", repProfile.ID, fetchedUser.InstitutionRepresentativeProfile.ID)
	}

	// Scenario 2: A user cannot have multiple representative profiles (UNIQUE user_id constraint)
	duplicateProfile := domain.InstitutionRepresentativeProfile{
		ID:        uuid.New(),
		UserID:    user.ID, // Same user_id
		CreatedAt: time.Now().UTC(),
		UpdatedAt: time.Now().UTC(),
	}
	err := db.WithContext(ctx).Create(&duplicateProfile).Error
	if err == nil {
		t.Fatalf("Scenario 2 failed: duplicate representative profile for same user should be rejected by unique constraint")
	}
	if !strings.Contains(err.Error(), "duplicate key") && !strings.Contains(err.Error(), "unique constraint") {
		t.Errorf("Expected unique constraint error, got: %v", err)
	}

	// Scenario 3: A representative profile cannot reference a nonexistent user (FOREIGN KEY constraint)
	nonExistentUserID := uuid.New()
	invalidProfile := domain.InstitutionRepresentativeProfile{
		ID:        uuid.New(),
		UserID:    nonExistentUserID,
		CreatedAt: time.Now().UTC(),
		UpdatedAt: time.Now().UTC(),
	}
	err = db.WithContext(ctx).Create(&invalidProfile).Error
	if err == nil {
		t.Fatalf("Scenario 3 failed: profile referencing nonexistent user should be rejected by foreign key constraint")
	}
	if !strings.Contains(err.Error(), "foreign key") && !strings.Contains(err.Error(), "violates foreign key constraint") {
		t.Errorf("Expected foreign key constraint error, got: %v", err)
	}

	// Scenario 4: Deleting a user automatically deletes the associated representative profile (ON DELETE CASCADE)
	// We perform a hard delete of user to verify database CASCADE
	if err := db.WithContext(ctx).Unscoped().Delete(&user).Error; err != nil {
		t.Fatalf("Failed to delete user: %v", err)
	}

	var count int64
	if err := db.WithContext(ctx).
		Table("institution_representative_profiles").
		Where("id = ?", repProfile.ID).
		Count(&count).Error; err != nil {
		t.Fatalf("Failed to query representative profile after user deletion: %v", err)
	}
	if count != 0 {
		t.Fatalf("Scenario 4 failed: representative profile was not deleted by ON DELETE CASCADE, count = %d", count)
	}
}
