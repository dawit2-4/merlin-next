package service

import (
	"context"
	"errors"

	"github.com/adadiko-org/NEXT/backend/internal/modules/admin/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/admin/repository"
	"github.com/google/uuid"
)

var (
	ErrRoleNotFound       = errors.New("role not found")
	ErrPermissionNotFound = errors.New("permission not found")
	ErrInvalidStatus      = errors.New("invalid status value")
	ErrRoleNameRequired   = errors.New("role name is required")
)

type AdminService interface {
	GetDashboardStats(ctx context.Context) (*domain.AdminStats, error)
	ListUsers(ctx context.Context, filter domain.UserFilter) ([]domain.AdminUserListItem, int64, error)
	GetUser(ctx context.Context, id uuid.UUID) (*domain.AdminUserListItem, error)
	UpdateUserStatus(ctx context.Context, id uuid.UUID, status string, resetLocked bool) error
	ListStudentVerifications(ctx context.Context, status string) ([]domain.StudentVerificationItem, error)
	ApproveStudentVerification(ctx context.Context, learnerProfileID uuid.UUID) error
	RejectStudentVerification(ctx context.Context, learnerProfileID uuid.UUID, reason string) error
	ListRoles(ctx context.Context) ([]domain.RoleItem, error)
	CreateRole(ctx context.Context, name, description string, permissionIDs []int) (*domain.RoleItem, error)
	UpdateRole(ctx context.Context, roleID int, name, description string, permissionIDs []int) (*domain.RoleItem, error)
	ListPermissions(ctx context.Context) ([]domain.PermissionItem, error)
	AssignUserRole(ctx context.Context, userID uuid.UUID, roleID int) error
	ToggleUserRole(ctx context.Context, userID uuid.UUID, roleID int, active bool) error
	ToggleUserPermission(ctx context.Context, userID uuid.UUID, permissionID int, granted bool) error
	IsUserAdmin(ctx context.Context, userID uuid.UUID) (bool, error)
}

type adminService struct {
	repo repository.AdminRepository
}

func NewAdminService(repo repository.AdminRepository) AdminService {
	return &adminService{repo: repo}
}

func (s *adminService) GetDashboardStats(ctx context.Context) (*domain.AdminStats, error) {
	return s.repo.GetStats(ctx)
}

func (s *adminService) ListUsers(ctx context.Context, filter domain.UserFilter) ([]domain.AdminUserListItem, int64, error) {
	return s.repo.ListUsers(ctx, filter)
}

func (s *adminService) GetUser(ctx context.Context, id uuid.UUID) (*domain.AdminUserListItem, error) {
	return s.repo.GetUser(ctx, id)
}

func (s *adminService) UpdateUserStatus(ctx context.Context, id uuid.UUID, status string, resetLocked bool) error {
	return s.repo.UpdateUserStatus(ctx, id, status, resetLocked)
}

func (s *adminService) ListStudentVerifications(ctx context.Context, status string) ([]domain.StudentVerificationItem, error) {
	return s.repo.ListStudentVerifications(ctx, status)
}

func (s *adminService) ApproveStudentVerification(ctx context.Context, learnerProfileID uuid.UUID) error {
	return s.repo.ApproveStudentVerification(ctx, learnerProfileID)
}

func (s *adminService) RejectStudentVerification(ctx context.Context, learnerProfileID uuid.UUID, reason string) error {
	return s.repo.RejectStudentVerification(ctx, learnerProfileID, reason)
}

func (s *adminService) ListRoles(ctx context.Context) ([]domain.RoleItem, error) {
	return s.repo.ListRoles(ctx)
}

func (s *adminService) CreateRole(ctx context.Context, name, description string, permissionIDs []int) (*domain.RoleItem, error) {
	if name == "" {
		return nil, ErrRoleNameRequired
	}
	return s.repo.CreateRole(ctx, name, description, permissionIDs)
}

func (s *adminService) UpdateRole(ctx context.Context, roleID int, name, description string, permissionIDs []int) (*domain.RoleItem, error) {
	return s.repo.UpdateRole(ctx, roleID, name, description, permissionIDs)
}

func (s *adminService) ListPermissions(ctx context.Context) ([]domain.PermissionItem, error) {
	return s.repo.ListPermissions(ctx)
}

func (s *adminService) AssignUserRole(ctx context.Context, userID uuid.UUID, roleID int) error {
	return s.repo.AssignUserRole(ctx, userID, roleID)
}

func (s *adminService) ToggleUserRole(ctx context.Context, userID uuid.UUID, roleID int, active bool) error {
	return s.repo.ToggleUserRole(ctx, userID, roleID, active)
}

func (s *adminService) ToggleUserPermission(ctx context.Context, userID uuid.UUID, permissionID int, granted bool) error {
	return s.repo.ToggleUserPermission(ctx, userID, permissionID, granted)
}

func (s *adminService) IsUserAdmin(ctx context.Context, userID uuid.UUID) (bool, error) {
	return s.repo.IsUserAdmin(ctx, userID)
}
