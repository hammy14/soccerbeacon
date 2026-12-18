/**
 * Fixture Import Service
 * 
 * Imports upcoming and recent match fixtures from football-data.org.
 * Maps teams, sets match dates, and populates the matches table.
 * Handles deduplication via api_match_id.
 */

const footballApi = require('./footballDataApi');
const pool = require('../config/database');

// Map football-data.org status to our status enum
const STATUS_MAP = {
  'SCHEDULED': 'scheduled',
  'TIMED': 'scheduled',
  'LIVE': 'live',
  'IN_PLAY': 'live',
  'PAUSED': 'live',
  'FINISHED': 'finished',
  'POSTPONED': 'postponed',
  'CANCELLED': 'cancelled',
  'SUSPENDED': 'postponed',
  'AWARDED': 'finished',
};

/**
 * Sync fixtures for a single league
 * @param {number} leagueId - Our league ID
 * @param {string} competitionCode - football-data.org competition code
 * @param {object} options - { dateFrom, dateTo, status }
 * @returns {object} - { added, updated, skipped, errors }
 */
async function syncLeagueFixtures(leagueId, competitionCode, options = {}) {
  const results = { added: 0, updated: 0, skipped: 0, errors: [] };

  try {
    const params = {};
    if (options.dateFrom) params.dateFrom = options.dateFrom;
    if (options.dateTo) params.dateTo = options.dateTo;
    if (options.status) params.status = options.status;

    const data = await footballApi.getMatches(competitionCode, params);
    const apiMatches = data.matches || [];

    if (apiMatches.length === 0) {
      return results;
    }


    // Get team mapping for this league (api_team_id -> our team id)
    const [teamRows] = await pool.query(
      'SELECT id, api_team_id FROM teams WHERE api_team_id IS NOT NULL'
    );
    const teamMap = new Map(teamRows.map(t => [t.api_team_id, t.id]));

    for (const match of apiMatches) {
      try {
        const homeTeamId = teamMap.get(match.homeTeam?.id);
        const awayTeamId = teamMap.get(match.awayTeam?.id);

        // Skip if we can't map both teams
        if (!homeTeamId || !awayTeamId) {
          results.skipped++;
          continue;
        }

        const status = STATUS_MAP[match.status] || 'scheduled';
        const homeScore = match.score?.fullTime?.home ?? null;
        const awayScore = match.score?.fullTime?.away ?? null;
        // football-data.org returns ISO-8601 UTC (e.g. 2026-08-21T19:00:00Z);
        // MySQL DATETIME needs 'YYYY-MM-DD HH:MM:SS'.
        const matchDate = match.utcDate
          ? new Date(match.utcDate).toISOString().slice(0, 19).replace('T', ' ')
          : null;
        const season = data.competition?.season?.startDate?.slice(0, 4) 
          ? `${data.competition.season.startDate.slice(0, 4)}-${String(parseInt(data.competition.season.startDate.slice(0, 4)) + 1).slice(2)}`
          : '2025-26';

        // Check if match already exists by api_match_id
        const [existing] = await pool.query(
          'SELECT id, status, home_score, away_score FROM matches WHERE api_match_id = ?',
          [match.id]
        );

        if (existing.length > 0) {
          // Update if score or status changed
          const curr = existing[0];
          if (curr.status !== status || curr.home_score !== homeScore || curr.away_score !== awayScore) {
            await pool.query(
              'UPDATE matches SET status=?, home_score=?, away_score=?, match_date=? WHERE id=?',
              [status, homeScore, awayScore, matchDate, curr.id]
            );
            results.updated++;
          } else {
            results.skipped++;
          }
        } else {
          // Insert new match
          await pool.query(
            `INSERT INTO matches (league_id, home_team_id, away_team_id, match_date, status, home_score, away_score, api_match_id, season)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [leagueId, homeTeamId, awayTeamId, matchDate, status, homeScore, awayScore, match.id, season]
          );
          results.added++;
        }
      } catch (err) {
        results.errors.push(`Match ${match.id}: ${err.message}`);
      }
    }

  } catch (err) {
    results.errors.push(`League ${competitionCode}: ${err.message}`);
  }

  return results;
}

/**
 * Sync all fixtures for all mapped leagues
 * Imports scheduled (upcoming) and recently finished matches
 * @param {object} options - { daysBack: 7, daysForward: 30 }
 */
async function syncAllFixtures(options = {}) {
  const daysBack = options.daysBack || 7;
  const daysForward = options.daysForward || 30;

  const now = new Date();
  const dateFrom = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const dateTo = new Date(now.getTime() + daysForward * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const [leagues] = await pool.query(
    'SELECT id, name, api_competition_code FROM leagues WHERE api_competition_code IS NOT NULL'
  );

  const summary = { leagues: 0, totalAdded: 0, totalUpdated: 0, totalSkipped: 0, errors: [], dateRange: `${dateFrom} to ${dateTo}` };

  for (const league of leagues) {
    console.log(`🔄 Syncing fixtures for ${league.name} (${league.api_competition_code})...`);

    const result = await syncLeagueFixtures(league.id, league.api_competition_code, {
      dateFrom,
      dateTo,
    });

    summary.leagues++;
    summary.totalAdded += result.added;
    summary.totalUpdated += result.updated;
    summary.totalSkipped += result.skipped;
    summary.errors.push(...result.errors);

    console.log(`   ✅ Added: ${result.added}, Updated: ${result.updated}, Skipped: ${result.skipped}`);
    if (result.errors.length) console.log(`   ⚠️  Errors: ${result.errors.length}`);
  }

  // Update last_synced_at for all synced leagues
  const connection2 = await pool.getConnection();
  await connection2.query("UPDATE leagues SET last_synced_at = NOW() WHERE api_competition_code IS NOT NULL");
  connection2.release();

  console.log(`\n📊 Fixture sync complete: ${summary.leagues} leagues, +${summary.totalAdded} new, ~${summary.totalUpdated} updated, ${summary.errors.length} errors`);
  console.log(`   Date range: ${summary.dateRange}`);
  return summary;
}

/**
 * Sync only finished matches (for updating scores)
 */
async function syncFinishedMatches(daysBack = 3) {
  const dateFrom = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const dateTo = new Date().toISOString().slice(0, 10);

  const [leagues] = await pool.query(
    'SELECT id, name, api_competition_code FROM leagues WHERE api_competition_code IS NOT NULL'
  );

  let totalUpdated = 0;

  for (const league of leagues) {
    const result = await syncLeagueFixtures(league.id, league.api_competition_code, {
      dateFrom,
      dateTo,
      status: 'FINISHED',
    });
    totalUpdated += result.updated + result.added;
  }

  console.log(`📊 Finished matches sync: ${totalUpdated} matches updated`);
  return { totalUpdated };
}

module.exports = { syncLeagueFixtures, syncAllFixtures, syncFinishedMatches };
