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
)

// Institution represents an academic or organizational entity.
type Institution struct {
	ID              uuid.UUID      `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	Name            string         `gorm:"type:varchar(255);not null" json:"name"`
	Slug            string         `gorm:"type:varchar(255);uniqueIndex;not null" json:"slug"`
	InstitutionType string         `gorm:"type:varchar(50);not null" json:"institution_type"`
	Status          string         `gorm:"type:varchar(20);not null;default:'pending'" json:"status"`
	CreatedAt       time.Time      `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt       time.Time      `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`
	DeletedAt       gorm.DeletedAt `gorm:"index" json:"-"`

	// Relationships
	Profile     *InstitutionProfile             `gorm:"foreignKey:InstitutionID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"profile,omitempty"`
	Memberships []EducatorInstitutionMembership `gorm:"foreignKey:InstitutionID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"memberships,omitempty"`
	Roles       []InstitutionRole               `gorm:"foreignKey:InstitutionID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"roles,omitempty"`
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
	CreatedAt          time.Time  `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt          time.Time  `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`

	// Relationships
	Institution *Institution `gorm:"foreignKey:InstitutionID;references:ID" json:"-"`
}

// TableName returns the table name for InstitutionProfile.
func (InstitutionProfile) TableName() string {
	return "institution_profiles"
}

// EducatorInstitutionMembership represents an educator's association with an institution.
type EducatorInstitutionMembership struct {
	ID             uuid.UUID  `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	InstitutionID  uuid.UUID  `gorm:"type:uuid;not null;uniqueIndex:idx_inst_educator,priority:1;uniqueIndex:idx_inst_mem_id,priority:1;index" json:"institution_id"`
	EducatorID     uuid.UUID  `gorm:"type:uuid;not null;uniqueIndex:idx_inst_educator,priority:2;index" json:"educator_id"`
	Status         string     `gorm:"type:varchar(20);not null;default:'pending';index" json:"status"`
	MembershipType string     `gorm:"type:varchar(20);not null;default:'employee'" json:"membership_type"`
	JoinedAt       *time.Time `gorm:"type:timestamptz" json:"joined_at,omitempty"`
	EndedAt        *time.Time `gorm:"type:timestamptz" json:"ended_at,omitempty"`
	CreatedAt      time.Time  `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
	UpdatedAt      time.Time  `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"updated_at"`

	// Relationships
	Institution     *Institution                `gorm:"foreignKey:InstitutionID;references:ID" json:"institution,omitempty"`
	EducatorProfile *authDomain.EducatorProfile `gorm:"foreignKey:EducatorID;references:ID" json:"educator_profile,omitempty"`
	MembershipRoles []EducatorMembershipRole    `gorm:"foreignKey:MembershipID;constraint:OnUpdate:CASCADE,OnDelete:CASCADE" json:"membership_roles,omitempty"`
	Roles           []InstitutionRole           `gorm:"many2many:educator_membership_roles;foreignKey:ID;joinForeignKey:MembershipID;References:ID;joinReferences:InstitutionRoleID" json:"roles,omitempty"`
}

// TableName returns the table name for EducatorInstitutionMembership.
func (EducatorInstitutionMembership) TableName() string {
	return "educator_institution_memberships"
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
