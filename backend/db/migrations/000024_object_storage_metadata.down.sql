-- Down migration: 000024_object_storage_metadata
-- Drops only metadata columns / the upload ledger. Objects already in the
-- store are NOT deleted by this rollback; run the sweeper / manual cleanup
-- if the objects themselves must go.
DROP TABLE IF EXISTS storage_uploads;
ALTER TABLE course_materials
DROP COLUMN IF EXISTS storage_key,
DROP COLUMN IF EXISTS storage_driver,
DROP COLUMN IF EXISTS checksum,
DROP COLUMN IF EXISTS upload_status;
ALTER TABLE lesson_materials
DROP COLUMN IF EXISTS storage_key,
DROP COLUMN IF EXISTS storage_driver,
DROP COLUMN IF EXISTS checksum,
DROP COLUMN IF EXISTS upload_status;
DROP INDEX IF EXISTS idx_course_materials_storage_key;
DROP INDEX IF EXISTS idx_course_materials_upload_status;
DROP INDEX IF EXISTS idx_lesson_materials_storage_key;
DROP INDEX IF EXISTS idx_lesson_materials_upload_status;
