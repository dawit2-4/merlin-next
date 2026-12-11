-- Down migration: 000026_single_active_enrollment
-- Restores the old ever-unique (course_id, learner_id) index. It can only
-- be restored if no learner has more than one non-deleted enrollment per
-- course; withdrawn duplicates created by the up migration would block it
-- (delete or re-activate them manually first). The withdrawn rows and
-- their reasons are left in place by this rollback.
DROP INDEX IF EXISTS uq_enrollments_one_active;
DROP INDEX IF EXISTS idx_enrollments_course_learner_status;
CREATE UNIQUE INDEX IF NOT EXISTS idx_enrollments_course_learner
    ON enrollments (course_id, learner_id) WHERE deleted_at IS NULL;
ALTER TABLE enrollments DROP CONSTRAINT IF EXISTS chk_enrollments_status;
ALTER TABLE enrollments
ADD CONSTRAINT chk_enrollments_status CHECK (status IN ('active', 'completed', 'cancelled', 'refunded'));
ALTER TABLE enrollments DROP COLUMN IF EXISTS withdrawal_reason;
