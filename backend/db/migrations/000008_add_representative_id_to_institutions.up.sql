-- Add representative_id column to institutions table referencing institution_representative_profiles
ALTER TABLE institutions
    ADD COLUMN representative_id UUID REFERENCES institution_representative_profiles(id) ON UPDATE CASCADE ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_institutions_representative_id ON institutions (representative_id);
