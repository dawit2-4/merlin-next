-- Migration: Fix schema and foreign key for academic_subject_grade_levels table
-- Rename academic_grade_level_id to grade_level_id and add proper FK constraint
-- This migration is fully idempotent

-- ============================================================================
-- Ensure the grade_level_id column exists (rename from academic_grade_level_id if needed)
-- ============================================================================
DO $$
BEGIN
    -- If the column is named incorrectly as academic_grade_level_id, rename it
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'academic_subject_grade_levels'
        AND column_name = 'academic_grade_level_id'
    ) THEN
        ALTER TABLE academic_subject_grade_levels
            RENAME COLUMN academic_grade_level_id TO grade_level_id;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- Ensure the index exists on grade_level_id
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_asgl_grade_level_id
    ON academic_subject_grade_levels (grade_level_id);

-- ============================================================================
-- Ensure foreign key constraint exists on grade_level_id
-- ============================================================================
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'fk_asgl_grade_level_academic_grade_levels'
        AND table_name = 'academic_subject_grade_levels'
        AND constraint_type = 'FOREIGN KEY'
    ) THEN
        ALTER TABLE academic_subject_grade_levels
            ADD CONSTRAINT fk_asgl_grade_level_academic_grade_levels
            FOREIGN KEY (grade_level_id) REFERENCES academic_grade_levels(id) ON DELETE CASCADE;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- Ensure unique constraint on (subject_id, grade_level_id)
-- ============================================================================
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'uq_academic_subject_grade_levels_subject_grade_level'
        AND table_name = 'academic_subject_grade_levels'
        AND constraint_type = 'UNIQUE'
    ) THEN
        ALTER TABLE academic_subject_grade_levels
            ADD CONSTRAINT uq_academic_subject_grade_levels_subject_grade_level
            UNIQUE (subject_id, grade_level_id);
    END IF;
END;
$$ LANGUAGE plpgsql;