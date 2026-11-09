package institution

import "github.com/google/uuid"

// RegisterInstitutionRequest represents the JSON request payload for registering an institution.
type RegisterInstitutionRequest struct {
	Name            string `json:"name" binding:"required,max=255"`
	InstitutionType string `json:"institution_type" binding:"required"`
	ContactEmail    string `json:"contact_email" binding:"required,email,max=255"`
	ContactPhone    string `json:"contact_phone" binding:"required,max=30"`
	Region          string `json:"region" binding:"required,max=150"`
	City            string `json:"city" binding:"required,max=150"`
	Address         string `json:"address" binding:"required"`
}

// InstitutionProfileData represents profile details in the registration response.
type InstitutionProfileData struct {
	InstitutionID uuid.UUID `json:"institution_id"`
	ContactEmail  string    `json:"contact_email"`
	ContactPhone  string    `json:"contact_phone"`
	Region        string    `json:"region"`
	City          string    `json:"city"`
	Address       string    `json:"address"`
}

// InstitutionRegistrationData represents the successful institution registration response payload.
type InstitutionRegistrationData struct {
	ID              uuid.UUID              `json:"id"`
	Name            string                 `json:"name"`
	Slug            string                 `json:"slug"`
	InstitutionType string                 `json:"institution_type"`
	Status          string                 `json:"status"`
	Profile         InstitutionProfileData `json:"profile"`
}

// VerificationDocumentResponseItem represents a document in the verification submission response.
type VerificationDocumentResponseItem struct {
	ID           uuid.UUID `json:"id"`
	DocumentType string    `json:"document_type"`
	DocumentName string    `json:"document_name"`
	ReviewStatus string    `json:"review_status"`
}

// VerificationSubmissionResponseData represents the payload returned after a successful verification request submission.
type VerificationSubmissionResponseData struct {
	ID            uuid.UUID                          `json:"id"`
	InstitutionID uuid.UUID                          `json:"institution_id"`
	SubmittedBy   *uuid.UUID                         `json:"submitted_by"`
	Status        string                             `json:"status"`
	SubmittedAt   string                             `json:"submitted_at"`
	Documents     []VerificationDocumentResponseItem `json:"documents"`
}
