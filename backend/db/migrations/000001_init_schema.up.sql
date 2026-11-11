-- Initial schema migration: core foundation tables (roles, permissions, grade levels, metadata)

-- 1. General updated_at trigger function
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. System metadata table
CREATE TABLE IF NOT EXISTS system_metadata (
    id SERIAL PRIMARY KEY,
    key VARCHAR(255) UNIQUE NOT NULL,
    value TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Platform Roles table
CREATE TABLE IF NOT EXISTS roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255),
    is_system BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ
);

DROP TRIGGER IF EXISTS trg_roles_updated_at ON roles;
CREATE TRIGGER trg_roles_updated_at
BEFORE UPDATE ON roles
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 4. Platform Permissions table (Centralized registry)
CREATE TABLE IF NOT EXISTS permissions (
    id SERIAL PRIMARY KEY,
    code VARCHAR(100) NOT NULL UNIQUE,
    module VARCHAR(50) NOT NULL,
    description VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_permissions_module ON permissions (module);

DROP TRIGGER IF EXISTS trg_permissions_updated_at ON permissions;
CREATE TRIGGER trg_permissions_updated_at
BEFORE UPDATE ON permissions
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 5. Role-Permission junction table
CREATE TABLE IF NOT EXISTS role_permissions (
    role_id INT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id INT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (role_id, permission_id)
);

CREATE INDEX IF NOT EXISTS idx_role_permissions_permission_id ON role_permissions (permission_id, role_id);

-- 6. Grade Levels table
CREATE TABLE IF NOT EXISTS grade_levels (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    level_number SMALLINT NOT NULL UNIQUE CHECK (level_number > 0),
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_grade_levels_active_order ON grade_levels (is_active, level_number);

DROP TRIGGER IF EXISTS trg_grade_levels_updated_at ON grade_levels;
CREATE TRIGGER trg_grade_levels_updated_at
BEFORE UPDATE ON grade_levels
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 7. Seed standard platform roles
INSERT INTO roles (name, description, is_system, created_at, updated_at)
VALUES
    ('admin', 'Administrator with full platform access', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('student', 'Student who can view grade levels and take practice tests', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('content-creator', 'can create problems and solution key', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('curriculum-lead', 'Oversees curricula, reviews content, and views platform analytics', false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (name) DO NOTHING;

-- 8. Seed foundational platform permissions (1-9)
INSERT INTO permissions (code, module, description, created_at, updated_at)
VALUES
    ('grade_levels:read', 'grade_levels', 'View grade levels', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('grade_levels:write', 'grade_levels', 'Manage grade levels', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('users:read', 'users', 'View users', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('users:write', 'users', 'Manage users and roles', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('rbac:manage', 'rbac', 'Manage RBAC permissions and assignments', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('verifications:approve', 'verifications', 'Review and approve/reject verification requests', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('content:create', 'content', 'Create educational content', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('content:review', 'content', 'Review and publish educational content', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('analytics:view', 'analytics', 'View platform analytics and reports', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (code) DO NOTHING;

-- 9. Map foundational permissions to platform roles
-- Admin permissions: all platform permissions
INSERT INTO role_permissions (role_id, permission_id, assigned_at)
SELECT r.id, p.id, CURRENT_TIMESTAMP
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'admin'
  AND p.code IN (
    'grade_levels:read', 'grade_levels:write', 'users:read', 'users:write',
    'rbac:manage', 'verifications:approve', 'content:create', 'content:review', 'analytics:view'
  )
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Student permissions: grade_levels:read, users:read
INSERT INTO role_permissions (role_id, permission_id, assigned_at)
SELECT r.id, p.id, CURRENT_TIMESTAMP
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'student'
  AND p.code IN ('grade_levels:read', 'users:read')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Curriculum Lead permissions
INSERT INTO role_permissions (role_id, permission_id, assigned_at)
SELECT r.id, p.id, CURRENT_TIMESTAMP
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'curriculum-lead'
  AND p.code IN ('grade_levels:read', 'grade_levels:write', 'content:create', 'content:review', 'analytics:view')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Content Creator permissions
INSERT INTO role_permissions (role_id, permission_id, assigned_at)
SELECT r.id, p.id, CURRENT_TIMESTAMP
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'content-creator'
  AND p.code IN ('content:create')
ON CONFLICT (role_id, permission_id) DO NOTHING;
