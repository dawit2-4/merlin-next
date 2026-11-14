package service

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"net/mail"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"time"

	emailInfra "github.com/adadiko-org/NEXT/backend/internal/infrastructure/email"
	authDomain "github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/institution/domain"
	notifDomain "github.com/adadiko-org/NEXT/backend/internal/modules/notification/domain"
	"github.com/google/uuid"
)

var phoneRegex = regexp.MustCompile(`^\+?[0-9\s\-\(\)\.]{7,30}$`)

const MaxDocumentFileSize = 10 * 1024 * 1024 // 10 MB

// DocumentUploadInput holds an uploaded file header and document metadata.
type DocumentUploadInput struct {
	Header           *multipart.FileHeader
	IssuingAuthority string
	DocumentNumber   *string
	IssueDate        *time.Time
	ExpiryDate       *time.Time
}

// SubmitVerificationInput contains payload fields for submitting an institution verification request.
type SubmitVerificationInput struct {
	LegalName               string
	RegistrationNumber      string
	RegistrationDate        time.Time
	RegistrationCertificate DocumentUploadInput
	OperationLicense        DocumentUploadInput
}

// RegisterInstitutionInput contains payload fields for registering a new institution and its profile.
type RegisterInstitutionInput struct {
	Name            string `json:"name"`
	InstitutionType string `json:"institution_type"`
	ContactEmail    string `json:"contact_email"`
	ContactPhone    string `json:"contact_phone"`
	Region          string `json:"region"`
	City            string `json:"city"`
	Address         string `json:"address"`
}

// InviteEducatorInput contains payload fields for inviting an educator to an institution.
type InviteEducatorInput struct {
	Email          string     `json:"email"`
	MembershipType string     `json:"membership_type"`
	RoleID         *uuid.UUID `json:"role_id,omitempty"`
}

// InvitationValidationData holds safe invitation data returned during token validation.
type InvitationValidationData struct {
	ID              uuid.UUID `json:"id"`
	InstitutionID   uuid.UUID `json:"institution_id"`
	InstitutionName string    `json:"institution_name"`
	Email           string    `json:"email"`
	MembershipType  string    `json:"membership_type"`
	RoleID          uuid.UUID `json:"role_id"`
	RoleName        string    `json:"role_name"`
	Status          string    `json:"status"`
	ExpiresAt       time.Time `json:"expires_at"`
	InvitedBy       string    `json:"invited_by,omitempty"`
}

// Service defines business operations for institution management.
type Service interface {
	RegisterInstitution(ctx context.Context, userID uuid.UUID, input RegisterInstitutionInput) (*domain.Institution, error)
	GetInstitutionByID(ctx context.Context, id uuid.UUID) (*domain.Institution, error)
	GetInstitutionBySlug(ctx context.Context, slug string) (*domain.Institution, error)
	GetInstitutionForUser(ctx context.Context, userID uuid.UUID) (*domain.Institution, error)
	SubmitVerificationRequest(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, input SubmitVerificationInput) (*domain.InstitutionVerificationRequest, error)
	ListVerificationRequests(ctx context.Context, filter domain.AdminVerificationFilter) ([]domain.AdminVerificationRequestItem, int64, error)
	GetVerificationRequestDetails(ctx context.Context, requestID uuid.UUID) (*domain.InstitutionVerificationRequest, error)
	GetVerificationDocumentByID(ctx context.Context, docID uuid.UUID) (*domain.InstitutionVerificationDocument, error)
	ReviewVerificationDocument(ctx context.Context, docID uuid.UUID, adminID uuid.UUID, status string, notes *string) (*domain.InstitutionVerificationDocument, error)
	ApplyFinalDecision(ctx context.Context, requestID uuid.UUID, adminID uuid.UUID, decision string, notes *string, reason *string) (*domain.InstitutionVerificationRequest, error)
	GetVerificationSummary(ctx context.Context) (*domain.VerificationSummary, error)
	ListInstitutionsForAdmin(ctx context.Context, filter domain.AdminInstitutionListFilter) ([]domain.AdminInstitutionListItem, int64, error)
	GetAdminInstitutionDetail(ctx context.Context, institutionID uuid.UUID) (*domain.AdminInstitutionDetail, error)
	HasInstitutionPermission(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID, permissionCode string) (bool, error)
	HasInstitutionRole(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID, roleSlug string) (bool, error)
	AssignInstitutionRole(ctx context.Context, institutionID uuid.UUID, targetUserID uuid.UUID, roleSlug string, assignedBy *uuid.UUID) error
	RevokeInstitutionRole(ctx context.Context, institutionID uuid.UUID, targetUserID uuid.UUID, roleSlug string) error
	GetMemberRoles(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID) ([]string, error)
	GetMemberPermissions(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID) ([]string, error)

	// Institution Member Management
	ListMembers(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, filter domain.InstitutionMemberFilter) ([]domain.InstitutionMember, int64, error)
	GetMemberByID(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, memberID uuid.UUID) (*domain.InstitutionMember, error)
	UpdateMemberStatus(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, memberID uuid.UUID, status string, reason ...string) error

	// Educator Invitation Management
	InviteEducator(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, input InviteEducatorInput) (*domain.InstitutionEducatorInvitation, string, error)
	ListInvitations(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, filter domain.InvitationFilter) ([]domain.InstitutionEducatorInvitation, int64, error)
	ValidateInvitation(ctx context.Context, rawToken string) (*InvitationValidationData, error)
	AcceptInvitation(ctx context.Context, authUserID uuid.UUID, rawToken string) (*domain.EducatorInstitutionMembership, error)
	DeclineInvitation(ctx context.Context, rawToken string) error
	ResendInvitation(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, invitationID uuid.UUID) (*domain.InstitutionEducatorInvitation, string, error)
	RevokeInvitation(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, invitationID uuid.UUID) error
	GetInstitutionRoles(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID) ([]domain.InstitutionRole, error)
	GetRolesByInstitutionID(ctx context.Context, institutionID uuid.UUID) ([]domain.InstitutionRole, error)
	GetInstitutionPermissions(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID) ([]domain.Permission, error)
	UpdateRolePermissions(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, roleID uuid.UUID, permissionIDs []int) (*domain.InstitutionRole, error)
	ToggleRolePermission(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, roleID uuid.UUID, permissionID int, granted bool) (*domain.InstitutionRole, error)
	AssignRoleToInstitution(ctx context.Context, institutionID uuid.UUID, name string, slug string, description string, permissionIDs []int) (*domain.InstitutionRole, error)
	AssignPlatformRoleToInstitutions(ctx context.Context, platformRoleID int, institutionIDs []uuid.UUID) ([]*domain.InstitutionRole, error)
	DeleteInstitutionRole(ctx context.Context, institutionID uuid.UUID, roleID uuid.UUID) error
	CreateInstitutionRole(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, name string, slug string, description string, permissionIDs []int) (*domain.InstitutionRole, error)
	AssignMemberRole(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, memberID uuid.UUID, roleID uuid.UUID) (*domain.InstitutionMember, error)

	// Dependency configuration
	SetMailer(m emailInfra.Mailer)
	SetUserRepo(ur authDomain.UserRepository)
	SetProfileRepo(pr authDomain.ProfileRepository)
	SetAppURL(url string)
}

type institutionService struct {
	repo        domain.InstitutionRepository
	notifRepo   notifDomain.NotificationRepository
	mailer      emailInfra.Mailer
	userRepo    authDomain.UserRepository
	profileRepo authDomain.ProfileRepository
	appURL      string
}

// NewService creates a new institution Service with optional notification repository.
func NewService(repo domain.InstitutionRepository, notifRepo ...notifDomain.NotificationRepository) Service {
	s := &institutionService{
		repo:   repo,
		appURL: "http://localhost:3000",
	}
	if len(notifRepo) > 0 {
		s.notifRepo = notifRepo[0]
	}
	return s
}

func (s *institutionService) SetMailer(m emailInfra.Mailer) {
	s.mailer = m
}

func (s *institutionService) SetUserRepo(ur authDomain.UserRepository) {
	s.userRepo = ur
}

func (s *institutionService) SetProfileRepo(pr authDomain.ProfileRepository) {
	s.profileRepo = pr
}

func (s *institutionService) SetAppURL(url string) {
	if url != "" {
		s.appURL = url
	}
}

// RegisterInstitution validates input, verifies representative eligibility, generates a unique slug,
// and atomically registers the Institution and InstitutionProfile in pending status.
func (s *institutionService) RegisterInstitution(ctx context.Context, userID uuid.UUID, input RegisterInstitutionInput) (*domain.Institution, error) {
	// 1. Verify representative profile
	repProfile, err := s.repo.GetRepresentativeProfileByUserID(ctx, userID)
	if err != nil {
		return nil, domain.ErrRepresentativeProfileRequired
	}
	if repProfile == nil {
		return nil, domain.ErrRepresentativeProfileRequired
	}

	// 2. Validate input fields
	cleanName := strings.TrimSpace(input.Name)
	if cleanName == "" || len(cleanName) > 255 {
		return nil, domain.ErrInvalidInstitutionName
	}

	cleanType := strings.TrimSpace(input.InstitutionType)
	if !domain.IsValidInstitutionType(cleanType) {
		return nil, domain.ErrInvalidInstitutionType
	}

	cleanEmail := strings.ToLower(strings.TrimSpace(input.ContactEmail))
	if cleanEmail == "" || len(cleanEmail) > 255 {
		return nil, domain.ErrInvalidContactEmail
	}
	if _, err := mail.ParseAddress(cleanEmail); err != nil || !strings.Contains(cleanEmail, "@") || !strings.Contains(cleanEmail, ".") {
		return nil, domain.ErrInvalidContactEmail
	}

	cleanPhone := strings.TrimSpace(input.ContactPhone)
	if cleanPhone == "" || len(cleanPhone) > 30 || !phoneRegex.MatchString(cleanPhone) {
		return nil, domain.ErrInvalidContactPhone
	}

	cleanRegion := strings.TrimSpace(input.Region)
	if cleanRegion == "" || len(cleanRegion) > 150 {
		return nil, domain.ErrInvalidRegion
	}

	cleanCity := strings.TrimSpace(input.City)
	if cleanCity == "" || len(cleanCity) > 150 {
		return nil, domain.ErrInvalidCity
	}

	cleanAddress := strings.TrimSpace(input.Address)
	if cleanAddress == "" {
		return nil, domain.ErrInvalidAddress
	}

	// 3. Prevent duplicate institution creation: check if representative already has an existing institution
	existingInst, err := s.repo.GetInstitutionByRepresentativeUserID(ctx, userID)
	if err == nil && existingInst != nil {
		return existingInst, nil
	}
	if err != nil && !errors.Is(err, domain.ErrInstitutionNotFound) {
		return nil, err
	}

	// 4. Generate unique slug with collision resolution
	baseSlug := domain.GenerateSlug(cleanName)
	slug := baseSlug
	attempt := 1

	for {
		exists, err := s.repo.SlugExists(ctx, slug)
		if err != nil {
			return nil, err
		}
		if !exists {
			break
		}
		attempt++
		if attempt > 50 {
			slug = fmt.Sprintf("%s-%s", baseSlug, uuid.New().String()[:8])
			break
		}
		slug = domain.GenerateUniqueSlug(baseSlug, attempt)
	}

	// 4. Construct Institution (status defaults to pending)
	inst := &domain.Institution{
		ID:               uuid.New(),
		Name:             cleanName,
		Slug:             slug,
		InstitutionType:  cleanType,
		Status:           domain.InstitutionStatusPending,
		RepresentativeID: &repProfile.ID,
	}

	// 5. Construct InstitutionProfile
	profile := &domain.InstitutionProfile{
		InstitutionID: inst.ID,
		ContactEmail:  &cleanEmail,
		ContactPhone:  &cleanPhone,
		Region:        &cleanRegion,
		City:          &cleanCity,
		Address:       &cleanAddress,
	}

	// 6. Atomically persist within a database transaction, retrying with collision resolution on race conditions
	for retry := 0; retry < 5; retry++ {
		err := s.repo.CreateWithProfile(ctx, inst, profile)
		if err == nil {
			return inst, nil
		}
		if errors.Is(err, domain.ErrSlugConflict) && retry < 4 {
			attempt++
			slug = domain.GenerateUniqueSlug(baseSlug, attempt)
			inst.Slug = slug
			continue
		}
		return nil, err
	}

	return inst, nil
}

func (s *institutionService) GetInstitutionByID(ctx context.Context, id uuid.UUID) (*domain.Institution, error) {
	return s.repo.GetByID(ctx, id)
}

func (s *institutionService) GetInstitutionBySlug(ctx context.Context, slug string) (*domain.Institution, error) {
	return s.repo.GetBySlug(ctx, slug)
}

func (s *institutionService) GetInstitutionForUser(ctx context.Context, userID uuid.UUID) (*domain.Institution, error) {
	return s.repo.GetInstitutionByRepresentativeUserID(ctx, userID)
}

func (s *institutionService) ListVerificationRequests(ctx context.Context, filter domain.AdminVerificationFilter) ([]domain.AdminVerificationRequestItem, int64, error) {
	return s.repo.ListVerificationRequests(ctx, filter)
}

func (s *institutionService) GetVerificationRequestDetails(ctx context.Context, requestID uuid.UUID) (*domain.InstitutionVerificationRequest, error) {
	return s.repo.GetVerificationRequestDetails(ctx, requestID)
}

func (s *institutionService) GetVerificationDocumentByID(ctx context.Context, docID uuid.UUID) (*domain.InstitutionVerificationDocument, error) {
	return s.repo.GetVerificationDocumentByID(ctx, docID)
}

func (s *institutionService) ReviewVerificationDocument(ctx context.Context, docID uuid.UUID, adminID uuid.UUID, status string, notes *string) (*domain.InstitutionVerificationDocument, error) {
	return s.repo.ReviewVerificationDocument(ctx, docID, adminID, status, notes)
}

func (s *institutionService) ApplyFinalDecision(ctx context.Context, requestID uuid.UUID, adminID uuid.UUID, decision string, notes *string, reason *string) (*domain.InstitutionVerificationRequest, error) {
	updatedReq, err := s.repo.ApplyFinalDecision(ctx, requestID, adminID, decision, notes, reason)
	if err != nil {
		return nil, err
	}

	if s.notifRepo != nil && updatedReq != nil {
		s.sendDecisionNotification(ctx, updatedReq, decision, notes, reason)
	}

	return updatedReq, nil
}

func (s *institutionService) sendDecisionNotification(ctx context.Context, req *domain.InstitutionVerificationRequest, decision string, notes *string, reason *string) {
	var recipientUserID uuid.UUID
	if req.Submitter != nil && req.Submitter.UserID != uuid.Nil {
		recipientUserID = req.Submitter.UserID
	} else if req.Institution != nil && req.Institution.Representative != nil && req.Institution.Representative.UserID != uuid.Nil {
		recipientUserID = req.Institution.Representative.UserID
	}

	if recipientUserID == uuid.Nil {
		return
	}

	instName := "Your institution"
	if req.Institution != nil && req.Institution.Name != "" {
		instName = req.Institution.Name
	}

	var title, msg, nType string
	switch decision {
	case domain.VerificationRequestStatusApproved:
		title = "Institution Verification Approved"
		msg = fmt.Sprintf("Congratulations! %s has been verified. You now have full access to management features.", instName)
		nType = notifDomain.NotificationTypeInstitutionApproved

	case domain.VerificationRequestStatusRejected:
		title = "Institution Verification Rejected"
		reasonText := "Requirements could not be confirmed."
		if reason != nil && *reason != "" {
			reasonText = *reason
		}
		msg = fmt.Sprintf("Your verification request for %s was rejected. Reason: %s", instName, reasonText)
		nType = notifDomain.NotificationTypeInstitutionRejected

	case domain.VerificationRequestStatusRequiresInformation:
		title = "Verification Information Required"
		infoText := "Additional verification details are needed."
		if notes != nil && *notes != "" {
			infoText = *notes
		}
		msg = fmt.Sprintf("Platform administrators have requested additional details for %s: %s", instName, infoText)
		nType = notifDomain.NotificationTypeInstitutionRequiresInfo

	default:
		return
	}

	notif := &notifDomain.Notification{
		ID:            uuid.New(),
		UserID:        recipientUserID,
		InstitutionID: &req.InstitutionID,
		Title:         title,
		Message:       msg,
		Type:          nType,
		ReferenceID:   &req.ID,
		IsRead:        false,
		CreatedAt:     time.Now().UTC(),
	}
	_ = s.notifRepo.Create(ctx, notif)
}

func (s *institutionService) GetVerificationSummary(ctx context.Context) (*domain.VerificationSummary, error) {
	return s.repo.GetVerificationSummary(ctx)
}

func (s *institutionService) ListInstitutionsForAdmin(ctx context.Context, filter domain.AdminInstitutionListFilter) ([]domain.AdminInstitutionListItem, int64, error) {
	return s.repo.ListInstitutionsForAdmin(ctx, filter)
}

func (s *institutionService) GetAdminInstitutionDetail(ctx context.Context, institutionID uuid.UUID) (*domain.AdminInstitutionDetail, error) {
	return s.repo.GetAdminInstitutionDetail(ctx, institutionID)
}

// SubmitVerificationRequest validates representative authorization, legal info, and uploaded documents,
// and atomically records an InstitutionVerificationRequest and attached documents.
func (s *institutionService) SubmitVerificationRequest(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, input SubmitVerificationInput) (*domain.InstitutionVerificationRequest, error) {
	// 1. Verify representative profile
	repProfile, err := s.repo.GetRepresentativeProfileByUserID(ctx, authUserID)
	if err != nil {
		return nil, domain.ErrRepresentativeProfileRequired
	}
	if repProfile == nil {
		return nil, domain.ErrRepresentativeProfileRequired
	}

	// 2. Fetch institution and verify representative authorization
	inst, err := s.repo.GetByID(ctx, institutionID)
	if err != nil {
		if errors.Is(err, domain.ErrInstitutionNotFound) {
			return nil, domain.ErrInstitutionNotFound
		}
		return nil, err
	}
	if inst == nil {
		return nil, domain.ErrInstitutionNotFound
	}

	isDirectRep := (inst.RepresentativeID != nil && *inst.RepresentativeID == repProfile.ID)
	var hasRepRole bool
	if !isDirectRep {
		hasRepRole, _ = s.repo.HasInstitutionRole(ctx, institutionID, authUserID, domain.InstitutionRoleRepresentativeSlug)
	}
	if !isDirectRep && !hasRepRole {
		return nil, domain.ErrRepresentativeUnauthorized
	}

	// 3. Ensure institution is not already verified/approved
	if inst.Profile != nil && (inst.Profile.VerificationStatus == "approved" || inst.Profile.VerificationStatus == "verified") {
		return nil, domain.ErrInstitutionAlreadyVerified
	}

	// 4. Ensure no conflicting active verification request exists
	activeReq, err := s.repo.GetActiveVerificationRequest(ctx, institutionID)
	if err != nil {
		return nil, err
	}
	if activeReq != nil {
		// If status is pending or under_review, reject duplicate submissions
		if activeReq.Status == domain.VerificationRequestStatusPending || activeReq.Status == domain.VerificationRequestStatusUnderReview {
			return nil, domain.ErrActiveVerificationRequestExists
		}
		// If status is not requires_information, reject
		if activeReq.Status != domain.VerificationRequestStatusRequiresInformation {
			return nil, domain.ErrActiveVerificationRequestExists
		}
	}

	// 4. Validate legal information
	cleanLegalName := strings.TrimSpace(input.LegalName)
	cleanRegNumber := strings.TrimSpace(input.RegistrationNumber)
	if cleanLegalName == "" || cleanRegNumber == "" || input.RegistrationDate.IsZero() {
		return nil, domain.ErrMissingLegalInformation
	}
	if input.RegistrationDate.After(time.Now().UTC()) {
		return nil, domain.ErrFutureRegistrationDate
	}

	// 5. Validate both required documents and authorities
	if input.RegistrationCertificate.Header == nil || strings.TrimSpace(input.RegistrationCertificate.IssuingAuthority) == "" {
		return nil, domain.ErrMissingRegistrationCertificate
	}
	if input.OperationLicense.Header == nil || strings.TrimSpace(input.OperationLicense.IssuingAuthority) == "" {
		return nil, domain.ErrMissingOperationLicense
	}

	// Validate date consistency if both dates are present
	if input.RegistrationCertificate.IssueDate != nil && input.RegistrationCertificate.ExpiryDate != nil &&
		input.RegistrationCertificate.ExpiryDate.Before(*input.RegistrationCertificate.IssueDate) {
		return nil, domain.ErrInvalidDates
	}
	if input.OperationLicense.IssueDate != nil && input.OperationLicense.ExpiryDate != nil &&
		input.OperationLicense.ExpiryDate.Before(*input.OperationLicense.IssueDate) {
		return nil, domain.ErrInvalidDates
	}

	// Content-level file and MIME type validation
	regMime, err := validateAndDetectDocument(input.RegistrationCertificate.Header)
	if err != nil {
		return nil, err
	}

	licMime, err := validateAndDetectDocument(input.OperationLicense.Header)
	if err != nil {
		return nil, err
	}

	// 6. Save files to disk (tracking for cleanup upon failure)
	uploadDir := "./uploads/documents"
	var createdFiles []string
	cleanupFiles := func() {
		for _, f := range createdFiles {
			_ = os.Remove(f)
		}
	}

	regURL, regPath, err := saveUploadedDocument(input.RegistrationCertificate.Header, uploadDir)
	if err != nil {
		return nil, err
	}
	createdFiles = append(createdFiles, regPath)

	licURL, licPath, err := saveUploadedDocument(input.OperationLicense.Header, uploadDir)
	if err != nil {
		cleanupFiles()
		return nil, err
	}
	createdFiles = append(createdFiles, licPath)

	// 7. Construct request and documents
	now := time.Now().UTC()
	submitterEmail := "representative@adadiko.org"
	if repProfile.User != nil && repProfile.User.Email != "" {
		submitterEmail = repProfile.User.Email
	}

	parentReqID := uuid.Nil
	if activeReq != nil {
		parentReqID = activeReq.ID
	} else {
		parentReqID = uuid.New()
	}

	cleanRegAuth := strings.TrimSpace(input.RegistrationCertificate.IssuingAuthority)
	cleanLicAuth := strings.TrimSpace(input.OperationLicense.IssuingAuthority)

	regDoc := domain.InstitutionVerificationDocument{
		ID:                    uuid.New(),
		VerificationRequestID: parentReqID,
		DocumentType:          domain.DocumentTypeRegistrationCertificate,
		DocumentName:          input.RegistrationCertificate.Header.Filename,
		DocumentURL:           regURL,
		MimeType:              regMime,
		FileSize:              input.RegistrationCertificate.Header.Size,
		DocumentNumber:        input.RegistrationCertificate.DocumentNumber,
		IssuingAuthority:      &cleanRegAuth,
		IssueDate:             input.RegistrationCertificate.IssueDate,
		ExpiryDate:            input.RegistrationCertificate.ExpiryDate,
		ReviewStatus:          domain.DocumentReviewStatusPending,
	}

	licDoc := domain.InstitutionVerificationDocument{
		ID:                    uuid.New(),
		VerificationRequestID: parentReqID,
		DocumentType:          domain.DocumentTypeOperationLicense,
		DocumentName:          input.OperationLicense.Header.Filename,
		DocumentURL:           licURL,
		MimeType:              licMime,
		FileSize:              input.OperationLicense.Header.Size,
		DocumentNumber:        input.OperationLicense.DocumentNumber,
		IssuingAuthority:      &cleanLicAuth,
		IssueDate:             input.OperationLicense.IssueDate,
		ExpiryDate:            input.OperationLicense.ExpiryDate,
		ReviewStatus:          domain.DocumentReviewStatusPending,
	}

	docs := []domain.InstitutionVerificationDocument{regDoc, licDoc}

	var savedReq *domain.InstitutionVerificationRequest

	// 8. Commit atomically inside database transaction
	if activeReq != nil && activeReq.Status == domain.VerificationRequestStatusRequiresInformation {
		var updateErr error
		savedReq, updateErr = s.repo.UpdateVerificationSubmission(ctx, activeReq.ID, &repProfile.ID, submitterEmail, docs, cleanLegalName, cleanRegNumber, input.RegistrationDate)
		if updateErr != nil {
			cleanupFiles()
			return nil, updateErr
		}
	} else {
		req := &domain.InstitutionVerificationRequest{
			ID:               parentReqID,
			InstitutionID:    institutionID,
			SubmittedBy:      &repProfile.ID,
			SubmittedByEmail: submitterEmail,
			Status:           domain.VerificationRequestStatusPending,
			SubmittedAt:      now,
		}

		if err := s.repo.CreateVerificationSubmission(ctx, req, docs, cleanLegalName, cleanRegNumber, input.RegistrationDate); err != nil {
			cleanupFiles()
			return nil, err
		}
		savedReq = req
	}

	if s.notifRepo != nil {
		notif := &notifDomain.Notification{
			ID:            uuid.New(),
			UserID:        authUserID,
			InstitutionID: &institutionID,
			Title:         "Verification Request Submitted",
			Message:       fmt.Sprintf("Verification documents for %s have been submitted and are pending platform administrator review.", inst.Name),
			Type:          "institution_verification_submitted",
			ReferenceID:   &savedReq.ID,
			IsRead:        false,
			CreatedAt:     time.Now().UTC(),
		}
		_ = s.notifRepo.Create(ctx, notif)
	}

	return savedReq, nil
}

func validateAndDetectDocument(header *multipart.FileHeader) (string, error) {
	if header == nil {
		return "", domain.ErrEmptyDocumentFile
	}
	if header.Size == 0 {
		return "", domain.ErrEmptyDocumentFile
	}
	if header.Size > MaxDocumentFileSize {
		return "", domain.ErrDocumentTooLarge
	}

	ext := strings.ToLower(filepath.Ext(header.Filename))
	if ext != ".pdf" && ext != ".jpg" && ext != ".jpeg" && ext != ".png" {
		return "", domain.ErrUnsupportedDocumentFormat
	}

	file, err := header.Open()
	if err != nil {
		return "", err
	}
	defer file.Close()

	buf := make([]byte, 512)
	n, err := file.Read(buf)
	if err != nil && err != io.EOF {
		return "", err
	}
	if n == 0 {
		return "", domain.ErrEmptyDocumentFile
	}

	detected := http.DetectContentType(buf[:n])
	isPDF := strings.HasPrefix(string(buf[:n]), "%PDF-") || detected == "application/pdf"
	isPNG := (n >= 8 && buf[0] == 0x89 && buf[1] == 'P' && buf[2] == 'N' && buf[3] == 'G') || detected == "image/png"
	isJPEG := (n >= 3 && buf[0] == 0xFF && buf[1] == 0xD8 && buf[2] == 0xFF) || detected == "image/jpeg"

	if isPDF {
		return "application/pdf", nil
	}
	if isPNG {
		return "image/png", nil
	}
	if isJPEG {
		return "image/jpeg", nil
	}

	return "", domain.ErrUnsupportedDocumentFormat
}

func saveUploadedDocument(header *multipart.FileHeader, destDir string) (string, string, error) {
	if err := os.MkdirAll(destDir, 0755); err != nil {
		return "", "", err
	}

	cleanBase := filepath.Base(header.Filename)
	cleanBase = strings.ReplaceAll(cleanBase, " ", "_")
	uniqueName := fmt.Sprintf("%s_%s", uuid.New().String(), cleanBase)
	destPath := filepath.Join(destDir, uniqueName)

	src, err := header.Open()
	if err != nil {
		return "", "", err
	}
	defer src.Close()

	dst, err := os.Create(destPath)
	if err != nil {
		return "", "", err
	}
	defer dst.Close()

	if _, err := io.Copy(dst, src); err != nil {
		_ = os.Remove(destPath)
		return "", "", err
	}

	url := fmt.Sprintf("/uploads/documents/%s", uniqueName)
	return url, destPath, nil
}

func (s *institutionService) HasInstitutionPermission(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID, permissionCode string) (bool, error) {
	// Strictly block platform admin-only verification approvals
	if permissionCode == "verifications:approve" {
		return false, nil
	}
	return s.repo.HasInstitutionPermission(ctx, institutionID, userID, permissionCode)
}

func (s *institutionService) HasInstitutionRole(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID, roleSlug string) (bool, error) {
	return s.repo.HasInstitutionRole(ctx, institutionID, userID, roleSlug)
}

func (s *institutionService) AssignInstitutionRole(ctx context.Context, institutionID uuid.UUID, targetUserID uuid.UUID, roleSlug string, assignedBy *uuid.UUID) error {
	return s.repo.AssignInstitutionRole(ctx, institutionID, targetUserID, roleSlug, assignedBy)
}

func (s *institutionService) RevokeInstitutionRole(ctx context.Context, institutionID uuid.UUID, targetUserID uuid.UUID, roleSlug string) error {
	return s.repo.RevokeInstitutionRole(ctx, institutionID, targetUserID, roleSlug)
}

func (s *institutionService) GetMemberRoles(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID) ([]string, error) {
	return s.repo.GetMemberRoles(ctx, institutionID, userID)
}

func (s *institutionService) GetMemberPermissions(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID) ([]string, error) {
	return s.repo.GetMemberPermissions(ctx, institutionID, userID)
}

func (s *institutionService) checkCanInvite(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID) error {
	inst, err := s.repo.GetByID(ctx, institutionID)
	if err != nil {
		return err
	}
	if inst == nil {
		return domain.ErrInstitutionNotFound
	}

	// 1. Direct representative check
	repProfile, err := s.repo.GetRepresentativeProfileByUserID(ctx, authUserID)
	if err == nil && repProfile != nil && inst.RepresentativeID != nil && *inst.RepresentativeID == repProfile.ID {
		return nil
	}

	// 2. Institution representative role check
	hasRepRole, _ := s.repo.HasInstitutionRole(ctx, institutionID, authUserID, domain.InstitutionRoleRepresentativeSlug)
	if hasRepRole {
		return nil
	}

	// 3. Institution members invite permission check
	hasPerm, _ := s.repo.HasInstitutionPermission(ctx, institutionID, authUserID, domain.PermissionInstitutionMembersInvite)
	if hasPerm {
		return nil
	}

	return domain.ErrUnauthorizedToInvite
}

func (s *institutionService) checkCanReadInstitution(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID) error {
	inst, err := s.repo.GetByID(ctx, institutionID)
	if err != nil {
		return err
	}
	if inst == nil {
		return domain.ErrInstitutionNotFound
	}

	// 1. Direct representative check
	repProfile, err := s.repo.GetRepresentativeProfileByUserID(ctx, authUserID)
	if err == nil && repProfile != nil && inst.RepresentativeID != nil && *inst.RepresentativeID == repProfile.ID {
		return nil
	}

	// 2. Institution representative role check
	hasRepRole, _ := s.repo.HasInstitutionRole(ctx, institutionID, authUserID, domain.InstitutionRoleRepresentativeSlug)
	if hasRepRole {
		return nil
	}

	// 3. Institution members read / invite permission check
	hasReadPerm, _ := s.repo.HasInstitutionPermission(ctx, institutionID, authUserID, domain.PermissionInstitutionMembersRead)
	if hasReadPerm {
		return nil
	}

	hasInvitePerm, _ := s.repo.HasInstitutionPermission(ctx, institutionID, authUserID, domain.PermissionInstitutionMembersInvite)
	if hasInvitePerm {
		return nil
	}

	return domain.ErrUnauthorizedInstitutionAccess
}

func (s *institutionService) checkCanManageMembers(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID) error {
	inst, err := s.repo.GetByID(ctx, institutionID)
	if err != nil {
		return err
	}
	if inst == nil {
		return domain.ErrInstitutionNotFound
	}

	// 1. Direct representative check
	repProfile, err := s.repo.GetRepresentativeProfileByUserID(ctx, authUserID)
	if err == nil && repProfile != nil && inst.RepresentativeID != nil && *inst.RepresentativeID == repProfile.ID {
		return nil
	}

	// 2. Institution representative role check
	hasRepRole, _ := s.repo.HasInstitutionRole(ctx, institutionID, authUserID, domain.InstitutionRoleRepresentativeSlug)
	if hasRepRole {
		return nil
	}

	// 3. Institution members manage permission check
	hasManagePerm, _ := s.repo.HasInstitutionPermission(ctx, institutionID, authUserID, domain.PermissionInstitutionMembersManage)
	if hasManagePerm {
		return nil
	}

	return domain.ErrUnauthorizedInstitutionAccess
}

func (s *institutionService) checkCanManageRoles(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID) error {
	inst, err := s.repo.GetByID(ctx, institutionID)
	if err != nil {
		return err
	}
	if inst == nil {
		return domain.ErrInstitutionNotFound
	}

	// 1. Direct representative check
	repProfile, err := s.repo.GetRepresentativeProfileByUserID(ctx, authUserID)
	if err == nil && repProfile != nil && inst.RepresentativeID != nil && *inst.RepresentativeID == repProfile.ID {
		return nil
	}

	// 2. Institution representative role check
	hasRepRole, _ := s.repo.HasInstitutionRole(ctx, institutionID, authUserID, domain.InstitutionRoleRepresentativeSlug)
	if hasRepRole {
		return nil
	}

	// 3. Institution roles manage permission check
	hasManagePerm, _ := s.repo.HasInstitutionPermission(ctx, institutionID, authUserID, domain.PermissionInstitutionRolesManage)
	if hasManagePerm {
		return nil
	}

	return domain.ErrUnauthorizedInstitutionAccess
}

func (s *institutionService) ListMembers(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, filter domain.InstitutionMemberFilter) ([]domain.InstitutionMember, int64, error) {
	if err := s.checkCanReadInstitution(ctx, authUserID, institutionID); err != nil {
		return nil, 0, err
	}
	return s.repo.ListMembers(ctx, institutionID, filter)
}

func (s *institutionService) GetMemberByID(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, memberID uuid.UUID) (*domain.InstitutionMember, error) {
	if err := s.checkCanReadInstitution(ctx, authUserID, institutionID); err != nil {
		return nil, err
	}
	return s.repo.GetMemberByID(ctx, institutionID, memberID)
}

func (s *institutionService) UpdateMemberStatus(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, memberID uuid.UUID, status string, reason ...string) error {
	if err := s.checkCanManageMembers(ctx, authUserID, institutionID); err != nil {
		return err
	}
	return s.repo.UpdateMemberStatus(ctx, institutionID, memberID, status, reason...)
}


// InviteEducator verifies authorization, validates inputs, generates a secure token,
// saves the hashed invitation, and delivers an email to the educator.
func (s *institutionService) InviteEducator(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, input InviteEducatorInput) (*domain.InstitutionEducatorInvitation, string, error) {
	// 1. Verify that user has authority to invite educators for this institution
	if err := s.checkCanInvite(ctx, authUserID, institutionID); err != nil {
		return nil, "", err
	}

	// 2. Validate email
	cleanEmail := strings.ToLower(strings.TrimSpace(input.Email))
	if cleanEmail == "" || len(cleanEmail) > 255 {
		return nil, "", domain.ErrInvalidInvitationEmail
	}
	if _, err := mail.ParseAddress(cleanEmail); err != nil || !strings.Contains(cleanEmail, "@") || !strings.Contains(cleanEmail, ".") {
		return nil, "", domain.ErrInvalidInvitationEmail
	}

	// 3. Validate membership type
	mType := strings.ToLower(strings.TrimSpace(input.MembershipType))
	if mType == "" {
		mType = domain.MembershipTypeEmployee
	}
	if mType != domain.MembershipTypeEmployee && mType != domain.MembershipTypeContractor && mType != domain.MembershipTypeGuest {
		return nil, "", domain.ErrInvalidMembershipType
	}

	// 4. Resolve institution-scoped role
	roles, err := s.repo.GetRolesByInstitutionID(ctx, institutionID)
	if err != nil {
		return nil, "", err
	}

	var selectedRole *domain.InstitutionRole
	if input.RoleID != nil && *input.RoleID != uuid.Nil {
		for i := range roles {
			if roles[i].ID == *input.RoleID {
				selectedRole = &roles[i]
				break
			}
		}
		if selectedRole == nil {
			return nil, "", domain.ErrInstitutionRoleNotFound
		}
		// Strictly prevent assigning the institution_representative role via educator invitation
		if selectedRole.Slug == domain.InstitutionRoleRepresentativeSlug {
			return nil, "", domain.ErrCannotInviteAsRepresentative
		}
	} else {
		// Default to appropriate educator role
		for i := range roles {
			if roles[i].Slug == domain.InstitutionRoleEducatorSlug || strings.EqualFold(roles[i].Name, domain.InstitutionRoleEducatorName) {
				selectedRole = &roles[i]
				break
			}
		}
		// If specific educator role slug is not found, fallback to any non-representative role
		if selectedRole == nil {
			for i := range roles {
				if roles[i].Slug != domain.InstitutionRoleRepresentativeSlug {
					selectedRole = &roles[i]
					break
				}
			}
		}
		if selectedRole == nil {
			return nil, "", domain.ErrInstitutionRoleNotFound
		}
	}

	// 5. Check if user with this email is already an active member of this institution
	isMember, err := s.repo.IsUserMemberOfInstitution(ctx, institutionID, cleanEmail)
	if err != nil {
		return nil, "", err
	}
	if isMember {
		return nil, "", domain.ErrMemberAlreadyExists
	}

	// 6. Check if an active pending invitation already exists for this email
	existingActive, err := s.repo.GetActiveInvitationByEmail(ctx, institutionID, cleanEmail)
	if err != nil {
		return nil, "", err
	}
	if existingActive != nil && existingActive.Status == domain.InvitationStatusPending && time.Now().UTC().Before(existingActive.ExpiresAt) {
		return nil, "", domain.ErrDuplicateActiveInvitation
	}

	// 7. Generate cryptographically secure token & hash
	tokenBytes := make([]byte, 32)
	if _, err := rand.Read(tokenBytes); err != nil {
		return nil, "", err
	}
	rawToken := hex.EncodeToString(tokenBytes)
	hasher := sha256.Sum256([]byte(rawToken))
	tokenHash := hex.EncodeToString(hasher[:])
	expiresAt := time.Now().UTC().Add(7 * 24 * time.Hour)

	// 8. Create invitation record
	inv := &domain.InstitutionEducatorInvitation{
		ID:             uuid.New(),
		InstitutionID:  institutionID,
		InvitedBy:      &authUserID,
		Email:          cleanEmail,
		MembershipType: mType,
		RoleID:         selectedRole.ID,
		TokenHash:      tokenHash,
		Status:         domain.InvitationStatusPending,
		ExpiresAt:      expiresAt,
		Role:           selectedRole,
	}

	if err := s.repo.CreateInvitation(ctx, inv); err != nil {
		return nil, "", err
	}

	// 9. Dispatch invitation email using existing email infrastructure
	if s.mailer != nil {
		inst, _ := s.repo.GetByID(ctx, institutionID)
		instName := "the institution"
		if inst != nil && inst.Name != "" {
			instName = inst.Name
		}

		inviterName := ""
		if s.userRepo != nil {
			if invUser, err := s.userRepo.GetByID(ctx, authUserID); err == nil && invUser != nil {
				inviterName = invUser.Email
			}
		}

		appURL := s.appURL
		if appURL == "" {
			appURL = "http://localhost:3000"
		}
		acceptURL := fmt.Sprintf("%s/invitations/accept?token=%s", appURL, rawToken)
		_ = s.mailer.SendInvitationEmail(ctx, cleanEmail, instName, inviterName, selectedRole.Name, acceptURL, expiresAt)
	}

	return inv, rawToken, nil
}

// ListInvitations returns a filtered and paginated list of educator invitations for an institution.
func (s *institutionService) ListInvitations(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, filter domain.InvitationFilter) ([]domain.InstitutionEducatorInvitation, int64, error) {
	if err := s.checkCanReadInstitution(ctx, authUserID, institutionID); err != nil {
		return nil, 0, err
	}
	return s.repo.ListInvitations(ctx, institutionID, filter)
}

// ValidateInvitation hashes the provided token and returns safe public invitation details.
func (s *institutionService) ValidateInvitation(ctx context.Context, rawToken string) (*InvitationValidationData, error) {
	cleanToken := strings.TrimSpace(rawToken)
	if cleanToken == "" {
		return nil, domain.ErrInvitationNotFound
	}
	hasher := sha256.Sum256([]byte(cleanToken))
	tokenHash := hex.EncodeToString(hasher[:])

	inv, err := s.repo.GetInvitationByTokenHash(ctx, tokenHash)
	if err != nil {
		return nil, domain.ErrInvitationNotFound
	}

	if inv.Status == domain.InvitationStatusAccepted {
		return nil, domain.ErrInvitationAlreadyAccepted
	}
	if inv.Status == domain.InvitationStatusRevoked {
		return nil, domain.ErrInvitationRevoked
	}
	if inv.Status == domain.InvitationStatusExpired || time.Now().UTC().After(inv.ExpiresAt) {
		if inv.Status != domain.InvitationStatusExpired {
			inv.Status = domain.InvitationStatusExpired
			_ = s.repo.UpdateInvitation(ctx, inv)
		}
		return nil, domain.ErrInvitationExpired
	}

	instName := "Institution"
	if inv.Institution != nil && inv.Institution.Name != "" {
		instName = inv.Institution.Name
	}
	roleName := "Educator"
	if inv.Role != nil && inv.Role.Name != "" {
		roleName = inv.Role.Name
	}
	inviterEmail := ""
	if inv.Inviter != nil {
		inviterEmail = inv.Inviter.Email
	}

	return &InvitationValidationData{
		ID:              inv.ID,
		InstitutionID:   inv.InstitutionID,
		InstitutionName: instName,
		Email:           inv.Email,
		MembershipType:  inv.MembershipType,
		RoleID:          inv.RoleID,
		RoleName:        roleName,
		Status:          inv.Status,
		ExpiresAt:       inv.ExpiresAt,
		InvitedBy:       inviterEmail,
	}, nil
}

// AcceptInvitation processes invitation acceptance transactionally, assigning the educator role and creating the institution membership.
func (s *institutionService) AcceptInvitation(ctx context.Context, authUserID uuid.UUID, rawToken string) (*domain.EducatorInstitutionMembership, error) {
	cleanToken := strings.TrimSpace(rawToken)
	if cleanToken == "" {
		return nil, domain.ErrInvitationNotFound
	}
	hasher := sha256.Sum256([]byte(cleanToken))
	tokenHash := hex.EncodeToString(hasher[:])

	inv, err := s.repo.GetInvitationByTokenHash(ctx, tokenHash)
	if err != nil {
		return nil, domain.ErrInvitationNotFound
	}

	if inv.Status == domain.InvitationStatusAccepted {
		return nil, domain.ErrInvitationAlreadyAccepted
	}
	if inv.Status == domain.InvitationStatusRevoked {
		return nil, domain.ErrInvitationRevoked
	}
	if inv.Status == domain.InvitationStatusExpired || time.Now().UTC().After(inv.ExpiresAt) {
		return nil, domain.ErrInvitationExpired
	}

	// Verify educator profile exists or create one for the user
	var educatorProfileID *uuid.UUID
	if s.profileRepo != nil {
		eduProfile, err := s.profileRepo.GetEducatorProfileByUserID(ctx, authUserID)
		if err == nil && eduProfile != nil {
			educatorProfileID = &eduProfile.ID
		} else {
			displayName := strings.Split(inv.Email, "@")[0]
			newProfile := &authDomain.EducatorProfile{
				ID:                 uuid.New(),
				UserID:             authUserID,
				DisplayName:        displayName,
				AccountStatus:      "active",
				VerificationStatus: "verified",
			}
			if err := s.profileRepo.CreateEducatorProfile(ctx, newProfile); err == nil {
				educatorProfileID = &newProfile.ID
			}
		}
	}

	mem, err := s.repo.AcceptInvitation(ctx, inv.ID, authUserID, educatorProfileID)
	if err != nil {
		return nil, err
	}

	// Send in-app notification to inviter / institution representative
	if s.notifRepo != nil {
		var recipientID uuid.UUID
		if inv.InvitedBy != nil && *inv.InvitedBy != uuid.Nil {
			recipientID = *inv.InvitedBy
		} else if inv.Institution != nil && inv.Institution.Representative != nil {
			recipientID = inv.Institution.Representative.UserID
		}

		if recipientID != uuid.Nil {
			instName := "the institution"
			if inv.Institution != nil && inv.Institution.Name != "" {
				instName = inv.Institution.Name
			}
			notif := &notifDomain.Notification{
				ID:            uuid.New(),
				UserID:        recipientID,
				InstitutionID: &inv.InstitutionID,
				Title:         "Educator Invitation Accepted",
				Message:       fmt.Sprintf("%s has accepted the invitation to join %s as an educator.", inv.Email, instName),
				Type:          "institution_invitation_accepted",
				ReferenceID:   &inv.ID,
				IsRead:        false,
				CreatedAt:     time.Now().UTC(),
			}
			_ = s.notifRepo.Create(ctx, notif)
		}
	}

	return mem, nil
}

// DeclineInvitation marks an invitation as revoked/declined.
func (s *institutionService) DeclineInvitation(ctx context.Context, rawToken string) error {
	cleanToken := strings.TrimSpace(rawToken)
	if cleanToken == "" {
		return domain.ErrInvitationNotFound
	}
	hasher := sha256.Sum256([]byte(cleanToken))
	tokenHash := hex.EncodeToString(hasher[:])

	inv, err := s.repo.GetInvitationByTokenHash(ctx, tokenHash)
	if err != nil {
		return domain.ErrInvitationNotFound
	}

	if inv.Status == domain.InvitationStatusAccepted {
		return domain.ErrInvitationAlreadyAccepted
	}
	if inv.Status == domain.InvitationStatusRevoked {
		return nil
	}
	if inv.Status == domain.InvitationStatusExpired || time.Now().UTC().After(inv.ExpiresAt) {
		return domain.ErrInvitationExpired
	}

	now := time.Now().UTC()
	inv.Status = domain.InvitationStatusRevoked
	inv.RevokedAt = &now
	if err := s.repo.UpdateInvitation(ctx, inv); err != nil {
		return err
	}

	if s.notifRepo != nil {
		var recipientID uuid.UUID
		if inv.InvitedBy != nil && *inv.InvitedBy != uuid.Nil {
			recipientID = *inv.InvitedBy
		} else if inv.Institution != nil && inv.Institution.Representative != nil {
			recipientID = inv.Institution.Representative.UserID
		}

		if recipientID != uuid.Nil {
			instName := "the institution"
			if inv.Institution != nil && inv.Institution.Name != "" {
				instName = inv.Institution.Name
			}
			notif := &notifDomain.Notification{
				ID:            uuid.New(),
				UserID:        recipientID,
				InstitutionID: &inv.InstitutionID,
				Title:         "Educator Invitation Declined",
				Message:       fmt.Sprintf("%s has declined the invitation to join %s.", inv.Email, instName),
				Type:          "institution_invitation_declined",
				ReferenceID:   &inv.ID,
				IsRead:        false,
				CreatedAt:     time.Now().UTC(),
			}
			_ = s.notifRepo.Create(ctx, notif)
		}
	}

	return nil
}

// ResendInvitation generates a new secure token, updates expiration, and redispatches the invitation email.
func (s *institutionService) ResendInvitation(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, invitationID uuid.UUID) (*domain.InstitutionEducatorInvitation, string, error) {
	if err := s.checkCanInvite(ctx, authUserID, institutionID); err != nil {
		return nil, "", err
	}

	inv, err := s.repo.GetInvitationByID(ctx, invitationID)
	if err != nil {
		return nil, "", err
	}
	if inv.InstitutionID != institutionID {
		return nil, "", domain.ErrInvitationNotFound
	}
	if inv.Status == domain.InvitationStatusAccepted {
		return nil, "", domain.ErrInvitationAlreadyAccepted
	}

	isMember, err := s.repo.IsUserMemberOfInstitution(ctx, institutionID, inv.Email)
	if err != nil {
		return nil, "", err
	}
	if isMember {
		return nil, "", domain.ErrMemberAlreadyExists
	}

	tokenBytes := make([]byte, 32)
	if _, err := rand.Read(tokenBytes); err != nil {
		return nil, "", err
	}
	rawToken := hex.EncodeToString(tokenBytes)
	hasher := sha256.Sum256([]byte(rawToken))
	tokenHash := hex.EncodeToString(hasher[:])
	expiresAt := time.Now().UTC().Add(7 * 24 * time.Hour)

	inv.TokenHash = tokenHash
	inv.ExpiresAt = expiresAt
	inv.Status = domain.InvitationStatusPending
	inv.RevokedAt = nil

	if err := s.repo.UpdateInvitation(ctx, inv); err != nil {
		return nil, "", err
	}

	if s.mailer != nil {
		inviterName := ""
		if s.userRepo != nil {
			if invUser, err := s.userRepo.GetByID(ctx, authUserID); err == nil && invUser != nil {
				inviterName = invUser.Email
			}
		}
		appURL := s.appURL
		if appURL == "" {
			appURL = "http://localhost:3000"
		}
		acceptURL := fmt.Sprintf("%s/invitations/accept?token=%s", appURL, rawToken)
		instName := "Institution"
		if inv.Institution != nil && inv.Institution.Name != "" {
			instName = inv.Institution.Name
		}
		roleName := "Educator"
		if inv.Role != nil && inv.Role.Name != "" {
			roleName = inv.Role.Name
		}
		_ = s.mailer.SendInvitationEmail(ctx, inv.Email, instName, inviterName, roleName, acceptURL, expiresAt)
	}

	return inv, rawToken, nil
}

// RevokeInvitation revokes an invitation, preventing it from being accepted.
func (s *institutionService) RevokeInvitation(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, invitationID uuid.UUID) error {
	if err := s.checkCanInvite(ctx, authUserID, institutionID); err != nil {
		return err
	}

	inv, err := s.repo.GetInvitationByID(ctx, invitationID)
	if err != nil {
		return err
	}
	if inv.InstitutionID != institutionID {
		return domain.ErrInvitationNotFound
	}
	if inv.Status == domain.InvitationStatusAccepted {
		return domain.ErrInvitationAlreadyAccepted
	}
	if inv.Status == domain.InvitationStatusRevoked {
		return nil
	}

	now := time.Now().UTC()
	inv.Status = domain.InvitationStatusRevoked
	inv.RevokedAt = &now
	return s.repo.UpdateInvitation(ctx, inv)
}

// GetInstitutionRoles returns all institution-scoped roles available for assignment.
func (s *institutionService) GetInstitutionRoles(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID) ([]domain.InstitutionRole, error) {
	if err := s.checkCanReadInstitution(ctx, authUserID, institutionID); err != nil {
		return nil, err
	}
	return s.repo.GetRolesByInstitutionID(ctx, institutionID)
}

// GetRolesByInstitutionID returns all institution-scoped roles without tenant membership checks (for platform administrators).
func (s *institutionService) GetRolesByInstitutionID(ctx context.Context, institutionID uuid.UUID) ([]domain.InstitutionRole, error) {
	inst, err := s.repo.GetByID(ctx, institutionID)
	if err != nil {
		return nil, err
	}
	if inst == nil {
		return nil, domain.ErrInstitutionNotFound
	}
	return s.repo.GetRolesByInstitutionID(ctx, institutionID)
}

// GetInstitutionPermissions lists all platform permissions available to be assigned to institution roles.
func (s *institutionService) GetInstitutionPermissions(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID) ([]domain.Permission, error) {
	if err := s.checkCanReadInstitution(ctx, authUserID, institutionID); err != nil {
		return nil, err
	}
	return s.repo.ListPermissionsByInstitutionRoles(ctx, institutionID)
}

// UpdateRolePermissions sets all permissions for an institution role.
func (s *institutionService) UpdateRolePermissions(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, roleID uuid.UUID, permissionIDs []int) (*domain.InstitutionRole, error) {
	if err := s.checkCanManageRoles(ctx, authUserID, institutionID); err != nil {
		return nil, err
	}

	role, err := s.repo.GetRoleByID(ctx, roleID)
	if err != nil {
		return nil, err
	}
	if role == nil || role.InstitutionID != institutionID {
		return nil, domain.ErrInstitutionRoleNotFound
	}

	// Safeguard: Prevent removing core role-management permission from the representative role
	if role.Slug == domain.InstitutionRoleRepresentativeSlug {
		perm, err := s.repo.GetPermissionByCode(ctx, domain.PermissionInstitutionRolesManage)
		if err == nil && perm != nil {
			hasCorePerm := false
			for _, pid := range permissionIDs {
				if pid == perm.ID {
					hasCorePerm = true
					break
				}
			}
			if !hasCorePerm {
				// Automatically preserve the core permission to safeguard administrative access
				permissionIDs = append(permissionIDs, perm.ID)
			}
		}
	}

	if err := s.repo.UpdateRolePermissions(ctx, roleID, permissionIDs); err != nil {
		return nil, err
	}

	return s.repo.GetRoleByID(ctx, roleID)
}

// ToggleRolePermission grants or revokes a single permission for an institution role.
func (s *institutionService) ToggleRolePermission(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, roleID uuid.UUID, permissionID int, granted bool) (*domain.InstitutionRole, error) {
	if err := s.checkCanManageRoles(ctx, authUserID, institutionID); err != nil {
		return nil, err
	}

	role, err := s.repo.GetRoleByID(ctx, roleID)
	if err != nil {
		return nil, err
	}
	if role == nil || role.InstitutionID != institutionID {
		return nil, domain.ErrInstitutionRoleNotFound
	}

	perm, err := s.repo.GetPermissionByID(ctx, permissionID)
	if err != nil {
		return nil, err
	}

	// Safeguard: Prevent revoking the primary role-management permission from the representative role
	if role.Slug == domain.InstitutionRoleRepresentativeSlug && perm.Code == domain.PermissionInstitutionRolesManage && !granted {
		return nil, domain.ErrCannotRevokeAdminPermission
	}

	if err := s.repo.ToggleRolePermission(ctx, roleID, permissionID, granted); err != nil {
		return nil, err
	}

	return s.repo.GetRoleByID(ctx, roleID)
}

// AssignRoleToInstitution provisions or updates a role scoped to an institution.
func (s *institutionService) AssignRoleToInstitution(ctx context.Context, institutionID uuid.UUID, name string, slug string, description string, permissionIDs []int) (*domain.InstitutionRole, error) {
	inst, err := s.repo.GetByID(ctx, institutionID)
	if err != nil {
		return nil, err
	}
	if inst == nil {
		return nil, domain.ErrInstitutionNotFound
	}

	return s.repo.AssignRoleToInstitution(ctx, institutionID, name, slug, description, permissionIDs)
}

// CreateInstitutionRole creates a custom role scoped to an institution on behalf of an authorized representative.
func (s *institutionService) CreateInstitutionRole(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, name string, slug string, description string, permissionIDs []int) (*domain.InstitutionRole, error) {
	if err := s.checkCanManageRoles(ctx, authUserID, institutionID); err != nil {
		return nil, err
	}
	return s.AssignRoleToInstitution(ctx, institutionID, name, slug, description, permissionIDs)
}

// AssignPlatformRoleToInstitutions provisions a platform role across multiple target institutions.
func (s *institutionService) AssignPlatformRoleToInstitutions(ctx context.Context, platformRoleID int, institutionIDs []uuid.UUID) ([]*domain.InstitutionRole, error) {
	if len(institutionIDs) == 0 {
		return []*domain.InstitutionRole{}, nil
	}
	return s.repo.AssignPlatformRoleToInstitutions(ctx, platformRoleID, institutionIDs)
}

// DeleteInstitutionRole removes an institution role if eligible.
func (s *institutionService) DeleteInstitutionRole(ctx context.Context, institutionID uuid.UUID, roleID uuid.UUID) error {
	inst, err := s.repo.GetByID(ctx, institutionID)
	if err != nil {
		return err
	}
	if inst == nil {
		return domain.ErrInstitutionNotFound
	}
	return s.repo.DeleteInstitutionRole(ctx, institutionID, roleID)
}

// AssignMemberRole changes/assigns the institution role for a given member.
func (s *institutionService) AssignMemberRole(ctx context.Context, authUserID uuid.UUID, institutionID uuid.UUID, memberID uuid.UUID, roleID uuid.UUID) (*domain.InstitutionMember, error) {
	if err := s.checkCanManageMembers(ctx, authUserID, institutionID); err != nil {
		return nil, err
	}

	if err := s.repo.AssignMemberRole(ctx, institutionID, memberID, roleID, &authUserID); err != nil {
		return nil, err
	}

	return s.repo.GetMemberByID(ctx, institutionID, memberID)
}




