package domain

import (
	"context"
	"time"

	authDomain "github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/google/uuid"
)

// InstitutionRepository abstracts database persistence for institutions and their profiles.
type InstitutionRepository interface {
	// CreateWithProfile creates both the Institution and InstitutionProfile atomically within a transaction.
	CreateWithProfile(ctx context.Context, inst *Institution, profile *InstitutionProfile) error

	// GetByID retrieves an Institution by its ID, preloading its profile.
	GetByID(ctx context.Context, id uuid.UUID) (*Institution, error)

	// GetBySlug retrieves an Institution by its unique slug, preloading its profile.
	GetBySlug(ctx context.Context, slug string) (*Institution, error)

	// SlugExists checks if an institution with the given slug already exists (excluding soft-deleted).
	SlugExists(ctx context.Context, slug string) (bool, error)

	// GetRepresentativeProfileByUserID retrieves an InstitutionRepresentativeProfile by the user's ID.
	GetRepresentativeProfileByUserID(ctx context.Context, userID uuid.UUID) (*authDomain.InstitutionRepresentativeProfile, error)

	// GetActiveVerificationRequest checks if an institution already has an active verification request.
	GetActiveVerificationRequest(ctx context.Context, institutionID uuid.UUID) (*InstitutionVerificationRequest, error)

	// CreateVerificationSubmission atomically inserts the verification request, attached documents, and updates the institution profile.
	CreateVerificationSubmission(ctx context.Context, req *InstitutionVerificationRequest, docs []InstitutionVerificationDocument, legalName string, regNum string, regDate time.Time) error

	// UpdateVerificationSubmission atomically updates an existing verification request (e.g. from requires_information), updates attached documents, and updates legal profile details.
	UpdateVerificationSubmission(ctx context.Context, reqID uuid.UUID, submitterID *uuid.UUID, submitterEmail string, docs []InstitutionVerificationDocument, legalName string, regNum string, regDate time.Time) (*InstitutionVerificationRequest, error)

	// GetVerificationRequestByID retrieves an InstitutionVerificationRequest by ID with documents preloaded.
	GetVerificationRequestByID(ctx context.Context, id uuid.UUID) (*InstitutionVerificationRequest, error)

	// ListVerificationRequests lists verification requests for administrators with pagination, filtering, and document counters.
	ListVerificationRequests(ctx context.Context, filter AdminVerificationFilter) ([]AdminVerificationRequestItem, int64, error)

	// GetVerificationRequestDetails returns a verification request with institution, profile, representative, reviewer, and documents preloaded.
	GetVerificationRequestDetails(ctx context.Context, requestID uuid.UUID) (*InstitutionVerificationRequest, error)

	// GetVerificationDocumentByID retrieves a single verification document by its ID.
	GetVerificationDocumentByID(ctx context.Context, docID uuid.UUID) (*InstitutionVerificationDocument, error)

	// ReviewVerificationDocument updates an individual document's review status, reviewer ID, timestamp, and review notes.
	ReviewVerificationDocument(ctx context.Context, docID uuid.UUID, adminID uuid.UUID, status string, notes *string) (*InstitutionVerificationDocument, error)

	// ApplyFinalDecision executes the final decision (approved, rejected, requires_information) atomically inside a transaction with row locking.
	ApplyFinalDecision(ctx context.Context, requestID uuid.UUID, adminID uuid.UUID, decision string, notes *string, reason *string) (*InstitutionVerificationRequest, error)

	// GetInstitutionByRepresentativeUserID returns the institution associated with a representative user ID.
	GetInstitutionByRepresentativeUserID(ctx context.Context, userID uuid.UUID) (*Institution, error)

	// GetInstitutionsByUserID returns all institutions where the user has an active membership,
	// regardless of role. Used by educators to find their institution(s) for course creation.
	GetInstitutionsByUserID(ctx context.Context, userID uuid.UUID) ([]*Institution, error)

	// GetVerificationSummary returns summary counts of verification requests by review state.
	GetVerificationSummary(ctx context.Context) (*VerificationSummary, error)

	// ListInstitutionsForAdmin retrieves all registered institutions with multi-field search, operational/verification status filters, type filtering, sorting, and pagination.
	ListInstitutionsForAdmin(ctx context.Context, filter AdminInstitutionListFilter) ([]AdminInstitutionListItem, int64, error)

	// GetAdminInstitutionDetail returns comprehensive institution data including profile, representative, and verification requests.
	GetAdminInstitutionDetail(ctx context.Context, institutionID uuid.UUID) (*AdminInstitutionDetail, error)

	// HasInstitutionPermission checks if a user has a specific permission within an institution.
	HasInstitutionPermission(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID, permissionCode string) (bool, error)

	// HasInstitutionRole checks if a user has a specific role (by slug) within an institution.
	HasInstitutionRole(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID, roleSlug string) (bool, error)

	// AssignInstitutionRole assigns an institution role to a user within an institution.
	AssignInstitutionRole(ctx context.Context, institutionID uuid.UUID, targetUserID uuid.UUID, roleSlug string, assignedBy *uuid.UUID) error

	// RevokeInstitutionRole revokes an institution role from a user within an institution.
	RevokeInstitutionRole(ctx context.Context, institutionID uuid.UUID, targetUserID uuid.UUID, roleSlug string) error

	// GetMemberRoles returns all role slugs assigned to a user within an institution.
	GetMemberRoles(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID) ([]string, error)

	// GetMemberPermissions returns all permission codes granted to a user within an institution.
	GetMemberPermissions(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID) ([]string, error)

	// Member operations
	ListMembers(ctx context.Context, institutionID uuid.UUID, filter InstitutionMemberFilter) ([]InstitutionMember, int64, error)
	GetMemberByID(ctx context.Context, institutionID uuid.UUID, memberID uuid.UUID) (*InstitutionMember, error)
	UpdateMemberStatus(ctx context.Context, institutionID uuid.UUID, memberID uuid.UUID, status string, reason ...string) error

	// Invitation operations
	CreateInvitation(ctx context.Context, inv *InstitutionEducatorInvitation) error
	GetInvitationByID(ctx context.Context, id uuid.UUID) (*InstitutionEducatorInvitation, error)
	GetInvitationByTokenHash(ctx context.Context, tokenHash string) (*InstitutionEducatorInvitation, error)
	GetActiveInvitationByEmail(ctx context.Context, institutionID uuid.UUID, email string) (*InstitutionEducatorInvitation, error)
	ListInvitations(ctx context.Context, institutionID uuid.UUID, filter InvitationFilter) ([]InstitutionEducatorInvitation, int64, error)
	UpdateInvitation(ctx context.Context, inv *InstitutionEducatorInvitation) error
	AcceptInvitation(ctx context.Context, invitationID uuid.UUID, userID uuid.UUID, educatorProfileID *uuid.UUID) (*EducatorInstitutionMembership, error)
	GetRolesByInstitutionID(ctx context.Context, institutionID uuid.UUID) ([]InstitutionRole, error)
	GetRoleByID(ctx context.Context, roleID uuid.UUID) (*InstitutionRole, error)
	ListAvailablePermissions(ctx context.Context) ([]Permission, error)
	ListPermissionsByInstitutionRoles(ctx context.Context, institutionID uuid.UUID) ([]Permission, error)
	GetPermissionByID(ctx context.Context, id int) (*Permission, error)
	GetPermissionByCode(ctx context.Context, code string) (*Permission, error)
	UpdateRolePermissions(ctx context.Context, roleID uuid.UUID, permissionIDs []int) error
	ToggleRolePermission(ctx context.Context, roleID uuid.UUID, permissionID int, granted bool) error
	IsUserMemberOfInstitution(ctx context.Context, institutionID uuid.UUID, email string) (bool, error)
	AssignRoleToInstitution(ctx context.Context, institutionID uuid.UUID, name string, slug string, description string, permissionIDs []int) (*InstitutionRole, error)
	AssignPlatformRoleToInstitutions(ctx context.Context, platformRoleID int, institutionIDs []uuid.UUID) ([]*InstitutionRole, error)
	AssignMemberRole(ctx context.Context, institutionID uuid.UUID, memberID uuid.UUID, roleID uuid.UUID, assignedBy *uuid.UUID) error
	DeleteInstitutionRole(ctx context.Context, institutionID uuid.UUID, roleID uuid.UUID) error
}
