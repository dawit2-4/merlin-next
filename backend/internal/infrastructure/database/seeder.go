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

// Seeder defines the contract for all modular database seeders.
type Seeder interface {
	// Name returns a unique, human-readable identifier for the seeder.
	Name() string
	// Seed executes the seeding logic idempotently.
	Seed(ctx context.Context, db *gorm.DB, cfg *config.Config) error
}

// AliasedSeeder is an optional interface allowing seeders to specify short alias names.
type AliasedSeeder interface {
	Seeder
	Aliases() []string
}

// Registry coordinates and executes database seeders in a structured, dependency-ordered sequence.
type Registry struct {
	seeders []Seeder
}

// NewRegistry initializes an empty seeder registry.
func NewRegistry() *Registry {
	return &Registry{
		seeders: make([]Seeder, 0),
	}
}

// Register appends one or more seeders to the registry.
func (r *Registry) Register(seeders ...Seeder) *Registry {
	r.seeders = append(r.seeders, seeders...)
	return r
}

// Seeders returns a copy of all registered seeders.
func (r *Registry) Seeders() []Seeder {
	out := make([]Seeder, len(r.seeders))
	copy(out, r.seeders)
	return out
}

// matchesName checks whether a seeder matches a given name or alias.
func matchesName(s Seeder, target string) bool {
	targetLower := strings.ToLower(strings.TrimSpace(target))
	if strings.ToLower(s.Name()) == targetLower {
		return true
	}
	if aliased, ok := s.(AliasedSeeder); ok {
		for _, alias := range aliased.Aliases() {
			if strings.ToLower(strings.TrimSpace(alias)) == targetLower {
				return true
			}
		}
	}
	return false
}

// Run executes registered seeders in order. If targetNames is provided, only matching seeders are run.
// It is protected with a cluster-wide PostgreSQL advisory lock to ensure concurrency safety.
func (r *Registry) Run(ctx context.Context, d *Database, cfg *config.Config, targetNames ...string) error {
	if d == nil || d.DB == nil || d.sqlDB == nil {
		return errors.New("cannot run seeders on nil database connection")
	}

	// 1. Determine seeders to run
	var toRun []Seeder
	if len(targetNames) == 0 {
		toRun = r.seeders
	} else {
		targetMatched := make(map[string]bool)
		for _, target := range targetNames {
			trimmed := strings.ToLower(strings.TrimSpace(target))
			if trimmed == "" {
				continue
			}
			matched := false
			for _, s := range r.seeders {
				if matchesName(s, trimmed) {
					// Avoid duplicates in toRun
					alreadyAdded := false
					for _, existing := range toRun {
						if existing.Name() == s.Name() {
							alreadyAdded = true
							break
						}
					}
					if !alreadyAdded {
						toRun = append(toRun, s)
					}
					matched = true
				}
			}
			targetMatched[trimmed] = matched
		}

		var unmatched []string
		for target, matched := range targetMatched {
			if !matched {
				unmatched = append(unmatched, target)
			}
		}
		if len(unmatched) > 0 {
			return fmt.Errorf("seeder(s) not found in registry: %s", strings.Join(unmatched, ", "))
		}
	}

	if len(toRun) == 0 {
		log.Println("[SeederRegistry] No seeders to execute.")
		return nil
	}

	// 2. Acquire cluster-wide advisory lock for concurrent startup safety
	if _, err := d.sqlDB.ExecContext(ctx, "SELECT pg_advisory_lock($1);", SeederAdvisoryLockID); err != nil {
		return fmt.Errorf("failed to acquire seeder advisory lock: %w", err)
	}
	defer func() {
		_, _ = d.sqlDB.ExecContext(context.Background(), "SELECT pg_advisory_unlock($1);", SeederAdvisoryLockID)
	}()

	// 3. Execute each seeder in sequence
	for _, s := range toRun {
		start := time.Now()
		log.Printf("[SeederRegistry] Executing seeder: %s...", s.Name())
		if err := s.Seed(ctx, d.DB.WithContext(ctx), cfg); err != nil {
			return fmt.Errorf("seeder '%s' failed: %w", s.Name(), err)
		}
		log.Printf("[SeederRegistry] Completed seeder: %s in %v", s.Name(), time.Since(start))
	}

	return nil
}

// DefaultRegistry creates and returns a Registry configured with standard platform seeders in execution order.
func DefaultRegistry() *Registry {
	return NewRegistry().Register(
		NewSystemDataSeeder(),
		NewInitialAdminSeeder(),
	)
}

// -------------------------------------------------------------------------
// 1. SystemDataSeeder
// -------------------------------------------------------------------------

// SystemDataSeeder seeds foundational roles, permissions, and default mappings.
type SystemDataSeeder struct{}

// NewSystemDataSeeder initializes a new SystemDataSeeder.
func NewSystemDataSeeder() *SystemDataSeeder {
	return &SystemDataSeeder{}
}

func (s *SystemDataSeeder) Name() string {
	return "system_roles_and_permissions"
}

func (s *SystemDataSeeder) Aliases() []string {
	return []string{"system_data", "system", "roles", "permissions"}
}

func (s *SystemDataSeeder) Seed(ctx context.Context, db *gorm.DB, cfg *config.Config) error {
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
	if err := db.WithContext(ctx).Exec(rolesSQL).Error; err != nil {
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
			('analytics:view', 'analytics', 'View platform analytics and reports', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('institution:profile:read', 'institution', 'View institution profile and basic information', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('institution:profile:write', 'institution', 'Update institution details, contact info, and branding', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('institution:members:read', 'institution', 'View institution educators, staff, and members', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('institution:members:manage', 'institution', 'Manage institution educators, staff, and membership status', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('institution:members:invite', 'institution', 'Invite educators and staff to the institution', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('institution:roles:manage', 'institution', 'Assign and manage roles and permissions within the institution', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('institution:learners:manage', 'institution', 'Manage learners associated with the institution', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('institution:programs:manage', 'institution', 'Manage academic programs, departments, and classes', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('institution:content:manage', 'institution', 'Manage institution curriculum, content, and resources', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('institution:analytics:view', 'institution', 'View institution analytics, reports, and dashboards', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
			('institution:settings:manage', 'institution', 'Manage institution preferences and security settings', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
		ON CONFLICT (code) DO NOTHING;
	`
	if err := db.WithContext(ctx).Exec(permsSQL).Error; err != nil {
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
	if err := db.WithContext(ctx).Exec(rolePermsSQL).Error; err != nil {
		return fmt.Errorf("failed to map role permissions: %w", err)
	}

	return nil
}

// -------------------------------------------------------------------------
// 2. InitialAdminSeeder
// -------------------------------------------------------------------------

// InitialAdminSeeder seeds or verifies the initial platform administrator account.
type InitialAdminSeeder struct{}

// NewInitialAdminSeeder initializes a new InitialAdminSeeder.
func NewInitialAdminSeeder() *InitialAdminSeeder {
	return &InitialAdminSeeder{}
}

func (s *InitialAdminSeeder) Name() string {
	return "initial_administrator"
}

func (s *InitialAdminSeeder) Aliases() []string {
	return []string{"initial_admin", "admin"}
}

func (s *InitialAdminSeeder) Seed(ctx context.Context, db *gorm.DB, cfg *config.Config) error {
	if cfg == nil {
		cfg = config.Load()
	}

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
	err := db.WithContext(ctx).Table("users").
		Select("id, email, status, email_verified").
		Where("LOWER(email) = ? AND deleted_at IS NULL", cleanEmail).
		First(&existingUser).Error

	if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
		return fmt.Errorf("failed to check existing administrator: %w", err)
	}

	// 3. Look up admin role ID
	var adminRoleID int
	if err := db.WithContext(ctx).Table("roles").Where("name = 'admin'").Pluck("id", &adminRoleID).Error; err != nil || adminRoleID == 0 {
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
		if err := db.WithContext(ctx).Exec(assignRoleSQL, existingUser.ID, adminRoleID).Error; err != nil {
			return fmt.Errorf("failed to ensure admin role for existing user: %w", err)
		}

		// Ensure active status and verified email if currently pending or unverified
		if existingUser.Status == "pending" || !existingUser.EmailVerified {
			now := time.Now().UTC()
			_ = db.WithContext(ctx).Table("users").Where("id = ?", existingUser.ID).Updates(map[string]interface{}{
				"status":            "active",
				"email_verified":    true,
				"email_verified_at": now,
				"updated_at":        now,
			})
			log.Printf("[InitialAdminSeeder] Activated existing administrator account: %s", cleanEmail)
		}

		log.Printf("[InitialAdminSeeder] Administrator account verified: %s (ID: %s)", cleanEmail, existingUser.ID)
		return nil
	}

	// 5. Create new administrator user
	hash, err := bcrypt.GenerateFromPassword([]byte(cfg.Admin.InitialPassword), bcrypt.DefaultCost)
	if err != nil {
		return fmt.Errorf("failed to hash administrator password: %w", err)
	}

	newAdminID := uuid.New()
	now := time.Now().UTC()

	err = db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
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

	log.Printf("[InitialAdminSeeder] Initial administrator account created successfully: %s (ID: %s)", cleanEmail, newAdminID)
	return nil
}

// -------------------------------------------------------------------------
// Backward Compatibility Helpers
// -------------------------------------------------------------------------

// SeedSystemDataAndAdmin executes all seeders in DefaultRegistry().
func SeedSystemDataAndAdmin(d *Database, cfg *config.Config) error {
	ctx, cancel := context.WithTimeout(context.Background(), 1*time.Minute)
	defer cancel()
	return DefaultRegistry().Run(ctx, d, cfg)
}

// SeedSystemData executes the system roles and permissions seeder directly.
func SeedSystemData(db *gorm.DB) error {
	return NewSystemDataSeeder().Seed(context.Background(), db, nil)
}

// SeedInitialAdmin executes the initial administrator seeder directly.
func SeedInitialAdmin(db *gorm.DB, cfg *config.Config) error {
	return NewInitialAdminSeeder().Seed(context.Background(), db, cfg)
}
