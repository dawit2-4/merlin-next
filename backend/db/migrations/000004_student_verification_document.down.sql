DROP INDEX IF EXISTS idx_learner_profiles_verification_status;
ALTER TABLE learner_profiles DROP COLUMN IF EXISTS verification_notes;
ALTER TABLE learner_profiles DROP COLUMN IF EXISTS verification_status;
ALTER TABLE learner_profiles DROP COLUMN IF EXISTS verification_document_type;
ALTER TABLE learner_profiles DROP COLUMN IF EXISTS verification_document_name;
ALTER TABLE learner_profiles DROP COLUMN IF EXISTS verification_document_url;
