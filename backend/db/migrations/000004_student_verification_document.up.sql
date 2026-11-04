-- Add verification document and status fields to learner_profiles
ALTER TABLE learner_profiles ADD COLUMN IF NOT EXISTS verification_document_url VARCHAR(500);
ALTER TABLE learner_profiles ADD COLUMN IF NOT EXISTS verification_document_name VARCHAR(255);
ALTER TABLE learner_profiles ADD COLUMN IF NOT EXISTS verification_document_type VARCHAR(100);
ALTER TABLE learner_profiles ADD COLUMN IF NOT EXISTS verification_status VARCHAR(50) DEFAULT 'pending';
ALTER TABLE learner_profiles ADD COLUMN IF NOT EXISTS verification_notes TEXT;

CREATE INDEX IF NOT EXISTS idx_learner_profiles_verification_status ON learner_profiles (verification_status);
