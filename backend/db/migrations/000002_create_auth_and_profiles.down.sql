-- Drop trigger and function
DROP TRIGGER IF EXISTS trg_check_learner_parents_limit ON learner_parents;
DROP FUNCTION IF EXISTS check_learner_parents_limit();

-- Drop tables in reverse order of foreign key dependencies
DROP TABLE IF EXISTS learner_parents;
DROP TABLE IF EXISTS parent_profiles;
DROP TABLE IF EXISTS educator_profiles;
DROP TABLE IF EXISTS learner_profiles;
DROP TABLE IF EXISTS users;
