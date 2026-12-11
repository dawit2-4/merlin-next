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
	App     AppConfig
	DB      DBConfig
	JWT     JWTConfig
	SMTP    SMTPConfig
	Admin   AdminConfig
	Storage StorageConfig
}

// StorageConfig is the object-storage configuration (P2). All values come
// from the environment only; production credentials are provisioned
// separately and must never be invented or committed. Local development
// uses the "local" driver (./uploads/private) unless STORAGE_DRIVER=s3,
// in which case MinIO (see backend/docker-compose.yml) must be configured.
type StorageConfig struct {
	// Driver is "local" (default) or "s3".
	Driver string
	// LocalRoot is the local-disk store root (default ./uploads/private).
	LocalRoot string
	// S3Endpoint is host:port (no scheme), e.g. localhost:9000.
	S3Endpoint string
	S3Bucket   string
	S3AccessKey string
	S3SecretKey string
	S3UseSSL   bool
}

// ValidateStorage fails fast when the s3 driver is selected but its
// endpoint, bucket, or credentials are empty.
func (c *StorageConfig) ValidateStorage() error {
	if c.Driver == "" || c.Driver == "local" {
		return nil
	}
	if c.Driver != "s3" {
		return fmt.Errorf("STORAGE_DRIVER must be 'local' or 's3', got %q", c.Driver)
	}
	if c.S3Endpoint == "" {
		return errors.New("STORAGE_S3_ENDPOINT is required when STORAGE_DRIVER=s3")
	}
	if c.S3Bucket == "" {
		return errors.New("STORAGE_S3_BUCKET is required when STORAGE_DRIVER=s3")
	}
	if c.S3AccessKey == "" || c.S3SecretKey == "" {
		return errors.New("STORAGE_S3_ACCESS_KEY and STORAGE_S3_SECRET_KEY are required when STORAGE_DRIVER=s3")
	}
	return nil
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
			Port:            getEnv("DB_PORT", "5434"),
			User:            getEnv("DB_USER", "postgres"),
			Password:        getEnv("DB_PASSWORD", "admin123"),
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
		Storage: StorageConfig{
			Driver:      getEnv("STORAGE_DRIVER", "local"),
			LocalRoot:   getEnv("STORAGE_LOCAL_ROOT", "./uploads/private"),
			S3Endpoint:  getEnv("STORAGE_S3_ENDPOINT", ""),
			S3Bucket:    getEnv("STORAGE_S3_BUCKET", ""),
			S3AccessKey: getEnv("STORAGE_S3_ACCESS_KEY", ""),
			S3SecretKey: getEnv("STORAGE_S3_SECRET_KEY", ""),
			S3UseSSL:    getEnv("STORAGE_S3_USE_SSL", "false") == "true",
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

	return c.Storage.ValidateStorage()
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
