package auth

import (
	"github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/google/uuid"
)

type RegisterRequest struct {
	Email       string  `json:"email" binding:"required,email" example:"user@example.com"`
	Password    string  `json:"password" binding:"required,min=8" example:"Secret123!"`
	PhoneNumber *string `json:"phone_number,omitempty" example:"+1234567890"`
}

type LoginRequest struct {
	Email    string `json:"email" binding:"required,email" example:"user@example.com"`
	Password string `json:"password" binding:"required" example:"Secret123!"`
}

type LoginResponse struct {
	User        *domain.User `json:"user"`
	AccessToken string       `json:"access_token"`
	TokenType   string       `json:"token_type"`
	ExpiresIn   int64        `json:"expires_in"` // expiration duration in seconds
}

type CreateLearnerProfileRequest struct {
	FirstName                string `json:"first_name" binding:"required" example:"Alice"`
	LastName                 string `json:"last_name" binding:"required" example:"Smith"`
	GradeLevel               string `json:"grade_level" binding:"required" example:"Grade 10"`
	DateOfBirth              string `json:"date_of_birth" binding:"required" example:"2012-05-18"`
	VerificationDocumentURL  string `json:"verification_document_url,omitempty" example:"/uploads/documents/cert.pdf"`
	VerificationDocumentName string `json:"verification_document_name,omitempty" example:"grade_9_certificate.pdf"`
	VerificationDocumentType string `json:"verification_document_type,omitempty" example:"Grade 9 Certificate"`
}

// UpdateLearnerProfileRequest carries the safe editable learner fields.
// All fields are optional (PATCH semantics); email and date of birth are
// deliberately not editable here.
type UpdateLearnerProfileRequest struct {
	FirstName  *string `json:"first_name,omitempty" example:"Alice"`
	LastName   *string `json:"last_name,omitempty" example:"Smith"`
	GradeLevel *string `json:"grade_level,omitempty" example:"Grade 10"`
}

type CreateEducatorProfileRequest struct {
	DisplayName          string `json:"display_name" binding:"required" example:"Dr. John Doe"`
	Headline             string `json:"headline,omitempty" example:"Senior Mathematics Teacher"`
	Bio                  string `json:"bio,omitempty" example:"Passionate about STEM education for over 10 years."`
	QualificationSummary string `json:"qualification_summary,omitempty" example:"PhD in Applied Mathematics"`
	YearsOfExperience    int    `json:"years_of_experience" binding:"gte=0" example:"10"`
}

type LinkParentRequest struct {
	LearnerProfileID uuid.UUID `json:"learner_profile_id" binding:"required" example:"00000000-0000-0000-0000-000000000000"`
	ParentProfileID  uuid.UUID `json:"parent_profile_id" binding:"required" example:"00000000-0000-0000-0000-000000000000"`
	RelationshipType string    `json:"relationship_type,omitempty" example:"mother"`
}

type VerifyEmailRequest struct {
	Email string `json:"email" binding:"required,email" example:"user@example.com"`
	Code  string `json:"code" binding:"required" example:"123456"`
}

type ResendVerificationRequest struct {
	Email string `json:"email" binding:"required,email" example:"user@example.com"`
}
