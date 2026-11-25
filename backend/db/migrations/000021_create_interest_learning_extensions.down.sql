-- Down migration: 000021_create_interest_learning_extensions

-- 1. Drop indexes
DROP INDEX IF EXISTS uq_course_entitlements_course_learner_active;
DROP INDEX IF EXISTS idx_course_entitlements_deleted_at;
DROP INDEX IF EXISTS idx_course_entitlements_learner_id;
DROP INDEX IF EXISTS idx_course_entitlements_course_id;
DROP INDEX IF EXISTS idx_courses_access_type;
DROP INDEX IF EXISTS idx_courses_reviewed_by;
DROP INDEX IF EXISTS idx_courses_status;

-- 2. Remove course_entitlements table
DROP TABLE IF EXISTS course_entitlements;

-- 3. Remove review metadata columns from courses
ALTER TABLE courses
DROP COLUMN IF EXISTS review_feedback,
DROP COLUMN IF EXISTS review_decision,
DROP COLUMN IF EXISTS reviewed_at,
DROP COLUMN IF EXISTS reviewed_by;

-- 4. Restore original status constraint (draft, published, archived only)
ALTER TABLE courses
DROP CONSTRAINT IF EXISTS chk_courses_status;

ALTER TABLE courses
ADD CONSTRAINT chk_courses_status CHECK (status IN ('draft', 'published', 'archived'));

-- 5. Remove access_type column from courses
ALTER TABLE courses
DROP COLUMN IF EXISTS access_type;

-- 6. Remove permission
DELETE FROM permissions WHERE code = 'course:review';