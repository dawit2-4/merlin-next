package database

import (
	"context"
	"errors"
	"fmt"
	"log"
	"strings"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/config"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

const (
	// SeederAdvisoryLockID is an arbitrary cluster-wide unique int64 for pg_advisory_lock
	// to synchronize data seeding across multiple concurrent application instances.
	SeederAdvisoryLockID = 74628491024
)

// SeedSystemDataAndAdmin seeds foundational roles/permissions and the initial administrator account.
// It is protected with a cluster-wide PostgreSQL advisory lock to ensure concurrency safety.
func SeedSystemDataAndAdmin(d *Database, cfg *config.Config) error {
	if d == nil || d.DB == nil || d.sqlDB == nil {
		return errors.New("cannot seed data on nil database connection")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 1*time.Minute)
	defer cancel()

	// 1. Acquire cluster-wide advisory lock
	if _, err := d.sqlDB.ExecContext(ctx, "SELECT pg_advisory_lock($1);", SeederAdvisoryLockID); err != nil {
		return fmt.Errorf("failed to acquire seeder advisory lock: %w", err)
	}
	defer func() {
		_, _ = d.sqlDB.ExecContext(context.Background(), "SELECT pg_advisory_unlock($1);", SeederAdvisoryLockID)
	}()

	// 2. Seed foundational platform system data (roles, permissions, role-permission links)
	if err := SeedSystemData(d.DB.WithContext(ctx)); err != nil {
		return fmt.Errorf("failed to seed system data: %w", err)
	}

	// 3. Seed initial platform administrator
	if err := SeedInitialAdmin(d.DB.WithContext(ctx), cfg); err != nil {
		return fmt.Errorf("failed to seed initial administrator: %w", err)
	}

	return nil
}

// SeedSystemData ensures foundational platform roles, permissions, and default mappings exist idempotently.
func SeedSystemData(db *gorm.DB) error {
	// 1. Ensure platform roles exist
	rolesSQL := `
		INSERT INTO roles (name, description, is_system, created_at, updated_at)
		VALUES
			('admin', 'Administrator with full platform access', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('student', 'Student who can view grade levels and take practice tests', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('content-creator', 'can create problems and solution key', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('curriculum-lead', 'Oversees curricula, reviews content, and views platform analytics', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
		ON CONFLICT (name) DO NOTHING;
	`
	if err := db.Exec(rolesSQL).Error; err != nil {
		return fmt.Errorf("failed to ensure platform roles: %w", err)
	}

	// 2. Ensure foundational platform permissions exist
	permsSQL := `
		INSERT INTO permissions (code, module, description, created_at, updated_at)
		VALUES
			('grade_levels:read', 'grade_levels', 'View grade levels', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('grade_levels:write', 'grade_levels', 'Manage grade levels', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('users:read', 'users', 'View users', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('users:write', 'users', 'Manage users and roles', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('rbac:manage', 'rbac', 'Manage RBAC permissions and assignments', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('verifications:approve', 'verifications', 'Review and approve/reject verification requests', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('content:create', 'content', 'Create educational content', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('content:review', 'content', 'Review and publish educational content', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('analytics:view', 'analytics', 'View platform analytics and reports', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
		ON CONFLICT (code) DO NOTHING;
	`
	if err := db.Exec(permsSQL).Error; err != nil {
		return fmt.Errorf("failed to ensure platform permissions: %w", err)
	}

	// 3. Ensure role-permission associations exist
	rolePermsSQL := `
		-- Admin permissions (all platform permissions)
		INSERT INTO role_permissions (role_id, permission_id, assigned_at)
		SELECT r.id, p.id, CURRENT_TIMESTAMP
		FROM roles r
		CROSS JOIN permissions p
		WHERE r.name = 'admin'
		  AND p.code IN (
			'grade_levels:read', 'grade_levels:write', 'users:read', 'users:write',
			'rbac:manage', 'verifications:approve', 'content:create', 'content:review', 'analytics:view'
		  )
		ON CONFLICT (role_id, permission_id) DO NOTHING;

		-- Student permissions
		INSERT INTO role_permissions (role_id, permission_id, assigned_at)
		SELECT r.id, p.id, CURRENT_TIMESTAMP
		FROM roles r
		CROSS JOIN permissions p
		WHERE r.name = 'student'
		  AND p.code IN ('grade_levels:read', 'users:read')
		ON CONFLICT (role_id, permission_id) DO NOTHING;

		-- Curriculum Lead permissions
		INSERT INTO role_permissions (role_id, permission_id, assigned_at)
		SELECT r.id, p.id, CURRENT_TIMESTAMP
		FROM roles r
		CROSS JOIN permissions p
		WHERE r.name = 'curriculum-lead'
		  AND p.code IN ('grade_levels:read', 'grade_levels:write', 'content:create', 'content:review', 'analytics:view')
		ON CONFLICT (role_id, permission_id) DO NOTHING;

		-- Content Creator permissions
		INSERT INTO role_permissions (role_id, permission_id, assigned_at)
		SELECT r.id, p.id, CURRENT_TIMESTAMP
		FROM roles r
		CROSS JOIN permissions p
		WHERE r.name = 'content-creator'
		  AND p.code IN ('content:create')
		ON CONFLICT (role_id, permission_id) DO NOTHING;
	`
	if err := db.Exec(rolePermsSQL).Error; err != nil {
		return fmt.Errorf("failed to map role permissions: %w", err)
	}

	return nil
}

// SeedInitialAdmin creates or validates the initial platform administrator account.
// It is fully idempotent: if the account already exists, it preserves existing passwords
// and profile data while ensuring active status, verified email, and administrative role assignment.
func SeedInitialAdmin(db *gorm.DB, cfg *config.Config) error {
	// 1. Production credentials validation
	if cfg.App.Env == "production" {
		if cfg.Admin.InitialPassword == "" || cfg.Admin.InitialPassword == "Admin@2026!" {
			return errors.New("INITIAL_ADMIN_PASSWORD must be explicitly configured and cannot use default development credentials in production")
		}
	}

	cleanEmail := strings.ToLower(strings.TrimSpace(cfg.Admin.InitialEmail))
	if cleanEmail == "" {
		cleanEmail = "admin@adadiko.com"
	}

	// 2. Lookup existing user
	var existingUser struct {
		ID            uuid.UUID
		Email         string
		Status        string
		EmailVerified bool
	}
	err := db.Table("users").
		Select("id, email, status, email_verified").
		Where("LOWER(email) = ? AND deleted_at IS NULL", cleanEmail).
		First(&existingUser).Error

	if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
		return fmt.Errorf("failed to check existing administrator: %w", err)
	}

	// 3. Look up admin role ID
	var adminRoleID int
	if err := db.Table("roles").Where("name = 'admin'").Pluck("id", &adminRoleID).Error; err != nil || adminRoleID == 0 {
		return fmt.Errorf("platform admin role not found in database: %w", err)
	}

	// 4. Handle existing user
	if existingUser.ID != uuid.Nil {
		// Ensure user has admin role in user_roles
		assignRoleSQL := `
			INSERT INTO user_roles (user_id, role_id, assigned_at)
			VALUES (?, ?, CURRENT_TIMESTAMP)
			ON CONFLICT (user_id, role_id) DO NOTHING;
		`
		if err := db.Exec(assignRoleSQL, existingUser.ID, adminRoleID).Error; err != nil {
			return fmt.Errorf("failed to ensure admin role for existing user: %w", err)
		}

		// Ensure active status and verified email if currently pending or unverified
		if existingUser.Status == "pending" || !existingUser.EmailVerified {
			now := time.Now().UTC()
			_ = db.Table("users").Where("id = ?", existingUser.ID).Updates(map[string]interface{}{
				"status":            "active",
				"email_verified":    true,
				"email_verified_at": now,
				"updated_at":        now,
			})
			log.Printf("Activated existing administrator account: %s", cleanEmail)
		}

		log.Printf("Administrator account verified: %s (ID: %s)", cleanEmail, existingUser.ID)
		return nil
	}

	// 5. Create new administrator user
	hash, err := bcrypt.GenerateFromPassword([]byte(cfg.Admin.InitialPassword), bcrypt.DefaultCost)
	if err != nil {
		return fmt.Errorf("failed to hash administrator password: %w", err)
	}

	newAdminID := uuid.New()
	now := time.Now().UTC()

	err = db.Transaction(func(tx *gorm.DB) error {
		insertUserSQL := `
			INSERT INTO users (
				id, email, password_hash, full_name, status,
				token_version, failed_login_attempts, email_verified,
				email_verified_at, phone_verified, created_at, updated_at
			) VALUES (
				?, ?, ?, ?, 'active',
				1, 0, true,
				?, false, ?, ?
			)
		`
		if err := tx.Exec(insertUserSQL, newAdminID, cleanEmail, string(hash), "System Administrator", now, now, now).Error; err != nil {
			return fmt.Errorf("failed to insert initial administrator: %w", err)
		}

		assignRoleSQL := `
			INSERT INTO user_roles (user_id, role_id, assigned_at)
			VALUES (?, ?, ?)
			ON CONFLICT (user_id, role_id) DO NOTHING
		`
		if err := tx.Exec(assignRoleSQL, newAdminID, adminRoleID, now).Error; err != nil {
			return fmt.Errorf("failed to assign admin role: %w", err)
		}

		return nil
	})

	if err != nil {
		return err
	}

	log.Printf("Initial administrator account created successfully: %s (ID: %s)", cleanEmail, newAdminID)
	return nil
}
