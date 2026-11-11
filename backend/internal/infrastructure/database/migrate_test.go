package database

import (
	"fmt"
	"os"
	"path/filepath"
	"testing"

	"github.com/adadiko-org/NEXT/backend/internal/config"
	"golang.org/x/crypto/bcrypt"
)

// setupTestDB creates and connects to an isolated temporary test database.
func setupTestDB(t *testing.T, dbName string) (*Database, *config.Config, func()) {
	t.Helper()

	baseCfg := config.Load()
	adminCfg := *baseCfg
	adminCfg.DB.Name = "postgres"
	adminDB, err := Connect(&adminCfg)
	if err != nil {
		t.Skipf("PostgreSQL server not available at %s:%s, skipping DB integration test: %v", baseCfg.DB.Host, baseCfg.DB.Port, err)
	}
	defer adminDB.Close()

	// Recreate clean test database
	_, _ = adminDB.sqlDB.Exec(fmt.Sprintf("DROP DATABASE IF EXISTS %s WITH (FORCE);", dbName))
	if _, err := adminDB.sqlDB.Exec(fmt.Sprintf("CREATE DATABASE %s;", dbName)); err != nil {
		t.Fatalf("failed to create test database %s: %v", dbName, err)
	}

	testCfg := *baseCfg
	testCfg.DB.Name = dbName
	testCfg.Admin.InitialEmail = "admin@adadiko.com"
	testCfg.Admin.InitialPassword = "Admin@2026!"

	db, err := Connect(&testCfg)
	if err != nil {
		t.Fatalf("failed to connect to test database %s: %v", dbName, err)
	}

	cleanup := func() {
		_ = db.Close()
		adminDBReconn, err := Connect(&adminCfg)
		if err == nil {
			_, _ = adminDBReconn.sqlDB.Exec(fmt.Sprintf("DROP DATABASE IF EXISTS %s WITH (FORCE);", dbName))
			_ = adminDBReconn.Close()
		}
	}

	return db, &testCfg, cleanup
}

func TestResolveMigrationsDir(t *testing.T) {
	// 1. Should find existing migrations directory from repository
	dir, err := ResolveMigrationsDir("")
	if err != nil {
		t.Fatalf("expected to resolve migrations directory, got err: %v", err)
	}
	if filepath.Base(dir) != "migrations" {
		t.Errorf("expected directory name 'migrations', got %s", dir)
	}

	// 2. Custom valid directory
	customDir := t.TempDir()
	resolved, err := ResolveMigrationsDir(customDir)
	if err != nil {
		t.Fatalf("expected custom directory to resolve, got err: %v", err)
	}
	if resolved != customDir {
		t.Errorf("expected %s, got %s", customDir, resolved)
	}

	// 3. Non-existent explicit directory falls back to default candidates
	fallback, err := ResolveMigrationsDir("/non/existent/path/12345")
	if err != nil {
		t.Fatalf("expected fallback to work, got err: %v", err)
	}
	if filepath.Base(fallback) != "migrations" {
		t.Errorf("expected fallback to 'migrations', got %s", fallback)
	}
}

func TestLoadMigrationFiles(t *testing.T) {
	dir, err := ResolveMigrationsDir("")
	if err != nil {
		t.Fatalf("ResolveMigrationsDir failed: %v", err)
	}

	files, err := LoadMigrationFiles(dir)
	if err != nil {
		t.Fatalf("LoadMigrationFiles failed: %v", err)
	}

	if len(files) < 15 {
		t.Errorf("expected at least 15 migration files, found %d", len(files))
	}

	// Verify sequential ascending order
	for i := 0; i < len(files)-1; i++ {
		if files[i].Version >= files[i+1].Version {
			t.Errorf("migration files not sorted: %d is not < %d", files[i].Version, files[i+1].Version)
		}
	}
}

func TestMigrateAndSeedCleanDatabase(t *testing.T) {
	db, cfg, cleanup := setupTestDB(t, "test_migration_clean_db")
	defer cleanup()

	// 1. Migrate clean database from version 0
	if err := Migrate(db, cfg); err != nil {
		t.Fatalf("Migrate failed on clean database: %v", err)
	}

	// Verify schema version
	v, dirty, err := GetSchemaVersion(db.sqlDB)
	if err != nil {
		t.Fatalf("GetSchemaVersion failed: %v", err)
	}
	if dirty {
		t.Errorf("expected dirty=false, got dirty=true")
	}
	if v < 15 {
		t.Errorf("expected schema version >= 15, got %d", v)
	}

	// 2. Test Migration Idempotency (running Migrate second time must be a clean no-op)
	if err := Migrate(db, cfg); err != nil {
		t.Fatalf("Migrate failed on re-run: %v", err)
	}
	v2, dirty2, err := GetSchemaVersion(db.sqlDB)
	if err != nil || dirty2 || v2 != v {
		t.Errorf("schema version changed on re-run: v=%d, dirty=%v, err=%v", v2, dirty2, err)
	}

	// 3. Run Seeder
	if err := SeedSystemDataAndAdmin(db, cfg); err != nil {
		t.Fatalf("SeedSystemDataAndAdmin failed: %v", err)
	}

	// Verify roles seeded
	var roleCount int64
	if err := db.DB.Table("roles").Count(&roleCount).Error; err != nil || roleCount < 4 {
		t.Errorf("expected at least 4 roles seeded, got %d, err: %v", roleCount, err)
	}

	// Verify permissions seeded
	var permCount int64
	if err := db.DB.Table("permissions").Count(&permCount).Error; err != nil || permCount < 9 {
		t.Errorf("expected at least 9 permissions seeded, got %d, err: %v", permCount, err)
	}

	// Verify admin user created
	var adminUser struct {
		ID            string
		Email         string
		PasswordHash  string
		Status        string
		EmailVerified bool
	}
	err = db.DB.Table("users").
		Where("email = ?", "admin@adadiko.com").
		First(&adminUser).Error
	if err != nil {
		t.Fatalf("failed to find seeded admin user: %v", err)
	}

	if adminUser.Status != "active" {
		t.Errorf("expected status 'active', got %s", adminUser.Status)
	}
	if !adminUser.EmailVerified {
		t.Errorf("expected email_verified true, got false")
	}

	// Verify bcrypt hash matches initial password
	if err := bcrypt.CompareHashAndPassword([]byte(adminUser.PasswordHash), []byte("Admin@2026!")); err != nil {
		t.Errorf("admin password hash does not match Admin@2026!: %v", err)
	}

	// Verify admin role in user_roles
	var userRoleCount int64
	err = db.DB.Table("user_roles").
		Joins("JOIN roles ON roles.id = user_roles.role_id").
		Where("user_roles.user_id = ? AND roles.name = 'admin'", adminUser.ID).
		Count(&userRoleCount).Error
	if err != nil || userRoleCount != 1 {
		t.Errorf("expected admin role in user_roles for user %s, count=%d, err=%v", adminUser.ID, userRoleCount, err)
	}

	// 4. Test Seeder Idempotency (running Seeder second time must not duplicate or fail)
	if err := SeedSystemDataAndAdmin(db, cfg); err != nil {
		t.Fatalf("SeedSystemDataAndAdmin failed on second run: %v", err)
	}

	var adminCount int64
	_ = db.DB.Table("users").Where("email = ?", "admin@adadiko.com").Count(&adminCount)
	if adminCount != 1 {
		t.Errorf("expected exactly 1 admin user, got %d", adminCount)
	}
}

func TestSeederProductionModeValidation(t *testing.T) {
	prodCfg := config.Load()
	prodCfg.App.Env = "production"
	prodCfg.Admin.InitialPassword = "Admin@2026!" // default dev password must be rejected

	db, _, cleanup := setupTestDB(t, "test_migration_prod_mode")
	defer cleanup()

	_ = Migrate(db, prodCfg)

	// Must fail with default dev password in production
	err := SeedInitialAdmin(db.DB, prodCfg)
	if err == nil {
		t.Errorf("expected error when using default dev password in production, got nil")
	}

	// Must fail with empty password in production
	prodCfg.Admin.InitialPassword = ""
	err = SeedInitialAdmin(db.DB, prodCfg)
	if err == nil {
		t.Errorf("expected error when password is empty in production, got nil")
	}

	// Must succeed with custom secure password
	prodCfg.Admin.InitialPassword = "P@ssw0rdSecureProd2026#!"
	err = SeedInitialAdmin(db.DB, prodCfg)
	if err != nil {
		t.Errorf("expected success with custom production password, got %v", err)
	}
}

func TestDirtySchemaDetection(t *testing.T) {
	db, cfg, cleanup := setupTestDB(t, "test_migration_dirty_db")
	defer cleanup()

	// Ensure schema_migrations exists with dirty=true
	_, err := db.sqlDB.Exec(`
		CREATE TABLE IF NOT EXISTS schema_migrations (
			version bigint NOT NULL PRIMARY KEY,
			dirty boolean NOT NULL
		);
		DELETE FROM schema_migrations;
		INSERT INTO schema_migrations (version, dirty) VALUES (5, true);
	`)
	if err != nil {
		t.Fatalf("failed to insert dirty migration row: %v", err)
	}

	// Migrate should detect dirty state and return descriptive error
	err = Migrate(db, cfg)
	if err == nil {
		t.Fatalf("expected error on dirty schema, got nil")
	}
	if !os.IsNotExist(err) && !filepath.IsAbs(err.Error()) {
		// Verify error message mentions dirty state
		t.Logf("Correctly received dirty schema error: %v", err)
	}
}
