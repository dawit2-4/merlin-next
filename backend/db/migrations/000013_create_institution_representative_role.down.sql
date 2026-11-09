-- Remove role assignments for institution_representative
DELETE FROM educator_membership_roles emr
USING institution_roles ir
WHERE emr.institution_role_id = ir.id AND ir.slug = 'institution_representative';

-- Remove representative memberships (where educator_id is null)
DELETE FROM educator_institution_memberships
WHERE educator_id IS NULL;

-- Remove role permissions for institution_representative
DELETE FROM institution_role_permissions irp
USING institution_roles ir
WHERE irp.institution_role_id = ir.id AND ir.slug = 'institution_representative';

-- Remove institution_representative roles
DELETE FROM institution_roles
WHERE slug = 'institution_representative';

-- Drop index and column
DROP INDEX IF EXISTS uq_eim_institution_user;
DROP INDEX IF EXISTS idx_eim_user_id;
ALTER TABLE educator_institution_memberships DROP COLUMN IF EXISTS user_id;

-- Remove newly added permissions
DELETE FROM permissions
WHERE code IN (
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
    'institution:settings:manage'
);
