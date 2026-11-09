-- Add review metadata to institution_verification_documents
ALTER TABLE institution_verification_documents
    ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;

-- Update check constraint on review_status to allow 'approved'
ALTER TABLE institution_verification_documents
    DROP CONSTRAINT IF EXISTS chk_ivd_review_status;

ALTER TABLE institution_verification_documents
    ADD CONSTRAINT chk_ivd_review_status CHECK (review_status IN ('pending', 'approved', 'accepted', 'rejected'));

CREATE INDEX IF NOT EXISTS idx_ivd_reviewed_by ON institution_verification_documents (reviewed_by);

-- Add verification status and verified_by to institution_profiles
ALTER TABLE institution_profiles
    ADD COLUMN IF NOT EXISTS verification_status VARCHAR(30) NOT NULL DEFAULT 'unverified',
    ADD COLUMN IF NOT EXISTS verified_by UUID REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_institution_profiles_verification_status ON institution_profiles (verification_status);
CREATE INDEX IF NOT EXISTS idx_institution_profiles_verified_by ON institution_profiles (verified_by);
