-- Down migration: 000029_create_parent_link_codes
-- Drops the linking-code tables. Existing learner_parents links are not
-- touched; only outstanding (unused) codes and attempt history are lost,
-- so learners would need to generate a fresh code after a rollback and
-- re-apply.
DROP TABLE IF EXISTS parent_link_code_attempts;
DROP TABLE IF EXISTS parent_link_codes;
