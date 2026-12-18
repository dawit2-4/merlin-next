-- Migration: Update grade_levels schema to match new academic model
-- Fixes column naming issues and adds academic_level_id foreign key
-- This migration is fully idempotent and handles various starting states.

-- ============================================================================
-- FIX 1: Correct column name in academic_levels table
-- The column was created as 'programs_id' but should be 'program_id'
-- ============================================================================
DO $$
BEGIN
    -- Rename programs_id to program_id if the column exists with wrong name
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_name = 'academic_levels' AND column_name = 'programs_id') THEN
        ALTER TABLE academic_levels RENAME COLUMN programs_id TO program_id;
    END IF;
END $$;

-- ============================================================================
-- FIX 2: Add FK constraint for corrected column name
-- ============================================================================
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'fk_academic_levels_program'
    ) THEN
        ALTER TABLE academic_levels
            ADD CONSTRAINT fk_academic_levels_program
            FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE CASCADE;
    END IF;
END $$;

-- ============================================================================
-- Add new columns to grade_levels if they don't exist
-- ============================================================================
ALTER TABLE grade_levels ADD COLUMN IF NOT EXISTS academic_level_id UUID;
ALTER TABLE grade_levels ADD COLUMN IF NOT EXISTS code VARCHAR(50);
ALTER TABLE grade_levels ADD COLUMN IF NOT EXISTS sequence_number INT;
ALTER TABLE grade_levels ADD COLUMN IF NOT EXISTS status VARCHAR(50);

-- ============================================================================
-- Add foreign key constraint for academic_level_id
-- ============================================================================
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'fk_grade_levels_academic_level'
    ) THEN
        ALTER TABLE grade_levels
            ADD CONSTRAINT fk_grade_levels_academic_level
            FOREIGN KEY (academic_level_id) REFERENCES academic_levels(id) ON DELETE CASCADE;
    END IF;
END $$;

-- ============================================================================
-- Populate grade_levels with academic_level_id from existing level_number
-- ============================================================================
-- Map level_number to academic_level records and link grade_levels
DO $$
DECLARE
    level RECORD;
    grade_level_count INT;
BEGIN
    -- Count grade levels needing population
    SELECT COUNT(*) INTO grade_level_count
    FROM grade_levels
    WHERE academic_level_id IS NULL AND deleted_at IS NULL;

    -- Only proceed if there are grade levels to populate
    IF grade_level_count > 0 THEN
        -- Link grade levels to academic levels based on sequence_number
        -- This assumes academic_levels were seeded with level_number-based data
        UPDATE grade_levels gl
        SET academic_level_id = (
            SELECT al.id
            FROM academic_levels al
            WHERE al.deleted_at IS NULL
            AND gl.sequence_number >= COALESCE(al.display_order - 10, 0)
            AND gl.sequence_number <= COALESCE(al.display_order + 10, 999)
            AND al.sequence_number IS NOT NULL
            ORDER BY ABS(gl.sequence_number - COALESCE(al.display_order, 0))
            LIMIT 1
        )
        WHERE gl.academic_level_id IS NULL
        AND gl.deleted_at IS NULL;
    END IF;
END $$;

-- ============================================================================
-- Set default values and populate existing records
-- ============================================================================
ALTER TABLE grade_levels
    ALTER COLUMN status SET DEFAULT 'active';

UPDATE grade_levels
    SET status = 'active'
    WHERE status IS NULL;

-- ============================================================================
-- Populate code and sequence_number from existing data or default
-- ============================================================================
DO $$
BEGIN
    -- If level_number exists, use it
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'grade_levels' AND column_name = 'level_number') THEN
        UPDATE grade_levels
        SET
            code = COALESCE(code, 'LEVEL-' || COALESCE(level_number, 1)),
            sequence_number = COALESCE(sequence_number, level_number, 1)
        WHERE code IS NULL OR sequence_number IS NULL
        AND deleted_at IS NULL;
    ELSE
        -- Default sequence
        UPDATE grade_levels
        SET
            code = COALESCE(code, 'LEVEL-' || id::text),
            sequence_number = COALESCE(sequence_number, 1)
        WHERE code IS NULL OR sequence_number IS NULL
        AND deleted_at IS NULL;
    END IF;
END $$;

-- ============================================================================
-- Make columns NOT NULL (after populating defaults)
-- ============================================================================
ALTER TABLE grade_levels ALTER COLUMN code SET NOT NULL;
ALTER TABLE grade_levels ALTER COLUMN sequence_number SET NOT NULL;
ALTER TABLE grade_levels ALTER COLUMN status SET NOT NULL;

-- ============================================================================
-- Recreate indexes
-- ============================================================================
DROP INDEX IF EXISTS idx_grade_levels_active_order;

-- ============================================================================
-- Add composite unique indexes (for soft-delete pattern)
-- Note: These indexes allow NULL academic_level_id for backwards compatibility
-- ============================================================================
CREATE UNIQUE INDEX IF NOT EXISTS uq_grade_levels_academic_level_code
    ON grade_levels (academic_level_id, code) WHERE deleted_at IS NULL AND academic_level_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_grade_levels_sequence
    ON grade_levels (sequence_number, code) WHERE deleted_at IS NULL AND academic_level_id IS NULL;

-- ============================================================================
-- Add additional indexes
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_grade_levels_academic_level_id ON grade_levels (academic_level_id);
CREATE INDEX IF NOT EXISTS idx_grade_levels_code ON grade_levels (code);
CREATE INDEX IF NOT EXISTS idx_grade_levels_sequence_number ON grade_levels (sequence_number);
CREATE INDEX IF NOT EXISTS idx_grade_levels_status ON grade_levels (status);