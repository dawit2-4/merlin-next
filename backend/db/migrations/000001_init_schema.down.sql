-- Rollback initial schema migration
DROP TRIGGER IF EXISTS trg_grade_levels_updated_at ON grade_levels;
DROP TRIGGER IF EXISTS trg_permissions_updated_at ON permissions;
DROP TRIGGER IF EXISTS trg_roles_updated_at ON roles;

DROP TABLE IF EXISTS grade_levels CASCADE;
DROP TABLE IF EXISTS role_permissions CASCADE;
DROP TABLE IF EXISTS permissions CASCADE;
DROP TABLE IF EXISTS roles CASCADE;
DROP TABLE IF EXISTS system_metadata CASCADE;

DROP FUNCTION IF EXISTS set_updated_at CASCADE;
