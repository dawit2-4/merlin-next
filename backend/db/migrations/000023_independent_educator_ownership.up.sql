-- P1: Independent educator ownership (AdadiNEXT approved plan).
-- Up migration: 000023_independent_educator_ownership
-- - provider_type institution/independent; institution_id becomes nullable
--   (independent educators have no institution).
-- - Skills stage + learning objectives + thumbnail (cover image) fields.
-- - Course slugs become globally unique across all Skills & Interests
--   providers (previously unique per institution only).
-- Non-destructive: existing courses keep provider_type='institution' and
-- their institution_id. No Academic Learning tables are created here.

-- 1. Provider type + Skills stage + learning objectives + thumbnail fields.
ALTER TABLE courses
ADD COLUMN IF NOT EXISTS provider_type VARCHAR(20) NOT NULL DEFAULT 'institution'
    CHECK (provider_type IN ('institution', 'independent')),
ADD COLUMN IF NOT EXISTS skills_stage VARCHAR(20)
    CHECK (skills_stage IS NULL OR skills_stage IN ('stage-1', 'stage-2', 'stage-3', 'stage-4')),
ADD COLUMN IF NOT EXISTS learning_objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS thumbnail_storage_key VARCHAR(500),
ADD COLUMN IF NOT EXISTS thumbnail_storage_driver VARCHAR(20),
ADD COLUMN IF NOT EXISTS thumbnail_checksum VARCHAR(64),
ADD COLUMN IF NOT EXISTS thumbnail_file_type VARCHAR(100),
ADD COLUMN IF NOT EXISTS thumbnail_file_size BIGINT NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS thumbnail_upload_status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
    CHECK (thumbnail_upload_status IN ('pending', 'confirmed', 'failed', 'orphaned'));

CREATE INDEX IF NOT EXISTS idx_courses_provider_type ON courses (provider_type);
CREATE INDEX IF NOT EXISTS idx_courses_skills_stage ON courses (skills_stage);

-- 2. Institution courses must have an institution; independent courses must not
--    be forced to have one. The backend enforces the same rule in CreateCourse.
ALTER TABLE courses
DROP CONSTRAINT IF EXISTS chk_courses_provider_institution;

ALTER TABLE courses
ADD CONSTRAINT chk_courses_provider_institution CHECK (
    (provider_type = 'independent') OR (institution_id IS NOT NULL)
);

-- 3. institution_id becomes nullable (independent educators).
ALTER TABLE courses
ALTER COLUMN institution_id DROP NOT NULL;

-- 4. Slugs globally unique across providers. Existing per-institution
--    duplicates across different institutions would block this index;
--    run the slug-collision check below (in a dry run) before applying:
--      SELECT LOWER(slug), COUNT(*) FROM courses WHERE deleted_at IS NULL
--      GROUP BY LOWER(slug) HAVING COUNT(*) > 1;
DROP INDEX IF EXISTS idx_courses_institution_slug;

CREATE UNIQUE INDEX IF NOT EXISTS idx_courses_slug_global
    ON courses (LOWER(slug)) WHERE deleted_at IS NULL;

-- 5. Learning objectives must be a JSON array of at most 8 strings.
ALTER TABLE courses
DROP CONSTRAINT IF EXISTS chk_courses_learning_objectives;

ALTER TABLE courses
ADD CONSTRAINT chk_courses_learning_objectives CHECK (
    jsonb_typeof(learning_objectives) = 'array'
    AND jsonb_array_length(learning_objectives) <= 8
);
