/**
 * Match Events Import Service
 * 
 * Imports goal scorers from finished matches into match_events table.
 * Uses match detail endpoint to get goals array.
 */

const footballApi = require('./footballDataApi');
const pool = require('../config/database');

const EVENT_TYPE_MAP = {
  'REGULAR': 'goal',
  'PENALTY': 'penalty',
  'OWN_GOAL': 'own_goal',
};

/**
 * Import events for a single match
 * @param {number} apiMatchId - football-data.org match ID
 * @param {number} ourMatchId - Our match ID
 */
async function importMatchEvents(apiMatchId, ourMatchId) {
  const results = { added: 0, skipped: 0, errors: [] };

  try {
    const data = await footballApi.getMatch(apiMatchId);
    const goals = data.goals || [];

    if (goals.length === 0) return results;


    // Get team mapping
    const homeApiTeamId = data.homeTeam?.id;
    const awayApiTeamId = data.awayTeam?.id;

    const [teams] = await pool.query(
      'SELECT id, api_team_id FROM teams WHERE api_team_id IN (?, ?)',
      [homeApiTeamId, awayApiTeamId]
    );
    const teamMap = new Map(teams.map(t => [t.api_team_id, t.id]));

    for (const goal of goals) {
      try {
        const eventType = EVENT_TYPE_MAP[goal.type] || 'goal';
        const minute = goal.minute || 0;

        // Determine which team scored
        const scorerTeamApiId = goal.team?.id;
        const teamId = teamMap.get(scorerTeamApiId);
        if (!teamId) { results.skipped++; continue; }

        // Find player by api_player_id
        let playerId = null;
        if (goal.scorer?.id) {
          const [players] = await pool.query(
            'SELECT id FROM players WHERE api_player_id = ?', [goal.scorer.id]
          );
          if (players.length > 0) playerId = players[0].id;
        }

        // Check for duplicate (same match, minute, team, type)
        const [existing] = await pool.query(
          'SELECT id FROM match_events WHERE match_id = ? AND minute = ? AND team_id = ? AND event_type = ? AND (player_id = ? OR player_id IS NULL)',
          [ourMatchId, minute, teamId, eventType, playerId]
        );

        if (existing.length > 0) {
          results.skipped++;
          continue;
        }

        // Find assist player
        let assistPlayerId = null;
        if (goal.assist?.id) {
          const [assistPlayers] = await pool.query(
            'SELECT id FROM players WHERE api_player_id = ?', [goal.assist.id]
          );
          if (assistPlayers.length > 0) assistPlayerId = assistPlayers[0].id;
        }

        await pool.query(
          `INSERT INTO match_events (match_id, team_id, player_id, event_type, minute, related_player_id, description)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [ourMatchId, teamId, playerId, eventType, minute, assistPlayerId, goal.scorer?.name || null]
        );
        results.added++;
      } catch (err) {
        results.errors.push(`Goal at ${goal.minute}': ${err.message}`);
      }
    }

  } catch (err) {
    results.errors.push(`Match ${apiMatchId}: ${err.message}`);
  }

  return results;
}

/**
 * Import events for all recently finished matches that don't have events yet
 * @param {number} daysBack - How many days back to check
 */
async function syncRecentMatchEvents(daysBack = 7) {

  // Find finished matches with api_match_id that have no events
  const [matches] = await pool.query(
    `SELECT m.id, m.api_match_id, ht.name AS home, at.name AS away
     FROM matches m
     JOIN teams ht ON m.home_team_id = ht.id
     JOIN teams at ON m.away_team_id = at.id
     LEFT JOIN match_events me ON me.match_id = m.id
     WHERE m.status = 'finished'
       AND m.api_match_id IS NOT NULL
       AND m.match_date >= DATE_SUB(NOW(), INTERVAL ? DAY)
       AND me.id IS NULL
     ORDER BY m.match_date DESC
     LIMIT 20`,
    [daysBack]
  );

  const summary = { matches: 0, totalAdded: 0, errors: [] };

  console.log(`🔄 Importing events for ${matches.length} finished matches...`);

  for (const match of matches) {
    const result = await importMatchEvents(match.api_match_id, match.id);
    summary.matches++;
    summary.totalAdded += result.added;
    summary.errors.push(...result.errors);

    if (result.added > 0) {
      console.log(`   ⚽ ${match.home} vs ${match.away}: ${result.added} events`);
    }
  }

  console.log(`\n📊 Match events sync: ${summary.matches} matches processed, ${summary.totalAdded} events added`);
  return summary;
}

module.exports = { importMatchEvents, syncRecentMatchEvents };
