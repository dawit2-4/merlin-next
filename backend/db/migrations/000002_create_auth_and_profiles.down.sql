-- Rollback auth and profiles migration
DROP TABLE IF EXISTS password_reset_tokens CASCADE;
DROP TABLE IF EXISTS user_roles CASCADE;

DROP TRIGGER IF EXISTS trg_check_learner_parents_limit ON learner_parents;
DROP FUNCTION IF EXISTS check_learner_parents_limit CASCADE;

DROP TABLE IF EXISTS learner_parents CASCADE;
DROP TABLE IF EXISTS parent_profiles CASCADE;
DROP TABLE IF EXISTS educator_profiles CASCADE;
DROP TABLE IF EXISTS learner_profiles CASCADE;

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
DROP TABLE IF EXISTS users CASCADE;

DROP TYPE IF EXISTS user_status CASCADE;
