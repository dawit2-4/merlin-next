package domain_test

import (
	"context"
	"strings"
	"testing"
	"time"

	authDomain "github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/institution/domain"
	"github.com/google/uuid"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func setupTestDB(t *testing.T) *gorm.DB {
	dsn := "host=localhost port=5432 user=postgres password=postgres dbname=adadiko_db sslmode=disable"
	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Silent),
	})
	if err != nil {
		t.Skipf("Skipping integration test; postgres connection failed: %v", err)
	}
	return db
}

func TestInstitutionDatabasePersistenceAndIsolation(t *testing.T) {
	db := setupTestDB(t)
	ctx := context.Background()

	// 1. Create a dummy user and educator profile for membership testing
	dummyUser := authDomain.User{
		ID:           uuid.New(),
		Email:        "edu-inst-test-" + uuid.New().String()[:8] + "@adadiko.test",
		PasswordHash: "hashed_pwd",
	}
	if err := db.WithContext(ctx).Create(&dummyUser).Error; err != nil {
		t.Fatalf("Failed to create test user: %v", err)
	}
	defer db.WithContext(ctx).Delete(&dummyUser)

	dummyEducator := authDomain.EducatorProfile{
		ID:          uuid.New(),
		UserID:      dummyUser.ID,
		DisplayName: "Dr. Jane Smith",
	}
	if err := db.WithContext(ctx).Create(&dummyEducator).Error; err != nil {
		t.Fatalf("Failed to create test educator: %v", err)
	}
	defer db.WithContext(ctx).Delete(&dummyEducator)

	// 2. Create Institution 1
	inst1 := domain.Institution{
		ID:              uuid.New(),
		Name:            "Academy Alpha",
		Slug:            "academy-alpha-" + uuid.New().String()[:8],
		InstitutionType: "k12_school",
		Status:          domain.InstitutionStatusActive,
	}
	if err := db.WithContext(ctx).Create(&inst1).Error; err != nil {
		t.Fatalf("Failed to create institution 1: %v", err)
	}
	defer db.WithContext(ctx).Delete(&inst1)

	// 3. Create InstitutionProfile for Institution 1
	desc := "Leading STEM Academy"
	city := "San Francisco"
	profile1 := domain.InstitutionProfile{
		InstitutionID: inst1.ID,
		Description:   &desc,
		City:          &city,
	}
	if err := db.WithContext(ctx).Create(&profile1).Error; err != nil {
		t.Fatalf("Failed to create institution profile: %v", err)
	}

	// 4. Create EducatorInstitutionMembership in Institution 1
	now := time.Now().UTC()
	membership1 := domain.EducatorInstitutionMembership{
		ID:             uuid.New(),
		InstitutionID:  inst1.ID,
		EducatorID:     dummyEducator.ID,
		Status:         domain.MembershipStatusActive,
		MembershipType: domain.MembershipTypeEmployee,
		JoinedAt:       &now,
	}
	if err := db.WithContext(ctx).Create(&membership1).Error; err != nil {
		t.Fatalf("Failed to create membership: %v", err)
	}

	// 5. Create InstitutionRole in Institution 1
	roleDesc := "Senior Science Teacher"
	role1 := domain.InstitutionRole{
		ID:            uuid.New(),
		InstitutionID: inst1.ID,
		Name:          "Lead Instructor",
		Slug:          "lead-instructor",
		Description:   &roleDesc,
	}
	if err := db.WithContext(ctx).Create(&role1).Error; err != nil {
		t.Fatalf("Failed to create institution role: %v", err)
	}

	// 6. Assign role to membership via EducatorMembershipRole
	emr1 := domain.EducatorMembershipRole{
		InstitutionID:     inst1.ID,
		MembershipID:      membership1.ID,
		InstitutionRoleID: role1.ID,
		AssignedBy:        &dummyUser.ID,
		AssignedAt:        now,
	}
	if err := db.WithContext(ctx).Create(&emr1).Error; err != nil {
		t.Fatalf("Failed to create educator membership role: %v", err)
	}

	// 7. Attach centralized permission (Approach B)
	var perm domain.Permission
	if err := db.WithContext(ctx).First(&perm).Error; err == nil && perm.ID > 0 {
		irp := domain.InstitutionRolePermission{
			InstitutionRoleID: role1.ID,
			PermissionID:      perm.ID,
			CreatedAt:         now,
		}
		if err := db.WithContext(ctx).Create(&irp).Error; err != nil {
			t.Fatalf("Failed to link role permission: %v", err)
		}
	}

	// 8. Test E2E GORM Preloading
	var fetchedInst domain.Institution
	if err := db.WithContext(ctx).
		Preload("Profile").
		Preload("Memberships.Roles.Permissions").
		Where("id = ?", inst1.ID).
		First(&fetchedInst).Error; err != nil {
		t.Fatalf("Failed to preload institution relationships: %v", err)
	}

	if fetchedInst.Profile == nil || *fetchedInst.Profile.City != "San Francisco" {
		t.Errorf("Expected preloaded profile with city San Francisco")
	}
	if len(fetchedInst.Memberships) != 1 {
		t.Fatalf("Expected 1 preloaded membership, got %d", len(fetchedInst.Memberships))
	}
	if len(fetchedInst.Memberships[0].Roles) != 1 {
		t.Fatalf("Expected 1 preloaded role, got %d", len(fetchedInst.Memberships[0].Roles))
	}

	// 9. Verify Multi-Tenant Composite Foreign Key Isolation:
	// Create Institution 2 and a membership in Institution 2
	inst2 := domain.Institution{
		ID:              uuid.New(),
		Name:            "Academy Beta",
		Slug:            "academy-beta-" + uuid.New().String()[:8],
		InstitutionType: "k12_school",
		Status:          domain.InstitutionStatusActive,
	}
	if err := db.WithContext(ctx).Create(&inst2).Error; err != nil {
		t.Fatalf("Failed to create institution 2: %v", err)
	}
	defer db.WithContext(ctx).Delete(&inst2)

	membership2 := domain.EducatorInstitutionMembership{
		ID:             uuid.New(),
		InstitutionID:  inst2.ID,
		EducatorID:     dummyEducator.ID,
		Status:         domain.MembershipStatusActive,
		MembershipType: domain.MembershipTypeEmployee,
		JoinedAt:       &now,
	}
	if err := db.WithContext(ctx).Create(&membership2).Error; err != nil {
		t.Fatalf("Failed to create membership in inst 2: %v", err)
	}

	// Attempt cross-tenant breach: assign Institution 1's role (role1) to Institution 2's membership (membership2)
	// Passing inst2.ID as institution_id will fail fk_emr_role_composite because role1 belongs to inst1!
	crossTenantEMR := domain.EducatorMembershipRole{
		InstitutionID:     inst2.ID,
		MembershipID:      membership2.ID,
		InstitutionRoleID: role1.ID, // belongs to inst1, NOT inst2!
		AssignedAt:        now,
	}
	err := db.WithContext(ctx).Create(&crossTenantEMR).Error
	if err == nil {
		t.Fatalf("Expected composite foreign key to block cross-tenant assignment, but it succeeded!")
	}
	if !strings.Contains(err.Error(), "fk_emr_role_composite") {
		t.Errorf("Expected violation of fk_emr_role_composite, got: %v", err)
	}
}
