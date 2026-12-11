-- Migration 000027: backfill access_type from price (Issue 1).
--
-- CreateCourse/UpdateCourse never derived access_type from the price, so
-- courses created or edited with a price > 0 were stored as 'free' (the
-- column default). The preview/detail page gates its price display on
-- access_type, so those courses showed "Free" and the price and currency
-- never appeared. From now on the service derives access_type on create
-- and update; this migration repairs rows already stored wrong.
--   * price > 0  + access_type 'free'    -> 'premium'
--   * price 0/NULL + access_type 'premium' -> 'free' (defensive; no such
--     rows are expected, since nothing ever set 'premium' before)
UPDATE courses
SET access_type = 'premium'
WHERE price IS NOT NULL AND price > 0 AND access_type = 'free';

UPDATE courses
SET access_type = 'free'
WHERE (price IS NULL OR price = 0) AND access_type = 'premium';
