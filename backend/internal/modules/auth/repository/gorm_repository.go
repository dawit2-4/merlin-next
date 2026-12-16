package repository

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

type GormAuthRepository struct {
	db *gorm.DB
}

// NewGormAuthRepository constructs a repository instance for auth and profile operations.
func NewGormAuthRepository(db *gorm.DB) *GormAuthRepository {
	_ = db.AutoMigrate(&domain.EmailVerificationToken{})
	return &GormAuthRepository{db: db}
}

// ================= USER OPERATIONS =================

func (r *GormAuthRepository) Create(ctx context.Context, user *domain.User) error {
	return r.db.WithContext(ctx).Create(user).Error
}

func (r *GormAuthRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.User, error) {
	var user domain.User
	if err := r.db.WithContext(ctx).First(&user, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrUserNotFound
		}
		return nil, err
	}
	return &user, nil
}

func (r *GormAuthRepository) GetByEmail(ctx context.Context, email string) (*domain.User, error) {
	var user domain.User
	if err := r.db.WithContext(ctx).First(&user, "LOWER(email) = LOWER(?)", email).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrUserNotFound
		}
		return nil, err
	}
	return &user, nil
}

func (r *GormAuthRepository) GetByPhoneNumber(ctx context.Context, phone string) (*domain.User, error) {
	var user domain.User
	if err := r.db.WithContext(ctx).First(&user, "phone_number = ?", phone).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrUserNotFound
		}
		return nil, err
	}
	return &user, nil
}

func (r *GormAuthRepository) GetWithProfiles(ctx context.Context, id uuid.UUID) (*domain.User, error) {
	var user domain.User
	err := r.db.WithContext(ctx).
		Preload("LearnerProfile.Parents").
		Preload("EducatorProfile").
		Preload("ParentProfile.Learners").
		Preload("InstitutionRepresentativeProfile").
		First(&user, "id = ?", id).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrUserNotFound
		}
		return nil, err
	}
	return &user, nil
}

func (r *GormAuthRepository) Update(ctx context.Context, user *domain.User) error {
	return r.db.WithContext(ctx).Save(user).Error
}

// UpdateUserFullName sets users.full_name, the display name joined by
// course queries (educator_name, learner roster). The column is not part
// of the User struct, so it is updated by name.
func (r *GormAuthRepository) UpdateUserFullName(ctx context.Context, userID uuid.UUID, fullName string) error {
	return r.db.WithContext(ctx).Model(&domain.User{}).Where("id = ?", userID).
		Update("full_name", fullName).Error
}

func (r *GormAuthRepository) UpdateFailedAttempts(ctx context.Context, userID uuid.UUID, attempts int, lockedUntil *time.Time) error {
	return r.db.WithContext(ctx).Model(&domain.User{}).Where("id = ?", userID).Updates(map[string]interface{}{
		"failed_login_attempts": attempts,
		"locked_until":          lockedUntil,
		"updated_at":            time.Now().UTC(),
	}).Error
}

// ================= PROFILE OPERATIONS =================

func (r *GormAuthRepository) CreateLearnerProfile(ctx context.Context, profile *domain.LearnerProfile) error {
	return r.db.WithContext(ctx).Create(profile).Error
}

func (r *GormAuthRepository) UpdateLearnerProfile(ctx context.Context, profile *domain.LearnerProfile) error {
	return r.db.WithContext(ctx).Save(profile).Error
}

func (r *GormAuthRepository) GetLearnerProfileByUserID(ctx context.Context, userID uuid.UUID) (*domain.LearnerProfile, error) {
	var profile domain.LearnerProfile
	if err := r.db.WithContext(ctx).Preload("Parents").First(&profile, "user_id = ?", userID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrLearnerNotFound
		}
		return nil, err
	}
	return &profile, nil
}

func (r *GormAuthRepository) GetLearnerProfileByID(ctx context.Context, id uuid.UUID) (*domain.LearnerProfile, error) {
	var profile domain.LearnerProfile
	if err := r.db.WithContext(ctx).Preload("Parents").First(&profile, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrLearnerNotFound
		}
		return nil, err
	}
	return &profile, nil
}

func (r *GormAuthRepository) CreateEducatorProfile(ctx context.Context, profile *domain.EducatorProfile) error {
	return r.db.WithContext(ctx).Create(profile).Error
}

func (r *GormAuthRepository) GetEducatorProfileByUserID(ctx context.Context, userID uuid.UUID) (*domain.EducatorProfile, error) {
	var profile domain.EducatorProfile
	if err := r.db.WithContext(ctx).First(&profile, "user_id = ?", userID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrEducatorNotFound
		}
		return nil, err
	}
	return &profile, nil
}

func (r *GormAuthRepository) CreateParentProfile(ctx context.Context, profile *domain.ParentProfile) error {
	return r.db.WithContext(ctx).Create(profile).Error
}

func (r *GormAuthRepository) GetParentProfileByUserID(ctx context.Context, userID uuid.UUID) (*domain.ParentProfile, error) {
	var profile domain.ParentProfile
	if err := r.db.WithContext(ctx).Preload("Learners").First(&profile, "user_id = ?", userID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrParentNotFound
		}
		return nil, err
	}
	return &profile, nil
}

func (r *GormAuthRepository) GetParentProfileByID(ctx context.Context, id uuid.UUID) (*domain.ParentProfile, error) {
	var profile domain.ParentProfile
	if err := r.db.WithContext(ctx).Preload("Learners").First(&profile, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrParentNotFound
		}
		return nil, err
	}
	return &profile, nil
}

func (r *GormAuthRepository) CreateInstitutionRepresentativeProfile(ctx context.Context, profile *domain.InstitutionRepresentativeProfile) error {
	err := r.db.WithContext(ctx).Create(profile).Error
	if err != nil {
		if errors.Is(err, gorm.ErrDuplicatedKey) || strings.Contains(strings.ToLower(err.Error()), "duplicate key") || strings.Contains(strings.ToLower(err.Error()), "unique constraint") {
			return domain.ErrProfileAlreadyExists
		}
		return err
	}
	return nil
}

func (r *GormAuthRepository) GetInstitutionRepresentativeProfileByUserID(ctx context.Context, userID uuid.UUID) (*domain.InstitutionRepresentativeProfile, error) {
	var profile domain.InstitutionRepresentativeProfile
	if err := r.db.WithContext(ctx).First(&profile, "user_id = ?", userID).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrInstitutionRepNotFound
		}
		return nil, err
	}
	return &profile, nil
}

// ================= LEARNER & PARENT ASSOCIATIONS =================

func (r *GormAuthRepository) CountParentsByLearnerID(ctx context.Context, learnerProfileID uuid.UUID) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).
		Model(&domain.LearnerParent{}).
		Where("learner_profile_id = ?", learnerProfileID).
		Count(&count).Error
	return count, err
}

func (r *GormAuthRepository) IsParentLinkedToLearner(ctx context.Context, learnerProfileID, parentProfileID uuid.UUID) (bool, error) {
	var count int64
	err := r.db.WithContext(ctx).
		Model(&domain.LearnerParent{}).
		Where("learner_profile_id = ? AND parent_profile_id = ?", learnerProfileID, parentProfileID).
		Count(&count).Error
	return count > 0, err
}

func (r *GormAuthRepository) LinkParentToLearner(ctx context.Context, link *domain.LearnerParent) error {
	return r.db.WithContext(ctx).Create(link).Error
}

func (r *GormAuthRepository) GetParentsByLearnerID(ctx context.Context, learnerProfileID uuid.UUID) ([]domain.ParentProfile, error) {
	var parents []domain.ParentProfile
	err := r.db.WithContext(ctx).
		Joins("JOIN learner_parents lp ON lp.parent_profile_id = parent_profiles.id").
		Where("lp.learner_profile_id = ?", learnerProfileID).
		Find(&parents).Error
	return parents, err
}

func (r *GormAuthRepository) GetLearnersByParentID(ctx context.Context, parentProfileID uuid.UUID) ([]domain.LearnerProfile, error) {
	var learners []domain.LearnerProfile
	err := r.db.WithContext(ctx).
		Joins("JOIN learner_parents lp ON lp.learner_profile_id = learner_profiles.id").
		Where("lp.parent_profile_id = ?", parentProfileID).
		Find(&learners).Error
	return learners, err
}

// ================= EMAIL VERIFICATION TOKEN OPERATIONS =================

func (r *GormAuthRepository) CreateVerificationToken(ctx context.Context, token *domain.EmailVerificationToken) error {
	return r.db.WithContext(ctx).Create(token).Error
}

func (r *GormAuthRepository) GetVerificationTokenByCode(ctx context.Context, email, code string) (*domain.EmailVerificationToken, error) {
	var token domain.EmailVerificationToken
	err := r.db.WithContext(ctx).
		Where("LOWER(email) = LOWER(?) AND code = ? AND used_at IS NULL", email, code).
		Order("created_at DESC").
		First(&token).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrInvalidVerificationCode
		}
		return nil, err
	}
	return &token, nil
}

func (r *GormAuthRepository) MarkVerificationTokenUsed(ctx context.Context, id uuid.UUID) error {
	now := time.Now().UTC()
	return r.db.WithContext(ctx).
		Model(&domain.EmailVerificationToken{}).
		Where("id = ?", id).
		Update("used_at", now).Error
}

// ================= PARENT LINKING =================

func (r *GormAuthRepository) UnlinkParentFromLearner(ctx context.Context, learnerProfileID, parentProfileID uuid.UUID) error {
	result := r.db.WithContext(ctx).
		Where("learner_profile_id = ? AND parent_profile_id = ?", learnerProfileID, parentProfileID).
		Delete(&domain.LearnerParent{})
	if result.Error != nil {
		return result.Error
	}
	if result.RowsAffected == 0 {
		return domain.ErrParentLinkNotFound
	}
	return nil
}

func (r *GormAuthRepository) GetLinkedParents(ctx context.Context, learnerProfileID uuid.UUID) ([]domain.LinkedParent, error) {
	parents := []domain.LinkedParent{}
	err := r.db.WithContext(ctx).Raw(`
		SELECT pp.id AS parent_profile_id,
		       COALESCE(u.full_name, '') AS display_name,
		       lp.relationship_type AS relationship_type,
		       lp.created_at AS linked_at
		FROM learner_parents lp
		JOIN parent_profiles pp ON pp.id = lp.parent_profile_id AND pp.deleted_at IS NULL
		JOIN users u ON u.id = pp.user_id AND u.deleted_at IS NULL
		WHERE lp.learner_profile_id = ?
		ORDER BY lp.created_at ASC`, learnerProfileID).Scan(&parents).Error
	return parents, err
}

func (r *GormAuthRepository) GetLinkedChildren(ctx context.Context, parentProfileID uuid.UUID) ([]domain.LinkedChild, error) {
	children := []domain.LinkedChild{}
	err := r.db.WithContext(ctx).Raw(`
		SELECT lp.learner_profile_id AS learner_profile_id,
		       l.first_name AS first_name,
		       l.last_name AS last_name,
		       lp.relationship_type AS relationship_type,
		       lp.created_at AS linked_at,
		       l.user_id AS learner_user_id
		FROM learner_parents lp
		JOIN learner_profiles l ON l.id = lp.learner_profile_id AND l.deleted_at IS NULL
		WHERE lp.parent_profile_id = ?
		ORDER BY lp.created_at ASC`, parentProfileID).Scan(&children).Error
	return children, err
}

// GetChildCourseProgress reads enrollments/courses/certificates directly.
// The persisted enrollments.progress percent is maintained by the course
// module (recalculateEnrollmentProgress), so it is reused as-is rather
// than recomputed here. enrollments.learner_id holds the learner's user
// ID (see course IssueCertificate, which compares it to the JWT user ID).
func (r *GormAuthRepository) GetChildCourseProgress(ctx context.Context, learnerUserID uuid.UUID) ([]domain.ChildCourseProgress, error) {
	courses := []domain.ChildCourseProgress{}
	err := r.db.WithContext(ctx).Raw(`
		SELECT e.id AS enrollment_id,
		       e.course_id AS course_id,
		       c.title AS course_title,
		       e.status AS status,
		       e.progress AS progress,
		       e.enrolled_at AS enrolled_at,
		       e.completed_at AS completed_at,
		       COALESCE(cert.certificate_number, '') AS certificate_number,
		       cert.issued_at AS certificate_issued_at
		FROM enrollments e
		JOIN courses c ON c.id = e.course_id AND c.deleted_at IS NULL
		LEFT JOIN course_certificates cert
		       ON cert.enrollment_id = e.id AND cert.deleted_at IS NULL
		WHERE e.learner_id = ? AND e.deleted_at IS NULL
		ORDER BY e.enrolled_at DESC`, learnerUserID).Scan(&courses).Error
	return courses, err
}

func (r *GormAuthRepository) ReplaceParentLinkCode(ctx context.Context, code *domain.ParentLinkCode) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// Regenerating invalidates the previous code: mark every
		// still-unused code for this learner as used (consumed by
		// nobody) so it can never be redeemed.
		now := time.Now().UTC()
		if err := tx.Model(&domain.ParentLinkCode{}).
			Where("learner_profile_id = ? AND used_at IS NULL", code.LearnerProfileID).
			Update("used_at", now).Error; err != nil {
			return err
		}
		return tx.Create(code).Error
	})
}

func (r *GormAuthRepository) GetParentLinkCodeByHash(ctx context.Context, codeHash string) (*domain.ParentLinkCode, error) {
	var code domain.ParentLinkCode
	if err := r.db.WithContext(ctx).First(&code, "code_hash = ?", codeHash).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, domain.ErrLinkCodeInvalid
		}
		return nil, err
	}
	return &code, nil
}

func (r *GormAuthRepository) ConsumeLinkCodeAndLink(ctx context.Context, codeID uuid.UUID, link *domain.LearnerParent) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		now := time.Now().UTC()
		// Conditional update is the single-use guard: only the first
		// redemption to flip used_at from NULL wins.
		result := tx.Model(&domain.ParentLinkCode{}).
			Where("id = ? AND used_at IS NULL", codeID).
			Updates(map[string]interface{}{
				"used_at":                   now,
				"used_by_parent_profile_id": link.ParentProfileID,
			})
		if result.Error != nil {
			return result.Error
		}
		if result.RowsAffected == 0 {
			return domain.ErrLinkCodeUsed
		}
		// The max-2-parents DB trigger (migration 000002) also guards
		// this insert; a failure rolls the code consumption back.
		return tx.Create(link).Error
	})
}

func (r *GormAuthRepository) RecordFailedLinkCodeAttempt(ctx context.Context, parentProfileID uuid.UUID) error {
	return r.db.WithContext(ctx).Exec(
		"INSERT INTO parent_link_code_attempts (parent_profile_id) VALUES (?)",
		parentProfileID,
	).Error
}

func (r *GormAuthRepository) CountRecentFailedLinkCodeAttempts(ctx context.Context, parentProfileID uuid.UUID, since time.Time) (int64, error) {
	var count int64
	err := r.db.WithContext(ctx).Raw(
		"SELECT COUNT(*) FROM parent_link_code_attempts WHERE parent_profile_id = ? AND attempted_at >= ?",
		parentProfileID, since,
	).Scan(&count).Error
	return count, err
}
