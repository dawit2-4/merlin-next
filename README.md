# AdadiNEXT Learning Platform

[![Go Version](https://img.shields.io/badge/Go-1.22+-00ADD8?style=flat&logo=go)](https://golang.org)
[![Next.js](https://img.shields.io/badge/Next.js-14.2-black?style=flat&logo=next.js)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat&logo=typescript)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=flat&logo=tailwind-css)](https://tailwindcss.com)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14+-336791?style=flat&logo=postgresql)](https://www.postgresql.org)
[![Gin Framework](https://img.shields.io/badge/Gin-v1.12-008ECF?style=flat&logo=gin)](https://gin-gonic.com)
[![Swagger](https://img.shields.io/badge/Swagger-OpenAPI_2.0-85EA2D?style=flat&logo=swagger)](https://swagger.io)

**AdadiNEXT** is an enterprise-ready, personalized digital learning ecosystem designed to connect learners, parents, educators, and institutions into a unified educational platform. Built with a decoupled architecture—a Go/Gin micro-service backend utilizing Clean Architecture and a modular Next.js App Router frontend—AdadiNEXT supports flexible multi-role user accounts, grade-level verification workflows, parent-learner linking constraints, and administrative governance.

---

## Table of Contents

- [1. Project Overview](#1-project-overview)
- [2. Key Features](#2-key-features)
- [3. Technology Stack](#3-technology-stack)
- [4. Project Architecture](#4-project-architecture)
- [5. Project Structure](#5-project-structure)
- [6. Prerequisites](#6-prerequisites)
- [7. Getting Started](#7-getting-started)
- [8. Environment Configuration](#8-environment-configuration)
- [9. Running the Application](#9-running-the-application)
- [10. Database Setup and Migrations](#10-database-setup-and-migrations)
- [11. API Documentation](#11-api-documentation)
- [12. Testing](#12-testing)
- [13. Build and Production Deployment](#13-build-and-production-deployment)
- [14. Development Guidelines](#14-development-guidelines)
- [15. Troubleshooting](#15-troubleshooting)

---

## 1. Project Overview

Modern educational platforms frequently silo students, teachers, and guardians into separate applications with fragmented data. AdadiNEXT resolves this fragmentation by establishing:

1. **A Single Unified Identity**: A user registers once with an email and password and can dynamically attach any combination of profiles (**Learner**, **Educator**, and **Parent**) to that single credential.
2. **Academic Verification & Governance**: Student access to restricted curricula can be verified via official school document uploads, queued for administrative review, and approved or rejected with audit trails.
3. **Structured Parental Supervision**: Guardians can link their accounts to multiple learners, while the platform strictly enforces database constraints limiting each learner to at most two primary parents/guardians.
4. **Administrative Console**: Dedicated administrative portal for user lifecycle management, role-based access control (RBAC), verification processing, and account lockout remediation.

---

## 2. Key Features

### 👤 Multi-Profile Account System
- **Unified Identity**: One master user account can hold a `LearnerProfile`, an `EducatorProfile`, and a `ParentProfile` concurrently.
- **Dynamic Profile Switching**: Users toggle seamlessly between active dashboard views without re-authenticating.
- **Onboarding Wizards**: Step-by-step profile creation with grade levels, date of birth, bio, qualifications, and verification documents.

### 🛡️ Student Verification & Document Uploads
- **Document Submissions**: Students/guardians upload official documentation (PDFs, images) to support grade-level verification.
- **Static Asset Serving**: Uploaded documents are securely stored in the backend and made available for review.
- **Admin Approvals & Rejections**: Administrators review pending submissions, examine credentials, and approve or reject with custom notes.

### 👨‍👧 Parent-Learner Association
- **2-to-Many Linking**: Parents can link and monitor an unlimited number of learners.
- **PostgreSQL Invariant Trigger**: Database-level triggers and business domain validations enforce that no learner profile may be linked to more than 2 parents/guardians.

### 🔐 Security & Identity Protection
- **Password Complexity Validation**: Enforces minimum 8 characters, uppercase, lowercase, numbers, and special symbols.
- **Brute-Force Protection & Lockout**: Failed login attempts are tracked per account. Accounts are locked for 15 minutes after 5 consecutive failures, with an API endpoint to query lockout status and countdowns.
- **Email Verification**: 6-digit verification codes and cryptographic tokens with a 24-hour expiration window.
- **JWT Authentication**: Stateless Bearer tokens with configurable expiration and claims verification.

### 🛠️ Role-Based Access Control (RBAC) & Administration
- **Admin Dashboard**: System-wide analytics (active users, pending verifications, locked accounts, profile distribution).
- **User Management**: Search, filter by role/profile/status, toggle user activation, and reset locked states.
- **Role & Permission Matrix**: Manage system and custom roles, grant or revoke granular permissions, and inspect user privileges.

---

## 3. Technology Stack

### Backend
- **Language**: [Go](https://golang.org) (v1.22+)
- **HTTP Web Framework**: [Gin Web Framework](https://github.com/gin-gonic/gin) (v1.12.0)
- **Object-Relational Mapping (ORM)**: [GORM](https://gorm.io) (v1.31.2) with PostgreSQL driver
- **Authentication**: [golang-jwt/jwt/v5](https://github.com/golang-jwt/jwt) and [golang.org/x/crypto/bcrypt](https://pkg.go.dev/golang.org/x/crypto/bcrypt)
- **API Documentation**: [Swaggo](https://github.com/swaggo/swag) (OpenAPI 2.0 / Swagger UI)
- **Environment Management**: [godotenv](https://github.com/joho/godotenv)
- **UUID Generation**: [google/uuid](https://github.com/google/uuid)

### Frontend
- **Framework**: [Next.js](https://nextjs.org) 14 (App Router)
- **Library**: [React](https://react.dev) 18
- **Language**: [TypeScript](https://www.typescriptlang.org) 5
- **Styling**: [Tailwind CSS](https://tailwindcss.com) 3.4 with custom brand design system
- **Icons**: [Lucide React](https://lucide.dev)
- **State Management**: React Context API (`AuthContext`)
- **HTTP Client**: Native Fetch API / REST client

### Database & Storage
- **Database**: [PostgreSQL](https://www.postgresql.org) 14+
- **Extensions**: `pgcrypto`, `uuid-ossp`
- **File Storage**: Local backend static storage (`backend/uploads/`)

---

## 4. Project Architecture

The platform follows a decoupled client-server architecture with strict separation of concerns.

```mermaid
flowchart TD
    subgraph Client ["Frontend (Next.js 14 App Router)"]
        UI["Landing & Marketing Pages"]
        AuthUI["(auth) Route Group\nLogin | Register | Verify"]
        DashUI["(dashboard) Route Group\nStudent | Educator | Parent"]
        AdminUI["Admin Portal\nUser Ops | Verification | RBAC"]
        Store["AuthContext & Services Layer"]
    end

    subgraph Server ["Backend (Go + Gin + GORM)"]
        Router["HTTP Router & Middleware\nCORS | JWT Authenticate | RequireAdmin"]
        
        subgraph Delivery ["API Delivery Layer"]
            HHealth["Health Handler"]
            HAuth["Auth & Profiles Handler"]
            HAdmin["Admin Management Handler"]
        end

        subgraph Modules ["Domain Business Logic (Clean Architecture)"]
            SHealth["Health Service"]
            SAuth["Auth & Profiles Service"]
            SAdmin["Admin Service"]
        end

        subgraph Infra ["Infrastructure Layer"]
            GormRepo["GORM Repositories"]
            Mailer["SMTP / Dev Logger Mailer"]
            Static["Static File Server (/uploads)"]
        end
    end

    subgraph Storage ["Persistence Layer"]
        PG[("PostgreSQL Database\nTables, Indexes & Triggers")]
        FS[("File System Storage\nbackend/uploads/documents/")]
    end

    UI --> Store
    AuthUI --> Store
    DashUI --> Store
    AdminUI --> Store
    Store -- "JSON over HTTP / REST API" --> Router

    Router --> Delivery
    Delivery --> Modules
    Modules --> Infra
    GormRepo --> PG
    Static --> FS
    Mailer -. "Dispatch email" .-> UserInbox["User Email / Logs"]
```

### Backend Clean Architecture Principles
- **Delivery Layer (`backend/internal/api/http/`)**: Handles transport concerns, route definitions, parameter binding, input validation, and HTTP responses.
- **Domain Modules (`backend/internal/modules/`)**: Self-contained business domains (`auth`, `admin`, `health`). Entities and use-case services contain no HTTP/Gin dependencies.
- **Infrastructure Layer (`backend/internal/infrastructure/`)**: Implements database adapters, connection pooling, security helpers (JWT, bcrypt), email dispatchers, and middleware.

### Frontend Modular Architecture
- **Route Groups (`(auth)`, `(dashboard)`)**: Organize pages cleanly without altering the browser URL paths.
- **Feature Modules (`src/features/`)**: High-cohesion domain modules (`auth`, `admin`, `dashboard`, `onboarding`, `landing`) owning their components, types, and services.
- **Shared Primitives (`src/components/ui/`, `src/components/layout/`)**: Reusable UI elements independent of specific domain logic.

---

## 5. Project Structure

```text
Adadiko_NEXT/
├── README.md                               # Root project documentation
├── backend/                                # Go backend service
│   ├── cmd/
│   │   └── server/
│   │       └── main.go                     # Entry point & graceful shutdown lifecycle
│   ├── db/
│   │   ├── migrations/                     # Numbered PostgreSQL migration files
│   │   │   ├── 000001_init_schema.up.sql
│   │   │   ├── 000002_create_auth_and_profiles.up.sql
│   │   │   ├── 000003_email_verification_enhancement.up.sql
│   │   │   ├── 000004_student_verification_document.up.sql
│   │   │   └── 000005_drop_user_permissions.up.sql
│   │   └── README.md                       # Database migration notes
│   ├── docs/                               # Auto-generated Swagger documentation
│   │   ├── docs.go
│   │   ├── swagger.json
│   │   └── swagger.yaml
│   ├── internal/
│   │   ├── api/                            # Delivery layer (HTTP routing & handlers)
│   │   │   └── http/
│   │   │       ├── router.go               # Central route mounting
│   │   │       ├── admin/                  # Admin endpoints
│   │   │       ├── auth/                   # Authentication & profile endpoints
│   │   │       └── health/                 # Health check endpoints
│   │   ├── config/                         # Typed environment configuration loader
│   │   ├── infrastructure/                 # Database, email, middleware & security
│   │   │   ├── database/                   # GORM connection & pool management
│   │   │   ├── email/                      # SMTP verification mailer
│   │   │   ├── middleware/                 # CORS, JWT auth, admin authorization
│   │   │   ├── response/                   # Standardized JSON response envelope
│   │   │   └── security/                   # JWT manager & cryptographic tokens
│   │   └── modules/                        # Clean Architecture domain modules
│   │       ├── admin/                      # Admin analytics, user ops & RBAC
│   │       ├── auth/                       # Identity, credentials & profiles
│   │       └── health/                     # Service health check logic
│   ├── uploads/                            # Uploaded documents directory
│   ├── .env.example                        # Backend environment variable template
│   ├── go.mod                              # Go module definition
│   ├── go.sum                              # Go dependency checksums
│   └── README.md                           # Backend-specific documentation
│
└── frontend/                               # Next.js App Router frontend application
    ├── public/                             # Public static assets (images, icons, fonts)
    ├── src/
    │   ├── app/                            # App Router routes and pages
    │   │   ├── (auth)/                     # Auth route group (/login, /register, /verify-email)
    │   │   ├── (dashboard)/                # Dashboard route group (/dashboard/student, etc.)
    │   │   ├── admin/                      # Admin portal routes (/admin, /admin/login)
    │   │   ├── onboarding/                 # Onboarding flows & profile setup
    │   │   ├── select-profile/             # Profile selection screen
    │   │   ├── globals.css                 # Tailwind directives & design system tokens
    │   │   ├── layout.tsx                  # Root layout & context provider wrapping
    │   │   └── page.tsx                    # Landing page entry point
    │   ├── components/                     # Reusable UI primitives & layout elements
    │   │   ├── forms/                      # Form inputs and document upload controls
    │   │   ├── layout/                     # Navbars, footers, and app headers
    │   │   └── ui/                         # Generic buttons, badges, modals
    │   ├── config/                         # Frontend application configuration
    │   ├── constants/                      # Centralized route & storage constants
    │   ├── context/                        # React context definitions
    │   ├── features/                       # Modular domain-driven feature modules
    │   │   ├── admin/                      # Admin views, verification modals, RBAC
    │   │   ├── auth/                       # Authentication forms & session managers
    │   │   ├── dashboard/                  # Student, educator & parent dashboards
    │   │   ├── landing/                    # Marketing & curriculum landing sections
    │   │   └── onboarding/                 # Step-by-step profile creation wizards
    │   ├── hooks/                          # Shared React hooks
    │   ├── lib/                            # API client & third-party integrations
    │   ├── services/                       # Centralized API service methods
    │   ├── store/                          # Global state stores (AuthContext)
    │   ├── types/                          # Shared TypeScript domain interfaces
    │   └── utils/                          # Tailwind merge (cn) and formatting helpers
    ├── .env.example                        # Frontend environment variable template
    ├── next.config.mjs                     # Next.js configuration
    ├── package.json                        # Frontend dependencies & npm scripts
    ├── tailwind.config.ts                  # Tailwind configuration & theme extension
    ├── tsconfig.json                       # TypeScript compiler configuration
    └── README.md                           # Frontend-specific documentation
```

---

## 6. Prerequisites

Ensure the following runtimes and tools are installed before setting up the application:

| Tool | Minimum Version | Recommended Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Go** | 1.21 | 1.22+ | Backend compilation and execution |
| **Node.js** | 18.17.0 | 20.x LTS | Frontend Next.js build environment |
| **npm** | 9.x | 10.x+ | Node package management |
| **PostgreSQL** | 14.x | 15.x+ | Relational database persistence |
| **Git** | 2.x | Latest | Version control |

*Optional Development Utilities:*
- `swag` CLI (`go install github.com/swaggo/swag/cmd/swag@latest`) to regenerate Swagger API docs.
- `golang-migrate` CLI (`github.com/golang-migrate/migrate`) for running database migrations.
- Local SMTP server (e.g., Mailpit or MailHog) for inspecting verification emails.

---

## 7. Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/adadiko-org/NEXT.git Adadiko_NEXT
cd Adadiko_NEXT
```

### 2. Configure Backend Environment

```bash
cd backend
cp .env.example .env
# Edit .env with your PostgreSQL credentials
cd ..
```

### 3. Configure Frontend Environment

```bash
cd frontend
cp .env.example .env.local
cd ..
```

### 4. Install Dependencies

```bash
# Install Go backend dependencies
cd backend
go mod download

# Install Frontend dependencies
cd ../frontend
npm install
cd ..
```

---

## 8. Environment Configuration

### Backend Environment Variables (`backend/.env`)

| Variable | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | `string` | `8080` | Port on which the Gin HTTP server listens |
| `APP_ENV` | `string` | `development` | Environment mode (`development` or `production`) |
| `APP_URL` | `string` | `http://localhost:3000` | Public URL of the frontend client |
| `DB_HOST` | `string` | `localhost` | PostgreSQL server hostname or IP address |
| `DB_PORT` | `string` | `5432` | PostgreSQL server port |
| `DB_USER` | `string` | `postgres` | PostgreSQL username |
| `DB_PASSWORD` | `string` | `postgres` | PostgreSQL password |
| `DB_NAME` | `string` | `adadiko_db` | PostgreSQL database name |
| `DB_SSLMODE` | `string` | `disable` | SSL mode (`disable`, `require`, `verify-full`) |
| `DB_MAX_OPEN_CONNS` | `int` | `25` | Maximum number of open database connections |
| `DB_MAX_IDLE_CONNS` | `int` | `10` | Maximum number of idle pool connections |
| `DB_CONN_MAX_LIFETIME` | `duration` | `15m` | Maximum duration a connection may be reused |
| `JWT_SECRET` | `string` | *(Placeholder)* | Cryptographic key used to sign JWT tokens (min 32 chars) |
| `JWT_EXPIRATION` | `duration` | `24h` | Validity duration of issued JWT access tokens |
| `SMTP_HOST` | `string` | `localhost` | SMTP mail server hostname |
| `SMTP_PORT` | `string` | `1025` | SMTP mail server port |
| `SMTP_USER` | `string` | *(Empty)* | SMTP authentication username |
| `SMTP_PASS` | `string` | *(Empty)* | SMTP authentication password |
| `SMTP_FROM` | `string` | `AdadiNEXT Platform <noreply@adadinext.org>` | Sender address on verification emails |

> [!NOTE]
> In local development, if SMTP is not configured or fails to connect, the backend automatically logs the 6-digit verification code directly to standard output (`[EMAIL SUCCESS] Verification email sent to user@example.com (code: 123456)`).

### Frontend Environment Variables (`frontend/.env.local`)

| Variable | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | `string` | `http://localhost:8080/api/v1` | Base URL of the backend REST API |

---

## 9. Running the Application

The application requires running the backend server and frontend development server in parallel.

### Starting the Backend

From the repository root:

```bash
cd backend
go run cmd/server/main.go
```

The backend server boots on `http://localhost:8080`:
- **API Base**: `http://localhost:8080/api/v1`
- **Health Check**: `http://localhost:8080/api/v1/health`
- **Swagger UI**: `http://localhost:8080/swagger/index.html`

### Starting the Frontend

From another terminal:

```bash
cd frontend
npm run dev
```

The frontend client boots on `http://localhost:3000`:
- **Landing Page**: `http://localhost:3000`
- **User Sign In**: `http://localhost:3000/login`
- **Admin Sign In**: `http://localhost:3000/admin/login`
- **Profile Selection**: `http://localhost:3000/select-profile`

---

## 10. Database Setup and Migrations

### 1. Create the Database

Ensure PostgreSQL is running, then create the database:

```bash
createdb -U postgres adadiko_db
```

### 2. Run Database Migrations

Migration files are stored in [`backend/db/migrations/`](backend/db/migrations/).

#### Option A: Using `golang-migrate` CLI (Recommended)

```bash
cd backend
migrate -path db/migrations -database "postgres://postgres:postgres@localhost:5432/adadiko_db?sslmode=disable" up
```

#### Option B: Using `psql` Directly

```bash
cd backend
psql -U postgres -d adadiko_db -f db/migrations/000001_init_schema.up.sql
psql -U postgres -d adadiko_db -f db/migrations/000002_create_auth_and_profiles.up.sql
psql -U postgres -d adadiko_db -f db/migrations/000003_email_verification_enhancement.up.sql
psql -U postgres -d adadiko_db -f db/migrations/000004_student_verification_document.up.sql
```

### 3. Key Database Constraints & Triggers
- **Case-Insensitive Unique Emails**: `CREATE UNIQUE INDEX idx_users_email_lower ON users (LOWER(email)) WHERE deleted_at IS NULL;`
- **Learner-Parent Constraint**: Trigger `trg_check_learner_parents_limit` strictly blocks inserting more than 2 parents for a single learner in table `learner_parents`.
- **Soft Deletion**: All core entities support GORM `deleted_at` soft deletion.

---

## 11. API Documentation

### Interactive Swagger UI

OpenAPI documentation is auto-generated using Swaggo and served interactively at:
👉 **`http://localhost:8080/swagger/index.html`**

To regenerate documentation after modifying controller annotations:

```bash
cd backend
swag init -g cmd/server/main.go -o docs
```

### Standard JSON Response Envelope

All API endpoints return a predictable JSON payload:

```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": { ... },
  "error": null
}
```

### Core API Endpoints

#### Health Check
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | System status and database connectivity | No |

#### Authentication & User Identity
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Register a new user account | No |
| `POST` | `/api/v1/auth/login` | Login, check lockouts, receive JWT | No |
| `GET` | `/api/v1/auth/lockout-status` | Query account lockout remaining duration | No |
| `GET` | `/api/v1/auth/users/:id` | Get user identity and associated profiles | No |
| `POST` | `/api/v1/auth/verify-email` | Confirm email using 6-digit code | No |
| `POST` | `/api/v1/auth/resend-verification` | Request a new email verification code | No |

#### Profile Creation & Linking
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/uploads` | Upload student verification document | No |
| `POST` | `/api/v1/auth/profiles/learner/:userId` | Create student learner profile | No |
| `POST` | `/api/v1/auth/profiles/educator/:userId` | Create educator profile | No |
| `POST` | `/api/v1/auth/profiles/parent/:userId` | Create parent profile | No |
| `POST` | `/api/v1/auth/profiles/link-parent` | Link learner to parent (max 2 enforced) | No |

#### Administration & RBAC (Bearer Token + Admin Role Required)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/me` | Current admin identity | Bearer + Admin |
| `GET` | `/api/v1/admin/stats` | Platform metrics & aggregate counts | Bearer + Admin |
| `GET` | `/api/v1/admin/users` | List users with pagination and filters | Bearer + Admin |
| `GET` | `/api/v1/admin/users/:id` | Inspect user details, profiles, and roles | Bearer + Admin |
| `PUT` | `/api/v1/admin/users/:id/status` | Update user status and reset locked accounts | Bearer + Admin |
| `POST` | `/api/v1/admin/users/:id/role` | Assign role to user | Bearer + Admin |
| `POST` | `/api/v1/admin/users/:id/role/toggle` | Toggle user role assignment | Bearer + Admin |
| `POST` | `/api/v1/admin/users/:id/permissions` | Toggle custom user permission | Bearer + Admin |
| `GET` | `/api/v1/admin/verifications/students` | List student verification documents | Bearer + Admin |
| `POST` | `/api/v1/admin/verifications/students/:id/approve` | Approve student verification document | Bearer + Admin |
| `POST` | `/api/v1/admin/verifications/students/:id/reject` | Reject student verification document | Bearer + Admin |
| `GET` | `/api/v1/admin/roles` | List all platform roles and permissions | Bearer + Admin |
| `POST` | `/api/v1/admin/roles` | Create new custom role | Bearer + Admin |
| `PUT` | `/api/v1/admin/roles/:id` | Update role metadata and permissions | Bearer + Admin |
| `GET` | `/api/v1/admin/permissions` | List all platform permissions | Bearer + Admin |

---

## 12. Testing

### Backend Unit & Service Tests

The Go backend includes automated unit and service tests verifying password complexity, email format validations, login rate limiting, lockout countdowns, and the 2-parent maximum constraint.

Run all backend tests:

```bash
cd backend
go test -v ./...
```

Run tests with test coverage:

```bash
cd backend
go test -cover ./...
```

### Frontend Verification

Frontend quality is verified via TypeScript type checking and ESLint rules:

```bash
cd frontend

# 1. TypeScript static type verification
npx tsc --noEmit

# 2. ESLint code standard analysis
npm run lint
```

> [!NOTE]
> Frontend unit and integration test runners (e.g., Jest or Vitest) are currently planned for future implementation.

---

## 13. Build and Production Deployment

### Backend Production Binary Build

Compile an optimized, standalone binary with CGO disabled:

```bash
cd backend
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -ldflags="-s -w" -o bin/server cmd/server/main.go
```

To run the binary in production:

```bash
APP_ENV=production ./bin/server
```

### Frontend Production Build

Compile the Next.js production bundle:

```bash
cd frontend
npm run build
```

To start the Next.js production server:

```bash
npm run start
```

> [!CAUTION]
> Avoid running `npm run build` in the frontend directory while an active `npm run dev` server is running on the same machine. Doing so replaces the `.next/` cache with production hashes, which will cause the running dev server to return 404s for its development CSS and JS bundles.

---

## 14. Development Guidelines

1. **Clean Architecture Boundaries**:
   - Backend `domain/` packages must never import or depend on `infrastructure/` or `api/http/`.
   - Business use-cases must reside in `service/` packages and receive repository interfaces through constructor dependency injection.
2. **Frontend Modularization**:
   - Feature-specific UI, hooks, and services belong inside `src/features/<feature>/`.
   - Reusable UI elements belong in `src/components/ui/` or `src/components/layout/`.
   - All client-side storage keys and route paths should reference `src/constants/` to prevent magic strings.
3. **Database Schema Integrity**:
   - Never modify existing migration files that have already been executed in production. Always write new sequential migrations (`00000X_*.up.sql` and `00000X_*.down.sql`).
4. **Code Formatting & Linting**:
   - Format Go files using `gofmt -s -w .`.
   - Run `npm run lint` and `npx tsc --noEmit` before submitting frontend commits.

---

## 15. Troubleshooting

| Issue | Cause | Solution |
| :--- | :--- | :--- |
| **`failed to connect to database` on backend start** | PostgreSQL is stopped or `.env` credentials do not match | Verify PostgreSQL is running (`sudo systemctl status postgresql`) and check `DB_USER`, `DB_PASSWORD`, `DB_PORT`, and `DB_NAME` in `backend/.env`. |
| **Frontend displays unstyled raw HTML (404 on `layout.css`)** | `npm run build` was run concurrently with `npm run dev`, corrupting `.next/` cache | Stop the frontend dev process, run `rm -rf frontend/.next`, and restart with `npm run dev`. |
| **`CORS error` when calling API from frontend** | API origin mismatch or backend not reachable | Ensure `NEXT_PUBLIC_API_URL` in `frontend/.env.local` points to `http://localhost:8080/api/v1` and that backend server is listening on port `8080`. |
| **Verification code email not received** | SMTP server is not running or credentials invalid | Check the backend console logs. When SMTP delivery fails or is unconfigured, the verification code is logged directly to standard output: `(code: XXXXXX)`. |
| **`A learner cannot have more than 2 parents/guardians`** | Attempting to link a third parent to a student profile | This is an enforced business and database invariant. Remove one existing parent before adding a new one. |
| **Account locked out after repeated failed logins** | 5 consecutive incorrect passwords entered | Wait 15 minutes for the lockout window to expire, or have an administrator reset the account via the Admin Portal (`PUT /api/v1/admin/users/:id/status`). |

---

## License

This project is licensed under the terms of the private project repository agreement. All rights reserved.
