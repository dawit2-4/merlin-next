-- Ensure centralized permissions support institution permission codes.
ALTER TABLE permissions
    ADD COLUMN IF NOT EXISTS code VARCHAR(255);

ALTER TABLE permissions
    ADD COLUMN IF NOT EXISTS module VARCHAR(100);

CREATE UNIQUE INDEX IF NOT EXISTS idx_permissions_code
    ON permissions (code);


-- 1. Insert institution-scoped permissions into centralized permissions table
INSERT INTO permissions (code, module, description, created_at)
VALUES
    ('institution:profile:read', 'institution', 'View institution profile and basic information', CURRENT_TIMESTAMP),
    ('institution:profile:write', 'institution', 'Update institution details, contact info, and branding', CURRENT_TIMESTAMP),
    ('institution:members:read', 'institution', 'View institution educators, staff, and members', CURRENT_TIMESTAMP),
    ('institution:members:manage', 'institution', 'Manage institution educators, staff, and membership status', CURRENT_TIMESTAMP),
    ('institution:members:invite', 'institution', 'Invite educators and staff to the institution', CURRENT_TIMESTAMP),
    ('institution:roles:manage', 'institution', 'Assign and manage roles and permissions within the institution', CURRENT_TIMESTAMP),
    ('institution:learners:manage', 'institution', 'Manage learners associated with the institution', CURRENT_TIMESTAMP),
    ('institution:programs:manage', 'institution', 'Manage academic programs, departments, and classes', CURRENT_TIMESTAMP),
    ('institution:content:manage', 'institution', 'Manage institution curriculum, content, and resources', CURRENT_TIMESTAMP),
    ('institution:analytics:view', 'institution', 'View institution analytics, reports, and dashboards', CURRENT_TIMESTAMP),
    ('institution:settings:manage', 'institution', 'Manage institution preferences and security settings', CURRENT_TIMESTAMP)
ON CONFLICT (code) DO NOTHING;

-- 2. Enhance educator_institution_memberships table to support user_id directly and make educator_id nullable
ALTER TABLE educator_institution_memberships
    ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE CASCADE;

ALTER TABLE educator_institution_memberships
    ALTER COLUMN educator_id DROP NOT NULL;

-- Backfill user_id from educator_profiles for existing memberships
UPDATE educator_institution_memberships eim
SET user_id = ep.user_id
FROM educator_profiles ep
WHERE eim.educator_id = ep.id AND eim.user_id IS NULL;

-- Unique and indexing constraints for user memberships
CREATE INDEX IF NOT EXISTS idx_eim_user_id ON educator_institution_memberships (user_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_eim_institution_user ON educator_institution_memberships (institution_id, user_id) WHERE user_id IS NOT NULL;

-- 3. Idempotently seed institution_representative role for all institutions
INSERT INTO institution_roles (id, institution_id, name, slug, description, created_at, updated_at)
SELECT
    gen_random_uuid(),
    i.id,
    'Institution Representative',
    'institution_representative',
    'Full administrative permissions within the institution',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM institutions i
WHERE NOT EXISTS (
    SELECT 1 FROM institution_roles ir
    WHERE ir.institution_id = i.id AND ir.slug = 'institution_representative'
);

-- 4. Associate institution_representative role with all applicable institution permissions
INSERT INTO institution_role_permissions (institution_role_id, permission_id, created_at)
SELECT ir.id, p.id, CURRENT_TIMESTAMP
FROM institution_roles ir
CROSS JOIN permissions p
WHERE ir.slug = 'institution_representative'
  AND p.code IN (
    'institution:profile:read',
    'institution:profile:write',
    'institution:members:read',
    'institution:members:manage',
    'institution:members:invite',
    'institution:roles:manage',
    'institution:learners:manage',
    'institution:programs:manage',
    'institution:content:manage',
    'institution:analytics:view',
    'institution:settings:manage',
    'content:create',
    'content:review',
    'analytics:view',
    'users:read',
    'users:write',
    'rbac:manage',
    'grade_levels:read',
    'grade_levels:write'
  )
ON CONFLICT (institution_role_id, permission_id) DO NOTHING;

-- 5. Backfill memberships and roles for existing institutions that have a representative_id
INSERT INTO educator_institution_memberships (id, institution_id, user_id, status, membership_type, joined_at, created_at, updated_at)
SELECT
    gen_random_uuid(),
    i.id,
    irp.user_id,
    'active',
    'employee',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM institutions i
JOIN institution_representative_profiles irp ON irp.id = i.representative_id
WHERE NOT EXISTS (
    SELECT 1 FROM educator_institution_memberships eim
    WHERE eim.institution_id = i.id AND eim.user_id = irp.user_id
);

INSERT INTO educator_membership_roles (institution_id, membership_id, institution_role_id, assigned_at)
SELECT
    i.id,
    eim.id,
    ir.id,
    CURRENT_TIMESTAMP
FROM institutions i
JOIN institution_representative_profiles irp ON irp.id = i.representative_id
JOIN educator_institution_memberships eim ON eim.institution_id = i.id AND eim.user_id = irp.user_id
JOIN institution_roles ir ON ir.institution_id = i.id AND ir.slug = 'institution_representative'
ON CONFLICT (membership_id, institution_role_id) DO NOTHING;
