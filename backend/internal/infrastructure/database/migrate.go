package database

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/config"
)

const (
	// MigrationAdvisoryLockID is an arbitrary cluster-wide unique int64 for pg_advisory_lock
	// to synchronize migrations across multiple concurrent application instances.
	MigrationAdvisoryLockID = 74628491023
)

// MigrationFile encapsulates a parsed migration file.
type MigrationFile struct {
	Version int64
	Name    string
	Path    string
	Content string
}

// ResolveMigrationsDir finds the valid migrations directory path by inspecting configuration and known search paths.
func ResolveMigrationsDir(configuredDir string) (string, error) {
	if configuredDir != "" {
		if stat, err := os.Stat(configuredDir); err == nil && stat.IsDir() {
			return filepath.Abs(configuredDir)
		}
	}

	var candidates []string

	// 1. Walk upward from current working directory
	if cwd, err := os.Getwd(); err == nil {
		dir := cwd
		for i := 0; i < 6; i++ {
			candidates = append(candidates,
				filepath.Join(dir, "db", "migrations"),
				filepath.Join(dir, "backend", "db", "migrations"),
			)
			parent := filepath.Dir(dir)
			if parent == dir {
				break
			}
			dir = parent
		}
	}

	// 2. Standard container / system candidate paths
	candidates = append(candidates,
		"backend/db/migrations",
		"db/migrations",
		"../../db/migrations",
		"../../../db/migrations",
		"/app/db/migrations",
	)

	// 3. Check relative to executable location
	if execPath, err := os.Executable(); err == nil {
		execDir := filepath.Dir(execPath)
		candidates = append(candidates,
			filepath.Join(execDir, "db", "migrations"),
			filepath.Join(execDir, "..", "db", "migrations"),
			filepath.Join(execDir, "..", "..", "db", "migrations"),
			filepath.Join(execDir, "backend", "db", "migrations"),
		)
	}

	for _, c := range candidates {
		if stat, err := os.Stat(c); err == nil && stat.IsDir() {
			return filepath.Abs(c)
		}
	}

	return "", fmt.Errorf("migrations directory not found; set MIGRATIONS_DIR environment variable")
}

// LoadMigrationFiles scans the migrations directory and returns sorted .up.sql files.
func LoadMigrationFiles(dir string) ([]MigrationFile, error) {
	entries, err := os.ReadDir(dir)
	if err != nil {
		return nil, fmt.Errorf("failed to read migrations directory %s: %w", dir, err)
	}

	upFileRegex := regexp.MustCompile(`^(\d+)_(.+)\.up\.sql$`)
	var files []MigrationFile

	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}

		matches := upFileRegex.FindStringSubmatch(entry.Name())
		if len(matches) != 3 {
			continue
		}

		version, err := strconv.ParseInt(matches[1], 10, 64)
		if err != nil {
			continue
		}

		filePath := filepath.Join(dir, entry.Name())
		contentBytes, err := os.ReadFile(filePath)
		if err != nil {
			return nil, fmt.Errorf("failed to read migration file %s: %w", filePath, err)
		}

		files = append(files, MigrationFile{
			Version: version,
			Name:    matches[2],
			Path:    filePath,
			Content: string(contentBytes),
		})
	}

	sort.Slice(files, func(i, j int) bool {
		return files[i].Version < files[j].Version
	})

	return files, nil
}

// GetSchemaVersion retrieves the current version and dirty state from schema_migrations table.
func GetSchemaVersion(sqlDB *sql.DB) (version int64, dirty bool, err error) {
	query := "SELECT version, dirty FROM schema_migrations LIMIT 1;"
	err = sqlDB.QueryRow(query).Scan(&version, &dirty)
	if errors.Is(err, sql.ErrNoRows) {
		return 0, false, nil
	}
	return version, dirty, err
}

// Migrate executes all pending forward migrations safely under a cluster-wide advisory lock.
func Migrate(d *Database, cfg *config.Config) error {
	if d == nil || d.sqlDB == nil {
		return errors.New("cannot run migrations on nil database connection")
	}

	sqlDB := d.sqlDB
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Minute)
	defer cancel()

	// 1. Acquire cluster-wide advisory lock for concurrent startup safety
	if _, err := sqlDB.ExecContext(ctx, "SELECT pg_advisory_lock($1);", MigrationAdvisoryLockID); err != nil {
		return fmt.Errorf("failed to acquire migration advisory lock: %w", err)
	}
	defer func() {
		_, _ = sqlDB.ExecContext(context.Background(), "SELECT pg_advisory_unlock($1);", MigrationAdvisoryLockID)
	}()

	// 2. Ensure schema_migrations table exists (compatible with standard golang-migrate CLI)
	createTableSQL := `
		CREATE TABLE IF NOT EXISTS schema_migrations (
			version bigint NOT NULL PRIMARY KEY,
			dirty boolean NOT NULL
		);
	`
	if _, err := sqlDB.ExecContext(ctx, createTableSQL); err != nil {
		return fmt.Errorf("failed to ensure schema_migrations table exists: %w", err)
	}

	// 3. Read current schema version
	currentVersion, dirty, err := GetSchemaVersion(sqlDB)
	if err != nil {
		return fmt.Errorf("failed to inspect schema_migrations: %w", err)
	}
	if dirty {
		return fmt.Errorf("database schema is in dirty state at version %d; manual intervention required", currentVersion)
	}

	// 4. Resolve migrations directory and load files
	migrationsDir, err := ResolveMigrationsDir(cfg.Admin.MigrationsDir)
	if err != nil {
		return err
	}

	files, err := LoadMigrationFiles(migrationsDir)
	if err != nil {
		return err
	}

	// 5. Filter for pending migrations
	var pending []MigrationFile
	for _, f := range files {
		if f.Version > currentVersion {
			pending = append(pending, f)
		}
	}

	if len(pending) == 0 {
		log.Printf("Database schema is up to date at version %d (no pending migrations)", currentVersion)
		return nil
	}

	log.Printf("Found %d pending database migration(s) to apply from %s", len(pending), migrationsDir)

	// 6. Execute pending migrations sequentially
	for _, migration := range pending {
		log.Printf("Applying database migration %06d: %s...", migration.Version, migration.Name)

		// Set dirty state before applying
		if _, err := sqlDB.ExecContext(ctx, "DELETE FROM schema_migrations;"); err != nil {
			return fmt.Errorf("failed to clear schema_migrations for migration %06d: %w", migration.Version, err)
		}
		if _, err := sqlDB.ExecContext(ctx, "INSERT INTO schema_migrations (version, dirty) VALUES ($1, true);", migration.Version); err != nil {
			return fmt.Errorf("failed to set dirty flag for migration %06d: %w", migration.Version, err)
		}

		// Execute migration within transaction
		tx, err := sqlDB.BeginTx(ctx, nil)
		if err != nil {
			return fmt.Errorf("failed to begin transaction for migration %06d: %w", migration.Version, err)
		}

		if _, err := tx.ExecContext(ctx, migration.Content); err != nil {
			_ = tx.Rollback()
			return fmt.Errorf("migration %06d (%s) failed: %w", migration.Version, migration.Name, err)
		}

		if err := tx.Commit(); err != nil {
			return fmt.Errorf("failed to commit transaction for migration %06d: %w", migration.Version, err)
		}

		// Mark migration clean
		setCleanSQL := `
			UPDATE schema_migrations SET dirty = false WHERE version = $1;
		`
		if _, err := sqlDB.ExecContext(ctx, setCleanSQL, migration.Version); err != nil {
			return fmt.Errorf("failed to clear dirty flag for migration %06d: %w", migration.Version, err)
		}

		log.Printf("Migration %06d (%s) applied successfully", migration.Version, migration.Name)
	}

	log.Printf("All pending migrations applied successfully. Schema version is now %d", pending[len(pending)-1].Version)
	return nil
}
