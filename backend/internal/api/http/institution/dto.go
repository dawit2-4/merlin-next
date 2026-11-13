package institution

import "github.com/google/uuid"

// RegisterInstitutionRequest represents the JSON request payload for registering an institution.
type RegisterInstitutionRequest struct {
	Name            string `json:"name" binding:"required,max=255"`
	InstitutionType string `json:"institution_type" binding:"required"`
	ContactEmail    string `json:"contact_email" binding:"required,email,max=255"`
	ContactPhone    string `json:"contact_phone" binding:"required,max=30"`
	Region          string `json:"region" binding:"required,max=150"`
	City            string `json:"city" binding:"required,max=150"`
	Address         string `json:"address" binding:"required"`
}

// InstitutionProfileData represents profile details in the registration response.
type InstitutionProfileData struct {
	InstitutionID uuid.UUID `json:"institution_id"`
	ContactEmail  string    `json:"contact_email"`
	ContactPhone  string    `json:"contact_phone"`
	Region        string    `json:"region"`
	City          string    `json:"city"`
	Address       string    `json:"address"`
}

// InstitutionRegistrationData represents the successful institution registration response payload.
type InstitutionRegistrationData struct {
	ID              uuid.UUID              `json:"id"`
	Name            string                 `json:"name"`
	Slug            string                 `json:"slug"`
	InstitutionType string                 `json:"institution_type"`
	Status          string                 `json:"status"`
	Profile         InstitutionProfileData `json:"profile"`
}

// VerificationDocumentResponseItem represents a document in the verification submission response.
type VerificationDocumentResponseItem struct {
	ID           uuid.UUID `json:"id"`
	DocumentType string    `json:"document_type"`
	DocumentName string    `json:"document_name"`
	ReviewStatus string    `json:"review_status"`
}

// VerificationSubmissionResponseData represents the payload returned after a successful verification request submission.
type VerificationSubmissionResponseData struct {
	ID            uuid.UUID                          `json:"id"`
	InstitutionID uuid.UUID                          `json:"institution_id"`
	SubmittedBy   *uuid.UUID                         `json:"submitted_by"`
	Status        string                             `json:"status"`
	SubmittedAt   string                             `json:"submitted_at"`
	Documents     []VerificationDocumentResponseItem `json:"documents"`
}

// CreateInvitationRequest represents the payload to invite an educator.
type CreateInvitationRequest struct {
	Email          string     `json:"email" binding:"required,email"`
	MembershipType string     `json:"membership_type"`
	RoleID         *uuid.UUID `json:"role_id"`
}

// AcceptInvitationRequest represents payload to accept an invitation.
type AcceptInvitationRequest struct {
	Token string `json:"token" binding:"required"`
}

// DeclineInvitationRequest represents payload to decline an invitation.
type DeclineInvitationRequest struct {
	Token string `json:"token" binding:"required"`
}

// InvitationResponseData represents safe invitation data in API responses without token hash.
type InvitationResponseData struct {
	ID             uuid.UUID `json:"id"`
	InstitutionID  uuid.UUID `json:"institution_id"`
	Email          string    `json:"email"`
	MembershipType string    `json:"membership_type"`
	RoleID         uuid.UUID `json:"role_id"`
	RoleName       string    `json:"role_name"`
	Status         string    `json:"status"`
	ExpiresAt      string    `json:"expires_at"`
	AcceptedAt     *string   `json:"accepted_at,omitempty"`
	RevokedAt      *string   `json:"revoked_at,omitempty"`
	CreatedAt      string    `json:"created_at"`
	InvitedByEmail string    `json:"invited_by_email,omitempty"`
}

// InstitutionPermissionItem represents a permission in API responses.
type InstitutionPermissionItem struct {
	ID          int    `json:"id"`
	Code        string `json:"code"`
	Module      string `json:"module"`
	Description string `json:"description,omitempty"`
}

// InstitutionRoleItem represents role details in role listing responses.
type InstitutionRoleItem struct {
	ID          uuid.UUID                   `json:"id"`
	Name        string                      `json:"name"`
	Slug        string                      `json:"slug"`
	Description string                      `json:"description,omitempty"`
	Permissions []InstitutionPermissionItem `json:"permissions,omitempty"`
}

// UpdateRolePermissionsRequest represents the payload for replacing role permissions.
type UpdateRolePermissionsRequest struct {
	PermissionIDs []int `json:"permission_ids" binding:"required"`
}

// ToggleRolePermissionRequest represents the payload for toggling a single permission.
type ToggleRolePermissionRequest struct {
	Granted bool `json:"granted"`
}

// InstitutionMemberResponse represents a single institution member in API responses.
type InstitutionMemberResponse struct {
	ID                   uuid.UUID             `json:"id"`
	InstitutionID        uuid.UUID             `json:"institution_id"`
	UserID               *uuid.UUID            `json:"user_id,omitempty"`
	Email                string                `json:"email"`
	Name                 string                `json:"name"`
	AvatarURL            string                `json:"avatar_url,omitempty"`
	Status               string                `json:"status"`
	MembershipType       string                `json:"membership_type"`
	Roles                []InstitutionRoleItem `json:"roles"`
	PrimaryRole          string                `json:"primary_role"`
	Department           string                `json:"department,omitempty"`
	Phone                string                `json:"phone,omitempty"`
	Bio                  string                `json:"bio,omitempty"`
	Headline             string                `json:"headline,omitempty"`
	YearsOfExperience    int                   `json:"years_of_experience,omitempty"`
	QualificationSummary string                `json:"qualification_summary,omitempty"`
	Reason               *string               `json:"reason,omitempty"`
	JoinedAt             *string               `json:"joined_at,omitempty"`
	EndedAt              *string               `json:"ended_at,omitempty"`
	CreatedAt            string                `json:"created_at"`
	UpdatedAt            string                `json:"updated_at"`
}

// ListMembersResponseData represents paginated institution members.
type ListMembersResponseData struct {
	Items      []InstitutionMemberResponse `json:"items"`
	Total      int64                       `json:"total"`
	Page       int                         `json:"page"`
	Limit      int                         `json:"limit"`
	TotalPages int                         `json:"total_pages"`
}

// UpdateMemberStatusRequest represents the payload to update a member's status.
type UpdateMemberStatusRequest struct {
	Status string  `json:"status" binding:"required"`
	Reason *string `json:"reason,omitempty"`
}

// AssignInstitutionRoleRequest represents the payload to provision or assign a role to an institution.
type AssignInstitutionRoleRequest struct {
	PlatformRoleID *int    `json:"platform_role_id"`
	Name           string  `json:"name"`
	Slug           string  `json:"slug"`
	Description    *string `json:"description"`
	PermissionIDs  []int   `json:"permission_ids"`
}

// BatchAssignPlatformRoleRequest represents payload to assign a platform role to multiple institutions.
type BatchAssignPlatformRoleRequest struct {
	InstitutionIDs []uuid.UUID `json:"institution_ids" binding:"required"`
}

// AssignMemberRoleRequest represents payload to change or assign an educator's institution role.
type AssignMemberRoleRequest struct {
	RoleID uuid.UUID `json:"role_id" binding:"required"`
}


