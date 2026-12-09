-- P4: Single active Skills enrollment (AdadiNEXT approved plan).
-- Up migration: 000026_single_active_enrollment
-- BEFORE applying this migration, run the duplicate report
-- (000026_duplicate_active_enrollments_report.sql) and share the affected
-- learners with the team. This migration then performs the approved
-- cleanup itself, in the same transaction as the index change:
--   * retain the OLDEST active enrollment per (course_id, learner_id);
--   * mark every other active enrollment 'withdrawn' with a clear
--     migration-cleanup withdrawal_reason. History is preserved: the
--     withdrawn rows are NOT deleted and keep their enrolled_at / progress.
--   * 'withdrawn' becomes a legal enrollment status.
-- Afterwards the partial unique index enforces at most one ACTIVE
-- enrollment per (course_id, learner_id); completed / withdrawn /
-- cancelled / refunded enrollments no longer block re-enrollment, so
-- completing or withdrawing frees the active slot. The old
-- (course_id, learner_id) unique index (which blocked any second
-- enrollment ever) is dropped. Enforcement is transactional in the
-- service layer (WithTransaction + unique-violation mapping to 409);
-- the index is the backstop.

-- 1. 'withdrawn' status + withdrawal reason.
ALTER TABLE enrollments
ADD COLUMN IF NOT EXISTS withdrawal_reason TEXT;

ALTER TABLE enrollments
DROP CONSTRAINT IF EXISTS chk_enrollments_status;

ALTER TABLE enrollments
ADD CONSTRAINT chk_enrollments_status CHECK (status IN ('active', 'completed', 'cancelled', 'refunded', 'withdrawn'));

-- 2. Approved duplicate cleanup: keep oldest active, withdraw the rest.
UPDATE enrollments e
SET status = 'withdrawn',
    withdrawal_reason = 'migration-cleanup: duplicate active enrollment (000026); retained oldest active enrollment',
    updated_at = CURRENT_TIMESTAMP
WHERE e.id IN (
    SELECT id FROM (
        SELECT id,
               ROW_NUMBER() OVER (
                   PARTITION BY course_id, learner_id
                   ORDER BY enrolled_at ASC, created_at ASC, id ASC
               ) AS rn
        FROM enrollments
        WHERE status = 'active' AND deleted_at IS NULL
    ) ranked
    WHERE rn > 1
);

-- 3. Replace the ever-unique index with a partial unique index on ACTIVE only.
DROP INDEX IF EXISTS idx_enrollments_course_learner;

CREATE UNIQUE INDEX IF NOT EXISTS uq_enrollments_one_active
    ON enrollments (course_id, learner_id)
    WHERE status = 'active' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_enrollments_course_learner_status
    ON enrollments (course_id, learner_id, status);
