package domain_test

import (
	"sync"
	"testing"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/modules/institution/domain"
	"github.com/google/uuid"
	"gorm.io/gorm/schema"
)

func TestTableNames(t *testing.T) {
	tests := []struct {
		name     string
		model    schema.Tabler
		expected string
	}{
		{"Institution", domain.Institution{}, "institutions"},
		{"InstitutionProfile", domain.InstitutionProfile{}, "institution_profiles"},
		{"EducatorInstitutionMembership", domain.EducatorInstitutionMembership{}, "educator_institution_memberships"},
		{"InstitutionRole", domain.InstitutionRole{}, "institution_roles"},
		{"EducatorMembershipRole", domain.EducatorMembershipRole{}, "educator_membership_roles"},
		{"Permission", domain.Permission{}, "permissions"},
		{"InstitutionRolePermission", domain.InstitutionRolePermission{}, "institution_role_permissions"},
		{"InstitutionVerificationRequest", domain.InstitutionVerificationRequest{}, "institution_verification_requests"},
		{"InstitutionVerificationDocument", domain.InstitutionVerificationDocument{}, "institution_verification_documents"},
		{"InstitutionEducatorInvitation", domain.InstitutionEducatorInvitation{}, "institution_educator_invitations"},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			if got := tc.model.TableName(); got != tc.expected {
				t.Errorf("TableName() = %v, want %v", got, tc.expected)
			}
		})
	}
}

func TestGormSchemaParsing(t *testing.T) {
	models := []interface{}{
		&domain.Institution{},
		&domain.InstitutionProfile{},
		&domain.EducatorInstitutionMembership{},
		&domain.InstitutionRole{},
		&domain.EducatorMembershipRole{},
		&domain.Permission{},
		&domain.InstitutionRolePermission{},
		&domain.InstitutionVerificationRequest{},
		&domain.InstitutionVerificationDocument{},
		&domain.InstitutionEducatorInvitation{},
	}

	cache := &sync.Map{}
	namer := schema.NamingStrategy{}

	for _, m := range models {
		s, err := schema.Parse(m, cache, namer)
		if err != nil {
			t.Fatalf("Failed to parse GORM schema for %T: %v", m, err)
		}
		if s == nil {
			t.Fatalf("Parsed schema for %T is nil", m)
		}
		if len(s.PrimaryFields) == 0 {
			t.Errorf("Schema for %T must have at least one primary key field", m)
		}
	}
}

func TestModelLifecycleAndStatusConstants(t *testing.T) {
	validInstStatuses := map[string]bool{
		domain.InstitutionStatusActive:    true,
		domain.InstitutionStatusPending:   true,
		domain.InstitutionStatusSuspended: true,
	}

	if !validInstStatuses["active"] || !validInstStatuses["pending"] || !validInstStatuses["suspended"] {
		t.Errorf("Institution status constants mismatch")
	}

	validMembershipStatuses := map[string]bool{
		domain.MembershipStatusInvited:   true,
		domain.MembershipStatusPending:   true,
		domain.MembershipStatusActive:    true,
		domain.MembershipStatusSuspended: true,
		domain.MembershipStatusRevoked:   true,
	}

	if len(validMembershipStatuses) != 5 {
		t.Errorf("Expected 5 membership statuses, got %d", len(validMembershipStatuses))
	}

	validMembershipTypes := map[string]bool{
		domain.MembershipTypeEmployee:   true,
		domain.MembershipTypeContractor: true,
		domain.MembershipTypeGuest:      true,
	}

	if len(validMembershipTypes) != 3 {
		t.Errorf("Expected 3 membership types, got %d", len(validMembershipTypes))
	}
}

func TestInstitutionEntityInitialization(t *testing.T) {
	instID := uuid.New()
	now := time.Now().UTC()

	inst := domain.Institution{
		ID:              instID,
		Name:            "Oxford International Academy",
		Slug:            "oxford-international-academy",
		InstitutionType: "high_school",
		Status:          domain.InstitutionStatusActive,
		CreatedAt:       now,
		UpdatedAt:       now,
	}

	if inst.ID != instID {
		t.Errorf("Expected ID %s, got %s", instID, inst.ID)
	}
	if inst.Status != domain.InstitutionStatusActive {
		t.Errorf("Expected status active, got %s", inst.Status)
	}
}

func TestEducatorInstitutionMembershipDates(t *testing.T) {
	joined := time.Now().UTC()
	ended := joined.Add(24 * time.Hour * 365)

	educatorID := uuid.New()
	membership := domain.EducatorInstitutionMembership{
		ID:             uuid.New(),
		InstitutionID:  uuid.New(),
		EducatorID:     &educatorID,
		Status:         domain.MembershipStatusActive,
		MembershipType: domain.MembershipTypeEmployee,
		JoinedAt:       &joined,
		EndedAt:        &ended,
	}

	if membership.EndedAt.Before(*membership.JoinedAt) {
		t.Errorf("EndedAt must not be before JoinedAt")
	}
}

func TestVerificationRequestAndDocumentConstants(t *testing.T) {
	// Request statuses
	reqStatuses := map[string]bool{
		domain.VerificationRequestStatusPending:             true,
		domain.VerificationRequestStatusUnderReview:         true,
		domain.VerificationRequestStatusApproved:            true,
		domain.VerificationRequestStatusRejected:            true,
		domain.VerificationRequestStatusRequiresInformation: true,
	}
	if len(reqStatuses) != 5 {
		t.Errorf("expected 5 request statuses, got %d", len(reqStatuses))
	}

	// Document review statuses
	docReviewStatuses := map[string]bool{
		domain.DocumentReviewStatusPending:  true,
		domain.DocumentReviewStatusAccepted: true,
		domain.DocumentReviewStatusRejected: true,
	}
	if len(docReviewStatuses) != 3 {
		t.Errorf("expected 3 document review statuses, got %d", len(docReviewStatuses))
	}

	// Document types
	docTypes := map[string]bool{
		domain.DocumentTypeAccreditation:        true,
		domain.DocumentTypeBusinessLicense:      true,
		domain.DocumentTypeTaxCertificate:       true,
		domain.DocumentTypeEstablishmentCharter: true,
		domain.DocumentTypeUtilityBill:          true,
		domain.DocumentTypeOther:                true,
	}
	if len(docTypes) != 6 {
		t.Errorf("expected 6 document types, got %d", len(docTypes))
	}
}
