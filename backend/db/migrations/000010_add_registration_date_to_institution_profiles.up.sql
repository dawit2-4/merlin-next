-- Add registration_date column to institution_profiles table
ALTER TABLE institution_profiles
    ADD COLUMN IF NOT EXISTS registration_date DATE;
