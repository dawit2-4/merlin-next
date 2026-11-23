-- Create course management tables
-- Up migration: 000014_create_course_management

-- 1. Course categories (global, not institution-specific)
CREATE TABLE IF NOT EXISTS course_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL,
    description TEXT,
    color VARCHAR(50),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_course_categories_slug ON course_categories (LOWER(slug)) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_course_categories_deleted_at ON course_categories (deleted_at);

-- 2. Courses (belongs to institution, educator, optional category)
CREATE TABLE IF NOT EXISTS courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    short_description TEXT,
    category_id UUID REFERENCES course_categories(id) ON DELETE SET NULL,
    institution_id UUID NOT NULL REFERENCES institutions(id) ON DELETE RESTRICT,
    educator_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    price DECIMAL(12,2),
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    status VARCHAR(20) NOT NULL DEFAULT 'draft',
    level VARCHAR(20) NOT NULL DEFAULT 'beginner',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT chk_courses_status CHECK (status IN ('draft', 'published', 'archived')),
    CONSTRAINT chk_courses_level CHECK (level IN ('beginner', 'intermediate', 'advanced')),
    CONSTRAINT chk_courses_price CHECK (price IS NULL OR price >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_courses_institution_slug ON courses (LOWER(slug), institution_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_courses_institution_id ON courses (institution_id);
CREATE INDEX IF NOT EXISTS idx_courses_educator_id ON courses (educator_id);
CREATE INDEX IF NOT EXISTS idx_courses_category_id ON courses (category_id);
CREATE INDEX IF NOT EXISTS idx_courses_status ON courses (status);
CREATE INDEX IF NOT EXISTS idx_courses_deleted_at ON courses (deleted_at);

-- 3. Course modules (belong to a course)
CREATE TABLE IF NOT EXISTS course_modules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT chk_course_modules_order CHECK (order_index >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_course_modules_order ON course_modules (course_id, order_index) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_course_modules_course_id ON course_modules (course_id);
CREATE INDEX IF NOT EXISTS idx_course_modules_deleted_at ON course_modules (deleted_at);

-- 4. Lessons (belong to a module)
CREATE TABLE IF NOT EXISTS lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_id UUID NOT NULL REFERENCES course_modules(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    content TEXT,
    video_url VARCHAR(500),
    duration_min INTEGER NOT NULL DEFAULT 0,
    order_index INTEGER NOT NULL DEFAULT 0,
    is_preview BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT chk_lessons_duration CHECK (duration_min >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_lessons_order ON lessons (module_id, order_index) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_lessons_module_id ON lessons (module_id);
CREATE INDEX IF NOT EXISTS idx_lessons_is_preview ON lessons (is_preview);
CREATE INDEX IF NOT EXISTS idx_lessons_deleted_at ON lessons (deleted_at);

-- 5. Enrollments (links learners to courses; no CertificateID column)
CREATE TABLE IF NOT EXISTS enrollments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
    learner_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    enrolled_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMPTZ,
    progress INTEGER NOT NULL DEFAULT 0,
    grade VARCHAR(10),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT chk_enrollments_status CHECK (status IN ('active', 'completed', 'cancelled', 'refunded')),
    CONSTRAINT chk_enrollments_progress CHECK (progress BETWEEN 0 AND 100)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_enrollments_course_learner ON enrollments (course_id, learner_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_enrollments_course_id ON enrollments (course_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_learner_id ON enrollments (learner_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_status ON enrollments (status);
CREATE INDEX IF NOT EXISTS idx_enrollments_deleted_at ON enrollments (deleted_at);

-- 6. Lesson progress (tracks completion per lesson per enrollment)
CREATE TABLE IF NOT EXISTS lesson_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enrollment_id UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
    lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_lesson_progress_enrollment_lesson ON lesson_progress (enrollment_id, lesson_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_lesson_progress_enrollment_id ON lesson_progress (enrollment_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_lesson_id ON lesson_progress (lesson_id);
CREATE INDEX IF NOT EXISTS idx_lesson_progress_deleted_at ON lesson_progress (deleted_at);

-- 7. Course certificates (one per enrollment)
CREATE TABLE IF NOT EXISTS course_certificates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enrollment_id UUID NOT NULL REFERENCES enrollments(id) ON DELETE RESTRICT,
    certificate_url VARCHAR(500) NOT NULL,
    certificate_number VARCHAR(100) NOT NULL UNIQUE,
    issued_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_course_certificates_enrollment ON course_certificates (enrollment_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_course_certificates_enrollment_id ON course_certificates (enrollment_id);
CREATE INDEX IF NOT EXISTS idx_course_certificates_number ON course_certificates (certificate_number);
CREATE INDEX IF NOT EXISTS idx_course_certificates_deleted_at ON course_certificates (deleted_at);

-- 8. Course reviews (one per learner per course)
CREATE TABLE IF NOT EXISTS course_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    rating INTEGER NOT NULL,
    title VARCHAR(255),
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT chk_course_reviews_rating CHECK (rating BETWEEN 1 AND 5)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_course_reviews_course_user ON course_reviews (course_id, user_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_course_reviews_course_id ON course_reviews (course_id);
CREATE INDEX IF NOT EXISTS idx_course_reviews_user_id ON course_reviews (user_id);
CREATE INDEX IF NOT EXISTS idx_course_reviews_deleted_at ON course_reviews (deleted_at);

-- 9. Course materials (files attached to a course)
CREATE TABLE IF NOT EXISTS course_materials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    file_url VARCHAR(500) NOT NULL,
    file_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT chk_course_materials_file_size CHECK (file_size >= 0)
);

CREATE INDEX IF NOT EXISTS idx_course_materials_course_id ON course_materials (course_id);
CREATE INDEX IF NOT EXISTS idx_course_materials_deleted_at ON course_materials (deleted_at);

-- 10. Lesson materials (files attached to a lesson)
CREATE TABLE IF NOT EXISTS lesson_materials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    file_url VARCHAR(500) NOT NULL,
    file_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT chk_lesson_materials_file_size CHECK (file_size >= 0)
);

CREATE INDEX IF NOT EXISTS idx_lesson_materials_lesson_id ON lesson_materials (lesson_id);
CREATE INDEX IF NOT EXISTS idx_lesson_materials_deleted_at ON lesson_materials (deleted_at);
