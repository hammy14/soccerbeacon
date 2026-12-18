/**
 * Football-Data.org API Client (v4)
 * 
 * Rate-limited, cached, and resilient API client for football-data.org.
 * Free tier: 10 requests per minute.
 * 
 * Usage:
 *   const api = require('./services/footballDataApi');
 *   const standings = await api.getStandings('PL');
 *   const matches = await api.getMatches('PL', { status: 'LIVE' });
 */

const axios = require('axios');
const Bottleneck = require('bottleneck');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

// ── Configuration ──────────────────────────────────────────────────────────────
const API_BASE = 'https://api.football-data.org/v4';
const API_KEY = process.env.FOOTBALL_DATA_API_KEY;

if (!API_KEY) {
  console.warn('⚠️  FOOTBALL_DATA_API_KEY not set in .env — API calls will fail');
}

// ── Rate Limiter (10 requests per 60 seconds) ──────────────────────────────────
const limiter = new Bottleneck({
  reservoir: 10,           // 10 tokens available
  reservoirRefreshAmount: 10,
  reservoirRefreshInterval: 60 * 1000, // Refill every 60 seconds
  maxConcurrent: 1,        // One request at a time to be safe
  minTime: 6000,           // Minimum 6s between requests (10/min = 1 every 6s)
});

// ── In-Memory Cache ────────────────────────────────────────────────────────────
const cache = new Map();

const CACHE_TTL = {
  competitions: 24 * 60 * 60 * 1000,  // 24 hours
  teams: 60 * 60 * 1000,              // 1 hour
  standings: 5 * 60 * 1000,           // 5 minutes
  matches: 60 * 1000,                 // 1 minute (for live)
  scorers: 30 * 60 * 1000,            // 30 minutes
  default: 5 * 60 * 1000,             // 5 minutes
};

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(key, data, ttlMs) {
  cache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

function clearCache(pattern) {
  if (!pattern) {
    cache.clear();
    return;
  }
  for (const key of cache.keys()) {
    if (key.includes(pattern)) cache.delete(key);
  }
}

// ── HTTP Client ────────────────────────────────────────────────────────────────
const client = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
  headers: {
    'X-Auth-Token': API_KEY,
  },
});

// ── Request with Rate Limiting + Retry ─────────────────────────────────────────
async function apiRequest(endpoint, params = {}, cacheCategory = 'default') {
  const cacheKey = `${endpoint}?${JSON.stringify(params)}`;
  
  // Check cache first
  const cached = getCached(cacheKey);
  if (cached) return cached;

  // Rate-limited request
  const response = await limiter.schedule(async () => {
    try {
      const res = await client.get(endpoint, { params });
      return res.data;
    } catch (error) {
      if (error.response) {
        const status = error.response.status;
        
        // Rate limited — wait and retry once
        if (status === 429) {
          const retryAfter = parseInt(error.response.headers['x-requestcounter-reset'] || '60');
          console.warn(`⏳ Rate limited. Waiting ${retryAfter}s...`);
          await new Promise(resolve => setTimeout(resolve, retryAfter * 1000));
          const retryRes = await client.get(endpoint, { params });
          return retryRes.data;
        }
        
        // Auth error
        if (status === 403) {
          throw new Error(`API access denied (403). Check your API key and tier permissions for: ${endpoint}`);
        }
        
        // Not found
        if (status === 404) {
          throw new Error(`Resource not found (404): ${endpoint}`);
        }

        throw new Error(`API error ${status}: ${error.response.data?.message || 'Unknown error'}`);
      }
      
      // Network error
      if (error.code === 'ECONNABORTED') {
        throw new Error(`API timeout: ${endpoint}`);
      }
      
      throw error;
    }
  });

  // Cache the response
  const ttl = CACHE_TTL[cacheCategory] || CACHE_TTL.default;
  setCache(cacheKey, response, ttl);
  
  return response;
}

// ── Public API Methods ─────────────────────────────────────────────────────────

/**
 * Get all available competitions
 * GET /v4/competitions
 */
async function getCompetitions() {
  return apiRequest('/competitions', {}, 'competitions');
}

/**
 * Get a specific competition details
 * GET /v4/competitions/{code}
 * @param {string} code - Competition code (PL, PD, SA, BL1, FL1, etc.)
 */
async function getCompetition(code) {
  return apiRequest(`/competitions/${code}`, {}, 'competitions');
}

/**
 * Get standings for a competition
 * GET /v4/competitions/{code}/standings
 * @param {string} code - Competition code
 * @param {object} options - { season: 2024 }
 */
async function getStandings(code, options = {}) {
  return apiRequest(`/competitions/${code}/standings`, options, 'standings');
}

/**
 * Get matches for a competition
 * GET /v4/competitions/{code}/matches
 * @param {string} code - Competition code
 * @param {object} options - { status, dateFrom, dateTo, matchday, season }
 *   status: SCHEDULED, TIMED, LIVE, IN_PLAY, PAUSED, FINISHED, POSTPONED, CANCELLED
 */
async function getMatches(code, options = {}) {
  const cacheCategory = options.status === 'LIVE' || options.status === 'IN_PLAY' ? 'matches' : 'default';
  return apiRequest(`/competitions/${code}/matches`, options, cacheCategory);
}

/**
 * Get all live matches across all competitions
 * GET /v4/matches
 * @param {object} options - { status: 'LIVE', competitions: 'PL,PD,SA' }
 */
async function getAllMatches(options = {}) {
  return apiRequest('/matches', options, 'matches');
}

/**
 * Get a single match by ID
 * GET /v4/matches/{id}
 * @param {number} id - Football-data match ID
 */
async function getMatch(id) {
  return apiRequest(`/matches/${id}`, {}, 'matches');
}

/**
 * Get teams for a competition
 * GET /v4/competitions/{code}/teams
 * @param {string} code - Competition code
 * @param {object} options - { season }
 */
async function getTeams(code, options = {}) {
  return apiRequest(`/competitions/${code}/teams`, options, 'teams');
}

/**
 * Get a single team (includes squad)
 * GET /v4/teams/{id}
 * @param {number} id - Football-data team ID
 */
async function getTeam(id) {
  return apiRequest(`/teams/${id}`, {}, 'teams');
}

/**
 * Get top scorers for a competition
 * GET /v4/competitions/{code}/scorers
 * @param {string} code - Competition code
 * @param {object} options - { limit, season }
 */
async function getScorers(code, options = { limit: 20 }) {
  return apiRequest(`/competitions/${code}/scorers`, options, 'scorers');
}

/**
 * Get a person (player/coach) by ID
 * GET /v4/persons/{id}
 * @param {number} id - Football-data person ID
 */
async function getPerson(id) {
  return apiRequest(`/persons/${id}`, {}, 'default');
}

// ── Utility Methods ────────────────────────────────────────────────────────────

/**
 * Get rate limiter status
 */
function getRateLimitStatus() {
  const counts = limiter.counts();
  return {
    running: counts.RUNNING,
    queued: counts.QUEUED,
    reservoir: limiter.reservoir,
    cacheSize: cache.size,
  };
}

/**
 * Check if API key is configured
 */
function isConfigured() {
  return !!API_KEY;
}

// ── Competition Code Reference ─────────────────────────────────────────────────
// Free tier competitions:
const COMPETITION_CODES = {
  PREMIER_LEAGUE: 'PL',
  LA_LIGA: 'PD',
  SERIE_A: 'SA',
  BUNDESLIGA: 'BL1',
  LIGUE_1: 'FL1',
  EREDIVISIE: 'DED',
  CHAMPIONSHIP: 'ELC',
  CHAMPIONS_LEAGUE: 'CL',
  EUROPEAN_CHAMPIONSHIP: 'EC',
  WORLD_CUP: 'WC',
  COPA_LIBERTADORES: 'CLI',
  BRAZILIAN_SERIE_A: 'BSA',
};

module.exports = {
  // Core methods
  getCompetitions,
  getCompetition,
  getStandings,
  getMatches,
  getAllMatches,
  getMatch,
  getTeams,
  getTeam,
  getScorers,
  getPerson,
  
  // Utilities
  getRateLimitStatus,
  isConfigured,
  clearCache,
  
  // Constants
  COMPETITION_CODES,
};
