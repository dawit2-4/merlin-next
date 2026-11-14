package domain

import (
	"time"

	"github.com/google/uuid"
)

// AdminStats holds platform aggregate numbers.
type AdminStats struct {
	TotalUsers                      int64 `json:"total_users"`
	ActiveStudents                  int64 `json:"active_students"`
	VerifiedStudents                int64 `json:"verified_students"`
	PendingStudentVerifications     int64 `json:"pending_student_verifications"`
	PendingInstitutionVerifications int64 `json:"pending_institution_verifications"`
	EducatorProfiles                int64 `json:"educator_profiles"`
	VerifiedEducators               int64 `json:"verified_educators"`
	ParentProfiles                  int64 `json:"parent_profiles"`
	MultiProfileUsers               int64 `json:"multi_profile_users"`
	LockedAccounts                  int64 `json:"locked_accounts"`
}

// LearnerSummary is an embedded summary for user list.
type LearnerSummary struct {
	ID                       uuid.UUID  `json:"id"`
	FirstName                string     `json:"first_name"`
	LastName                 string     `json:"last_name"`
	GradeLevel               string     `json:"grade_level"`
	GradeLevelVerified       bool       `json:"grade_level_verified"`
	GradeLevelVerifiedAt     *time.Time `json:"grade_level_verified_at,omitempty"`
	DateOfBirth              time.Time  `json:"date_of_birth"`
	Status                   string     `json:"status"`
	VerificationDocumentURL  string     `json:"verification_document_url,omitempty"`
	VerificationDocumentName string     `json:"verification_document_name,omitempty"`
	VerificationDocumentType string     `json:"verification_document_type,omitempty"`
	VerificationStatus       string     `json:"verification_status,omitempty"`
	VerificationNotes        string     `json:"verification_notes,omitempty"`
}

// EducatorSummary is an embedded summary for user list.
type EducatorSummary struct {
	ID                 uuid.UUID `json:"id"`
	DisplayName        string    `json:"display_name"`
	Headline           string    `json:"headline"`
	Specialty          string    `json:"specialty"`
	YearsOfExperience  int       `json:"years_of_experience"`
	AccountStatus      string    `json:"account_status"`
	VerificationStatus string    `json:"verification_status"`
}

// ParentSummary is an embedded summary for user list.
type ParentSummary struct {
	ID           uuid.UUID `json:"id"`
	Status       string    `json:"status"`
	LearnerCount int       `json:"learner_count"`
}

// AdminUserListItem represents a user with their associated profiles and roles.
type AdminUserListItem struct {
	ID                  uuid.UUID        `json:"id"`
	Email               string           `json:"email"`
	PhoneNumber         *string          `json:"phone_number,omitempty"`
	Status              string           `json:"status"`
	EmailVerified       bool             `json:"email_verified"`
	PhoneVerified       bool             `json:"phone_verified"`
	FailedLoginAttempts int              `json:"failed_login_attempts"`
	LockedUntil         *time.Time       `json:"locked_until,omitempty"`
	CreatedAt           time.Time        `json:"created_at"`
	UpdatedAt           time.Time        `json:"updated_at"`
	Roles                               []string         `json:"roles"`
	HasLearnerProfile                   bool             `json:"has_learner_profile"`
	HasEducatorProfile                  bool             `json:"has_educator_profile"`
	HasParentProfile                    bool             `json:"has_parent_profile"`
	HasInstitutionRepresentativeProfile bool             `json:"has_institution_representative_profile"`
	LearnerProfile                      *LearnerSummary  `json:"learner_profile,omitempty"`
	EducatorProfile     *EducatorSummary `json:"educator_profile,omitempty"`
	ParentProfile       *ParentSummary   `json:"parent_profile,omitempty"`
	Permissions                         []string         `json:"permissions"`
	InstitutionID                       *uuid.UUID       `json:"institution_id,omitempty"`
	InstitutionName                     string           `json:"institution_name,omitempty"`
}

// UserFilter represents criteria for filtering users in admin directory.
type UserFilter struct {
	Search      string
	Role        string
	ProfileType string // "all", "student", "educator", "parent", "multi"
	Status      string // "all", "active", "pending", "locked"
	Page        int
	Limit       int
}

// StudentVerificationItem represents a student verification task.
type StudentVerificationItem struct {
	LearnerProfileID         uuid.UUID  `json:"learner_profile_id"`
	UserID                   uuid.UUID  `json:"user_id"`
	UserEmail                string     `json:"user_email"`
	FirstName                string     `json:"first_name"`
	LastName                 string     `json:"last_name"`
	GradeLevel               string     `json:"grade_level"`
	DateOfBirth              time.Time  `json:"date_of_birth"`
	GradeLevelVerified       bool       `json:"grade_level_verified"`
	GradeLevelVerifiedAt     *time.Time `json:"grade_level_verified_at,omitempty"`
	Status                   string     `json:"status"`
	VerificationDocumentURL  string     `json:"verification_document_url,omitempty"`
	VerificationDocumentName string     `json:"verification_document_name,omitempty"`
	VerificationDocumentType string     `json:"verification_document_type,omitempty"`
	VerificationStatus       string     `json:"verification_status,omitempty"`
	VerificationNotes        string     `json:"verification_notes,omitempty"`
	CreatedAt                time.Time  `json:"created_at"`
}

// PermissionItem represents a platform permission.
type PermissionItem struct {
	ID          int       `json:"id"`
	Code        string    `json:"code"`
	Module      string    `json:"module"`
	Description string    `json:"description"`
	CreatedAt   time.Time `json:"created_at"`
}

// RoleItem represents a role with its assigned permissions.
type RoleItem struct {
	ID          int              `json:"id"`
	Name        string           `json:"name"`
	Description string           `json:"description"`
	IsSystem    bool             `json:"is_system"`
	Permissions []PermissionItem `json:"permissions"`
	UserCount   int64            `json:"user_count"`
	CreatedAt   time.Time        `json:"created_at"`
}
