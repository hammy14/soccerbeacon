-- Task #2438: add a manual-entry manager field to teams.
-- The free data tier doesn't provide managers, so this is populated by hand via
-- the Denick team admin. Idempotent.
ALTER TABLE teams ADD COLUMN IF NOT EXISTS manager VARCHAR(120) NULL AFTER stadium;
