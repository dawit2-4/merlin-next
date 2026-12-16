package service_test

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/auth/service"
	"github.com/google/uuid"
)

// mockTokenGen provides a test token generator.
type mockTokenGen struct{}

func (m *mockTokenGen) GenerateToken(userID uuid.UUID, email string) (string, time.Duration, error) {
	return "mock.jwt.token", 24 * time.Hour, nil
}

// mockAuthRepo implements both domain.UserRepository and domain.ProfileRepository in memory.
type mockAuthRepo struct {
	users          map[uuid.UUID]*domain.User
	usersByEmail   map[string]*domain.User
	learners       map[uuid.UUID]*domain.LearnerProfile
	educators      map[uuid.UUID]*domain.EducatorProfile
	parents        map[uuid.UUID]*domain.ParentProfile
	learnerByUser  map[uuid.UUID]*domain.LearnerProfile
	educatorByUser map[uuid.UUID]*domain.EducatorProfile
	parentByUser   map[uuid.UUID]*domain.ParentProfile
	repByUser      map[uuid.UUID]*domain.InstitutionRepresentativeProfile
	links          map[uuid.UUID][]uuid.UUID // learnerID -> []parentID
	linkMeta       map[[2]uuid.UUID]domain.LearnerParent
	linkCodes      map[uuid.UUID]*domain.ParentLinkCode
	failedAttempts map[uuid.UUID][]time.Time                  // parentProfileID -> attempt times
	childCourses   map[uuid.UUID][]domain.ChildCourseProgress // learner userID -> courses
	fullNames      map[uuid.UUID]string                       // userID -> users.full_name
}

func newMockAuthRepo() *mockAuthRepo {
	return &mockAuthRepo{
		users:          make(map[uuid.UUID]*domain.User),
		usersByEmail:   make(map[string]*domain.User),
		learners:       make(map[uuid.UUID]*domain.LearnerProfile),
		educators:      make(map[uuid.UUID]*domain.EducatorProfile),
		parents:        make(map[uuid.UUID]*domain.ParentProfile),
		learnerByUser:  make(map[uuid.UUID]*domain.LearnerProfile),
		educatorByUser: make(map[uuid.UUID]*domain.EducatorProfile),
		parentByUser:   make(map[uuid.UUID]*domain.ParentProfile),
		repByUser:      make(map[uuid.UUID]*domain.InstitutionRepresentativeProfile),
		links:          make(map[uuid.UUID][]uuid.UUID),
		linkMeta:       make(map[[2]uuid.UUID]domain.LearnerParent),
		linkCodes:      make(map[uuid.UUID]*domain.ParentLinkCode),
		failedAttempts: make(map[uuid.UUID][]time.Time),
		childCourses:   make(map[uuid.UUID][]domain.ChildCourseProgress),
		fullNames:      make(map[uuid.UUID]string),
	}
}

func (m *mockAuthRepo) Create(ctx context.Context, u *domain.User) error {
	m.users[u.ID] = u
	m.usersByEmail[u.Email] = u
	return nil
}

func (m *mockAuthRepo) GetByID(ctx context.Context, id uuid.UUID) (*domain.User, error) {
	if u, ok := m.users[id]; ok {
		return u, nil
	}
	return nil, domain.ErrUserNotFound
}

func (m *mockAuthRepo) GetByEmail(ctx context.Context, email string) (*domain.User, error) {
	if u, ok := m.usersByEmail[email]; ok {
		return u, nil
	}
	return nil, domain.ErrUserNotFound
}

func (m *mockAuthRepo) GetByPhoneNumber(ctx context.Context, phone string) (*domain.User, error) {
	for _, u := range m.users {
		if u.PhoneNumber != nil && *u.PhoneNumber == phone {
			return u, nil
		}
	}
	return nil, domain.ErrUserNotFound
}

func (m *mockAuthRepo) GetWithProfiles(ctx context.Context, id uuid.UUID) (*domain.User, error) {
	return m.GetByID(ctx, id)
}

func (m *mockAuthRepo) Update(ctx context.Context, u *domain.User) error {
	m.users[u.ID] = u
	return nil
}

func (m *mockAuthRepo) UpdateUserFullName(ctx context.Context, userID uuid.UUID, fullName string) error {
	m.fullNames[userID] = fullName
	return nil
}

func (m *mockAuthRepo) UpdateFailedAttempts(ctx context.Context, userID uuid.UUID, attempts int, lockedUntil *time.Time) error {
	if u, ok := m.users[userID]; ok {
		u.FailedLoginAttempts = attempts
		u.LockedUntil = lockedUntil
		return nil
	}
	return domain.ErrUserNotFound
}

func (m *mockAuthRepo) CreateVerificationToken(ctx context.Context, token *domain.EmailVerificationToken) error {
	return nil
}

func (m *mockAuthRepo) GetVerificationTokenByCode(ctx context.Context, email, code string) (*domain.EmailVerificationToken, error) {
	return nil, nil
}

func (m *mockAuthRepo) MarkVerificationTokenUsed(ctx context.Context, id uuid.UUID) error {
	return nil
}

func (m *mockAuthRepo) CreateLearnerProfile(ctx context.Context, p *domain.LearnerProfile) error {
	m.learners[p.ID] = p
	m.learnerByUser[p.UserID] = p
	return nil
}

func (m *mockAuthRepo) UpdateLearnerProfile(ctx context.Context, p *domain.LearnerProfile) error {
	m.learners[p.ID] = p
	m.learnerByUser[p.UserID] = p
	return nil
}

func (m *mockAuthRepo) GetLearnerProfileByUserID(ctx context.Context, userID uuid.UUID) (*domain.LearnerProfile, error) {
	if p, ok := m.learnerByUser[userID]; ok {
		return p, nil
	}
	return nil, domain.ErrLearnerNotFound
}

func (m *mockAuthRepo) GetLearnerProfileByID(ctx context.Context, id uuid.UUID) (*domain.LearnerProfile, error) {
	if p, ok := m.learners[id]; ok {
		return p, nil
	}
	return nil, domain.ErrLearnerNotFound
}

func (m *mockAuthRepo) CreateEducatorProfile(ctx context.Context, p *domain.EducatorProfile) error {
	m.educators[p.ID] = p
	m.educatorByUser[p.UserID] = p
	return nil
}

func (m *mockAuthRepo) GetEducatorProfileByUserID(ctx context.Context, userID uuid.UUID) (*domain.EducatorProfile, error) {
	if p, ok := m.educatorByUser[userID]; ok {
		return p, nil
	}
	return nil, domain.ErrEducatorNotFound
}

func (m *mockAuthRepo) CreateParentProfile(ctx context.Context, p *domain.ParentProfile) error {
	m.parents[p.ID] = p
	m.parentByUser[p.UserID] = p
	return nil
}

func (m *mockAuthRepo) GetParentProfileByUserID(ctx context.Context, userID uuid.UUID) (*domain.ParentProfile, error) {
	if p, ok := m.parentByUser[userID]; ok {
		return p, nil
	}
	return nil, domain.ErrParentNotFound
}

func (m *mockAuthRepo) GetParentProfileByID(ctx context.Context, id uuid.UUID) (*domain.ParentProfile, error) {
	if p, ok := m.parents[id]; ok {
		return p, nil
	}
	return nil, domain.ErrParentNotFound
}

func (m *mockAuthRepo) CreateInstitutionRepresentativeProfile(ctx context.Context, p *domain.InstitutionRepresentativeProfile) error {
	m.repByUser[p.UserID] = p
	return nil
}

func (m *mockAuthRepo) GetInstitutionRepresentativeProfileByUserID(ctx context.Context, userID uuid.UUID) (*domain.InstitutionRepresentativeProfile, error) {
	if p, ok := m.repByUser[userID]; ok {
		return p, nil
	}
	return nil, domain.ErrInstitutionRepNotFound
}

func (m *mockAuthRepo) CountParentsByLearnerID(ctx context.Context, learnerID uuid.UUID) (int64, error) {
	return int64(len(m.links[learnerID])), nil
}

func (m *mockAuthRepo) IsParentLinkedToLearner(ctx context.Context, learnerID, parentID uuid.UUID) (bool, error) {
	for _, pid := range m.links[learnerID] {
		if pid == parentID {
			return true, nil
		}
	}
	return false, nil
}

func (m *mockAuthRepo) LinkParentToLearner(ctx context.Context, link *domain.LearnerParent) error {
	m.links[link.LearnerProfileID] = append(m.links[link.LearnerProfileID], link.ParentProfileID)
	m.linkMeta[[2]uuid.UUID{link.LearnerProfileID, link.ParentProfileID}] = *link
	return nil
}

func (m *mockAuthRepo) GetParentsByLearnerID(ctx context.Context, learnerID uuid.UUID) ([]domain.ParentProfile, error) {
	var result []domain.ParentProfile
	for _, pid := range m.links[learnerID] {
		if p, ok := m.parents[pid]; ok {
			result = append(result, *p)
		}
	}
	return result, nil
}

func (m *mockAuthRepo) GetLearnersByParentID(ctx context.Context, parentID uuid.UUID) ([]domain.LearnerProfile, error) {
	var result []domain.LearnerProfile
	for lid, parents := range m.links {
		for _, pid := range parents {
			if pid == parentID {
				if l, ok := m.learners[lid]; ok {
					result = append(result, *l)
				}
			}
		}
	}
	return result, nil
}

// ================= UNIT TESTS =================

func TestPasswordComplexity(t *testing.T) {
	repo := newMockAuthRepo()
	svc := service.NewService(repo, repo, &mockTokenGen{}, nil)
	ctx := context.Background()

	tests := []struct {
		name     string
		password string
		wantErr  error
	}{
		{"too short (<8)", "Ab1!", domain.ErrInvalidPasswordComplexity},
		{"missing capital", "password123!", domain.ErrInvalidPasswordComplexity},
		{"missing lowercase", "PASSWORD123!", domain.ErrInvalidPasswordComplexity},
		{"missing digit", "Password!!!!", domain.ErrInvalidPasswordComplexity},
		{"missing special char", "Password123", domain.ErrInvalidPasswordComplexity},
		{"valid password", "P@ssw0rd123", nil},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			_, err := svc.Register(ctx, "valid@example.com", tt.password, nil)
			if tt.wantErr != nil && err != tt.wantErr {
				t.Errorf("expected error %v, got %v", tt.wantErr, err)
			}
			if tt.wantErr == nil && err != nil {
				t.Errorf("expected success, got error %v", err)
			}
		})
	}
}

func TestEmailValidation(t *testing.T) {
	repo := newMockAuthRepo()
	svc := service.NewService(repo, repo, &mockTokenGen{}, nil)
	ctx := context.Background()

	invalidEmails := []string{
		"not-an-email",
		"@missingusername.com",
		"missingat.com",
		"spaces in@email.com",
		"",
	}

	for _, email := range invalidEmails {
		_, err := svc.Register(ctx, email, "ValidP@ss123", nil)
		if err != domain.ErrInvalidEmailFormat {
			t.Errorf("expected ErrInvalidEmailFormat for '%s', got %v", email, err)
		}
	}
}

func TestLogin(t *testing.T) {
	repo := newMockAuthRepo()
	svc := service.NewService(repo, repo, &mockTokenGen{}, nil)
	ctx := context.Background()

	// 1. Register a user
	validPassword := "Str0ngP@ssword!"
	_, err := svc.Register(ctx, "login-test@example.com", validPassword, nil)
	if err != nil {
		t.Fatalf("failed to register user: %v", err)
	}

	// 2. Successful Login
	result, err := svc.Login(ctx, "login-test@example.com", validPassword)
	if err != nil {
		t.Fatalf("expected successful login, got %v", err)
	}
	if result.AccessToken != "mock.jwt.token" {
		t.Errorf("expected access token 'mock.jwt.token', got '%s'", result.AccessToken)
	}
	if result.User.Email != "login-test@example.com" {
		t.Errorf("expected user email 'login-test@example.com', got '%s'", result.User.Email)
	}

	// 3. Failed Login - Wrong Password
	_, err = svc.Login(ctx, "login-test@example.com", "WrongP@ss123")
	if !errors.Is(err, domain.ErrInvalidCredentials) {
		t.Errorf("expected ErrInvalidCredentials for wrong password, got %v", err)
	}

	// 4. Failed Login - Non-existent user
	_, err = svc.Login(ctx, "nonexistent@example.com", validPassword)
	if !errors.Is(err, domain.ErrInvalidCredentials) {
		t.Errorf("expected ErrInvalidCredentials for nonexistent user, got %v", err)
	}
}

func TestLearnerParentMaxTwoConstraint(t *testing.T) {
	repo := newMockAuthRepo()
	svc := service.NewService(repo, repo, &mockTokenGen{}, nil)
	ctx := context.Background()

	// 1. Create learner user + profile
	learnerUser, _ := svc.Register(ctx, "learner@example.com", "Secret123!", nil)
	learnerProfile, err := svc.CreateLearnerProfile(ctx, learnerUser.ID, service.CreateLearnerInput{
		FirstName:   "Leo",
		LastName:    "Student",
		GradeLevel:  "Grade 9",
		DateOfBirth: time.Date(2009, 1, 1, 0, 0, 0, 0, time.UTC),
	})
	if err != nil {
		t.Fatalf("failed to create learner profile: %v", err)
	}

	// 2. Create 3 parent users + profiles
	parentUser1, _ := svc.Register(ctx, "parent1@example.com", "Secret123!", nil)
	parentProfile1, _ := svc.CreateParentProfile(ctx, parentUser1.ID)

	parentUser2, _ := svc.Register(ctx, "parent2@example.com", "Secret123!", nil)
	parentProfile2, _ := svc.CreateParentProfile(ctx, parentUser2.ID)

	parentUser3, _ := svc.Register(ctx, "parent3@example.com", "Secret123!", nil)
	parentProfile3, _ := svc.CreateParentProfile(ctx, parentUser3.ID)

	// Invariant: Cannot link self as parent
	selfParentProfile, _ := svc.CreateParentProfile(ctx, learnerUser.ID)
	if err := svc.LinkParentToLearner(ctx, learnerProfile.ID, selfParentProfile.ID, "self"); err != domain.ErrSelfParentLinkInvalid {
		t.Errorf("expected ErrSelfParentLinkInvalid, got %v", err)
	}

	// 3. Link 1st parent -> Should succeed
	if err := svc.LinkParentToLearner(ctx, learnerProfile.ID, parentProfile1.ID, "mother"); err != nil {
		t.Fatalf("expected 1st parent link to succeed, got %v", err)
	}

	// Invariant: Cannot link the same parent twice
	if err := svc.LinkParentToLearner(ctx, learnerProfile.ID, parentProfile1.ID, "mother"); err != domain.ErrParentAlreadyLinked {
		t.Errorf("expected ErrParentAlreadyLinked, got %v", err)
	}

	// 4. Link 2nd parent -> Should succeed
	if err := svc.LinkParentToLearner(ctx, learnerProfile.ID, parentProfile2.ID, "father"); err != nil {
		t.Fatalf("expected 2nd parent link to succeed, got %v", err)
	}

	// 5. Link 3rd parent -> MUST FAIL with ErrMaxParentsReached
	err = svc.LinkParentToLearner(ctx, learnerProfile.ID, parentProfile3.ID, "guardian")
	if err != domain.ErrMaxParentsReached {
		t.Fatalf("expected ErrMaxParentsReached, got: %v", err)
	}
}

func TestLoginRateLimiting(t *testing.T) {
	repo := newMockAuthRepo()
	svc := service.NewService(repo, repo, &mockTokenGen{}, nil)
	ctx := context.Background()

	email := "ratelimit-test@example.com"
	correctPassword := "Str0ngP@ssword!"
	wrongPassword := "WrongP@ssword!"

	_, err := svc.Register(ctx, email, correctPassword, nil)
	if err != nil {
		t.Fatalf("failed to register user: %v", err)
	}

	// 1. Attempts 1 to 4 fail with ErrInvalidCredentials
	for i := 1; i <= 4; i++ {
		_, err := svc.Login(ctx, email, wrongPassword)
		if !errors.Is(err, domain.ErrInvalidCredentials) {
			t.Errorf("attempt %d: expected ErrInvalidCredentials, got %v", i, err)
		}
	}

	// 2. Attempt 5 fails and locks the account for 5 minutes
	_, err = svc.Login(ctx, email, wrongPassword)
	if !errors.Is(err, domain.ErrAccountLocked) {
		t.Fatalf("attempt 5: expected ErrAccountLocked, got %v", err)
	}

	// 3. Attempt 6 (any further attempt) is blocked, even with correct password
	_, err = svc.Login(ctx, email, correctPassword)
	if !errors.Is(err, domain.ErrAccountLocked) {
		t.Fatalf("while locked: expected ErrAccountLocked even with correct password, got %v", err)
	}

	// 4. Test when 5 minute blockage is up: reset failed_login_attempts and locked_until
	user, _ := repo.GetByEmail(ctx, email)
	past := time.Now().UTC().Add(-6 * time.Minute)
	user.LockedUntil = &past

	// Now logging in with correct password should unlock, reset attempts, and succeed
	result, err := svc.Login(ctx, email, correctPassword)
	if err != nil {
		t.Fatalf("expected successful login after lock expired, got %v", err)
	}
	if result == nil || result.AccessToken == "" {
		t.Fatalf("expected valid login result after lock expired")
	}

	// Verify failed_login_attempts and locked_until are reset
	updatedUser, _ := repo.GetByEmail(ctx, email)
	if updatedUser.FailedLoginAttempts != 0 {
		t.Errorf("expected failed_login_attempts = 0, got %d", updatedUser.FailedLoginAttempts)
	}
	if updatedUser.LockedUntil != nil {
		t.Errorf("expected locked_until = nil, got %v", updatedUser.LockedUntil)
	}
}

func TestLoginResetOnSuccessBeforeFifthAttempt(t *testing.T) {
	repo := newMockAuthRepo()
	svc := service.NewService(repo, repo, &mockTokenGen{}, nil)
	ctx := context.Background()

	email := "reset-test@example.com"
	correctPassword := "Str0ngP@ssword!"
	wrongPassword := "WrongP@ssword!"

	_, err := svc.Register(ctx, email, correctPassword, nil)
	if err != nil {
		t.Fatalf("failed to register: %v", err)
	}

	// Fail 3 times
	for i := 1; i <= 3; i++ {
		_, _ = svc.Login(ctx, email, wrongPassword)
	}

	user, _ := repo.GetByEmail(ctx, email)
	if user.FailedLoginAttempts != 3 {
		t.Fatalf("expected 3 failed attempts, got %d", user.FailedLoginAttempts)
	}

	// 4th attempt is correct
	_, err = svc.Login(ctx, email, correctPassword)
	if err != nil {
		t.Fatalf("expected success on correct password, got %v", err)
	}

	// Should be reset to 0
	user, _ = repo.GetByEmail(ctx, email)
	if user.FailedLoginAttempts != 0 {
		t.Errorf("expected reset to 0 failed attempts, got %d", user.FailedLoginAttempts)
	}
}

func TestCreateInstitutionRepresentativeProfile(t *testing.T) {
	repo := newMockAuthRepo()
	svc := service.NewService(repo, repo, &mockTokenGen{}, nil)
	ctx := context.Background()

	// 1. Nonexistent user should fail with ErrUserNotFound
	nonExistentID := uuid.New()
	_, err := svc.CreateInstitutionRepresentativeProfile(ctx, nonExistentID)
	if !errors.Is(err, domain.ErrUserNotFound) {
		t.Errorf("expected ErrUserNotFound, got %v", err)
	}

	// 2. Register valid user
	user, err := svc.Register(ctx, "rep@adadiko.test", "P@ssword123!", nil)
	if err != nil {
		t.Fatalf("failed to register user: %v", err)
	}

	// 3. Successful profile creation
	profile, err := svc.CreateInstitutionRepresentativeProfile(ctx, user.ID)
	if err != nil {
		t.Fatalf("expected successful creation, got %v", err)
	}
	if profile.UserID != user.ID {
		t.Errorf("expected UserID %s, got %s", user.ID, profile.UserID)
	}

	// 4. Duplicate profile creation should fail with ErrProfileAlreadyExists
	_, err = svc.CreateInstitutionRepresentativeProfile(ctx, user.ID)
	if !errors.Is(err, domain.ErrProfileAlreadyExists) {
		t.Errorf("expected ErrProfileAlreadyExists, got %v", err)
	}
}

// TestUpdateLearnerProfile covers the profile-edit endpoint's service:
// partial updates, validation, grade-change verification reset, and
// users.full_name sync. The profile is resolved by the authenticated
// user ID, so there is no way to edit someone else's profile.
func TestUpdateLearnerProfile(t *testing.T) {
	ctx := context.Background()
	repo := newMockAuthRepo()
	svc := service.NewService(repo, repo, &mockTokenGen{}, nil)
	userID := uuid.New()
	verifiedAt := time.Now().Add(-24 * time.Hour)
	profile := &domain.LearnerProfile{
		ID: uuid.New(), UserID: userID,
		FirstName: "Aster", LastName: "Bekele", GradeLevel: "Grade 9",
		GradeLevelVerified: true, GradeLevelVerifiedAt: &verifiedAt,
		VerificationStatus: "approved", Status: "active",
	}
	if err := repo.CreateLearnerProfile(ctx, profile); err != nil {
		t.Fatalf("seed profile: %v", err)
	}
	str := func(s string) *string { return &s }

	// Partial update: only the first name changes; grade verification
	// survives because the grade did not change.
	updated, err := svc.UpdateLearnerProfile(ctx, userID, service.UpdateLearnerProfileInput{
		FirstName: str("  Aster-Mariam "),
	})
	if err != nil {
		t.Fatalf("update name: %v", err)
	}
	if updated.FirstName != "Aster-Mariam" || updated.LastName != "Bekele" || updated.GradeLevel != "Grade 9" {
		t.Errorf("partial update = %+v, want trimmed first name only", updated)
	}
	if !updated.GradeLevelVerified || updated.VerificationStatus != "approved" {
		t.Errorf("verification must survive a name-only edit, got verified=%v status=%q",
			updated.GradeLevelVerified, updated.VerificationStatus)
	}
	if repo.fullNames[userID] != "Aster-Mariam Bekele" {
		t.Errorf("full_name sync = %q, want %q", repo.fullNames[userID], "Aster-Mariam Bekele")
	}

	// Grade change resets verification to pending.
	updated, err = svc.UpdateLearnerProfile(ctx, userID, service.UpdateLearnerProfileInput{
		GradeLevel: str("Grade 10"),
	})
	if err != nil {
		t.Fatalf("update grade: %v", err)
	}
	if updated.GradeLevel != "Grade 10" || updated.GradeLevelVerified ||
		updated.GradeLevelVerifiedAt != nil || updated.VerificationStatus != "pending" {
		t.Errorf("grade change must reset verification, got %+v", updated)
	}

	// Validation: empty and over-long fields are rejected, nothing saved.
	if _, err := svc.UpdateLearnerProfile(ctx, userID, service.UpdateLearnerProfileInput{
		FirstName: str("   "),
	}); !errors.Is(err, domain.ErrInvalidProfileField) {
		t.Errorf("blank first name: err = %v, want ErrInvalidProfileField", err)
	}
	long := make([]byte, 101)
	for i := range long {
		long[i] = 'a'
	}
	if _, err := svc.UpdateLearnerProfile(ctx, userID, service.UpdateLearnerProfileInput{
		LastName: str(string(long)),
	}); !errors.Is(err, domain.ErrInvalidProfileField) {
		t.Errorf("over-long last name: err = %v, want ErrInvalidProfileField", err)
	}

	// A user without a learner profile gets ErrLearnerNotFound — there is
	// no path to edit another user's profile.
	if _, err := svc.UpdateLearnerProfile(ctx, uuid.New(), service.UpdateLearnerProfileInput{
		FirstName: str("Nope"),
	}); !errors.Is(err, domain.ErrLearnerNotFound) {
		t.Errorf("missing profile: err = %v, want ErrLearnerNotFound", err)
	}
}

// TestUpdateLearnerProfileAtomicity proves a request mixing valid and
// invalid fields changes nothing: not the profile fields, not the
// verification state, not users.full_name.
func TestUpdateLearnerProfileAtomicity(t *testing.T) {
	ctx := context.Background()
	repo := newMockAuthRepo()
	svc := service.NewService(repo, repo, &mockTokenGen{}, nil)
	userID := uuid.New()
	verifiedAt := time.Now().Add(-24 * time.Hour)
	profile := &domain.LearnerProfile{
		ID: uuid.New(), UserID: userID,
		FirstName: "Aster", LastName: "Bekele", GradeLevel: "Grade 9",
		GradeLevelVerified: true, GradeLevelVerifiedAt: &verifiedAt,
		VerificationStatus: "approved", Status: "active",
	}
	if err := repo.CreateLearnerProfile(ctx, profile); err != nil {
		t.Fatalf("seed profile: %v", err)
	}
	repo.fullNames[userID] = "Aster Bekele"
	str := func(s string) *string { return &s }

	// Valid first name + invalid (blank) last name: nothing may change.
	if _, err := svc.UpdateLearnerProfile(ctx, userID, service.UpdateLearnerProfileInput{
		FirstName: str("Changed"),
		LastName:  str("   "),
	}); !errors.Is(err, domain.ErrInvalidProfileField) {
		t.Fatalf("mixed valid/invalid: err = %v, want ErrInvalidProfileField", err)
	}
	stored, err := repo.GetLearnerProfileByUserID(ctx, userID)
	if err != nil {
		t.Fatalf("reload profile: %v", err)
	}
	if stored.FirstName != "Aster" || stored.LastName != "Bekele" || stored.GradeLevel != "Grade 9" {
		t.Errorf("failed update partially modified the profile: %+v", stored)
	}
	if repo.fullNames[userID] != "Aster Bekele" {
		t.Errorf("failed update changed full_name to %q", repo.fullNames[userID])
	}

	// Valid grade change + invalid name: the grade and its verification
	// state must both survive untouched.
	if _, err := svc.UpdateLearnerProfile(ctx, userID, service.UpdateLearnerProfileInput{
		FirstName:  str(""),
		GradeLevel: str("Grade 12"),
	}); !errors.Is(err, domain.ErrInvalidProfileField) {
		t.Fatalf("invalid name + grade change: err = %v, want ErrInvalidProfileField", err)
	}
	stored, err = repo.GetLearnerProfileByUserID(ctx, userID)
	if err != nil {
		t.Fatalf("reload profile: %v", err)
	}
	if stored.GradeLevel != "Grade 9" || !stored.GradeLevelVerified ||
		stored.VerificationStatus != "approved" || stored.GradeLevelVerifiedAt == nil {
		t.Errorf("failed update touched grade/verification: %+v", stored)
	}
}

// ================= PARENT LINKING MOCK =================

func (m *mockAuthRepo) UnlinkParentFromLearner(ctx context.Context, learnerID, parentID uuid.UUID) error {
	parents := m.links[learnerID]
	for i, pid := range parents {
		if pid == parentID {
			m.links[learnerID] = append(parents[:i], parents[i+1:]...)
			delete(m.linkMeta, [2]uuid.UUID{learnerID, parentID})
			return nil
		}
	}
	return domain.ErrParentLinkNotFound
}

func (m *mockAuthRepo) GetLinkedParents(ctx context.Context, learnerID uuid.UUID) ([]domain.LinkedParent, error) {
	result := []domain.LinkedParent{}
	for _, pid := range m.links[learnerID] {
		meta := m.linkMeta[[2]uuid.UUID{learnerID, pid}]
		displayName := ""
		if parent, ok := m.parents[pid]; ok {
			displayName = m.fullNames[parent.UserID]
		}
		result = append(result, domain.LinkedParent{
			ParentProfileID:  pid,
			DisplayName:      displayName,
			RelationshipType: meta.RelationshipType,
			LinkedAt:         meta.CreatedAt,
		})
	}
	return result, nil
}

func (m *mockAuthRepo) GetLinkedChildren(ctx context.Context, parentID uuid.UUID) ([]domain.LinkedChild, error) {
	result := []domain.LinkedChild{}
	for learnerID, parents := range m.links {
		for _, pid := range parents {
			if pid != parentID {
				continue
			}
			learner := m.learners[learnerID]
			meta := m.linkMeta[[2]uuid.UUID{learnerID, parentID}]
			result = append(result, domain.LinkedChild{
				LearnerProfileID: learnerID,
				FirstName:        learner.FirstName,
				LastName:         learner.LastName,
				RelationshipType: meta.RelationshipType,
				LinkedAt:         meta.CreatedAt,
				LearnerUserID:    learner.UserID,
			})
		}
	}
	return result, nil
}

func (m *mockAuthRepo) GetChildCourseProgress(ctx context.Context, learnerUserID uuid.UUID) ([]domain.ChildCourseProgress, error) {
	return m.childCourses[learnerUserID], nil
}

func (m *mockAuthRepo) ReplaceParentLinkCode(ctx context.Context, code *domain.ParentLinkCode) error {
	now := time.Now().UTC()
	for _, existing := range m.linkCodes {
		if existing.LearnerProfileID == code.LearnerProfileID && existing.UsedAt == nil {
			existing.UsedAt = &now
		}
	}
	m.linkCodes[code.ID] = code
	return nil
}

func (m *mockAuthRepo) GetParentLinkCodeByHash(ctx context.Context, codeHash string) (*domain.ParentLinkCode, error) {
	for _, code := range m.linkCodes {
		if code.CodeHash == codeHash {
			return code, nil
		}
	}
	return nil, domain.ErrLinkCodeInvalid
}

func (m *mockAuthRepo) ConsumeLinkCodeAndLink(ctx context.Context, codeID uuid.UUID, link *domain.LearnerParent) error {
	code, ok := m.linkCodes[codeID]
	if !ok || code.UsedAt != nil {
		return domain.ErrLinkCodeUsed
	}
	now := time.Now().UTC()
	code.UsedAt = &now
	code.UsedByParentProfileID = &link.ParentProfileID
	return m.LinkParentToLearner(ctx, link)
}

func (m *mockAuthRepo) RecordFailedLinkCodeAttempt(ctx context.Context, parentProfileID uuid.UUID) error {
	m.failedAttempts[parentProfileID] = append(m.failedAttempts[parentProfileID], time.Now().UTC())
	return nil
}

func (m *mockAuthRepo) CountRecentFailedLinkCodeAttempts(ctx context.Context, parentProfileID uuid.UUID, since time.Time) (int64, error) {
	var count int64
	for _, at := range m.failedAttempts[parentProfileID] {
		if !at.Before(since) {
			count++
		}
	}
	return count, nil
}
