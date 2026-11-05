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

	membership := domain.EducatorInstitutionMembership{
		ID:             uuid.New(),
		InstitutionID:  uuid.New(),
		EducatorID:     uuid.New(),
		Status:         domain.MembershipStatusActive,
		MembershipType: domain.MembershipTypeEmployee,
		JoinedAt:       &joined,
		EndedAt:        &ended,
	}

	if membership.EndedAt.Before(*membership.JoinedAt) {
		t.Errorf("EndedAt must not be before JoinedAt")
	}
}
