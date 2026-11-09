DROP INDEX IF EXISTS idx_institutions_representative_id;
ALTER TABLE institutions DROP COLUMN IF EXISTS representative_id;
