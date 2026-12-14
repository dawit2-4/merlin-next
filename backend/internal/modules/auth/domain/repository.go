package domain

import (
	"context"
	"time"

	"github.com/google/uuid"
)

// UserRepository defines persistence operations for the User aggregate.
type UserRepository interface {
	Create(ctx context.Context, user *User) error
	GetByID(ctx context.Context, id uuid.UUID) (*User, error)
	GetByEmail(ctx context.Context, email string) (*User, error)
	GetByPhoneNumber(ctx context.Context, phone string) (*User, error)
	GetWithProfiles(ctx context.Context, id uuid.UUID) (*User, error)
	Update(ctx context.Context, user *User) error
	// UpdateUserFullName sets users.full_name (the display name joined by
	// course queries; not part of the User struct).
	UpdateUserFullName(ctx context.Context, userID uuid.UUID, fullName string) error
	UpdateFailedAttempts(ctx context.Context, userID uuid.UUID, attempts int, lockedUntil *time.Time) error

	// Email Verification Tokens
	CreateVerificationToken(ctx context.Context, token *EmailVerificationToken) error
	GetVerificationTokenByCode(ctx context.Context, email, code string) (*EmailVerificationToken, error)
	MarkVerificationTokenUsed(ctx context.Context, id uuid.UUID) error
}

// ProfileRepository defines persistence operations for profiles and parent-learner associations.
type ProfileRepository interface {
	// Learner Profile
	CreateLearnerProfile(ctx context.Context, profile *LearnerProfile) error
	UpdateLearnerProfile(ctx context.Context, profile *LearnerProfile) error
	GetLearnerProfileByUserID(ctx context.Context, userID uuid.UUID) (*LearnerProfile, error)
	GetLearnerProfileByID(ctx context.Context, id uuid.UUID) (*LearnerProfile, error)

	// Educator Profile
	CreateEducatorProfile(ctx context.Context, profile *EducatorProfile) error
	GetEducatorProfileByUserID(ctx context.Context, userID uuid.UUID) (*EducatorProfile, error)

	// Parent Profile
	CreateParentProfile(ctx context.Context, profile *ParentProfile) error
	GetParentProfileByUserID(ctx context.Context, userID uuid.UUID) (*ParentProfile, error)
	GetParentProfileByID(ctx context.Context, id uuid.UUID) (*ParentProfile, error)

	// Institution Representative Profile
	CreateInstitutionRepresentativeProfile(ctx context.Context, profile *InstitutionRepresentativeProfile) error
	GetInstitutionRepresentativeProfileByUserID(ctx context.Context, userID uuid.UUID) (*InstitutionRepresentativeProfile, error)

	// 2-to-Many Learner & Parent associations
	CountParentsByLearnerID(ctx context.Context, learnerProfileID uuid.UUID) (int64, error)
	IsParentLinkedToLearner(ctx context.Context, learnerProfileID, parentProfileID uuid.UUID) (bool, error)
	LinkParentToLearner(ctx context.Context, link *LearnerParent) error
	GetParentsByLearnerID(ctx context.Context, learnerProfileID uuid.UUID) ([]ParentProfile, error)
	GetLearnersByParentID(ctx context.Context, parentProfileID uuid.UUID) ([]LearnerProfile, error)
}
