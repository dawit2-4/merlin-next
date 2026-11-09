package service

import (
	"context"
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
}

type institutionService struct {
	repo      domain.InstitutionRepository
	notifRepo notifDomain.NotificationRepository
}

// NewService creates a new institution Service with optional notification repository.
func NewService(repo domain.InstitutionRepository, notifRepo ...notifDomain.NotificationRepository) Service {
	s := &institutionService{repo: repo}
	if len(notifRepo) > 0 {
		s.notifRepo = notifRepo[0]
	}
	return s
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
