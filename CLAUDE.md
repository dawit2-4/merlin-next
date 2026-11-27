# AdadiNEXT - Project Guide

## Project Overview
AdadiNEXT is a course management platform enabling educators to create, manage, and publish courses with modules and lessons. The platform consists of a Next.js frontend and a Go backend with PostgreSQL database.

## Repository Structure

```
next/
├── frontend/          # Next.js 14 frontend
│   ├── src/app/       # App router pages
│   ├── src/features/  # Feature modules (course, institution, dashboard)
│   ├── src/components/ # Reusable UI components
│   └── src/constants/ # Route constants and config
└── backend/           # Go backend
    ├── cmd/server/    # Server entry point
    ├── internal/      # Internal modules
    │   ├── modules/course/  # Course domain, repo, service, handlers
    │   ├── modules/institution/  # Institution domain
    │   └── ...
    └── docs/          # Generated API docs
```

## Frontend Architecture

- **App Router**: Next.js 14 with file-based routing
- **Route structure**: `frontend/src/app/` with dynamic segments using `[id]`
- **Authentication**: Uses `AuthContext` for auth state and roles
- **API calls**: `frontend/src/lib/api.ts` for all backend requests
- **State management**: React hooks (`useState`, `useEffect`, `useCallback`)
- **Styling**: Tailwind CSS with AdadiNEXT design tokens (colors: #FF6000, #E85500, slate theme)

### Key Directories
- `frontend/src/app/(auth)/` - Authentication pages
- `frontend/src/app/(dashboard)/` - Dashboard layouts
- `frontend/src/app/educator/` - Educator-specific pages
- `frontend/src/app/courses/` - Public course detail pages
- `frontend/src/features/course/` - Course feature services and components

## Backend Architecture

- **Framework**: Gin Gonic (Go)
- **API**: RESTful endpoints under `/api/v1/`
- **Authentication**: JWT Bearer tokens via `middleware.Authenticate`
- **Authorization**: RBAC and institution membership checks
- **Database**: PostgreSQL with Gorm ORM
- **Module structure**: Each domain (course, institution, auth) has:
  - `domain/` - Models and business logic
  - `repository/` - Data access layer
  - `service/` - Business logic
  - `handler.go` - HTTP handlers/routes

### Key Endpoints
- `GET /api/v1/courses` - List courses (public, filtered by status)
- `GET /api/v1/courses/:id` - Get course details
- `POST /api/v1/courses` - Create course (authenticated educator + institution check)
- `PUT /api/v1/courses/:id` - Update course (educator ownership verified)
- `POST /api/v1/courses/:id/publish` - Publish course
- `GET /api/v1/institutions/my` - Get user's institutions (educator membership)
- `GET /api/v1/institutions/me` - Representative-specific institution

## Technology Stack

- **Frontend**: Next.js 14.2.35, React 18, TypeScript, Tailwind CSS 3.4.1
- **Backend**: Go 1.21+, Gin Gonic, PostgreSQL, Gorm
- **Styling**: Tailwind CSS with custom design tokens
- **Authentication**: JWT (JSON Web Tokens)
- **Database**: PostgreSQL with Gorm ORM
- **UI Icons**: Lucide React

## How to Run the Frontend

```powershell
cd next/frontend
npm install          # Install dependencies (run once)
npm run dev          # Start development server at http://localhost:3000
npm run build        # Build for production
npm start            # Start production server
npm run lint         # Run ESLint
```

## How to Run the Backend

```powershell
cd next/backend
go mod download      # Download dependencies (run once)
go run cmd/server/main.go  # Start server at http://localhost:8080
# Or with hot reload:
air                  # Uses air for auto-restart (if installed)
```

### Database Setup
- Ensure PostgreSQL is running
- Configure connection in `backend/internal/config/config.go`
- Run migrations: `go run backend/internal/infrastructure/database/migrate.go`
- Seed data: `go run backend/internal/infrastructure/database/seeder.go`

## API Conventions

- **Base URL**: `/api/v1`
- **Authentication**: `Authorization: Bearer <jwt-token>` header
- **UUIDs**: All resource IDs are UUIDs
- **Responses**: `response.Success(data)` or `response.Error(message)`
- **Errors**: HTTP 400 (bad request), 401 (unauthenticated), 403 (forbidden), 404 (not found), 500 (server error)
- **Pagination**: `page` and `limit` query parameters

## Authentication and Authorization

- **Educator role**: Required for course creation and management
- **Institution membership**: Educators must be associated with an institution to create courses
- **Ownership checks**: Backend verifies `course.EducatorID == requesting user's ID`
- **Public vs authenticated**: Some endpoints allow unauthenticated access (public course listing)

## Course-Management Architecture

- **Course creation**: Educator creates course → redirected to My Courses → can navigate to manage page
- **Course details**: Viewable at `/courses/[id]` (public) or `/educator/courses/[id]/manage` (educator)
- **Course management**: Edit info, manage modules and lessons, publish/archive
- **Authorization**: Backend enforces educator owns the course being modified
- **Route parameters**: All dynamic segments use `[id]` consistently (no `[courseId]` conflict)

## UI and Design-System Conventions

- **Colors**: Primary #FF6000 (orange), secondary #E85500, slate theme (slate-50, slate-100, slate-900)
- **Typography**: Font heading for headers, text-sm/text-base for body
- **Components**: 
  - `CourseCard` - Course listing card with manage button
  - `EmptyState` - Empty state with icon and description
  - `RequireEducator` - HOC protecting educator-only pages
  - `Navbar` - Application navigation
- **Layout patterns**: 
  - Sticky headers with bg-white border-b
  - Max-w-7xl centered content
  - Grid layouts (grid-cols-1, sm:grid-cols-2, lg:grid-cols-3)
  - Responsive design (sm:, lg: breakpoints)
- **Icons**: Lucide React (BookOpen, Play, Star, etc.)

## Important Development Restrictions

1. **Do not commit or push** - This is a development sandbox
2. **Do not modify unrelated features** - Preserve existing architecture
3. **Do not delete seed data** - Database seeds are part of the test setup
4. **Do not introduce new dependencies** - Check existing dependencies first
5. **Do not duplicate APIs/services** - Inspect before adding new ones
6. **Preserve auth/authorization** - Security boundaries must remain intact
7. **Preserve design system** - Use existing colors, components, patterns
8. **Use `[id]` for dynamic routes** - Consistent parameter naming, no `[courseId]` vs `[id]` conflicts

## Links to Relevant Documentation

- Frontend: `frontend/src/constants/routes.ts` - Route constants
- Backend: `backend/internal/modules/course/` - Course module
- API: `backend/internal/api/http/router.go` - Route registration
- Design: Tailwind config and color tokens in `frontend/src/config/`