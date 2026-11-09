-- 1. institution_verification_requests table
CREATE TABLE IF NOT EXISTS institution_verification_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institution_id UUID NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
    submitted_by UUID REFERENCES institution_representative_profiles(id) ON UPDATE CASCADE ON DELETE SET NULL,
    submitted_by_email VARCHAR(255) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_by UUID REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    review_notes TEXT,
    rejection_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT chk_ivr_status CHECK (status IN ('pending', 'under_review', 'approved', 'rejected', 'requires_information')),
    CONSTRAINT chk_ivr_approved_review CHECK (status != 'approved' OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)),
    CONSTRAINT chk_ivr_rejected_reason CHECK (status != 'rejected' OR (rejection_reason IS NOT NULL AND LENGTH(TRIM(rejection_reason)) > 0)),
    CONSTRAINT chk_ivr_pending_no_review CHECK (status != 'pending' OR (reviewed_by IS NULL AND reviewed_at IS NULL))
);

CREATE INDEX IF NOT EXISTS idx_ivr_institution_id ON institution_verification_requests (institution_id);
CREATE INDEX IF NOT EXISTS idx_ivr_status ON institution_verification_requests (status);
CREATE INDEX IF NOT EXISTS idx_ivr_submitted_by ON institution_verification_requests (submitted_by);
CREATE INDEX IF NOT EXISTS idx_ivr_reviewed_by ON institution_verification_requests (reviewed_by);
CREATE INDEX IF NOT EXISTS idx_ivr_deleted_at ON institution_verification_requests (deleted_at);

-- Partial unique index: at most one active verification request per institution
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_inst_verification_request
ON institution_verification_requests (institution_id)
WHERE status IN ('pending', 'under_review', 'requires_information') AND deleted_at IS NULL;

-- 2. institution_verification_documents table
CREATE TABLE IF NOT EXISTS institution_verification_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    verification_request_id UUID NOT NULL REFERENCES institution_verification_requests(id) ON DELETE CASCADE,
    document_type VARCHAR(50) NOT NULL,
    document_name VARCHAR(255) NOT NULL,
    document_url VARCHAR(500) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL,
    document_number VARCHAR(100),
    issuing_authority VARCHAR(255),
    issue_date DATE,
    expiry_date DATE,
    review_status VARCHAR(30) NOT NULL DEFAULT 'pending',
    review_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_ivd_file_size CHECK (file_size > 0),
    CONSTRAINT chk_ivd_review_status CHECK (review_status IN ('pending', 'accepted', 'rejected')),
    CONSTRAINT chk_ivd_dates CHECK (expiry_date IS NULL OR issue_date IS NULL OR expiry_date >= issue_date)
);

CREATE INDEX IF NOT EXISTS idx_ivd_verification_request_id ON institution_verification_documents (verification_request_id);
CREATE INDEX IF NOT EXISTS idx_ivd_document_type ON institution_verification_documents (document_type);
CREATE INDEX IF NOT EXISTS idx_ivd_review_status ON institution_verification_documents (review_status);
