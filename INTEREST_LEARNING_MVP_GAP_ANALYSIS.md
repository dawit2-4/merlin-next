# Interest Learning MVP - Gap Analysis Report

**Date**: 2026-11-18  
**Target**: Working MVP by 8:00 PM today  
**Audit Type**: Read-only repository audit (Phase 0)

---

## Executive Summary

The existing **Course Management** system (Interest Learning path) is **comprehensive and production-ready** with:
- 10 database tables (Course, CourseModule, Lesson, Enrollment, LessonProgress, CourseCertificate, CourseReview, CourseMaterial, LessonMaterial, CourseCategory)
- 35+ REST endpoints across public/authenticated routes
- 21 passing integration tests
- Full educator workflow (create → manage modules/lessons → publish → archive)
- Full student workflow (browse → enroll → learn → progress → certificate → review)

**Critical Gap for Interest Learning MVP**: The `access_type` column (free/premium) is **MISSING** from all content tables. This is required per architecture v3.2 for premium content gating. Migration `000021_create_interest_learning_extensions` must be created and applied.

---

## Detailed Gap Table

| Component | Status | Notes |
|-----------|--------|-------|
| **Backend - Database** | | |
| Core Course tables (10) | ✅ EXISTS | Fully implemented in `backend/internal/modules/course/domain/model.go` |
| `access_type` column (free/premium) | ❌ MISSING | Required on: courses, course_modules, lessons, course_materials, lesson_materials. Migration 000021 needed. |
| CourseCategory table | ✅ EXISTS | Referenced but category management endpoints minimal |
| Migration sequence | ✅ PARTIAL | Migrations 000013-000015 exist; 000016 is course management; 000021 needed for access_type |
| **Backend - Repository** | | |
| CourseRepository interface (88 methods) | ✅ EXISTS | `backend/internal/modules/course/domain/repository.go` |
| GormCourseRepository implementation | ✅ EXISTS | Full CRUD, transactions, cascade soft deletes, enrollment logic |
| access_type filtering in queries | ❌ MISSING | All list/get methods need access_type checks for premium content |
| **Backend - Service** | | |
| CourseService (35+ methods) | ✅ EXISTS | `backend/internal/modules/course/service/service.go` |
| `canViewCourseContent` authorization | ✅ EXISTS | Checks enrollment, preview, educator ownership |
| `access_type` enforcement | ❌ MISSING | Service layer must check access_type before returning content |
| **Backend - Handler** | | |
| Public routes (7 endpoints) | ✅ EXISTS | List, Get, Modules, Lessons, Reviews, Materials |
| Authenticated routes (28 endpoints) | ✅ EXISTS | Full CRUD for courses, modules, lessons, enrollments, progress, certificates, reviews, materials |
| `access_type` in responses | ❌ MISSING | Response DTOs need access_type field |
| Premium content gating in handlers | ❌ MISSING | Handlers must verify access_type before serving content |
| **Backend - Router** | | |
| Static file serving at line 47 | ⚠️ SECURITY RISK | `router.Static("/uploads", "./uploads")` serves ALL uploads publicly. Must restrict to `./uploads/public` only. |
| Route registration | ✅ EXISTS | Clean separation: `coursePublic` (optional auth) + `courseAuth` (required auth) |
| **Frontend - Types** | | |
| Course, Module, Lesson, Enrollment types | ✅ EXISTS | `frontend/src/types/course.ts` mirrors backend models |
| `access_type` field in types | ❌ MISSING | All content types need `access_type: "free" \| "premium"` |
| **Frontend - Services** | | |
| courseService (40 methods) | ✅ EXISTS | `frontend/src/features/course/services/courseService.ts` - full API coverage |
| access_type handling | ❌ MISSING | Service methods don't pass/handle access_type |
| **Frontend - Pages** | | |
| Public course listing (`/courses`) | ✅ EXISTS | `frontend/src/app/courses/page.tsx` with filters, pagination |
| Course detail (`/courses/[id]`) | ✅ EXISTS | Full sections: Overview, Curriculum, Materials, Reviews, Instructor |
| Enrollment page (`/courses/[id]/enroll`) | ✅ EXISTS | `frontend/src/app/courses/[id]/enroll/page.tsx` |
| Educator dashboard (`/educator/courses`) | ✅ EXISTS | `frontend/src/app/educator/courses/page.tsx` with stats, filters, CRUD |
| Course create (`/educator/courses/create`) | ✅ EXISTS | Institution selection, category selection, form validation |
| Course edit (`/educator/courses/[id]/edit`) | ✅ EXISTS | Pre-filled form, validation |
| Course manage (`/educator/courses/[id]/manage`) | ✅ EXISTS | Full module/lesson/material management with nested UI |
| Module/lesson management (`/educator/courses/[id]/modules/[moduleId]`) | ✅ EXISTS | Tabbed interface for modules and lessons |
| Student enrollments (`/student/enrollments`) | ✅ EXISTS | Active/completed tabs, progress bars, certificate links |
| Student lesson player (`/student/enrollments/[enrollmentId]/lessons/[lessonId]`) | ✅ EXISTS | Video player, content rendering, progress toggle |
| **Frontend - Components** | | |
| CourseCard (default/compact) | ✅ EXISTS | Status/level badges, price, metadata, educator info, dropdown actions |
| LessonPlayer | ✅ EXISTS | Video playback, HTML content, completion toggle |
| CourseForm, ModuleForm, LessonForm | ✅ EXISTS | Full validation, create/edit modes |
| CourseMaterialForm/List, ReviewList/Form | ✅ EXISTS | Material upload, review submission |
| RequireRole (RequireEducator/RequireStudent) | ✅ EXISTS | HOCs for role-based page protection |
| StatusBadge, LevelBadge, ProgressBar, EmptyState | ✅ EXISTS | Reusable UI primitives |
| **Security** | | |
| JWT Authentication (HS256, 24h) | ✅ EXISTS | `middleware.Authenticate`, `middleware.AuthenticateOptional` |
| RBAC (platform + institution roles) | ✅ EXISTS | `RequireAdmin`, `RequireEducator`, institution membership checks |
| Educator ownership verification | ✅ EXISTS | Backend verifies `course.EducatorID == userID` on all mutations |
| Static file access control | ❌ CRITICAL | `/uploads` serves ALL files publicly - exposes private course materials |
| Premium content access control | ❌ MISSING | No `access_type` enforcement anywhere in the stack |
| **Testing** | | |
| Course service tests | ✅ EXISTS | 21 passing tests in `backend/internal/modules/course/service/service_test.go` |
| Integration tests | ✅ EXISTS | `backend/docs/COURSE_MANAGEMENT_PROGRESS.md` documents test coverage |
| access_type test coverage | ❌ MISSING | No tests for premium/free gating logic |

---

## Security & Compatibility Risks

### 🔴 CRITICAL: Static File Exposure
**File**: `backend/internal/api/http/router.go:47`
```go
router.Static("/uploads", "./uploads")
```
**Risk**: All uploaded files (including private course materials, educator documents) are publicly accessible via `/uploads/<path>`. No authentication or authorization check.
**Fix**: Restrict to `./uploads/public` only, or implement authenticated file serving endpoint with access_type checks.

### 🔴 CRITICAL: Missing `access_type` Enforcement
**Impact**: Premium content cannot be gated. All content is effectively free.
**Scope**: Affects 5 tables, 35+ endpoints, all frontend pages, all service methods.
**Fix**: Migration 000021 + repository query filters + service authorization + handler checks + frontend type updates + UI indicators.

### 🟡 MEDIUM: Frontend-Backend Type Drift Risk
**Risk**: TypeScript types in `frontend/src/types/course.ts` manually mirror Go structs. No code generation. Adding `access_type` requires coordinated changes in 10+ files.
**Mitigation**: Update types first, then propagate to services, components, pages.

### 🟡 MEDIUM: Category Management Gap
**Status**: Category listing works but no create/update/delete endpoints for categories. Courses reference `category_id` but category management is admin-only or missing.

### 🟢 LOW: Enrollment Check in Course Detail
**File**: `frontend/src/app/courses/[id]/page.tsx:149`
```typescript
const isEnrolled = false; // TODO: Implement enrollment check
```
**Impact**: Preview lessons show "Enroll to Start" even for enrolled students.

---

## Today's Implementation Sequence (Priority Order)

### Phase 1: Database & Backend Core (MUST DO FIRST)
| Step | File Changes | Dependencies | Acceptance Criteria |
|------|-------------|--------------|---------------------|
| 1.1 | Create `backend/db/migrations/000021_create_interest_learning_extensions.up.sql` | None | Adds `access_type VARCHAR(20) DEFAULT 'free' CHECK (access_type IN ('free','premium'))` to: courses, course_modules, lessons, course_materials, lesson_materials. Adds index on access_type. |
| 1.2 | Create corresponding `.down.sql` | 1.1 | Drops columns cleanly |
| 1.3 | Run migration & verify schema | 1.1, 1.2 | `psql` confirms columns exist with correct defaults |
| 1.4 | Update Go models in `backend/internal/modules/course/domain/model.go` | 1.3 | All 5 models have `AccessType string` field with gorm tags |
| 1.5 | Update repository queries in `backend/internal/modules/course/repository/repository.go` | 1.4 | All list/get methods filter by `access_type = 'free' OR (access_type = 'premium' AND user_has_access)` |
| 1.6 | Update service layer in `backend/internal/modules/course/service/service.go` | 1.5 | `canViewCourseContent` and all getters check `access_type` before returning content |
| 1.7 | Update handler responses in `backend/internal/modules/course/handler.go` | 1.6 | All response DTOs include `AccessType` field |

### Phase 2: Frontend Types & Services
| Step | File Changes | Dependencies | Acceptance Criteria |
|------|-------------|--------------|---------------------|
| 2.1 | Add `access_type: "free" \| "premium"` to all content interfaces in `frontend/src/types/course.ts` | 1.7 | TypeScript compiles; interfaces match backend |
| 2.2 | Update `courseService` in `frontend/src/features/course/services/courseService.ts` | 2.1 | Service methods handle access_type in responses |
| 2.3 | Add premium badge/icon to `CourseCard` component | 2.1 | Visual indicator for premium courses/modules/lessons |

### Phase 3: Static File Security Fix (CRITICAL)
| Step | File Changes | Dependencies | Acceptance Criteria |
|------|-------------|--------------|---------------------|
| 3.1 | Change `router.Static("/uploads", "./uploads")` to `router.Static("/uploads", "./uploads/public")` in `router.go:47` | None | Private uploads no longer accessible via `/uploads/...` |
| 3.2 | Create authenticated file serving endpoint (optional, for premium materials) | 3.1 | Premium materials served only to authorized users |

### Phase 4: UI Integration & Testing
| Step | File Changes | Dependencies | Acceptance Criteria |
|------|-------------|--------------|---------------------|
| 4.1 | Update course detail page to show premium locks on curriculum | 2.3 | Premium modules/lessons show lock icon, cannot be accessed without entitlement |
| 4.2 | Update lesson player to enforce access_type | 2.2, 4.1 | Premium lessons block content for non-entitled users |
| 4.3 | Run existing 21 tests + add 3 new tests for access_type | 1.6 | All tests pass; new tests cover: free access, premium blocked, premium allowed |

---

## Files to Modify (Consolidated List)

### Backend (9 files)
1. `backend/db/migrations/000021_create_interest_learning_extensions.up.sql` **(NEW)**
2. `backend/db/migrations/000021_create_interest_learning_extensions.down.sql` **(NEW)**
3. `backend/internal/modules/course/domain/model.go`
4. `backend/internal/modules/course/repository/repository.go`
5. `backend/internal/modules/course/service/service.go`
6. `backend/internal/modules/course/handler.go`
7. `backend/internal/api/http/router.go` (line 47 - static files)
8. `backend/internal/modules/course/service/service_test.go` (add tests)
9. `backend/docs/COURSE_MANAGEMENT_PROGRESS.md` (update progress)

### Frontend (6 files)
1. `frontend/src/types/course.ts`
2. `frontend/src/features/course/services/courseService.ts`
3. `frontend/src/features/course/components/CourseCard.tsx`
4. `frontend/src/app/courses/[id]/page.tsx` (curriculum section)
5. `frontend/src/app/student/enrollments/[enrollmentId]/lessons/[lessonId]/page.tsx` (lesson player)
6. `frontend/src/features/course/components/LessonPlayer.tsx`

---

## Recommendation

**Start immediately with Phase 1.1 (Migration 000021)** - this is the blocking dependency for all premium content gating. The migration is straightforward (5 ALTER TABLE statements) and can be created in ~10 minutes.

**Parallel track**: Fix the static file security issue (Phase 3.1) immediately - it's a one-line change in `router.go` that eliminates a critical data exposure vulnerability.

**Estimated effort**: 
- Phase 1 (Backend core): ~2.5 hours
- Phase 2 (Frontend types): ~1 hour  
- Phase 3 (Security): ~15 minutes
- Phase 4 (UI/Tests): ~1.5 hours
- **Total**: ~5 hours → Achievable by 8:00 PM if started now.

---

## Stop Criteria

**DO NOT PROCEED** to implementation without explicit approval. This audit is complete. Awaiting go/no-go decision before any code changes.