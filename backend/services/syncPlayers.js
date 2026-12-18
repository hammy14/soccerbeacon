/**
 * Player/Squad Sync Service
 * 
 * Syncs team squads from football-data.org.
 * Imports player names, positions, nationalities, shirt numbers, DOB.
 * Maps API player IDs for deduplication.
 */

const footballApi = require('./footballDataApi');
const pool = require('../config/database');

// Map football-data.org positions to ours
const POSITION_MAP = {
  'Goalkeeper': 'Goalkeeper',
  'Defence': 'Defender',
  'Left-Back': 'Defender',
  'Right-Back': 'Defender',
  'Centre-Back': 'Defender',
  'Defensive Midfield': 'Midfielder',
  'Midfield': 'Midfielder',
  'Central Midfield': 'Midfielder',
  'Attacking Midfield': 'Midfielder',
  'Left Midfield': 'Midfielder',
  'Right Midfield': 'Midfielder',
  'Left Winger': 'Forward',
  'Right Winger': 'Forward',
  'Offence': 'Forward',
  'Centre-Forward': 'Forward',
};

/**
 * Sync squad for a single team
 * @param {number} teamId - Our team ID
 * @param {number} apiTeamId - football-data.org team ID
 * @returns {object} - { added, updated, skipped, errors }
 */
async function syncTeamSquad(teamId, apiTeamId) {
  const results = { added: 0, updated: 0, skipped: 0, errors: [] };

  try {
    const data = await footballApi.getTeam(apiTeamId);
    const squad = data.squad || [];

    if (squad.length === 0) {
      return results;
    }


    for (const player of squad) {
      try {
        const position = POSITION_MAP[player.position] || player.position || null;
        const dob = player.dateOfBirth || null;
        const nationality = player.nationality || null;
        const name = player.name;

        // Check if player exists by api_player_id
        const [existing] = await pool.query(
          'SELECT id, team_id, name, position, nationality FROM players WHERE api_player_id = ?',
          [player.id]
        );

        if (existing.length > 0) {
          const curr = existing[0];
          // Update if team changed (transfer) or details changed
          const needsUpdate = curr.team_id !== teamId || curr.position !== position || curr.nationality !== nationality;

          if (needsUpdate) {
            await pool.query(
              'UPDATE players SET team_id=?, position=?, nationality=?, date_of_birth=COALESCE(?,date_of_birth) WHERE id=?',
              [teamId, position, nationality, dob, curr.id]
            );
            results.updated++;
          } else {
            results.skipped++;
          }
        } else {
          // Check by name + team (might exist without api_player_id)
          const [byName] = await pool.query(
            'SELECT id FROM players WHERE team_id = ? AND LOWER(name) = LOWER(?)',
            [teamId, name]
          );

          if (byName.length > 0) {
            // Map existing player to API ID
            await pool.query(
              'UPDATE players SET api_player_id=?, position=COALESCE(?,position), nationality=COALESCE(?,nationality), date_of_birth=COALESCE(?,date_of_birth) WHERE id=?',
              [player.id, position, nationality, dob, byName[0].id]
            );
            results.updated++;
          } else {
            // Insert new player
            await pool.query(
              `INSERT INTO players (team_id, name, api_player_id, position, nationality, date_of_birth)
               VALUES (?, ?, ?, ?, ?, ?)`,
              [teamId, name, player.id, position, nationality, dob]
            );
            results.added++;
          }
        }
      } catch (err) {
        results.errors.push(`${player.name}: ${err.message}`);
      }
    }

  } catch (err) {
    results.errors.push(`Team ${apiTeamId}: ${err.message}`);
  }

  return results;
}

/**
 * Sync squads for all teams in a league
 * @param {string} competitionCode - football-data.org competition code
 */
async function syncLeagueSquads(competitionCode) {
  const [teams] = await pool.query(
    `SELECT t.id, t.api_team_id, t.name FROM teams t
     JOIN leagues l ON t.league_id = l.id
     WHERE l.api_competition_code = ? AND t.api_team_id IS NOT NULL`,
    [competitionCode]
  );

  const summary = { teams: 0, added: 0, updated: 0, skipped: 0, errors: [] };

  for (const team of teams) {
    const result = await syncTeamSquad(team.id, team.api_team_id);
    summary.teams++;
    summary.added += result.added;
    summary.updated += result.updated;
    summary.skipped += result.skipped;
    summary.errors.push(...result.errors);
  }

  return summary;
}

/**
 * Sync squads for all mapped leagues (top leagues only to save API calls)
 * @param {array} codes - Competition codes to sync (defaults to top 5)
 */
async function syncAllSquads(codes) {
  const targetCodes = codes || ['PL', 'PD', 'SA', 'BL1', 'FL1'];

  const summary = { leagues: 0, totalTeams: 0, totalAdded: 0, totalUpdated: 0, totalSkipped: 0, errors: [] };

  for (const code of targetCodes) {
    console.log(`🔄 Syncing squads for ${code}...`);
    const result = await syncLeagueSquads(code);

    summary.leagues++;
    summary.totalTeams += result.teams;
    summary.totalAdded += result.added;
    summary.totalUpdated += result.updated;
    summary.totalSkipped += result.skipped;
    summary.errors.push(...result.errors);

    console.log(`   ✅ ${result.teams} teams: +${result.added} players, ~${result.updated} updated`);
  }

  console.log(`\n📊 Squad sync complete: ${summary.leagues} leagues, ${summary.totalTeams} teams, +${summary.totalAdded} new players, ~${summary.totalUpdated} updated`);
  return summary;
}

module.exports = { syncTeamSquad, syncLeagueSquads, syncAllSquads };
