package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	apiHttp "github.com/adadiko-org/NEXT/backend/internal/api/http"
	"github.com/adadiko-org/NEXT/backend/internal/config"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/database"
)

// @title           Adadiko Backend API
// @version         1.0
// @description     Modular Go Backend with Clean Delivery & Domain Separation.
// @host            localhost:8080
// @BasePath        /api/v1
// @securityDefinitions.apikey BearerAuth
// @in              header
// @name            Authorization
// @description     Type "Bearer" followed by a space and JWT token.
func main() {
	migrateOnly := flag.Bool("migrate-only", false, "Run pending database migrations and exit")
	seedOnly := flag.Bool("seed-only", false, "Run database seeder and exit")
	flag.Parse()

	// 1. Load and validate configuration
	cfg := config.Load()
	if err := cfg.Validate(); err != nil {
		log.Fatalf("Configuration validation failed: %v", err)
	}

	// 2. Connect to database
	db, err := database.Connect(cfg)
	if err != nil {
		log.Fatalf("Database connection failed: %v", err)
	}
	defer func() {
		if err := db.Close(); err != nil {
			log.Printf("Error closing database connection: %v", err)
		}
	}()

	// 3. Execute pending migrations
	log.Println("Checking and executing pending database migrations...")
	if err := database.Migrate(db, cfg); err != nil {
		log.Fatalf("Database migration failed: %v", err)
	}

	if *migrateOnly {
		log.Println("Migration completed successfully (-migrate-only flag specified). Exiting.")
		return
	}

	// 4 & 5. Seed system data (platform roles, permissions) and initial administrator
	log.Println("Seeding system data and verifying initial administrator...")
	if err := database.SeedSystemDataAndAdmin(db, cfg); err != nil {
		log.Fatalf("Database seeding failed: %v", err)
	}

	if *seedOnly {
		log.Println("Seeding completed successfully (-seed-only flag specified). Exiting.")
		return
	}

	// 6. Initialize HTTP delivery layer and start HTTP server
	router := apiHttp.NewRouter(cfg, db)

	serverAddr := fmt.Sprintf("%s:%s", cfg.App.Host, cfg.App.Port)
	srv := &http.Server{
		Addr:         serverAddr,
		Handler:      router,
		ReadTimeout:  10 * time.Second,
		WriteTimeout: 10 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	// Start server in background goroutine
	go func() {
		log.Printf("Server running in %s mode on http://%s", cfg.App.Env, serverAddr)
		log.Printf("Swagger documentation available at http://%s/swagger/index.html", serverAddr)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("Server failed to listen: %v\n", err)
		}
	}()

	// Graceful shutdown on SIGINT or SIGTERM
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	log.Println("Shutting down server gracefully...")

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Fatalf("Server forced to shutdown: %v", err)
	}

	log.Println("Server exiting successfully.")
}
