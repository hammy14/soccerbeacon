/**
 * Team Sync Service
 * 
 * Fetches teams from football-data.org for all mapped leagues
 * and syncs them into our database. Creates new teams, updates existing ones,
 * and maps API team IDs.
 */

const footballApi = require('./footballDataApi');
const pool = require('../config/database');

/**
 * Sync teams for a single league
 * @param {number} leagueId - Our league ID
 * @param {string} competitionCode - football-data.org competition code
 * @returns {object} - { added, updated, skipped, errors }
 */
async function syncLeagueTeams(leagueId, competitionCode) {
  const results = { added: 0, updated: 0, skipped: 0, errors: [] };

  try {
    const data = await footballApi.getTeams(competitionCode);
    const apiTeams = data.teams || [];


    for (const apiTeam of apiTeams) {
      try {
        // Check if team already exists by api_team_id
        const [existing] = await pool.query(
          'SELECT id, name, logo_url, city, stadium, founded_year FROM teams WHERE api_team_id = ?',
          [apiTeam.id]
        );

        if (existing.length > 0) {
          // Update existing team
          const team = existing[0];
          const needsUpdate =
            team.city !== (apiTeam.address?.split(',')[0]?.trim() || team.city) ||
            team.stadium !== (apiTeam.venue || team.stadium) ||
            team.founded_year !== (apiTeam.founded || team.founded_year);

          if (needsUpdate) {
            await pool.query(
              'UPDATE teams SET city=COALESCE(?,city), stadium=COALESCE(?,stadium), founded_year=COALESCE(?,founded_year) WHERE id=?',
              [
                apiTeam.address?.split(',')[0]?.trim() || null,
                apiTeam.venue || null,
                apiTeam.founded || null,
                team.id,
              ]
            );
            results.updated++;
          } else {
            results.skipped++;
          }
        } else {
          // Check if team exists by name in this league (not yet mapped)
          const [byName] = await pool.query(
            'SELECT id FROM teams WHERE league_id = ? AND LOWER(name) = LOWER(?)',
            [leagueId, apiTeam.shortName || apiTeam.name]
          );

          if (byName.length > 0) {
            // Map existing team to API ID and update details
            await pool.query(
              'UPDATE teams SET api_team_id=?, city=COALESCE(?,city), stadium=COALESCE(?,stadium), founded_year=COALESCE(?,founded_year) WHERE id=?',
              [
                apiTeam.id,
                apiTeam.address?.split(',')[0]?.trim() || null,
                apiTeam.venue || null,
                apiTeam.founded || null,
                byName[0].id,
              ]
            );
            results.updated++;
          } else {
            // Create new team
            await pool.query(
              `INSERT INTO teams (league_id, name, api_team_id, city, stadium, founded_year, logo_url)
               VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [
                leagueId,
                apiTeam.shortName || apiTeam.name,
                apiTeam.id,
                apiTeam.address?.split(',')[0]?.trim() || null,
                apiTeam.venue || null,
                apiTeam.founded || null,
                apiTeam.crest || null,
              ]
            );
            results.added++;
          }
        }
      } catch (err) {
        results.errors.push(`${apiTeam.name}: ${err.message}`);
      }
    }

  } catch (err) {
    results.errors.push(`League ${competitionCode}: ${err.message}`);
  }

  return results;
}

/**
 * Sync teams for all mapped leagues
 * @returns {object} - Summary of all syncs
 */
async function syncAllTeams() {
  const [leagues] = await pool.query(
    'SELECT id, name, api_competition_code FROM leagues WHERE api_competition_code IS NOT NULL'
  );

  const summary = { leagues: 0, totalAdded: 0, totalUpdated: 0, totalSkipped: 0, errors: [] };

  for (const league of leagues) {
    console.log(`🔄 Syncing teams for ${league.name} (${league.api_competition_code})...`);
    const result = await syncLeagueTeams(league.id, league.api_competition_code);

    summary.leagues++;
    summary.totalAdded += result.added;
    summary.totalUpdated += result.updated;
    summary.totalSkipped += result.skipped;
    summary.errors.push(...result.errors);

    console.log(`   ✅ Added: ${result.added}, Updated: ${result.updated}, Skipped: ${result.skipped}`);
    if (result.errors.length) console.log(`   ⚠️  Errors: ${result.errors.length}`);
  }

  console.log(`\n📊 Team sync complete: ${summary.leagues} leagues, +${summary.totalAdded} new, ~${summary.totalUpdated} updated, ${summary.errors.length} errors`);
  return summary;
}

module.exports = { syncLeagueTeams, syncAllTeams };
