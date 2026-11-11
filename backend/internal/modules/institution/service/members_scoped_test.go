package service_test

import (
	"context"
	"fmt"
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

func TestInstitutionMemberScoping_All10Requirements(t *testing.T) {
	db := setupRealDB(t)
	ctx := context.Background()

	repository := instRepo.NewGormInstitutionRepository(db)
	notificationRepository := notifRepo.NewGormNotificationRepository(db)
	svc := instService.NewService(repository, notificationRepository)

	mailer := &mockInvitationMailer{}
	svc.SetMailer(mailer)
	aRepo := authRepo.NewGormAuthRepository(db)
	svc.SetUserRepo(aRepo)
	svc.SetProfileRepo(aRepo)
	svc.SetAppURL("http://localhost:3000")

	// =========================================================================
	// Setup 2 Institutions: Institution A and Institution B
	// =========================================================================
	ts := time.Now().UnixNano()
	adminAUser := &authDomain.User{
		ID:            uuid.New(),
		Email:         fmt.Sprintf("admin-a-%d@inst.com", ts),
		PasswordHash:  "hashed",
		EmailVerified: true,
	}
	if err := db.Create(adminAUser).Error; err != nil {
		t.Fatalf("Failed to create admin A: %v", err)
	}
	defer db.Delete(adminAUser)

	repProfileA := &authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: adminAUser.ID,
	}
	if err := db.Create(repProfileA).Error; err != nil {
		t.Fatalf("Failed to create rep profile A: %v", err)
	}
	defer db.Delete(repProfileA)

	instInputA := instService.RegisterInstitutionInput{
		Name:            fmt.Sprintf("Institution A %d", ts),
		InstitutionType: "university",
		ContactEmail:    fmt.Sprintf("contact-a-%d@inst.com", ts),
		ContactPhone:    "+251911000111",
		Region:          "Addis Ababa",
		City:            "Addis Ababa",
		Address:         "Campus A",
	}
	instA, err := svc.RegisterInstitution(ctx, adminAUser.ID, instInputA)
	if err != nil {
		t.Fatalf("Failed to register Institution A: %v", err)
	}
	defer db.Delete(instA)

	adminBUser := &authDomain.User{
		ID:            uuid.New(),
		Email:         fmt.Sprintf("admin-b-%d@inst.com", ts),
		PasswordHash:  "hashed",
		EmailVerified: true,
	}
	if err := db.Create(adminBUser).Error; err != nil {
		t.Fatalf("Failed to create admin B: %v", err)
	}
	defer db.Delete(adminBUser)

	repProfileB := &authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: adminBUser.ID,
	}
	if err := db.Create(repProfileB).Error; err != nil {
		t.Fatalf("Failed to create rep profile B: %v", err)
	}
	defer db.Delete(repProfileB)

	instInputB := instService.RegisterInstitutionInput{
		Name:            fmt.Sprintf("Institution B %d", ts),
		InstitutionType: "university",
		ContactEmail:    fmt.Sprintf("contact-b-%d@inst.com", ts),
		ContactPhone:    "+251911000222",
		Region:          "Addis Ababa",
		City:            "Addis Ababa",
		Address:         "Campus B",
	}
	instB, err := svc.RegisterInstitution(ctx, adminBUser.ID, instInputB)
	if err != nil {
		t.Fatalf("Failed to register Institution B: %v", err)
	}
	defer db.Delete(instB)

	// Create users:
	// - Educator A: Member ONLY of Institution A
	// - Educator B: Member ONLY of Institution B
	// - Educator Dual: Member of BOTH Institution A and Institution B
	educatorAUser := &authDomain.User{
		Email:         fmt.Sprintf("educator-a-%d@school.com", ts),
		PasswordHash:  "hashed",
		EmailVerified: true,
	}
	db.Create(educatorAUser)
	educatorAProf := &authDomain.EducatorProfile{
		UserID:      educatorAUser.ID,
		DisplayName: "Dr. Educator Alpha",
		Headline:    "Computer Science Dept",
	}
	db.Create(educatorAProf)

	educatorBUser := &authDomain.User{
		Email:         fmt.Sprintf("educator-b-%d@school.com", ts),
		PasswordHash:  "hashed",
		EmailVerified: true,
	}
	db.Create(educatorBUser)
	educatorBProf := &authDomain.EducatorProfile{
		UserID:      educatorBUser.ID,
		DisplayName: "Prof. Educator Beta",
		Headline:    "Physics Dept",
	}
	db.Create(educatorBProf)

	educatorDualUser := &authDomain.User{
		Email:         fmt.Sprintf("educator-dual-%d@school.com", ts),
		PasswordHash:  "hashed",
		EmailVerified: true,
	}
	db.Create(educatorDualUser)
	educatorDualProf := &authDomain.EducatorProfile{
		UserID:      educatorDualUser.ID,
		DisplayName: "Dr. Dual Member",
		Headline:    "Joint STEM Faculty",
	}
	db.Create(educatorDualProf)

	// Fetch roles
	rolesA, _ := svc.GetInstitutionRoles(ctx, adminAUser.ID, instA.ID)
	var educatorRoleA uuid.UUID
	for _, r := range rolesA {
		if r.Slug == domain.InstitutionRoleEducatorSlug {
			educatorRoleA = r.ID
		}
	}
	rolesB, _ := svc.GetInstitutionRoles(ctx, adminBUser.ID, instB.ID)
	var educatorRoleB uuid.UUID
	for _, r := range rolesB {
		if r.Slug == domain.InstitutionRoleEducatorSlug {
			educatorRoleB = r.ID
		}
	}

	// 1. Add Educator A to Institution A via Invitation & Acceptance
	invA, rawTokenA, err := svc.InviteEducator(ctx, adminAUser.ID, instA.ID, instService.InviteEducatorInput{
		Email:          educatorAUser.Email,
		MembershipType: "employee",
		RoleID:         &educatorRoleA,
	})
	if err != nil {
		t.Fatalf("Failed to invite Educator A: %v", err)
	}

	// 2. Add Educator B to Institution B via Invitation & Acceptance
	_, rawTokenB, err := svc.InviteEducator(ctx, adminBUser.ID, instB.ID, instService.InviteEducatorInput{
		Email:          educatorBUser.Email,
		MembershipType: "employee",
		RoleID:         &educatorRoleB,
	})
	if err != nil {
		t.Fatalf("Failed to invite Educator B: %v", err)
	}

	// 3. Add Educator Dual to BOTH Institution A and Institution B
	_, rawTokenDualA, err := svc.InviteEducator(ctx, adminAUser.ID, instA.ID, instService.InviteEducatorInput{
		Email:          educatorDualUser.Email,
		MembershipType: "employee",
		RoleID:         &educatorRoleA,
	})
	if err != nil {
		t.Fatalf("Failed to invite Educator Dual to A: %v", err)
	}
	_, rawTokenDualB, err := svc.InviteEducator(ctx, adminBUser.ID, instB.ID, instService.InviteEducatorInput{
		Email:          educatorDualUser.Email,
		MembershipType: "contractor",
		RoleID:         &educatorRoleB,
	})
	if err != nil {
		t.Fatalf("Failed to invite Educator Dual to B: %v", err)
	}

	// =========================================================================
	// Req 6: Pending invitations do not appear as active members
	// =========================================================================
	t.Run("Req 6: Pending invitations do not appear as active members", func(t *testing.T) {
		membersA, _, err := svc.ListMembers(ctx, adminAUser.ID, instA.ID, domain.InstitutionMemberFilter{
			Status: "active",
		})
		if err != nil {
			t.Fatalf("Unexpected error listing members: %v", err)
		}
		for _, m := range membersA {
			if m.Email == educatorAUser.Email {
				t.Fatalf("Pending invited educator %s should NOT appear as active member", educatorAUser.Email)
			}
		}
	})

	// Accept invitations
	if _, err := svc.AcceptInvitation(ctx, educatorAUser.ID, rawTokenA); err != nil {
		t.Fatalf("Failed to accept invitation for Educator A: %v", err)
	}
	if _, err := svc.AcceptInvitation(ctx, educatorBUser.ID, rawTokenB); err != nil {
		t.Fatalf("Failed to accept invitation for Educator B: %v", err)
	}
	if _, err := svc.AcceptInvitation(ctx, educatorDualUser.ID, rawTokenDualA); err != nil {
		t.Fatalf("Failed to accept invitation for Educator Dual at A: %v", err)
	}
	if _, err := svc.AcceptInvitation(ctx, educatorDualUser.ID, rawTokenDualB); err != nil {
		t.Fatalf("Failed to accept invitation for Educator Dual at B: %v", err)
	}

	// =========================================================================
	// Req 1: Institution A sees only its own employees
	// =========================================================================
	t.Run("Req 1: Institution A sees only its own employees", func(t *testing.T) {
		members, _, err := svc.ListMembers(ctx, adminAUser.ID, instA.ID, domain.InstitutionMemberFilter{
			Type: "employee",
		})
		if err != nil {
			t.Fatalf("Failed to list employees for A: %v", err)
		}

		emails := make(map[string]bool)
		for _, m := range members {
			emails[m.Email] = true
			if m.InstitutionID != instA.ID {
				t.Errorf("Cross-tenant contamination! Member %s has inst ID %s, expected %s", m.Email, m.InstitutionID, instA.ID)
			}
		}

		// Admin A and Educator A and Educator Dual should be present
		if !emails[adminAUser.Email] {
			t.Errorf("Expected Admin A (%s) in employees of A", adminAUser.Email)
		}
		if !emails[educatorAUser.Email] {
			t.Errorf("Expected Educator A (%s) in employees of A", educatorAUser.Email)
		}
		if !emails[educatorDualUser.Email] {
			t.Errorf("Expected Educator Dual (%s) in employees of A", educatorDualUser.Email)
		}

		// Educator B MUST NOT be in Institution A
		if emails[educatorBUser.Email] {
			t.Errorf("Violation: Educator B (%s) found in Institution A's employees!", educatorBUser.Email)
		}
	})

	// =========================================================================
	// Req 2: Institution A sees only its own educators
	// =========================================================================
	t.Run("Req 2: Institution A sees only its own educators", func(t *testing.T) {
		educators, _, err := svc.ListMembers(ctx, adminAUser.ID, instA.ID, domain.InstitutionMemberFilter{
			Type: "educator",
		})
		if err != nil {
			t.Fatalf("Failed to list educators for A: %v", err)
		}

		emails := make(map[string]bool)
		for _, ed := range educators {
			emails[ed.Email] = true
			if ed.InstitutionID != instA.ID {
				t.Errorf("Cross-tenant contamination in educators: %s", ed.InstitutionID)
			}
		}

		if !emails[educatorAUser.Email] {
			t.Errorf("Expected Educator A in educators of A")
		}
		if emails[educatorBUser.Email] {
			t.Errorf("Violation: Educator B from Inst B found in Inst A's educator list!")
		}
	})

	// =========================================================================
	// Req 3: Institution B sees only its own members
	// =========================================================================
	t.Run("Req 3: Institution B sees only its own members", func(t *testing.T) {
		membersB, _, err := svc.ListMembers(ctx, adminBUser.ID, instB.ID, domain.InstitutionMemberFilter{
			Status: "active",
		})
		if err != nil {
			t.Fatalf("Failed to list members for B: %v", err)
		}

		emailsB := make(map[string]bool)
		for _, m := range membersB {
			emailsB[m.Email] = true
			if m.InstitutionID != instB.ID {
				t.Errorf("Cross-tenant contamination in Inst B: %s", m.InstitutionID)
			}
		}

		if !emailsB[adminBUser.Email] {
			t.Errorf("Expected Admin B in members of B")
		}
		if !emailsB[educatorBUser.Email] {
			t.Errorf("Expected Educator B in members of B")
		}
		if !emailsB[educatorDualUser.Email] {
			t.Errorf("Expected Educator Dual in members of B")
		}

		// Educator A MUST NOT appear in Institution B
		if emailsB[educatorAUser.Email] {
			t.Errorf("Violation: Educator A found in Institution B's members!")
		}
	})

	// =========================================================================
	// Req 4: Educator belonging to both institutions appears in both member lists
	// =========================================================================
	t.Run("Req 4: Educator belonging to both institutions appears in both member lists", func(t *testing.T) {
		membersA, _, _ := svc.ListMembers(ctx, adminAUser.ID, instA.ID, domain.InstitutionMemberFilter{})
		membersB, _, _ := svc.ListMembers(ctx, adminBUser.ID, instB.ID, domain.InstitutionMemberFilter{})

		foundInA := false
		for _, m := range membersA {
			if m.Email == educatorDualUser.Email {
				foundInA = true
				if m.InstitutionID != instA.ID {
					t.Errorf("Expected InstitutionID %s in A's list, got %s", instA.ID, m.InstitutionID)
				}
			}
		}

		foundInB := false
		for _, m := range membersB {
			if m.Email == educatorDualUser.Email {
				foundInB = true
				if m.InstitutionID != instB.ID {
					t.Errorf("Expected InstitutionID %s in B's list, got %s", instB.ID, m.InstitutionID)
				}
			}
		}

		if !foundInA {
			t.Errorf("Dual member %s not found in Institution A list", educatorDualUser.Email)
		}
		if !foundInB {
			t.Errorf("Dual member %s not found in Institution B list", educatorDualUser.Email)
		}
	})

	// =========================================================================
	// Req 5: User who belongs only to Institution B does not appear in Institution A
	// =========================================================================
	t.Run("Req 5: User who belongs only to Institution B does not appear in Institution A", func(t *testing.T) {
		membersA, _, _ := svc.ListMembers(ctx, adminAUser.ID, instA.ID, domain.InstitutionMemberFilter{
			Status: "all",
		})
		for _, m := range membersA {
			if m.Email == educatorBUser.Email {
				t.Fatalf("Violation: User belonging only to B (%s) appeared in A's member list!", educatorBUser.Email)
			}
		}
	})

	// =========================================================================
	// Req 7: Accepted invitation makes educator appear in correct institution sections
	// =========================================================================
	t.Run("Req 7: Accepted invitation makes educator appear in correct institution sections", func(t *testing.T) {
		// Educator A accepted invA; verify details
		membersA, _, _ := svc.ListMembers(ctx, adminAUser.ID, instA.ID, domain.InstitutionMemberFilter{
			Search: educatorAUser.Email,
		})
		if len(membersA) == 0 {
			t.Fatalf("Expected accepted educator %s to appear in Institution A", educatorAUser.Email)
		}
		ed := membersA[0]
		if ed.Email != educatorAUser.Email {
			t.Errorf("Expected email %s, got %s", educatorAUser.Email, ed.Email)
		}
		if ed.Status != "active" {
			t.Errorf("Expected status 'active', got %s", ed.Status)
		}
		if ed.JoinedAt == nil {
			t.Errorf("Expected JoinedAt to be recorded on acceptance")
		}
		if ed.PrimaryRole != "Educator" {
			t.Errorf("Expected PrimaryRole 'Educator', got %s", ed.PrimaryRole)
		}
	})

	// =========================================================================
	// Req 8: Suspended and revoked memberships are handled correctly
	// =========================================================================
	t.Run("Req 8: Suspended and revoked memberships are handled correctly", func(t *testing.T) {
		membersA, _, _ := svc.ListMembers(ctx, adminAUser.ID, instA.ID, domain.InstitutionMemberFilter{
			Search: educatorAUser.Email,
		})
		if len(membersA) == 0 {
			t.Fatalf("Could not find Educator A in institution A")
		}
		memberAID := membersA[0].ID

		// Suspend Educator A
		err := svc.UpdateMemberStatus(ctx, adminAUser.ID, instA.ID, memberAID, "suspended")
		if err != nil {
			t.Fatalf("Failed to suspend member: %v", err)
		}

		// 1. By default, active filter must NOT return suspended member
		activeMembers, _, err := svc.ListMembers(ctx, adminAUser.ID, instA.ID, domain.InstitutionMemberFilter{
			Status: "active",
		})
		if err != nil {
			t.Fatalf("Failed to list active members: %v", err)
		}
		for _, m := range activeMembers {
			if m.ID == memberAID {
				t.Fatalf("Suspended member %s must NOT appear in active members view", m.Email)
			}
		}

		// 2. Explicit filter for "suspended" MUST return Educator A
		suspendedMembers, _, err := svc.ListMembers(ctx, adminAUser.ID, instA.ID, domain.InstitutionMemberFilter{
			Status: "suspended",
		})
		if err != nil {
			t.Fatalf("Failed to list suspended members: %v", err)
		}
		foundSuspended := false
		for _, m := range suspendedMembers {
			if m.ID == memberAID {
				foundSuspended = true
				if m.Status != "suspended" {
					t.Errorf("Expected status 'suspended', got %s", m.Status)
				}
				if m.EndedAt == nil {
					t.Errorf("Expected EndedAt timestamp to be set upon suspension")
				}
			}
		}
		if !foundSuspended {
			t.Errorf("Suspended member not found when explicitly filtering by 'suspended'")
		}

		// 3. Reactivate Educator A
		err = svc.UpdateMemberStatus(ctx, adminAUser.ID, instA.ID, memberAID, "active")
		if err != nil {
			t.Fatalf("Failed to reactivate member: %v", err)
		}
		activeAgain, _, _ := svc.ListMembers(ctx, adminAUser.ID, instA.ID, domain.InstitutionMemberFilter{
			Status: "active",
		})
		foundReactivated := false
		for _, m := range activeAgain {
			if m.ID == memberAID {
				foundReactivated = true
				if m.EndedAt != nil {
					t.Errorf("EndedAt should be cleared when reactivated")
				}
			}
		}
		if !foundReactivated {
			t.Errorf("Reactivated member not found in active list")
		}
	})

	// =========================================================================
	// Req 9: Changing an institution ID in an API request cannot expose another institution's members
	// =========================================================================
	t.Run("Req 9: Changing an institution ID in an API request cannot expose another institution's members", func(t *testing.T) {
		// Admin A attempts to list members of Institution B
		_, _, err := svc.ListMembers(ctx, adminAUser.ID, instB.ID, domain.InstitutionMemberFilter{})
		if err == nil {
			t.Fatalf("Security failure: Admin A was allowed to access Institution B's members!")
		}
		if err != domain.ErrUnauthorizedInstitutionAccess {
			t.Errorf("Expected ErrUnauthorizedInstitutionAccess, got %v", err)
		}

		// Admin B attempts to list members of Institution A
		_, _, err = svc.ListMembers(ctx, adminBUser.ID, instA.ID, domain.InstitutionMemberFilter{})
		if err == nil {
			t.Fatalf("Security failure: Admin B was allowed to access Institution A's members!")
		}
		if err != domain.ErrUnauthorizedInstitutionAccess {
			t.Errorf("Expected ErrUnauthorizedInstitutionAccess, got %v", err)
		}

		// Random unassociated user attempts to list members
		randomUser := &authDomain.User{Email: fmt.Sprintf("random-%d@test.com", ts), PasswordHash: "h"}
		db.Create(randomUser)
		_, _, err = svc.ListMembers(ctx, randomUser.ID, instA.ID, domain.InstitutionMemberFilter{})
		if err != domain.ErrUnauthorizedInstitutionAccess {
			t.Errorf("Expected ErrUnauthorizedInstitutionAccess for random user, got %v", err)
		}
	})

	// =========================================================================
	// Req 10: Search, pagination, and filters remain institution-scoped
	// =========================================================================
	t.Run("Req 10: Search, pagination, and filters remain institution-scoped", func(t *testing.T) {
		// Search for Educator B's email while querying Institution A
		resultsA, totalA, err := svc.ListMembers(ctx, adminAUser.ID, instA.ID, domain.InstitutionMemberFilter{
			Search: educatorBUser.Email,
		})
		if err != nil {
			t.Fatalf("Search failed: %v", err)
		}
		if totalA != 0 || len(resultsA) != 0 {
			t.Fatalf("Security breach: Searching for Institution B member returned results in Institution A!")
		}

		// Search for Educator Dual in Institution A
		resultsDual, totalDual, err := svc.ListMembers(ctx, adminAUser.ID, instA.ID, domain.InstitutionMemberFilter{
			Search: "Dual",
		})
		if err != nil {
			t.Fatalf("Search for Dual in A failed: %v", err)
		}
		if totalDual != 1 || len(resultsDual) != 1 {
			t.Errorf("Expected 1 result for Dual search in A, got %d", totalDual)
		}
		if resultsDual[0].Email != educatorDualUser.Email {
			t.Errorf("Expected email %s, got %s", educatorDualUser.Email, resultsDual[0].Email)
		}

		// Pagination test
		paged, total, err := svc.ListMembers(ctx, adminAUser.ID, instA.ID, domain.InstitutionMemberFilter{
			Page:  1,
			Limit: 1,
		})
		if err != nil {
			t.Fatalf("Pagination failed: %v", err)
		}
		if len(paged) != 1 {
			t.Errorf("Expected page size 1, got %d", len(paged))
		}
		if total < 2 {
			t.Errorf("Expected total at least 2, got %d", total)
		}
	})

	_ = invA
}
