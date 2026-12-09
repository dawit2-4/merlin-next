-- PRE-MIGRATION REPORT — run BEFORE applying 000026_single_active_enrollment.
-- This file is NOT auto-applied by migrate.go (it is not a *.up.sql file).
-- It lists every learner with more than one active enrollment for the same
-- course. The migration keeps the OLDEST active enrollment and marks the
-- others 'withdrawn' (reason: migration-cleanup, 000026). Share the
-- affected learners with the team before applying the cleanup.
-- Usage: psql "$DATABASE_URL" -f 000026_duplicate_active_enrollments_report.sql

-- Summary: how many (course, learner) pairs are affected, and how many
-- duplicate rows the migration will withdraw.
SELECT
    COUNT(*) AS affected_pairs,
    SUM(active_count - 1) AS enrollments_to_withdraw
FROM (
    SELECT course_id, learner_id, COUNT(*) AS active_count
    FROM enrollments
    WHERE status = 'active' AND deleted_at IS NULL
    GROUP BY course_id, learner_id
    HAVING COUNT(*) > 1
) dups;

-- Detail: every duplicate active enrollment, oldest first per pair.
-- Rows marked KEEP are retained; rows marked WITHDRAW will be withdrawn.
SELECT
    e.course_id,
    c.title AS course_title,
    e.learner_id,
    u.full_name AS learner_name,
    u.email AS learner_email,
    e.id AS enrollment_id,
    e.enrolled_at,
    e.progress,
    CASE
        WHEN ROW_NUMBER() OVER (
            PARTITION BY e.course_id, e.learner_id
            ORDER BY e.enrolled_at ASC, e.created_at ASC, e.id ASC
        ) = 1 THEN 'KEEP (oldest)'
        ELSE 'WITHDRAW (migration-cleanup 000026)'
    END AS migration_action
FROM enrollments e
JOIN courses c ON c.id = e.course_id
LEFT JOIN users u ON u.id = e.learner_id
WHERE e.status = 'active' AND e.deleted_at IS NULL
  AND (e.course_id, e.learner_id) IN (
      SELECT course_id, learner_id
      FROM enrollments
      WHERE status = 'active' AND deleted_at IS NULL
      GROUP BY course_id, learner_id
      HAVING COUNT(*) > 1
  )
ORDER BY e.course_id, e.learner_id, e.enrolled_at ASC, e.created_at ASC;
