package repository

import (
	"context"
	"strings"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/modules/admin/domain"
	authDomain "github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

type AdminRepository interface {
	GetStats(ctx context.Context) (*domain.AdminStats, error)
	ListUsers(ctx context.Context, filter domain.UserFilter) ([]domain.AdminUserListItem, int64, error)
	GetUser(ctx context.Context, id uuid.UUID) (*domain.AdminUserListItem, error)
	UpdateUserStatus(ctx context.Context, id uuid.UUID, status string, resetLocked bool) error
	ListStudentVerifications(ctx context.Context, filterStatus string) ([]domain.StudentVerificationItem, error)
	ApproveStudentVerification(ctx context.Context, learnerProfileID uuid.UUID) error
	RejectStudentVerification(ctx context.Context, learnerProfileID uuid.UUID, reason string) error
	ListRoles(ctx context.Context) ([]domain.RoleItem, error)
	CreateRole(ctx context.Context, name, description string, permissionIDs []int) (*domain.RoleItem, error)
	UpdateRole(ctx context.Context, roleID int, name, description string, permissionIDs []int) (*domain.RoleItem, error)
	ListPermissions(ctx context.Context) ([]domain.PermissionItem, error)
	AssignUserRole(ctx context.Context, userID uuid.UUID, roleID int) error
	ToggleUserRole(ctx context.Context, userID uuid.UUID, roleID int, active bool) error
	ToggleUserPermission(ctx context.Context, userID uuid.UUID, permissionID int, granted bool) error
	GetUserPermissions(ctx context.Context, userID uuid.UUID) ([]string, error)
	IsUserAdmin(ctx context.Context, userID uuid.UUID) (bool, error)
}

type GormAdminRepository struct {
	db *gorm.DB
}

func NewGormAdminRepository(db *gorm.DB) *GormAdminRepository {
	return &GormAdminRepository{db: db}
}

func (r *GormAdminRepository) IsUserAdmin(ctx context.Context, userID uuid.UUID) (bool, error) {
	var count int64
	err := r.db.WithContext(ctx).Table("user_roles").
		Joins("JOIN roles ON roles.id = user_roles.role_id").
		Where("user_roles.user_id = ? AND roles.name = 'admin'", userID).
		Count(&count).Error
	if err != nil {
		return false, err
	}
	return count > 0, nil
}

func (r *GormAdminRepository) GetStats(ctx context.Context) (*domain.AdminStats, error) {
	stats := &domain.AdminStats{}

	// Total Users
	r.db.WithContext(ctx).Table("users").Where("deleted_at IS NULL").Count(&stats.TotalUsers)

	// Active Students (Learner Profiles)
	r.db.WithContext(ctx).Table("learner_profiles").Where("deleted_at IS NULL").Count(&stats.ActiveStudents)

	// Verified Students
	r.db.WithContext(ctx).Table("learner_profiles").Where("deleted_at IS NULL AND grade_level_verified = true").Count(&stats.VerifiedStudents)

	// Pending Student Verifications (strictly pending only; approved and rejected are excluded)
	r.db.WithContext(ctx).Table("learner_profiles").Where("deleted_at IS NULL AND grade_level_verified = false AND verification_status = 'pending'").Count(&stats.PendingStudentVerifications)

	// Pending & Actionable Institution Verifications (strictly pending or under_review)
	r.db.WithContext(ctx).Table("institution_verification_requests").Where("deleted_at IS NULL AND status IN ('pending', 'under_review')").Count(&stats.PendingInstitutionVerifications)

	// Educator Profiles
	r.db.WithContext(ctx).Table("educator_profiles").Where("deleted_at IS NULL").Count(&stats.EducatorProfiles)

	// Verified Educators
	r.db.WithContext(ctx).Table("educator_profiles").Where("deleted_at IS NULL AND verification_status = 'verified'").Count(&stats.VerifiedEducators)

	// Parent Profiles
	r.db.WithContext(ctx).Table("parent_profiles").Where("deleted_at IS NULL").Count(&stats.ParentProfiles)

	// Multi-Profile Users (users having >= 2 profiles)
	var multiCount int64
	multiQuery := `
		SELECT COUNT(*) FROM (
			SELECT u.id, 
				(CASE WHEN lp.id IS NOT NULL THEN 1 ELSE 0 END +
				 CASE WHEN ep.id IS NOT NULL THEN 1 ELSE 0 END +
				 CASE WHEN pp.id IS NOT NULL THEN 1 ELSE 0 END) as profile_count
			FROM users u
			LEFT JOIN learner_profiles lp ON lp.user_id = u.id AND lp.deleted_at IS NULL
			LEFT JOIN educator_profiles ep ON ep.user_id = u.id AND ep.deleted_at IS NULL
			LEFT JOIN parent_profiles pp ON pp.user_id = u.id AND pp.deleted_at IS NULL
			WHERE u.deleted_at IS NULL
			GROUP BY u.id, lp.id, ep.id, pp.id
			HAVING (CASE WHEN lp.id IS NOT NULL THEN 1 ELSE 0 END +
				    CASE WHEN ep.id IS NOT NULL THEN 1 ELSE 0 END +
				    CASE WHEN pp.id IS NOT NULL THEN 1 ELSE 0 END) >= 2
		) as multi
	`
	_ = r.db.WithContext(ctx).Raw(multiQuery).Scan(&multiCount)
	stats.MultiProfileUsers = multiCount

	// Locked Accounts
	now := time.Now().UTC()
	r.db.WithContext(ctx).Table("users").
		Where("deleted_at IS NULL AND locked_until IS NOT NULL AND locked_until > ?", now).
		Count(&stats.LockedAccounts)

	return stats, nil
}

func (r *GormAdminRepository) ListUsers(ctx context.Context, filter domain.UserFilter) ([]domain.AdminUserListItem, int64, error) {
	var total int64
	limit := filter.Limit
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	page := filter.Page
	if page <= 0 {
		page = 1
	}
	offset := (page - 1) * limit

	var users []authDomain.User
	query := r.db.WithContext(ctx).Model(&authDomain.User{}).
		Preload("LearnerProfile").
		Preload("EducatorProfile").
		Preload("ParentProfile.Learners").
		Preload("InstitutionRepresentativeProfile").
		Where("deleted_at IS NULL")

	if filter.Search != "" {
		searchTerm := "%" + strings.ToLower(filter.Search) + "%"
		query = query.Where("LOWER(email) LIKE ? OR id IN (SELECT user_id FROM learner_profiles WHERE LOWER(first_name || ' ' || last_name) LIKE ?) OR id IN (SELECT user_id FROM educator_profiles WHERE LOWER(display_name) LIKE ?)", searchTerm, searchTerm, searchTerm)
	}

	if filter.Status == "locked" {
		query = query.Where("locked_until IS NOT NULL AND locked_until > ?", time.Now().UTC())
	}

	if filter.Role != "" && filter.Role != "all" {
		query = query.Where("id IN (SELECT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE LOWER(r.name) = ?)", strings.ToLower(filter.Role))
	}

	if filter.ProfileType == "student" {
		query = query.Where("id IN (SELECT user_id FROM learner_profiles WHERE deleted_at IS NULL)")
	} else if filter.ProfileType == "educator" {
		query = query.Where("id IN (SELECT user_id FROM educator_profiles WHERE deleted_at IS NULL)")
	} else if filter.ProfileType == "parent" {
		query = query.Where("id IN (SELECT user_id FROM parent_profiles WHERE deleted_at IS NULL)")
	} else if filter.ProfileType == "institution_representative" {
		query = query.Where("id IN (SELECT user_id FROM institution_representative_profiles)")
	} else if filter.ProfileType == "multi" {
		query = query.Where(`id IN (
			SELECT u.id FROM users u
			LEFT JOIN learner_profiles lp ON lp.user_id = u.id AND lp.deleted_at IS NULL
			LEFT JOIN educator_profiles ep ON ep.user_id = u.id AND ep.deleted_at IS NULL
			LEFT JOIN parent_profiles pp ON pp.user_id = u.id AND pp.deleted_at IS NULL
			LEFT JOIN institution_representative_profiles irp ON irp.user_id = u.id
			GROUP BY u.id, lp.id, ep.id, pp.id, irp.id
			HAVING (CASE WHEN lp.id IS NOT NULL THEN 1 ELSE 0 END +
				    CASE WHEN ep.id IS NOT NULL THEN 1 ELSE 0 END +
				    CASE WHEN pp.id IS NOT NULL THEN 1 ELSE 0 END +
				    CASE WHEN irp.id IS NOT NULL THEN 1 ELSE 0 END) >= 2
		)`)
	}

	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	if err := query.Order("created_at DESC").Offset(offset).Limit(limit).Find(&users).Error; err != nil {
		return nil, 0, err
	}

	if len(users) == 0 {
		return []domain.AdminUserListItem{}, total, nil
	}

	userIDs := make([]uuid.UUID, len(users))
	for i, u := range users {
		userIDs[i] = u.ID
	}

	// Batch fetch roles in one single query (avoids N+1)
	type roleRow struct {
		UserID   uuid.UUID `gorm:"column:user_id"`
		RoleName string    `gorm:"column:name"`
	}
	var roleRows []roleRow
	_ = r.db.WithContext(ctx).Table("user_roles").
		Select("user_roles.user_id, roles.name").
		Joins("JOIN roles ON roles.id = user_roles.role_id").
		Where("user_roles.user_id IN ?", userIDs).
		Order("roles.name ASC").
		Find(&roleRows).Error

	userRolesMap := make(map[uuid.UUID][]string)
	for _, row := range roleRows {
		rolesList := userRolesMap[row.UserID]
		exists := false
		for _, r := range rolesList {
			if strings.EqualFold(r, row.RoleName) {
				exists = true
				break
			}
		}
		if !exists {
			userRolesMap[row.UserID] = append(userRolesMap[row.UserID], row.RoleName)
		}
	}

	// Batch fetch permissions in one single query (avoids N+1)
	type permRow struct {
		UserID uuid.UUID `gorm:"column:user_id"`
		Code   string    `gorm:"column:code"`
	}
	var permRows []permRow
	_ = r.db.WithContext(ctx).Table("user_roles").
		Select("DISTINCT user_roles.user_id, permissions.code").
		Joins("JOIN role_permissions ON role_permissions.role_id = user_roles.role_id").
		Joins("JOIN permissions ON permissions.id = role_permissions.permission_id").
		Where("user_roles.user_id IN ?", userIDs).
		Order("permissions.code ASC").
		Find(&permRows).Error

	userPermsMap := make(map[uuid.UUID][]string)
	for _, row := range permRows {
		userPermsMap[row.UserID] = append(userPermsMap[row.UserID], row.Code)
	}

	// Batch fetch institution affiliations
	type userInstRow struct {
		UserID          uuid.UUID `gorm:"column:user_id"`
		InstitutionID   uuid.UUID `gorm:"column:institution_id"`
		InstitutionName string    `gorm:"column:name"`
	}
	var instRows []userInstRow
	_ = r.db.WithContext(ctx).Table("educator_institution_memberships eim").
		Select("eim.user_id, eim.institution_id, i.name").
		Joins("JOIN institutions i ON i.id = eim.institution_id").
		Where("eim.user_id IN ? AND eim.deleted_at IS NULL", userIDs).
		Find(&instRows).Error

	var repRows []userInstRow
	_ = r.db.WithContext(ctx).Table("institution_representative_profiles irp").
		Select("irp.user_id, i.id as institution_id, i.name").
		Joins("JOIN institutions i ON i.representative_id = irp.id").
		Where("irp.user_id IN ? AND i.deleted_at IS NULL", userIDs).
		Find(&repRows).Error

	userInstMap := make(map[uuid.UUID]userInstRow)
	for _, row := range instRows {
		userInstMap[row.UserID] = row
	}
	for _, row := range repRows {
		if _, exists := userInstMap[row.UserID]; !exists {
			userInstMap[row.UserID] = row
		}
	}

	items := make([]domain.AdminUserListItem, len(users))
	for i, u := range users {
		roles := userRolesMap[u.ID]
		if roles == nil {
			roles = []string{}
		}
		perms := userPermsMap[u.ID]
		if perms == nil {
			perms = []string{}
		}
		var instID *uuid.UUID
		var instName string
		if aff, ok := userInstMap[u.ID]; ok {
			instID = &aff.InstitutionID
			instName = aff.InstitutionName
		}
		items[i] = r.mapUserWithRolesAndPerms(&u, roles, perms, instID, instName)
	}

	return items, total, nil
}

func (r *GormAdminRepository) GetUser(ctx context.Context, id uuid.UUID) (*domain.AdminUserListItem, error) {
	var user authDomain.User
	err := r.db.WithContext(ctx).
		Preload("LearnerProfile").
		Preload("EducatorProfile").
		Preload("ParentProfile.Learners").
		Preload("InstitutionRepresentativeProfile").
		First(&user, "id = ?", id).Error
	if err != nil {
		return nil, err
	}

	var roleNames []string
	_ = r.db.WithContext(ctx).Table("user_roles").
		Joins("JOIN roles ON roles.id = user_roles.role_id").
		Where("user_roles.user_id = ?", user.ID).
		Order("roles.name ASC").
		Pluck("roles.name", &roleNames).Error

	var dedupedRoles []string
	seen := make(map[string]bool)
	for _, rn := range roleNames {
		if !seen[rn] {
			seen[rn] = true
			dedupedRoles = append(dedupedRoles, rn)
		}
	}
	if dedupedRoles == nil {
		dedupedRoles = []string{}
	}

	perms, _ := r.GetUserPermissions(ctx, user.ID)
	if perms == nil {
		perms = []string{}
	}

	type singleInstRow struct {
		InstitutionID   uuid.UUID `gorm:"column:institution_id"`
		InstitutionName string    `gorm:"column:name"`
	}
	var sInst singleInstRow
	errInst := r.db.WithContext(ctx).Table("educator_institution_memberships eim").
		Select("eim.institution_id, i.name").
		Joins("JOIN institutions i ON i.id = eim.institution_id").
		Where("eim.user_id = ? AND eim.deleted_at IS NULL", user.ID).
		First(&sInst).Error
	if errInst != nil {
		_ = r.db.WithContext(ctx).Table("institution_representative_profiles irp").
			Select("i.id as institution_id, i.name").
			Joins("JOIN institutions i ON i.representative_id = irp.id").
			Where("irp.user_id = ? AND i.deleted_at IS NULL", user.ID).
			First(&sInst).Error
	}

	var instID *uuid.UUID
	var instName string
	if sInst.InstitutionID != uuid.Nil {
		instID = &sInst.InstitutionID
		instName = sInst.InstitutionName
	}

	item := r.mapUserWithRolesAndPerms(&user, dedupedRoles, perms, instID, instName)
	return &item, nil
}

func (r *GormAdminRepository) mapUserWithRolesAndPerms(u *authDomain.User, roles []string, perms []string, instID *uuid.UUID, instName string) domain.AdminUserListItem {
	item := domain.AdminUserListItem{
		ID:                                  u.ID,
		Email:                               u.Email,
		PhoneNumber:                         u.PhoneNumber,
		EmailVerified:                       u.EmailVerified,
		PhoneVerified:                       u.PhoneVerified,
		FailedLoginAttempts:                 u.FailedLoginAttempts,
		LockedUntil:                         u.LockedUntil,
		CreatedAt:                           u.CreatedAt,
		UpdatedAt:                           u.UpdatedAt,
		HasLearnerProfile:                   u.LearnerProfile != nil,
		HasEducatorProfile:                  u.EducatorProfile != nil,
		HasParentProfile:                    u.ParentProfile != nil,
		HasInstitutionRepresentativeProfile: u.InstitutionRepresentativeProfile != nil,
		Roles:                               roles,
		Permissions:                         perms,
		InstitutionID:                       instID,
		InstitutionName:                     instName,
	}

	if item.Roles == nil {
		item.Roles = []string{}
	}
	if item.Permissions == nil {
		item.Permissions = []string{}
	}

	// Status calculation
	if u.LockedUntil != nil && u.LockedUntil.After(time.Now().UTC()) {
		item.Status = "locked"
	} else if !u.EmailVerified {
		item.Status = "unverified"
	} else {
		item.Status = "active"
	}

	if u.LearnerProfile != nil {
		item.LearnerProfile = &domain.LearnerSummary{
			ID:                       u.LearnerProfile.ID,
			FirstName:                u.LearnerProfile.FirstName,
			LastName:                 u.LearnerProfile.LastName,
			GradeLevel:               u.LearnerProfile.GradeLevel,
			GradeLevelVerified:       u.LearnerProfile.GradeLevelVerified,
			GradeLevelVerifiedAt:     u.LearnerProfile.GradeLevelVerifiedAt,
			DateOfBirth:              u.LearnerProfile.DateOfBirth,
			Status:                   u.LearnerProfile.Status,
			VerificationDocumentURL:  u.LearnerProfile.VerificationDocumentURL,
			VerificationDocumentName: u.LearnerProfile.VerificationDocumentName,
			VerificationDocumentType: u.LearnerProfile.VerificationDocumentType,
			VerificationStatus:       u.LearnerProfile.VerificationStatus,
			VerificationNotes:        u.LearnerProfile.VerificationNotes,
		}
	}

	if u.EducatorProfile != nil {
		item.EducatorProfile = &domain.EducatorSummary{
			ID:                 u.EducatorProfile.ID,
			DisplayName:        u.EducatorProfile.DisplayName,
			Headline:           u.EducatorProfile.Headline,
			Specialty:          u.EducatorProfile.Headline,
			YearsOfExperience:  u.EducatorProfile.YearsOfExperience,
			AccountStatus:      u.EducatorProfile.AccountStatus,
			VerificationStatus: u.EducatorProfile.VerificationStatus,
		}
	}

	if u.ParentProfile != nil {
		item.ParentProfile = &domain.ParentSummary{
			ID:           u.ParentProfile.ID,
			Status:       u.ParentProfile.Status,
			LearnerCount: len(u.ParentProfile.Learners),
		}
	}

	return item
}

func (r *GormAdminRepository) UpdateUserStatus(ctx context.Context, id uuid.UUID, status string, resetLocked bool) error {
	updates := map[string]interface{}{
		"updated_at": time.Now().UTC(),
	}
	if resetLocked {
		updates["failed_login_attempts"] = 0
		updates["locked_until"] = nil
		updates["status"] = "active"
	} else if status != "" {
		switch status {
		case "active", "pending", "disabled":
			updates["status"] = status
		case "inactive", "suspended", "locked":
			updates["status"] = "suspended"
		default:
			updates["status"] = "active"
		}
	}

	if err := r.db.WithContext(ctx).Table("users").Where("id = ?", id).Updates(updates).Error; err != nil {
		return err
	}

	if resetLocked {
		_ = r.db.WithContext(ctx).Table("learner_profiles").Where("user_id = ?", id).Update("status", "active").Error
		_ = r.db.WithContext(ctx).Table("educator_profiles").Where("user_id = ?", id).Update("account_status", "active").Error
	}

	return nil
}

func (r *GormAdminRepository) ListStudentVerifications(ctx context.Context, filterStatus string) ([]domain.StudentVerificationItem, error) {
	type resultRow struct {
		LearnerProfileID         uuid.UUID
		UserID                   uuid.UUID
		UserEmail                string
		FirstName                string
		LastName                 string
		GradeLevel               string
		DateOfBirth              time.Time
		GradeLevelVerified       bool
		GradeLevelVerifiedAt     *time.Time
		Status                   string
		VerificationDocumentURL  string
		VerificationDocumentName string
		VerificationDocumentType string
		VerificationStatus       string
		VerificationNotes        string
		CreatedAt                time.Time
	}

	query := r.db.WithContext(ctx).Table("learner_profiles lp").
		Select("lp.id as learner_profile_id, lp.user_id, u.email as user_email, lp.first_name, lp.last_name, lp.grade_level, lp.date_of_birth, lp.grade_level_verified, lp.grade_level_verified_at, lp.status, lp.verification_document_url, lp.verification_document_name, lp.verification_document_type, lp.verification_status, lp.verification_notes, lp.created_at").
		Joins("JOIN users u ON u.id = lp.user_id").
		Where("lp.deleted_at IS NULL")

	if filterStatus == "pending" {
		query = query.Where("lp.grade_level_verified = false AND lp.verification_status = 'pending'")
	} else if filterStatus == "verified" || filterStatus == "approved" {
		query = query.Where("lp.grade_level_verified = true OR lp.verification_status = 'approved'")
	} else if filterStatus == "rejected" {
		query = query.Where("lp.verification_status = 'rejected'")
	}

	var rows []resultRow
	if err := query.Order("lp.created_at DESC").Scan(&rows).Error; err != nil {
		return nil, err
	}

	items := make([]domain.StudentVerificationItem, len(rows))
	for i, r := range rows {
		items[i] = domain.StudentVerificationItem{
			LearnerProfileID:         r.LearnerProfileID,
			UserID:                   r.UserID,
			UserEmail:                r.UserEmail,
			FirstName:                r.FirstName,
			LastName:                 r.LastName,
			GradeLevel:               r.GradeLevel,
			DateOfBirth:              r.DateOfBirth,
			GradeLevelVerified:       r.GradeLevelVerified,
			GradeLevelVerifiedAt:     r.GradeLevelVerifiedAt,
			Status:                   r.Status,
			VerificationDocumentURL:  r.VerificationDocumentURL,
			VerificationDocumentName: r.VerificationDocumentName,
			VerificationDocumentType: r.VerificationDocumentType,
			VerificationStatus:       r.VerificationStatus,
			VerificationNotes:        r.VerificationNotes,
			CreatedAt:                r.CreatedAt,
		}
	}

	return items, nil
}

func (r *GormAdminRepository) ApproveStudentVerification(ctx context.Context, learnerProfileID uuid.UUID) error {
	now := time.Now().UTC()
	err := r.db.WithContext(ctx).Table("learner_profiles").
		Where("id = ?", learnerProfileID).
		Updates(map[string]interface{}{
			"grade_level_verified":    true,
			"grade_level_verified_at": &now,
			"verification_status":     "approved",
			"status":                  "active",
			"updated_at":              now,
		}).Error
	if err != nil {
		return err
	}

	// Also activate the associated user account so the student can access platform content
	var profile struct {
		UserID uuid.UUID `gorm:"column:user_id"`
	}
	if err := r.db.WithContext(ctx).Table("learner_profiles").Where("id = ?", learnerProfileID).Select("user_id").First(&profile).Error; err == nil && profile.UserID != uuid.Nil {
		_ = r.db.WithContext(ctx).Table("users").Where("id = ?", profile.UserID).Update("status", "active").Error
	}

	return nil
}

func (r *GormAdminRepository) RejectStudentVerification(ctx context.Context, learnerProfileID uuid.UUID, reason string) error {
	now := time.Now().UTC()
	updates := map[string]interface{}{
		"grade_level_verified":    false,
		"grade_level_verified_at": nil,
		"verification_status":     "rejected",
		"updated_at":              now,
	}
	if reason != "" {
		updates["verification_notes"] = reason
	}
	return r.db.WithContext(ctx).Table("learner_profiles").
		Where("id = ?", learnerProfileID).
		Updates(updates).Error
}

func (r *GormAdminRepository) ListRoles(ctx context.Context) ([]domain.RoleItem, error) {
	type roleDB struct {
		ID          int
		Name        string
		Description string
		IsSystem    bool
		CreatedAt   time.Time
	}

	var roles []roleDB
	if err := r.db.WithContext(ctx).Table("roles").Order("id ASC").Find(&roles).Error; err != nil {
		return nil, err
	}

	items := make([]domain.RoleItem, len(roles))
	for i, rItem := range roles {
		var userCount int64
		_ = r.db.WithContext(ctx).Table("user_roles").Where("role_id = ?", rItem.ID).Count(&userCount)

		var permissions []domain.PermissionItem
		_ = r.db.WithContext(ctx).Table("permissions p").
			Select("p.id, p.code, p.module, p.description, p.created_at").
			Joins("JOIN role_permissions rp ON rp.permission_id = p.id").
			Where("rp.role_id = ?", rItem.ID).
			Scan(&permissions)

		items[i] = domain.RoleItem{
			ID:          rItem.ID,
			Name:        rItem.Name,
			Description: rItem.Description,
			IsSystem:    rItem.IsSystem,
			Permissions: permissions,
			UserCount:   userCount,
			CreatedAt:   rItem.CreatedAt,
		}
	}

	return items, nil
}

func (r *GormAdminRepository) CreateRole(ctx context.Context, name, description string, permissionIDs []int) (*domain.RoleItem, error) {
	cleanName := strings.ToLower(strings.TrimSpace(name))
	type roleInsert struct {
		Name        string
		Description string
		IsSystem    bool
		CreatedAt   time.Time
		UpdatedAt   time.Time
	}

	newRole := roleInsert{
		Name:        cleanName,
		Description: description,
		IsSystem:    false,
		CreatedAt:   time.Now().UTC(),
		UpdatedAt:   time.Now().UTC(),
	}

	var insertedID int
	err := r.db.WithContext(ctx).Table("roles").
		Create(&newRole).
		Select("id").
		Scan(&insertedID).Error
	if err != nil {
		// Try retrieve ID if created
		_ = r.db.WithContext(ctx).Table("roles").Where("name = ?", cleanName).Pluck("id", &insertedID)
	}

	// Assign permissions
	for _, pid := range permissionIDs {
		_ = r.db.WithContext(ctx).Exec(
			"INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?) ON CONFLICT DO NOTHING",
			insertedID, pid,
		)
	}

	roles, err := r.ListRoles(ctx)
	if err != nil {
		return nil, err
	}
	for _, item := range roles {
		if item.Name == cleanName {
			return &item, nil
		}
	}

	return &domain.RoleItem{ID: insertedID, Name: cleanName, Description: description}, nil
}

func (r *GormAdminRepository) UpdateRole(ctx context.Context, roleID int, name, description string, permissionIDs []int) (*domain.RoleItem, error) {
	var existingRole struct {
		ID          int
		Name        string
		Description string
		IsSystem    bool
	}
	if err := r.db.WithContext(ctx).Table("roles").Where("id = ?", roleID).First(&existingRole).Error; err != nil {
		return nil, err
	}

	cleanName := strings.ToLower(strings.TrimSpace(name))
	if cleanName == "" || existingRole.IsSystem {
		cleanName = existingRole.Name
	}

	err := r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Table("roles").Where("id = ?", roleID).Updates(map[string]interface{}{
			"name":        cleanName,
			"description": description,
			"updated_at":  time.Now().UTC(),
		}).Error; err != nil {
			return err
		}

		if err := tx.Exec("DELETE FROM role_permissions WHERE role_id = ?", roleID).Error; err != nil {
			return err
		}

		for _, pid := range permissionIDs {
			if err := tx.Exec(
				"INSERT INTO role_permissions (role_id, permission_id, assigned_at) VALUES (?, ?, CURRENT_TIMESTAMP) ON CONFLICT DO NOTHING",
				roleID, pid,
			).Error; err != nil {
				return err
			}
		}

		return nil
	})
	if err != nil {
		return nil, err
	}

	roles, err := r.ListRoles(ctx)
	if err != nil {
		return nil, err
	}
	for _, item := range roles {
		if item.ID == roleID {
			return &item, nil
		}
	}

	return &domain.RoleItem{ID: roleID, Name: cleanName, Description: description}, nil
}

func (r *GormAdminRepository) ListPermissions(ctx context.Context) ([]domain.PermissionItem, error) {
	var permissions []domain.PermissionItem
	err := r.db.WithContext(ctx).Table("permissions").Order("module ASC, code ASC").Scan(&permissions).Error
	return permissions, err
}

func (r *GormAdminRepository) AssignUserRole(ctx context.Context, userID uuid.UUID, roleID int) error {
	return r.ToggleUserRole(ctx, userID, roleID, true)
}

func (r *GormAdminRepository) ToggleUserRole(ctx context.Context, userID uuid.UUID, roleID int, active bool) error {
	var roleExists int64
	if err := r.db.WithContext(ctx).Table("roles").Where("id = ?", roleID).Count(&roleExists).Error; err != nil || roleExists == 0 {
		return gorm.ErrRecordNotFound
	}

	if active {
		query := `
			INSERT INTO user_roles (user_id, role_id, assigned_at)
			VALUES (?, ?, NOW())
			ON CONFLICT (user_id, role_id) DO NOTHING
		`
		return r.db.WithContext(ctx).Exec(query, userID, roleID).Error
	} else {
		query := `
			DELETE FROM user_roles
			WHERE user_id = ? AND role_id = ?
		`
		return r.db.WithContext(ctx).Exec(query, userID, roleID).Error
	}
}

func (r *GormAdminRepository) ToggleUserPermission(ctx context.Context, userID uuid.UUID, permissionID int, granted bool) error {
	// user_permissions table dropped; permissions are managed strictly via roles (RBAC)
	return nil
}

func (r *GormAdminRepository) GetUserPermissions(ctx context.Context, userID uuid.UUID) ([]string, error) {
	// Effective permissions strictly from user's active assigned roles
	query := `
		SELECT DISTINCT p.code FROM permissions p
		JOIN role_permissions rp ON rp.permission_id = p.id
		JOIN user_roles ur ON ur.role_id = rp.role_id
		WHERE ur.user_id = ?
		ORDER BY p.code ASC
	`
	var codes []string
	err := r.db.WithContext(ctx).Raw(query, userID).Scan(&codes).Error
	return codes, err
}
