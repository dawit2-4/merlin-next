package database

import (
	"context"
	"errors"
	"testing"

	"github.com/adadiko-org/NEXT/backend/internal/config"
	"gorm.io/gorm"
)

type mockCustomSeeder struct {
	name    string
	aliases []string
	called  bool
}

func (m *mockCustomSeeder) Name() string {
	return m.name
}

func (m *mockCustomSeeder) Aliases() []string {
	return m.aliases
}

func (m *mockCustomSeeder) Seed(ctx context.Context, db *gorm.DB, cfg *config.Config) error {
	m.called = true
	return nil
}

type mockFailingSeeder struct {
	name string
}

func (m *mockFailingSeeder) Name() string {
	return m.name
}

func (m *mockFailingSeeder) Seed(ctx context.Context, db *gorm.DB, cfg *config.Config) error {
	return errors.New("simulated seeder error")
}

func TestRegistryRegistration(t *testing.T) {
	reg := NewRegistry()
	if len(reg.Seeders()) != 0 {
		t.Fatalf("expected empty registry, got %d seeders", len(reg.Seeders()))
	}

	s1 := &mockCustomSeeder{name: "seeder_1"}
	s2 := &mockCustomSeeder{name: "seeder_2"}

	reg.Register(s1, s2)
	seeders := reg.Seeders()
	if len(seeders) != 2 {
		t.Fatalf("expected 2 registered seeders, got %d", len(seeders))
	}
	if seeders[0].Name() != "seeder_1" || seeders[1].Name() != "seeder_2" {
		t.Errorf("seeders not in expected order: %v, %v", seeders[0].Name(), seeders[1].Name())
	}
}

func TestDefaultRegistryComposition(t *testing.T) {
	def := DefaultRegistry()
	seeders := def.Seeders()
	if len(seeders) != 2 {
		t.Fatalf("expected 2 default seeders, got %d", len(seeders))
	}

	if seeders[0].Name() != "system_roles_and_permissions" {
		t.Errorf("expected first seeder to be 'system_roles_and_permissions', got %s", seeders[0].Name())
	}
	if seeders[1].Name() != "initial_administrator" {
		t.Errorf("expected second seeder to be 'initial_administrator', got %s", seeders[1].Name())
	}
}

func TestRegistryTargetedExecution(t *testing.T) {
	db, cfg, cleanup := setupTestDB(t, "test_seeder_registry_db")
	defer cleanup()

	if err := Migrate(db, cfg); err != nil {
		t.Fatalf("Migrate failed: %v", err)
	}

	reg := NewRegistry()
	s1 := &mockCustomSeeder{name: "seeder_alpha", aliases: []string{"alpha"}}
	s2 := &mockCustomSeeder{name: "seeder_beta", aliases: []string{"beta"}}
	reg.Register(s1, s2)

	// 1. Target by alias "beta"
	ctx := context.Background()
	if err := reg.Run(ctx, db, cfg, "beta"); err != nil {
		t.Fatalf("failed to run targeted seeder: %v", err)
	}
	if s1.called {
		t.Errorf("expected s1 not to be called")
	}
	if !s2.called {
		t.Errorf("expected s2 to be called")
	}

	// 2. Target by exact name "seeder_alpha"
	if err := reg.Run(ctx, db, cfg, "seeder_alpha"); err != nil {
		t.Fatalf("failed to run targeted seeder: %v", err)
	}
	if !s1.called {
		t.Errorf("expected s1 to be called")
	}

	// 3. Target unknown seeder must return error
	err := reg.Run(ctx, db, cfg, "non_existent_seeder")
	if err == nil {
		t.Errorf("expected error for non_existent_seeder, got nil")
	}
}

func TestRegistryFailingSeederStopsExecution(t *testing.T) {
	db, cfg, cleanup := setupTestDB(t, "test_seeder_fail_db")
	defer cleanup()

	if err := Migrate(db, cfg); err != nil {
		t.Fatalf("Migrate failed: %v", err)
	}

	reg := NewRegistry()
	failing := &mockFailingSeeder{name: "failing_seeder"}
	s2 := &mockCustomSeeder{name: "subsequent_seeder"}
	reg.Register(failing, s2)

	err := reg.Run(context.Background(), db, cfg)
	if err == nil {
		t.Fatalf("expected error from failing seeder, got nil")
	}
	if s2.called {
		t.Errorf("subsequent seeder should not have been called after failure")
	}
}
