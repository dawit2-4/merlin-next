package service_test

import (
	"context"
	"testing"

	"github.com/adadiko-org/NEXT/backend/internal/modules/institution/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/institution/service"
	"github.com/google/uuid"
	authDomain "github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
)

func TestRolePermissions_Management(t *testing.T) {
	ctx := context.Background()
	repo := newMockInstitutionRepo()
	repo.permissions = make(map[string]bool)
	svc := service.NewService(repo)

	adminUserID := uuid.New()
	nonAdminUserID := uuid.New()
	institutionID := uuid.New()

	// Setup institution and representative profile
	repProfile := &authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: adminUserID,
	}
	repo.reps[adminUserID] = repProfile
	inst := &domain.Institution{
		ID:               institutionID,
		Name:             "Adadi Test Academy",
		Slug:             "adadi-test-academy",
		RepresentativeID: &repProfile.ID,
	}
	repo.institutions[institutionID] = inst

	// Roles
	repRoleID := uuid.New()
	repRole := &domain.InstitutionRole{
		ID:            repRoleID,
		InstitutionID: institutionID,
		Name:          "Institution Representative",
		Slug:          domain.InstitutionRoleRepresentativeSlug,
	}
	eduRoleID := uuid.New()
	eduRole := &domain.InstitutionRole{
		ID:            eduRoleID,
		InstitutionID: institutionID,
		Name:          "Educator",
		Slug:          domain.InstitutionRoleEducatorSlug,
	}

	repo.instRoles[repRoleID] = repRole
	repo.instRoles[eduRoleID] = eduRole

	t.Run("GetInstitutionPermissions - Authorized representative gets permissions", func(t *testing.T) {
		perms, err := svc.GetInstitutionPermissions(ctx, adminUserID, institutionID)
		if err != nil {
			t.Fatalf("expected no error, got %v", err)
		}
		if len(perms) == 0 {
			t.Fatalf("expected permissions to be returned")
		}
	})

	t.Run("GetInstitutionPermissions - Unauthorized user rejected", func(t *testing.T) {
		_, err := svc.GetInstitutionPermissions(ctx, nonAdminUserID, institutionID)
		if err == nil {
			t.Fatalf("expected error for unauthorized user, got nil")
		}
	})

	t.Run("ToggleRolePermission - Unauthorized user rejected", func(t *testing.T) {
		_, err := svc.ToggleRolePermission(ctx, nonAdminUserID, institutionID, eduRoleID, 1, true)
		if err == nil {
			t.Fatalf("expected error for unauthorized user, got nil")
		}
	})

	t.Run("ToggleRolePermission - Successful toggle for educator role", func(t *testing.T) {
		_, err := svc.ToggleRolePermission(ctx, adminUserID, institutionID, eduRoleID, 1, true)
		if err != nil {
			t.Fatalf("expected toggle to succeed, got %v", err)
		}
	})

	t.Run("ToggleRolePermission - Prevent revoking roles:manage from representative", func(t *testing.T) {
		// Mock permission ID 2 is "institution:roles:manage"
		_, err := svc.ToggleRolePermission(ctx, adminUserID, institutionID, repRoleID, 2, false)
		if err != domain.ErrCannotRevokeAdminPermission {
			t.Fatalf("expected ErrCannotRevokeAdminPermission, got %v", err)
		}
	})

	t.Run("UpdateRolePermissions - Core role-management permission auto-preserved for representative", func(t *testing.T) {
		// Update permissions for repRole without including perm ID 2
		_, err := svc.UpdateRolePermissions(ctx, adminUserID, institutionID, repRoleID, []int{1})
		if err != nil {
			t.Fatalf("expected update to succeed with auto-preservation, got %v", err)
		}
	})
}
