package service

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"math/big"
	"strings"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/google/uuid"
)

// Parent linking codes: 8 characters from a 31-character unambiguous
// alphabet (no 0/O, 1/I/L), drawn from crypto/rand. That is ~8.5e11
// possible codes; combined with single-use, a 24h expiry, and the
// failed-attempt limit below, guessing is not practical. Only the
// SHA-256 hash is stored.
const (
	parentLinkCodeLength   = 8
	parentLinkCodeAlphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
	parentLinkCodeTTL      = 24 * time.Hour

	maxParentsPerLearner = 2

	// Failed redemption attempts allowed per parent profile per hour.
	maxFailedLinkAttemptsPerHour = 10
)

var validRelationshipTypes = map[string]bool{
	"mother":        true,
	"father":        true,
	"guardian":      true,
	"elder_sibling": true,
	"other":         true,
}

// GeneratedParentLinkCode is returned once, at generation time. Code is
// the plaintext (formatted XXXX-XXXX for reading aloud); it is never
// stored or returned again.
type GeneratedParentLinkCode struct {
	Code      string    `json:"code"`
	ExpiresAt time.Time `json:"expires_at"`
}

func generateLinkCode() (string, error) {
	var b strings.Builder
	for i := 0; i < parentLinkCodeLength; i++ {
		n, err := rand.Int(rand.Reader, big.NewInt(int64(len(parentLinkCodeAlphabet))))
		if err != nil {
			return "", err
		}
		b.WriteByte(parentLinkCodeAlphabet[n.Int64()])
	}
	return b.String(), nil
}

// normalizeLinkCode accepts the code as typed: any case, with or without
// the display hyphen/spaces.
func normalizeLinkCode(code string) string {
	code = strings.ToUpper(strings.TrimSpace(code))
	code = strings.ReplaceAll(code, "-", "")
	code = strings.ReplaceAll(code, " ", "")
	return code
}

func hashLinkCode(normalized string) string {
	sum := sha256.Sum256([]byte(normalized))
	return hex.EncodeToString(sum[:])
}

func formatLinkCode(code string) string {
	if len(code) == parentLinkCodeLength {
		return code[:4] + "-" + code[4:]
	}
	return code
}

// GenerateParentLinkCode creates a fresh linking code for the signed-in
// learner, invalidating any previous unused code.
func (s *authService) GenerateParentLinkCode(ctx context.Context, userID uuid.UUID) (*GeneratedParentLinkCode, error) {
	learner, err := s.profileRepo.GetLearnerProfileByUserID(ctx, userID)
	if err != nil {
		return nil, err
	}

	parentCount, err := s.profileRepo.CountParentsByLearnerID(ctx, learner.ID)
	if err != nil {
		return nil, err
	}
	if parentCount >= maxParentsPerLearner {
		return nil, domain.ErrMaxParentsReached
	}

	plain, err := generateLinkCode()
	if err != nil {
		return nil, err
	}
	expiresAt := time.Now().UTC().Add(parentLinkCodeTTL)
	record := &domain.ParentLinkCode{
		ID:               uuid.New(),
		LearnerProfileID: learner.ID,
		CodeHash:         hashLinkCode(plain),
		ExpiresAt:        expiresAt,
		CreatedAt:        time.Now().UTC(),
	}
	if err := s.profileRepo.ReplaceParentLinkCode(ctx, record); err != nil {
		return nil, err
	}
	return &GeneratedParentLinkCode{Code: formatLinkCode(plain), ExpiresAt: expiresAt}, nil
}

// RedeemParentLinkCode links the signed-in parent to the learner who
// generated the code. All link invariants (self-link, duplicate, max 2
// parents) are enforced here and again by the database trigger.
func (s *authService) RedeemParentLinkCode(ctx context.Context, userID uuid.UUID, code, relationshipType string) (*domain.LinkedChild, error) {
	parent, err := s.profileRepo.GetParentProfileByUserID(ctx, userID)
	if err != nil {
		return nil, err
	}

	relationshipType = strings.ToLower(strings.TrimSpace(relationshipType))
	if relationshipType == "" {
		relationshipType = "guardian"
	}
	if !validRelationshipTypes[relationshipType] {
		return nil, domain.ErrInvalidRelationshipType
	}

	failures, err := s.profileRepo.CountRecentFailedLinkCodeAttempts(ctx, parent.ID, time.Now().UTC().Add(-time.Hour))
	if err != nil {
		return nil, err
	}
	if failures >= maxFailedLinkAttemptsPerHour {
		return nil, domain.ErrLinkCodeRateLimited
	}
	// recordFailure counts guessing attempts; honest-state errors
	// (already linked / max parents / self) are not counted, since the
	// code itself was genuine.
	recordFailure := func(err error) error {
		_ = s.profileRepo.RecordFailedLinkCodeAttempt(ctx, parent.ID)
		return err
	}

	normalized := normalizeLinkCode(code)
	if len(normalized) != parentLinkCodeLength {
		return nil, recordFailure(domain.ErrLinkCodeInvalid)
	}
	record, err := s.profileRepo.GetParentLinkCodeByHash(ctx, hashLinkCode(normalized))
	if err != nil {
		if err == domain.ErrLinkCodeInvalid {
			return nil, recordFailure(err)
		}
		return nil, err
	}
	if record.UsedAt != nil {
		return nil, recordFailure(domain.ErrLinkCodeUsed)
	}
	if !time.Now().UTC().Before(record.ExpiresAt) {
		return nil, recordFailure(domain.ErrLinkCodeExpired)
	}

	learner, err := s.profileRepo.GetLearnerProfileByID(ctx, record.LearnerProfileID)
	if err != nil {
		return nil, err
	}
	if learner.UserID == parent.UserID {
		return nil, domain.ErrSelfParentLinkInvalid
	}

	alreadyLinked, err := s.profileRepo.IsParentLinkedToLearner(ctx, learner.ID, parent.ID)
	if err != nil {
		return nil, err
	}
	if alreadyLinked {
		return nil, domain.ErrParentAlreadyLinked
	}

	parentCount, err := s.profileRepo.CountParentsByLearnerID(ctx, learner.ID)
	if err != nil {
		return nil, err
	}
	if parentCount >= maxParentsPerLearner {
		return nil, domain.ErrMaxParentsReached
	}

	link := &domain.LearnerParent{
		LearnerProfileID: learner.ID,
		ParentProfileID:  parent.ID,
		RelationshipType: relationshipType,
		CreatedAt:        time.Now().UTC(),
	}
	if err := s.profileRepo.ConsumeLinkCodeAndLink(ctx, record.ID, link); err != nil {
		if err == domain.ErrLinkCodeUsed {
			return nil, recordFailure(err)
		}
		return nil, err
	}

	child, err := s.childWithProgress(ctx, domain.LinkedChild{
		LearnerProfileID: learner.ID,
		FirstName:        learner.FirstName,
		LastName:         learner.LastName,
		RelationshipType: relationshipType,
		LinkedAt:         link.CreatedAt,
		LearnerUserID:    learner.UserID,
	})
	if err != nil {
		return nil, err
	}
	return &child, nil
}

// ListMyParents returns the parents linked to the signed-in learner.
func (s *authService) ListMyParents(ctx context.Context, userID uuid.UUID) ([]domain.LinkedParent, error) {
	learner, err := s.profileRepo.GetLearnerProfileByUserID(ctx, userID)
	if err != nil {
		return nil, err
	}
	parents, err := s.profileRepo.GetLinkedParents(ctx, learner.ID)
	if err != nil {
		return nil, err
	}
	if parents == nil {
		parents = []domain.LinkedParent{}
	}
	return parents, nil
}

// ListMyChildren returns the learners linked to the signed-in parent,
// each with read-only course progress.
func (s *authService) ListMyChildren(ctx context.Context, userID uuid.UUID) ([]domain.LinkedChild, error) {
	parent, err := s.profileRepo.GetParentProfileByUserID(ctx, userID)
	if err != nil {
		return nil, err
	}
	children, err := s.profileRepo.GetLinkedChildren(ctx, parent.ID)
	if err != nil {
		return nil, err
	}
	result := make([]domain.LinkedChild, 0, len(children))
	for _, child := range children {
		withProgress, err := s.childWithProgress(ctx, child)
		if err != nil {
			return nil, err
		}
		result = append(result, withProgress)
	}
	return result, nil
}

// GetMyChildProgress returns one linked learner's progress. The link is
// verified in the backend: a learnerProfileID that is not linked to the
// signed-in parent is indistinguishable from a nonexistent one.
func (s *authService) GetMyChildProgress(ctx context.Context, userID, learnerProfileID uuid.UUID) (*domain.LinkedChild, error) {
	parent, err := s.profileRepo.GetParentProfileByUserID(ctx, userID)
	if err != nil {
		return nil, err
	}
	children, err := s.profileRepo.GetLinkedChildren(ctx, parent.ID)
	if err != nil {
		return nil, err
	}
	for _, child := range children {
		if child.LearnerProfileID == learnerProfileID {
			withProgress, err := s.childWithProgress(ctx, child)
			if err != nil {
				return nil, err
			}
			return &withProgress, nil
		}
	}
	return nil, domain.ErrParentLinkNotFound
}

func (s *authService) childWithProgress(ctx context.Context, child domain.LinkedChild) (domain.LinkedChild, error) {
	courses, err := s.profileRepo.GetChildCourseProgress(ctx, child.LearnerUserID)
	if err != nil {
		return child, err
	}
	if courses == nil {
		courses = []domain.ChildCourseProgress{}
	}
	child.Courses = courses
	child.CompletedCourses = 0
	child.Certificates = 0
	for _, course := range courses {
		if course.Status == "completed" {
			child.CompletedCourses++
		}
		if course.CertificateNumber != "" {
			child.Certificates++
		}
	}
	return child, nil
}

// UnlinkParent removes a parent from the signed-in learner. Ownership is
// enforced by resolving the learner from the authenticated user ID.
func (s *authService) UnlinkParent(ctx context.Context, userID, parentProfileID uuid.UUID) error {
	learner, err := s.profileRepo.GetLearnerProfileByUserID(ctx, userID)
	if err != nil {
		return err
	}
	return s.profileRepo.UnlinkParentFromLearner(ctx, learner.ID, parentProfileID)
}

// UnlinkChild removes a learner from the signed-in parent. Ownership is
// enforced by resolving the parent from the authenticated user ID.
func (s *authService) UnlinkChild(ctx context.Context, userID, learnerProfileID uuid.UUID) error {
	parent, err := s.profileRepo.GetParentProfileByUserID(ctx, userID)
	if err != nil {
		return err
	}
	return s.profileRepo.UnlinkParentFromLearner(ctx, learnerProfileID, parent.ID)
}
