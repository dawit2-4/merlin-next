-- Down migration: Revert foreign key constraint fix for academic_subject_grade_levels.grade_level_id

-- Drop the unique constraint
ALTER TABLE academic_subject_grade_levels
    DROP CONSTRAINT IF EXISTS uq_academic_subject_grade_levels_subject_grade_level;

-- Drop the foreign key constraint
ALTER TABLE academic_subject_grade_levels
    DROP CONSTRAINT IF EXISTS fk_asgl_grade_level_academic_grade_levels;

-- Drop the index
DROP INDEX IF EXISTS idx_asgl_grade_level_id;

-- Rename the column back to academic_grade_level_id
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'academic_subject_grade_levels'
        AND column_name = 'grade_level_id'
    ) THEN
        ALTER TABLE academic_subject_grade_levels
            RENAME COLUMN grade_level_id TO academic_grade_level_id;
    END IF;
END;
$$ LANGUAGE plpgsql;