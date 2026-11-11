# Backend (Go + Gin + GORM)

A modular, production-ready Go backend built with **Gin** web framework, **GORM** ORM, Swagger API documentation, and strict **Clean Architecture** boundaries.

## Architecture & Principles

- **API Delivery Layer (`internal/api/`)**:
  - `http/`: Protocol/transport adapters organized per module (`auth`, `health`):
    - `router.go`: Central Gin router mounting middlewares and module delivery routes.
    - `auth/`: HTTP controllers, request binding/validation DTOs, and Swagger annotations.
    - `health/`: HTTP health check controllers.
- **Domain Modules (`internal/modules/`)**:
  - Each module follows Clean Architecture with dedicated subfolders:
    - `domain/`: Pure business entities, GORM tags, domain-specific errors, and repository interfaces.
    - `repository/`: Data persistence implementations (GORM) fulfilling domain interfaces.
    - `service/`: Use-case business logic, domain invariant enforcement, and password encryption.
- **Infrastructure (`internal/infrastructure/`)**:
  - `database/`: GORM PostgreSQL connection setup, connection pooling, and lifecycle.
  - `middleware/`: CORS, Panic Recovery, and HTTP interceptors.
  - `response/`: Standardized JSON API response envelope.
- **Configuration (`internal/config/`)**:
  - Centralized, type-safe config loader with `.env` support via `godotenv`.
- **Database & Migrations (`db/`)**:
  - Database schema migrations under `db/migrations/` (includes PostgreSQL constraint triggers).
- **API Documentation (`docs/`)**:
  - Auto-generated OpenAPI / Swagger documentation served interactively via Gin at `/swagger/index.html`.

## Project Structure

```text
backend/
├── cmd/
│   └── server/
│       └── main.go                         # Application entrypoint & graceful shutdown lifecycle
├── db/                                     # Database assets & migrations
│   ├── migrations/
│   │   ├── 000001_init_schema.up.sql
│   │   ├── 000001_init_schema.down.sql
│   │   ├── 000002_create_auth_and_profiles.up.sql
│   │   └── 000002_create_auth_and_profiles.down.sql
│   └── README.md
├── docs/                                   # Auto-generated Swagger documentation
│   ├── docs.go
│   ├── swagger.json
│   └── swagger.yaml
├── internal/                               # Private application code
│   ├── api/                                # Transport / Delivery Layer
│   │   └── http/                           # HTTP Transport
│   │       ├── router.go                   # Central HTTP router & route mounting
│   │       ├── auth/                       # Auth module HTTP delivery
│   │       │   ├── dto.go                  # Request & response validation DTOs
│   │       │   └── handler.go              # Gin HTTP handlers with Swagger annotations
│   │       └── health/                     # Health module HTTP delivery
│   │           └── handler.go              # Gin HTTP handler
│   ├── config/                             # Environment & database configuration
│   ├── infrastructure/                     # Cross-cutting plumbing
│   │   ├── database/                       # GORM PostgreSQL setup and connection pool
│   │   ├── middleware/                     # CORS and recovery middlewares
│   │   └── response/                       # Standardized JSON response envelope
│   └── modules/                            # Core domain packages (Clean Architecture)
│       ├── auth/                           # Auth & Profiles domain module
│       │   ├── domain/                     # Entities, domain errors, & repository interfaces
│       │   │   ├── model.go                # User, LearnerProfile, EducatorProfile, ParentProfile, LearnerParent
│       │   │   ├── errors.go               # Domain errors (e.g. ErrMaxParentsReached)
│       │   │   └── repository.go           # UserRepository & ProfileRepository interfaces
│       │   ├── repository/                 # Data access layer
│       │   │   └── gorm_repository.go     # GORM repository implementation
│       │   └── service/                    # Business use-cases
│       │       ├── service.go              # Business logic & invariant enforcement
│       │       └── service_test.go         # Domain & service unit tests
│       └── health/                         # Health domain module
│           ├── domain/
│           │   └── model.go
│           └── service/
│               └── service.go
├── .env.example
├── .env
├── .gitignore
├── go.mod                                  # github.com/adadiko-org/NEXT/backend
├── go.sum
└── README.md
```

## Running the Server & Tests

### Database Setup & Migrations
On startup, the application connects to PostgreSQL, automatically executes all pending migrations from `db/migrations/`, and seeds foundational platform roles, permissions, and the initial administrator account.

To initialize or migrate the database without starting the HTTP server:
```bash
go run cmd/server/main.go -migrate-only
```

To run all database seeders:
```bash
go run cmd/server/main.go -seed-only
```

To run a specific seeder by name or alias via the Seeder Registry:
```bash
# Seed only system roles and permissions
go run cmd/server/main.go -seed=system_roles_and_permissions
# or using aliases:
go run cmd/server/main.go -seed=roles

# Seed only initial platform administrator
go run cmd/server/main.go -seed=initial_administrator
# or using aliases:
go run cmd/server/main.go -seed=admin
```

### Initial Administrator Credentials
In development mode (`APP_ENV=development`), the application seeds an administrator account if not present:
- **Email**: `admin@adadiko.com` (configurable via `INITIAL_ADMIN_EMAIL`)
- **Password**: `Admin@2026!` (configurable via `INITIAL_ADMIN_PASSWORD`)

> [!IMPORTANT]
> In production (`APP_ENV=production`), `INITIAL_ADMIN_PASSWORD` must be explicitly configured to a secure password. The server will refuse to start if left blank or set to the development default.

Run all unit & integration tests:
```bash
go test -v ./...
```

Run locally:
```bash
go run cmd/server/main.go
```

Access Swagger UI:
- Navigate to: `http://localhost:8080/swagger/index.html`

To regenerate Swagger documentation:
```bash
swag init -g cmd/server/main.go -o docs
```

## Development Mail Server (Mailpit)

For environments without a configured external SMTP mail server, a Docker Compose configuration is provided to run Mailpit locally:

```bash
# Start Mailpit in the background
docker compose up -d
```

- **SMTP Host & Port**: `localhost:1025` (matches default `SMTP_HOST` and `SMTP_PORT` in `.env`)
- **Web UI & Inbox**: [http://localhost:8025](http://localhost:8025) (inspect emails, tokens, and 6-digit verification codes)

To stop the mail server:
```bash
docker compose down
```

