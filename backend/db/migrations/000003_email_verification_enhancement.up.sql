ALTER TABLE email_verification_tokens ADD COLUMN IF NOT EXISTS email VARCHAR(255);
ALTER TABLE email_verification_tokens ADD COLUMN IF NOT EXISTS token VARCHAR(255);
ALTER TABLE email_verification_tokens ADD COLUMN IF NOT EXISTS code VARCHAR(10);
ALTER TABLE email_verification_tokens ALTER COLUMN token_hash DROP NOT NULL;
CREATE INDEX IF NOT EXISTS idx_email_verification_tokens_code ON email_verification_tokens (code);
CREATE INDEX IF NOT EXISTS idx_email_verification_tokens_email ON email_verification_tokens (email);
