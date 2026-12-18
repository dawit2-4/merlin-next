-- Drop academic_grade_levels table constraints
-- Down migration for 000023_ensure_academic_grade_levels

-- Drop unique constraints
ALTER TABLE academic_grade_levels
    DROP CONSTRAINT IF EXISTS uq_academic_grade_levels_level_code;

ALTER TABLE academic_grade_levels
    DROP CONSTRAINT IF EXISTS uq_academic_grade_levels_level_sequence;

-- Note: Table is not dropped here as it may be needed by other migrations
-- Use 000018 down migration to drop the table