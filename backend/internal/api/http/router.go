package http

import (
	adminDelivery "github.com/adadiko-org/NEXT/backend/internal/api/http/admin"
	authDelivery "github.com/adadiko-org/NEXT/backend/internal/api/http/auth"
	healthDelivery "github.com/adadiko-org/NEXT/backend/internal/api/http/health"
	"github.com/adadiko-org/NEXT/backend/internal/config"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/database"
	emailInfra "github.com/adadiko-org/NEXT/backend/internal/infrastructure/email"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/middleware"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/security"
	adminRepo "github.com/adadiko-org/NEXT/backend/internal/modules/admin/repository"
	adminService "github.com/adadiko-org/NEXT/backend/internal/modules/admin/service"
	authRepo "github.com/adadiko-org/NEXT/backend/internal/modules/auth/repository"
	authService "github.com/adadiko-org/NEXT/backend/internal/modules/auth/service"
	healthService "github.com/adadiko-org/NEXT/backend/internal/modules/health/service"
	"github.com/gin-gonic/gin"

	_ "github.com/adadiko-org/NEXT/backend/docs"
	swaggerFiles "github.com/swaggo/files"
	ginSwagger "github.com/swaggo/gin-swagger"
)

// NewRouter initializes middlewares and mounts module delivery handlers.
func NewRouter(cfg *config.Config, db *database.Database) *gin.Engine {
	if cfg.App.Env == "production" {
		gin.SetMode(gin.ReleaseMode)
	} else {
		gin.SetMode(gin.DebugMode)
	}

	router := gin.New()
	router.Use(gin.Logger())
	router.Use(middleware.Recovery())
	router.Use(middleware.CORS())

	// Static files serving for uploaded documents
	router.Static("/uploads", "./uploads")

	// Initialize JWT manager
	jwtManager := security.NewJWTManager(cfg.JWT.Secret, cfg.JWT.Expiration)

	// Swagger documentation route
	router.GET("/swagger/*any", ginSwagger.WrapHandler(swaggerFiles.Handler))

	// API version group
	apiV1 := router.Group("/api/v1")
	{
		// Health module delivery
		hService := healthService.NewService("1.0.0", db)
		hHandler := healthDelivery.NewHandler(hService)
		hHandler.RegisterRoutes(apiV1)

		// Auth module delivery
		if db != nil && db.DB != nil {
			mailer := emailInfra.NewMailer(cfg.SMTP)
			aRepo := authRepo.NewGormAuthRepository(db.DB)
			aSvc := authService.NewService(aRepo, aRepo, jwtManager, mailer)
			aHandler := authDelivery.NewHandler(aSvc)
			aHandler.RegisterRoutes(apiV1)

			// Admin module delivery strictly protected by Authenticate and RequireAdmin
			admRepo := adminRepo.NewGormAdminRepository(db.DB)
			admSvc := adminService.NewAdminService(admRepo)
			admHandler := adminDelivery.NewHandler(admSvc)

			adminGroup := apiV1.Group("")
			adminGroup.Use(middleware.Authenticate(jwtManager))
			adminGroup.Use(middleware.RequireAdmin(db.DB))
			admHandler.RegisterRoutes(adminGroup)
		}
	}

	return router
}
