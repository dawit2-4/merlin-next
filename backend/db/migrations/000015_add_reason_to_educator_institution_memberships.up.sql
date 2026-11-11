-- Add optional reason column to educator_institution_memberships for suspension/revocation audit notes
ALTER TABLE educator_institution_memberships
    ADD COLUMN IF NOT EXISTS reason TEXT;
