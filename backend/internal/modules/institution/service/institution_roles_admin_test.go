package service_test

import (
	"context"
	"testing"

	authDomain "github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/institution/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/institution/service"
	"github.com/google/uuid"
)

func TestInstitutionRolesAdmin_AssignAndManage(t *testing.T) {
	ctx := context.Background()
	repo := newMockInstitutionRepo()
	svc := service.NewService(repo)

	adminUserID := uuid.New()
	institutionID := uuid.New()

	repProfile := &authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: adminUserID,
	}
	repo.reps[adminUserID] = repProfile
	inst := &domain.Institution{
		ID:               institutionID,
		Name:             "Springfield Academy",
		Slug:             "springfield-academy",
		RepresentativeID: &repProfile.ID,
	}
	repo.institutions[institutionID] = inst

	t.Run("AssignRoleToInstitution - Success", func(t *testing.T) {
		role, err := svc.AssignRoleToInstitution(ctx, institutionID, "Curriculum Lead", "curriculum-lead", "Oversees curriculum", []int{1, 2})
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if role == nil || role.Name != "Curriculum Lead" {
			t.Errorf("expected role name 'Curriculum Lead', got %v", role)
		}
	})

	t.Run("AssignRoleToInstitution - Institution Not Found", func(t *testing.T) {
		_, err := svc.AssignRoleToInstitution(ctx, uuid.New(), "Curriculum Lead", "curriculum-lead", "Oversees curriculum", []int{1})
		if err != domain.ErrInstitutionNotFound {
			t.Fatalf("expected ErrInstitutionNotFound, got %v", err)
		}
	})

	t.Run("AssignPlatformRoleToInstitutions - Batch assign", func(t *testing.T) {
		roles, err := svc.AssignPlatformRoleToInstitutions(ctx, 4, []uuid.UUID{institutionID})
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if len(roles) != 1 {
			t.Errorf("expected 1 assigned role, got %d", len(roles))
		}
	})

	t.Run("DeleteInstitutionRole - Success", func(t *testing.T) {
		roleID := uuid.New()
		err := svc.DeleteInstitutionRole(ctx, institutionID, roleID)
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
	})

	t.Run("AssignMemberRole - Success", func(t *testing.T) {
		memberID := uuid.New()
		roleID := uuid.New()
		repo.members[memberID] = &domain.InstitutionMember{
			ID:            memberID,
			InstitutionID: institutionID,
			Email:         "educator@springfield.edu",
			Name:          "Edna Krabappel",
			Status:        "active",
		}

		member, err := svc.AssignMemberRole(ctx, adminUserID, institutionID, memberID, roleID)
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if member == nil || member.ID != memberID {
			t.Errorf("expected updated member with ID %v, got %v", memberID, member)
		}
	})
}
