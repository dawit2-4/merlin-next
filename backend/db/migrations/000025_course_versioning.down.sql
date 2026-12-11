-- Down migration: 000025_course_versioning
-- Drops version tables and pointers. The legacy modules/lessons/materials
-- tables are untouched, so course content survives the rollback; only the
-- version snapshots and enrollment pins are removed.
ALTER TABLE course_review_history DROP COLUMN IF EXISTS course_version_id;
ALTER TABLE enrollments DROP COLUMN IF EXISTS course_version_id;
ALTER TABLE courses DROP COLUMN IF EXISTS current_version_id;
ALTER TABLE courses DROP COLUMN IF EXISTS published_version_id;
DROP TABLE IF EXISTS course_version_lesson_materials;
DROP TABLE IF EXISTS course_version_materials;
DROP TABLE IF EXISTS course_version_lessons;
DROP TABLE IF EXISTS course_version_modules;
DROP TABLE IF EXISTS course_versions;
