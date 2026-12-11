-- SEPARATELY APPROVED CLEANUP — run manually, only after reviewing
-- 000026_duplicate_active_enrollments_report.sql with the team.
-- This file is NOT auto-applied by migrate.go (it is not a *.up.sql file).
-- It performs the duplicate cleanup that migration 000026 used to run
-- automatically: retain the OLDEST active enrollment per
-- (course_id, learner_id) and mark every other active enrollment
-- 'withdrawn' with a clear migration-cleanup withdrawal_reason.
-- History is preserved: the withdrawn rows are NOT deleted and keep
-- their enrolled_at / progress.
-- Usage: psql "$DATABASE_URL" -f 000026_duplicate_active_enrollments_cleanup.sql
-- Run it BEFORE starting the backend with migration 000026 pending,
-- otherwise 000026 raises an exception and the backend will not start.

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
