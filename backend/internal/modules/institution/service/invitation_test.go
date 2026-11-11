package service_test

import (
	"context"
	"strings"
	"testing"
	"time"

	authDomain "github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	authRepo "github.com/adadiko-org/NEXT/backend/internal/modules/auth/repository"
	"github.com/adadiko-org/NEXT/backend/internal/modules/institution/domain"
	instRepo "github.com/adadiko-org/NEXT/backend/internal/modules/institution/repository"
	instService "github.com/adadiko-org/NEXT/backend/internal/modules/institution/service"
	notifRepo "github.com/adadiko-org/NEXT/backend/internal/modules/notification/repository"
	"github.com/google/uuid"
)

type mockInvitationMailer struct {
	sent []struct {
		ToEmail         string
		InstitutionName string
		InviterName     string
		RoleName        string
		AcceptURL       string
		ExpiresAt       time.Time
	}
}

func (m *mockInvitationMailer) SendVerificationEmail(ctx context.Context, toEmail, token, code string) error {
	return nil
}

func (m *mockInvitationMailer) SendInvitationEmail(ctx context.Context, toEmail, institutionName, inviterName, roleName, acceptURL string, expiresAt time.Time) error {
	m.sent = append(m.sent, struct {
		ToEmail         string
		InstitutionName string
		InviterName     string
		RoleName        string
		AcceptURL       string
		ExpiresAt       time.Time
	}{
		ToEmail:         toEmail,
		InstitutionName: institutionName,
		InviterName:     inviterName,
		RoleName:        roleName,
		AcceptURL:       acceptURL,
		ExpiresAt:       expiresAt,
	})
	return nil
}

func TestInstitutionEducatorInvitation_All18Requirements(t *testing.T) {
	db := setupRealDB(t)
	ctx := context.Background()

	repository := instRepo.NewGormInstitutionRepository(db)
	notificationRepository := notifRepo.NewGormNotificationRepository(db)
	svc := instService.NewService(repository, notificationRepository)

	mailer := &mockInvitationMailer{}
	svc.SetMailer(mailer)
	svc.SetAppURL("http://localhost:3000")

	aRepo := authRepo.NewGormAuthRepository(db)
	svc.SetUserRepo(aRepo)
	svc.SetProfileRepo(aRepo)

	// Helper to create test user
	createTestUser := func(email string) *authDomain.User {
		u := &authDomain.User{
			ID:            uuid.New(),
			Email:         email,
			PasswordHash:  "hashed_pwd_12345",
			EmailVerified: true,
		}
		if err := db.WithContext(ctx).Create(u).Error; err != nil {
			t.Fatalf("failed to create test user %s: %v", email, err)
		}
		return u
	}

	// 1. Create Institution Admin User & Profile
	adminUserA := createTestUser("admin-a-" + uuid.New().String()[:8] + "@adadiko.test")
	defer db.WithContext(ctx).Delete(adminUserA)

	repProfileA := &authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: adminUserA.ID,
	}
	_ = db.WithContext(ctx).Create(repProfileA)
	defer db.WithContext(ctx).Delete(repProfileA)

	// Register Institution A
	instInputA := instService.RegisterInstitutionInput{
		Name:            "Institution Alpha",
		InstitutionType: "university",
		ContactEmail:    "alpha@adadiko.test",
		ContactPhone:    "+251911000111",
		Region:          "Addis Ababa",
		City:            "Addis Ababa",
		Address:         "Campus A",
	}
	instA, err := svc.RegisterInstitution(ctx, adminUserA.ID, instInputA)
	if err != nil {
		t.Fatalf("failed to register Institution A: %v", err)
	}
	defer db.WithContext(ctx).Delete(instA)

	// Register Institution B for cross-tenant tests
	adminUserB := createTestUser("admin-b-" + uuid.New().String()[:8] + "@adadiko.test")
	defer db.WithContext(ctx).Delete(adminUserB)

	repProfileB := &authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: adminUserB.ID,
	}
	_ = db.WithContext(ctx).Create(repProfileB)
	defer db.WithContext(ctx).Delete(repProfileB)

	instInputB := instService.RegisterInstitutionInput{
		Name:            "Institution Beta",
		InstitutionType: "college",
		ContactEmail:    "beta@adadiko.test",
		ContactPhone:    "+251911000222",
		Region:          "Addis Ababa",
		City:            "Addis Ababa",
		Address:         "Campus B",
	}
	instB, err := svc.RegisterInstitution(ctx, adminUserB.ID, instInputB)
	if err != nil {
		t.Fatalf("failed to register Institution B: %v", err)
	}
	defer db.WithContext(ctx).Delete(instB)

	educatorEmail := "educator-invited-" + uuid.New().String()[:8] + "@adadiko.test"

	// Requirement 1: An authorized institution administrator can invite an educator.
	// Requirement 2: The invitation email is generated and sent through the existing email service.
	t.Run("Req 1 & 2: Authorized admin can invite educator and email is sent", func(t *testing.T) {
		inv, rawToken, err := svc.InviteEducator(ctx, adminUserA.ID, instA.ID, instService.InviteEducatorInput{
			Email:          educatorEmail,
			MembershipType: "employee",
		})
		if err != nil {
			t.Fatalf("unexpected error inviting educator: %v", err)
		}
		if inv == nil || rawToken == "" {
			t.Fatalf("expected invitation and raw token to be non-empty")
		}
		if inv.Status != domain.InvitationStatusPending {
			t.Fatalf("expected status %s, got %s", domain.InvitationStatusPending, inv.Status)
		}
		if inv.Role == nil || inv.Role.Slug != domain.InstitutionRoleEducatorSlug {
			t.Fatalf("expected assigned role to be default educator role, got %v", inv.Role)
		}

		// Verify email was sent
		if len(mailer.sent) == 0 {
			t.Fatalf("expected invitation email to be sent")
		}
		lastEmail := mailer.sent[len(mailer.sent)-1]
		if lastEmail.ToEmail != strings.ToLower(educatorEmail) {
			t.Fatalf("expected email recipient %s, got %s", educatorEmail, lastEmail.ToEmail)
		}
		if !strings.Contains(lastEmail.AcceptURL, rawToken) {
			t.Fatalf("expected email accept URL to contain raw token")
		}
	})

	// Requirement 3: An unauthorized user cannot invite educators.
	t.Run("Req 3: Unauthorized user cannot invite educators", func(t *testing.T) {
		randomUser := createTestUser("random-" + uuid.New().String()[:8] + "@adadiko.test")
		defer db.WithContext(ctx).Delete(randomUser)

		_, _, err := svc.InviteEducator(ctx, randomUser.ID, instA.ID, instService.InviteEducatorInput{
			Email: "test-random@adadiko.test",
		})
		if err == nil || err != domain.ErrUnauthorizedToInvite {
			t.Fatalf("expected ErrUnauthorizedToInvite, got %v", err)
		}
	})

	// Requirement 4: A user cannot invite educators to another institution.
	t.Run("Req 4: User cannot invite educators to another institution", func(t *testing.T) {
		// adminUserB has rights in instB, NOT instA
		_, _, err := svc.InviteEducator(ctx, adminUserB.ID, instA.ID, instService.InviteEducatorInput{
			Email: "test-crosstenant@adadiko.test",
		})
		if err == nil || err != domain.ErrUnauthorizedToInvite {
			t.Fatalf("expected ErrUnauthorizedToInvite when admin B invites to inst A, got %v", err)
		}
	})

	// Requirement 5: Duplicate active invitations are prevented.
	t.Run("Req 5: Prevent duplicate active invitations for same institution & email", func(t *testing.T) {
		_, _, err := svc.InviteEducator(ctx, adminUserA.ID, instA.ID, instService.InviteEducatorInput{
			Email: educatorEmail, // Already pending from Req 1
		})
		if err == nil || err != domain.ErrDuplicateActiveInvitation {
			t.Fatalf("expected ErrDuplicateActiveInvitation, got %v", err)
		}
	})

	// Requirement 6: An existing institution member cannot be added through a duplicate invitation.
	t.Run("Req 6: Existing active member cannot be invited", func(t *testing.T) {
		// adminUserA is already an active member of instA
		_, _, err := svc.InviteEducator(ctx, adminUserA.ID, instA.ID, instService.InviteEducatorInput{
			Email: adminUserA.Email,
		})
		if err == nil || err != domain.ErrMemberAlreadyExists {
			t.Fatalf("expected ErrMemberAlreadyExists, got %v", err)
		}
	})

	var existingEducatorUser *authDomain.User

	// Requirement 7: An existing account can accept an invitation.
	// Requirement 13: Membership and role assignment are created correctly.
	t.Run("Req 7 & 13: Existing account can accept invitation and role is assigned", func(t *testing.T) {
		existingEducatorUser = createTestUser(educatorEmail)
		defer db.WithContext(ctx).Delete(existingEducatorUser)

		// Fetch the active invitation created in Req 1
		inv, err := repository.GetActiveInvitationByEmail(ctx, instA.ID, educatorEmail)
		if err != nil || inv == nil {
			t.Fatalf("active invitation not found: %v", err)
		}

		// Validate raw token from email
		rawToken := mailer.sent[len(mailer.sent)-1].AcceptURL
		parts := strings.Split(rawToken, "token=")
		tokenVal := parts[len(parts)-1]

		valData, err := svc.ValidateInvitation(ctx, tokenVal)
		if err != nil {
			t.Fatalf("failed to validate invitation token: %v", err)
		}
		if valData.Email != strings.ToLower(educatorEmail) {
			t.Fatalf("validation email mismatch: want %s, got %s", educatorEmail, valData.Email)
		}

		// Accept invitation
		mem, err := svc.AcceptInvitation(ctx, existingEducatorUser.ID, tokenVal)
		if err != nil {
			t.Fatalf("failed to accept invitation: %v", err)
		}
		if mem.Status != domain.MembershipStatusActive {
			t.Fatalf("expected active membership, got %s", mem.Status)
		}
		if mem.InstitutionID != instA.ID {
			t.Fatalf("expected institution %s, got %s", instA.ID, mem.InstitutionID)
		}

		// Verify role assignment in DB
		roles, err := repository.GetMemberRoles(ctx, instA.ID, existingEducatorUser.ID)
		if err != nil {
			t.Fatalf("failed to get member roles: %v", err)
		}
		foundEducatorRole := false
		for _, r := range roles {
			if r == domain.InstitutionRoleEducatorSlug {
				foundEducatorRole = true
			}
		}
		if !foundEducatorRole {
			t.Fatalf("expected user to have institution_educator role, got %v", roles)
		}
	})

	// Requirement 12: Accepted invitations cannot be reused.
	t.Run("Req 12: Accepted invitation cannot be accepted a second time", func(t *testing.T) {
		rawToken := mailer.sent[len(mailer.sent)-1].AcceptURL
		tokenVal := strings.Split(rawToken, "token=")[1]

		_, err := svc.AcceptInvitation(ctx, existingEducatorUser.ID, tokenVal)
		if err == nil || err != domain.ErrInvitationAlreadyAccepted {
			t.Fatalf("expected ErrInvitationAlreadyAccepted, got %v", err)
		}
	})

	// Requirement 8: A new user can register and then accept an invitation.
	t.Run("Req 8: New user registers and accepts invitation", func(t *testing.T) {
		newEducatorEmail := "new-registered-" + uuid.New().String()[:8] + "@adadiko.test"
		inv, rawToken, err := svc.InviteEducator(ctx, adminUserA.ID, instA.ID, instService.InviteEducatorInput{
			Email:          newEducatorEmail,
			MembershipType: "contractor",
		})
		if err != nil {
			t.Fatalf("failed to invite new educator: %v", err)
		}
		if inv == nil {
			t.Fatalf("expected invitation")
		}

		// Simulate new user registration
		newUser := createTestUser(newEducatorEmail)
		defer db.WithContext(ctx).Delete(newUser)

		mem, err := svc.AcceptInvitation(ctx, newUser.ID, rawToken)
		if err != nil {
			t.Fatalf("new registered user failed to accept invitation: %v", err)
		}
		if mem.MembershipType != "contractor" {
			t.Fatalf("expected membership type contractor, got %s", mem.MembershipType)
		}
	})

	// Requirement 9: An account with a different email cannot accept the invitation.
	t.Run("Req 9: Different email cannot accept invitation", func(t *testing.T) {
		targetEmail := "target-" + uuid.New().String()[:8] + "@adadiko.test"
		_, rawToken, err := svc.InviteEducator(ctx, adminUserA.ID, instA.ID, instService.InviteEducatorInput{
			Email: targetEmail,
		})
		if err != nil {
			t.Fatalf("failed to invite: %v", err)
		}

		// Another user tries to accept
		imposterUser := createTestUser("imposter-" + uuid.New().String()[:8] + "@adadiko.test")
		defer db.WithContext(ctx).Delete(imposterUser)

		_, err = svc.AcceptInvitation(ctx, imposterUser.ID, rawToken)
		if err == nil || err != domain.ErrInvitationEmailMismatch {
			t.Fatalf("expected ErrInvitationEmailMismatch, got %v", err)
		}
	})

	// Requirement 10: Expired invitations cannot be accepted.
	t.Run("Req 10: Expired invitations cannot be accepted", func(t *testing.T) {
		expiredEmail := "expired-" + uuid.New().String()[:8] + "@adadiko.test"
		inv, rawToken, err := svc.InviteEducator(ctx, adminUserA.ID, instA.ID, instService.InviteEducatorInput{
			Email: expiredEmail,
		})
		if err != nil {
			t.Fatalf("failed to invite: %v", err)
		}

		// Artificially expire the invitation in DB
		past := time.Now().UTC().Add(-2 * time.Hour)
		_ = db.WithContext(ctx).Model(&domain.InstitutionEducatorInvitation{}).Where("id = ?", inv.ID).Updates(map[string]interface{}{
			"expires_at": past,
			"status":     domain.InvitationStatusExpired,
		}).Error

		expiredUser := createTestUser(expiredEmail)
		defer db.WithContext(ctx).Delete(expiredUser)

		_, err = svc.AcceptInvitation(ctx, expiredUser.ID, rawToken)
		if err == nil || err != domain.ErrInvitationExpired {
			t.Fatalf("expected ErrInvitationExpired, got %v", err)
		}
	})

	// Requirement 11 & 16: Revoked invitations cannot be accepted; revoking prevents acceptance.
	t.Run("Req 11 & 16: Revoked invitation prevents acceptance", func(t *testing.T) {
		revokedEmail := "revoked-" + uuid.New().String()[:8] + "@adadiko.test"
		inv, rawToken, err := svc.InviteEducator(ctx, adminUserA.ID, instA.ID, instService.InviteEducatorInput{
			Email: revokedEmail,
		})
		if err != nil {
			t.Fatalf("failed to invite: %v", err)
		}

		// Revoke invitation
		err = svc.RevokeInvitation(ctx, adminUserA.ID, instA.ID, inv.ID)
		if err != nil {
			t.Fatalf("failed to revoke invitation: %v", err)
		}

		revokedUser := createTestUser(revokedEmail)
		defer db.WithContext(ctx).Delete(revokedUser)

		_, err = svc.AcceptInvitation(ctx, revokedUser.ID, rawToken)
		if err == nil || err != domain.ErrInvitationRevoked {
			t.Fatalf("expected ErrInvitationRevoked, got %v", err)
		}
	})

	// Requirement 14: Invitation acceptance does not create duplicate memberships.
	t.Run("Req 14: Acceptance does not duplicate memberships", func(t *testing.T) {
		multiEmail := "multi-" + uuid.New().String()[:8] + "@adadiko.test"
		_, rawToken, err := svc.InviteEducator(ctx, adminUserA.ID, instA.ID, instService.InviteEducatorInput{
			Email: multiEmail,
		})
		if err != nil {
			t.Fatalf("failed to invite: %v", err)
		}

		multiUser := createTestUser(multiEmail)
		defer db.WithContext(ctx).Delete(multiUser)

		_, err = svc.AcceptInvitation(ctx, multiUser.ID, rawToken)
		if err != nil {
			t.Fatalf("failed first acceptance: %v", err)
		}

		// Count memberships in DB for this user in this institution
		var count int64
		_ = db.WithContext(ctx).Model(&domain.EducatorInstitutionMembership{}).
			Where("institution_id = ? AND user_id = ?", instA.ID, multiUser.ID).Count(&count).Error
		if count != 1 {
			t.Fatalf("expected exactly 1 membership record, got %d", count)
		}
	})

	// Requirement 15: Resending invalidates previous token.
	t.Run("Req 15: Resend invalidates old token and issues fresh valid token", func(t *testing.T) {
		resendEmail := "resend-" + uuid.New().String()[:8] + "@adadiko.test"
		inv, oldToken, err := svc.InviteEducator(ctx, adminUserA.ID, instA.ID, instService.InviteEducatorInput{
			Email: resendEmail,
		})
		if err != nil {
			t.Fatalf("failed to invite: %v", err)
		}

		// Resend invitation
		invResent, newToken, err := svc.ResendInvitation(ctx, adminUserA.ID, instA.ID, inv.ID)
		if err != nil {
			t.Fatalf("failed to resend invitation: %v", err)
		}
		if newToken == oldToken {
			t.Fatalf("expected new token to differ from old token")
		}
		if invResent.TokenHash == inv.TokenHash {
			t.Fatalf("expected token hash to change on resend")
		}

		resendUser := createTestUser(resendEmail)
		defer db.WithContext(ctx).Delete(resendUser)

		// Old token must fail
		_, err = svc.AcceptInvitation(ctx, resendUser.ID, oldToken)
		if err == nil || err != domain.ErrInvitationNotFound {
			t.Fatalf("expected old token to fail with ErrInvitationNotFound, got %v", err)
		}

		// New token must succeed
		_, err = svc.AcceptInvitation(ctx, resendUser.ID, newToken)
		if err != nil {
			t.Fatalf("expected new token to succeed, got %v", err)
		}
	})

	// Requirement 17: An educator cannot obtain platform administrator permissions or institution representative role through an invitation.
	t.Run("Req 17: Educator cannot obtain institution_representative role", func(t *testing.T) {
		repRole, err := repository.GetRolesByInstitutionID(ctx, instA.ID)
		if err != nil {
			t.Fatalf("failed to get roles: %v", err)
		}
		var repRoleID uuid.UUID
		for _, r := range repRole {
			if r.Slug == domain.InstitutionRoleRepresentativeSlug {
				repRoleID = r.ID
				break
			}
		}

		_, _, err = svc.InviteEducator(ctx, adminUserA.ID, instA.ID, instService.InviteEducatorInput{
			Email:  "rep-attempt@adadiko.test",
			RoleID: &repRoleID,
		})
		if err == nil || err != domain.ErrCannotInviteAsRepresentative {
			t.Fatalf("expected ErrCannotInviteAsRepresentative, got %v", err)
		}
	})

	// Requirement 18: Institution data isolation is enforced.
	t.Run("Req 18: Institution data isolation is enforced", func(t *testing.T) {
		// Try using a role belonging to Institution B inside Institution A
		rolesB, err := repository.GetRolesByInstitutionID(ctx, instB.ID)
		if err != nil || len(rolesB) == 0 {
			t.Fatalf("failed to get roles for inst B: %v", err)
		}

		_, _, err = svc.InviteEducator(ctx, adminUserA.ID, instA.ID, instService.InviteEducatorInput{
			Email:  "isolation-test@adadiko.test",
			RoleID: &rolesB[0].ID, // Role belongs to Inst B
		})
		if err == nil || err != domain.ErrInstitutionRoleNotFound {
			t.Fatalf("expected ErrInstitutionRoleNotFound when using foreign role, got %v", err)
		}
	})
}
