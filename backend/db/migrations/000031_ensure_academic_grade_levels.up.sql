-- Ensure academic_grade_levels table exists with proper constraints
-- This migration verifies and creates the academic_grade_levels table if missing

-- Create table if it doesn't exist
CREATE TABLE IF NOT EXISTS academic_grade_levels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    academic_level_id UUID NOT NULL REFERENCES academic_levels(id) ON DELETE CASCADE,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(100) NOT NULL,
    sequence_number INT NOT NULL,
    description TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);

-- Create indexes if they don't exist
CREATE INDEX IF NOT EXISTS idx_academic_grade_levels_academic_level_id ON academic_grade_levels (academic_level_id);
CREATE INDEX IF NOT EXISTS idx_academic_grade_levels_code ON academic_grade_levels (code);
CREATE INDEX IF NOT EXISTS idx_academic_grade_levels_status ON academic_grade_levels (status);
CREATE INDEX IF NOT EXISTS idx_academic_grade_levels_deleted_at ON academic_grade_levels (deleted_at);

-- Add unique constraints if they don't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'uq_academic_grade_levels_level_code'
        AND conrelid = 'academic_grade_levels'::regclass
    ) THEN
        ALTER TABLE academic_grade_levels
            ADD CONSTRAINT uq_academic_grade_levels_level_code UNIQUE (academic_level_id, code);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'uq_academic_grade_levels_level_sequence'
        AND conrelid = 'academic_grade_levels'::regclass
    ) THEN
        ALTER TABLE academic_grade_levels
            ADD CONSTRAINT uq_academic_grade_levels_level_sequence UNIQUE (academic_level_id, sequence_number);
    END IF;
END
$$;