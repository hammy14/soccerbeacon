/**
 * Cron Job Scheduler
 * 
 * Manages all sync services on appropriate intervals.
 * Respects rate limits by staggering jobs.
 * 
 * Schedule:
 *   - Fixtures: Every 6 hours (6am, 12pm, 6pm, 12am)
 *   - Standings: Every 6 hours (offset by 2 min from fixtures)
 *   - Live scores: Smart polling (every 5 min check, 60s when active)
 *   - Teams: Weekly (Sunday 3am)
 *   - Recently finished: Every 30 minutes
 */

const cron = require('node-cron');
const { syncAllFixtures, syncFinishedMatches } = require('./syncFixtures');
const { syncAllStandings } = require('./syncStandings');
const { syncAllTeams } = require('./syncTeams');
const { smartPollCheck, getStatus: getLiveStatus, stopPolling } = require('./liveScores');

// ── Job State Tracking ─────────────────────────────────────────────────────────
const jobStatus = {
  fixtures: { lastRun: null, lastResult: null, running: false, error: null },
  standings: { lastRun: null, lastResult: null, running: false, error: null },
  teams: { lastRun: null, lastResult: null, running: false, error: null },
  liveCheck: { lastRun: null, lastResult: null, running: false, error: null },
  finished: { lastRun: null, lastResult: null, running: false, error: null },
};

let schedulerEnabled = true;
const jobs = [];

/**
 * Run a job with mutex (prevent overlapping runs)
 */
async function runJob(name, fn) {
  if (!schedulerEnabled) return;
  if (jobStatus[name].running) {
    console.log(`⏭️  ${name} already running, skipping`);
    return;
  }

  jobStatus[name].running = true;
  jobStatus[name].error = null;

  try {
    console.log(`\n⏰ [${new Date().toISOString()}] Running: ${name}`);
    const result = await fn();
    jobStatus[name].lastResult = result;
    jobStatus[name].lastRun = new Date().toISOString();
    console.log(`✅ ${name} complete`);
  } catch (err) {
    jobStatus[name].error = err.message;
    console.error(`❌ ${name} failed:`, err.message);
  } finally {
    jobStatus[name].running = false;
  }
}

/**
 * Start all scheduled jobs
 */
function startScheduler() {
  schedulerEnabled = true;

  // Fixtures sync: every 6 hours at minute 0
  // "At minute 0 past every 6th hour"
  jobs.push(cron.schedule('0 */6 * * *', () => {
    runJob('fixtures', () => syncAllFixtures({ daysBack: 3, daysForward: 14 }));
  }));

  // Standings sync: every 6 hours at minute 2 (offset to avoid rate limit clash)
  jobs.push(cron.schedule('2 */6 * * *', () => {
    runJob('standings', syncAllStandings);
  }));

  // Teams sync: weekly on Sunday at 3:00 AM
  jobs.push(cron.schedule('0 3 * * 0', () => {
    runJob('teams', syncAllTeams);
  }));

  // Live score smart check: every 5 minutes
  jobs.push(cron.schedule('*/5 * * * *', () => {
    runJob('liveCheck', smartPollCheck);
  }));

  // Recently finished matches: every 30 minutes
  jobs.push(cron.schedule('*/30 * * * *', () => {
    runJob('finished', () => syncFinishedMatches(1));
  }));

  console.log('📅 Scheduler started with 5 jobs:');
  console.log('   • Fixtures: every 6 hours');
  console.log('   • Standings: every 6 hours (+2min offset)');
  console.log('   • Teams: weekly (Sun 3am)');
  console.log('   • Live check: every 5 minutes');
  console.log('   • Finished matches: every 30 minutes');
}

/**
 * Stop all scheduled jobs
 */
function stopScheduler() {
  schedulerEnabled = false;
  jobs.forEach(job => job.stop());
  jobs.length = 0;
  stopPolling();
  console.log('📅 Scheduler stopped');
}

/**
 * Get status of all jobs
 */
function getSchedulerStatus() {
  return {
    enabled: schedulerEnabled,
    jobs: jobStatus,
    livePolling: getLiveStatus(),
    jobCount: jobs.length,
  };
}

/**
 * Manually trigger a specific sync
 * @param {string} jobName - fixtures, standings, teams, liveCheck, finished
 */
async function triggerJob(jobName) {
  const jobMap = {
    fixtures: () => syncAllFixtures({ daysBack: 3, daysForward: 14 }),
    standings: syncAllStandings,
    teams: syncAllTeams,
    liveCheck: smartPollCheck,
    finished: () => syncFinishedMatches(1),
  };

  if (!jobMap[jobName]) {
    throw new Error(`Unknown job: ${jobName}. Valid: ${Object.keys(jobMap).join(', ')}`);
  }

  await runJob(jobName, jobMap[jobName]);
  return jobStatus[jobName];
}

module.exports = {
  startScheduler,
  stopScheduler,
  getSchedulerStatus,
  triggerJob,
};
