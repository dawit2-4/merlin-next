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
		EducatorID:     &dummyEducator.ID,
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
		EducatorID:     &dummyEducator.ID,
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

func TestInstitutionVerificationRequestAndDocument_DatabaseConstraints(t *testing.T) {
	db := setupTestDB(t)
	ctx := context.Background()

	// 1. Create a representative user and profile
	repUser := authDomain.User{
		ID:           uuid.New(),
		Email:        "rep-verif-" + uuid.New().String()[:8] + "@adadiko.test",
		PasswordHash: "hashed_pwd",
	}
	if err := db.WithContext(ctx).Create(&repUser).Error; err != nil {
		t.Fatalf("failed to create rep user: %v", err)
	}
	defer db.WithContext(ctx).Delete(&repUser)

	repProfile := authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: repUser.ID,
	}
	if err := db.WithContext(ctx).Create(&repProfile).Error; err != nil {
		t.Fatalf("failed to create rep profile: %v", err)
	}
	defer db.WithContext(ctx).Delete(&repProfile)

	// 2. Create an admin user
	adminUser := authDomain.User{
		ID:           uuid.New(),
		Email:        "admin-verif-" + uuid.New().String()[:8] + "@adadiko.test",
		PasswordHash: "hashed_pwd",
	}
	if err := db.WithContext(ctx).Create(&adminUser).Error; err != nil {
		t.Fatalf("failed to create admin user: %v", err)
	}
	defer db.WithContext(ctx).Delete(&adminUser)

	// 3. Create an Institution
	inst := domain.Institution{
		ID:               uuid.New(),
		Name:             "Verification Test Academy",
		Slug:             "verif-academy-" + uuid.New().String()[:8],
		InstitutionType:  "university",
		Status:           domain.InstitutionStatusPending,
		RepresentativeID: &repProfile.ID,
	}
	if err := db.WithContext(ctx).Create(&inst).Error; err != nil {
		t.Fatalf("failed to create test institution: %v", err)
	}
	defer db.WithContext(ctx).Delete(&inst)

	// 4. Create an InstitutionVerificationRequest (status: pending)
	now := time.Now().UTC()
	req := domain.InstitutionVerificationRequest{
		ID:               uuid.New(),
		InstitutionID:    inst.ID,
		SubmittedBy:      &repProfile.ID,
		SubmittedByEmail: repUser.Email,
		Status:           domain.VerificationRequestStatusPending,
		SubmittedAt:      now,
	}
	if err := db.WithContext(ctx).Create(&req).Error; err != nil {
		t.Fatalf("failed to create verification request: %v", err)
	}
	defer db.WithContext(ctx).Delete(&req)

	// 5. Create an attached InstitutionVerificationDocument
	issueDate := now.Add(-30 * 24 * time.Hour)
	expiryDate := now.Add(365 * 24 * time.Hour)
	docNumber := "ACC-2026-001"
	authority := "Ministry of Education"
	doc := domain.InstitutionVerificationDocument{
		ID:                    uuid.New(),
		VerificationRequestID: req.ID,
		DocumentType:          domain.DocumentTypeAccreditation,
		DocumentName:          "accreditation_certificate.pdf",
		DocumentURL:           "/uploads/documents/test_cert.pdf",
		MimeType:              "application/pdf",
		FileSize:              1048576, // 1MB
		DocumentNumber:        &docNumber,
		IssuingAuthority:      &authority,
		IssueDate:             &issueDate,
		ExpiryDate:            &expiryDate,
		ReviewStatus:          domain.DocumentReviewStatusPending,
	}
	if err := db.WithContext(ctx).Create(&doc).Error; err != nil {
		t.Fatalf("failed to create verification document: %v", err)
	}

	// 6. Test Query and Preloading
	var fetchedReq domain.InstitutionVerificationRequest
	if err := db.WithContext(ctx).Preload("Documents").Preload("Institution").Where("id = ?", req.ID).First(&fetchedReq).Error; err != nil {
		t.Fatalf("failed to fetch request with preloads: %v", err)
	}
	if len(fetchedReq.Documents) != 1 {
		t.Fatalf("expected 1 preloaded document, got %d", len(fetchedReq.Documents))
	}
	if fetchedReq.Documents[0].DocumentURL != "/uploads/documents/test_cert.pdf" {
		t.Errorf("expected document url /uploads/documents/test_cert.pdf, got %s", fetchedReq.Documents[0].DocumentURL)
	}

	// 7. Test Partial Unique Index: Only 1 active verification request per institution
	duplicateActiveReq := domain.InstitutionVerificationRequest{
		ID:               uuid.New(),
		InstitutionID:    inst.ID,
		SubmittedBy:      &repProfile.ID,
		SubmittedByEmail: repUser.Email,
		Status:           domain.VerificationRequestStatusPending,
		SubmittedAt:      now,
	}
	errDuplicate := db.WithContext(ctx).Create(&duplicateActiveReq).Error
	if errDuplicate == nil {
		t.Fatalf("expected duplicate active verification request to be blocked by unique index, but it succeeded")
	}
	if !strings.Contains(errDuplicate.Error(), "idx_one_active_inst_verification_request") && !strings.Contains(errDuplicate.Error(), "duplicate key") {
		t.Errorf("expected idx_one_active_inst_verification_request violation, got: %v", errDuplicate)
	}

	// 8. Test Check Constraints:
	// 8a. Rejection without rejection_reason fails
	invalidRejectReq := domain.InstitutionVerificationRequest{
		ID:               uuid.New(),
		InstitutionID:    inst.ID,
		SubmittedByEmail: repUser.Email,
		Status:           domain.VerificationRequestStatusRejected,
		SubmittedAt:      now,
		RejectionReason:  nil, // Must fail!
	}
	if err := db.WithContext(ctx).Create(&invalidRejectReq).Error; err == nil {
		t.Fatalf("expected rejection without reason to fail check constraint")
	}

	// 8b. Approved without reviewer fails
	invalidApproveReq := domain.InstitutionVerificationRequest{
		ID:               uuid.New(),
		InstitutionID:    inst.ID,
		SubmittedByEmail: repUser.Email,
		Status:           domain.VerificationRequestStatusApproved,
		SubmittedAt:      now,
		ReviewedBy:       nil, // Must fail!
	}
	if err := db.WithContext(ctx).Create(&invalidApproveReq).Error; err == nil {
		t.Fatalf("expected approved without reviewer to fail check constraint")
	}

	// 8c. Document file size <= 0 fails
	invalidDoc := domain.InstitutionVerificationDocument{
		ID:                    uuid.New(),
		VerificationRequestID: req.ID,
		DocumentType:          domain.DocumentTypeBusinessLicense,
		DocumentName:          "license.pdf",
		DocumentURL:           "/uploads/documents/license.pdf",
		MimeType:              "application/pdf",
		FileSize:              0, // Must fail (>0 check)!
		ReviewStatus:          domain.DocumentReviewStatusPending,
	}
	if err := db.WithContext(ctx).Create(&invalidDoc).Error; err == nil {
		t.Fatalf("expected document with 0 file size to fail check constraint")
	}

	// 8d. Document expiry_date < issue_date fails
	badIssue := now
	badExpiry := now.Add(-24 * time.Hour)
	badDateDoc := domain.InstitutionVerificationDocument{
		ID:                    uuid.New(),
		VerificationRequestID: req.ID,
		DocumentType:          domain.DocumentTypeTaxCertificate,
		DocumentName:          "tax.pdf",
		DocumentURL:           "/uploads/documents/tax.pdf",
		MimeType:              "application/pdf",
		FileSize:              1024,
		IssueDate:             &badIssue,
		ExpiryDate:            &badExpiry, // expired before issue!
		ReviewStatus:          domain.DocumentReviewStatusPending,
	}
	if err := db.WithContext(ctx).Create(&badDateDoc).Error; err == nil {
		t.Fatalf("expected document with expiry before issue to fail check constraint")
	}

	// 9. Test Cascading Delete of Documents on Hard Delete
	if err := db.WithContext(ctx).Unscoped().Delete(&req).Error; err != nil {
		t.Fatalf("failed to delete request: %v", err)
	}
	var docCount int64
	db.WithContext(ctx).Model(&domain.InstitutionVerificationDocument{}).Where("id = ?", doc.ID).Count(&docCount)
	if docCount != 0 {
		t.Errorf("expected document to be cascade deleted when parent request is deleted, but found %d", docCount)
	}
}
