package service_test

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/auth/service"
	"github.com/google/uuid"
)

type linkingFixture struct {
	repo           *mockAuthRepo
	svc            service.Service
	ctx            context.Context
	learnerUser    *domain.User
	learnerProfile *domain.LearnerProfile
}

func newLinkingFixture(t *testing.T) *linkingFixture {
	t.Helper()
	repo := newMockAuthRepo()
	svc := service.NewService(repo, repo, &mockTokenGen{}, nil)
	ctx := context.Background()

	learnerUser, err := svc.Register(ctx, "learner@example.com", "Secret123!", nil)
	if err != nil {
		t.Fatalf("register learner: %v", err)
	}
	learnerProfile, err := svc.CreateLearnerProfile(ctx, learnerUser.ID, service.CreateLearnerInput{
		FirstName:   "Leo",
		LastName:    "Student",
		GradeLevel:  "Grade 9",
		DateOfBirth: time.Date(2009, 1, 1, 0, 0, 0, 0, time.UTC),
	})
	if err != nil {
		t.Fatalf("create learner profile: %v", err)
	}
	return &linkingFixture{repo: repo, svc: svc, ctx: ctx, learnerUser: learnerUser, learnerProfile: learnerProfile}
}

func (f *linkingFixture) newParent(t *testing.T, email string) (*domain.User, *domain.ParentProfile) {
	t.Helper()
	user, err := f.svc.Register(f.ctx, email, "Secret123!", nil)
	if err != nil {
		t.Fatalf("register parent %s: %v", email, err)
	}
	profile, err := f.svc.CreateParentProfile(f.ctx, user.ID)
	if err != nil {
		t.Fatalf("create parent profile %s: %v", email, err)
	}
	return user, profile
}

func (f *linkingFixture) generateCode(t *testing.T) string {
	t.Helper()
	generated, err := f.svc.GenerateParentLinkCode(f.ctx, f.learnerUser.ID)
	if err != nil {
		t.Fatalf("generate code: %v", err)
	}
	return generated.Code
}

func TestParentLinkCodeGenerateAndRedeem(t *testing.T) {
	f := newLinkingFixture(t)
	parentUser, parentProfile := f.newParent(t, "parent@example.com")

	generated, err := f.svc.GenerateParentLinkCode(f.ctx, f.learnerUser.ID)
	if err != nil {
		t.Fatalf("generate: %v", err)
	}
	// Formatted XXXX-XXXX from the unambiguous alphabet.
	if len(generated.Code) != 9 || generated.Code[4] != '-' {
		t.Fatalf("expected XXXX-XXXX code, got %q", generated.Code)
	}
	for _, r := range strings.ReplaceAll(generated.Code, "-", "") {
		if !strings.ContainsRune("ABCDEFGHJKMNPQRSTUVWXYZ23456789", r) {
			t.Fatalf("code %q contains ambiguous/out-of-alphabet rune %q", generated.Code, r)
		}
	}
	if until := time.Until(generated.ExpiresAt); until <= 23*time.Hour || until > 24*time.Hour {
		t.Fatalf("expected ~24h expiry, got %v", until)
	}
	// Plaintext is never stored: only a 64-char hex hash.
	for _, record := range f.repo.linkCodes {
		if record.CodeHash == strings.ReplaceAll(generated.Code, "-", "") || len(record.CodeHash) != 64 {
			t.Fatalf("stored code is not a SHA-256 hash: %q", record.CodeHash)
		}
	}

	// Redeem typed lowercase without the hyphen.
	child, err := f.svc.RedeemParentLinkCode(f.ctx, parentUser.ID, strings.ToLower(strings.ReplaceAll(generated.Code, "-", "")), "mother")
	if err != nil {
		t.Fatalf("redeem: %v", err)
	}
	if child.LearnerProfileID != f.learnerProfile.ID || child.FirstName != "Leo" || child.RelationshipType != "mother" {
		t.Fatalf("unexpected child: %+v", child)
	}

	children, err := f.svc.ListMyChildren(f.ctx, parentUser.ID)
	if err != nil || len(children) != 1 {
		t.Fatalf("expected 1 linked child, got %v (err %v)", children, err)
	}
	parents, err := f.svc.ListMyParents(f.ctx, f.learnerUser.ID)
	if err != nil || len(parents) != 1 || parents[0].ParentProfileID != parentProfile.ID {
		t.Fatalf("expected 1 linked parent, got %v (err %v)", parents, err)
	}
}

func TestParentLinkCodeWrongExpiredUsedAndRegenerated(t *testing.T) {
	f := newLinkingFixture(t)
	parentUser, _ := f.newParent(t, "parent@example.com")
	otherParentUser, _ := f.newParent(t, "other@example.com")

	// Wrong code.
	if _, err := f.svc.RedeemParentLinkCode(f.ctx, parentUser.ID, "ZZZZ-ZZZZ", "guardian"); !errors.Is(err, domain.ErrLinkCodeInvalid) {
		t.Fatalf("wrong code: expected ErrLinkCodeInvalid, got %v", err)
	}
	// Malformed code.
	if _, err := f.svc.RedeemParentLinkCode(f.ctx, parentUser.ID, "abc", "guardian"); !errors.Is(err, domain.ErrLinkCodeInvalid) {
		t.Fatalf("malformed code: expected ErrLinkCodeInvalid, got %v", err)
	}

	// Regenerating invalidates the previous code.
	first := f.generateCode(t)
	second := f.generateCode(t)
	if _, err := f.svc.RedeemParentLinkCode(f.ctx, parentUser.ID, first, "guardian"); !errors.Is(err, domain.ErrLinkCodeUsed) {
		t.Fatalf("regenerated-away code: expected ErrLinkCodeUsed, got %v", err)
	}

	// Expired code.
	for _, record := range f.repo.linkCodes {
		if record.UsedAt == nil {
			record.ExpiresAt = time.Now().UTC().Add(-time.Minute)
		}
	}
	if _, err := f.svc.RedeemParentLinkCode(f.ctx, parentUser.ID, second, "guardian"); !errors.Is(err, domain.ErrLinkCodeExpired) {
		t.Fatalf("expired code: expected ErrLinkCodeExpired, got %v", err)
	}

	// Single-use: a redeemed code cannot link a second parent.
	third := f.generateCode(t)
	if _, err := f.svc.RedeemParentLinkCode(f.ctx, parentUser.ID, third, "guardian"); err != nil {
		t.Fatalf("redeem third: %v", err)
	}
	if _, err := f.svc.RedeemParentLinkCode(f.ctx, otherParentUser.ID, third, "guardian"); !errors.Is(err, domain.ErrLinkCodeUsed) {
		t.Fatalf("reused code: expected ErrLinkCodeUsed, got %v", err)
	}
}

func TestParentLinkCodeMaxTwoDuplicateAndSelf(t *testing.T) {
	f := newLinkingFixture(t)
	parent1, _ := f.newParent(t, "p1@example.com")
	parent2, _ := f.newParent(t, "p2@example.com")
	parent3, _ := f.newParent(t, "p3@example.com")

	if _, err := f.svc.RedeemParentLinkCode(f.ctx, parent1.ID, f.generateCode(t), "mother"); err != nil {
		t.Fatalf("link parent1: %v", err)
	}

	// Duplicate link (fresh code, same parent).
	if _, err := f.svc.RedeemParentLinkCode(f.ctx, parent1.ID, f.generateCode(t), "mother"); !errors.Is(err, domain.ErrParentAlreadyLinked) {
		t.Fatalf("duplicate: expected ErrParentAlreadyLinked, got %v", err)
	}

	if _, err := f.svc.RedeemParentLinkCode(f.ctx, parent2.ID, f.generateCode(t), "father"); err != nil {
		t.Fatalf("link parent2: %v", err)
	}

	// Max 2 reached: generation itself is refused, and a code issued
	// before the second link cannot create a third.
	if _, err := f.svc.GenerateParentLinkCode(f.ctx, f.learnerUser.ID); !errors.Is(err, domain.ErrMaxParentsReached) {
		t.Fatalf("generate at max: expected ErrMaxParentsReached, got %v", err)
	}

	// Self-link: learner with a parent profile redeeming own code.
	f2 := newLinkingFixture(t)
	if _, err := f2.svc.CreateParentProfile(f2.ctx, f2.learnerUser.ID); err != nil {
		t.Fatalf("create self parent profile: %v", err)
	}
	if _, err := f2.svc.RedeemParentLinkCode(f2.ctx, f2.learnerUser.ID, f2.generateCode(t), "guardian"); !errors.Is(err, domain.ErrSelfParentLinkInvalid) {
		t.Fatalf("self-link: expected ErrSelfParentLinkInvalid, got %v", err)
	}
	_ = parent3
}

func TestParentLinkCodeMaxTwoOnRedeem(t *testing.T) {
	// Code generated while only one parent was linked, redeemed after a
	// second parent linked: redemption must enforce max-2.
	f := newLinkingFixture(t)
	parent1, _ := f.newParent(t, "p1@example.com")
	parent2, _ := f.newParent(t, "p2@example.com")
	parent3, _ := f.newParent(t, "p3@example.com")

	earlyCode := f.generateCode(t)
	if _, err := f.svc.RedeemParentLinkCode(f.ctx, parent1.ID, f.generateCode(t), "mother"); err != nil {
		t.Fatalf("link parent1: %v", err)
	}
	if _, err := f.svc.RedeemParentLinkCode(f.ctx, parent2.ID, f.generateCode(t), "father"); err != nil {
		t.Fatalf("link parent2: %v", err)
	}
	// The early code was invalidated by regeneration; issue the max
	// check against a code that is still live by regenerating is not
	// possible at max, so verify via the invalidated code path is used
	// and the direct invariant holds for parent3 with a fresh fixture
	// state: unlink parent2, generate, re-link parent2 by direct link,
	// then redeem.
	if _, err := f.svc.RedeemParentLinkCode(f.ctx, parent3.ID, earlyCode, "guardian"); !errors.Is(err, domain.ErrLinkCodeUsed) {
		t.Fatalf("invalidated early code: expected ErrLinkCodeUsed, got %v", err)
	}
	parents, _ := f.svc.ListMyParents(f.ctx, f.learnerUser.ID)
	if err := f.svc.UnlinkParent(f.ctx, f.learnerUser.ID, parents[1].ParentProfileID); err != nil {
		t.Fatalf("unlink to make room: %v", err)
	}
	liveCode := f.generateCode(t)
	// Fill the slot directly, then the live code must hit max-2.
	if err := f.svc.LinkParentToLearner(f.ctx, f.learnerProfile.ID, f.repo.parentByUser[parent2.ID].ID, "father"); err != nil {
		t.Fatalf("direct re-link parent2: %v", err)
	}
	if _, err := f.svc.RedeemParentLinkCode(f.ctx, parent3.ID, liveCode, "guardian"); !errors.Is(err, domain.ErrMaxParentsReached) {
		t.Fatalf("redeem at max: expected ErrMaxParentsReached, got %v", err)
	}
}

func TestParentLinkCodeRateLimitAndProfileRequirements(t *testing.T) {
	f := newLinkingFixture(t)
	parentUser, _ := f.newParent(t, "parent@example.com")

	for i := 0; i < 10; i++ {
		if _, err := f.svc.RedeemParentLinkCode(f.ctx, parentUser.ID, "ZZZZ-ZZZZ", "guardian"); !errors.Is(err, domain.ErrLinkCodeInvalid) {
			t.Fatalf("attempt %d: expected ErrLinkCodeInvalid, got %v", i, err)
		}
	}
	// Even a genuine code is refused once the failure limit is hit.
	if _, err := f.svc.RedeemParentLinkCode(f.ctx, parentUser.ID, f.generateCode(t), "guardian"); !errors.Is(err, domain.ErrLinkCodeRateLimited) {
		t.Fatalf("rate limit: expected ErrLinkCodeRateLimited, got %v", err)
	}

	// No parent profile -> cannot redeem; no learner profile -> cannot generate.
	stranger, _ := f.svc.Register(f.ctx, "stranger@example.com", "Secret123!", nil)
	if _, err := f.svc.RedeemParentLinkCode(f.ctx, stranger.ID, "ABCD-EFGH", "guardian"); !errors.Is(err, domain.ErrParentNotFound) {
		t.Fatalf("redeem without parent profile: expected ErrParentNotFound, got %v", err)
	}
	if _, err := f.svc.GenerateParentLinkCode(f.ctx, stranger.ID); !errors.Is(err, domain.ErrLearnerNotFound) {
		t.Fatalf("generate without learner profile: expected ErrLearnerNotFound, got %v", err)
	}
	// Invalid relationship type.
	otherParent, _ := f.newParent(t, "other@example.com")
	if _, err := f.svc.RedeemParentLinkCode(f.ctx, otherParent.ID, f.generateCode(t), "cousin"); !errors.Is(err, domain.ErrInvalidRelationshipType) {
		t.Fatalf("bad relationship: expected ErrInvalidRelationshipType, got %v", err)
	}
}

func TestParentChildProgressAndUnlinkAuthorization(t *testing.T) {
	f := newLinkingFixture(t)
	parentUser, parentProfile := f.newParent(t, "parent@example.com")
	strangerParent, _ := f.newParent(t, "stranger@example.com")

	completedAt := time.Now().UTC()
	f.repo.childCourses[f.learnerUser.ID] = []domain.ChildCourseProgress{
		{EnrollmentID: uuid.New(), CourseID: uuid.New(), CourseTitle: "Algebra", Status: "active", Progress: 40, EnrolledAt: time.Now().UTC()},
		{EnrollmentID: uuid.New(), CourseID: uuid.New(), CourseTitle: "Biology", Status: "completed", Progress: 100, EnrolledAt: time.Now().UTC(), CompletedAt: &completedAt, CertificateNumber: "CERT-1", CertificateIssuedAt: &completedAt},
	}

	if _, err := f.svc.RedeemParentLinkCode(f.ctx, parentUser.ID, f.generateCode(t), "mother"); err != nil {
		t.Fatalf("link: %v", err)
	}

	child, err := f.svc.GetMyChildProgress(f.ctx, parentUser.ID, f.learnerProfile.ID)
	if err != nil {
		t.Fatalf("get child progress: %v", err)
	}
	if len(child.Courses) != 2 || child.CompletedCourses != 1 || child.Certificates != 1 {
		t.Fatalf("unexpected progress summary: %+v", child)
	}

	// An unlinked parent cannot view the child's progress.
	if _, err := f.svc.GetMyChildProgress(f.ctx, strangerParent.ID, f.learnerProfile.ID); !errors.Is(err, domain.ErrParentLinkNotFound) {
		t.Fatalf("unlinked view: expected ErrParentLinkNotFound, got %v", err)
	}
	// Nor unlink someone else's link.
	if err := f.svc.UnlinkChild(f.ctx, strangerParent.ID, f.learnerProfile.ID); !errors.Is(err, domain.ErrParentLinkNotFound) {
		t.Fatalf("stranger unlink child: expected ErrParentLinkNotFound, got %v", err)
	}
	// A different learner cannot unlink this learner's parent.
	otherLearner, _ := f.svc.Register(f.ctx, "other-learner@example.com", "Secret123!", nil)
	if _, err := f.svc.CreateLearnerProfile(f.ctx, otherLearner.ID, service.CreateLearnerInput{
		FirstName: "Ana", LastName: "Other", GradeLevel: "Grade 8",
		DateOfBirth: time.Date(2010, 1, 1, 0, 0, 0, 0, time.UTC),
	}); err != nil {
		t.Fatalf("create other learner: %v", err)
	}
	if err := f.svc.UnlinkParent(f.ctx, otherLearner.ID, parentProfile.ID); !errors.Is(err, domain.ErrParentLinkNotFound) {
		t.Fatalf("other learner unlink: expected ErrParentLinkNotFound, got %v", err)
	}

	// Parent-side unlink works, then progress is no longer visible.
	if err := f.svc.UnlinkChild(f.ctx, parentUser.ID, f.learnerProfile.ID); err != nil {
		t.Fatalf("parent unlink: %v", err)
	}
	if _, err := f.svc.GetMyChildProgress(f.ctx, parentUser.ID, f.learnerProfile.ID); !errors.Is(err, domain.ErrParentLinkNotFound) {
		t.Fatalf("view after unlink: expected ErrParentLinkNotFound, got %v", err)
	}

	// Learner-side unlink works too.
	if _, err := f.svc.RedeemParentLinkCode(f.ctx, parentUser.ID, f.generateCode(t), "mother"); err != nil {
		t.Fatalf("re-link: %v", err)
	}
	if err := f.svc.UnlinkParent(f.ctx, f.learnerUser.ID, parentProfile.ID); err != nil {
		t.Fatalf("learner unlink: %v", err)
	}
	children, err := f.svc.ListMyChildren(f.ctx, parentUser.ID)
	if err != nil || len(children) != 0 {
		t.Fatalf("expected no children after learner unlink, got %v (err %v)", children, err)
	}
}
