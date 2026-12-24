-- Follow-up (12/23): top_scorers.player_name was latin1 and rejected accented
-- names (e.g. Krstović) during the Premier League / Serie A scorer backfill,
-- mirroring the earlier players fix (migration 997). Convert to utf8mb4.
ALTER TABLE top_scorers CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
