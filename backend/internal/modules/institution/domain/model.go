package domain

import (
	"time"

	authDomain "github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

// Allowed status constants
const (
	InstitutionStatusActive    = "active"
	InstitutionStatusPending   = "pending"
	InstitutionStatusSuspended = "suspended"

	MembershipStatusInvited   = "invited"
	MembershipStatusPending   = "pending"
	MembershipStatusActive    = "active"
	MembershipStatusSuspended = "suspended"
	MembershipStatusRevoked   = "revoked"

	MembershipTypeEmployee   = "employee"
	MembershipTypeContractor = "contractor"
	MembershipTypeGuest      = "guest"

	// Supported institution types
	InstitutionTypeUniversity       = "university"
	InstitutionTypeCollege          = "college"
	InstitutionTypeHighSchool       = "high_school"
	InstitutionTypeK12School        = "k12_school"
	InstitutionTypeElementarySchool = "elementary_school"
	InstitutionTypeVocational       = "vocational"

	// Verification request statuses
	VerificationRequestStatusPending             = "pending"
	VerificationRequestStatusUnderReview         = "under_review"
	VerificationRequestStatusApproved            = "approved"
	VerificationRequestStatusRejected            = "rejected"
	VerificationRequestStatusRequiresInformation = "requires_information"

	// Verification document review statuses
	DocumentReviewStatusPending  = "pending"
	DocumentReviewStatusApproved = "approved"
	DocumentReviewStatusAccepted = "accepted"
	DocumentReviewStatusRejected = "rejected"

	// Verification document types
	DocumentTypeRegistrationCertificate = "registration_certificate"
	DocumentTypeOperationLicense        = "operation_license"
	DocumentTypeAccreditation           = "accreditation_certificate"
	DocumentTypeBusinessLicense         = "business_license"
	DocumentTypeTaxCertificate          = "tax_certificate"
	DocumentTypeEstablishmentCharter    = "establishment_charter"
	DocumentTypeUtilityBill             = "utility_bill"
	DocumentTypeOther                   = "other"

	// Institution role constants
	InstitutionRoleRepresentativeSlug = "institution_representative"
	InstitutionRoleRepresentativeName = "Institution Representative"
	InstitutionRoleEducatorSlug       = "institution_educator"
	InstitutionRoleEducatorName       = "Educator"

	// Invitation status constants
	InvitationStatusPending  = "pending"
	InvitationStatusAccepted = "accepted"
	InvitationStatusExpired  = "expired"
	InvitationStatusRevoked  = "revoked"

	// Centralized Institution permission codes
	PermissionInstitutionProfileRead    = "institution:profile:read"
	PermissionInstitutionProfileWrite   = "institution:profile:write"
	PermissionInstitutionMembersRead    = "institution:members:read"
	PermissionInstitutionMembersManage  = "institution:members:manage"
	PermissionInstitutionMembersInvite  = "institution:members:invite"
	PermissionInstitutionRolesManage    = "institution:roles:manage"
	PermissionInstitutionLearnersManage = "institution:learners:manage"
	PermissionInstitutionProgramsManage = "institution:programs:manage"
	PermissionInstitutionContentManage  = "institution:content:manage"
	PermissionInstitutionAnalyticsView  = "institution:analytics:view"
	PermissionInstitutionSettingsManage = "institution:settings:manage"
)

// SupportedInstitutionTypes is the set of all valid institution_type values.
var SupportedInstitutionTypes = map[string]bool{
	InstitutionTypeUniversity:       true,
	InstitutionTypeCollege:          true,
	InstitutionTypeHighSchool:       true,
	InstitutionTypeK12School:        true,
	InstitutionTypeElementarySchool: true,
	InstitutionTypeVocational:       true,
}

// IsValidInstitutionType checks whether the given type is supported.
func IsValidInstitutionType(t string) bool {
	return SupportedInstitutionTypes[t]
}

// Institution represents an academic or organizational entity.
type Institution struct {
	ID               uuid.UUID                         `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	Name             string                            `gorm:"type:varchar(255);not null" json:"name"`
	Slug             string                            `gorm:"type:varchar(255);uniqueIndex;not null" json:"slug"`
	InstitutionType  string                            `gorm:"type:varchar(50);not null" json:"institution_type"`
	Status           string                            `gorm:"type:varchar(20);not null;default:'pending'" json:"status"`
	RepresentativeID *uuid.UUID                        `gorm:"type:uuid;index" json:"representative_id,omitempty"`
	CreatedAt        time.Time                         `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt        time.Time                         `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt        gorm.DeletedAt                    `gorm:"index" json:"-"`

	// Relationships
	Profile              *InstitutionProfile                `gorm:"foreignKey:InstitutionID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"profile,omitempty"`
	Representative       *InstitutionRepresentativeProfile `gorm:"foreignKey:RepresentativeID;references:ID;constraint:OnUpdate:CASCADE,OnDelete:SET NULL" json:"representative,omitempty"`
	Memberships          []EducatorInstitutionMembership   `gorm:"foreignKey:InstitutionID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"memberships,omitempty"`
	Roles                []InstitutionRole                 `gorm:"foreignKey:InstitutionID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"roles,omitempty"`
	VerificationRequests []InstitutionVerificationRequest  `gorm:"foreignKey:InstitutionID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"verification_requests,omitempty"`
	Invitations          []InstitutionEducatorInvitation   `gorm:"foreignKey:InstitutionID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"invitations,omitempty"`
}

// TableName returns the table name for Institution.
func (Institution) TableName() string {
	return "institutions"
}

// InstitutionProfile holds extensive institutional details (1-to-1 with Institution).
type InstitutionProfile struct {
	InstitutionID      uuid.UUID  `gorm:"type:uuid;primaryKey" json:"institution_id"`
	LegalName          *string    `gorm:"type:varchar(255)" json:"legal_name,omitempty"`
	RegistrationNumber *string    `gorm:"type:varchar(100)" json:"registration_number,omitempty"`
	Description        *string    `gorm:"type:text" json:"description,omitempty"`
	LogoKey            *string    `gorm:"type:varchar(500)" json:"logo_key,omitempty"`
	WebsiteURL         *string    `gorm:"type:varchar(500)" json:"website_url,omitempty"`
	ContactEmail       *string    `gorm:"type:varchar(255)" json:"contact_email,omitempty"`
	ContactPhone       *string    `gorm:"type:varchar(30)" json:"contact_phone,omitempty"`
	CountryCode        *string    `gorm:"type:varchar(2)" json:"country_code,omitempty"`
	Region             *string    `gorm:"type:varchar(150)" json:"region,omitempty"`
	City               *string    `gorm:"type:varchar(150)" json:"city,omitempty"`
	Address            *string    `gorm:"type:text" json:"address,omitempty"`
	VerifiedAt         *time.Time `gorm:"type:timestamptz" json:"verified_at,omitempty"`
	VerifiedBy         *uuid.UUID `gorm:"type:uuid;index" json:"verified_by,omitempty"`
	VerificationStatus string     `gorm:"type:varchar(30);not null;default:'unverified';index" json:"verification_status"`
	RegistrationDate   *time.Time `gorm:"type:date" json:"registration_date,omitempty"`
	CreatedAt          time.Time  `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt          time.Time  `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`

	// Relationships
	Institution *Institution     `gorm:"foreignKey:InstitutionID;references:ID" json:"-"`
	Verifier    *authDomain.User `gorm:"foreignKey:VerifiedBy;references:ID" json:"verifier,omitempty"`
}

// TableName returns the table name for InstitutionProfile.
func (InstitutionProfile) TableName() string {
	return "institution_profiles"
}

// EducatorInstitutionMembership represents an educator or staff member's association with an institution.
type EducatorInstitutionMembership struct {
	ID             uuid.UUID  `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	InstitutionID  uuid.UUID  `gorm:"type:uuid;not null;uniqueIndex:idx_inst_educator,priority:1;uniqueIndex:idx_inst_mem_id,priority:1;index" json:"institution_id"`
	UserID         *uuid.UUID `gorm:"type:uuid;index" json:"user_id,omitempty"`
	EducatorID     *uuid.UUID `gorm:"type:uuid;uniqueIndex:idx_inst_educator,priority:2;index" json:"educator_id,omitempty"`
	Status         string     `gorm:"type:varchar(20);not null;default:'pending';index" json:"status"`
	MembershipType string     `gorm:"type:varchar(20);not null;default:'employee'" json:"membership_type"`
	JoinedAt       *time.Time `gorm:"type:timestamptz" json:"joined_at,omitempty"`
	EndedAt        *time.Time `gorm:"type:timestamptz" json:"ended_at,omitempty"`
	Reason         *string    `gorm:"type:text" json:"reason,omitempty"`
	CreatedAt      time.Time  `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt      time.Time  `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`

	// Relationships
	Institution     *Institution                `gorm:"foreignKey:InstitutionID;references:ID" json:"institution,omitempty"`
	User            *authDomain.User            `gorm:"foreignKey:UserID;references:ID" json:"user,omitempty"`
	EducatorProfile *authDomain.EducatorProfile `gorm:"foreignKey:EducatorID;references:ID" json:"educator_profile,omitempty"`
	MembershipRoles []EducatorMembershipRole    `gorm:"foreignKey:MembershipID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"membership_roles,omitempty"`
	Roles           []InstitutionRole           `gorm:"many2many:educator_membership_roles;foreignKey:ID;joinForeignKey:MembershipID;References:ID;joinReferences:InstitutionRoleID" json:"roles,omitempty"`
}

// TableName returns the table name for EducatorInstitutionMembership.
func (EducatorInstitutionMembership) TableName() string {
	return "educator_institution_memberships"
}

// InstitutionMember is a consolidated view of an institution member with user profile and roles.
type InstitutionMember struct {
	ID             uuid.UUID         `json:"id"`
	InstitutionID  uuid.UUID         `json:"institution_id"`
	UserID         *uuid.UUID        `json:"user_id,omitempty"`
	EducatorID     *uuid.UUID        `json:"educator_id,omitempty"`
	Email          string            `json:"email"`
	Name           string            `json:"name"`
	AvatarURL      string            `json:"avatar_url,omitempty"`
	Status         string            `json:"status"` // active, pending, suspended, revoked
	MembershipType string            `json:"membership_type"` // employee, contractor, guest
	Roles          []InstitutionRole `json:"roles"`
	PrimaryRole    string            `json:"primary_role"`
	Department           string            `json:"department,omitempty"`
	Phone                string            `json:"phone,omitempty"`
	Bio                  string            `json:"bio,omitempty"`
	Headline             string            `json:"headline,omitempty"`
	YearsOfExperience    int               `json:"years_of_experience,omitempty"`
	QualificationSummary string            `json:"qualification_summary,omitempty"`
	Reason               *string           `json:"reason,omitempty"`
	JoinedAt             *time.Time        `json:"joined_at,omitempty"`
	EndedAt        *time.Time        `json:"ended_at,omitempty"`
	CreatedAt      time.Time         `json:"created_at"`
	UpdatedAt      time.Time         `json:"updated_at"`
}

// InstitutionMemberFilter specifies filtering and pagination criteria for institution members.
type InstitutionMemberFilter struct {
	Status         string // active, pending, suspended, revoked, all
	MembershipType string // employee, contractor, guest
	RoleSlug       string // specific role slug
	Type           string // employee, educator, learner, all
	Search         string // text search on email, name, role
	Page           int
	Limit          int
}


// InstitutionRole defines an RBAC role scoped to a specific institution.
type InstitutionRole struct {
	ID            uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	InstitutionID uuid.UUID `gorm:"type:uuid;not null;uniqueIndex:idx_inst_role_slug,priority:1;uniqueIndex:idx_inst_role_id,priority:1;index" json:"institution_id"`
	Name          string    `gorm:"type:varchar(100);not null" json:"name"`
	Slug          string    `gorm:"type:varchar(100);not null;uniqueIndex:idx_inst_role_slug,priority:2" json:"slug"`
	Description   *string   `gorm:"type:text" json:"description,omitempty"`
	CreatedAt     time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt     time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`

	// Relationships
	Institution     *Institution             `gorm:"foreignKey:InstitutionID;references:ID" json:"-"`
	MembershipRoles []EducatorMembershipRole `gorm:"foreignKey:InstitutionRoleID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"-"`
	Permissions     []Permission             `gorm:"many2many:institution_role_permissions;foreignKey:ID;joinForeignKey:InstitutionRoleID;References:ID;joinReferences:PermissionID" json:"permissions,omitempty"`
}

// TableName returns the table name for InstitutionRole.
func (InstitutionRole) TableName() string {
	return "institution_roles"
}

// EducatorMembershipRole associates an educator membership with an institution role.
// Enforces institution-level data isolation via composite foreign keys.
type EducatorMembershipRole struct {
	InstitutionID     uuid.UUID  `gorm:"type:uuid;not null;index" json:"institution_id"`
	MembershipID      uuid.UUID  `gorm:"type:uuid;primaryKey" json:"membership_id"`
	InstitutionRoleID uuid.UUID  `gorm:"type:uuid;primaryKey;index" json:"institution_role_id"`
	AssignedBy        *uuid.UUID `gorm:"type:uuid;index" json:"assigned_by,omitempty"`
	AssignedAt        time.Time  `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"assigned_at"`

	// Relationships
	Membership      *EducatorInstitutionMembership `gorm:"foreignKey:MembershipID;references:ID" json:"-"`
	InstitutionRole *InstitutionRole               `gorm:"foreignKey:InstitutionRoleID;references:ID" json:"role,omitempty"`
	Assigner        *authDomain.User               `gorm:"foreignKey:AssignedBy;references:ID" json:"assigner,omitempty"`
}

// TableName returns the table name for EducatorMembershipRole.
func (EducatorMembershipRole) TableName() string {
	return "educator_membership_roles"
}

// Permission represents a platform permission from the centralized registry (Approach B).
type Permission struct {
	ID          int        `gorm:"primaryKey;autoIncrement" json:"id"`
	Code        string     `gorm:"type:varchar(100);uniqueIndex;not null" json:"code"`
	Module      string     `gorm:"type:varchar(50);not null;index" json:"module"`
	Description string     `gorm:"type:varchar(255)" json:"description,omitempty"`
	CreatedAt   time.Time  `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt   *time.Time `gorm:"type:timestamptz" json:"updated_at,omitempty"`
}

// TableName returns the table name for Permission.
func (Permission) TableName() string {
	return "permissions"
}

// InstitutionRolePermission maps an InstitutionRole to a Permission.
type InstitutionRolePermission struct {
	InstitutionRoleID uuid.UUID `gorm:"type:uuid;primaryKey" json:"institution_role_id"`
	PermissionID      int       `gorm:"type:int;primaryKey;index" json:"permission_id"`
	CreatedAt         time.Time `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`

	// Relationships
	Role       *InstitutionRole `gorm:"foreignKey:InstitutionRoleID;references:ID" json:"-"`
	Permission *Permission      `gorm:"foreignKey:PermissionID;references:ID" json:"permission,omitempty"`
}

// TableName returns the table name for InstitutionRolePermission.
func (InstitutionRolePermission) TableName() string {
	return "institution_role_permissions"
}

// InstitutionRepresentativeProfile is re-exported from authDomain for convenient cross-domain reference.
type InstitutionRepresentativeProfile = authDomain.InstitutionRepresentativeProfile

// InstitutionVerificationRequest represents an official verification application for an institution.
type InstitutionVerificationRequest struct {
	ID               uuid.UUID                         `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	InstitutionID    uuid.UUID                         `gorm:"type:uuid;not null;index" json:"institution_id"`
	SubmittedBy      *uuid.UUID                        `gorm:"type:uuid;index" json:"submitted_by,omitempty"`
	SubmittedByEmail string                            `gorm:"type:varchar(255);not null" json:"submitted_by_email"`
	Status           string                            `gorm:"type:varchar(30);not null;default:'pending';index" json:"status"`
	SubmittedAt      time.Time                         `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"submitted_at"`
	ReviewedBy       *uuid.UUID                        `gorm:"type:uuid;index" json:"reviewed_by,omitempty"`
	ReviewedAt       *time.Time                        `gorm:"type:timestamptz" json:"reviewed_at,omitempty"`
	ReviewNotes      *string                           `gorm:"type:text" json:"review_notes,omitempty"`
	RejectionReason  *string                           `gorm:"type:text" json:"rejection_reason,omitempty"`
	CreatedAt        time.Time                         `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt        time.Time                         `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt        gorm.DeletedAt                    `gorm:"index" json:"-"`

	// Relationships
	Institution *Institution                      `gorm:"foreignKey:InstitutionID;references:ID" json:"institution,omitempty"`
	Submitter   *InstitutionRepresentativeProfile `gorm:"foreignKey:SubmittedBy;references:ID" json:"submitter,omitempty"`
	Reviewer    *authDomain.User                  `gorm:"foreignKey:ReviewedBy;references:ID" json:"reviewer,omitempty"`
	Documents   []InstitutionVerificationDocument `gorm:"foreignKey:VerificationRequestID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"documents,omitempty"`
}

// TableName returns the table name for InstitutionVerificationRequest.
func (InstitutionVerificationRequest) TableName() string {
	return "institution_verification_requests"
}

// InstitutionVerificationDocument represents a verification file/evidence attached to a request.
type InstitutionVerificationDocument struct {
	ID                    uuid.UUID  `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	VerificationRequestID uuid.UUID  `gorm:"type:uuid;not null;index" json:"verification_request_id"`
	DocumentType          string     `gorm:"type:varchar(50);not null;index" json:"document_type"`
	DocumentName          string     `gorm:"type:varchar(255);not null" json:"document_name"`
	DocumentURL           string     `gorm:"type:varchar(500);not null" json:"document_url"`
	MimeType              string     `gorm:"type:varchar(100);not null" json:"mime_type"`
	FileSize              int64      `gorm:"type:bigint;not null" json:"file_size"`
	DocumentNumber        *string    `gorm:"type:varchar(100)" json:"document_number,omitempty"`
	IssuingAuthority      *string    `gorm:"type:varchar(255)" json:"issuing_authority,omitempty"`
	IssueDate             *time.Time `gorm:"type:date" json:"issue_date,omitempty"`
	ExpiryDate            *time.Time `gorm:"type:date" json:"expiry_date,omitempty"`
	ReviewStatus          string     `gorm:"type:varchar(30);not null;default:'pending';index" json:"review_status"`
	ReviewNotes           *string    `gorm:"type:text" json:"review_notes,omitempty"`
	ReviewedBy            *uuid.UUID `gorm:"type:uuid;index" json:"reviewed_by,omitempty"`
	ReviewedAt            *time.Time `gorm:"type:timestamptz" json:"reviewed_at,omitempty"`
	CreatedAt             time.Time  `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt             time.Time  `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`

	// Relationships
	VerificationRequest *InstitutionVerificationRequest `gorm:"foreignKey:VerificationRequestID;references:ID" json:"-"`
	Reviewer            *authDomain.User                `gorm:"foreignKey:ReviewedBy;references:ID" json:"reviewer,omitempty"`
}

// TableName returns the table name for InstitutionVerificationDocument.
func (InstitutionVerificationDocument) TableName() string {
	return "institution_verification_documents"
}

// AdminVerificationFilter holds query filter and pagination parameters for admin verification lists.
type AdminVerificationFilter struct {
	Page            int
	Limit           int
	Status          string
	Search          string
	SortBy          string
	SortOrder       string
	ExcludeApproved bool
}

// AdminVerificationRequestItem represents an institution verification request summary in admin list.
type AdminVerificationRequestItem struct {
	ID                 uuid.UUID `gorm:"column:id" json:"id"`
	InstitutionID      uuid.UUID `gorm:"column:institution_id" json:"institution_id"`
	InstitutionName    string    `gorm:"column:institution_name" json:"institution_name"`
	LegalName          string    `gorm:"column:legal_name" json:"legal_name"`
	RegistrationNumber string    `gorm:"column:registration_number" json:"registration_number"`
	InstitutionType    string    `gorm:"column:institution_type" json:"institution_type"`
	SubmittedBy        string    `gorm:"column:submitted_by" json:"submitted_by"`
	SubmittedAt        time.Time `gorm:"column:submitted_at" json:"submitted_at"`
	Status             string    `gorm:"column:status" json:"status"`
	TotalDocuments     int       `gorm:"column:total_documents" json:"total_documents"`
	ApprovedDocuments  int       `gorm:"column:approved_documents" json:"approved_documents"`
	RejectedDocuments  int       `gorm:"column:rejected_documents" json:"rejected_documents"`
	PendingDocuments   int       `gorm:"column:pending_documents" json:"pending_documents"`
}

// AdminInstitutionListFilter holds query filter and pagination parameters for all institutions.
type AdminInstitutionListFilter struct {
	Page               int
	Limit              int
	Search             string
	OperationalStatus  string // all, active, pending, suspended
	VerificationStatus string // all, pending, under_review, requires_information, rejected, approved/verified
	InstitutionType    string // all, university, college, ...
	SortBy             string // name, created_at, updated_at, status
	SortOrder          string // asc, desc
}

// AdminInstitutionListItem represents a summary item for the all-institutions management list.
type AdminInstitutionListItem struct {
	ID                          uuid.UUID  `gorm:"column:id" json:"id"`
	Name                        string     `gorm:"column:name" json:"name"`
	Slug                        string     `gorm:"column:slug" json:"slug"`
	InstitutionType             string     `gorm:"column:institution_type" json:"institution_type"`
	OperationalStatus           string     `gorm:"column:operational_status" json:"operational_status"`
	VerificationStatus          string     `gorm:"column:verification_status" json:"verification_status"`
	LegalName                   string     `gorm:"column:legal_name" json:"legal_name"`
	RegistrationNumber          string     `gorm:"column:registration_number" json:"registration_number"`
	ContactEmail                string     `gorm:"column:contact_email" json:"contact_email"`
	ContactPhone                string     `gorm:"column:contact_phone" json:"contact_phone"`
	City                        string     `gorm:"column:city" json:"city"`
	Region                      string     `gorm:"column:region" json:"region"`
	CreatedAt                   time.Time  `gorm:"column:created_at" json:"created_at"`
	UpdatedAt                   time.Time  `gorm:"column:updated_at" json:"updated_at"`
	ActiveVerificationRequestID *uuid.UUID `gorm:"column:active_verification_request_id" json:"active_verification_request_id,omitempty"`
}

// AdminInstitutionDetail provides comprehensive institution data for administrator inspection.
type AdminInstitutionDetail struct {
	Institution          *Institution                      `json:"institution"`
	Profile              *InstitutionProfile               `json:"profile,omitempty"`
	Representative       *InstitutionRepresentativeProfile `json:"representative,omitempty"`
	VerificationRequests []InstitutionVerificationRequest  `json:"verification_requests,omitempty"`
}

// VerificationSummary provides counts of verification requests by review state.
type VerificationSummary struct {
	Total               int64 `json:"total"`
	PendingReview       int64 `json:"pending_review"`
	Pending             int64 `json:"pending"`
	UnderReview         int64 `json:"under_review"`
	Approved            int64 `json:"approved"`
	Rejected            int64 `json:"rejected"`
	RequiresInformation int64 `json:"requires_information"`
}

// InstitutionEducatorInvitation represents an official invitation sent to an educator to join an institution.
type InstitutionEducatorInvitation struct {
	ID             uuid.UUID         `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	InstitutionID  uuid.UUID         `gorm:"type:uuid;not null;index" json:"institution_id"`
	InvitedBy      *uuid.UUID        `gorm:"type:uuid;index" json:"invited_by,omitempty"`
	Email          string            `gorm:"type:varchar(255);not null;index" json:"email"`
	MembershipType string            `gorm:"type:varchar(20);not null;default:'employee'" json:"membership_type"`
	RoleID         uuid.UUID         `gorm:"type:uuid;not null;index" json:"role_id"`
	TokenHash      string            `gorm:"type:varchar(64);uniqueIndex;not null" json:"-"`
	Status         string            `gorm:"type:varchar(20);not null;default:'pending';index" json:"status"`
	ExpiresAt      time.Time         `gorm:"type:timestamptz;not null;index" json:"expires_at"`
	AcceptedAt     *time.Time        `gorm:"type:timestamptz" json:"accepted_at,omitempty"`
	RevokedAt      *time.Time        `gorm:"type:timestamptz" json:"revoked_at,omitempty"`
	CreatedAt      time.Time         `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt      time.Time         `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`

	// Relationships
	Institution *Institution     `gorm:"foreignKey:InstitutionID;references:ID" json:"institution,omitempty"`
	Inviter     *authDomain.User `gorm:"foreignKey:InvitedBy;references:ID" json:"inviter,omitempty"`
	Role        *InstitutionRole `gorm:"foreignKey:RoleID;references:ID" json:"role,omitempty"`
}

// TableName returns the table name for InstitutionEducatorInvitation.
func (InstitutionEducatorInvitation) TableName() string {
	return "institution_educator_invitations"
}

// InvitationFilter holds query filtering and pagination parameters for institution invitations.
type InvitationFilter struct {
	Page           int
	Limit          int
	Status         string // "pending", "accepted", "expired", "revoked", or empty
	MembershipType string // "employee", "contractor", "guest", or empty
	RoleID         *uuid.UUID
	Search         string // searches email
}


