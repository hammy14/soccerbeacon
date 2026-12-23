-- Task #2447: Wikipedia/Wikimedia thumbnail URLs can exceed the original
-- photo_url length. Widen the column for the photo backfill. Idempotent-ish
-- (MODIFY is safe to re-run).
ALTER TABLE players MODIFY photo_url VARCHAR(1000) NULL;
