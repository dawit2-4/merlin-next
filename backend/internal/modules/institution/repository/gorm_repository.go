package repository

import (
	"context"
	"errors"
	"strings"
	"time"

	authDomain "github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/institution/domain"
	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// GormInstitutionRepository implements domain.InstitutionRepository using GORM.
type GormInstitutionRepository struct {
	db *gorm.DB
}

// NewGormInstitutionRepository constructs a new GormInstitutionRepository.
func NewGormInstitutionRepository(db *gorm.DB) *GormInstitutionRepository {
	return &GormInstitutionRepository{db: db}
}

// CreateWithProfile creates both the Institution and its associated InstitutionProfile atomically in a single transaction.
func (r *GormInstitutionRepository) CreateWithProfile(ctx context.Context, inst *domain.Institution, profile *domain.InstitutionProfile) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(inst).Error; err != nil {
			if strings.Contains(err.Error(), "idx_institutions_slug") || strings.Contains(err.Error(), "duplicate key") || strings.Contains(err.Error(), "unique") {
				return domain.ErrSlugConflict
			}
			return err
		}

		profile.InstitutionID = inst.ID
		if err := tx.Create(profile).Error; err != nil {
			return err
		}

		inst.Profile = profile

		// Seed the institution_representative role for this institution
		desc := "Full administrative permissions within the institution"
		repRole := domain.InstitutionRole{
			ID:            uuid.New(),
			InstitutionID: inst.ID,
			Name:          domain.InstitutionRoleRepresentativeName,
			Slug:          domain.InstitutionRoleRepresentativeSlug,
			Description:   &desc,
		}
		if err := tx.Clauses(clause.OnConflict{DoNothing: true}).Create(&repRole).Error; err != nil {
			return err
		}

		// Ensure we have the role's ID
		if repRole.ID == uuid.Nil {
			_ = tx.Where("institution_id = ? AND slug = ?", inst.ID, domain.InstitutionRoleRepresentativeSlug).First(&repRole).Error
		}

		// Link all applicable institution permissions to the institution_representative role
		var perms []domain.Permission
		applicablePermCodes := []string{
			domain.PermissionInstitutionProfileRead,
			domain.PermissionInstitutionProfileWrite,
			domain.PermissionInstitutionMembersRead,
			domain.PermissionInstitutionMembersManage,
			domain.PermissionInstitutionMembersInvite,
			domain.PermissionInstitutionRolesManage,
			domain.PermissionInstitutionLearnersManage,
			domain.PermissionInstitutionProgramsManage,
			domain.PermissionInstitutionContentManage,
			domain.PermissionInstitutionAnalyticsView,
			domain.PermissionInstitutionSettingsManage,
			"content:create",
			"content:review",
			"analytics:view",
			"users:read",
			"users:write",
			"rbac:manage",
			"grade_levels:read",
			"grade_levels:write",
		}
		if err := tx.Where("code IN ?", applicablePermCodes).Find(&perms).Error; err == nil && len(perms) > 0 {
			for _, p := range perms {
				rolePerm := domain.InstitutionRolePermission{
					InstitutionRoleID: repRole.ID,
					PermissionID:      p.ID,
				}
				_ = tx.Clauses(clause.OnConflict{DoNothing: true}).Create(&rolePerm).Error
			}
		}

		// If representative is specified, create membership and assign the institution_representative role
		if inst.RepresentativeID != nil {
			var repProfile authDomain.InstitutionRepresentativeProfile
			if err := tx.First(&repProfile, "id = ?", inst.RepresentativeID).Error; err == nil {
				now := time.Now().UTC()
				membership := domain.EducatorInstitutionMembership{
					ID:             uuid.New(),
					InstitutionID:  inst.ID,
					UserID:         &repProfile.UserID,
					Status:         domain.MembershipStatusActive,
					MembershipType: domain.MembershipTypeEmployee,
					JoinedAt:       &now,
				}
				if err := tx.Clauses(clause.OnConflict{DoNothing: true}).Create(&membership).Error; err == nil {
					if membership.ID == uuid.Nil {
						_ = tx.Where("institution_id = ? AND user_id = ?", inst.ID, repProfile.UserID).First(&membership).Error
					}
					emr := domain.EducatorMembershipRole{
						InstitutionID:     inst.ID,
						MembershipID:      membership.ID,
						InstitutionRoleID: repRole.ID,
						AssignedBy:        &repProfile.UserID,
						AssignedAt:        now,
					}
					_ = tx.Clauses(clause.OnConflict{DoNothing: true}).Create(&emr).Error
				}
			}
		}

		return nil
	})
}

// GetByID fetches an institution by ID including its profile.
func (r *GormInstitutionRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.Institution, error) {
	var inst domain.Institution
	err := r.db.WithContext(ctx).
		Preload("Profile").
		Preload("Representative").
		Where("id = ?", id).
		First(&inst).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrInstitutionNotFound
		}
		return nil, err
	}
	return &inst, nil
}

// GetBySlug fetches an institution by lowercase slug including its profile.
func (r *GormInstitutionRepository) GetBySlug(ctx context.Context, slug string) (*domain.Institution, error) {
	var inst domain.Institution
	cleanSlug := strings.ToLower(strings.TrimSpace(slug))
	err := r.db.WithContext(ctx).
		Preload("Profile").
		Preload("Representative").
		Where("LOWER(slug) = ?", cleanSlug).
		First(&inst).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrInstitutionNotFound
		}
		return nil, err
	}
	return &inst, nil
}

// SlugExists returns true if a non-deleted institution with the given slug exists.
func (r *GormInstitutionRepository) SlugExists(ctx context.Context, slug string) (bool, error) {
	var count int64
	cleanSlug := strings.ToLower(strings.TrimSpace(slug))
	err := r.db.WithContext(ctx).
		Model(&domain.Institution{}).
		Where("LOWER(slug) = ?", cleanSlug).
		Count(&count).Error
	if err != nil {
		return false, err
	}
	return count > 0, nil
}

// GetRepresentativeProfileByUserID retrieves the InstitutionRepresentativeProfile for a user.
func (r *GormInstitutionRepository) GetRepresentativeProfileByUserID(ctx context.Context, userID uuid.UUID) (*authDomain.InstitutionRepresentativeProfile, error) {
	var rep authDomain.InstitutionRepresentativeProfile
	err := r.db.WithContext(ctx).Preload("User").Where("user_id = ?", userID).First(&rep).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrRepresentativeProfileRequired
		}
		return nil, err
	}
	return &rep, nil
}

// GetActiveVerificationRequest checks if an institution already has an active verification request.
func (r *GormInstitutionRepository) GetActiveVerificationRequest(ctx context.Context, institutionID uuid.UUID) (*domain.InstitutionVerificationRequest, error) {
	var req domain.InstitutionVerificationRequest
	err := r.db.WithContext(ctx).
		Preload("Documents").
		Where("institution_id = ? AND status IN ('pending', 'under_review', 'requires_information')", institutionID).
		First(&req).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil // No active request found
		}
		return nil, err
	}
	return &req, nil
}

// CreateVerificationSubmission atomically creates a verification request, attaches documents, and updates legal profile details.
func (r *GormInstitutionRepository) CreateVerificationSubmission(ctx context.Context, req *domain.InstitutionVerificationRequest, docs []domain.InstitutionVerificationDocument, legalName string, regNum string, regDate time.Time) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// 1. Ensure no active verification request exists
		var activeCount int64
		if err := tx.Model(&domain.InstitutionVerificationRequest{}).
			Where("institution_id = ? AND status IN ('pending', 'under_review', 'requires_information')", req.InstitutionID).
			Count(&activeCount).Error; err != nil {
			return err
		}
		if activeCount > 0 {
			return domain.ErrActiveVerificationRequestExists
		}

		// 2. Insert verification request
		if err := tx.Create(req).Error; err != nil {
			if strings.Contains(err.Error(), "idx_one_active_inst_verification_request") || strings.Contains(err.Error(), "duplicate key") {
				return domain.ErrActiveVerificationRequestExists
			}
			return err
		}

		// 3. Insert documents
		for i := range docs {
			docs[i].VerificationRequestID = req.ID
			if err := tx.Create(&docs[i]).Error; err != nil {
				return err
			}
		}
		req.Documents = docs

		// 4. Update institution_profiles with legal information without overwriting other profile fields
		updates := map[string]interface{}{
			"legal_name":          legalName,
			"registration_number": regNum,
			"registration_date":   regDate,
			"verification_status": "pending",
			"updated_at":          time.Now().UTC(),
		}
		if err := tx.Model(&domain.InstitutionProfile{}).
			Where("institution_id = ?", req.InstitutionID).
			Updates(updates).Error; err != nil {
			return err
		}

		return nil
	})
}

// UpdateVerificationSubmission atomically updates an existing verification request (e.g. from requires_information),
// updates attached documents, and updates legal profile details.
func (r *GormInstitutionRepository) UpdateVerificationSubmission(ctx context.Context, reqID uuid.UUID, submitterID *uuid.UUID, submitterEmail string, docs []domain.InstitutionVerificationDocument, legalName string, regNum string, regDate time.Time) (*domain.InstitutionVerificationRequest, error) {
	var updatedReq domain.InstitutionVerificationRequest
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var req domain.InstitutionVerificationRequest
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).
			Where("id = ?", reqID).First(&req).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return domain.ErrVerificationRequestNotFound
			}
			return err
		}

		if req.Status != domain.VerificationRequestStatusRequiresInformation {
			return domain.ErrActiveVerificationRequestExists
		}

		now := time.Now().UTC()
		reqUpdates := map[string]interface{}{
			"status":             domain.VerificationRequestStatusPending,
			"submitted_at":       now,
			"submitted_by":       submitterID,
			"submitted_by_email": submitterEmail,
			"reviewed_by":        nil,
			"reviewed_at":        nil,
			"updated_at":         now,
		}
		if err := tx.Model(&domain.InstitutionVerificationRequest{}).Where("id = ?", req.ID).Updates(reqUpdates).Error; err != nil {
			return err
		}

		for _, newDoc := range docs {
			var existingDoc domain.InstitutionVerificationDocument
			err := tx.Where("verification_request_id = ? AND document_type = ?", req.ID, newDoc.DocumentType).First(&existingDoc).Error
			if err == nil {
				docUpdates := map[string]interface{}{
					"document_name":     newDoc.DocumentName,
					"document_url":      newDoc.DocumentURL,
					"mime_type":         newDoc.MimeType,
					"file_size":         newDoc.FileSize,
					"document_number":   newDoc.DocumentNumber,
					"issuing_authority": newDoc.IssuingAuthority,
					"issue_date":        newDoc.IssueDate,
					"expiry_date":       newDoc.ExpiryDate,
					"review_status":     domain.DocumentReviewStatusPending,
					"review_notes":      nil,
					"reviewed_by":       nil,
					"reviewed_at":       nil,
					"updated_at":        now,
				}
				if err := tx.Model(&domain.InstitutionVerificationDocument{}).Where("id = ?", existingDoc.ID).Updates(docUpdates).Error; err != nil {
					return err
				}
			} else if errors.Is(err, gorm.ErrRecordNotFound) {
				docToCreate := newDoc
				docToCreate.VerificationRequestID = req.ID
				docToCreate.ReviewStatus = domain.DocumentReviewStatusPending
				if err := tx.Create(&docToCreate).Error; err != nil {
					return err
				}
			} else {
				return err
			}
		}

		profUpdates := map[string]interface{}{
			"legal_name":          legalName,
			"registration_number": regNum,
			"registration_date":   regDate,
			"verification_status": "pending",
			"updated_at":          now,
		}
		if err := tx.Model(&domain.InstitutionProfile{}).
			Where("institution_id = ?", req.InstitutionID).
			Updates(profUpdates).Error; err != nil {
			return err
		}

		return tx.Preload("Documents").Where("id = ?", req.ID).First(&updatedReq).Error
	})
	if err != nil {
		return nil, err
	}
	return &updatedReq, nil
}

// GetVerificationRequestByID retrieves an InstitutionVerificationRequest by ID with documents preloaded.
func (r *GormInstitutionRepository) GetVerificationRequestByID(ctx context.Context, id uuid.UUID) (*domain.InstitutionVerificationRequest, error) {
	var req domain.InstitutionVerificationRequest
	err := r.db.WithContext(ctx).
		Preload("Documents").
		Preload("Institution").
		Where("id = ?", id).
		First(&req).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrVerificationRequestNotFound
		}
		return nil, err
	}
	return &req, nil
}

// ListVerificationRequests lists verification requests for administrators with pagination, filtering, and document counters.
func (r *GormInstitutionRepository) ListVerificationRequests(ctx context.Context, filter domain.AdminVerificationFilter) ([]domain.AdminVerificationRequestItem, int64, error) {
	// Base query joining institutions and profiles
	base := r.db.WithContext(ctx).Table("institution_verification_requests ivr").
		Joins("JOIN institutions i ON i.id = ivr.institution_id").
		Joins("LEFT JOIN institution_profiles ip ON ip.institution_id = i.id").
		Where("ivr.deleted_at IS NULL AND i.deleted_at IS NULL")

	if filter.ExcludeApproved {
		base = base.Where("ivr.status != ?", domain.VerificationRequestStatusApproved)
	}

	if filter.Status != "" && filter.Status != "all" {
		base = base.Where("ivr.status = ?", filter.Status)
	}

	if filter.Search != "" {
		searchPattern := "%" + strings.ToLower(filter.Search) + "%"
		base = base.Where("(LOWER(i.name) LIKE ? OR LOWER(ip.legal_name) LIKE ? OR LOWER(ip.registration_number) LIKE ?)", searchPattern, searchPattern, searchPattern)
	}

	var total int64
	if err := base.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	// Main select with document aggregations
	query := r.db.WithContext(ctx).Table("institution_verification_requests ivr").
		Select(`ivr.id,
			ivr.institution_id,
			i.name AS institution_name,
			COALESCE(ip.legal_name, '') AS legal_name,
			COALESCE(ip.registration_number, '') AS registration_number,
			i.institution_type,
			COALESCE(ivr.submitted_by_email, '') AS submitted_by,
			ivr.submitted_at,
			ivr.status,
			COALESCE(COUNT(d.id), 0) AS total_documents,
			COALESCE(COUNT(CASE WHEN d.review_status IN ('approved', 'accepted') THEN 1 END), 0) AS approved_documents,
			COALESCE(COUNT(CASE WHEN d.review_status = 'rejected' THEN 1 END), 0) AS rejected_documents,
			COALESCE(COUNT(CASE WHEN d.review_status = 'pending' THEN 1 END), 0) AS pending_documents`).
		Joins("JOIN institutions i ON i.id = ivr.institution_id").
		Joins("LEFT JOIN institution_profiles ip ON ip.institution_id = i.id").
		Joins("LEFT JOIN institution_verification_documents d ON d.verification_request_id = ivr.id").
		Where("ivr.deleted_at IS NULL AND i.deleted_at IS NULL")

	if filter.ExcludeApproved {
		query = query.Where("ivr.status != ?", domain.VerificationRequestStatusApproved)
	}

	if filter.Status != "" && filter.Status != "all" {
		query = query.Where("ivr.status = ?", filter.Status)
	}

	if filter.Search != "" {
		searchPattern := "%" + strings.ToLower(filter.Search) + "%"
		query = query.Where("(LOWER(i.name) LIKE ? OR LOWER(ip.legal_name) LIKE ? OR LOWER(ip.registration_number) LIKE ?)", searchPattern, searchPattern, searchPattern)
	}

	query = query.Group("ivr.id, ivr.institution_id, i.name, ip.legal_name, ip.registration_number, i.institution_type, ivr.submitted_by_email, ivr.submitted_at, ivr.status")

	sortCol := "ivr.submitted_at"
	if strings.ToLower(filter.SortBy) == "institution_name" {
		sortCol = "i.name"
	}
	sortOrder := "DESC"
	if strings.ToUpper(filter.SortOrder) == "ASC" {
		sortOrder = "ASC"
	}
	query = query.Order(sortCol + " " + sortOrder)

	limit := filter.Limit
	if limit <= 0 {
		limit = 10
	}
	page := filter.Page
	if page <= 0 {
		page = 1
	}
	offset := (page - 1) * limit
	query = query.Offset(offset).Limit(limit)

	var items []domain.AdminVerificationRequestItem
	if err := query.Scan(&items).Error; err != nil {
		return nil, 0, err
	}

	return items, total, nil
}

// GetVerificationRequestDetails returns a verification request with institution, profile, representative, reviewer, and documents preloaded.
func (r *GormInstitutionRepository) GetVerificationRequestDetails(ctx context.Context, requestID uuid.UUID) (*domain.InstitutionVerificationRequest, error) {
	var req domain.InstitutionVerificationRequest
	err := r.db.WithContext(ctx).
		Preload("Institution").
		Preload("Institution.Profile").
		Preload("Submitter").
		Preload("Submitter.User").
		Preload("Reviewer").
		Preload("Documents", func(db *gorm.DB) *gorm.DB {
			return db.Order("institution_verification_documents.created_at ASC")
		}).
		Preload("Documents.Reviewer").
		Where("id = ?", requestID).
		First(&req).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrVerificationRequestNotFound
		}
		return nil, err
	}
	return &req, nil
}

// GetVerificationDocumentByID retrieves a single verification document by its ID.
func (r *GormInstitutionRepository) GetVerificationDocumentByID(ctx context.Context, docID uuid.UUID) (*domain.InstitutionVerificationDocument, error) {
	var doc domain.InstitutionVerificationDocument
	err := r.db.WithContext(ctx).
		Preload("VerificationRequest").
		Preload("Reviewer").
		Where("id = ?", docID).
		First(&doc).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrVerificationDocumentNotFound
		}
		return nil, err
	}
	return &doc, nil
}

// ReviewVerificationDocument updates an individual document's review status, reviewer ID, timestamp, and review notes.
func (r *GormInstitutionRepository) ReviewVerificationDocument(ctx context.Context, docID uuid.UUID, adminID uuid.UUID, status string, notes *string) (*domain.InstitutionVerificationDocument, error) {
	if status != domain.DocumentReviewStatusApproved && status != domain.DocumentReviewStatusRejected {
		return nil, domain.ErrInvalidReviewStatus
	}
	if status == domain.DocumentReviewStatusRejected && (notes == nil || strings.TrimSpace(*notes) == "") {
		return nil, domain.ErrReviewNotesRequired
	}

	var updatedDoc domain.InstitutionVerificationDocument
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var doc domain.InstitutionVerificationDocument
		if err := tx.Where("id = ?", docID).First(&doc).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return domain.ErrVerificationDocumentNotFound
			}
			return err
		}

		now := time.Now().UTC()
		updates := map[string]interface{}{
			"review_status": status,
			"reviewed_by":   adminID,
			"reviewed_at":   now,
			"review_notes":  notes,
			"updated_at":    now,
		}

		if err := tx.Model(&domain.InstitutionVerificationDocument{}).
			Where("id = ?", docID).
			Updates(updates).Error; err != nil {
			return err
		}

		// When document is reviewed, transition parent request from pending -> under_review if needed
		if err := tx.Model(&domain.InstitutionVerificationRequest{}).
			Where("id = ? AND status = ?", doc.VerificationRequestID, domain.VerificationRequestStatusPending).
			Updates(map[string]interface{}{
				"status":     domain.VerificationRequestStatusUnderReview,
				"updated_at": now,
			}).Error; err != nil {
			return err
		}

		return tx.Preload("Reviewer").Where("id = ?", docID).First(&updatedDoc).Error
	})

	if err != nil {
		return nil, err
	}
	return &updatedDoc, nil
}

// ApplyFinalDecision executes the final decision (approved, rejected, requires_information) atomically inside a transaction with row locking.
func (r *GormInstitutionRepository) ApplyFinalDecision(ctx context.Context, requestID uuid.UUID, adminID uuid.UUID, decision string, notes *string, reason *string) (*domain.InstitutionVerificationRequest, error) {
	if decision != domain.VerificationRequestStatusApproved &&
		decision != domain.VerificationRequestStatusRejected &&
		decision != domain.VerificationRequestStatusRequiresInformation {
		return nil, domain.ErrInvalidDecision
	}

	if decision == domain.VerificationRequestStatusRejected && (reason == nil || strings.TrimSpace(*reason) == "") {
		return nil, domain.ErrReviewNotesRequired
	}

	if decision == domain.VerificationRequestStatusRequiresInformation && (notes == nil || strings.TrimSpace(*notes) == "") {
		return nil, domain.ErrReviewNotesRequired
	}

	var updatedReq domain.InstitutionVerificationRequest
	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var req domain.InstitutionVerificationRequest
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).
			Where("id = ?", requestID).
			First(&req).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return domain.ErrVerificationRequestNotFound
			}
			return err
		}

		if req.Status == domain.VerificationRequestStatusApproved || req.Status == domain.VerificationRequestStatusRejected {
			return domain.ErrVerificationRequestAlreadyFinalized
		}

		now := time.Now().UTC()

		switch decision {
		case domain.VerificationRequestStatusApproved:
			var docs []domain.InstitutionVerificationDocument
			if err := tx.Where("verification_request_id = ?", req.ID).Find(&docs).Error; err != nil {
				return err
			}
			if len(docs) < 2 {
				return domain.ErrIncompleteDocumentReview
			}
			for _, d := range docs {
				if d.ReviewStatus != domain.DocumentReviewStatusApproved && d.ReviewStatus != domain.DocumentReviewStatusAccepted {
					return domain.ErrIncompleteDocumentReview
				}
			}

			reqUpdates := map[string]interface{}{
				"status":       domain.VerificationRequestStatusApproved,
				"reviewed_by":  adminID,
				"reviewed_at":  now,
				"review_notes": notes,
				"updated_at":   now,
			}
			if err := tx.Model(&domain.InstitutionVerificationRequest{}).Where("id = ?", req.ID).Updates(reqUpdates).Error; err != nil {
				return err
			}

			if err := tx.Model(&domain.Institution{}).Where("id = ?", req.InstitutionID).Updates(map[string]interface{}{
				"status":     domain.InstitutionStatusActive,
				"updated_at": now,
			}).Error; err != nil {
				return err
			}

			if err := tx.Model(&domain.InstitutionProfile{}).Where("institution_id = ?", req.InstitutionID).Updates(map[string]interface{}{
				"verification_status": "verified",
				"verified_by":         adminID,
				"verified_at":         now,
				"updated_at":          now,
			}).Error; err != nil {
				return err
			}

		case domain.VerificationRequestStatusRejected:
			reqUpdates := map[string]interface{}{
				"status":           domain.VerificationRequestStatusRejected,
				"reviewed_by":      adminID,
				"reviewed_at":      now,
				"rejection_reason": reason,
				"review_notes":     notes,
				"updated_at":       now,
			}
			if err := tx.Model(&domain.InstitutionVerificationRequest{}).Where("id = ?", req.ID).Updates(reqUpdates).Error; err != nil {
				return err
			}

			if err := tx.Model(&domain.InstitutionProfile{}).Where("institution_id = ?", req.InstitutionID).Updates(map[string]interface{}{
				"verification_status": "rejected",
				"updated_at":          now,
			}).Error; err != nil {
				return err
			}

		case domain.VerificationRequestStatusRequiresInformation:
			reqUpdates := map[string]interface{}{
				"status":       domain.VerificationRequestStatusRequiresInformation,
				"reviewed_by":  adminID,
				"reviewed_at":  now,
				"review_notes": notes,
				"updated_at":   now,
			}
			if err := tx.Model(&domain.InstitutionVerificationRequest{}).Where("id = ?", req.ID).Updates(reqUpdates).Error; err != nil {
				return err
			}

			if err := tx.Model(&domain.InstitutionProfile{}).Where("institution_id = ?", req.InstitutionID).Updates(map[string]interface{}{
				"verification_status": "requires_information",
				"updated_at":          now,
			}).Error; err != nil {
				return err
			}
		}

		return tx.Preload("Institution").
			Preload("Institution.Profile").
			Preload("Submitter").
			Preload("Reviewer").
			Preload("Documents").
			Where("id = ?", req.ID).
			First(&updatedReq).Error
	})

	if err != nil {
		return nil, err
	}
	return &updatedReq, nil
}

// GetInstitutionByRepresentativeUserID returns the institution associated with a representative user ID.
func (r *GormInstitutionRepository) GetInstitutionByRepresentativeUserID(ctx context.Context, userID uuid.UUID) (*domain.Institution, error) {
	repProfile, err := r.GetRepresentativeProfileByUserID(ctx, userID)
	if err != nil && !errors.Is(err, domain.ErrRepresentativeProfileRequired) {
		return nil, err
	}

	var inst domain.Institution
	query := r.db.WithContext(ctx).
		Preload("Profile").
		Preload("Representative").
		Preload("Representative.User").
		Preload("VerificationRequests", func(db *gorm.DB) *gorm.DB {
			return db.Order("created_at DESC")
		}).
		Preload("VerificationRequests.Documents")

	if repProfile != nil {
		query = query.Where("institutions.representative_id = ? OR institutions.id IN (SELECT eim.institution_id FROM educator_institution_memberships eim JOIN educator_membership_roles emr ON emr.membership_id = eim.id AND emr.institution_id = eim.institution_id JOIN institution_roles ir ON ir.id = emr.institution_role_id AND ir.institution_id = emr.institution_id WHERE (eim.user_id = ? OR eim.educator_id IN (SELECT id FROM educator_profiles WHERE user_id = ?)) AND eim.status = 'active' AND ir.slug = ?)", repProfile.ID, userID, userID, domain.InstitutionRoleRepresentativeSlug)
	} else {
		query = query.Where("institutions.id IN (SELECT eim.institution_id FROM educator_institution_memberships eim JOIN educator_membership_roles emr ON emr.membership_id = eim.id AND emr.institution_id = eim.institution_id JOIN institution_roles ir ON ir.id = emr.institution_role_id AND ir.institution_id = emr.institution_id WHERE (eim.user_id = ? OR eim.educator_id IN (SELECT id FROM educator_profiles WHERE user_id = ?)) AND eim.status = 'active' AND ir.slug = ?)", userID, userID, domain.InstitutionRoleRepresentativeSlug)
	}

	err = query.First(&inst).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrInstitutionNotFound
		}
		return nil, err
	}
	return &inst, nil
}

// GetVerificationSummary returns counts of verification requests grouped by their statuses.
func (r *GormInstitutionRepository) GetVerificationSummary(ctx context.Context) (*domain.VerificationSummary, error) {
	summary := &domain.VerificationSummary{}

	r.db.WithContext(ctx).Table("institution_verification_requests").
		Where("deleted_at IS NULL").
		Count(&summary.Total)

	r.db.WithContext(ctx).Table("institution_verification_requests").
		Where("deleted_at IS NULL AND status IN ('pending', 'under_review')").
		Count(&summary.PendingReview)

	r.db.WithContext(ctx).Table("institution_verification_requests").
		Where("deleted_at IS NULL AND status = 'pending'").
		Count(&summary.Pending)

	r.db.WithContext(ctx).Table("institution_verification_requests").
		Where("deleted_at IS NULL AND status = 'under_review'").
		Count(&summary.UnderReview)

	r.db.WithContext(ctx).Table("institution_verification_requests").
		Where("deleted_at IS NULL AND status = 'approved'").
		Count(&summary.Approved)

	r.db.WithContext(ctx).Table("institution_verification_requests").
		Where("deleted_at IS NULL AND status = 'rejected'").
		Count(&summary.Rejected)

	r.db.WithContext(ctx).Table("institution_verification_requests").
		Where("deleted_at IS NULL AND status = 'requires_information'").
		Count(&summary.RequiresInformation)

	return summary, nil
}

// ListInstitutionsForAdmin retrieves all registered institutions with multi-field search, operational/verification status filters, type filtering, sorting, and pagination.
func (r *GormInstitutionRepository) ListInstitutionsForAdmin(ctx context.Context, filter domain.AdminInstitutionListFilter) ([]domain.AdminInstitutionListItem, int64, error) {
	base := r.db.WithContext(ctx).Table("institutions i").
		Joins("LEFT JOIN institution_profiles ip ON ip.institution_id = i.id").
		Where("i.deleted_at IS NULL")

	if filter.OperationalStatus != "" && filter.OperationalStatus != "all" {
		base = base.Where("i.status = ?", filter.OperationalStatus)
	}

	if filter.VerificationStatus != "" && filter.VerificationStatus != "all" {
		if filter.VerificationStatus == "approved" || filter.VerificationStatus == "verified" {
			base = base.Where("ip.verification_status = 'verified'")
		} else {
			base = base.Where("ip.verification_status = ?", filter.VerificationStatus)
		}
	}

	if filter.InstitutionType != "" && filter.InstitutionType != "all" {
		base = base.Where("i.institution_type = ?", filter.InstitutionType)
	}

	if filter.Search != "" {
		searchPattern := "%" + strings.ToLower(filter.Search) + "%"
		base = base.Where("(LOWER(i.name) LIKE ? OR LOWER(ip.legal_name) LIKE ? OR LOWER(ip.registration_number) LIKE ? OR LOWER(ip.contact_email) LIKE ?)",
			searchPattern, searchPattern, searchPattern, searchPattern)
	}

	var total int64
	if err := base.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	query := r.db.WithContext(ctx).Table("institutions i").
		Select(`i.id,
			i.name,
			i.slug,
			i.institution_type,
			i.status AS operational_status,
			COALESCE(ip.verification_status, 'unverified') AS verification_status,
			COALESCE(ip.legal_name, '') AS legal_name,
			COALESCE(ip.registration_number, '') AS registration_number,
			COALESCE(ip.contact_email, '') AS contact_email,
			COALESCE(ip.contact_phone, '') AS contact_phone,
			COALESCE(ip.city, '') AS city,
			COALESCE(ip.region, '') AS region,
			i.created_at,
			i.updated_at,
			(
				SELECT ivr.id FROM institution_verification_requests ivr
				WHERE ivr.institution_id = i.id AND ivr.deleted_at IS NULL
				ORDER BY ivr.created_at DESC LIMIT 1
			) AS active_verification_request_id`).
		Joins("LEFT JOIN institution_profiles ip ON ip.institution_id = i.id").
		Where("i.deleted_at IS NULL")

	if filter.OperationalStatus != "" && filter.OperationalStatus != "all" {
		query = query.Where("i.status = ?", filter.OperationalStatus)
	}

	if filter.VerificationStatus != "" && filter.VerificationStatus != "all" {
		if filter.VerificationStatus == "approved" || filter.VerificationStatus == "verified" {
			query = query.Where("ip.verification_status = 'verified'")
		} else {
			query = query.Where("ip.verification_status = ?", filter.VerificationStatus)
		}
	}

	if filter.InstitutionType != "" && filter.InstitutionType != "all" {
		query = query.Where("i.institution_type = ?", filter.InstitutionType)
	}

	if filter.Search != "" {
		searchPattern := "%" + strings.ToLower(filter.Search) + "%"
		query = query.Where("(LOWER(i.name) LIKE ? OR LOWER(ip.legal_name) LIKE ? OR LOWER(ip.registration_number) LIKE ? OR LOWER(ip.contact_email) LIKE ?)",
			searchPattern, searchPattern, searchPattern, searchPattern)
	}

	sortCol := "i.created_at"
	switch strings.ToLower(filter.SortBy) {
	case "name":
		sortCol = "i.name"
	case "updated_at":
		sortCol = "i.updated_at"
	case "status":
		sortCol = "i.status"
	case "created_at":
		sortCol = "i.created_at"
	}

	sortOrder := "DESC"
	if strings.ToUpper(filter.SortOrder) == "ASC" {
		sortOrder = "ASC"
	}
	query = query.Order(sortCol + " " + sortOrder)

	limit := filter.Limit
	if limit <= 0 {
		limit = 10
	}
	page := filter.Page
	if page <= 0 {
		page = 1
	}
	offset := (page - 1) * limit
	query = query.Offset(offset).Limit(limit)

	var items []domain.AdminInstitutionListItem
	if err := query.Scan(&items).Error; err != nil {
		return nil, 0, err
	}

	return items, total, nil
}

// GetAdminInstitutionDetail returns comprehensive institution data including profile, representative, and verification requests.
func (r *GormInstitutionRepository) GetAdminInstitutionDetail(ctx context.Context, institutionID uuid.UUID) (*domain.AdminInstitutionDetail, error) {
	var inst domain.Institution
	err := r.db.WithContext(ctx).
		Preload("Profile").
		Preload("Profile.Verifier").
		Preload("Representative").
		Preload("Representative.User").
		Preload("VerificationRequests", func(db *gorm.DB) *gorm.DB {
			return db.Order("institution_verification_requests.created_at DESC")
		}).
		Preload("VerificationRequests.Documents").
		Preload("VerificationRequests.Reviewer").
		Preload("VerificationRequests.Submitter").
		Preload("VerificationRequests.Submitter.User").
		Where("id = ?", institutionID).
		First(&inst).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrInstitutionNotFound
		}
		return nil, err
	}

	detail := &domain.AdminInstitutionDetail{
		Institution:          &inst,
		Profile:              inst.Profile,
		Representative:       inst.Representative,
		VerificationRequests: inst.VerificationRequests,
	}

	return detail, nil
}

// HasInstitutionPermission checks if a user has a specific permission within an institution.
func (r *GormInstitutionRepository) HasInstitutionPermission(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID, permissionCode string) (bool, error) {
	var count int64
	err := r.db.WithContext(ctx).Table("educator_institution_memberships eim").
		Joins("JOIN educator_membership_roles emr ON emr.membership_id = eim.id AND emr.institution_id = eim.institution_id").
		Joins("JOIN institution_roles ir ON ir.id = emr.institution_role_id AND ir.institution_id = eim.institution_id").
		Joins("JOIN institution_role_permissions irp ON irp.institution_role_id = ir.id").
		Joins("JOIN permissions p ON p.id = irp.permission_id").
		Where("eim.institution_id = ? AND (eim.user_id = ? OR eim.educator_id IN (SELECT id FROM educator_profiles WHERE user_id = ?))", institutionID, userID, userID).
		Where("eim.status = 'active'").
		Where("p.code = ?", permissionCode).
		Count(&count).Error
	if err != nil {
		return false, err
	}
	return count > 0, nil
}

// HasInstitutionRole checks if a user has a specific role (by slug) within an institution.
func (r *GormInstitutionRepository) HasInstitutionRole(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID, roleSlug string) (bool, error) {
	var count int64
	err := r.db.WithContext(ctx).Table("institution_roles ir").
		Joins("JOIN educator_membership_roles emr ON emr.institution_role_id = ir.id AND emr.institution_id = ir.institution_id").
		Joins("JOIN educator_institution_memberships eim ON eim.id = emr.membership_id AND eim.institution_id = emr.institution_id").
		Where("ir.institution_id = ? AND ir.slug = ? AND (eim.user_id = ? OR eim.educator_id IN (SELECT id FROM educator_profiles WHERE user_id = ?))", institutionID, roleSlug, userID, userID).
		Where("eim.status = 'active'").
		Count(&count).Error
	if err != nil {
		return false, err
	}
	return count > 0, nil
}

// AssignInstitutionRole assigns an institution role to a user within an institution.
func (r *GormInstitutionRepository) AssignInstitutionRole(ctx context.Context, institutionID uuid.UUID, targetUserID uuid.UUID, roleSlug string, assignedBy *uuid.UUID) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// 1. Find the role in this institution
		var role domain.InstitutionRole
		if err := tx.Where("institution_id = ? AND slug = ?", institutionID, roleSlug).First(&role).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return domain.ErrInstitutionRoleNotFound
			}
			return err
		}

		// 2. Find or create membership for targetUserID in this institution
		var membership domain.EducatorInstitutionMembership
		err := tx.Where("institution_id = ? AND (user_id = ? OR educator_id IN (SELECT id FROM educator_profiles WHERE user_id = ?))", institutionID, targetUserID, targetUserID).First(&membership).Error
		if err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				now := time.Now().UTC()
				membership = domain.EducatorInstitutionMembership{
					ID:             uuid.New(),
					InstitutionID:  institutionID,
					UserID:         &targetUserID,
					Status:         domain.MembershipStatusActive,
					MembershipType: domain.MembershipTypeEmployee,
					JoinedAt:       &now,
				}
				if err := tx.Create(&membership).Error; err != nil {
					return err
				}
			} else {
				return err
			}
		}

		// 3. Assign role to membership
		emr := domain.EducatorMembershipRole{
			InstitutionID:     institutionID,
			MembershipID:      membership.ID,
			InstitutionRoleID: role.ID,
			AssignedBy:        assignedBy,
			AssignedAt:        time.Now().UTC(),
		}
		if err := tx.Clauses(clause.OnConflict{DoNothing: true}).Create(&emr).Error; err != nil {
			return err
		}

		return nil
	})
}

// RevokeInstitutionRole revokes an institution role from a user within an institution.
func (r *GormInstitutionRepository) RevokeInstitutionRole(ctx context.Context, institutionID uuid.UUID, targetUserID uuid.UUID, roleSlug string) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		var role domain.InstitutionRole
		if err := tx.Where("institution_id = ? AND slug = ?", institutionID, roleSlug).First(&role).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return domain.ErrInstitutionRoleNotFound
			}
			return err
		}

		var membership domain.EducatorInstitutionMembership
		if err := tx.Where("institution_id = ? AND (user_id = ? OR educator_id IN (SELECT id FROM educator_profiles WHERE user_id = ?))", institutionID, targetUserID, targetUserID).First(&membership).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return nil // Nothing to revoke
			}
			return err
		}

		return tx.Where("institution_id = ? AND membership_id = ? AND institution_role_id = ?", institutionID, membership.ID, role.ID).
			Delete(&domain.EducatorMembershipRole{}).Error
	})
}

// GetMemberRoles returns all role slugs assigned to a user within an institution.
func (r *GormInstitutionRepository) GetMemberRoles(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID) ([]string, error) {
	var roles []string
	err := r.db.WithContext(ctx).Table("institution_roles ir").
		Joins("JOIN educator_membership_roles emr ON emr.institution_role_id = ir.id AND emr.institution_id = ir.institution_id").
		Joins("JOIN educator_institution_memberships eim ON eim.id = emr.membership_id AND eim.institution_id = emr.institution_id").
		Where("ir.institution_id = ? AND (eim.user_id = ? OR eim.educator_id IN (SELECT id FROM educator_profiles WHERE user_id = ?))", institutionID, userID, userID).
		Where("eim.status = 'active'").
		Order("ir.name ASC").
		Pluck("ir.slug", &roles).Error
	if err != nil {
		return nil, err
	}
	if roles == nil {
		roles = []string{}
	}
	return roles, nil
}

// GetMemberPermissions returns all permission codes granted to a user within an institution.
func (r *GormInstitutionRepository) GetMemberPermissions(ctx context.Context, institutionID uuid.UUID, userID uuid.UUID) ([]string, error) {
	var perms []string
	err := r.db.WithContext(ctx).Table("permissions p").
		Joins("JOIN institution_role_permissions irp ON irp.permission_id = p.id").
		Joins("JOIN institution_roles ir ON ir.id = irp.institution_role_id").
		Joins("JOIN educator_membership_roles emr ON emr.institution_role_id = ir.id AND emr.institution_id = ir.institution_id").
		Joins("JOIN educator_institution_memberships eim ON eim.id = emr.membership_id AND eim.institution_id = emr.institution_id").
		Where("ir.institution_id = ? AND (eim.user_id = ? OR eim.educator_id IN (SELECT id FROM educator_profiles WHERE user_id = ?))", institutionID, userID, userID).
		Where("eim.status = 'active'").
		Distinct().
		Order("p.code ASC").
		Pluck("p.code", &perms).Error
	if err != nil {
		return nil, err
	}
	if perms == nil {
		perms = []string{}
	}
	return perms, nil
}
