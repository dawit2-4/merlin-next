package config

import (
	"errors"
	"fmt"
	"log"
	"os"
	"strconv"
	"time"

	"github.com/joho/godotenv"
)

type Config struct {
	App   AppConfig
	DB    DBConfig
	JWT   JWTConfig
	SMTP  SMTPConfig
	Admin AdminConfig
}

type AppConfig struct {
	Host   string
	Port   string
	Env    string
	AppURL string
}

type DBConfig struct {
	Host            string
	Port            string
	User            string
	Password        string
	Name            string
	SSLMode         string
	MaxOpenConns    int
	MaxIdleConns    int
	ConnMaxLifetime time.Duration
}

type JWTConfig struct {
	Secret     string
	Expiration time.Duration
}

type SMTPConfig struct {
	Host     string
	Port     string
	User     string
	Password string
	From     string
	AppURL   string
}

type AdminConfig struct {
	InitialEmail    string
	InitialPassword string
	MigrationsDir   string
}

// DSN returns the PostgreSQL connection string.
func (c *DBConfig) DSN() string {
	return fmt.Sprintf(
		"host=%s port=%s user=%s password=%s dbname=%s sslmode=%s",
		c.Host, c.Port, c.User, c.Password, c.Name, c.SSLMode,
	)
}

// Load reads configuration from environment variables with sensible defaults.
func Load() *Config {
	if err := godotenv.Load(); err != nil {
		log.Println("Notice: No .env file found or failed to load, falling back to environment variables")
	}

	appURL := getEnv("APP_URL", "http://localhost:3000")

	return &Config{
		App: AppConfig{
			Host:   getEnv("HOST", "localhost"),
			Port:   getEnv("PORT", "8080"),
			Env:    getEnv("APP_ENV", "development"),
			AppURL: appURL,
		},
		DB: DBConfig{
			Host:            getEnv("DB_HOST", "localhost"),
			Port:            getEnv("DB_PORT", "5432"),
			User:            getEnv("DB_USER", "postgres"),
			Password:        getEnv("DB_PASSWORD", "postgres"),
			Name:            getEnv("DB_NAME", "adadiko_db"),
			SSLMode:         getEnv("DB_SSLMODE", "disable"),
			MaxOpenConns:    getEnvAsInt("DB_MAX_OPEN_CONNS", 25),
			MaxIdleConns:    getEnvAsInt("DB_MAX_IDLE_CONNS", 10),
			ConnMaxLifetime: getEnvAsDuration("DB_CONN_MAX_LIFETIME", 15*time.Minute),
		},
		JWT: JWTConfig{
			Secret:     getEnv("JWT_SECRET", "adadiko-secret-key-change-in-production-min-32-chars"),
			Expiration: getEnvAsDuration("JWT_EXPIRATION", 24*time.Hour),
		},
		SMTP: SMTPConfig{
			Host:     getEnv("SMTP_HOST", "localhost"),
			Port:     getEnv("SMTP_PORT", "1025"),
			User:     getEnv("SMTP_USER", ""),
			Password: getEnv("SMTP_PASS", ""),
			From:     getEnv("SMTP_FROM", "AdadiNEXT Platform <noreply@adadinext.org>"),
			AppURL:   appURL,
		},
		Admin: AdminConfig{
			InitialEmail:    getEnv("INITIAL_ADMIN_EMAIL", "admin@adadiko.com"),
			InitialPassword: getEnv("INITIAL_ADMIN_PASSWORD", "Admin@2026!"),
			MigrationsDir:   getEnv("MIGRATIONS_DIR", ""),
		},
	}
}

// Validate checks for required configuration values, especially enforcing production security constraints.
func (c *Config) Validate() error {
	if c.App.Env == "production" {
		if c.Admin.InitialPassword == "" || c.Admin.InitialPassword == "Admin@2026!" {
			return errors.New("INITIAL_ADMIN_PASSWORD must be explicitly configured and cannot use default development credentials in production")
		}
		if c.JWT.Secret == "" || c.JWT.Secret == "adadiko-secret-key-change-in-production-min-32-chars" {
			return errors.New("JWT_SECRET must be explicitly set to a secure secret in production")
		}
	}

	if c.DB.Host == "" || c.DB.Name == "" || c.DB.User == "" {
		return errors.New("database host, user, and name are required")
	}

	return nil
}

func getEnv(key, defaultVal string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return defaultVal
}

func getEnvAsInt(key string, defaultVal int) int {
	valStr := os.Getenv(key)
	if val, err := strconv.Atoi(valStr); err == nil {
		return val
	}
	return defaultVal
}

func getEnvAsDuration(key string, defaultVal time.Duration) time.Duration {
	valStr := os.Getenv(key)
	if val, err := time.ParseDuration(valStr); err == nil {
		return val
	}
	return defaultVal
}
