DROP INDEX IF EXISTS idx_institution_profiles_verified_by;
DROP INDEX IF EXISTS idx_institution_profiles_verification_status;

ALTER TABLE institution_profiles
    DROP COLUMN IF EXISTS verified_by,
    DROP COLUMN IF EXISTS verification_status;

DROP INDEX IF EXISTS idx_ivd_reviewed_by;

ALTER TABLE institution_verification_documents
    DROP CONSTRAINT IF EXISTS chk_ivd_review_status;

ALTER TABLE institution_verification_documents
    ADD CONSTRAINT chk_ivd_review_status CHECK (review_status IN ('pending', 'accepted', 'rejected'));

ALTER TABLE institution_verification_documents
    DROP COLUMN IF EXISTS reviewed_at,
    DROP COLUMN IF EXISTS reviewed_by;
