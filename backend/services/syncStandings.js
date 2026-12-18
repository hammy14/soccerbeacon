/**
 * Standings Sync Service
 * 
 * Syncs league standings from football-data.org.
 * Updates position, points, W/D/L, goals for/against for each team.
 */

const footballApi = require('./footballDataApi');
const pool = require('../config/database');

/**
 * Sync standings for a single league
 * @param {number} leagueId - Our league ID
 * @param {string} competitionCode - football-data.org competition code
 * @returns {object} - { updated, added, skipped, errors }
 */
async function syncLeagueStandings(leagueId, competitionCode) {
  const results = { updated: 0, added: 0, skipped: 0, errors: [] };

  try {
    const data = await footballApi.getStandings(competitionCode);
    
    // Get the TOTAL standings (not HOME or AWAY)
    const standingsData = data.standings || [];
    const totalStandings = standingsData.find(s => s.type === 'TOTAL');
    
    if (!totalStandings || !totalStandings.table) {
      results.errors.push(`No TOTAL standings found for ${competitionCode}`);
      return results;
    }

    const table = totalStandings.table;
    
    // Determine season
    const seasonStart = data.season?.startDate?.slice(0, 4);
    const seasonYear = seasonStart 
      ? `${seasonStart}-${String(parseInt(seasonStart) + 1).slice(2)}`
      : '2025-26';


    // Get team mapping (api_team_id -> our team id)
    const [teamRows] = await pool.query(
      'SELECT id, api_team_id FROM teams WHERE league_id = ? AND api_team_id IS NOT NULL',
      [leagueId]
    );
    const teamMap = new Map(teamRows.map(t => [t.api_team_id, t.id]));

    for (const entry of table) {
      try {
        const teamId = teamMap.get(entry.team.id);
        
        if (!teamId) {
          // Try to find by all teams (might be in CL from different league)
          const [allTeams] = await pool.query(
            'SELECT id FROM teams WHERE api_team_id = ?', [entry.team.id]
          );
          if (allTeams.length === 0) {
            results.skipped++;
            continue;
          }
          // Use the first match
          const mappedId = allTeams[0].id;
          await upsertStanding(connection, leagueId, mappedId, entry, seasonYear);
          results.updated++;
          continue;
        }

        await upsertStanding(connection, leagueId, teamId, entry, seasonYear);
        results.updated++;
      } catch (err) {
        results.errors.push(`${entry.team.name}: ${err.message}`);
      }
    }

  } catch (err) {
    results.errors.push(`League ${competitionCode}: ${err.message}`);
  }

  return results;
}

/**
 * Upsert a single standing record
 */
async function upsertStanding(connection, leagueId, teamId, entry, seasonYear) {
  const [existing] = await pool.query(
    'SELECT id FROM standings WHERE league_id = ? AND team_id = ? AND season_year = ?',
    [leagueId, teamId, seasonYear]
  );

  const values = {
    position: entry.position,
    played: entry.playedGames,
    won: entry.won,
    drawn: entry.draw,
    lost: entry.lost,
    goals_for: entry.goalsFor,
    goals_against: entry.goalsAgainst,
    goal_difference: entry.goalDifference,
    points: entry.points,
  };

  if (existing.length > 0) {
    await pool.query(
      `UPDATE standings SET position=?, played=?, won=?, drawn=?, lost=?, goals_for=?, goals_against=?, goal_difference=?, points=? WHERE id=?`,
      [values.position, values.played, values.won, values.drawn, values.lost, values.goals_for, values.goals_against, values.goal_difference, values.points, existing[0].id]
    );
  } else {
    await pool.query(
      `INSERT INTO standings (league_id, team_id, season_year, position, played, won, drawn, lost, goals_for, goals_against, goal_difference, points)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [leagueId, teamId, seasonYear, values.position, values.played, values.won, values.drawn, values.lost, values.goals_for, values.goals_against, values.goal_difference, values.points]
    );
  }
}

/**
 * Sync standings for all mapped leagues
 */
async function syncAllStandings() {
  const [leagues] = await pool.query(
    "SELECT id, name, api_competition_code FROM leagues WHERE api_competition_code IS NOT NULL AND api_competition_code NOT IN ('WC', 'EC')"
  );

  const summary = { leagues: 0, totalUpdated: 0, totalSkipped: 0, errors: [] };

  for (const league of leagues) {
    console.log(`🔄 Syncing standings for ${league.name} (${league.api_competition_code})...`);

    const result = await syncLeagueStandings(league.id, league.api_competition_code);

    summary.leagues++;
    summary.totalUpdated += result.updated;
    summary.totalSkipped += result.skipped;
    summary.errors.push(...result.errors);

    console.log(`   ✅ Updated: ${result.updated}, Skipped: ${result.skipped}`);
    if (result.errors.length) console.log(`   ⚠️  Errors:`, result.errors.slice(0, 3));
  }

  console.log(`\n📊 Standings sync complete: ${summary.leagues} leagues, ${summary.totalUpdated} standings updated, ${summary.errors.length} errors`);
  return summary;
}

module.exports = { syncLeagueStandings, syncAllStandings };
