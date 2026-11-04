-- Drop unused user_permissions table as permissions are managed strictly via roles (RBAC)
DROP TABLE IF EXISTS user_permissions CASCADE;
