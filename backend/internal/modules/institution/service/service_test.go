package service_test

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"mime/multipart"
	"os"
	"strings"
	"testing"
	"time"

	authDomain "github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/institution/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/institution/service"
	"github.com/google/uuid"
)

type mockInstitutionRepo struct {
	reps           map[uuid.UUID]*authDomain.InstitutionRepresentativeProfile
	institutions   map[uuid.UUID]*domain.Institution
	profiles       map[uuid.UUID]*domain.InstitutionProfile
	slugs          map[string]*domain.Institution
	activeReqs     map[uuid.UUID]*domain.InstitutionVerificationRequest
	requestsByID   map[uuid.UUID]*domain.InstitutionVerificationRequest
	roles          map[string]bool
	instRoles      map[uuid.UUID]*domain.InstitutionRole
	permissions    map[string]bool
	members        map[uuid.UUID]*domain.InstitutionMember
	failProfile    bool
	failCreate     bool
	failSubmission bool
}

func newMockInstitutionRepo() *mockInstitutionRepo {
	return &mockInstitutionRepo{
		reps:         make(map[uuid.UUID]*authDomain.InstitutionRepresentativeProfile),
		institutions: make(map[uuid.UUID]*domain.Institution),
		profiles:     make(map[uuid.UUID]*domain.InstitutionProfile),
		slugs:        make(map[string]*domain.Institution),
		activeReqs:   make(map[uuid.UUID]*domain.InstitutionVerificationRequest),
		requestsByID: make(map[uuid.UUID]*domain.InstitutionVerificationRequest),
		roles:        make(map[string]bool),
		instRoles:    make(map[uuid.UUID]*domain.InstitutionRole),
		members:      make(map[uuid.UUID]*domain.InstitutionMember),
	}
}

func (m *mockInstitutionRepo) CreateWithProfile(ctx context.Context, inst *domain.Institution, profile *domain.InstitutionProfile) error {
	if m.failCreate {
		return errors.New("simulated database failure")
	}
	cleanSlug := strings.ToLower(inst.Slug)
	if _, exists := m.slugs[cleanSlug]; exists {
		return domain.ErrSlugConflict
	}
	if m.failProfile {
		// Simulates failure on profile creation; transaction rolls back, so inst is not saved
		return errors.New("simulated profile creation failure")
	}

	m.institutions[inst.ID] = inst
	m.slugs[cleanSlug] = inst
	profile.InstitutionID = inst.ID
	m.profiles[profile.InstitutionID] = profile
	inst.Profile = profile
	return nil
}

func (m *mockInstitutionRepo) GetByID(ctx context.Context, id uuid.UUID) (*domain.Institution, error) {
	inst, ok := m.institutions[id]
	if !ok {
		return nil, domain.ErrInstitutionNotFound
	}
	return inst, nil
}

func (m *mockInstitutionRepo) GetBySlug(ctx context.Context, slug string) (*domain.Institution, error) {
	inst, ok := m.slugs[strings.ToLower(slug)]
	if !ok {
		return nil, domain.ErrInstitutionNotFound
	}
	return inst, nil
}

func (m *mockInstitutionRepo) SlugExists(ctx context.Context, slug string) (bool, error) {
	_, exists := m.slugs[strings.ToLower(slug)]
	return exists, nil
}

func (m *mockInstitutionRepo) GetRepresentativeProfileByUserID(ctx context.Context, userID uuid.UUID) (*authDomain.InstitutionRepresentativeProfile, error) {
	rep, ok := m.reps[userID]
	if !ok {
		return nil, domain.ErrRepresentativeProfileRequired
	}
	return rep, nil
}

func (m *mockInstitutionRepo) GetActiveVerificationRequest(ctx context.Context, institutionID uuid.UUID) (*domain.InstitutionVerificationRequest, error) {
	req, ok := m.activeReqs[institutionID]
	if !ok || req == nil {
		return nil, nil
	}
	return req, nil
}

func (m *mockInstitutionRepo) CreateVerificationSubmission(ctx context.Context, req *domain.InstitutionVerificationRequest, docs []domain.InstitutionVerificationDocument, legalName string, regNum string, regDate time.Time) error {
	if m.failSubmission {
		return errors.New("simulated submission failure")
	}
	if existing, ok := m.activeReqs[req.InstitutionID]; ok && existing != nil {
		return domain.ErrActiveVerificationRequestExists
	}

	req.Documents = docs
	m.requestsByID[req.ID] = req
	m.activeReqs[req.InstitutionID] = req

	if profile, ok := m.profiles[req.InstitutionID]; ok {
		profile.LegalName = &legalName
		profile.RegistrationNumber = &regNum
		profile.RegistrationDate = &regDate
		profile.VerificationStatus = "pending"
	}
	return nil
}

func (m *mockInstitutionRepo) UpdateVerificationSubmission(ctx context.Context, reqID uuid.UUID, submitterID *uuid.UUID, submitterEmail string, docs []domain.InstitutionVerificationDocument, legalName string, regNum string, regDate time.Time) (*domain.InstitutionVerificationRequest, error) {
	if m.failSubmission {
		return nil, errors.New("simulated submission failure")
	}
	req, ok := m.requestsByID[reqID]
	if !ok {
		return nil, domain.ErrVerificationRequestNotFound
	}
	now := time.Now()
	req.Status = domain.VerificationRequestStatusPending
	req.SubmittedAt = now
	req.SubmittedBy = submitterID
	req.SubmittedByEmail = submitterEmail
	req.ReviewedBy = nil
	req.ReviewedAt = nil
	req.Documents = docs
	m.activeReqs[req.InstitutionID] = req

	if profile, ok := m.profiles[req.InstitutionID]; ok {
		profile.LegalName = &legalName
		profile.RegistrationNumber = &regNum
		profile.RegistrationDate = &regDate
		profile.VerificationStatus = "pending"
	}
	return req, nil
}

func (m *mockInstitutionRepo) GetVerificationRequestByID(ctx context.Context, id uuid.UUID) (*domain.InstitutionVerificationRequest, error) {
	req, ok := m.requestsByID[id]
	if !ok {
		return nil, errors.New("verification request not found")
	}
	return req, nil
}

func (m *mockInstitutionRepo) ListVerificationRequests(ctx context.Context, filter domain.AdminVerificationFilter) ([]domain.AdminVerificationRequestItem, int64, error) {
	var items []domain.AdminVerificationRequestItem
	for _, req := range m.requestsByID {
		items = append(items, domain.AdminVerificationRequestItem{
			ID:          req.ID,
			InstitutionID: req.InstitutionID,
			Status:      req.Status,
			SubmittedAt: req.SubmittedAt,
		})
	}
	return items, int64(len(items)), nil
}

func (m *mockInstitutionRepo) GetVerificationRequestDetails(ctx context.Context, requestID uuid.UUID) (*domain.InstitutionVerificationRequest, error) {
	req, ok := m.requestsByID[requestID]
	if !ok {
		return nil, domain.ErrVerificationRequestNotFound
	}
	return req, nil
}

func (m *mockInstitutionRepo) GetVerificationDocumentByID(ctx context.Context, docID uuid.UUID) (*domain.InstitutionVerificationDocument, error) {
	for _, req := range m.requestsByID {
		for _, doc := range req.Documents {
			if doc.ID == docID {
				return &doc, nil
			}
		}
	}
	return nil, domain.ErrVerificationDocumentNotFound
}

func (m *mockInstitutionRepo) ReviewVerificationDocument(ctx context.Context, docID uuid.UUID, adminID uuid.UUID, status string, notes *string) (*domain.InstitutionVerificationDocument, error) {
	for _, req := range m.requestsByID {
		for i, doc := range req.Documents {
			if doc.ID == docID {
				now := time.Now()
				req.Documents[i].ReviewStatus = status
				req.Documents[i].ReviewedBy = &adminID
				req.Documents[i].ReviewedAt = &now
				req.Documents[i].ReviewNotes = notes
				return &req.Documents[i], nil
			}
		}
	}
	return nil, domain.ErrVerificationDocumentNotFound
}

func (m *mockInstitutionRepo) ApplyFinalDecision(ctx context.Context, requestID uuid.UUID, adminID uuid.UUID, decision string, notes *string, reason *string) (*domain.InstitutionVerificationRequest, error) {
	req, ok := m.requestsByID[requestID]
	if !ok {
		return nil, domain.ErrVerificationRequestNotFound
	}
	now := time.Now()
	req.Status = decision
	req.ReviewedBy = &adminID
	req.ReviewedAt = &now
	req.ReviewNotes = notes
	req.RejectionReason = reason
	return req, nil
}

func (m *mockInstitutionRepo) GetInstitutionByRepresentativeUserID(ctx context.Context, userID uuid.UUID) (*domain.Institution, error) {
	rep, ok := m.reps[userID]
	if !ok {
		return nil, domain.ErrRepresentativeProfileRequired
	}
	for _, inst := range m.institutions {
		if inst.RepresentativeID != nil && *inst.RepresentativeID == rep.ID {
			return inst, nil
		}
	}
	return nil, domain.ErrInstitutionNotFound
}

func (m *mockInstitutionRepo) GetInstitutionsByUserID(ctx context.Context, userID uuid.UUID) ([]*domain.Institution, error) {
	var insts []*domain.Institution
	for _, inst := range m.institutions {
		insts = append(insts, inst)
	}
	return insts, nil
}

func (m *mockInstitutionRepo) GetVerificationSummary(ctx context.Context) (*domain.VerificationSummary, error) {
	summary := &domain.VerificationSummary{}
	for _, req := range m.requestsByID {
		summary.Total++
		switch req.Status {
		case domain.VerificationRequestStatusPending:
			summary.Pending++
			summary.PendingReview++
		case domain.VerificationRequestStatusUnderReview:
			summary.UnderReview++
			summary.PendingReview++
		case domain.VerificationRequestStatusApproved:
			summary.Approved++
		case domain.VerificationRequestStatusRejected:
			summary.Rejected++
		case domain.VerificationRequestStatusRequiresInformation:
			summary.RequiresInformation++
		}
	}
	return summary, nil
}

func (m *mockInstitutionRepo) ListInstitutionsForAdmin(ctx context.Context, filter domain.AdminInstitutionListFilter) ([]domain.AdminInstitutionListItem, int64, error) {
	var items []domain.AdminInstitutionListItem
	for _, inst := range m.institutions {
		items = append(items, domain.AdminInstitutionListItem{
			ID:                inst.ID,
			Name:              inst.Name,
			Slug:              inst.Slug,
			InstitutionType:   inst.InstitutionType,
			OperationalStatus: inst.Status,
		})
	}
	return items, int64(len(items)), nil
}

func (m *mockInstitutionRepo) GetAdminInstitutionDetail(ctx context.Context, institutionID uuid.UUID) (*domain.AdminInstitutionDetail, error) {
	inst, exists := m.institutions[institutionID]
	if !exists {
		return nil, domain.ErrInstitutionNotFound
	}
	return &domain.AdminInstitutionDetail{
		Institution: inst,
		Profile:     inst.Profile,
	}, nil
}

func (m *mockInstitutionRepo) HasInstitutionPermission(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID, permissionCode string) (bool, error) {
	if m.permissions != nil {
		key := fmt.Sprintf("%s:%s:%s", institutionID, userID, permissionCode)
		return m.permissions[key], nil
	}
	return true, nil
}

func (m *mockInstitutionRepo) HasInstitutionRole(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID, roleSlug string) (bool, error) {
	key := fmt.Sprintf("%s:%s:%s", institutionID, userID, roleSlug)
	return m.roles[key], nil
}

func (m *mockInstitutionRepo) AssignInstitutionRole(ctx context.Context, institutionID uuid.UUID, targetUserID uuid.UUID, roleSlug string, assignedBy *uuid.UUID) error {
	key := fmt.Sprintf("%s:%s:%s", institutionID, targetUserID, roleSlug)
	m.roles[key] = true
	return nil
}

func (m *mockInstitutionRepo) RevokeInstitutionRole(ctx context.Context, institutionID uuid.UUID, targetUserID uuid.UUID, roleSlug string) error {
	key := fmt.Sprintf("%s:%s:%s", institutionID, targetUserID, roleSlug)
	delete(m.roles, key)
	return nil
}

func (m *mockInstitutionRepo) GetMemberRoles(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID) ([]string, error) {
	return []string{domain.InstitutionRoleRepresentativeSlug}, nil
}

func (m *mockInstitutionRepo) GetMemberPermissions(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID) ([]string, error) {
	return []string{domain.PermissionInstitutionProfileRead, domain.PermissionInstitutionProfileWrite}, nil
}

func (m *mockInstitutionRepo) CreateInvitation(ctx context.Context, inv *domain.InstitutionEducatorInvitation) error {
	return nil
}

func (m *mockInstitutionRepo) GetInvitationByID(ctx context.Context, id uuid.UUID) (*domain.InstitutionEducatorInvitation, error) {
	return nil, nil
}

func (m *mockInstitutionRepo) GetInvitationByTokenHash(ctx context.Context, tokenHash string) (*domain.InstitutionEducatorInvitation, error) {
	return nil, nil
}

func (m *mockInstitutionRepo) GetActiveInvitationByEmail(ctx context.Context, institutionID uuid.UUID, email string) (*domain.InstitutionEducatorInvitation, error) {
	return nil, nil
}

func (m *mockInstitutionRepo) ListInvitations(ctx context.Context, institutionID uuid.UUID, filter domain.InvitationFilter) ([]domain.InstitutionEducatorInvitation, int64, error) {
	return nil, 0, nil
}

func (m *mockInstitutionRepo) UpdateInvitation(ctx context.Context, inv *domain.InstitutionEducatorInvitation) error {
	return nil
}

func (m *mockInstitutionRepo) AcceptInvitation(ctx context.Context, invitationID uuid.UUID, userID uuid.UUID, educatorProfileID *uuid.UUID) (*domain.EducatorInstitutionMembership, error) {
	return nil, nil
}

func (m *mockInstitutionRepo) GetRolesByInstitutionID(ctx context.Context, institutionID uuid.UUID) ([]domain.InstitutionRole, error) {
	return nil, nil
}

func (m *mockInstitutionRepo) GetRoleByID(ctx context.Context, roleID uuid.UUID) (*domain.InstitutionRole, error) {
	if r, ok := m.instRoles[roleID]; ok {
		return r, nil
	}
	return nil, domain.ErrInstitutionRoleNotFound
}

func (m *mockInstitutionRepo) IsUserMemberOfInstitution(ctx context.Context, institutionID uuid.UUID, email string) (bool, error) {
	return false, nil
}

func (m *mockInstitutionRepo) ListMembers(ctx context.Context, institutionID uuid.UUID, filter domain.InstitutionMemberFilter) ([]domain.InstitutionMember, int64, error) {
	return nil, 0, nil
}

func (m *mockInstitutionRepo) GetMemberByID(ctx context.Context, institutionID uuid.UUID, memberID uuid.UUID) (*domain.InstitutionMember, error) {
	if mem, ok := m.members[memberID]; ok {
		return mem, nil
	}
	return nil, nil
}

func (m *mockInstitutionRepo) UpdateMemberStatus(ctx context.Context, institutionID uuid.UUID, memberID uuid.UUID, status string, reason ...string) error {
	return nil
}

func (m *mockInstitutionRepo) ListAvailablePermissions(ctx context.Context) ([]domain.Permission, error) {
	return []domain.Permission{
		{ID: 1, Code: "institution:profile:read", Module: "institution", Description: "View profile"},
		{ID: 2, Code: "institution:roles:manage", Module: "institution", Description: "Manage roles"},
	}, nil
}

func (m *mockInstitutionRepo) ListPermissionsByInstitutionRoles(ctx context.Context, institutionID uuid.UUID) ([]domain.Permission, error) {
	return m.ListAvailablePermissions(ctx)
}

func (m *mockInstitutionRepo) GetPermissionByID(ctx context.Context, id int) (*domain.Permission, error) {
	return &domain.Permission{ID: id, Code: "institution:roles:manage", Module: "institution"}, nil
}

func (m *mockInstitutionRepo) GetPermissionByCode(ctx context.Context, code string) (*domain.Permission, error) {
	return &domain.Permission{ID: 2, Code: code, Module: "institution"}, nil
}

func (m *mockInstitutionRepo) UpdateRolePermissions(ctx context.Context, roleID uuid.UUID, permissionIDs []int) error {
	return nil
}

func (m *mockInstitutionRepo) ToggleRolePermission(ctx context.Context, roleID uuid.UUID, permissionID int, granted bool) error {
	return nil
}

func (m *mockInstitutionRepo) AssignRoleToInstitution(ctx context.Context, institutionID uuid.UUID, name string, slug string, description string, permissionIDs []int) (*domain.InstitutionRole, error) {
	descPtr := &description
	return &domain.InstitutionRole{
		ID:            uuid.New(),
		InstitutionID: institutionID,
		Name:          name,
		Slug:          slug,
		Description:   descPtr,
	}, nil
}

func (m *mockInstitutionRepo) AssignPlatformRoleToInstitutions(ctx context.Context, platformRoleID int, institutionIDs []uuid.UUID) ([]*domain.InstitutionRole, error) {
	var roles []*domain.InstitutionRole
	for _, instID := range institutionIDs {
		roles = append(roles, &domain.InstitutionRole{
			ID:            uuid.New(),
			InstitutionID: instID,
			Name:          "Platform Role",
			Slug:          "platform-role",
		})
	}
	return roles, nil
}

func (m *mockInstitutionRepo) AssignMemberRole(ctx context.Context, institutionID uuid.UUID, memberID uuid.UUID, roleID uuid.UUID, assignedBy *uuid.UUID) error {
	return nil
}

func (m *mockInstitutionRepo) DeleteInstitutionRole(ctx context.Context, institutionID uuid.UUID, roleID uuid.UUID) error {
	return nil
}


func TestRegisterInstitution_Success(t *testing.T) {
	repo := newMockInstitutionRepo()
	svc := service.NewService(repo)
	ctx := context.Background()

	userID := uuid.New()
	repo.reps[userID] = &authDomain.InstitutionRepresentativeProfile{
		ID:        uuid.New(),
		UserID:    userID,
		CreatedAt: time.Now(),
		UpdatedAt: time.Now(),
	}

	input := service.RegisterInstitutionInput{
		Name:            "ABC University",
		InstitutionType: "university",
		ContactEmail:    "info@abcuniversity.edu",
		ContactPhone:    "+251911123456",
		Region:          "Addis Ababa",
		City:            "Addis Ababa",
		Address:         "Bole, Addis Ababa",
	}

	inst, err := svc.RegisterInstitution(ctx, userID, input)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if inst == nil {
		t.Fatal("expected non-nil institution")
	}
	if inst.Name != "ABC University" {
		t.Errorf("expected name ABC University, got %s", inst.Name)
	}
	if inst.Slug != "abc-university" {
		t.Errorf("expected slug abc-university, got %s", inst.Slug)
	}
	if inst.InstitutionType != "university" {
		t.Errorf("expected type university, got %s", inst.InstitutionType)
	}
	if inst.Status != domain.InstitutionStatusPending {
		t.Errorf("expected status pending, got %s", inst.Status)
	}
	if inst.RepresentativeID == nil || *inst.RepresentativeID != repo.reps[userID].ID {
		t.Errorf("expected representative ID %s, got %v", repo.reps[userID].ID, inst.RepresentativeID)
	}
	if inst.Profile == nil {
		t.Fatal("expected non-nil institution profile")
	}
	if *inst.Profile.ContactEmail != "info@abcuniversity.edu" {
		t.Errorf("expected email info@abcuniversity.edu, got %s", *inst.Profile.ContactEmail)
	}
}

func TestRegisterInstitution_NoRepresentativeProfile(t *testing.T) {
	repo := newMockInstitutionRepo()
	svc := service.NewService(repo)
	ctx := context.Background()

	userID := uuid.New() // Not registered as representative

	input := service.RegisterInstitutionInput{
		Name:            "ABC University",
		InstitutionType: "university",
		ContactEmail:    "info@abcuniversity.edu",
		ContactPhone:    "+251911123456",
		Region:          "Addis Ababa",
		City:            "Addis Ababa",
		Address:         "Bole, Addis Ababa",
	}

	_, err := svc.RegisterInstitution(ctx, userID, input)
	if !errors.Is(err, domain.ErrRepresentativeProfileRequired) {
		t.Errorf("expected ErrRepresentativeProfileRequired, got %v", err)
	}
}

func TestRegisterInstitution_ValidationErrors(t *testing.T) {
	repo := newMockInstitutionRepo()
	svc := service.NewService(repo)
	ctx := context.Background()

	userID := uuid.New()
	repo.reps[userID] = &authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: userID,
	}

	validInput := service.RegisterInstitutionInput{
		Name:            "ABC University",
		InstitutionType: "university",
		ContactEmail:    "info@abcuniversity.edu",
		ContactPhone:    "+251911123456",
		Region:          "Addis Ababa",
		City:            "Addis Ababa",
		Address:         "Bole, Addis Ababa",
	}

	// 1. Missing / invalid name
	inp := validInput
	inp.Name = "   "
	if _, err := svc.RegisterInstitution(ctx, userID, inp); !errors.Is(err, domain.ErrInvalidInstitutionName) {
		t.Errorf("expected ErrInvalidInstitutionName, got %v", err)
	}

	// 2. Unsupported institution type
	inp = validInput
	inp.InstitutionType = "invalid_type"
	if _, err := svc.RegisterInstitution(ctx, userID, inp); !errors.Is(err, domain.ErrInvalidInstitutionType) {
		t.Errorf("expected ErrInvalidInstitutionType, got %v", err)
	}

	// 3. Invalid contact email
	inp = validInput
	inp.ContactEmail = "not-an-email"
	if _, err := svc.RegisterInstitution(ctx, userID, inp); !errors.Is(err, domain.ErrInvalidContactEmail) {
		t.Errorf("expected ErrInvalidContactEmail, got %v", err)
	}

	// 4. Invalid phone
	inp = validInput
	inp.ContactPhone = "12" // too short (<7)
	if _, err := svc.RegisterInstitution(ctx, userID, inp); !errors.Is(err, domain.ErrInvalidContactPhone) {
		t.Errorf("expected ErrInvalidContactPhone, got %v", err)
	}

	// 5. Missing region
	inp = validInput
	inp.Region = ""
	if _, err := svc.RegisterInstitution(ctx, userID, inp); !errors.Is(err, domain.ErrInvalidRegion) {
		t.Errorf("expected ErrInvalidRegion, got %v", err)
	}

	// 6. Missing city
	inp = validInput
	inp.City = ""
	if _, err := svc.RegisterInstitution(ctx, userID, inp); !errors.Is(err, domain.ErrInvalidCity) {
		t.Errorf("expected ErrInvalidCity, got %v", err)
	}

	// 7. Missing address
	inp = validInput
	inp.Address = ""
	if _, err := svc.RegisterInstitution(ctx, userID, inp); !errors.Is(err, domain.ErrInvalidAddress) {
		t.Errorf("expected ErrInvalidAddress, got %v", err)
	}
}

func TestRegisterInstitution_DuplicateSlugResolution(t *testing.T) {
	repo := newMockInstitutionRepo()
	svc := service.NewService(repo)
	ctx := context.Background()

	userID1 := uuid.New()
	repo.reps[userID1] = &authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: userID1,
	}
	userID2 := uuid.New()
	repo.reps[userID2] = &authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: userID2,
	}
	userID3 := uuid.New()
	repo.reps[userID3] = &authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: userID3,
	}

	input := service.RegisterInstitutionInput{
		Name:            "Oxford Academy",
		InstitutionType: "high_school",
		ContactEmail:    "contact@oxford.edu",
		ContactPhone:    "+251911111111",
		Region:          "Oromia",
		City:            "Adama",
		Address:         "Main Rd",
	}

	// First registration -> slug: oxford-academy
	inst1, err := svc.RegisterInstitution(ctx, userID1, input)
	if err != nil {
		t.Fatalf("first registration failed: %v", err)
	}
	if inst1.Slug != "oxford-academy" {
		t.Errorf("expected slug oxford-academy, got %s", inst1.Slug)
	}

	// Second registration with identical name from another representative -> slug: oxford-academy-2
	inst2, err := svc.RegisterInstitution(ctx, userID2, input)
	if err != nil {
		t.Fatalf("second registration failed: %v", err)
	}
	if inst2.Slug != "oxford-academy-2" {
		t.Errorf("expected slug oxford-academy-2, got %s", inst2.Slug)
	}

	// Third registration with identical name from a third representative -> slug: oxford-academy-3
	inst3, err := svc.RegisterInstitution(ctx, userID3, input)
	if err != nil {
		t.Fatalf("third registration failed: %v", err)
	}
	if inst3.Slug != "oxford-academy-3" {
		t.Errorf("expected slug oxford-academy-3, got %s", inst3.Slug)
	}
}

func TestRegisterInstitution_PreventsDuplicateForSameRepresentative(t *testing.T) {
	repo := newMockInstitutionRepo()
	svc := service.NewService(repo)
	ctx := context.Background()

	userID := uuid.New()
	repo.reps[userID] = &authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: userID,
	}

	input := service.RegisterInstitutionInput{
		Name:            "Cambridge High",
		InstitutionType: "high_school",
		ContactEmail:    "contact@cambridge.edu",
		ContactPhone:    "+251911111111",
		Region:          "Addis Ababa",
		City:            "Addis Ababa",
		Address:         "Bole",
	}

	// First registration
	inst1, err := svc.RegisterInstitution(ctx, userID, input)
	if err != nil {
		t.Fatalf("first registration failed: %v", err)
	}

	// Second registration by same representative returns the existing institution
	inst2, err := svc.RegisterInstitution(ctx, userID, input)
	if err != nil {
		t.Fatalf("second registration failed: %v", err)
	}
	if inst2.ID != inst1.ID {
		t.Errorf("expected existing institution ID %s, got %s", inst1.ID, inst2.ID)
	}
	if inst2.Slug != inst1.Slug {
		t.Errorf("expected existing slug %s, got %s", inst1.Slug, inst2.Slug)
	}
}

func TestRegisterInstitution_RollbackOnProfileFailure(t *testing.T) {
	repo := newMockInstitutionRepo()
	repo.failProfile = true // trigger profile insertion error
	svc := service.NewService(repo)
	ctx := context.Background()

	userID := uuid.New()
	repo.reps[userID] = &authDomain.InstitutionRepresentativeProfile{
		ID:     uuid.New(),
		UserID: userID,
	}

	input := service.RegisterInstitutionInput{
		Name:            "Addis Ababa Science College",
		InstitutionType: "college",
		ContactEmail:    "info@aasc.edu",
		ContactPhone:    "+251911223344",
		Region:          "Addis Ababa",
		City:            "Addis Ababa",
		Address:         "Kazanchis",
	}

	_, err := svc.RegisterInstitution(ctx, userID, input)
	if err == nil {
		t.Fatal("expected error on simulated profile failure")
	}

	// Ensure no orphan institution was stored
	if len(repo.institutions) != 0 {
		t.Errorf("expected 0 institutions stored after rollback, got %d", len(repo.institutions))
	}
	if len(repo.profiles) != 0 {
		t.Errorf("expected 0 profiles stored, got %d", len(repo.profiles))
	}
}

func createTestFileHeader(t *testing.T, filename string, content []byte) *multipart.FileHeader {
	t.Helper()
	body := &bytes.Buffer{}
	writer := multipart.NewWriter(body)
	part, err := writer.CreateFormFile("file", filename)
	if err != nil {
		t.Fatalf("failed to create form file: %v", err)
	}
	if _, err := part.Write(content); err != nil {
		t.Fatalf("failed to write content: %v", err)
	}
	if err := writer.Close(); err != nil {
		t.Fatalf("failed to close multipart writer: %v", err)
	}

	reader := multipart.NewReader(body, writer.Boundary())
	form, err := reader.ReadForm(int64(body.Len() + 1024))
	if err != nil {
		t.Fatalf("failed to parse form: %v", err)
	}
	files := form.File["file"]
	if len(files) == 0 {
		t.Fatalf("no files parsed")
	}
	return files[0]
}

func TestSubmitVerificationRequest_Success(t *testing.T) {
	repo := newMockInstitutionRepo()
	svc := service.NewService(repo)
	ctx := context.Background()

	defer func() {
		_ = os.RemoveAll("./uploads")
	}()

	userID := uuid.New()
	repID := uuid.New()
	repo.reps[userID] = &authDomain.InstitutionRepresentativeProfile{
		ID:     repID,
		UserID: userID,
	}

	instID := uuid.New()
	inst := &domain.Institution{
		ID:               instID,
		Name:             "Alpha Tech University",
		Slug:             "alpha-tech-university",
		InstitutionType:  "university",
		Status:           domain.InstitutionStatusPending,
		RepresentativeID: &repID,
	}
	repo.institutions[instID] = inst
	repo.profiles[instID] = &domain.InstitutionProfile{
		InstitutionID: instID,
	}

	pdfBytes := []byte("%PDF-1.4 test certificate content %%EOF")
	pngBytes := []byte("\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82")

	regHeader := createTestFileHeader(t, "reg_cert.pdf", pdfBytes)
	licHeader := createTestFileHeader(t, "op_license.png", pngBytes)

	regDocNum := "DOC-REG-001"
	licDocNum := "DOC-LIC-002"
	now := time.Now().UTC()
	oneYearAgo := now.AddDate(-1, 0, 0)
	twoYearsLater := now.AddDate(2, 0, 0)

	input := service.SubmitVerificationInput{
		LegalName:          "Alpha Tech University Ltd.",
		RegistrationNumber: "REG-ETH-2024-998",
		RegistrationDate:   oneYearAgo,
		RegistrationCertificate: service.DocumentUploadInput{
			Header:           regHeader,
			IssuingAuthority: "Ministry of Education",
			DocumentNumber:   &regDocNum,
			IssueDate:        &oneYearAgo,
			ExpiryDate:       &twoYearsLater,
		},
		OperationLicense: service.DocumentUploadInput{
			Header:           licHeader,
			IssuingAuthority: "Higher Education Relevance and Quality Agency",
			DocumentNumber:   &licDocNum,
			IssueDate:        &oneYearAgo,
			ExpiryDate:       &twoYearsLater,
		},
	}

	req, err := svc.SubmitVerificationRequest(ctx, userID, instID, input)
	if err != nil {
		t.Fatalf("unexpected error submitting verification request: %v", err)
	}

	if req == nil {
		t.Fatal("expected non-nil verification request")
	}
	if req.InstitutionID != instID {
		t.Errorf("expected institution ID %s, got %s", instID, req.InstitutionID)
	}
	if req.SubmittedBy == nil || *req.SubmittedBy != repID {
		t.Errorf("expected submitted_by %s, got %v", repID, req.SubmittedBy)
	}
	if req.Status != domain.VerificationRequestStatusPending {
		t.Errorf("expected status pending, got %s", req.Status)
	}
	if len(req.Documents) != 2 {
		t.Fatalf("expected 2 documents, got %d", len(req.Documents))
	}

	// Verify profile legal details updated
	prof := repo.profiles[instID]
	if prof.LegalName == nil || *prof.LegalName != "Alpha Tech University Ltd." {
		t.Errorf("expected legal name Alpha Tech University Ltd., got %v", prof.LegalName)
	}
	if prof.RegistrationNumber == nil || *prof.RegistrationNumber != "REG-ETH-2024-998" {
		t.Errorf("expected reg number REG-ETH-2024-998, got %v", prof.RegistrationNumber)
	}
}

func TestSubmitVerificationRequest_UnregisteredRepresentative(t *testing.T) {
	repo := newMockInstitutionRepo()
	svc := service.NewService(repo)
	ctx := context.Background()

	unregisteredUserID := uuid.New()
	instID := uuid.New()

	input := service.SubmitVerificationInput{
		LegalName:          "Beta College",
		RegistrationNumber: "REG-123",
		RegistrationDate:   time.Now().AddDate(-1, 0, 0),
	}

	_, err := svc.SubmitVerificationRequest(ctx, unregisteredUserID, instID, input)
	if !errors.Is(err, domain.ErrRepresentativeProfileRequired) {
		t.Errorf("expected ErrRepresentativeProfileRequired, got %v", err)
	}
}

func TestSubmitVerificationRequest_UnauthorizedRepresentative(t *testing.T) {
	repo := newMockInstitutionRepo()
	svc := service.NewService(repo)
	ctx := context.Background()

	userID := uuid.New()
	repID := uuid.New()
	otherRepID := uuid.New()

	repo.reps[userID] = &authDomain.InstitutionRepresentativeProfile{
		ID:     repID,
		UserID: userID,
	}

	instID := uuid.New()
	repo.institutions[instID] = &domain.Institution{
		ID:               instID,
		Name:             "Gamma College",
		RepresentativeID: &otherRepID, // Assigned to a different representative
	}

	input := service.SubmitVerificationInput{
		LegalName:          "Gamma College",
		RegistrationNumber: "REG-GAMMA",
		RegistrationDate:   time.Now().AddDate(-1, 0, 0),
	}

	_, err := svc.SubmitVerificationRequest(ctx, userID, instID, input)
	if !errors.Is(err, domain.ErrRepresentativeUnauthorized) {
		t.Errorf("expected ErrRepresentativeUnauthorized, got %v", err)
	}
}

func TestSubmitVerificationRequest_InstitutionNotFound(t *testing.T) {
	repo := newMockInstitutionRepo()
	svc := service.NewService(repo)
	ctx := context.Background()

	userID := uuid.New()
	repID := uuid.New()
	repo.reps[userID] = &authDomain.InstitutionRepresentativeProfile{
		ID:     repID,
		UserID: userID,
	}

	nonExistentInstID := uuid.New()
	input := service.SubmitVerificationInput{
		LegalName:          "Delta Academy",
		RegistrationNumber: "REG-DELTA",
		RegistrationDate:   time.Now().AddDate(-1, 0, 0),
	}

	_, err := svc.SubmitVerificationRequest(ctx, userID, nonExistentInstID, input)
	if !errors.Is(err, domain.ErrInstitutionNotFound) {
		t.Errorf("expected ErrInstitutionNotFound, got %v", err)
	}
}

func TestSubmitVerificationRequest_ActiveRequestExists(t *testing.T) {
	repo := newMockInstitutionRepo()
	svc := service.NewService(repo)
	ctx := context.Background()

	userID := uuid.New()
	repID := uuid.New()
	repo.reps[userID] = &authDomain.InstitutionRepresentativeProfile{
		ID:     repID,
		UserID: userID,
	}

	instID := uuid.New()
	repo.institutions[instID] = &domain.Institution{
		ID:               instID,
		RepresentativeID: &repID,
	}
	repo.activeReqs[instID] = &domain.InstitutionVerificationRequest{
		ID:            uuid.New(),
		InstitutionID: instID,
		Status:        domain.VerificationRequestStatusPending,
	}

	input := service.SubmitVerificationInput{
		LegalName:          "Epsilon Institute",
		RegistrationNumber: "REG-EPSILON",
		RegistrationDate:   time.Now().AddDate(-1, 0, 0),
	}

	_, err := svc.SubmitVerificationRequest(ctx, userID, instID, input)
	if !errors.Is(err, domain.ErrActiveVerificationRequestExists) {
		t.Errorf("expected ErrActiveVerificationRequestExists, got %v", err)
	}
}

func TestSubmitVerificationRequest_ResubmissionAfterRejection(t *testing.T) {
	repo := newMockInstitutionRepo()
	svc := service.NewService(repo)
	ctx := context.Background()

	defer func() {
		_ = os.RemoveAll("./uploads")
	}()

	userID := uuid.New()
	repID := uuid.New()
	repo.reps[userID] = &authDomain.InstitutionRepresentativeProfile{
		ID:     repID,
		UserID: userID,
	}

	instID := uuid.New()
	repo.institutions[instID] = &domain.Institution{
		ID:               instID,
		RepresentativeID: &repID,
	}
	repo.profiles[instID] = &domain.InstitutionProfile{InstitutionID: instID}

	// Previously rejected request does not block new submission (activeReqs is nil)
	pdfBytes := []byte("%PDF-1.4 sample file content %%EOF")
	jpegBytes := []byte("\xFF\xD8\xFF\xE0\x00\x10JFIF\x00\x01\x01\x01\x00`\x00`\x00\x00\xFF\xDB\x00C\x00\xFF\xD9")

	regHeader := createTestFileHeader(t, "reg_cert.pdf", pdfBytes)
	licHeader := createTestFileHeader(t, "op_license.jpeg", jpegBytes)

	now := time.Now().UTC()
	regDate := now.AddDate(-2, 0, 0)

	input := service.SubmitVerificationInput{
		LegalName:          "Resubmitted Institution",
		RegistrationNumber: "REG-RESUBMIT",
		RegistrationDate:   regDate,
		RegistrationCertificate: service.DocumentUploadInput{
			Header:           regHeader,
			IssuingAuthority: "Ministry of Science and Education",
		},
		OperationLicense: service.DocumentUploadInput{
			Header:           licHeader,
			IssuingAuthority: "Licensing Board",
		},
	}

	req, err := svc.SubmitVerificationRequest(ctx, userID, instID, input)
	if err != nil {
		t.Fatalf("unexpected error on resubmission: %v", err)
	}
	if req.Status != domain.VerificationRequestStatusPending {
		t.Errorf("expected status pending, got %s", req.Status)
	}
}

func TestSubmitVerificationRequest_RequiresInformation_UpdatesExistingRequest(t *testing.T) {
	repo := newMockInstitutionRepo()
	svc := service.NewService(repo)
	ctx := context.Background()

	defer func() {
		_ = os.RemoveAll("./uploads")
	}()

	userID := uuid.New()
	repID := uuid.New()
	repo.reps[userID] = &authDomain.InstitutionRepresentativeProfile{
		ID:     repID,
		UserID: userID,
	}

	instID := uuid.New()
	repo.institutions[instID] = &domain.Institution{
		ID:               instID,
		RepresentativeID: &repID,
	}
	repo.profiles[instID] = &domain.InstitutionProfile{
		InstitutionID:      instID,
		VerificationStatus: "requires_information",
	}

	existingReqID := uuid.New()
	adminID := uuid.New()
	now := time.Now()
	notes := "Please upload clearer copies"
	existingReq := &domain.InstitutionVerificationRequest{
		ID:            existingReqID,
		InstitutionID: instID,
		Status:        domain.VerificationRequestStatusRequiresInformation,
		ReviewedBy:    &adminID,
		ReviewedAt:    &now,
		ReviewNotes:   &notes,
	}
	repo.activeReqs[instID] = existingReq
	repo.requestsByID[existingReqID] = existingReq

	pdfBytes := []byte("%PDF-1.4 sample file content %%EOF")
	jpegBytes := []byte("\xFF\xD8\xFF\xE0\x00\x10JFIF\x00\x01\x01\x01\x00`\x00`\x00\x00\xFF\xDB\x00C\x00\xFF\xD9")

	regHeader := createTestFileHeader(t, "reg_cert_updated.pdf", pdfBytes)
	licHeader := createTestFileHeader(t, "op_license_updated.jpeg", jpegBytes)

	regDate := now.AddDate(-2, 0, 0)
	input := service.SubmitVerificationInput{
		LegalName:          "Updated Institution Legal Name",
		RegistrationNumber: "REG-UPDATED-001",
		RegistrationDate:   regDate,
		RegistrationCertificate: service.DocumentUploadInput{
			Header:           regHeader,
			IssuingAuthority: "Ministry of Education",
		},
		OperationLicense: service.DocumentUploadInput{
			Header:           licHeader,
			IssuingAuthority: "Licensing Board",
		},
	}

	updatedReq, err := svc.SubmitVerificationRequest(ctx, userID, instID, input)
	if err != nil {
		t.Fatalf("unexpected error on updating requires_information request: %v", err)
	}

	// Must update the existing request ID, NOT create a new one!
	if updatedReq.ID != existingReqID {
		t.Errorf("expected existing request ID %s, got %s", existingReqID, updatedReq.ID)
	}
	if updatedReq.Status != domain.VerificationRequestStatusPending {
		t.Errorf("expected request status pending, got %s", updatedReq.Status)
	}
	if updatedReq.ReviewedBy != nil || updatedReq.ReviewedAt != nil {
		t.Errorf("expected reviewed_by and reviewed_at to be reset to nil")
	}
	if repo.profiles[instID].VerificationStatus != "pending" {
		t.Errorf("expected profile verification status pending, got %s", repo.profiles[instID].VerificationStatus)
	}
}

func TestSubmitVerificationRequest_AlreadyApproved_Fails(t *testing.T) {
	repo := newMockInstitutionRepo()
	svc := service.NewService(repo)
	ctx := context.Background()

	userID := uuid.New()
	repID := uuid.New()
	repo.reps[userID] = &authDomain.InstitutionRepresentativeProfile{
		ID:     repID,
		UserID: userID,
	}

	instID := uuid.New()
	repo.institutions[instID] = &domain.Institution{
		ID:               instID,
		RepresentativeID: &repID,
		Profile: &domain.InstitutionProfile{
			InstitutionID:      instID,
			VerificationStatus: "verified",
		},
	}

	input := service.SubmitVerificationInput{
		LegalName:          "Already Approved Institute",
		RegistrationNumber: "REG-APPROVED",
		RegistrationDate:   time.Now().AddDate(-1, 0, 0),
	}

	_, err := svc.SubmitVerificationRequest(ctx, userID, instID, input)
	if !errors.Is(err, domain.ErrInstitutionAlreadyVerified) {
		t.Errorf("expected ErrInstitutionAlreadyVerified, got %v", err)
	}
}

func TestSubmitVerificationRequest_AuthorizedViaMembershipRole(t *testing.T) {
	repo := newMockInstitutionRepo()
	svc := service.NewService(repo)
	ctx := context.Background()

	defer func() {
		_ = os.RemoveAll("./uploads")
	}()

	userID := uuid.New()
	repID := uuid.New()
	repo.reps[userID] = &authDomain.InstitutionRepresentativeProfile{
		ID:     repID,
		UserID: userID,
	}

	instID := uuid.New()
	repo.institutions[instID] = &domain.Institution{
		ID:               instID,
		RepresentativeID: nil, // RepresentativeID is not directly set on institution
	}
	repo.profiles[instID] = &domain.InstitutionProfile{InstitutionID: instID}

	// Assign institution_representative role to user in instID
	_ = repo.AssignInstitutionRole(ctx, instID, userID, domain.InstitutionRoleRepresentativeSlug, nil)

	pdfBytes := []byte("%PDF-1.4 sample file content %%EOF")
	jpegBytes := []byte("\xFF\xD8\xFF\xE0\x00\x10JFIF\x00\x01\x01\x01\x00`\x00`\x00\x00\xFF\xDB\x00C\x00\xFF\xD9")

	regHeader := createTestFileHeader(t, "reg_cert.pdf", pdfBytes)
	licHeader := createTestFileHeader(t, "op_license.jpeg", jpegBytes)

	now := time.Now().UTC()
	regDate := now.AddDate(-2, 0, 0)
	input := service.SubmitVerificationInput{
		LegalName:          "Role Authorized University",
		RegistrationNumber: "REG-ROLE-001",
		RegistrationDate:   regDate,
		RegistrationCertificate: service.DocumentUploadInput{
			Header:           regHeader,
			IssuingAuthority: "Ministry of Education",
		},
		OperationLicense: service.DocumentUploadInput{
			Header:           licHeader,
			IssuingAuthority: "Licensing Board",
		},
	}

	req, err := svc.SubmitVerificationRequest(ctx, userID, instID, input)
	if err != nil {
		t.Fatalf("expected role-based representative to succeed, got %v", err)
	}
	if req.Status != domain.VerificationRequestStatusPending {
		t.Errorf("expected status pending, got %s", req.Status)
	}
}

func TestSubmitVerificationRequest_ValidationErrors(t *testing.T) {
	repo := newMockInstitutionRepo()
	svc := service.NewService(repo)
	ctx := context.Background()

	defer func() {
		_ = os.RemoveAll("./uploads")
	}()

	userID := uuid.New()
	repID := uuid.New()
	repo.reps[userID] = &authDomain.InstitutionRepresentativeProfile{
		ID:     repID,
		UserID: userID,
	}

	instID := uuid.New()
	repo.institutions[instID] = &domain.Institution{
		ID:               instID,
		RepresentativeID: &repID,
	}
	repo.profiles[instID] = &domain.InstitutionProfile{InstitutionID: instID}

	validPDF := createTestFileHeader(t, "reg.pdf", []byte("%PDF-1.4 sample cert %%EOF"))
	validPNG := createTestFileHeader(t, "lic.png", []byte("\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"))
	textHeader := createTestFileHeader(t, "invalid.txt", []byte("plain text content which is unsupported"))

	pastDate := time.Now().AddDate(-1, 0, 0)
	futureDate := time.Now().AddDate(1, 0, 0)

	baseInput := func() service.SubmitVerificationInput {
		return service.SubmitVerificationInput{
			LegalName:          "Valid University Legal Name",
			RegistrationNumber: "REG-VALID-123",
			RegistrationDate:   pastDate,
			RegistrationCertificate: service.DocumentUploadInput{
				Header:           validPDF,
				IssuingAuthority: "Ministry of Education",
			},
			OperationLicense: service.DocumentUploadInput{
				Header:           validPNG,
				IssuingAuthority: "Licensing Board",
			},
		}
	}

	// 1. Missing legal name
	inp := baseInput()
	inp.LegalName = ""
	if _, err := svc.SubmitVerificationRequest(ctx, userID, instID, inp); !errors.Is(err, domain.ErrMissingLegalInformation) {
		t.Errorf("expected ErrMissingLegalInformation, got %v", err)
	}

	// 2. Missing registration number
	inp = baseInput()
	inp.RegistrationNumber = "  "
	if _, err := svc.SubmitVerificationRequest(ctx, userID, instID, inp); !errors.Is(err, domain.ErrMissingLegalInformation) {
		t.Errorf("expected ErrMissingLegalInformation, got %v", err)
	}

	// 3. Zero registration date
	inp = baseInput()
	inp.RegistrationDate = time.Time{}
	if _, err := svc.SubmitVerificationRequest(ctx, userID, instID, inp); !errors.Is(err, domain.ErrMissingLegalInformation) {
		t.Errorf("expected ErrMissingLegalInformation, got %v", err)
	}

	// 4. Future registration date
	inp = baseInput()
	inp.RegistrationDate = futureDate
	if _, err := svc.SubmitVerificationRequest(ctx, userID, instID, inp); !errors.Is(err, domain.ErrFutureRegistrationDate) {
		t.Errorf("expected ErrFutureRegistrationDate, got %v", err)
	}

	// 5. Missing registration certificate header
	inp = baseInput()
	inp.RegistrationCertificate.Header = nil
	if _, err := svc.SubmitVerificationRequest(ctx, userID, instID, inp); !errors.Is(err, domain.ErrMissingRegistrationCertificate) {
		t.Errorf("expected ErrMissingRegistrationCertificate, got %v", err)
	}

	// 6. Missing registration certificate authority
	inp = baseInput()
	inp.RegistrationCertificate.IssuingAuthority = ""
	if _, err := svc.SubmitVerificationRequest(ctx, userID, instID, inp); !errors.Is(err, domain.ErrMissingRegistrationCertificate) {
		t.Errorf("expected ErrMissingRegistrationCertificate, got %v", err)
	}

	// 7. Missing operation license header
	inp = baseInput()
	inp.OperationLicense.Header = nil
	if _, err := svc.SubmitVerificationRequest(ctx, userID, instID, inp); !errors.Is(err, domain.ErrMissingOperationLicense) {
		t.Errorf("expected ErrMissingOperationLicense, got %v", err)
	}

	// 8. Missing operation license authority
	inp = baseInput()
	inp.OperationLicense.IssuingAuthority = "  "
	if _, err := svc.SubmitVerificationRequest(ctx, userID, instID, inp); !errors.Is(err, domain.ErrMissingOperationLicense) {
		t.Errorf("expected ErrMissingOperationLicense, got %v", err)
	}

	// 9. Expiry before issue date on certificate
	inp = baseInput()
	issue := time.Now()
	expiry := issue.AddDate(-1, 0, 0)
	inp.RegistrationCertificate.IssueDate = &issue
	inp.RegistrationCertificate.ExpiryDate = &expiry
	if _, err := svc.SubmitVerificationRequest(ctx, userID, instID, inp); !errors.Is(err, domain.ErrInvalidDates) {
		t.Errorf("expected ErrInvalidDates, got %v", err)
	}

	// 10. Expiry before issue date on license
	inp = baseInput()
	inp.OperationLicense.IssueDate = &issue
	inp.OperationLicense.ExpiryDate = &expiry
	if _, err := svc.SubmitVerificationRequest(ctx, userID, instID, inp); !errors.Is(err, domain.ErrInvalidDates) {
		t.Errorf("expected ErrInvalidDates, got %v", err)
	}

	// 11. Unsupported format
	inp = baseInput()
	inp.RegistrationCertificate.Header = textHeader
	if _, err := svc.SubmitVerificationRequest(ctx, userID, instID, inp); !errors.Is(err, domain.ErrUnsupportedDocumentFormat) {
		t.Errorf("expected ErrUnsupportedDocumentFormat, got %v", err)
	}
}

func TestSubmitVerificationRequest_RollbackOnFailure(t *testing.T) {
	repo := newMockInstitutionRepo()
	repo.failSubmission = true
	svc := service.NewService(repo)
	ctx := context.Background()

	defer func() {
		_ = os.RemoveAll("./uploads")
	}()

	userID := uuid.New()
	repID := uuid.New()
	repo.reps[userID] = &authDomain.InstitutionRepresentativeProfile{
		ID:     repID,
		UserID: userID,
	}

	instID := uuid.New()
	repo.institutions[instID] = &domain.Institution{
		ID:               instID,
		RepresentativeID: &repID,
	}
	repo.profiles[instID] = &domain.InstitutionProfile{InstitutionID: instID}

	pdfBytes := []byte("%PDF-1.4 rollback test %%EOF")
	pngBytes := []byte("\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82")

	regHeader := createTestFileHeader(t, "reg_cert.pdf", pdfBytes)
	licHeader := createTestFileHeader(t, "op_license.png", pngBytes)

	input := service.SubmitVerificationInput{
		LegalName:          "Failure Academy",
		RegistrationNumber: "REG-FAIL",
		RegistrationDate:   time.Now().AddDate(-1, 0, 0),
		RegistrationCertificate: service.DocumentUploadInput{
			Header:           regHeader,
			IssuingAuthority: "Ministry of Education",
		},
		OperationLicense: service.DocumentUploadInput{
			Header:           licHeader,
			IssuingAuthority: "Licensing Board",
		},
	}

	_, err := svc.SubmitVerificationRequest(ctx, userID, instID, input)
	if err == nil {
		t.Fatal("expected error on simulated database failure")
	}

	// Verify no requests were saved
	if len(repo.requestsByID) != 0 {
		t.Errorf("expected 0 requests stored, got %d", len(repo.requestsByID))
	}

	// Verify files cleaned up from ./uploads/documents
	files, _ := os.ReadDir("./uploads/documents")
	if len(files) != 0 {
		t.Errorf("expected 0 uploaded files remaining after rollback, got %d", len(files))
	}
}
