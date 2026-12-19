/**
 * Leaderboards Routes
 * Provides endpoints for top scorers, assists, clean sheets, etc.
 */

const express = require('express');
const router = express.Router();
const pool = require('../config/database');

/**
 * GET /api/leaderboards/top-scorers
 * Get top scorers across leagues
 */
router.get('/top-scorers', async (req, res) => {
  try {
    const { league_id, season_id, limit = 20 } = req.query;

    let query = `
      SELECT 
        p.id,
        p.name as player_name,
        t.name as team_name,
        l.name as league_name,
        COUNT(DISTINCT CASE WHEN e.event_type = 'goal' THEN e.id END) as goals,
        COUNT(DISTINCT m.id) as matches_played
      FROM players p
      LEFT JOIN teams t ON p.team_id = t.id
      LEFT JOIN leagues l ON t.league_id = l.id
      LEFT JOIN match_events e ON p.id = e.player_id AND e.event_type = 'goal'
      LEFT JOIN matches m ON e.match_id = m.id
      WHERE p.id IS NOT NULL
    `;

    const params = [];

    if (league_id) {
      query += ` AND l.id = ?`;
      params.push(league_id);
    }

    if (season_id) {
      query += ` AND m.season_id = ?`;
      params.push(season_id);
    }

    query += `
      GROUP BY p.id, p.name, t.name, l.name
      HAVING goals > 0
      ORDER BY goals DESC
      LIMIT ?
    `;
    params.push(parseInt(limit));

    const connection = await pool.getConnection();
    const [rows] = await connection.query(query, params);
    connection.release();

    res.json(rows);
  } catch (err) {
    console.error('Error fetching top scorers:', err);
    res.status(500).json({ error: 'Failed to fetch top scorers' });
  }
});

/**
 * GET /api/leaderboards/top-assists
 * Get top assist providers
 */
router.get('/top-assists', async (req, res) => {
  try {
    const { league_id, season_id, limit = 20 } = req.query;

    let query = `
      SELECT 
        p.id,
        p.name as player_name,
        t.name as team_name,
        l.name as league_name,
        COUNT(DISTINCT CASE WHEN e.event_type = 'assist' THEN e.id END) as assists,
        COUNT(DISTINCT m.id) as matches_played
      FROM players p
      LEFT JOIN teams t ON p.team_id = t.id
      LEFT JOIN leagues l ON t.league_id = l.id
      LEFT JOIN match_events e ON p.id = e.player_id AND e.event_type = 'assist'
      LEFT JOIN matches m ON e.match_id = m.id
      WHERE p.id IS NOT NULL
    `;

    const params = [];

    if (league_id) {
      query += ` AND l.id = ?`;
      params.push(league_id);
    }

    if (season_id) {
      query += ` AND m.season_id = ?`;
      params.push(season_id);
    }

    query += `
      GROUP BY p.id, p.name, t.name, l.name
      HAVING assists > 0
      ORDER BY assists DESC
      LIMIT ?
    `;
    params.push(parseInt(limit));

    const connection = await pool.getConnection();
    const [rows] = await connection.query(query, params);
    connection.release();

    res.json(rows);
  } catch (err) {
    console.error('Error fetching top assists:', err);
    res.status(500).json({ error: 'Failed to fetch top assists' });
  }
});

/**
 * GET /api/leaderboards/clean-sheets
 * Get players with most clean sheets (goalkeepers/defenders)
 */
router.get('/clean-sheets', async (req, res) => {
  try {
    const { league_id, season_id, limit = 20 } = req.query;

    let query = `
      SELECT 
        p.id,
        p.name as player_name,
        t.name as team_name,
        l.name as league_name,
        COUNT(DISTINCT CASE WHEN m.home_score = 0 OR m.away_score = 0 THEN m.id END) as clean_sheets,
        COUNT(DISTINCT m.id) as matches_played
      FROM players p
      LEFT JOIN teams t ON p.team_id = t.id
      LEFT JOIN leagues l ON t.league_id = l.id
      LEFT JOIN matches m ON (m.home_team_id = t.id OR m.away_team_id = t.id)
      WHERE p.id IS NOT NULL AND p.position IN ('GK', 'DEF')
    `;

    const params = [];

    if (league_id) {
      query += ` AND l.id = ?`;
      params.push(league_id);
    }

    if (season_id) {
      query += ` AND m.season_id = ?`;
      params.push(season_id);
    }

    query += `
      GROUP BY p.id, p.name, t.name, l.name
      HAVING clean_sheets > 0
      ORDER BY clean_sheets DESC
      LIMIT ?
    `;
    params.push(parseInt(limit));

    const connection = await pool.getConnection();
    const [rows] = await connection.query(query, params);
    connection.release();

    res.json(rows);
  } catch (err) {
    console.error('Error fetching clean sheets:', err);
    res.status(500).json({ error: 'Failed to fetch clean sheets' });
  }
});

/**
 * GET /api/leaderboards/yellow-cards
 * Get players with most yellow cards
 */
router.get('/yellow-cards', async (req, res) => {
  try {
    const { league_id, season_id, limit = 20 } = req.query;

    let query = `
      SELECT 
        p.id,
        p.name as player_name,
        t.name as team_name,
        l.name as league_name,
        COUNT(DISTINCT CASE WHEN e.event_type = 'yellow_card' THEN e.id END) as yellow_cards,
        COUNT(DISTINCT m.id) as matches_played
      FROM players p
      LEFT JOIN teams t ON p.team_id = t.id
      LEFT JOIN leagues l ON t.league_id = l.id
      LEFT JOIN match_events e ON p.id = e.player_id AND e.event_type = 'yellow_card'
      LEFT JOIN matches m ON e.match_id = m.id
      WHERE p.id IS NOT NULL
    `;

    const params = [];

    if (league_id) {
      query += ` AND l.id = ?`;
      params.push(league_id);
    }

    if (season_id) {
      query += ` AND m.season_id = ?`;
      params.push(season_id);
    }

    query += `
      GROUP BY p.id, p.name, t.name, l.name
      HAVING yellow_cards > 0
      ORDER BY yellow_cards DESC
      LIMIT ?
    `;
    params.push(parseInt(limit));

    const connection = await pool.getConnection();
    const [rows] = await connection.query(query, params);
    connection.release();

    res.json(rows);
  } catch (err) {
    console.error('Error fetching yellow cards:', err);
    res.status(500).json({ error: 'Failed to fetch yellow cards' });
  }
});

/**
 * GET /api/leaderboards/red-cards
 * Get players with most red cards
 */
router.get('/red-cards', async (req, res) => {
  try {
    const { league_id, season_id, limit = 20 } = req.query;

    let query = `
      SELECT 
        p.id,
        p.name as player_name,
        t.name as team_name,
        l.name as league_name,
        COUNT(DISTINCT CASE WHEN e.event_type = 'red_card' THEN e.id END) as red_cards,
        COUNT(DISTINCT m.id) as matches_played
      FROM players p
      LEFT JOIN teams t ON p.team_id = t.id
      LEFT JOIN leagues l ON t.league_id = l.id
      LEFT JOIN match_events e ON p.id = e.player_id AND e.event_type = 'red_card'
      LEFT JOIN matches m ON e.match_id = m.id
      WHERE p.id IS NOT NULL
    `;

    const params = [];

    if (league_id) {
      query += ` AND l.id = ?`;
      params.push(league_id);
    }

    if (season_id) {
      query += ` AND m.season_id = ?`;
      params.push(season_id);
    }

    query += `
      GROUP BY p.id, p.name, t.name, l.name
      HAVING red_cards > 0
      ORDER BY red_cards DESC
      LIMIT ?
    `;
    params.push(parseInt(limit));

    const connection = await pool.getConnection();
    const [rows] = await connection.query(query, params);
    connection.release();

    res.json(rows);
  } catch (err) {
    console.error('Error fetching red cards:', err);
    res.status(500).json({ error: 'Failed to fetch red cards' });
  }
});

module.exports = router;
