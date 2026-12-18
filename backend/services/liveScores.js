/**
 * Live Score Polling Service
 * 
 * Polls football-data.org for live match scores during active match windows.
 * Updates scores in real-time (every 60s) when matches are in progress.
 * Automatically starts/stops based on whether matches are happening.
 */

const footballApi = require('./footballDataApi');
const pool = require('../config/database');

// Status mapping
const STATUS_MAP = {
  'LIVE': 'live',
  'IN_PLAY': 'live',
  'PAUSED': 'live',
  'FINISHED': 'finished',
  'HALF_TIME': 'live',
};

let pollingInterval = null;
let isPolling = false;
let lastPollResult = { timestamp: null, matchesUpdated: 0, liveMatches: 0, error: null };
let wsHandler = null; // WebSocket handler reference

/**
 * Set WebSocket handler for broadcasting updates
 */
function setWebSocketHandler(handler) {
  wsHandler = handler;
}

/**
 * Get live scores for a specific match
 */
async function getMatchDetails(matchId) {
  try {
    const [rows] = await pool.query(
      `SELECT m.*, ht.name as home_team_name, at.name as away_team_name, l.name as league_name
       FROM matches m
       LEFT JOIN teams ht ON m.home_team_id = ht.id
       LEFT JOIN teams at ON m.away_team_id = at.id
       LEFT JOIN leagues l ON m.league_id = l.id
       WHERE m.id = ?`,
      [matchId]
    );
    return rows[0] || null;
  } catch (err) {
    console.error('Error fetching match details:', err.message);
    return null;
  }
}

/**
 * Get all live scores
 */
async function getLiveScores() {
  try {
    const [rows] = await pool.query(
      `SELECT m.id, m.home_team_id, m.away_team_id, m.home_score, m.away_score, m.status, m.match_date,
              ht.name as home_team_name, at.name as away_team_name, l.name as league_name
       FROM matches m
       LEFT JOIN teams ht ON m.home_team_id = ht.id
       LEFT JOIN teams at ON m.away_team_id = at.id
       LEFT JOIN leagues l ON m.league_id = l.id
       WHERE m.status IN ('live', 'scheduled')
       ORDER BY m.match_date DESC
       LIMIT 50`
    );
    return rows;
  } catch (err) {
    console.error('Error fetching live scores:', err.message);
    return [];
  }
}

/**
 * Poll for live scores once
 * @returns {object} - { matchesUpdated, liveMatches, errors }
 */
async function pollLiveScores() {
  const result = { matchesUpdated: 0, liveMatches: 0, errors: [] };

  try {
    // Get all live matches across our competitions
    const competitionCodes = footballApi.COMPETITION_CODES;
    const codes = Object.values(competitionCodes).join(',');

    const data = await footballApi.getAllMatches({ status: 'LIVE', competitions: codes });
    const liveMatches = data.matches || [];

    result.liveMatches = liveMatches.length;

    if (liveMatches.length === 0) {
      lastPollResult = { timestamp: new Date().toISOString(), ...result };
      return result;
    }

    console.log(`⚽ ${liveMatches.length} live match(es) found`);


    for (const match of liveMatches) {
      try {
        const status = STATUS_MAP[match.status] || 'live';
        const homeScore = match.score?.fullTime?.home ?? match.score?.halfTime?.home ?? 0;
        const awayScore = match.score?.fullTime?.away ?? match.score?.halfTime?.away ?? 0;

        // Update by api_match_id
        const [updateResult] = await pool.query(
          'UPDATE matches SET status=?, home_score=?, away_score=? WHERE api_match_id=? AND (status != ? OR home_score != ? OR away_score != ?)',
          [status, homeScore, awayScore, match.id, status, homeScore, awayScore]
        );

        if (updateResult.affectedRows > 0) {
          result.matchesUpdated++;
          console.log(`   🔄 ${match.homeTeam.shortName} ${homeScore}-${awayScore} ${match.awayTeam.shortName} (${match.status})`);
          
          // Broadcast update via WebSocket
          if (wsHandler) {
            wsHandler.broadcastScoreUpdate(match.id, homeScore, awayScore);
          }
        }
      } catch (err) {
        result.errors.push(`Match ${match.id}: ${err.message}`);
      }
    }

  } catch (err) {
    result.errors.push(err.message);
    console.error('❌ Live score poll error:', err.message);
  }

  lastPollResult = { timestamp: new Date().toISOString(), ...result };
  return result;
}

/**
 * Check if there are matches happening soon (within ±3 hours)
 * Used to decide whether to start polling
 */
async function hasActiveMatchWindow() {
  try {
    const [rows] = await pool.query(
      `SELECT COUNT(*) as count FROM matches 
       WHERE api_match_id IS NOT NULL 
       AND (
         (status = 'live') OR
         (status = 'scheduled' AND match_date BETWEEN NOW() - INTERVAL 30 MINUTE AND NOW() + INTERVAL 3 HOUR)
       )`
    );
    return rows[0].count > 0;
  } catch (err) {
    console.error('Error checking match window:', err.message);
    return false;
  }
}

/**
 * Also check for recently finished matches and update their final scores
 */
async function updateRecentlyFinished() {
  try {
    const data = await footballApi.getAllMatches({
      status: 'FINISHED',
      competitions: Object.values(footballApi.COMPETITION_CODES).join(','),
    });
    const finishedMatches = data.matches || [];

    if (finishedMatches.length === 0) return 0;

    let updated = 0;

    for (const match of finishedMatches) {
      const homeScore = match.score?.fullTime?.home ?? null;
      const awayScore = match.score?.fullTime?.away ?? null;

      if (homeScore === null) continue;

      const [result] = await pool.query(
        "UPDATE matches SET status='finished', home_score=?, away_score=? WHERE api_match_id=? AND status != 'finished'",
        [homeScore, awayScore, match.id]
      );

      if (result.affectedRows > 0) updated++;
    }

    if (updated > 0) console.log(`   ✅ ${updated} match(es) marked as finished`);
    return updated;
  } catch (err) {
    // Don't fail the whole poll for this
    console.error('Error updating finished matches:', err.message);
    return 0;
  }
}

/**
 * Start live score polling (every 60 seconds)
 */
function startPolling(intervalMs = 60000) {
  if (isPolling) {
    console.log('⚠️  Already polling');
    return;
  }

  isPolling = true;
  console.log(`🟢 Live score polling started (every ${intervalMs / 1000}s)`);

  // Poll immediately
  pollLiveScores();
  updateRecentlyFinished();

  // Then poll on interval
  pollingInterval = setInterval(async () => {
    // Check if we should still be polling
    const active = await hasActiveMatchWindow();
    if (!active) {
      console.log('💤 No active matches — pausing live polling');
      stopPolling();
      return;
    }

    await pollLiveScores();
    await updateRecentlyFinished();
  }, intervalMs);
}

/**
 * Stop live score polling
 */
function stopPolling() {
  if (pollingInterval) {
    clearInterval(pollingInterval);
    pollingInterval = null;
  }
  isPolling = false;
  console.log('🔴 Live score polling stopped');
}

/**
 * Get current polling status
 */
function getStatus() {
  return {
    isPolling,
    lastPoll: lastPollResult,
  };
}

/**
 * Smart polling — checks if matches are happening and starts/stops accordingly
 * Call this on a longer interval (every 5 min) to manage the polling lifecycle
 */
async function smartPollCheck() {
  const active = await hasActiveMatchWindow();

  if (active && !isPolling) {
    console.log('🏟️  Matches detected — starting live polling');
    startPolling();
  } else if (!active && isPolling) {
    console.log('💤 No matches — stopping live polling');
    stopPolling();
  }
}

module.exports = {
  pollLiveScores,
  startPolling,
  stopPolling,
  getStatus,
  hasActiveMatchWindow,
  smartPollCheck,
  updateRecentlyFinished,
  setWebSocketHandler,
  getMatchDetails,
  getLiveScores,
};
