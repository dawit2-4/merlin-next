package http

import (
	"log"

	adminDelivery "github.com/adadiko-org/NEXT/backend/internal/api/http/admin"
	authDelivery "github.com/adadiko-org/NEXT/backend/internal/api/http/auth"
	healthDelivery "github.com/adadiko-org/NEXT/backend/internal/api/http/health"
	instDelivery "github.com/adadiko-org/NEXT/backend/internal/api/http/institution"
	notifDelivery "github.com/adadiko-org/NEXT/backend/internal/api/http/notification"
	"github.com/adadiko-org/NEXT/backend/internal/config"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/database"
	emailInfra "github.com/adadiko-org/NEXT/backend/internal/infrastructure/email"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/middleware"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/security"
	adminRepo "github.com/adadiko-org/NEXT/backend/internal/modules/admin/repository"
	adminService "github.com/adadiko-org/NEXT/backend/internal/modules/admin/service"
	authRepo "github.com/adadiko-org/NEXT/backend/internal/modules/auth/repository"
	authService "github.com/adadiko-org/NEXT/backend/internal/modules/auth/service"
	courseHandler "github.com/adadiko-org/NEXT/backend/internal/modules/course"
	courseRepo "github.com/adadiko-org/NEXT/backend/internal/modules/course/repository"
	courseService "github.com/adadiko-org/NEXT/backend/internal/modules/course/service"
	"github.com/adadiko-org/NEXT/backend/internal/modules/course/storage"
	healthService "github.com/adadiko-org/NEXT/backend/internal/modules/health/service"
	instRepo "github.com/adadiko-org/NEXT/backend/internal/modules/institution/repository"
	instService "github.com/adadiko-org/NEXT/backend/internal/modules/institution/service"
	notifRepo "github.com/adadiko-org/NEXT/backend/internal/modules/notification/repository"
	notifService "github.com/adadiko-org/NEXT/backend/internal/modules/notification/service"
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

	// Static files serving for public uploads only (private uploads require authentication)
	router.Static("/uploads", "./uploads/public")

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

		// Authenticated modules are only initialized when the database is available.
		if db != nil && db.DB != nil {
			mailer := emailInfra.NewMailer(cfg.SMTP)
			aRepo := authRepo.NewGormAuthRepository(db.DB)
			aSvc := authService.NewService(aRepo, aRepo, jwtManager, mailer)
			aHandler := authDelivery.NewHandler(aSvc, jwtManager)
			aHandler.RegisterRoutes(apiV1)

			// Admin module delivery strictly protected by Authenticate and RequireAdmin.
			admRepo := adminRepo.NewGormAdminRepository(db.DB)
			admSvc := adminService.NewAdminService(admRepo)
			admHandler := adminDelivery.NewHandler(admSvc)

			adminGroup := apiV1.Group("")
			adminGroup.Use(middleware.Authenticate(jwtManager))
			adminGroup.Use(middleware.RequireAdmin(db.DB))
			admHandler.RegisterRoutes(adminGroup)

			// Notification module delivery protected by Authenticate.
			notifR := notifRepo.NewGormNotificationRepository(db.DB)
			notifSvc := notifService.NewService(notifR)
			notifHandler := notifDelivery.NewHandler(notifSvc)

			notifGroup := apiV1.Group("")
			notifGroup.Use(middleware.Authenticate(jwtManager))
			notifHandler.RegisterRoutes(notifGroup)

			// Institution module delivery protected by Authenticate.
			iRepo := instRepo.NewGormInstitutionRepository(db.DB)
			iSvc := instService.NewService(iRepo, notifR)
			iSvc.SetMailer(mailer)
			iSvc.SetUserRepo(aRepo)
			iSvc.SetProfileRepo(aRepo)
			iSvc.SetAppURL(cfg.App.AppURL)

			iHandler := instDelivery.NewHandler(iSvc)
			iHandler.RegisterPublicRoutes(apiV1)

			instGroup := apiV1.Group("")
			instGroup.Use(middleware.Authenticate(jwtManager))
			iHandler.RegisterRoutes(instGroup)
			iHandler.RegisterAdminRoutes(adminGroup)

			// Course module delivery.
			cRepo := courseRepo.NewGormCourseRepository(db.DB)
			notifRepo := notifRepo.NewGormNotificationRepository(db.DB)
			// P2: object store from env-only config (fail fast on bad S3 config).
			cStore, err := storage.NewStore(cfg.Storage)
			if err != nil {
				log.Fatalf("Object storage configuration failed: %v", err)
			}
			cSvc := courseService.NewServiceWithStorage(cRepo, cStore, notifRepo)
			cHandler := courseHandler.NewHandler(cSvc)
			if cfg.Storage.Driver == "s3" {
				cHandler.EnableStoreFallback()
			}

			// Institution course review endpoints (protected by Authenticate)
			institutionCourseReviewGroup := instGroup.Group("/institutions/:institution_id/courses")
			institutionCourseReviewGroup.GET("/pending-review", cHandler.ListInstitutionPendingReviewCourses)
			institutionCourseReviewGroup.POST("/:id/approve", cHandler.ApproveCourseByInstitution)
			institutionCourseReviewGroup.POST("/:id/request-revisions", cHandler.RequestCourseRevisionsByInstitution)
			institutionCourseReviewGroup.POST("/:id/reject", cHandler.RejectCourseByInstitution)

			coursePublic := apiV1.Group("/courses")
			coursePublic.Use(middleware.AuthenticateOptional(jwtManager))
			coursePublic.GET("", cHandler.ListCourses)
			coursePublic.GET("/categories", cHandler.ListAllCategories)
			coursePublic.GET("/:id", cHandler.GetCourse)
			// Cover image: published covers are public marketing images;
			// unpublished covers are restricted by the service to the
			// course-inspection audience (AuthenticateOptional supplies
			// the identity when a token is present).
			coursePublic.GET("/:id/cover", cHandler.GetCourseCover)
			coursePublic.GET("/:id/modules", cHandler.ListCourseModules)
			coursePublic.GET("/:id/modules/:moduleId/lessons", cHandler.ListLessons)
			coursePublic.GET("/:id/reviews", cHandler.ListCourseReviews)
			coursePublic.GET("/:id/materials", cHandler.ListCourseMaterials)
			coursePublic.GET("/:id/categories", cHandler.ListCourseCategories)
			coursePublic.GET("/:id/modules/:moduleId/lessons/:lessonId/materials", cHandler.ListLessonMaterials)

			courseAuth := apiV1.Group("/courses")
			courseAuth.Use(middleware.Authenticate(jwtManager))
			courseAuth.POST("", cHandler.CreateCourse)
			courseAuth.PUT("/:id", cHandler.UpdateCourse)
			courseAuth.DELETE("/:id", cHandler.DeleteCourse)
			courseAuth.POST("/:id/archive", cHandler.ArchiveCourse)
			courseAuth.POST("/:id/withdraw", cHandler.WithdrawCourse)
			courseAuth.GET("/:id/review-history", cHandler.ListCourseReviewHistory)
			// Enrolled learners roster (course owner / institution
			// representative only; enforced in the service).
			courseAuth.GET("/:id/students", cHandler.ListCourseStudents)
			// The signed-in learner's own reviews (My Reviews page).
			courseAuth.GET("/my-reviews", cHandler.ListMyReviews)
			courseAuth.POST("/:id/submit-review", cHandler.SubmitCourseForReview)
			courseAuth.POST("/:id/submit-institution-review", cHandler.SubmitCourseForInstitutionReview)
			courseAuth.POST("/:id/modules", cHandler.CreateCourseModule)
			courseAuth.PUT("/:id/modules/:moduleId", cHandler.UpdateCourseModule)
			courseAuth.DELETE("/:id/modules/:moduleId", cHandler.DeleteCourseModule)
			courseAuth.POST("/:id/modules/:moduleId/lessons", cHandler.CreateLesson)
			courseAuth.PUT("/:id/modules/:moduleId/lessons/:lessonId", cHandler.UpdateLesson)
			courseAuth.DELETE("/:id/modules/:moduleId/lessons/:lessonId", cHandler.DeleteLesson)
			courseAuth.GET("/:id/modules/:moduleId/lessons/:lessonId", cHandler.GetLesson)
			courseAuth.POST("/:id/enroll", cHandler.EnrollInCourse)
			courseAuth.POST("/:id/reviews", cHandler.CreateReview)
			courseAuth.PUT("/:id/reviews/:reviewId", cHandler.UpdateReview)
			// Compatibility route: the frontend updateReview service sends
			// PUT /courses/reviews/:reviewId, and UpdateReview only needs reviewId.
			courseAuth.PUT("/reviews/:reviewId", cHandler.UpdateReview)
			courseAuth.POST("/:id/materials", cHandler.CreateCourseMaterial)
			courseAuth.DELETE("/:id/materials/:materialId", cHandler.DeleteCourseMaterial)
			courseAuth.POST("/:id/materials/upload", cHandler.UploadCourseMaterialFile)
			courseAuth.POST("/:id/cover", cHandler.UploadCourseCover)
			courseAuth.GET("/:id/versions", cHandler.ListCourseVersions)
			courseAuth.GET("/:id/versions/:versionId", cHandler.GetCourseVersion)
			courseAuth.POST("/:id/versions", cHandler.CreateNewDraftVersion)
			courseAuth.POST("/:id/modules/:moduleId/lessons/:lessonId/materials", cHandler.CreateLessonMaterial)
			courseAuth.DELETE("/:id/modules/:moduleId/lessons/:lessonId/materials/:materialId", cHandler.DeleteLessonMaterial)
			courseAuth.POST("/:id/modules/:moduleId/lessons/:lessonId/materials/upload", cHandler.UploadLessonMaterialFile)

			// Private file serving (authenticated, with course access control)
			courseAuth.GET("/uploads/private/*filepath", cHandler.ServePrivateFile)

			// Admin course review endpoints (protected by Authenticate + RequireAdmin).
			// NOTE: these must live under /admin/courses — the frontend
			// (courseService listPendingReviewCourses / approveCourse /
			// requestCourseRevisions / rejectCourse / entitlements) and the
			// Swagger @Router annotations all call /admin/courses/*. The
			// previous registration under /courses left /admin/courses/*
			// unregistered, so Gin answered those calls with plain-text
			// "404 page not found" and the frontend reported "Failed to
			// parse response from server" with an empty admin queue.
			courseAdmin := adminGroup.Group("/admin/courses")
			courseAdmin.GET("/pending-review", cHandler.ListPendingReviewCourses)
			courseAdmin.POST("/:id/approve", cHandler.ApproveCourse)
			courseAdmin.POST("/:id/request-revisions", cHandler.RequestCourseRevisions)
			courseAdmin.POST("/:id/reject", cHandler.RejectCourse)
			courseAdmin.GET("/duplicate-enrollments", cHandler.ListDuplicateActiveEnrollments)
			courseAdmin.POST("/storage/cleanup", cHandler.CleanupOrphanUploads)

			// Admin course entitlement endpoints (protected by Authenticate + RequireAdmin)
			courseAdmin.POST("/:id/entitlements", cHandler.GrantEntitlement)
			courseAdmin.DELETE("/:id/entitlements/:learnerId", cHandler.RevokeEntitlement)
			courseAdmin.GET("/:id/entitlements", cHandler.ListEntitlements)
			courseAdmin.GET("/:id/entitlements/:learnerId", cHandler.GetEntitlement)

			// Enrollment module delivery (authenticated).
			enrollmentAuth := apiV1.Group("/enrollments")
			enrollmentAuth.Use(middleware.Authenticate(jwtManager))
			enrollmentAuth.GET("", cHandler.ListEnrollments)
			// Learner progress summary (My Progress page): own
			// enrollments with course titles and lesson counts.
			enrollmentAuth.GET("/progress", cHandler.ListEnrollmentProgress)
			enrollmentAuth.GET("/:enrollmentId", cHandler.GetEnrollment)
			enrollmentAuth.POST("/:enrollmentId/lessons/:lessonId/progress", cHandler.UpdateLessonProgress)
			enrollmentAuth.GET("/:enrollmentId/lessons/:lessonId/progress", cHandler.GetLessonProgress)
			enrollmentAuth.POST("/:enrollmentId/certificate", cHandler.IssueCertificate)
			enrollmentAuth.GET("/:enrollmentId/certificate", cHandler.GetCertificate)
			enrollmentAuth.POST("/:enrollmentId/withdraw", cHandler.WithdrawEnrollment)
		}
	}

	return router
}
