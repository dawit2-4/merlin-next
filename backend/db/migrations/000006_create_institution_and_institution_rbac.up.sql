CREATE TABLE IF NOT EXISTS permissions (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    slug VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 1. Institutions table
CREATE TABLE IF NOT EXISTS institutions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL,
    institution_type VARCHAR(50) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT chk_institutions_status CHECK (status IN ('active', 'pending', 'suspended'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_institutions_slug ON institutions (LOWER(slug)) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_institutions_status ON institutions (status);
CREATE INDEX IF NOT EXISTS idx_institutions_deleted_at ON institutions (deleted_at);

-- 2. Institution Profiles table (1-to-1 with institutions)
CREATE TABLE IF NOT EXISTS institution_profiles (
    institution_id UUID PRIMARY KEY REFERENCES institutions(id) ON DELETE CASCADE,
    legal_name VARCHAR(255),
    registration_number VARCHAR(100),
    description TEXT,
    logo_key VARCHAR(500),
    website_url VARCHAR(500),
    contact_email VARCHAR(255),
    contact_phone VARCHAR(30),
    country_code VARCHAR(2),
    region VARCHAR(150),
    city VARCHAR(150),
    address TEXT,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_institution_profiles_city ON institution_profiles (city);
CREATE INDEX IF NOT EXISTS idx_institution_profiles_country ON institution_profiles (country_code);

-- 3. Educator Institution Memberships table
CREATE TABLE IF NOT EXISTS educator_institution_memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institution_id UUID NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
    educator_id UUID NOT NULL REFERENCES educator_profiles(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    membership_type VARCHAR(20) NOT NULL DEFAULT 'employee',
    joined_at TIMESTAMPTZ,
    ended_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_educator_institution UNIQUE (institution_id, educator_id),
    CONSTRAINT uq_institution_membership_composite UNIQUE (institution_id, id),
    CONSTRAINT chk_membership_status CHECK (status IN ('invited', 'pending', 'active', 'suspended', 'revoked')),
    CONSTRAINT chk_membership_type CHECK (membership_type IN ('employee', 'contractor', 'guest')),
    CONSTRAINT chk_membership_dates CHECK (ended_at IS NULL OR joined_at IS NULL OR ended_at >= joined_at)
);

CREATE INDEX IF NOT EXISTS idx_eim_institution_id ON educator_institution_memberships (institution_id);
CREATE INDEX IF NOT EXISTS idx_eim_educator_id ON educator_institution_memberships (educator_id);
CREATE INDEX IF NOT EXISTS idx_eim_status ON educator_institution_memberships (status);

-- 4. Institution Roles table
CREATE TABLE IF NOT EXISTS institution_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    institution_id UUID NOT NULL REFERENCES institutions(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_institution_role_slug UNIQUE (institution_id, slug),
    CONSTRAINT uq_institution_role_composite UNIQUE (institution_id, id)
);

CREATE INDEX IF NOT EXISTS idx_institution_roles_institution_id ON institution_roles (institution_id);

-- 5. Educator Membership Roles table (with Composite Foreign Keys for strict tenant data isolation)
CREATE TABLE IF NOT EXISTS educator_membership_roles (
    institution_id UUID NOT NULL,
    membership_id UUID NOT NULL,
    institution_role_id UUID NOT NULL,
    assigned_by UUID REFERENCES users(id) ON DELETE SET NULL,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (membership_id, institution_role_id),
    CONSTRAINT fk_emr_membership_composite FOREIGN KEY (institution_id, membership_id)
        REFERENCES educator_institution_memberships (institution_id, id) ON DELETE CASCADE,
    CONSTRAINT fk_emr_role_composite FOREIGN KEY (institution_id, institution_role_id)
        REFERENCES institution_roles (institution_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_emr_institution_id ON educator_membership_roles (institution_id);
CREATE INDEX IF NOT EXISTS idx_emr_role_id ON educator_membership_roles (institution_role_id);
CREATE INDEX IF NOT EXISTS idx_emr_assigned_by ON educator_membership_roles (assigned_by);

-- 6 & 7. Institution Role Permissions table (maps institution roles to centralized platform permissions)
CREATE TABLE IF NOT EXISTS institution_role_permissions (
    institution_role_id UUID NOT NULL REFERENCES institution_roles(id) ON DELETE CASCADE,
    permission_id INT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (institution_role_id, permission_id)
);

CREATE INDEX IF NOT EXISTS idx_irp_permission_id ON institution_role_permissions (permission_id);
