-- Migration 000029: parent linking codes.
--
-- Parent-learner linking moves from the old unauthenticated, ID-based
-- POST /auth/profiles/link-parent endpoint (removed in the same change)
-- to a code flow: an authenticated learner generates a short linking
-- code and an authenticated parent redeems it. Only the SHA-256 hash of
-- the code is stored (code_hash); the plaintext code is shown to the
-- learner once and never persisted. Codes are single-use (used_at) and
-- expire (expires_at, 24h from generation). Regenerating invalidates
-- the learner's previous unused codes in the service/repository layer.
--
-- parent_link_code_attempts records failed redemption attempts per
-- parent profile so redemption can be rate-limited (10 failures/hour).

CREATE TABLE IF NOT EXISTS parent_link_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    learner_profile_id UUID NOT NULL REFERENCES learner_profiles(id) ON DELETE CASCADE,
    code_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    used_by_parent_profile_id UUID REFERENCES parent_profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_parent_link_codes_learner ON parent_link_codes (learner_profile_id);
CREATE INDEX IF NOT EXISTS idx_parent_link_codes_expires ON parent_link_codes (expires_at);

CREATE TABLE IF NOT EXISTS parent_link_code_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_profile_id UUID NOT NULL REFERENCES parent_profiles(id) ON DELETE CASCADE,
    attempted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_parent_link_code_attempts_parent_time
    ON parent_link_code_attempts (parent_profile_id, attempted_at);
