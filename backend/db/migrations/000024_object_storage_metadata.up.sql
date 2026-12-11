-- P2: Real object storage metadata (AdadiNEXT approved plan).
-- Up migration: 000024_object_storage_metadata
-- - storage_key / storage_driver / checksum / upload_status on both
--   material tables. Files themselves live in the object store
--   (LocalDiskStore for dev, S3/MinIO via minio-go); the DB only stores
--   metadata. Access stays behind the existing authorized
--   ServePrivateFile proxy — no presigned public URLs are stored.
-- - storage_uploads tracks pending uploads so the orphan-cleanup sweeper
--   can delete objects that were stored but never attached to a material
--   (or whose material was deleted). Non-destructive: existing rows keep
--   upload_status='confirmed' with their legacy file_url.

ALTER TABLE course_materials
ADD COLUMN IF NOT EXISTS storage_key VARCHAR(500),
ADD COLUMN IF NOT EXISTS storage_driver VARCHAR(20) NOT NULL DEFAULT 'local'
    CHECK (storage_driver IN ('local', 's3')),
ADD COLUMN IF NOT EXISTS checksum VARCHAR(64),
ADD COLUMN IF NOT EXISTS upload_status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
    CHECK (upload_status IN ('pending', 'confirmed', 'failed', 'orphaned'));

CREATE INDEX IF NOT EXISTS idx_course_materials_storage_key ON course_materials (storage_key);
CREATE INDEX IF NOT EXISTS idx_course_materials_upload_status ON course_materials (upload_status);

ALTER TABLE lesson_materials
ADD COLUMN IF NOT EXISTS storage_key VARCHAR(500),
ADD COLUMN IF NOT EXISTS storage_driver VARCHAR(20) NOT NULL DEFAULT 'local'
    CHECK (storage_driver IN ('local', 's3')),
ADD COLUMN IF NOT EXISTS checksum VARCHAR(64),
ADD COLUMN IF NOT EXISTS upload_status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
    CHECK (upload_status IN ('pending', 'confirmed', 'failed', 'orphaned'));

CREATE INDEX IF NOT EXISTS idx_lesson_materials_storage_key ON lesson_materials (storage_key);
CREATE INDEX IF NOT EXISTS idx_lesson_materials_upload_status ON lesson_materials (upload_status);

-- Pending-upload ledger for the orphan-cleanup sweeper.
CREATE TABLE IF NOT EXISTS storage_uploads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    storage_key VARCHAR(500) NOT NULL UNIQUE,
    storage_driver VARCHAR(20) NOT NULL DEFAULT 'local'
        CHECK (storage_driver IN ('local', 's3')),
    owner_type VARCHAR(50) NOT NULL,
    owner_id UUID,
    file_name VARCHAR(500),
    file_type VARCHAR(100),
    file_size BIGINT NOT NULL DEFAULT 0,
    checksum VARCHAR(64),
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'confirmed', 'orphaned')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_storage_uploads_file_size CHECK (file_size >= 0)
);

CREATE INDEX IF NOT EXISTS idx_storage_uploads_status_created ON storage_uploads (status, created_at);
CREATE INDEX IF NOT EXISTS idx_storage_uploads_owner ON storage_uploads (owner_type, owner_id);
