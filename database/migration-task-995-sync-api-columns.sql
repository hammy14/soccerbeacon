-- Migration 995: external-sync columns required by the football-data.org sync services.
-- These columns were referenced by services/sync*.js but missing from the schema,
-- which broke the data backfill (teams/standings/fixtures/scorers). Add them so a
-- fresh tex7275_SoccerBeacon setup supports syncing out of the box.
--
-- Uses ADD COLUMN IF NOT EXISTS (supported on this MariaDB server) so re-runs are safe.

ALTER TABLE leagues   ADD COLUMN IF NOT EXISTS api_competition_code VARCHAR(10) NULL;
ALTER TABLE leagues   ADD COLUMN IF NOT EXISTS last_synced_at       TIMESTAMP   NULL;
ALTER TABLE teams     ADD COLUMN IF NOT EXISTS api_team_id          INT         NULL;
ALTER TABLE players   ADD COLUMN IF NOT EXISTS api_player_id        INT         NULL;
ALTER TABLE matches   ADD COLUMN IF NOT EXISTS api_match_id         BIGINT      NULL;
ALTER TABLE matches   ADD COLUMN IF NOT EXISTS season               VARCHAR(20) NULL;
-- season_year holds a season label like "2026-27" (not a bare year), so VARCHAR.
ALTER TABLE standings ADD COLUMN IF NOT EXISTS season_year          VARCHAR(20) NULL;

CREATE INDEX IF NOT EXISTS idx_api_comp   ON leagues(api_competition_code);
CREATE INDEX IF NOT EXISTS idx_api_team   ON teams(api_team_id);
CREATE INDEX IF NOT EXISTS idx_api_player ON players(api_player_id);
CREATE INDEX IF NOT EXISTS idx_api_match  ON matches(api_match_id);

-- Map seeded leagues to football-data.org free-tier competition codes (by name, so
-- it's stable regardless of auto-increment ids). Only free-tier competitions sync.
UPDATE leagues SET api_competition_code = 'PL'  WHERE name = 'Premier League';
UPDATE leagues SET api_competition_code = 'PD'  WHERE name = 'La Liga';
UPDATE leagues SET api_competition_code = 'SA'  WHERE name = 'Serie A';
UPDATE leagues SET api_competition_code = 'BL1' WHERE name = 'Bundesliga';
UPDATE leagues SET api_competition_code = 'FL1' WHERE name = 'Ligue 1';
UPDATE leagues SET api_competition_code = 'DED' WHERE name = 'Eredivisie';
UPDATE leagues SET api_competition_code = 'PPL' WHERE name = 'Primeira Liga';
UPDATE leagues SET api_competition_code = 'ELC' WHERE name = 'EFL Championship';
