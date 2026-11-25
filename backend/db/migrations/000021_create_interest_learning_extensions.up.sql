-- Add Interest Learning MVP extensions
-- Up migration: 000021_create_interest_learning_extensions

-- 1. Add access_type to courses (course-level only for MVP)
ALTER TABLE courses
ADD COLUMN IF NOT EXISTS access_type VARCHAR(20) NOT NULL DEFAULT 'free'
    CHECK (access_type IN ('free', 'premium'));

CREATE INDEX IF NOT EXISTS idx_courses_access_type ON courses (access_type);

-- 2. Add review workflow statuses to courses
-- New statuses: pending_review, revision_required, rejected
-- Existing: draft, published, archived
ALTER TABLE courses
DROP CONSTRAINT IF EXISTS chk_courses_status;

ALTER TABLE courses
ADD CONSTRAINT chk_courses_status CHECK (status IN (
    'draft', 'published', 'archived', 'pending_review', 'revision_required', 'rejected'
));

-- 3. Add course review metadata columns
ALTER TABLE courses
ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS review_decision VARCHAR(30),
ADD COLUMN IF NOT EXISTS review_feedback TEXT;

CREATE INDEX IF NOT EXISTS idx_courses_reviewed_by ON courses (reviewed_by);
CREATE INDEX IF NOT EXISTS idx_courses_status ON courses (status);

-- 4. Premium entitlement table (admin-managed, minimal)
CREATE TABLE IF NOT EXISTS course_entitlements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    learner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    granted_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);

-- Partial unique index: only one active (non-deleted) entitlement per course+learner
CREATE UNIQUE INDEX IF NOT EXISTS uq_course_entitlements_course_learner_active
    ON course_entitlements (course_id, learner_id)
    WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_course_entitlements_course_id ON course_entitlements (course_id);
CREATE INDEX IF NOT EXISTS idx_course_entitlements_learner_id ON course_entitlements (learner_id);
CREATE INDEX IF NOT EXISTS idx_course_entitlements_deleted_at ON course_entitlements (deleted_at);

-- 5. Notification types for course review workflow
INSERT INTO permissions (code, module, description, created_at)
VALUES
    ('course:review', 'course', 'Review and approve/reject courses', CURRENT_TIMESTAMP)
ON CONFLICT (code) DO NOTHING;