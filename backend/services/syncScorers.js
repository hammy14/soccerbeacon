/**
 * Top Scorers Sync Service
 * 
 * Imports top scorers leaderboard from football-data.org for each competition.
 * Stores in a dedicated table for fast retrieval.
 */

const footballApi = require('./footballDataApi');
const pool = require('../config/database');

/**
 * Ensure the top_scorers table exists
 */
async function ensureTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS top_scorers (
      id INT PRIMARY KEY AUTO_INCREMENT,
      league_id INT NOT NULL,
      player_id INT,
      api_player_id INT,
      player_name VARCHAR(255) NOT NULL,
      team_name VARCHAR(255),
      goals INT DEFAULT 0,
      assists INT DEFAULT 0,
      penalties INT DEFAULT 0,
      played_matches INT DEFAULT 0,
      season_year VARCHAR(10) DEFAULT '2025-26',
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_league (league_id),
      INDEX idx_goals (goals DESC)
    )
  `);
}

/**
 * Sync top scorers for a single league
 * @param {number} leagueId - Our league ID
 * @param {string} competitionCode - football-data.org competition code
 */
async function syncLeagueScorers(leagueId, competitionCode) {
  const results = { updated: 0, errors: [] };

  try {
    const data = await footballApi.getScorers(competitionCode, { limit: 25 });
    const scorers = data.scorers || [];

    if (scorers.length === 0) return results;

    const seasonStart = data.season?.startDate?.slice(0, 4);
    const seasonYear = seasonStart
      ? `${seasonStart}-${String(parseInt(seasonStart) + 1).slice(2)}`
      : '2025-26';


    // Clear existing scorers for this league+season
    await pool.query(
      'DELETE FROM top_scorers WHERE league_id = ? AND season_year = ?',
      [leagueId, seasonYear]
    );

    for (const entry of scorers) {
      try {
        const playerName = entry.player?.name || 'Unknown';
        const apiPlayerId = entry.player?.id || null;
        const teamName = entry.team?.name || '';
        const goals = entry.goals || 0;
        const assists = entry.assists || 0;
        const penalties = entry.penalties || 0;
        const playedMatches = entry.playedMatches || 0;

        // Try to find our player_id
        let playerId = null;
        if (apiPlayerId) {
          const [players] = await pool.query(
            'SELECT id FROM players WHERE api_player_id = ?', [apiPlayerId]
          );
          if (players.length > 0) playerId = players[0].id;
        }

        await pool.query(
          `INSERT INTO top_scorers (league_id, player_id, api_player_id, player_name, team_name, goals, assists, penalties, played_matches, season_year)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [leagueId, playerId, apiPlayerId, playerName, teamName, goals, assists, penalties, playedMatches, seasonYear]
        );
        results.updated++;
      } catch (err) {
        results.errors.push(`${entry.player?.name}: ${err.message}`);
      }
    }

  } catch (err) {
    results.errors.push(`League ${competitionCode}: ${err.message}`);
  }

  return results;
}

/**
 * Sync top scorers for all league-type competitions
 */
async function syncAllScorers() {
  await ensureTable();

  const [leagues] = await pool.query(
    "SELECT id, name, api_competition_code FROM leagues WHERE api_competition_code IS NOT NULL AND api_competition_code NOT IN ('WC', 'EC')"
  );

  const summary = { leagues: 0, totalScorers: 0, errors: [] };

  for (const league of leagues) {
    console.log(`🔄 Syncing scorers for ${league.name}...`);
    const result = await syncLeagueScorers(league.id, league.api_competition_code);

    summary.leagues++;
    summary.totalScorers += result.updated;
    summary.errors.push(...result.errors);

    console.log(`   ✅ ${result.updated} scorers`);
  }

  console.log(`\n📊 Scorers sync complete: ${summary.leagues} leagues, ${summary.totalScorers} total scorers`);
  return summary;
}

module.exports = { syncLeagueScorers, syncAllScorers, ensureTable };
