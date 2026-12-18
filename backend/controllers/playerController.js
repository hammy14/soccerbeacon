const pool = require('../config/database');

// Get all players with filtering
exports.getAllPlayers = async (req, res) => {
  try {
    const { team_id, league_id, position, search, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;
    const where = [];
    const params = [];

    if (team_id) { where.push('p.team_id = ?'); params.push(team_id); }
    if (position) { where.push('p.position = ?'); params.push(position); }
    if (search) { where.push('p.name LIKE ?'); params.push(`%${search}%`); }
    if (league_id) { where.push('t.league_id = ?'); params.push(league_id); }

    const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';

    const [players] = await pool.query(
      `SELECT p.*, t.name AS team_name, t.logo_url AS team_logo, l.name AS league_name
       FROM players p
       JOIN teams t ON p.team_id = t.id
       JOIN leagues l ON t.league_id = l.id
       ${whereSql}
       ORDER BY p.name ASC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), parseInt(offset)]
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) as total FROM players p JOIN teams t ON p.team_id = t.id ${whereSql}`,
      params
    );

    res.json({ players, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (error) {
    console.error('Error fetching players:', error);
    res.status(500).json({ error: 'Failed to fetch players' });
  }
};

// Get player by ID with team info
exports.getPlayerById = async (req, res) => {
  try {
    const { id } = req.params;

    const [players] = await pool.query(
      `SELECT p.*, t.name AS team_name, t.logo_url AS team_logo, t.league_id,
              l.name AS league_name
       FROM players p
       JOIN teams t ON p.team_id = t.id
       JOIN leagues l ON t.league_id = l.id
       WHERE p.id = ?`,
      [id]
    );

    if (players.length === 0) {
      return res.status(404).json({ error: 'Player not found' });
    }

    // Get recent match events for this player
    const [events] = await pool.query(
      `SELECT me.*, m.match_date, 
              ht.name AS home_team_name, at.name AS away_team_name,
              m.home_score, m.away_score
       FROM match_events me
       JOIN matches m ON me.match_id = m.id
       JOIN teams ht ON m.home_team_id = ht.id
       JOIN teams at ON m.away_team_id = at.id
       WHERE me.player_id = ?
       ORDER BY m.match_date DESC
       LIMIT 20`,
      [id]
    );

    res.json({ ...players[0], recent_events: events });
  } catch (error) {
    console.error('Error fetching player:', error);
    res.status(500).json({ error: 'Failed to fetch player' });
  }
};

// Get top scorers across all leagues or filtered by league
exports.getTopScorers = async (req, res) => {
  try {
    const { league_id, season, limit = 20 } = req.query;
    const where = ["me.event_type IN ('goal', 'penalty')"];
    const params = [];

    if (league_id) { where.push('t.league_id = ?'); params.push(league_id); }
    if (season) { where.push('m.season = ?'); params.push(season); }

    const [scorers] = await pool.query(
      `SELECT p.id, p.name, p.photo_url, p.position, p.nationality,
              t.name AS team_name, t.logo_url AS team_logo,
              l.name AS league_name,
              COUNT(*) AS goals
       FROM match_events me
       JOIN players p ON me.player_id = p.id
       JOIN teams t ON p.team_id = t.id
       JOIN leagues l ON t.league_id = l.id
       JOIN matches m ON me.match_id = m.id
       WHERE ${where.join(' AND ')}
       GROUP BY p.id
       ORDER BY goals DESC
       LIMIT ?`,
      [...params, parseInt(limit)]
    );

    res.json(scorers);
  } catch (error) {
    console.error('Error fetching top scorers:', error);
    res.status(500).json({ error: 'Failed to fetch top scorers' });
  }
};

// Create player (admin)
exports.createPlayer = async (req, res) => {
  try {
    const { team_id, name, position, number, nationality, date_of_birth, height, weight, photo_url } = req.body;
    if (!team_id || !name) return res.status(400).json({ error: 'team_id and name are required' });

    const [result] = await pool.query(
      `INSERT INTO players (team_id, name, position, number, nationality, date_of_birth, height, weight, photo_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [team_id, name, position || null, number || null, nationality || null, date_of_birth || null, height || null, weight || null, photo_url || null]
    );
    res.status(201).json({ id: result.insertId, name, message: 'Player created' });
  } catch (error) {
    console.error('Error creating player:', error);
    res.status(500).json({ error: 'Failed to create player' });
  }
};

// Update player (admin)
exports.updatePlayer = async (req, res) => {
  try {
    const { id } = req.params;
    const { team_id, name, position, number, nationality, date_of_birth, height, weight, photo_url } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });

    await pool.query(
      `UPDATE players SET team_id=?, name=?, position=?, number=?, nationality=?, date_of_birth=?, height=?, weight=?, photo_url=? WHERE id=?`,
      [team_id, name, position || null, number || null, nationality || null, date_of_birth || null, height || null, weight || null, photo_url || null, id]
    );
    res.json({ message: 'Player updated' });
  } catch (error) {
    console.error('Error updating player:', error);
    res.status(500).json({ error: 'Failed to update player' });
  }
};

// Delete player (admin)
exports.deletePlayer = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM players WHERE id = ?', [id]);
    res.json({ message: 'Player deleted' });
  } catch (error) {
    console.error('Error deleting player:', error);
    res.status(500).json({ error: 'Failed to delete player' });
  }
};

// Get top scorers for a specific league (from top_scorers table)
exports.getLeagueTopScorers = async (req, res) => {
  try {
    const { league_id } = req.params;
    const { season } = req.query;
    const where = ['league_id = ?'];
    const params = [league_id];
    if (season) { where.push('season_year = ?'); params.push(season); }

    const [scorers] = await pool.query(
      `SELECT * FROM top_scorers WHERE ${where.join(' AND ')} ORDER BY goals DESC LIMIT 25`,
      params
    );
    res.json(scorers);
  } catch (error) {
    console.error('Error fetching league top scorers:', error);
    res.status(500).json({ error: 'Failed to fetch top scorers' });
  }
};
