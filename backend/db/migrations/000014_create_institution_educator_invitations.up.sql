-- 1. Idempotently seed institution_educator role for all existing institutions
INSERT INTO institution_roles (id, institution_id, name, slug, description, created_at, updated_at)
SELECT
    gen_random_uuid(),
    i.id,
    'Educator',
    'institution_educator',
    'Standard teaching and educational staff member within the institution',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM institutions i
WHERE NOT EXISTS (
    SELECT 1 FROM institution_roles ir
    WHERE ir.institution_id = i.id AND ir.slug = 'institution_educator'
);

-- 2. Associate institution_educator role with appropriate educational permissions
INSERT INTO institution_role_permissions (institution_role_id, permission_id, created_at)
SELECT ir.id, p.id, CURRENT_TIMESTAMP
FROM institution_roles ir
CROSS JOIN permissions p
WHERE ir.slug = 'institution_educator'
  AND p.code IN (
    'institution:profile:read',
    'institution:members:read',
    'content:create',
    'content:review',
    'grade_levels:read'
  )
ON CONFLICT (institution_role_id, permission_id) DO NOTHING;

-- 3. Create institution_educator_invitations table
CREATE TABLE IF NOT EXISTS institution_educator_invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institution_id UUID NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
    invited_by UUID REFERENCES users(id) ON DELETE SET NULL,
    email VARCHAR(255) NOT NULL,
    membership_type VARCHAR(20) NOT NULL DEFAULT 'employee',
    role_id UUID NOT NULL REFERENCES institution_roles(id) ON DELETE RESTRICT,
    token_hash VARCHAR(64) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    expires_at TIMESTAMPTZ NOT NULL,
    accepted_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_iei_status CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
    CONSTRAINT chk_iei_membership_type CHECK (membership_type IN ('employee', 'contractor', 'guest'))
);

-- 4. Constraints and Indexes
-- Prevent duplicate active invitations for the same institution and normalized email address
CREATE UNIQUE INDEX IF NOT EXISTS uq_iei_active_invitation
    ON institution_educator_invitations (institution_id, LOWER(email))
    WHERE status = 'pending';

-- Secure invitation token hash lookup index
CREATE UNIQUE INDEX IF NOT EXISTS uq_iei_token_hash
    ON institution_educator_invitations (token_hash);

-- Search and filter indexes
CREATE INDEX IF NOT EXISTS idx_iei_institution_id
    ON institution_educator_invitations (institution_id);

CREATE INDEX IF NOT EXISTS idx_iei_email
    ON institution_educator_invitations (LOWER(email));

CREATE INDEX IF NOT EXISTS idx_iei_status
    ON institution_educator_invitations (status);

CREATE INDEX IF NOT EXISTS idx_iei_expires_at
    ON institution_educator_invitations (expires_at);
