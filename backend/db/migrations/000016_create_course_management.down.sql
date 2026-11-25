-- Drop course management tables in reverse dependency order

DROP TABLE IF EXISTS lesson_materials;
DROP TABLE IF EXISTS course_materials;
DROP TABLE IF EXISTS course_reviews;
DROP TABLE IF EXISTS course_certificates;
DROP TABLE IF EXISTS lesson_progress;
DROP TABLE IF EXISTS enrollments;
DROP TABLE IF EXISTS lessons;
DROP TABLE IF EXISTS course_modules;
DROP TABLE IF EXISTS courses;
DROP TABLE IF EXISTS course_categories;

