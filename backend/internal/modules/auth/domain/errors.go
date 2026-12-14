package domain

import "errors"

var (
	ErrUserNotFound             = errors.New("user not found")
	ErrEmailAlreadyExists       = errors.New("email is already registered")
	ErrPhoneAlreadyExists       = errors.New("phone number is already registered")
	ErrInvalidCredentials       = errors.New("invalid email or password")
	ErrInvalidPasswordComplexity = errors.New("password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one digit, and one special character")
	ErrInvalidEmailFormat       = errors.New("invalid email format")
	ErrProfileAlreadyExists     = errors.New("profile for this user already exists")
	ErrLearnerNotFound          = errors.New("learner profile not found")
	ErrParentNotFound           = errors.New("parent profile not found")
	ErrEducatorNotFound                 = errors.New("educator profile not found")
	ErrInstitutionRepNotFound          = errors.New("institution representative profile not found")
	ErrMaxParentsReached        = errors.New("learner already has the maximum allowed number of parents/guardians (2)")
	ErrParentAlreadyLinked      = errors.New("parent is already linked to this learner")
	ErrSelfParentLinkInvalid    = errors.New("a user cannot be their own parent/guardian")
	ErrInvalidVerificationCode  = errors.New("invalid or expired verification code or token")
	ErrEmailAlreadyVerified     = errors.New("email is already verified")
	ErrAccountLocked            = errors.New("account is temporarily locked due to too many failed login attempts")
	ErrInvalidProfileField      = errors.New("invalid profile field")
)
