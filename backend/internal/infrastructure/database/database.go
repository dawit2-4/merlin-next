package database

import (
	"context"
	"database/sql"
	"fmt"
	"log"
	"time"

	"github.com/adadiko-org/NEXT/backend/internal/config"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

type Database struct {
	DB    *gorm.DB
	sqlDB *sql.DB
}

func Connect(cfg *config.Config) (*Database, error) {
	var gormLogger logger.Interface
	if cfg.App.Env == "production" {
		gormLogger = logger.Default.LogMode(logger.Error)
	} else {
		gormLogger = logger.Default.LogMode(logger.Info)
	}

	gormConfig := &gorm.Config{
		Logger: gormLogger,
		NowFunc: func() time.Time {
			return time.Now().UTC()
		},
	}

	db, err := gorm.Open(postgres.Open(cfg.DB.DSN()), gormConfig)
	if err != nil {
		return nil, fmt.Errorf("failed to connect to database: %w", err)
	}

	sqlDB, err := db.DB()
	if err != nil {
		return nil, fmt.Errorf("failed to get underlying database instance: %w", err)
	}

	// Configure connection pool
	sqlDB.SetMaxOpenConns(cfg.DB.MaxOpenConns)
	sqlDB.SetMaxIdleConns(cfg.DB.MaxIdleConns)
	sqlDB.SetConnMaxLifetime(cfg.DB.ConnMaxLifetime)

	// Verify database connection with timeout
	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()
	if err := sqlDB.PingContext(ctx); err != nil {
		log.Printf("Warning: Database ping failed (%v). Ensure PostgreSQL is running.", err)
	} else {
		log.Println("Database connection established successfully.")
	}

	return &Database{
		DB:    db,
		sqlDB: sqlDB,
	}, nil
}

// Ping checks if the database is alive.
func (d *Database) Ping(ctx context.Context) error {
	if d == nil || d.sqlDB == nil {
		return fmt.Errorf("database not initialized")
	}
	return d.sqlDB.PingContext(ctx)
}

// SQLDB returns the underlying *sql.DB instance.
func (d *Database) SQLDB() *sql.DB {
	if d != nil {
		return d.sqlDB
	}
	return nil
}

// Close gracefully closes the underlying SQL database connection.
func (d *Database) Close() error {
	if d != nil && d.sqlDB != nil {
		return d.sqlDB.Close()
	}
	return nil
}
