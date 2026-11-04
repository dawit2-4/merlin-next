package config

import (
	"os"
	"testing"
	"time"
)

func TestLoad(t *testing.T) {
	_ = os.Setenv("PORT", "9090")
	_ = os.Setenv("APP_ENV", "test")
	_ = os.Setenv("DB_NAME", "test_db")
	_ = os.Setenv("JWT_SECRET", "custom-secret")

	cfg := Load()

	if cfg.App.Port != "9090" {
		t.Errorf("expected App.Port '9090', got '%s'", cfg.App.Port)
	}

	if cfg.App.Env != "test" {
		t.Errorf("expected App.Env 'test', got '%s'", cfg.App.Env)
	}

	if cfg.DB.Name != "test_db" {
		t.Errorf("expected DB.Name 'test_db', got '%s'", cfg.DB.Name)
	}

	if cfg.JWT.Secret != "custom-secret" {
		t.Errorf("expected JWT.Secret 'custom-secret', got '%s'", cfg.JWT.Secret)
	}

	if cfg.JWT.Expiration != 24*time.Hour {
		t.Errorf("expected JWT.Expiration '24h', got '%v'", cfg.JWT.Expiration)
	}
}
