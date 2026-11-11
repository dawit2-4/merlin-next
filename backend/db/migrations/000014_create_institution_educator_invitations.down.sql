-- Drop indexes and table
DROP TABLE IF EXISTS institution_educator_invitations CASCADE;

-- Delete role permissions for institution_educator
DELETE FROM institution_role_permissions irp
USING institution_roles ir
WHERE irp.institution_role_id = ir.id
  AND ir.slug = 'institution_educator';

-- Delete seeded institution_educator roles
DELETE FROM institution_roles
WHERE slug = 'institution_educator';
