-- P3: Versioning and all_changes (AdadiNEXT approved plan).
-- Up migration: 000025_course_versioning
-- Version-scoped content tables (not JSON snapshots). Published versions
-- are immutable: the service layer never updates a published version row
-- or its version-scoped content; edits to a published course create a new
-- draft version (clone). At most one published version per course is
-- enforced by a partial unique index. Learners are pinned to the version
-- they enrolled in via enrollments.course_version_id, which never changes.
-- Review history gains course_version_id so every decision is
-- version-specific. No Academic Learning tables are created here.
-- Data migration: every existing course gets v1, copied from its current
-- legacy modules/lessons/materials; published courses get a published v1,
-- in-review courses a pending_review v1, rejected a rejected v1, the rest
-- draft. Existing enrollments are pinned to that v1.

-- 1. Course versions.
CREATE TABLE IF NOT EXISTS course_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'pending_review', 'revision_required', 'rejected', 'published', 'archived')),
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    review_feedback TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    CONSTRAINT chk_course_versions_number CHECK (version_number >= 1)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_course_versions_course_number
    ON course_versions (course_id, version_number) WHERE deleted_at IS NULL;
-- At most one published version per course.
CREATE UNIQUE INDEX IF NOT EXISTS uq_course_versions_one_published
    ON course_versions (course_id) WHERE status = 'published' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_course_versions_course_id ON course_versions (course_id);
CREATE INDEX IF NOT EXISTS idx_course_versions_status ON course_versions (status);

-- 2. Version-scoped modules / lessons / materials.
CREATE TABLE IF NOT EXISTS course_version_modules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_version_id UUID NOT NULL REFERENCES course_versions(id) ON DELETE CASCADE,
    source_module_id UUID REFERENCES course_modules(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_course_version_modules_order CHECK (order_index >= 0)
);
CREATE INDEX IF NOT EXISTS idx_course_version_modules_version ON course_version_modules (course_version_id);

CREATE TABLE IF NOT EXISTS course_version_lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_version_module_id UUID NOT NULL REFERENCES course_version_modules(id) ON DELETE CASCADE,
    source_lesson_id UUID REFERENCES lessons(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    content TEXT,
    video_url VARCHAR(500),
    duration_min INTEGER NOT NULL DEFAULT 0,
    order_index INTEGER NOT NULL DEFAULT 0,
    is_preview BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_course_version_lessons_duration CHECK (duration_min >= 0)
);
CREATE INDEX IF NOT EXISTS idx_course_version_lessons_module ON course_version_lessons (course_version_module_id);

CREATE TABLE IF NOT EXISTS course_version_materials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_version_id UUID NOT NULL REFERENCES course_versions(id) ON DELETE CASCADE,
    source_material_id UUID REFERENCES course_materials(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    file_url VARCHAR(500) NOT NULL DEFAULT '',
    storage_key VARCHAR(500),
    storage_driver VARCHAR(20) NOT NULL DEFAULT 'local',
    checksum VARCHAR(64),
    file_type VARCHAR(100) NOT NULL DEFAULT '',
    file_size BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_course_version_materials_file_size CHECK (file_size >= 0)
);
CREATE INDEX IF NOT EXISTS idx_course_version_materials_version ON course_version_materials (course_version_id);

CREATE TABLE IF NOT EXISTS course_version_lesson_materials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_version_lesson_id UUID NOT NULL REFERENCES course_version_lessons(id) ON DELETE CASCADE,
    source_material_id UUID REFERENCES lesson_materials(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    file_url VARCHAR(500) NOT NULL DEFAULT '',
    storage_key VARCHAR(500),
    storage_driver VARCHAR(20) NOT NULL DEFAULT 'local',
    checksum VARCHAR(64),
    file_type VARCHAR(100) NOT NULL DEFAULT '',
    file_size BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_course_version_lesson_materials_file_size CHECK (file_size >= 0)
);
CREATE INDEX IF NOT EXISTS idx_course_version_lesson_materials_lesson ON course_version_lesson_materials (course_version_lesson_id);

-- 3. Course pointers to its current / published version.
ALTER TABLE courses
ADD COLUMN IF NOT EXISTS current_version_id UUID REFERENCES course_versions(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS published_version_id UUID REFERENCES course_versions(id) ON DELETE SET NULL;

-- 4. Learner version pin (never changes after enrollment).
ALTER TABLE enrollments
ADD COLUMN IF NOT EXISTS course_version_id UUID REFERENCES course_versions(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_enrollments_course_version_id ON enrollments (course_version_id);

-- 5. Review history becomes version-specific.
ALTER TABLE course_review_history
ADD COLUMN IF NOT EXISTS course_version_id UUID REFERENCES course_versions(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_course_review_history_version_id ON course_review_history (course_version_id);

-- 6. Data migration: v1 per existing course, copied from legacy content.
INSERT INTO course_versions (course_id, version_number, status, created_by, created_at, updated_at)
SELECT
    c.id,
    1,
    CASE c.status
        WHEN 'published' THEN 'published'
        WHEN 'pending_review' THEN 'pending_review'
        WHEN 'inst_pending_review' THEN 'pending_review'
        WHEN 'rejected' THEN 'rejected'
        WHEN 'revision_required' THEN 'revision_required'
        WHEN 'archived' THEN 'archived'
        ELSE 'draft'
    END,
    c.educator_id,
    c.created_at,
    c.updated_at
FROM courses c
WHERE NOT EXISTS (SELECT 1 FROM course_versions v WHERE v.course_id = c.id);

INSERT INTO course_version_modules (course_version_id, source_module_id, title, description, order_index)
SELECT v.id, m.id, m.title, m.description, m.order_index
FROM course_versions v
JOIN courses c ON c.id = v.course_id AND v.version_number = 1
JOIN course_modules m ON m.course_id = c.id AND m.deleted_at IS NULL
WHERE NOT EXISTS (
    SELECT 1 FROM course_version_modules vm
    WHERE vm.course_version_id = v.id AND vm.source_module_id = m.id
);

INSERT INTO course_version_lessons (course_version_module_id, source_lesson_id, title, content, video_url, duration_min, order_index, is_preview)
SELECT vm.id, l.id, l.title, l.content, l.video_url, l.duration_min, l.order_index, l.is_preview
FROM course_version_modules vm
JOIN course_versions v ON v.id = vm.course_version_id AND v.version_number = 1
JOIN lessons l ON l.module_id = vm.source_module_id AND l.deleted_at IS NULL
WHERE NOT EXISTS (
    SELECT 1 FROM course_version_lessons vl
    WHERE vl.course_version_module_id = vm.id AND vl.source_lesson_id = l.id
);

INSERT INTO course_version_materials (course_version_id, source_material_id, title, file_url, storage_key, storage_driver, checksum, file_type, file_size)
SELECT v.id, cm.id, cm.title, cm.file_url, cm.storage_key, cm.storage_driver, cm.checksum, cm.file_type, cm.file_size
FROM course_versions v
JOIN courses c ON c.id = v.course_id AND v.version_number = 1
JOIN course_materials cm ON cm.course_id = c.id AND cm.deleted_at IS NULL
WHERE NOT EXISTS (
    SELECT 1 FROM course_version_materials cvm
    WHERE cvm.course_version_id = v.id AND cvm.source_material_id = cm.id
);

INSERT INTO course_version_lesson_materials (course_version_lesson_id, source_material_id, title, file_url, storage_key, storage_driver, checksum, file_type, file_size)
SELECT vl.id, lm.id, lm.title, lm.file_url, lm.storage_key, lm.storage_driver, lm.checksum, lm.file_type, lm.file_size
FROM course_version_lessons vl
JOIN course_version_modules vm ON vm.id = vl.course_version_module_id
JOIN course_versions v ON v.id = vm.course_version_id AND v.version_number = 1
JOIN lesson_materials lm ON lm.lesson_id = vl.source_lesson_id AND lm.deleted_at IS NULL
WHERE NOT EXISTS (
    SELECT 1 FROM course_version_lesson_materials cvlm
    WHERE cvlm.course_version_lesson_id = vl.id AND cvlm.source_material_id = lm.id
);

-- Point courses at their v1; pin existing enrollments to it.
UPDATE courses c
SET current_version_id = v.id,
    published_version_id = CASE WHEN v.status = 'published' THEN v.id ELSE NULL END
FROM course_versions v
WHERE v.course_id = c.id AND v.version_number = 1 AND c.current_version_id IS NULL;

UPDATE enrollments e
SET course_version_id = c.current_version_id
FROM courses c
WHERE e.course_id = c.id AND e.course_version_id IS NULL AND c.current_version_id IS NOT NULL;
