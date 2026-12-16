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
	// UnlinkParentFromLearner deletes one junction row; it reports
	// ErrParentLinkNotFound when no such link exists.
	UnlinkParentFromLearner(ctx context.Context, learnerProfileID, parentProfileID uuid.UUID) error
	// GetLinkedParents returns display summaries for the learner's parents.
	GetLinkedParents(ctx context.Context, learnerProfileID uuid.UUID) ([]LinkedParent, error)
	// GetLinkedChildren returns display summaries (without courses) for
	// the parent's linked learners.
	GetLinkedChildren(ctx context.Context, parentProfileID uuid.UUID) ([]LinkedChild, error)
	// GetChildCourseProgress returns enrollments for one learner user ID
	// (enrollments.learner_id holds the user ID). Callers must verify the
	// parent-learner link before calling this.
	GetChildCourseProgress(ctx context.Context, learnerUserID uuid.UUID) ([]ChildCourseProgress, error)

	// Parent linking codes (hashed, single-use, expiring).
	// ReplaceParentLinkCode invalidates every still-unused code for the
	// learner and stores the new one, atomically.
	ReplaceParentLinkCode(ctx context.Context, code *ParentLinkCode) error
	GetParentLinkCodeByHash(ctx context.Context, codeHash string) (*ParentLinkCode, error)
	// ConsumeLinkCodeAndLink marks the code used (only if still unused)
	// and inserts the junction row in one transaction. It reports
	// ErrLinkCodeUsed when the code was already consumed.
	ConsumeLinkCodeAndLink(ctx context.Context, codeID uuid.UUID, link *LearnerParent) error
	// Failed redemption attempts, for rate limiting.
	RecordFailedLinkCodeAttempt(ctx context.Context, parentProfileID uuid.UUID) error
	CountRecentFailedLinkCodeAttempts(ctx context.Context, parentProfileID uuid.UUID, since time.Time) (int64, error)
}
