# AdadiNEXT Architecture and Implementation Plan (Final v3.2)

**Version**: 3.2
**Date**: 2026-11-17
**Status**: Planning Phase — No Implementation Yet

---

## Executive Summary

This document provides a comprehensive analysis of the existing AdadiNEXT codebase and a detailed implementation plan for evolving the platform to support **two main learning paths**:

1. **Academic Learning** — Configurable curriculum hierarchy (Programme → Segment/Pathway → Grade → Subject → Topic → Subtopic → Learning Resources) with **Exam Preparation** as an integrated feature (Previous-Year Papers + Mock Examinations) and **Topic-Level Practice/Quizzes** for formative assessment
2. **Interest Learning** — Course marketplace with individual creators (evolution of existing Course Management)

**Key constraints:**
- Payment integration is **explicitly deferred** — no payment gateway, no checkout, no payouts, no subscriptions in current scope
- Access control is **simple and admin-configurable** per content item (`access_type`: free/premium column on each content table)
- Existing Course Management (10 tables, 35+ endpoints, 11 pages, 21 components) is **fully preserved**
- Initial academic programmes: **Adadiko Kids Program**, **Adadiko Gamme Program**, **Adadiko Gamme G Program** (per SRS)

---

## 1. Current State Analysis (Verified Against Repository)

### 1.1 Existing Course Management — Backend

| Component | Status | Evidence |
|-----------|--------|----------|
| **Database** | ✅ Implemented & Tested | Migration `000016`: 10 tables (`course_categories`, `courses`, `course_modules`, `lessons`, `enrollments`, `lesson_progress`, `course_certificates`, `course_reviews`, `course_materials`, `lesson_materials`). UUID PKs, soft deletes, FK constraints, check constraints, indexes. |
| **Domain Models** | ✅ Implemented & Tested | `backend/internal/modules/course/domain/model.go` — 9 GORM models with constants for `CourseStatus`, `CourseLevel`, `EnrollmentStatus`. |
| **Repository Interface** | ✅ Implemented & Tested | `backend/internal/modules/course/repository/interface.go` — 88-method `CourseRepository` interface. |
| **Repository Implementation** | ✅ Implemented & Tested | `backend/internal/modules/course/repository/repository.go` — `GormCourseRepository` with transactions, cascade soft deletes, eager loading. |
| **Service Layer** | ✅ Implemented & Tested | `backend/internal/modules/course/service/service.go` — `CourseService` with publishing validation, access control, progress calculation, certificates, reviews, materials. **21 backend tests pass** (including 5 module service tests). |
| **HTTP Handlers** | ✅ Implemented & Tested | `backend/internal/modules/course/handler.go` — 35+ handlers across public (`AuthenticateOptional`) and authenticated (`Authenticate`) routes. |
| **Route Registration** | ✅ Implemented & Tested | `backend/internal/api/http/router.go` — `/api/v1/courses/*` and `/api/v1/enrollments/*` groups registered. |

**Missing in Current Course Management:**
- ❌ Quiz/assessment engine (only manual `grade` field on enrollment)
- ❌ Assignments/submissions workflow
- ❌ Discussion/forums
- ❌ Live sessions/calendar backend
- ❌ Payment/purchase flow (price field exists but `EnrollInCourse` only checks `status=published`)
- ❌ Creator onboarding or marketplace discovery
- ❌ Subscription/entitlement model beyond enrollment status

### 1.2 Existing Course Management — Frontend

| Component | Status | Evidence |
|-----------|--------|----------|
| **Pages** | ✅ Implemented | 11 pages in `frontend/src/app/`: public catalog (`/courses`), detail (`/courses/[id]`), enroll (`/courses/[id]/enroll`); educator my-courses (`/educator/courses`), create (`/educator/courses/create`), edit (`/educator/courses/[id]/edit`), manage (`/educator/courses/[id]/manage`), module (`/educator/courses/[id]/modules/[moduleId]`); student enrollments (`/student/enrollments`), lesson player (`/student/enrollments/[enrollmentId]/lessons/[lessonId]`), certificates list/detail. |
| **Components** | ✅ Implemented | 21 components in `frontend/src/features/course/components/`: `CourseCard`, `CourseFilters`, `CoursePaginator`, `EmptyState`, `ProgressBar`, `LessonPlayer`, `ReviewList`/`ReviewItem`/`ReviewForm`, `CertificateView`/`EnrollmentCard`/`MaterialList`, `CourseForm`, `ModuleForm`/`CourseModuleForm`, `LessonForm`, `CourseMaterialList`, `CourseMaterialForm`, `RequireRole`/`RequireEducator`/`RequireStudent`, `StatusBadge`, `LevelBadge`, `CourseStatsBar`, `CourseCardSkeleton`. |
| **Services** | ✅ Implemented | `frontend/src/features/course/services/courseService.ts` — 38 typed API methods mirroring backend endpoints exactly. |
| **Types** | ✅ Implemented | `frontend/src/types/course.ts` — Complete TypeScript mirrors of all backend models, request/response payloads, constants. |
| **Routes** | ✅ Implemented | `frontend/src/constants/routes.ts` — Centralized route constants for all course/educator/student pages. |
| **Dashboards** | ✅ Implemented | `EducatorDashboardScreen.tsx` (fetches educator's courses), `StudentDashboardScreen.tsx` (fetches enrollments, maps to courses). |
| **Role Gating** | ✅ Implemented | `RequireEducator`/`RequireStudent` HOCs protect routes; ownership checked via `course.educator_id === user.id`. |

**Missing in Frontend:**
- ❌ Unit/integration tests for components or services
- ❌ Exam preparation UI
- ❌ Academic curriculum UI
- ❌ Marketplace discovery UI (current `/courses` is simple catalog)

### 1.3 Authentication & Authorization — Current State

| Area | Status | Evidence |
|------|--------|----------|
| **User Model** | ✅ Implemented | `backend/internal/modules/auth/domain/model.go` — `User` with 4 profile types: `LearnerProfile`, `EducatorProfile`, `ParentProfile`, `InstitutionRepresentativeProfile`. |
| **Platform Roles** | ✅ Implemented | `admin`, `student`, `content-creator`, `curriculum-lead` seeded in migration `000001` (`roles`, `permissions`, `role_permissions` tables). |
| **Institution Roles** | ✅ Implemented | `institution_representative`, `institution_educator` with RBAC permissions (migrations `000013`, `000014`: `institution_roles`, `institution_role_permissions`, `educator_membership_roles`, `educator_institution_memberships`, `institution_educator_invitations`). |
| **JWT** | ✅ Implemented | `backend/internal/infrastructure/security/jwt.go` — HS256, 24h expiry, claims: `user_id`, `email`, issuer `adadiko-backend`. |
| **Middleware** | ✅ Implemented | `backend/internal/infrastructure/middleware/auth.go` — `Authenticate`, `AuthenticateOptional`, `RequireAdmin` (hardcoded `admin@adadiko.com` or DB role check). |
| **Course Authorization** | ✅ Implemented | Service-layer checks: `validateEducatorInInstitution()` for create; `course.EducatorID == educatorID` for all mutations; `canViewCourseContent()` for lessons/materials (educator OR active enrollment). |
| **Static File Serving** | ✅ Implemented | `router.Static("/uploads", "./uploads")` at `backend/internal/api/http/router.go:47` — serves all files under `./uploads` publicly. |

### 1.4 Parent-Learner Relationships — Current State

| Area | Status | Evidence |
|------|--------|----------|
| **Database** | ✅ Implemented | Migration `000002`: `learner_parents` junction table (`learner_profile_id`, `parent_profile_id`, `relationship_type`, `created_at`). Composite PK. Trigger enforces max 2 parents per learner. |
| **Domain Model** | ✅ Implemented | `backend/internal/modules/auth/domain/model.go` — `LearnerParent` struct, `LearnerProfile.Parents` (many2many), `ParentProfile.Learners` (many2many). |
| **Repository** | ✅ Implemented | `backend/internal/modules/auth/repository/gorm_repository.go` — `CountParentsByLearnerID`, `IsParentLinkedToLearner`, `LinkParentToLearner`, `GetParentsByLearnerID`, `GetLearnersByParentID`. |
| **API/Handlers** | ❌ Missing | No HTTP handlers, no service layer, no frontend UI for invitation/approval/revocation. |

### 1.5 What EXISTS vs. What's NEEDED for Two Learning Paths

| Feature | Interest Learning (Current Course Mgmt) | Academic Learning (NEW) | Exam Preparation (within Academic, NEW) |
|---------|----------------------------------------|-------------------------|----------------------------------------|
| **Hierarchy** | Course → Module → Lesson | Programme → Segment/Pathway → Grade → Subject → Topic → Subtopic → Learning Resource | Previous-Year Paper (PDF/doc) **OR** Mock Exam (structured questions) |
| **Content Model** | ✅ Complete | ❌ Missing | ❌ Missing |
| **Creator/Author** | ✅ Educator + Institution membership | Curriculum leads, institutions | Educators (mock), admins (previous-year upload) |
| **Enrollment/Access** | ✅ Free enrollment (published courses) | Programme enrollment (free); resources/papers/mocks/practice configurable free/premium | Paper/Mock/Practice access configurable free/premium per item |
| **Progress Tracking** | ✅ Lesson-based (auto-completion) | Subtopic/resource completion; practice quiz scores | Attempt tracking (timed, scored for mocks); practice attempt history |
| **Assessment** | ❌ Only manual `grade` | **Topic-level practice quizzes (MVP)** | Mock: MCQ auto-grade, Essay manual; Previous-year: document only |
| **Certificates** | ✅ Course completion | Grade/level certificates (future) | Exam result certificates (future) |
| **Materials** | ✅ Course + Lesson materials | ✅ Reusable (learning resources) | Previous-year: PDF/doc upload; Mock: structured questions |
| **Reviews** | ✅ Course reviews | Resource ratings (future) | Paper quality ratings (future) |
| **Payments** | ❌ Price field, no flow (**DEFERRED**) | ❌ Premium flag only, no payment | ❌ Premium flag only, no payment |

---

## 2. Domain Architecture

### 2.1 Product Structure: Two Learning Paths

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        ADADINEXT LEARNING PATHS                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────┐    ┌─────────────────────────────────┐    │
│  │      ACADEMIC LEARNING      │    │       INTEREST LEARNING         │    │
│  │                             │    │                                 │    │
│  │  Programme                  │    │  Course Marketplace             │    │
│  │    └─ Segment/Pathway       │    │    └─ Module                   │    │
│  │        └─ Grade             │    │        └─ Lesson               │    │
│  │            └─ Subject       │    │                                 │    │
│  │                └─ Topic     │    │  Creator: Educator             │    │
│  │                    └─ Subtopic                   (existing role)   │    │
│  │                        └─ Learning Resource                        │    │
│  │                             │    │                                 │    │
│  │  ┌───────────────────────┐  │    │  Enrollment: Free              │    │
│  │  │  EXAM PREPARATION     │  │    │  Premium: admin-configurable   │    │
│  │  │  (feature within      │  │    │  (no payment in current scope) │    │
│  │  │   Academic Learning)  │  │    │                                 │    │
│  │  │                       │  │    │                                 │    │
│  │  │  Previous-Year Papers │  │    │                                 │    │
│  │  │    └─ PDF/Document    │  │    │                                 │    │
│  │  │    └─ View/Download   │  │    │                                 │    │
│  │  │    └─ Free or Premium │  │    │                                 │    │
│  │  │                       │  │    │                                 │    │
│  │  │  Mock Examinations    │  │    │                                 │    │
│  │  │    └─ Structured Qs   │  │    │                                 │    │
│  │  │    └─ Timed Attempts  │  │    │                                 │    │
│  │  │    └─ Auto-Submit     │  │    │                                 │    │
│  │  │    └─ Scoring/Results │  │    │                                 │    │
│  │  │    └─ Attempt History │  │    │                                 │    │
│  │  │    └─ Free or Premium │  │    │                                 │    │
│  │  │                       │  │    │                                 │    │
│  │  │  Topic Practice/Quizzes│  │    │                                 │    │
│  │  │    └─ Formative MCQ   │  │    │                                 │    │
│  │  │    └─ Instant Feedback│  │    │                                 │    │
│  │  │    └─ Unlimited Retries│  │    │                                 │    │
│  │  │    └─ Free or Premium │  │    │                                 │    │
│  │  └───────────────────────┘  │    │                                 │    │
│  └─────────────────────────────┘    └─────────────────────────────────┘    │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Initial Academic Programmes (Adadiko — Per SRS)

| Programme | Segments/Pathways | Grades | Status |
|-----------|-------------------|--------|--------|
| **Adadiko Kids Program** | Early Childhood | Pre-K, KG, Grades 1–4 | Seed data |
| **Adadiko Gamme Program** | Lower Secondary, Upper Secondary | Grades 5–8, Grades 9–10 | Seed data |
| **Adadiko Gamme G Program** | Higher Secondary, Higher Education, Professional & Continuing Education | Grades 11–12, Higher Education, Professional & Continuing Education | Seed data |

*Hierarchy is fully configurable — additional curricula (Cambridge, IB, national) can be added later without schema changes.*

### 2.3 Shared Infrastructure (All Domains)

| Layer | Shared Components | Notes |
|-------|-------------------|-------|
| **Auth** | JWT, middleware, platform roles, institution RBAC | Existing, reusable |
| **Users** | Learner, Educator, Parent, InstitutionRep, CurriculumLead | Extend profiles as needed |
| **Media Storage** | File upload, `/uploads/public` static serving (public only), type validation (50MB) | Private bucket at `./storage/private/` for premium media; authenticated streaming endpoint |
| **Access Control** | **Single source of truth:** `access_type` column (free/premium) on each content table | Payment integration **deferred**; no gateway, no checkout |
| **Audit Logging** | Action, actor, resource, timestamp | New cross-cutting concern |
| **Notifications** | Email, in-app, webhook-ready | Extend for new event types |
| **Progress Tracking** | Completion %, certificates, quiz scores | Unify interface; domain-specific storage |

### 2.4 Domain-Specific Models

#### Academic Learning (NEW — Core Hierarchy)

```
Programme          // "Adadiko Kids Program", "Adadiko Gamme Program", "Adadiko Gamme G Program"
Segment/Pathway    // "Early Childhood", "Lower Secondary", "Upper Secondary", "Higher Secondary", "Higher Education", "Professional & Continuing Education"
Grade              // "Pre-K", "KG", "Grade 1", ..., "Grade 12", "Higher Education", "Professional & Continuing Education"
Subject            // "Mathematics", "Physics", "History", "Biology", "Chemistry", "Language Arts"
Topic              // "Algebra", "Newton's Laws", "Industrial Revolution"
Subtopic           // "Linear Equations", "Force & Acceleration", "Factory Conditions"
LearningResource   // PDF, video, audio, interactive, link — attached to Subtopic (and optionally Topic)
TopicPracticeQuiz  // Formative MCQ/TF/Numerical questions attached to Topic (NEW — MVP)
```

#### Exam Preparation (NEW — Within Academic Learning)

**Previous-Year Papers** (Document-based):
```go
PreviousYearPaper  // Linked to Exam + Year
    // Fields: exam_id, year, title, description, duration_min (reference),
    // total_marks (reference), access_type (free/premium), status
    // Materials: PDF/documents via media storage
```

**Mock Examinations** (Structured questions):
```go
MockExam           // Linked to Exam
    // Fields: exam_id, title, description, duration_min, total_marks,
    // access_type (free/premium), status
MockExamSection    // "Section A: MCQ", "Section B: Structured"
MockExamQuestion   // MCQ, True/False, Numerical (MVP); Essay, Fill-in-blank (future)
    // Fields: section_id, type, stem, marks, order_index, options (JSON), answer_key
MockExamAttempt    // Learner's timed attempt
    // Fields: mock_exam_id, learner_id, status (in_progress/submitted/auto_submitted),
    // started_at, submitted_at, expires_at (server-authoritative), total_score, max_score, percentage
QuestionResponse   // Learner's answer (selected_option, text, numerical_value)
    // Unique constraint: (attempt_id, question_id); upsert semantics
```

#### Interest Learning (EVOLUTION — Preserve Existing Course → Module → Lesson)

```go
// Existing tables preserved EXACTLY (no changes):
// courses, course_modules, lessons, enrollments, lesson_progress,
// course_certificates, course_reviews, course_materials, lesson_materials

// Extensions (additive, non-breaking columns on existing tables):
Course             // ADD: access_type (free/premium)
// marketplace_status NOT added — CourseStatus (draft/published/archived) is sufficient
// creator_id NOT added — educators are creators via existing educator_id
```

---

## 3. Database Schema Evolution

### 3.1 Migration Strategy: Sequential, Additive, Non-Breaking

| Migration | Phase | Tables | Dependencies |
|-----------|-------|--------|--------------|
| `000017_academic_curriculum` | 1 | `programmes`, `segments`, `grades`, `subjects`, `topics`, `subtopics`, `learning_resources`, `programme_enrollments`, `learner_subtopic_progress` | None (new tables only) |
| `000018_shared_infrastructure` | 1 | `audit_logs` | None (can run with 000017) |
| `000019_exam_preparation` | 2 | `exams`, `previous_year_papers`, `previous_year_paper_materials`, `mock_exams`, `mock_exam_sections`, `mock_exam_questions`, `mock_exam_attempts`, `mock_question_responses` | `000017` (exams reference programmes/grades/subjects) |
| `000020_topic_practice_quizzes` | 2 | `topic_practice_questions`, `topic_practice_attempts`, `topic_practice_answers` | `000017` (questions reference topics) |
| `000021_interest_learning_extensions` | 3 | Add columns to `courses`: `access_type` | None (existing tables) |

**All migrations are additive, non-breaking, with `down.sql` rollback.**

### 3.2 Key Schema Decisions

| Decision | Rationale |
|----------|-----------|
| **UUID PKs** | Consistent with existing schema |
| **Soft deletes** | `DeletedAt` on all new tables (GORM convention) |
| **Check constraints** | Enum-like fields: `status`, `access_type`, `paper_type`, `question_type`, `attempt_status` |
| **Composite indexes** | Query patterns: `(programme_id, grade_id)`, `(exam_id, paper_type)`, `(learner_id, mock_exam_id)`, `(subtopic_id, resource_id)`, `(topic_id, practice_question_id)` |
| **Foreign keys** | Cascade delete: Programme→Segment→Grade→Subject→Topic→Subtopic→Resource |
| **Separate paper types** | `previous_year_papers` (documents) vs `mock_exams` (structured) — different workflows |
| **Single access flag** | `access_type` (free/premium) on each content table — **no separate `access_policies` table** |
| **No zero UUID defaults** | Per-item access configuration; global defaults via admin UI setting |
| **Unified resource model** | Single `learning_resources` table attached to subtopics; `topic_resources` table **removed** — topic-level resources use `learning_resources` with nullable `subtopic_id` |
| **Practice quiz isolation** | Separate tables from mock exams — different scoring, retry rules, no time limit |

### 3.3 Migration 000017 — Academic Curriculum

```sql
CREATE TABLE programmes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE,           -- "adadiko-kids", "adadiko-gamme", "adadiko-gamme-g"
    name VARCHAR(200) NOT NULL,                 -- "Adadiko Kids Program"
    description TEXT,
    owner_type VARCHAR(20) NOT NULL DEFAULT 'platform',
    owner_id UUID,                              -- institution_id if owner_type=institution
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft','submitted','approved','rejected','published','archived')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE segments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    programme_id UUID NOT NULL REFERENCES programmes(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    order_index INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (programme_id, code)
);

CREATE TABLE grades (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    segment_id UUID NOT NULL REFERENCES segments(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(200) NOT NULL,                 -- "Pre-K", "KG", "Grade 5", "Grade 10", "Higher Education"
    description TEXT,
    order_index INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (segment_id, code)
);

CREATE TABLE subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    grade_id UUID NOT NULL REFERENCES grades(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(200) NOT NULL,                 -- "Mathematics", "Physics", "History"
    description TEXT,
    order_index INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (grade_id, code)
);

CREATE TABLE topics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(200) NOT NULL,                 -- "Algebra", "Newton's Laws"
    description TEXT,
    order_index INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (subject_id, code)
);

CREATE TABLE subtopics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    topic_id UUID NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(200) NOT NULL,                 -- "Linear Equations", "Force & Acceleration"
    description TEXT,
    order_index INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (topic_id, code)
);

-- Unified resource model: attaches to subtopic (required) OR topic (optional)
CREATE TABLE learning_resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    topic_id UUID NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
    subtopic_id UUID REFERENCES subtopics(id) ON DELETE CASCADE,  -- NULL = topic-level resource
    title VARCHAR(300) NOT NULL,
    type VARCHAR(20) NOT NULL CHECK (type IN ('pdf','video','audio','interactive','link')),
    url TEXT NOT NULL,                          -- signed URL for premium, direct for free
    file_type VARCHAR(50),
    file_size BIGINT,
    access_type VARCHAR(20) DEFAULT 'free' CHECK (access_type IN ('free','premium')),
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft','submitted','approved','rejected','published','archived')),
    order_index INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    CHECK (
        (subtopic_id IS NOT NULL AND topic_id IS NOT NULL)  -- subtopic-level resource
        OR
        (subtopic_id IS NULL AND topic_id IS NOT NULL)      -- topic-level resource
    )
);

CREATE TABLE programme_enrollments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    programme_id UUID NOT NULL REFERENCES programmes(id) ON DELETE CASCADE,
    learner_id UUID NOT NULL,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active','completed','cancelled')),
    enrolled_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (programme_id, learner_id)
);

CREATE TABLE learner_subtopic_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enrollment_id UUID NOT NULL REFERENCES programme_enrollments(id) ON DELETE CASCADE,
    subtopic_id UUID NOT NULL REFERENCES subtopics(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'not_started' CHECK (status IN ('not_started','in_progress','completed')),
    progress_pct INT DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (enrollment_id, subtopic_id)
);

-- Indexes
CREATE INDEX idx_learning_resources_topic ON learning_resources(topic_id, order_index);
CREATE INDEX idx_learning_resources_subtopic ON learning_resources(subtopic_id, order_index);
CREATE INDEX idx_learning_resources_access ON learning_resources(access_type, status);
```

### 3.4 Migration 000018 — Shared Infrastructure

```sql
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID,
    actor_role VARCHAR(50),
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50),
    resource_id UUID,
    metadata JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_actor ON audit_logs(actor_id, created_at DESC);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id, created_at DESC);
```

### 3.5 Migration 000019 — Exam Preparation (Two Paper Types)

```sql
CREATE TABLE exams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    programme_id UUID REFERENCES programmes(id),   -- optional link to curriculum
    grade_id UUID REFERENCES grades(id),           -- target grade
    subject_id UUID REFERENCES subjects(id),       -- target subject
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft','submitted','approved','rejected','published','archived')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- PREVIOUS-YEAR PAPERS (document-based)
CREATE TABLE previous_year_papers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    year INT NOT NULL,
    title VARCHAR(300) NOT NULL,
    description TEXT,
    duration_min INT,                              -- reference only
    total_marks INT,                               -- reference only
    access_type VARCHAR(20) DEFAULT 'free' CHECK (access_type IN ('free','premium')),
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft','submitted','approved','rejected','published','archived')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (exam_id, year)
);

CREATE TABLE previous_year_paper_materials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    paper_id UUID NOT NULL REFERENCES previous_year_papers(id) ON DELETE CASCADE,
    title VARCHAR(300) NOT NULL,
    file_url TEXT NOT NULL,                        -- stored in private bucket; served via signed URL
    file_type VARCHAR(50) NOT NULL,
    file_size BIGINT NOT NULL,
    order_index INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- MOCK EXAMS (structured questions)
CREATE TABLE mock_exams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    exam_id UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    title VARCHAR(300) NOT NULL,
    description TEXT,
    duration_min INT NOT NULL,
    total_marks INT NOT NULL,
    access_type VARCHAR(20) DEFAULT 'free' CHECK (access_type IN ('free','premium')),
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft','submitted','approved','rejected','published','archived')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE mock_exam_sections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mock_exam_id UUID NOT NULL REFERENCES mock_exams(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    order_index INT DEFAULT 0,
    marks INT NOT NULL,
    -- duration_min REMOVED: single exam-level timer used for MVP
);

CREATE TABLE mock_exam_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    section_id UUID NOT NULL REFERENCES mock_exam_sections(id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL CHECK (type IN ('mcq','true_false','numerical')),  -- MVP: 3 types; essay/fill_blank future
    stem TEXT NOT NULL,
    marks INT NOT NULL,
    order_index INT DEFAULT 0,
    options JSONB,                                 -- for MCQ: [{"id":"A","text":"..."},...]
    answer_key JSONB,                              -- correct answer + explanation
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- ATTEMPTS (mock exams only)
CREATE TABLE mock_exam_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mock_exam_id UUID NOT NULL REFERENCES mock_exams(id) ON DELETE CASCADE,
    learner_id UUID NOT NULL,
    status VARCHAR(20) DEFAULT 'in_progress' CHECK (status IN ('in_progress','submitted','auto_submitted')),
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    submitted_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ NOT NULL,               -- server-authoritative timeout (started_at + duration_min)
    total_score INT,
    max_score INT,
    percentage DECIMAL(5,2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE mock_question_responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES mock_exam_attempts(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES mock_exam_questions(id),
    response JSONB NOT NULL,                       -- {"selected_option": "A"} or {"text": "..."} or {"value": 42}
    is_correct BOOLEAN,                            -- null for essay (manual grading future)
    score INT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (attempt_id, question_id)               -- upsert semantics
);

-- Indexes for attempt queries
CREATE INDEX idx_mock_attempts_learner ON mock_exam_attempts(learner_id, created_at DESC);
CREATE INDEX idx_mock_attempts_exam ON mock_exam_attempts(mock_exam_id, status);
CREATE INDEX idx_mock_responses_attempt ON mock_question_responses(attempt_id);
```

### 3.6 Migration 000020 — Topic-Level Practice/Quizzes (Academic Learning MVP)

```sql
-- FORMATIVE PRACTICE: Separate from Exam Preparation mock exams
-- No time limit, unlimited retries, instant feedback, not summative

CREATE TABLE topic_practice_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    topic_id UUID NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL CHECK (type IN ('mcq','true_false','numerical')),  -- MVP: same 3 types as mock
    stem TEXT NOT NULL,
    order_index INT DEFAULT 0,
    options JSONB,                                 -- for MCQ: [{"id":"A","text":"..."},...]
    answer_key JSONB,                              -- correct answer + explanation
    access_type VARCHAR(20) DEFAULT 'free' CHECK (access_type IN ('free','premium')),
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft','submitted','approved','rejected','published','archived')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE topic_practice_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    topic_id UUID NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
    learner_id UUID NOT NULL,
    status VARCHAR(20) DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed','abandoned')),
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    score INT,
    max_score INT,
    percentage DECIMAL(5,2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE topic_practice_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES topic_practice_attempts(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES topic_practice_questions(id),
    response JSONB NOT NULL,                       -- {"selected_option": "A"} or {"value": 42}
    is_correct BOOLEAN,                            -- auto-graded for all 3 types
    score INT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (attempt_id, question_id)               -- upsert semantics
);

-- Indexes
CREATE INDEX idx_practice_questions_topic ON topic_practice_questions(topic_id, order_index);
CREATE INDEX idx_practice_attempts_learner ON topic_practice_attempts(learner_id, created_at DESC);
CREATE INDEX idx_practice_attempts_topic ON topic_practice_attempts(topic_id, learner_id);
CREATE INDEX idx_practice_answers_attempt ON topic_practice_answers(attempt_id);
```

### 3.7 Migration 000021 — Interest Learning Extensions (Additive)

```sql
-- Additive columns on existing courses table
ALTER TABLE courses ADD COLUMN access_type VARCHAR(20) DEFAULT 'free' CHECK (access_type IN ('free','premium'));
-- NO marketplace_status column — CourseStatus (draft/published/archived) is sufficient
-- NO creator_id column — educators are creators via existing educator_id
-- NO payment columns — deferred
```

---

## 4. Backend API Design

### 4.1 Academic Learning (`/api/v1/academic/`)

| Endpoint | Method | Auth | Purpose |
|----------|--------|------|---------|
| `/programmes` | GET | Optional | List programmes (public published + auth filtered) |
| `/programmes` | POST | CurriculumLead/InstitutionRep | Create programme |
| `/programmes/:id` | GET | Optional | Get programme with full hierarchy |
| `/programmes/:id` | PUT | Owner | Update programme |
| `/programmes/:id/submit` | POST | Owner | Submit for review |
| `/programmes/:id/approve` | POST | Admin/CurriculumLead | Approve (→ published) |
| `/programmes/:id/reject` | POST | Admin/CurriculumLead | Reject (→ draft) |
| `/programmes/:id/enroll` | POST | Learner | Enrol in programme (free) |
| `/segments/:id/grades` | GET | Optional | List grades in segment |
| `/grades/:id/subjects` | GET | Optional | List subjects |
| `/subjects/:id/topics` | GET | Optional | List topics |
| `/topics/:id/subtopics` | GET | Optional | List subtopics |
| `/topics/:id/resources` | GET | Enrolled/Instructor | List learning resources (respects access_type) |
| `/topics/:id/resources` | POST | Instructor | Add resource (topic-level) |
| `/subtopics/:id/resources` | GET | Enrolled/Instructor | List learning resources (respects access_type) |
| `/subtopics/:id/resources` | POST | Instructor | Add resource (subtopic-level) |
| `/learners/me/programmes` | GET | Learner | My enrolled programmes |
| `/learners/me/progress` | GET | Learner | Progress across subtopics/resources |

**Topic-Level Practice/Quizzes (Formative — MVP):**
| Endpoint | Method | Auth | Purpose |
|----------|--------|------|---------|
| `/topics/:id/practice/questions` | GET | Enrolled | List published practice questions for topic |
| `/topics/:id/practice/attempt` | POST | Enrolled | Start practice attempt (no expiry) |
| `/attempts/practice/:attemptId/answer` | POST | Learner | Submit answer (auto-grade, instant feedback) |
| `/attempts/practice/:attemptId/complete` | POST | Learner | Mark attempt complete |
| `/attempts/practice/:attemptId` | GET | Learner | Get attempt result with explanations |
| `/learners/me/practice` | GET | Learner | My practice attempt history |

### 4.2 Exam Preparation (`/api/v1/academic/exams/`) — Within Academic

**Previous-Year Papers** (Document-based):
| Endpoint | Method | Auth | Purpose |
|----------|--------|------|---------|
| `/exams` | GET | Optional | List exams (filters: programme, grade, subject) |
| `/exams/:id` | GET | Optional | Exam detail with papers |
| `/exams/:id/previous-year-papers` | GET | Optional | List previous-year papers for exam |
| `/previous-year-papers/:id` | GET | Access granted | Paper detail with materials list |
| `/previous-year-papers/:id/materials/:materialId` | GET | Access granted | Get signed URL for material (view/download) |

**Mock Examinations** (Structured, timed):
| Endpoint | Method | Auth | Purpose |
|----------|--------|------|---------|
| `/exams/:id/mock-exams` | GET | Optional | List mock exams for exam |
| `/mock-exams/:id` | GET | Access granted | Mock exam detail with sections/questions (NO answers) |
| `/mock-exams/:id/attempt` | POST | Learner | Start attempt (creates attempt with expires_at) |
| `/attempts/:attemptId` | GET | Learner | Get attempt status |
| `/attempts/:attemptId/questions` | GET | Learner | Get questions for active attempt (timed) |
| `/attempts/:attemptId/answer` | POST | Learner | Submit answer (auto-grade MCQ/true_false/numerical; upsert) |
| `/attempts/:attemptId/submit` | POST | Learner | Complete attempt, finalize scoring (idempotent, transactional) |
| `/attempts/:attemptId/result` | GET | Learner | Get result with explanations (auto-graded only) |
| `/learners/me/attempts` | GET | Learner | My mock exam attempt history |

### 4.3 Interest Learning — Extends Existing Course API

**No new marketplace endpoint family.** Existing `/api/v1/courses/*` endpoints are extended:

| Endpoint | Method | Auth | Changes |
|----------|--------|------|---------|
| `/courses` | GET | Optional | Add `access_type` filter to catalog |
| `/courses/:id` | GET | Optional | Return `access_type`; respect it for content access |
| `/courses/:id/enroll` | POST | Learner | Free: enroll; Premium: return 403 "Contact admin for access" |
| `/courses/:id/materials` | GET | Enrolled/Owner | Respect `access_type` for file URLs |
| `/courses/:id/modules/:moduleId/lessons/:lessonId/materials` | GET | Enrolled/Owner | Respect `access_type` for file URLs |
| `/educator/courses` | GET | Educator | Unchanged (existing) |
| `/educator/courses/:id/manage` | GET | Educator | Unchanged (existing) |

### 4.4 Parent-Learner API (`/api/v1/parents/`)

| Endpoint | Method | Auth | Purpose |
|----------|--------|------|---------|
| `/parents/invite` | POST | Parent | Invite learner (by email) |
| `/parents/invitations` | GET | Parent | List sent invitations |
| `/parents/invitations/:id/accept` | POST | Learner | Accept invitation |
| `/parents/invitations/:id/reject` | POST | Learner | Reject invitation |
| `/parents/invitations/:id/revoke` | POST | Parent | Revoke pending invitation |
| `/parents/learners` | GET | Parent | List linked learners |
| `/parents/learners/:learnerId/progress` | GET | Parent | View learner's programme progress, exam attempts, course enrollments (read-only) |
| `/parents/learners/:learnerId/remove` | POST | Parent | Remove learner link (revocation) |

### 4.5 Media Access API (`/api/v1/media/`)

| Endpoint | Method | Auth | Purpose |
|----------|--------|------|---------|
| `/media/upload` | POST | Educator/Admin | Request upload URL (returns file_id, upload_url, bucket: public/private) |
| `/media/private/:resourceType/:resourceId/:materialId` | GET | Access granted | Stream private file (auth via `CanAccessContent`) |
| `/media/public/:resourceType/:resourceId/:materialId` | GET | Optional | Stream public file (no auth) |

### 4.6 API Conventions (Consistent with Existing)

- **Base**: `/api/v1/{domain}/`
- **Auth**: `Authorization: Bearer <jwt>` (middleware `Authenticate`)
- **Optional Auth**: `AuthenticateOptional` for public listings
- **Pagination**: `page`, `limit` (default 20, max 100)
- **Filters**: Query params (`status`, `category_id`, `search`, `access_type`, etc.)
- **Responses**: `response.Success(data)` / `response.Error(message)`
- **Errors**: 400, 401, 403, 404, 500 with structured error codes

---

## 5. Access Control (Simple, Admin-Configurable, No Payment)

### 5.1 Access Model

**Single source of truth:** `access_type` column on each content table (`learning_resources`, `previous_year_papers`, `mock_exams`, `topic_practice_questions`, `courses`).

**Global defaults:** Managed via admin UI (a simple "default access type" setting per resource type), not via database rows with zero UUIDs.

```go
// Service-layer enforcement (single point)
func CanAccessContent(ctx, learnerID, resourceType, resourceID) (bool, error) {
    // 1. Fetch content record and read its access_type
    // 2. If free → allow
    // 3. If premium → check if learner has granted access (future: entitlement table)
    //    For now: premium = blocked with "Contact admin for access" message
    // 4. Log check to audit_logs
    // 5. Return allow/deny
}
```

### 5.2 Content-Level Access Matrix

| Content Type | Default Access | Premium = | Admin Config |
|--------------|----------------|-----------|--------------|
| Programme | Free enrollment | N/A | N/A |
| Learning Resource | Free | Blocked (view/download) | Per resource |
| Previous-Year Paper | Free | Blocked (view/download materials) | Per paper |
| Mock Exam | Free | Blocked (start attempt) | Per mock exam |
| Topic Practice Quiz | Free | Blocked (start attempt) | Per question set |
| Interest Learning Course | Free enrollment | Blocked (enroll) | Per course |

**No payment gateway, no checkout, no subscription, no payout logic in current scope.**

### 5.3 Media File Protection

**Problem:** Current `router.Static("/uploads", "./uploads")` at `backend/internal/api/http/router.go:47` serves all files under `./uploads` publicly.

**Solution:**
1. **Reorganize upload directory structure:**
   ```
   ./uploads/public/           -- served by existing router.Static("/uploads", "./uploads")
   ./storage/private/          -- NOT served statically; accessed only via authenticated endpoint
   ```
2. **Existing public uploads continue working** — course materials for published courses, institution logos remain in `./uploads/public/`
3. **Premium media stored in private bucket** — `./storage/private/` (outside static serve path)
4. **Serve private media via authenticated endpoint:**
   ```
   GET /api/v1/media/private/:resourceType/:resourceId/:materialId
   ```
   - Validates user access via `CanAccessContent`
   - Streams file directly (sets `Content-Disposition: inline` or `attachment`)
   - OR returns short-lived signed URL (configurable TTL, default 15 min) for direct download
5. **Upload flow:**
   - Educator/admin uploads to `/api/v1/media/upload` → returns `file_id` + `upload_url` + `bucket`
   - File stored in appropriate bucket based on content's `access_type`
   - Content record references `file_id`
6. **No S3/Redis/Queue mandated** — local filesystem implementation first; abstraction interface for future cloud migration.

---

## 6. Roles & Content Approval Workflow

### 6.1 Role Taxonomy (Existing — Verified)

| Category | Roles | Source |
|----------|-------|--------|
| **Platform Roles** | `admin`, `student`, `content-creator`, `curriculum-lead` | Migration `000001` (`roles`, `permissions`, `role_permissions`) |
| **Institution Roles** | `institution_representative`, `institution_educator` | Migrations `000013`, `000014` (`institution_roles`, `institution_role_permissions`) |
| **User Profiles** | `LearnerProfile`, `EducatorProfile`, `ParentProfile`, `InstitutionRepresentativeProfile` | `backend/internal/modules/auth/domain/model.go` |

**No new roles added.** Existing roles cover all workflows:
- Educators (platform `content-creator` + institution `institution_educator`) create mock exams, practice quizzes, and Interest Learning courses
- Curriculum leads (platform `curriculum-lead`) manage academic hierarchy
- Admins (platform `admin`) approve/reject and manage access policies
- Institution representatives (institution `institution_representative`) manage institution's programmes/content

### 6.2 Authorization Matrix

| Content Type | Create | Edit Own | Submit for Review | Review | Approve/Reject | Publish | Archive | Manage Access |
|--------------|--------|----------|-------------------|--------|----------------|---------|---------|---------------|
| **Programme** | CurriculumLead, InstitutionRep | CurriculumLead, InstitutionRep | CurriculumLead, InstitutionRep | Admin, CurriculumLead | Admin | Admin | Admin | Admin |
| **Segment/Grade/Subject** | CurriculumLead, InstitutionRep | Same | Same | CurriculumLead, Admin | CurriculumLead, Admin | Auto on parent publish | Admin | N/A |
| **Topic/Subtopic** | CurriculumLead, InstitutionRep, Assigned Educator | Same | Same | CurriculumLead, Admin | CurriculumLead, Admin | Auto on parent publish | Admin | N/A |
| **Learning Resource** | Assigned Educator | Same | Educator | CurriculumLead, Admin | CurriculumLead, Admin | Auto on approve | Educator, Admin | Admin |
| **Previous-Year Paper** | Admin | Admin | Admin | Admin | Admin | Admin | Admin | Admin |
| **Mock Exam** | Educator (assigned) | Same | Educator | CurriculumLead, Admin | CurriculumLead, Admin | Auto on approve | Educator, Admin | Admin |
| **Mock Question** | Educator (assigned) | Same | Educator | CurriculumLead, Admin | CurriculumLead, Admin | Auto on approve | Educator, Admin | Admin |
| **Topic Practice Question** | Assigned Educator | Same | Educator | CurriculumLead, Admin | CurriculumLead, Admin | Auto on approve | Educator, Admin | Admin |
| **Interest Learning Course** | Educator | Same | Educator | Admin | Admin | Auto on approve | Educator, Admin | Admin |

**Status flow (Academic & Exam Prep & Practice):** `draft` → `submitted` → `approved`/`rejected` → `published` (or back to `draft`)
**Status flow (Interest Learning — existing):** `draft` → `published` → `archived` (simpler; preserved for backward compatibility)

**Note:** Interest Learning courses retain their existing simpler lifecycle. The approval workflow applies to new Academic/Exam Prep/Practice content types only.

### 6.3 Institution-Level RBAC (Existing, Extended)

| Permission Code | Academic | Exam Prep | Practice | Interest |
|-----------------|----------|-----------|----------|----------|
| `institution:programmes:manage` | ✅ | | | |
| `institution:programmes:read` | ✅ | | | |
| `institution:exams:manage` | | ✅ (mock exams) | | |
| `institution:exams:read` | | ✅ | | |
| `institution:practice:manage` | | | ✅ | |
| `institution:practice:read` | | | ✅ | |
| `institution:courses:manage` | | | | ✅ |
| `institution:learners:manage` | ✅ | ✅ | ✅ | ✅ |
| `institution:analytics:view` | ✅ | ✅ | ✅ | ✅ |

---

## 7. Frontend Information Architecture

### 7.1 Route Structure

```
/                                    → Landing page
/login, /register                    → Auth
/select-profile                      → Role selection

/academic                            → Academic Learning hub
/academic/programmes                 → Programme catalog (Adadiko Kids, Gamme, Gamme G)
/academic/programmes/[id]            → Programme detail (segments, grades)
/academic/grades/[id]                → Grade view (subjects)
/academic/subjects/[id]              → Subject view (topics)
/academic/topics/[id]                → Topic view (subtopics + resources + practice)
/academic/resources/[id]             → Resource player (PDF, video, interactive)
/academic/exams                      → Exam Preparation hub
/academic/exams/[id]                 → Exam detail (previous-year papers + mock exams)
/academic/exams/[id]/previous-year-papers/[paperId] → Paper detail (materials list)
/academic/exams/[id]/mock-exams/[mockId] → Mock exam detail (info, start attempt)
/academic/exams/attempt/[attemptId]  → Mock exam player (timed, full-screen)
/academic/exams/results/[attemptId]  → Result view with explanations
/academic/practice/[attemptId]       → Practice quiz player (formative, instant feedback)
/academic/my-learning                → Learner dashboard (programmes, progress, exam attempts, practice)

/courses                             → Interest Learning marketplace (existing, extended)
/courses/[id]                        → Course detail (existing, extended)
/courses/[id]/learn                  → Course player (enrolled only, existing)

/educator                            → Educator dashboard (existing)
/educator/courses                    → My courses (existing, unchanged)
/educator/courses/create             → Create course (existing, unchanged)
/educator/courses/[id]/manage        → Manage course (existing, unchanged)
/educator/academic                   → My academic assignments (NEW)
/educator/academic/resources         → Manage resources (NEW)
/educator/academic/mock-exams        → Manage mock exams (NEW)
/educator/academic/practice          → Manage practice quizzes (NEW)

/student                             → Student dashboard (existing + academic/exam/practice tabs)
/student/enrollments                 → My courses (existing)
/student/programmes                  → My academic programmes (NEW)
/student/exams                       → My exam attempts (NEW)
/student/practice                    → My practice attempts (NEW)
/student/certificates                → All certificates (unified)

/parent                              → Parent dashboard (NEW)
/parent/learners                     → My linked learners (NEW)
/parent/learners/[id]                → Learner progress view (NEW)
/parent/invitations                  → Manage invitations (NEW)

/institution                         → Institution dashboard (existing)
/institution/academic                → Institution academic programmes (NEW)
/institution/exams                   → Institution exam management (NEW)
/institution/practice                → Institution practice management (NEW)
/admin                               → Admin dashboard
/admin/access-policies               → Manage free/premium per content item (NEW)
```

### 7.2 Navigation & Layout Patterns

| Domain | Primary Nav | Layout Pattern |
|--------|-------------|----------------|
| **Academic** | Programme → Segment → Grade → Subject → Topic → Subtopic | Drill-down sidebar + breadcrumb, resource panel on right |
| **Exam Prep** | Exam → Previous-Year Papers / Mock Exams → Question | Paper: materials list with view/download; Mock: full-screen timed player, progress bar, flag/review, submit |
| **Practice** | Topic → Questions → Answer → Explanation | Side-by-side question/explanation, progress indicator, retry button |
| **Interest** | Marketplace → Course → Module → Lesson | Course card grid, sticky section tabs (overview/curriculum/materials/reviews) |

### 7.3 Component Reuse Strategy

#### Shared Generic Components (Reuse Across All Domains)

| Component | Current Location | Reuse For |
|-----------|------------------|-----------|
| `EmptyState` | `features/course/components/` | All empty states |
| `ProgressBar` | `features/course/components/` | Subtopic mastery, Mock exam progress, Practice score |
| `CoursePaginator` → `Paginator` | `features/course/components/` | All paginated lists (programmes, papers, mocks, practice, courses) |
| `CourseCardSkeleton` → `CardSkeleton` | `features/course/components/` | All loading skeletons |
| `StatusBadge` | `features/course/components/` | Programme status, Paper status, Mock status, Practice status, Course status |
| `LevelBadge` | `features/course/components/` | Grade level, Mock difficulty, Practice level |
| `RequireRole`/`RequireEducator`/`RequireStudent`/`RequireParent` | `features/course/components/` | All role-gated routes |
| `MaterialList` | `features/course/components/` | Previous-year paper materials, Learning resources |
| `ReviewList`/`ReviewForm` | `features/course/components/` | Resource ratings (future), Paper quality ratings (future) |
| `LessonPlayer` → `MediaViewer` | `features/course/components/` | **Adapt**: PDF viewer, video/audio player for resources & previous-year papers |

#### Domain-Specific Components (Do Not Force Reuse)

| Component | Domain | Reason |
|-----------|--------|--------|
| `CourseCard` | Interest Learning only | Course-specific UI (price, educator, enroll button) |
| `CourseForm` | Interest Learning only | Course-specific fields |
| `ModuleForm`/`LessonForm` | Interest Learning only | Module/lesson specific |
| `AcademicHierarchyNav` | Academic only | Drill-down navigation unique to curriculum |
| `ResourcePlayer` | Academic only | Learning resource playback (PDF, video, interactive) |
| `PreviousYearPaperViewer` | Exam Prep only | Document list with view/download, access indicator |
| `MockExamPlayer` | Exam Prep only | Timed full-screen player with flag, review, submit, auto-submit |
| `QuestionRenderer` | Exam Prep / Practice | MCQ, True/False, Numerical input (MVP) |
| `ExamTimer` | Exam Prep only | Server-sync countdown with warnings, auto-submit |
| `ResultBreakdown` | Exam Prep only | Section scores, question review with explanations |
| `PracticePlayer` | Practice only | Formative player: instant feedback, explanation, retry, no timer |
| `AccessPolicyAdmin` | Admin only | Toggle free/premium per content item |

---

## 8. Implementation Roadmap (Refined)

### Phase 1: Foundation & Academic Curriculum (Weeks 1-3)

| Area | Deliverables |
|------|--------------|
| **Database** | Migrations `000017_academic_curriculum` + `000018_shared_infrastructure` (audit_logs) |
| **Backend** | Academic module: models, repository interface/implementation, service with CRUD for full hierarchy; programme enrollment; `CanAccessContent` helper; seed Adadiko Kids, Gamme, Gamme G programmes with SRS grade groupings; media upload endpoint; private file streaming endpoint |
| **Frontend** | Route structure for `/academic/*`; `AcademicHierarchyNav`; programme catalog with 3 seed programmes; drill-down pages (segment→grade→subject→topic→subtopic); `ResourcePlayer` (PDF.js, native video/audio); learner programme enrollment; access policy admin UI |
| **Testing** | Unit tests for access control, repository methods; integration test for enrolment flow |
| **Dependencies** | None (new tables only) |
| **Acceptance** | Can create full hierarchy via API; learner enrols in Adadiko Kids; views free resources; premium resources blocked with indicator; admin toggles free/premium per resource; private media streaming works |

### Phase 2: Exam Preparation & Topic Practice (Weeks 4-6)

| Area | Deliverables |
|------|--------------|
| **Database** | Migration `000019_exam_preparation` (separate previous-year papers + mock exams) + `000020_topic_practice_quizzes` (formative practice) |
| **Backend** | Previous-year papers: CRUD, material upload (reuse media), access control; Mock exams: CRUD for mock/section/question (MVP: MCQ, True/False, Numerical), attempt lifecycle (start, answer submit with upsert, complete, auto-submit on timeout), auto-grading for 3 types, attempt history; result view with explanations; Topic practice: CRUD for questions, attempt lifecycle (no expiry, unlimited retries), instant feedback, auto-grading |
| **Frontend** | Exam hub; Previous-year paper listing + detail with materials list (view/download); Mock exam listing + detail; `MockExamPlayer` (timed, full-screen, flag/review, auto-submit); `QuestionRenderer` (3 types); `ResultBreakdown`; attempt history page; Practice: `PracticePlayer` (side-by-side question/explanation, retry, no timer); admin mock exam/practice creation UI |
| **Testing** | Critical: timing accuracy, auto-grade correctness, auto-submit on timeout, answer persistence (upsert), access control on premium papers/mocks/practice |
| **Dependencies** | Phase 1 (access policies, programmes/grades/subjects for exam linking) |
| **Acceptance** | Admin uploads previous-year paper PDFs; learner views free papers, blocked from premium; educator creates mock exam with 3 question types; learner completes timed attempt, gets auto-graded result immediately; admin toggles free/premium per paper/mock; practice quizzes work with instant feedback and retries |

### Phase 3: Interest Learning Marketplace Evolution (Weeks 7-9)

| Area | Deliverables |
|------|--------------|
| **Database** | Migration `000021_interest_learning_extensions` (add `access_type` to `courses`) |
| **Backend** | Marketplace catalog endpoint (filters: access_type, category, rating); course detail with access_type; enrollment for free courses; premium course → 403 "Contact admin for access"; lesson/material access respects `access_type`; educator dashboard unchanged (existing `/educator/courses/*`); creator profile = existing educator profile |
| **Frontend** | Marketplace catalog (`Paginator`, `CardSkeleton`, `StatusBadge` reused); course detail with access indicator; unified learner dashboard (tabs: Courses, Programmes, Exams, Practice); educator dashboard unchanged |
| **Testing** | Marketplace filters, free enrollment flow, premium request placeholder, no regression in existing educator workflows, lesson/material access control |
| **Dependencies** | Phase 1 (audit_logs), existing Course Management (preserved) |
| **Acceptance** | Learner browses marketplace, enrolls in free courses, sees premium indicator; existing `/educator/courses` workflows 100% functional; admin toggles course free/premium; lesson materials enforce access_type |

### Phase 4: Parent–Learner & Integration (Weeks 10-11)

| Area | Deliverables |
|------|--------------|
| **Database** | No new migrations (existing `learner_parents` table covers relationships); add `status` column to `learner_parents` (pending/accepted/rejected) if needed for invitation flow |
| **Backend** | Parent-learner relationship API: invite/accept/reject/revoke, status, parent view of learner progress (programmes, exam attempts, practice, courses); authorization checks |
| **Frontend** | Parent dashboard tab; learner invitation flow (email + in-app); parent view of permitted academic progress and results |
| **Testing** | Parent-learner invitation flow, authorization boundaries, no data leakage |
| **Dependencies** | Phase 1-3 |
| **Acceptance** | Parent invites learner, learner accepts; parent views learner's programme progress, exam results, and practice scores; parent cannot access learner's private data |

### Phase 5: Integration, Testing & Release (Weeks 12-13)

| Area | Deliverables |
|------|--------------|
| **Integration** | Cross-domain navigation, unified search (basic), unified progress dashboard |
| **Performance** | Query optimization, indexes, caching for access policies |
| **Accessibility** | WCAG 2.1 AA audit on all new pages |
| **Testing** | E2E tests for critical paths (enrolment → learning → mock attempt → result), load testing |
| **Documentation** | API docs (Swagger), user guides, developer onboarding |
| **Rollout** | Feature flags: internal → beta institutions → public |
| **Acceptance** | Both learning paths functional end-to-end; no regressions in existing Course Management; access control enforced backend; audit trail complete |

---

## 9. Migration Sequencing Summary

| Order | Migration | Phase | Runs With | Depends On |
|-------|-----------|-------|-----------|------------|
| 1 | `000017_academic_curriculum` | 1 | `000018` | None |
| 2 | `000018_shared_infrastructure` | 1 | `000017` | None |
| 3 | `000019_exam_preparation` | 2 | `000020` | `000017` (exams reference programmes/grades/subjects) |
| 4 | `000020_topic_practice_quizzes` | 2 | `000019` | `000017` (questions reference topics) |
| 5 | `000021_interest_learning_extensions` | 3 | — | None (additive columns) |

**All migrations are additive, non-breaking, with `down.sql` rollback.**

---

## 10. Open Decisions Requiring Stakeholder Confirmation

| # | Decision | Options | Notes |
|---|----------|---------|-------|
| 1 | **Payment Provider** | Stripe, Chapa, PayPal, custom, multiple | Future phase only |
| 2 | **Revenue Split Model** | Fixed %, tiered %, flat fee, hybrid | Future phase only |
| 3 | **Subscription Model** | Per-creator, platform-wide, hybrid, none | Future phase only |
| 4 | **Free Tier Limits** | Unlimited free, N free/month, freemium modules, time-limited | Future phase only |
| 5 | **Institution White-Label** | Subdomain, path, custom domain | Future phase only |
| 6 | **Content Portability** | SCORM, Common Cartridge, proprietary | Future phase only |
| 7 | **Real-time Collaboration** | None, live cursors, co-editing | Future phase only |
| 8 | **Mobile Apps** | PWA, React Native, Flutter, none | Future phase only |
| 9 | **Analytics Platform** | PostHog, Amplitude, Mixpanel, custom | Future phase only |
| 10 | **Exam Proctoring** | None, webcam, screen capture, AI monitoring | Future phase only |
| 11 | **AI-Assisted Grading** | None, suggest score, auto-grade essays | Future phase only |
| 12 | **Previous-Year Paper → Mock Conversion** | Manual, automated (OCR + parsing), not supported | Future enhancement |
| 13 | **Mock Exam Question Types (beyond MVP)** | Add Essay, Fill-in-blank | Requires manual grading workflow |
| 14 | **Topic Practice Question Types (beyond MVP)** | Add Essay, Fill-in-blank | Requires manual grading workflow |
| 15 | **Parent-Learner Invitation Flow Details** | Email only, in-app + email, approval required | Current `learner_parents` table supports it; may need `status` column |

**All decisions are explicitly deferred.** Current implementation uses simple admin-configurable access policies only.

---

## 11. Risk Assessment & Mitigation

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| **Scope creep** | High | High | Strict phase gates; feature flags; no new features within phase |
| **Exam timing accuracy** | Medium | High | Server-authoritative `expires_at`; integration tests with clock mocking |
| **Access control bypass** | Low | Critical | Enforcement in service layer; audit logs on every check |
| **Data migration failures** | Low | Critical | Dry-run on staging; automated rollback scripts; feature flags |
| **Performance: unified progress** | Medium | Medium | Materialized views; async computation; Redis caching for access policies (future) |
| **Academic taxonomy maintenance** | Medium | Low | Admin UI for curriculum leads; versioning; CSV import/export |
| **Mobile exam experience** | Medium | Medium | Responsive `MockExamPlayer`; PWA offline not in MVP |
| **Regulatory (education data)** | Low | High | GDPR/COPPA review; data processing agreements; `DeletedAt` for right to erasure |
| **Team bandwidth** | High | High | Prioritize Phase 1-2; Phase 3-5 can slip; hire contractors for UI |

---

## 12. Success Metrics (KPIs) — Proposed Targets Requiring Validation

| Domain | Metric | Target (6 months post-MVP) | Status |
|--------|--------|----------------------------|--------|
| **Academic** | Programmes published | 3 (Adadiko Kids, Gamme, Gamme G) + configurable additions | Proposed |
| | Learners enrolled in programmes | 5,000+ | Proposed |
| | Subtopic completion rate | >60% | Proposed |
| **Exam Prep** | Previous-year papers available | 100+ | Proposed |
| | Mock exams created | 50+ | Proposed |
| | Mock attempt completion rate | >70% | Proposed |
| | Auto-graded result accuracy | >99.9% | Proposed |
| **Practice** | Practice question sets available | 200+ | Proposed |
| | Practice attempt completion rate | >80% | Proposed |
| | Practice average retry rate | 2-3 retries | Proposed |
| **Interest** | Active educators publishing courses | 100+ | Proposed |
| | Courses on marketplace | 500+ | Proposed |
| | Free course enrollment conversion | >20% | Proposed |
| **Platform** | MAU | 25,000+ | Proposed |
| | Access control enforcement | 100% backend | Required |
| | NPS | >40 | Proposed |

*All numerical targets are **proposed** and require stakeholder validation. They are not measured baselines.*

---

## 13. Summary of Changes from v3.1 → v3.2

| Section | Change |
|---------|--------|
| **access_policies table** | **Removed entirely** — single source of truth is `access_type` column on each content table. All references in migrations, roadmap, API, and components removed. |
| **Private media security** | Fixed: private files stored in `./storage/private/` (outside `router.Static` path); authenticated streaming endpoint `/api/v1/media/private/...` with `CanAccessContent` check. |
| **Approval states** | Reconciled with database: all new content tables use `status` CHECK constraint with `draft|submitted|approved|rejected|published|archived`. Interest Learning retains existing `draft|published|archived`. |
| **Academic resource schema** | **Unified model**: single `learning_resources` table with nullable `subtopic_id`. `topic_resources` table removed. Topic-level resources = `subtopic_id IS NULL`. Check constraint enforces exactly one parent. |
| **Topic-level practice/quizzes** | Added to Academic Learning MVP: `topic_practice_questions`, `topic_practice_attempts`, `topic_practice_answers` tables; separate from mock exams (no timer, unlimited retries, instant feedback). |
| **learner_parents table** | Verified: exists in migration `000002` with composite PK, trigger for max 2 parents. Repository methods exist. Added invitation/approval/revocation API and frontend workflow. |
| **Mock exam answer persistence** | Strengthened: `UNIQUE (attempt_id, question_id)` on `mock_question_responses`; upsert semantics; ownership + expiry validation before accept; transactional idempotent submit; published questions/keys stable during attempts; section `duration_min` removed. |
| **Premium access enforcement** | Extended to existing endpoints: `/courses/:id/enroll`, `/courses/:id/materials`, `/courses/:id/modules/:moduleId/lessons/:lessonId/materials` all respect `access_type`. |
| **Removed legacy references** | All `AccessPolicy CRUD`, `access_policies` table, "premium request placeholder" removed. |
| **Migration/table summaries** | Updated all migration references, dependencies, phase assignments, and table counts. |
| **Terminology** | Corrected "three domains" → "two learning paths" with Exam Preparation nested under Academic. |

---

## 14. Appendices

### 14.1 Verified File Path Reference

```
Backend (Verified Existing):
├── backend/internal/modules/course/
│   ├── domain/model.go                          # 9 models, constants
│   ├── repository/interface.go                  # 88-method interface
│   ├── repository/repository.go                 # GORM implementation
│   ├── service/service.go                       # Business logic (~36K characters)
│   └── handler.go                               # 35+ handlers (~40K characters)
├── backend/internal/modules/auth/
│   ├── domain/model.go                          # User + 4 profiles, LearnerParent
│   └── repository/gorm_repository.go            # learner_parents CRUD methods
├── backend/internal/modules/institution/
│   ├── domain/model.go                          # Institution, Membership, Roles
│   └── service/service.go                       # RBAC, invitations
├── backend/internal/infrastructure/middleware/auth.go  # JWT middleware
├── backend/internal/api/http/router.go                        # Route registration, router.Static("/uploads", "./uploads") at line 47
├── backend/internal/infrastructure/security/jwt.go           # JWT implementation
└── backend/db/migrations/000016_create_course_management.up.sql

Frontend (Verified Existing):
├── frontend/src/types/course.ts                                          # All TS types
├── frontend/src/features/course/services/courseService.ts               # 38 API methods
├── frontend/src/features/course/components/                             # 21 components
├── frontend/src/app/courses/                                             # Public pages
├── frontend/src/app/educator/courses/                                    # Educator pages
├── frontend/src/app/student/                                             # Student pages
├── frontend/src/features/dashboard/components/                          # Dashboards
└── frontend/src/constants/routes.ts                                      # Route constants
```

### 14.2 Verified Database Tables (Existing)

| Table | Purpose | Status |
|-------|---------|--------|
| `course_categories` | Categorization | ✅ Implemented & Tested |
| `courses` | Core course | ✅ Implemented & Tested |
| `course_modules` | Modules | ✅ Implemented & Tested |
| `lessons` | Lessons | ✅ Implemented & Tested |
| `enrollments` | Learner→Course | ✅ Implemented & Tested |
| `lesson_progress` | Learner→Lesson | ✅ Implemented & Tested |
| `course_certificates` | Certificates | ✅ Implemented & Tested |
| `course_reviews` | Reviews | ✅ Implemented & Tested |
| `course_materials` | Course files | ✅ Implemented & Tested |
| `lesson_materials` | Lesson files | ✅ Implemented & Tested |
| `roles` | Platform roles | ✅ Implemented |
| `permissions` | Platform permissions | ✅ Implemented |
| `role_permissions` | Role→Permission mapping | ✅ Implemented |
| `institutions` | Institutions | ✅ Implemented |
| `institution_roles` | Institution-scoped roles | ✅ Implemented |
| `institution_role_permissions` | Institution role→permission | ✅ Implemented |
| `educator_institution_memberships` | Educator↔Institution | ✅ Implemented |
| `educator_membership_roles` | Membership→InstitutionRole | ✅ Implemented |
| `institution_educator_invitations` | Invitations | ✅ Implemented |
| `learner_parents` | Parent↔Learner | ✅ Implemented (table + trigger + repository methods; NO API/handlers) |
| `institution_representative_profiles` | Rep profiles | ✅ Implemented |

### 14.3 New Tables Summary (Planned)

| Migration | Tables | Count |
|-----------|--------|-------|
| 000017 | programmes, segments, grades, subjects, topics, subtopics, learning_resources, programme_enrollments, learner_subtopic_progress | 9 |
| 000018 | audit_logs | 1 |
| 000019 | exams, previous_year_papers, previous_year_paper_materials, mock_exams, mock_exam_sections, mock_exam_questions, mock_exam_attempts, mock_question_responses | 8 |
| 000020 | topic_practice_questions, topic_practice_attempts, topic_practice_answers | 3 |
| 000021 | (add col to courses: access_type) | 0 new + 1 col |
| **Total New Tables** | | **21** |

---

## 15. Document Control

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-11-17 | Architecture Team | Initial plan (3 domains, payment assumptions) |
| 2.0 | 2026-11-17 | Architecture Team | 2 learning paths, Exam Prep in Academic, payment deferred |
| 3.0 | 2026-11-17 | Architecture Team | Payment removed, paper types split, Adadiko programmes, roles clarified, migrations fixed, components refined |
| 3.1 | 2026-11-17 | Architecture Team | Migration numbering fixed, SRS programme definitions, role taxonomy documented, content approval states reconciled, single access control source, media protection defined, Course Management preservation explicit, academic hierarchy explicit, Exam Prep nested correctly, mock exam simplified, parent-learner restored, MVP complexity reduced, roadmap terminology corrected, KPIs labeled proposed |
| 3.2 | 2026-11-17 | Architecture Team | Removed access_policies entirely; fixed private media security; reconciled approval states with DB schemas; unified academic resource model; added topic-level practice quizzes; verified learner_parents and defined workflows; strengthened mock exam answer persistence; extended premium enforcement to existing endpoints; removed all legacy references; corrected migration summaries; fixed "three domains" wording |

---

**Status**: Ready for stakeholder review. No code or database modifications made.