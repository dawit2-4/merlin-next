-- Create course review history (append-only audit trail of every course status transition)
-- Up migration: 000022_create_course_review_history
-- Next number after 000021; applied by backend/internal/infrastructure/database/migrate.go
-- in version order via the .up.sql naming pattern.

CREATE TABLE IF NOT EXISTS course_review_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
    previous_status VARCHAR(30),
    new_status VARCHAR(30) NOT NULL,
    actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    actor_role VARCHAR(50),
    decision VARCHAR(50),
    feedback TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_course_review_history_course_id ON course_review_history (course_id);
CREATE INDEX IF NOT EXISTS idx_course_review_history_created_at ON course_review_history (created_at);
CREATE INDEX IF NOT EXISTS idx_course_review_history_actor_id ON course_review_history (actor_id);

-- Fix pre-existing gap: the status CHECK constraint added by 000021 omits
-- 'inst_pending_review', so SubmitCourseForInstitutionReview would fail in
-- Postgres with a check violation even though the code uses that status.
-- Widen the constraint to every status the backend uses.
ALTER TABLE courses
DROP CONSTRAINT IF EXISTS chk_courses_status;

ALTER TABLE courses
ADD CONSTRAINT chk_courses_status CHECK (status IN (
    'draft', 'published', 'archived', 'pending_review', 'revision_required', 'rejected', 'inst_pending_review'
));
