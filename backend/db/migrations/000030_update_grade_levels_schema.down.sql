-- Down migration: Revert grade_levels schema changes
-- Removes academic_level_id FK, restores old constraints
-- Note: This does NOT revert the correction from 'programs_id' to 'program_id'
-- in academic_levels table as that would break foreign key relationships

-- 1. Drop new unique indexes
DROP INDEX IF EXISTS uq_grade_levels_academic_level_code;
DROP INDEX IF EXISTS uq_grade_levels_sequence;

-- 2. Drop additional indexes
DROP INDEX IF EXISTS idx_grade_levels_academic_level_id;
DROP INDEX IF EXISTS idx_grade_levels_code;
DROP INDEX IF EXISTS idx_grade_levels_sequence_number;
DROP INDEX IF EXISTS idx_grade_levels_status;

-- 3. Drop foreign key constraint
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'fk_grade_levels_academic_level'
    ) THEN
        ALTER TABLE grade_levels DROP CONSTRAINT fk_grade_levels_academic_level;
    END IF;
END $$;

-- 4. Drop FK constraint for academic_levels if created by this migration
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'fk_academic_levels_program'
    ) THEN
        ALTER TABLE academic_levels DROP CONSTRAINT fk_academic_levels_program;
    END IF;
END $$;

-- 5. Drop new columns
ALTER TABLE grade_levels DROP COLUMN IF EXISTS academic_level_id;
ALTER TABLE grade_levels DROP COLUMN IF EXISTS code;
ALTER TABLE grade_levels DROP COLUMN IF EXISTS sequence_number;
ALTER TABLE grade_levels DROP COLUMN IF EXISTS status;

-- 6. Recreate old index (from migration 000017)
CREATE INDEX IF NOT EXISTS idx_grade_levels_active_order ON grade_levels (is_active, level_number);