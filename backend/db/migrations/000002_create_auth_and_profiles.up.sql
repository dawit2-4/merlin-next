-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    phone_number VARCHAR(32),
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    email_verified_at TIMESTAMPTZ,
    phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
    phone_verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email)) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone ON users (phone_number) WHERE phone_number IS NOT NULL AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_users_deleted_at ON users (deleted_at);

-- 2. Learner Profiles table
CREATE TABLE IF NOT EXISTS learner_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    grade_level VARCHAR(50) NOT NULL,
    grade_level_verified BOOLEAN NOT NULL DEFAULT FALSE,
    grade_level_verified_at TIMESTAMPTZ,
    date_of_birth DATE NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_learner_profiles_user_id ON learner_profiles (user_id);
CREATE INDEX IF NOT EXISTS idx_learner_profiles_deleted_at ON learner_profiles (deleted_at);

-- 3. Educator Profiles table
CREATE TABLE IF NOT EXISTS educator_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    display_name VARCHAR(100) NOT NULL,
    headline VARCHAR(255),
    bio TEXT,
    qualification_summary TEXT,
    years_of_experience INT NOT NULL DEFAULT 0,
    account_status VARCHAR(50) NOT NULL DEFAULT 'pending',
    verification_status VARCHAR(50) NOT NULL DEFAULT 'unverified',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_educator_profiles_user_id ON educator_profiles (user_id);
CREATE INDEX IF NOT EXISTS idx_educator_profiles_deleted_at ON educator_profiles (deleted_at);

-- 4. Parent Profiles table
CREATE TABLE IF NOT EXISTS parent_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_parent_profiles_user_id ON parent_profiles (user_id);
CREATE INDEX IF NOT EXISTS idx_parent_profiles_deleted_at ON parent_profiles (deleted_at);

-- 5. Learner-Parent Junction table (2-to-Many association)
CREATE TABLE IF NOT EXISTS learner_parents (
    learner_profile_id UUID NOT NULL REFERENCES learner_profiles(id) ON DELETE CASCADE,
    parent_profile_id UUID NOT NULL REFERENCES parent_profiles(id) ON DELETE CASCADE,
    relationship_type VARCHAR(50) NOT NULL DEFAULT 'guardian',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (learner_profile_id, parent_profile_id)
);

CREATE INDEX IF NOT EXISTS idx_learner_parents_learner ON learner_parents (learner_profile_id);
CREATE INDEX IF NOT EXISTS idx_learner_parents_parent ON learner_parents (parent_profile_id);

-- 6. PostgreSQL Trigger: Enforce at most 2 parents per learner
CREATE OR REPLACE FUNCTION check_learner_parents_limit()
RETURNS TRIGGER AS $$
BEGIN
    IF (SELECT COUNT(*) FROM learner_parents WHERE learner_profile_id = NEW.learner_profile_id) >= 2 THEN
        RAISE EXCEPTION 'A learner cannot have more than 2 parents/guardians';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_check_learner_parents_limit ON learner_parents;
CREATE TRIGGER trg_check_learner_parents_limit
BEFORE INSERT ON learner_parents
FOR EACH ROW EXECUTE FUNCTION check_learner_parents_limit();
