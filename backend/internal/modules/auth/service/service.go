package service

import (
	"context"
	"crypto/rand"
	"fmt"
	"math/big"
	"strings"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/email"
	"github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

type CreateLearnerInput struct {
	FirstName                string
	LastName                 string
	GradeLevel               string
	DateOfBirth              time.Time
	VerificationDocumentURL  string
	VerificationDocumentName string
	VerificationDocumentType string
}

// UpdateLearnerProfileInput carries the safe, editable learner profile
// fields. Nil fields are left unchanged. Email, date of birth, and
// verification fields are deliberately not editable here.
type UpdateLearnerProfileInput struct {
	FirstName  *string
	LastName   *string
	GradeLevel *string
}

type CreateEducatorInput struct {
	DisplayName          string
	Headline             string
	Bio                  string
	QualificationSummary string
	YearsOfExperience    int
}

// TokenGenerator defines the abstraction for generating auth tokens (e.g. JWT).
type TokenGenerator interface {
	GenerateToken(userID uuid.UUID, email string) (string, time.Duration, error)
}

// LoginResult contains the authenticated user and token payload.
type LoginResult struct {
	User        *domain.User `json:"user"`
	AccessToken string       `json:"access_token"`
	TokenType   string       `json:"token_type"`
	ExpiresIn   int64        `json:"expires_in"` // seconds
}

// Service defines domain use-cases for auth, user management, and profile associations.
type Service interface {
	Register(ctx context.Context, email, password string, phoneNumber *string) (*domain.User, error)
	Login(ctx context.Context, email, password string) (*LoginResult, error)
	GetUserByID(ctx context.Context, id uuid.UUID) (*domain.User, error)
	GetUserWithProfiles(ctx context.Context, id uuid.UUID) (*domain.User, error)

	VerifyEmail(ctx context.Context, email, code string) (*domain.User, error)
	ResendVerification(ctx context.Context, email string) error

	CreateLearnerProfile(ctx context.Context, userID uuid.UUID, input CreateLearnerInput) (*domain.LearnerProfile, error)
	// UpdateLearnerProfile edits the signed-in learner's own profile
	// (name, grade level). Owner-only by construction: the profile is
	// loaded by the authenticated user ID, never a client-supplied one.
	UpdateLearnerProfile(ctx context.Context, userID uuid.UUID, input UpdateLearnerProfileInput) (*domain.LearnerProfile, error)
	CreateEducatorProfile(ctx context.Context, userID uuid.UUID, input CreateEducatorInput) (*domain.EducatorProfile, error)
	CreateParentProfile(ctx context.Context, userID uuid.UUID) (*domain.ParentProfile, error)
	CreateInstitutionRepresentativeProfile(ctx context.Context, userID uuid.UUID) (*domain.InstitutionRepresentativeProfile, error)
	GetInstitutionRepresentativeProfile(ctx context.Context, userID uuid.UUID) (*domain.InstitutionRepresentativeProfile, error)

	// LinkParentToLearner is the internal link invariant check. It is
	// not exposed over HTTP: the only way to create a link is redeeming
	// a learner-generated code (RedeemParentLinkCode).
	LinkParentToLearner(ctx context.Context, learnerProfileID, parentProfileID uuid.UUID, relationshipType string) error
	GetLearnerParents(ctx context.Context, learnerProfileID uuid.UUID) ([]domain.ParentProfile, error)
	GetParentLearners(ctx context.Context, parentProfileID uuid.UUID) ([]domain.LearnerProfile, error)

	// Parent linking via learner-generated codes. Every method resolves
	// the caller's own profile from the authenticated user ID; no
	// client-supplied profile ID is trusted for the caller's side.
	GenerateParentLinkCode(ctx context.Context, userID uuid.UUID) (*GeneratedParentLinkCode, error)
	RedeemParentLinkCode(ctx context.Context, userID uuid.UUID, code, relationshipType string) (*domain.LinkedChild, error)
	ListMyParents(ctx context.Context, userID uuid.UUID) ([]domain.LinkedParent, error)
	ListMyChildren(ctx context.Context, userID uuid.UUID) ([]domain.LinkedChild, error)
	GetMyChildProgress(ctx context.Context, userID, learnerProfileID uuid.UUID) (*domain.LinkedChild, error)
	UnlinkParent(ctx context.Context, userID, parentProfileID uuid.UUID) error
	UnlinkChild(ctx context.Context, userID, learnerProfileID uuid.UUID) error
	IsAccountLocked(ctx context.Context, email string) (bool, error)
}

type authService struct {
	userRepo    domain.UserRepository
	profileRepo domain.ProfileRepository
	tokenGen    TokenGenerator
	mailer      email.Mailer
}

func NewService(userRepo domain.UserRepository, profileRepo domain.ProfileRepository, tokenGen TokenGenerator, mailer email.Mailer) Service {
	return &authService{
		userRepo:    userRepo,
		profileRepo: profileRepo,
		tokenGen:    tokenGen,
		mailer:      mailer,
	}
}

func (s *authService) Register(ctx context.Context, email, password string, phoneNumber *string) (*domain.User, error) {
	cleanEmail := strings.TrimSpace(strings.ToLower(email))

	// 1. Validate email format
	if err := domain.ValidateEmail(cleanEmail); err != nil {
		return nil, err
	}

	// 2. Validate password complexity: min 8 chars, 1 uppercase, 1 lowercase, 1 digit, 1 special char
	if err := domain.ValidatePassword(password); err != nil {
		return nil, err
	}

	// 3. Verify email uniqueness
	if _, err := s.userRepo.GetByEmail(ctx, cleanEmail); err == nil {
		return nil, domain.ErrEmailAlreadyExists
	}

	// 4. Verify phone uniqueness if provided
	if phoneNumber != nil && *phoneNumber != "" {
		if _, err := s.userRepo.GetByPhoneNumber(ctx, *phoneNumber); err == nil {
			return nil, domain.ErrPhoneAlreadyExists
		}
	}

	// 5. Hash password
	hashedBytes, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}

	user := &domain.User{
		ID:           uuid.New(),
		Email:        cleanEmail,
		PasswordHash: string(hashedBytes),
		PhoneNumber:  phoneNumber,
	}

	if err := s.userRepo.Create(ctx, user); err != nil {
		if strings.Contains(strings.ToLower(err.Error()), "duplicate") ||
			strings.Contains(strings.ToLower(err.Error()), "unique") {
			return nil, domain.ErrEmailAlreadyExists
		}
		return nil, err
	}

	// 6. Generate 6-digit verification code
	codeNum, _ := rand.Int(rand.Reader, big.NewInt(900000))
	code := fmt.Sprintf("%06d", codeNum.Int64()+100000)

	tokenObj := &domain.EmailVerificationToken{
		ID:        uuid.New(),
		UserID:    user.ID,
		Email:     user.Email,
		Code:      code,
		ExpiresAt: time.Now().UTC().Add(24 * time.Hour),
	}
	_ = s.userRepo.CreateVerificationToken(ctx, tokenObj)

	// 7. Dispatch verification email via mailer
	if s.mailer != nil {
		_ = s.mailer.SendVerificationEmail(ctx, user.Email, "", code)
	}

	return user, nil
}

func (s *authService) VerifyEmail(ctx context.Context, email, code string) (*domain.User, error) {
	cleanEmail := strings.TrimSpace(strings.ToLower(email))
	cleanCode := strings.TrimSpace(code)

	if cleanEmail == "" || cleanCode == "" {
		return nil, domain.ErrInvalidVerificationCode
	}

	token, err := s.userRepo.GetVerificationTokenByCode(ctx, cleanEmail, cleanCode)
	if err != nil || token == nil {
		return nil, domain.ErrInvalidVerificationCode
	}

	if err != nil || token == nil {
		return nil, domain.ErrInvalidVerificationCode
	}

	if time.Now().UTC().After(token.ExpiresAt) {
		return nil, domain.ErrInvalidVerificationCode
	}

	user, err := s.userRepo.GetByID(ctx, token.UserID)
	if err != nil {
		return nil, domain.ErrUserNotFound
	}

	now := time.Now().UTC()
	user.EmailVerified = true
	user.EmailVerifiedAt = &now

	if err := s.userRepo.Update(ctx, user); err != nil {
		return nil, err
	}

	_ = s.userRepo.MarkVerificationTokenUsed(ctx, token.ID)

	return user, nil
}

func (s *authService) ResendVerification(ctx context.Context, email string) error {
	cleanEmail := strings.TrimSpace(strings.ToLower(email))
	user, err := s.userRepo.GetByEmail(ctx, cleanEmail)
	if err != nil {
		return nil // Anti-enumeration
	}

	if user.EmailVerified {
		return domain.ErrEmailAlreadyVerified
	}

	codeNum, _ := rand.Int(rand.Reader, big.NewInt(900000))
	code := fmt.Sprintf("%06d", codeNum.Int64()+100000)

	tokenObj := &domain.EmailVerificationToken{
		ID:        uuid.New(),
		UserID:    user.ID,
		Email:     user.Email,
		Code:      code,
		ExpiresAt: time.Now().UTC().Add(24 * time.Hour),
	}
	if err := s.userRepo.CreateVerificationToken(ctx, tokenObj); err != nil {
		return err
	}

	if s.mailer != nil {
		return s.mailer.SendVerificationEmail(ctx, user.Email, "", code)
	}

	return nil
}

func (s *authService) Login(ctx context.Context, email, password string) (*LoginResult, error) {
	cleanEmail := strings.TrimSpace(strings.ToLower(email))

	// 1. Validate email format
	if err := domain.ValidateEmail(cleanEmail); err != nil {
		return nil, domain.ErrInvalidCredentials
	}

	// 2. Find user by email
	user, err := s.userRepo.GetByEmail(ctx, cleanEmail)
	if err != nil {
		// Return generic invalid credentials error to prevent user enumeration
		return nil, domain.ErrInvalidCredentials
	}

	now := time.Now().UTC()

	// 3. Check if account is locked
	if user.LockedUntil != nil {
		if now.Before(*user.LockedUntil) {
			return nil, fmt.Errorf("%w: please come back after 5 minutes", domain.ErrAccountLocked)
		}

		// 5 minute blockage is up: reset failed_login_attempts and locked_until to allow 5 fresh attempts
		user.FailedLoginAttempts = 0
		user.LockedUntil = nil
		_ = s.userRepo.UpdateFailedAttempts(ctx, user.ID, 0, nil)
	}

	// 4. Compare password
	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(password)); err != nil {
		newAttempts := user.FailedLoginAttempts + 1
		if newAttempts >= 5 {
			lockUntil := now.Add(5 * time.Minute)
			user.FailedLoginAttempts = 5
			user.LockedUntil = &lockUntil
			_ = s.userRepo.UpdateFailedAttempts(ctx, user.ID, 5, &lockUntil)
			return nil, fmt.Errorf("%w: please come back after 5 minutes", domain.ErrAccountLocked)
		}

		user.FailedLoginAttempts = newAttempts
		_ = s.userRepo.UpdateFailedAttempts(ctx, user.ID, newAttempts, nil)
		return nil, domain.ErrInvalidCredentials
	}

	// 5. Correct combination before 5th attempt or after lock expired:
	// reset failed_login_attempts and locked_until
	if user.FailedLoginAttempts > 0 || user.LockedUntil != nil {
		user.FailedLoginAttempts = 0
		user.LockedUntil = nil
		_ = s.userRepo.UpdateFailedAttempts(ctx, user.ID, 0, nil)
	}

	// 6. Load full user entity with attached profiles
	if userWithProfiles, err := s.userRepo.GetWithProfiles(ctx, user.ID); err == nil && userWithProfiles != nil {
		user = userWithProfiles
	}

	// 7. Generate token
	if s.tokenGen == nil {
		return &LoginResult{
			User: user,
		}, nil
	}

	token, duration, err := s.tokenGen.GenerateToken(user.ID, user.Email)
	if err != nil {
		return nil, err
	}

	return &LoginResult{
		User:        user,
		AccessToken: token,
		TokenType:   "Bearer",
		ExpiresIn:   int64(duration.Seconds()),
	}, nil
}

func (s *authService) GetUserByID(ctx context.Context, id uuid.UUID) (*domain.User, error) {
	return s.userRepo.GetByID(ctx, id)
}

func (s *authService) GetUserWithProfiles(ctx context.Context, id uuid.UUID) (*domain.User, error) {
	return s.userRepo.GetWithProfiles(ctx, id)
}

func (s *authService) CreateLearnerProfile(ctx context.Context, userID uuid.UUID, input CreateLearnerInput) (*domain.LearnerProfile, error) {
	if _, err := s.userRepo.GetByID(ctx, userID); err != nil {
		return nil, err
	}

	if existing, err := s.profileRepo.GetLearnerProfileByUserID(ctx, userID); err == nil && existing != nil {
		existing.FirstName = input.FirstName
		existing.LastName = input.LastName
		existing.GradeLevel = input.GradeLevel
		existing.DateOfBirth = input.DateOfBirth
		if input.VerificationDocumentURL != "" {
			existing.VerificationDocumentURL = input.VerificationDocumentURL
			existing.VerificationDocumentName = input.VerificationDocumentName
			existing.VerificationDocumentType = input.VerificationDocumentType
			existing.GradeLevelVerified = false
			existing.GradeLevelVerifiedAt = nil
			existing.VerificationStatus = "pending"
		}
		if err := s.profileRepo.UpdateLearnerProfile(ctx, existing); err != nil {
			return nil, err
		}
		return existing, nil
	}

	profile := &domain.LearnerProfile{
		ID:                       uuid.New(),
		UserID:                   userID,
		FirstName:                input.FirstName,
		LastName:                 input.LastName,
		GradeLevel:               input.GradeLevel,
		DateOfBirth:              input.DateOfBirth,
		VerificationDocumentURL:  input.VerificationDocumentURL,
		VerificationDocumentName: input.VerificationDocumentName,
		VerificationDocumentType: input.VerificationDocumentType,
		VerificationStatus:       "pending",
		GradeLevelVerified:       false,
		Status:                   "active",
	}

	if err := s.profileRepo.CreateLearnerProfile(ctx, profile); err != nil {
		return nil, err
	}

	return profile, nil
}

// UpdateLearnerProfile edits the signed-in learner's own profile. Only
// the safe plain fields are editable: first name, last name, grade
// level. Email (needs a verification flow), date of birth, and the
// verification fields are never touched. Changing the grade level
// resets grade verification to pending — a verified claim must not
// survive changing the grade it was verified for. users.full_name is
// kept in sync so course rosters and cards show the current name.
func (s *authService) UpdateLearnerProfile(ctx context.Context, userID uuid.UUID, input UpdateLearnerProfileInput) (*domain.LearnerProfile, error) {
	profile, err := s.profileRepo.GetLearnerProfileByUserID(ctx, userID)
	if err != nil {
		return nil, err
	}

	clean := func(value *string, field string, maxLen int) (string, bool, error) {
		if value == nil {
			return "", false, nil
		}
		trimmed := strings.TrimSpace(*value)
		if trimmed == "" {
			return "", false, fmt.Errorf("%w: %s must not be empty", domain.ErrInvalidProfileField, field)
		}
		if len([]rune(trimmed)) > maxLen {
			return "", false, fmt.Errorf("%w: %s must be at most %d characters", domain.ErrInvalidProfileField, field, maxLen)
		}
		return trimmed, true, nil
	}

	// Validate every provided field before mutating anything, so a
	// request mixing valid and invalid fields changes nothing at all.
	firstName, firstProvided, err := clean(input.FirstName, "first_name", 100)
	if err != nil {
		return nil, err
	}
	lastName, lastProvided, err := clean(input.LastName, "last_name", 100)
	if err != nil {
		return nil, err
	}
	gradeLevel, gradeProvided, err := clean(input.GradeLevel, "grade_level", 50)
	if err != nil {
		return nil, err
	}

	if firstProvided {
		profile.FirstName = firstName
	}
	if lastProvided {
		profile.LastName = lastName
	}
	if gradeProvided && gradeLevel != profile.GradeLevel {
		profile.GradeLevel = gradeLevel
		profile.GradeLevelVerified = false
		profile.GradeLevelVerifiedAt = nil
		profile.VerificationStatus = "pending"
	}

	if err := s.profileRepo.UpdateLearnerProfile(ctx, profile); err != nil {
		return nil, err
	}
	fullName := strings.TrimSpace(profile.FirstName + " " + profile.LastName)
	if err := s.userRepo.UpdateUserFullName(ctx, userID, fullName); err != nil {
		return nil, err
	}
	return profile, nil
}

func (s *authService) CreateEducatorProfile(ctx context.Context, userID uuid.UUID, input CreateEducatorInput) (*domain.EducatorProfile, error) {
	if _, err := s.userRepo.GetByID(ctx, userID); err != nil {
		return nil, err
	}

	if _, err := s.profileRepo.GetEducatorProfileByUserID(ctx, userID); err == nil {
		return nil, domain.ErrProfileAlreadyExists
	}

	profile := &domain.EducatorProfile{
		ID:                   uuid.New(),
		UserID:               userID,
		DisplayName:          input.DisplayName,
		Headline:             input.Headline,
		Bio:                  input.Bio,
		QualificationSummary: input.QualificationSummary,
		YearsOfExperience:    input.YearsOfExperience,
		AccountStatus:        "pending",
		VerificationStatus:   "unverified",
	}

	if err := s.profileRepo.CreateEducatorProfile(ctx, profile); err != nil {
		return nil, err
	}

	return profile, nil
}

func (s *authService) CreateParentProfile(ctx context.Context, userID uuid.UUID) (*domain.ParentProfile, error) {
	if _, err := s.userRepo.GetByID(ctx, userID); err != nil {
		return nil, err
	}

	if _, err := s.profileRepo.GetParentProfileByUserID(ctx, userID); err == nil {
		return nil, domain.ErrProfileAlreadyExists
	}

	profile := &domain.ParentProfile{
		ID:     uuid.New(),
		UserID: userID,
		Status: "active",
	}

	if err := s.profileRepo.CreateParentProfile(ctx, profile); err != nil {
		return nil, err
	}

	return profile, nil
}

func (s *authService) CreateInstitutionRepresentativeProfile(ctx context.Context, userID uuid.UUID) (*domain.InstitutionRepresentativeProfile, error) {
	if _, err := s.userRepo.GetByID(ctx, userID); err != nil {
		return nil, err
	}

	if _, err := s.profileRepo.GetInstitutionRepresentativeProfileByUserID(ctx, userID); err == nil {
		return nil, domain.ErrProfileAlreadyExists
	}

	profile := &domain.InstitutionRepresentativeProfile{
		ID:        uuid.New(),
		UserID:    userID,
		CreatedAt: time.Now().UTC(),
		UpdatedAt: time.Now().UTC(),
	}

	if err := s.profileRepo.CreateInstitutionRepresentativeProfile(ctx, profile); err != nil {
		if strings.Contains(err.Error(), "duplicate key") || strings.Contains(err.Error(), "unique") {
			return nil, domain.ErrProfileAlreadyExists
		}
		return nil, err
	}

	return profile, nil
}

func (s *authService) GetInstitutionRepresentativeProfile(ctx context.Context, userID uuid.UUID) (*domain.InstitutionRepresentativeProfile, error) {
	if _, err := s.userRepo.GetByID(ctx, userID); err != nil {
		return nil, err
	}
	return s.profileRepo.GetInstitutionRepresentativeProfileByUserID(ctx, userID)
}

func (s *authService) LinkParentToLearner(ctx context.Context, learnerProfileID, parentProfileID uuid.UUID, relationshipType string) error {
	learner, err := s.profileRepo.GetLearnerProfileByID(ctx, learnerProfileID)
	if err != nil {
		return err
	}

	parent, err := s.profileRepo.GetParentProfileByID(ctx, parentProfileID)
	if err != nil {
		return err
	}

	if learner.UserID == parent.UserID {
		return domain.ErrSelfParentLinkInvalid
	}

	alreadyLinked, err := s.profileRepo.IsParentLinkedToLearner(ctx, learnerProfileID, parentProfileID)
	if err != nil {
		return err
	}
	if alreadyLinked {
		return domain.ErrParentAlreadyLinked
	}

	parentCount, err := s.profileRepo.CountParentsByLearnerID(ctx, learnerProfileID)
	if err != nil {
		return err
	}
	if parentCount >= 2 {
		return domain.ErrMaxParentsReached
	}

	if relationshipType == "" {
		relationshipType = "guardian"
	}

	link := &domain.LearnerParent{
		LearnerProfileID: learnerProfileID,
		ParentProfileID:  parentProfileID,
		RelationshipType: relationshipType,
	}

	return s.profileRepo.LinkParentToLearner(ctx, link)
}

func (s *authService) GetLearnerParents(ctx context.Context, learnerProfileID uuid.UUID) ([]domain.ParentProfile, error) {
	return s.profileRepo.GetParentsByLearnerID(ctx, learnerProfileID)
}

func (s *authService) GetParentLearners(ctx context.Context, parentProfileID uuid.UUID) ([]domain.LearnerProfile, error) {
	return s.profileRepo.GetLearnersByParentID(ctx, parentProfileID)
}

func (s *authService) IsAccountLocked(ctx context.Context, email string) (bool, error) {
	cleanEmail := strings.TrimSpace(strings.ToLower(email))
	if cleanEmail == "" {
		return false, nil
	}
	user, err := s.userRepo.GetByEmail(ctx, cleanEmail)
	if err != nil {
		return false, nil
	}
	if user.LockedUntil != nil && time.Now().UTC().Before(*user.LockedUntil) {
		return true, nil
	}
	return false, nil
}
