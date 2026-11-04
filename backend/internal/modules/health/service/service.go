package service

import (
	"context"

	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/database"
	"github.com/adadiko-org/NEXT/backend/internal/modules/health/domain"
)

// Service defines the interface for health business logic.
type Service interface {
	Check(ctx context.Context) domain.HealthResponse
}

type healthService struct {
	version string
	db      *database.Database
}

// NewService constructs a new health service.
func NewService(version string, db *database.Database) Service {
	return &healthService{
		version: version,
		db:      db,
	}
}

// Check checks system status including database connectivity.
func (s *healthService) Check(ctx context.Context) domain.HealthResponse {
	dbStatus := "disconnected"
	if s.db != nil && s.db.Ping(ctx) == nil {
		dbStatus = "connected"
	}

	return domain.HealthResponse{
		Status:   "ok",
		Version:  s.version,
		Database: dbStatus,
	}
}
