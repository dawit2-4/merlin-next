-- Down migration: 000022_create_course_review_history

DROP INDEX IF EXISTS idx_course_review_history_actor_id;
DROP INDEX IF EXISTS idx_course_review_history_created_at;
DROP INDEX IF EXISTS idx_course_review_history_course_id;

DROP TABLE IF EXISTS course_review_history;

-- Restore the 000021 status constraint (without 'inst_pending_review').
ALTER TABLE courses
DROP CONSTRAINT IF EXISTS chk_courses_status;

ALTER TABLE courses
ADD CONSTRAINT chk_courses_status CHECK (status IN (
    'draft', 'published', 'archived', 'pending_review', 'revision_required', 'rejected'
));
