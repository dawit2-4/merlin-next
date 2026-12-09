-- Down migration: 000023_independent_educator_ownership
-- Best effort only: independent courses (institution_id IS NULL) block
-- restoring the NOT NULL constraint, so the down migration refuses to
-- drop the new columns while any independent course exists.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM courses WHERE provider_type = 'independent' AND deleted_at IS NULL) THEN
        RAISE EXCEPTION 'cannot roll back 000023: independent courses exist; reassign or delete them first';
    END IF;
END $$;

DROP INDEX IF EXISTS idx_courses_slug_global;
CREATE UNIQUE INDEX IF NOT EXISTS idx_courses_institution_slug ON courses (LOWER(slug), institution_id) WHERE deleted_at IS NULL;
ALTER TABLE courses DROP CONSTRAINT IF EXISTS chk_courses_learning_objectives;
ALTER TABLE courses DROP CONSTRAINT IF EXISTS chk_courses_provider_institution;
ALTER TABLE courses ALTER COLUMN institution_id SET NOT NULL;
ALTER TABLE courses
DROP COLUMN IF EXISTS provider_type,
DROP COLUMN IF EXISTS skills_stage,
DROP COLUMN IF EXISTS learning_objectives,
DROP COLUMN IF EXISTS thumbnail_storage_key,
DROP COLUMN IF EXISTS thumbnail_storage_driver,
DROP COLUMN IF EXISTS thumbnail_checksum,
DROP COLUMN IF EXISTS thumbnail_file_type,
DROP COLUMN IF EXISTS thumbnail_file_size,
DROP COLUMN IF EXISTS thumbnail_upload_status;
DROP INDEX IF EXISTS idx_courses_provider_type;
DROP INDEX IF EXISTS idx_courses_skills_stage;
