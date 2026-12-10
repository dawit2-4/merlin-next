-- P4: Single active Skills enrollment (AdadiNEXT approved plan).
-- Up migration: 000026_single_active_enrollment
--
-- FAIL-CLOSED: this migration never withdraws an enrollment by itself.
-- If any learner has more than one active enrollment for the same course,
-- the migration below raises an exception and the backend does NOT start
-- (the schema stays dirty at this version, so the failure is loud, not
-- silent). Before applying it, run the duplicate report
-- (000026_duplicate_active_enrollments_report.sql), review the affected
-- learners with the team, and only then run the separately approved
-- cleanup (000026_duplicate_active_enrollments_cleanup.sql), which
-- withdraws every duplicate except the oldest active enrollment.
-- History is preserved by that cleanup: the withdrawn rows are NOT
-- deleted and keep their enrolled_at / progress.
--
-- Afterwards the partial unique index enforces at most one ACTIVE
-- enrollment per (course_id, learner_id); completed / withdrawn /
-- cancelled / refunded enrollments no longer block re-enrollment, so
-- completing or withdrawing frees the active slot. The old
-- (course_id, learner_id) unique index (which blocked any second
-- enrollment ever) is dropped. Enforcement is transactional in the
-- service layer (WithTransaction + unique-violation mapping to 409);
-- the index is the backstop.
--
-- NOTE: databases that already applied the earlier version of this
-- migration (with the automatic cleanup) are unaffected by this edit —
-- migrations are version-tracked and never re-run. For those databases
-- the cleanup, if any, already happened; check course_review / enrollment
-- history if the affected learners need review.

-- 1. 'withdrawn' status + withdrawal reason.
ALTER TABLE enrollments
ADD COLUMN IF NOT EXISTS withdrawal_reason TEXT;

ALTER TABLE enrollments
DROP CONSTRAINT IF EXISTS chk_enrollments_status;

ALTER TABLE enrollments
ADD CONSTRAINT chk_enrollments_status CHECK (status IN ('active', 'completed', 'cancelled', 'refunded', 'withdrawn'));

-- 2. Fail-closed guard: refuse to proceed while duplicate active
-- enrollments exist. No enrollment is modified here.
DO $$
DECLARE
    duplicate_pairs integer;
BEGIN
    SELECT COUNT(*) INTO duplicate_pairs
    FROM (
        SELECT course_id, learner_id
        FROM enrollments
        WHERE status = 'active' AND deleted_at IS NULL
        GROUP BY course_id, learner_id
        HAVING COUNT(*) > 1
    ) dups;
    IF duplicate_pairs > 0 THEN
        RAISE EXCEPTION 'migration 000026 blocked: % (course, learner) pair(s) have more than one active enrollment. Run 000026_duplicate_active_enrollments_report.sql, review the affected learners, then run 000026_duplicate_active_enrollments_cleanup.sql before starting the backend.', duplicate_pairs;
    END IF;
END $$;

-- 3. Replace the ever-unique index with a partial unique index on ACTIVE only.
DROP INDEX IF EXISTS idx_enrollments_course_learner;

CREATE UNIQUE INDEX IF NOT EXISTS uq_enrollments_one_active
    ON enrollments (course_id, learner_id)
    WHERE status = 'active' AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_enrollments_course_learner_status
    ON enrollments (course_id, learner_id, status);
