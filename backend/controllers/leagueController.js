const pool = require('../config/database');

// Get all leagues with optional filtering
exports.getAllLeagues = async (req, res) => {
  try {
    const { confederation, level, professional_status, search, limit = 50, offset = 0 } = req.query;
    
    let query = 'SELECT *, (SELECT COUNT(*) FROM teams t WHERE t.league_id = leagues.id) AS team_count FROM leagues WHERE 1=1';
    const params = [];

    // Add filters
    if (confederation) {
      query += ' AND confederation = ?';
      params.push(confederation);
    }

    if (level) {
      query += ' AND level_in_pyramid = ?';
      params.push(parseInt(level));
    }

    if (professional_status) {
      query += ' AND professional_status = ?';
      params.push(professional_status);
    }

    if (search) {
      query += ' AND (name LIKE ? OR country LIKE ? OR description LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    // Add ordering and pagination
    query += ' ORDER BY name ASC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [leagues] = await pool.query(query, params);

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) as total FROM leagues WHERE 1=1';
    const countParams = [];

    if (confederation) {
      countQuery += ' AND confederation = ?';
      countParams.push(confederation);
    }
    if (level) {
      countQuery += ' AND level_in_pyramid = ?';
      countParams.push(parseInt(level));
    }
    if (professional_status) {
      countQuery += ' AND professional_status = ?';
      countParams.push(professional_status);
    }
    if (search) {
      countQuery += ' AND (name LIKE ? OR country LIKE ? OR description LIKE ?)';
      const searchTerm = `%${search}%`;
      countParams.push(searchTerm, searchTerm, searchTerm);
    }

    const [countResult] = await pool.query(countQuery, countParams);

    res.json({
      data: leagues,
      pagination: {
        total: countResult[0].total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        pages: Math.ceil(countResult[0].total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('Error fetching leagues:', error);
    res.status(500).json({ error: 'Failed to fetch leagues' });
  }
};

// Get league by ID with teams and standings
exports.getLeagueById = async (req, res) => {
  try {
    const { id } = req.params;


    // Get league
    const [leagues] = await pool.query(
      'SELECT * FROM leagues WHERE id = ?',
      [id]
    );

    if (leagues.length === 0) {
      return res.status(404).json({ error: 'League not found' });
    }

    const league = leagues[0];

    // Get teams in league
    const [teams] = await pool.query(
      'SELECT * FROM teams WHERE league_id = ? ORDER BY name ASC',
      [id]
    );

    // Get standings
    const [standings] = await pool.query(
      `SELECT s.*, t.name as team_name, t.logo_url 
       FROM standings s
       JOIN teams t ON s.team_id = t.id
       WHERE s.league_id = ?
       ORDER BY s.position ASC`,
      [id]
    );


    res.json({
      league,
      teams,
      standings,
    });
  } catch (error) {
    console.error('Error fetching league:', error);
    res.status(500).json({ error: 'Failed to fetch league' });
  }
};

// Create league (admin only)
exports.createLeague = async (req, res) => {
  try {
    const { name, country, description, founded_year, logo_url } = req.body;

    if (!name || !country) {
      return res.status(400).json({ error: 'Name and country are required' });
    }


    // Check if league already exists
    const [existing] = await pool.query(
      'SELECT id FROM leagues WHERE name = ?',
      [name]
    );

    if (existing.length > 0) {
      return res.status(400).json({ error: 'League already exists' });
    }

    const [result] = await pool.query(
      `INSERT INTO leagues (name, country, description, founded_year, logo_url)
       VALUES (?, ?, ?, ?, ?)`,
      [name, country, description || null, founded_year || null, logo_url || null]
    );


    res.status(201).json({
      id: result.insertId,
      name,
      country,
      message: 'League created successfully',
    });
  } catch (error) {
    console.error('Error creating league:', error);
    res.status(500).json({ error: 'Failed to create league' });
  }
};

// Update league (admin only)
exports.updateLeague = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, country, description, founded_year, logo_url } = req.body;


    // Check if league exists
    const [leagues] = await pool.query(
      'SELECT * FROM leagues WHERE id = ?',
      [id]
    );

    if (leagues.length === 0) {
      return res.status(404).json({ error: 'League not found' });
    }

    const updateFields = [];
    const updateValues = [];

    if (name) {
      updateFields.push('name = ?');
      updateValues.push(name);
    }
    if (country) {
      updateFields.push('country = ?');
      updateValues.push(country);
    }
    if (description !== undefined) {
      updateFields.push('description = ?');
      updateValues.push(description || null);
    }
    if (founded_year !== undefined) {
      updateFields.push('founded_year = ?');
      updateValues.push(founded_year || null);
    }
    if (logo_url !== undefined) {
      updateFields.push('logo_url = ?');
      updateValues.push(logo_url || null);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updateValues.push(id);

    await pool.query(
      `UPDATE leagues SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    );


    res.json({
      id,
      message: 'League updated successfully',
    });
  } catch (error) {
    console.error('Error updating league:', error);
    res.status(500).json({ error: 'Failed to update league' });
  }
};

// Delete league (admin only)
exports.deleteLeague = async (req, res) => {
  try {
    const { id } = req.params;


    // Check if league exists
    const [leagues] = await pool.query(
      'SELECT * FROM leagues WHERE id = ?',
      [id]
    );

    if (leagues.length === 0) {
      return res.status(404).json({ error: 'League not found' });
    }

    await pool.query('DELETE FROM leagues WHERE id = ?', [id]);

    res.json({ message: 'League deleted successfully' });
  } catch (error) {
    console.error('Error deleting league:', error);
    res.status(500).json({ error: 'Failed to delete league' });
  }
};

// Get league standings
exports.getLeagueStandings = async (req, res) => {
  try {
    const { id } = req.params;


    // Verify league exists
    const [leagues] = await pool.query(
      'SELECT * FROM leagues WHERE id = ?',
      [id]
    );

    if (leagues.length === 0) {
      return res.status(404).json({ error: 'League not found' });
    }

    // Get standings
    const [standings] = await pool.query(
      `SELECT s.*, t.name as team_name, t.logo_url 
       FROM standings s
       JOIN teams t ON s.team_id = t.id
       WHERE s.league_id = ?
       ORDER BY s.position ASC`,
      [id]
    );


    res.json(standings);
  } catch (error) {
    console.error('Error fetching standings:', error);
    res.status(500).json({ error: 'Failed to fetch standings' });
  }
};

// Get league teams
exports.getLeagueTeams = async (req, res) => {
  try {
    const { id } = req.params;


    // Verify league exists
    const [leagues] = await pool.query(
      'SELECT * FROM leagues WHERE id = ?',
      [id]
    );

    if (leagues.length === 0) {
      return res.status(404).json({ error: 'League not found' });
    }

    // Get teams in league
    const [teams] = await pool.query(
      'SELECT * FROM teams WHERE league_id = ? ORDER BY name ASC',
      [id]
    );


    res.json(teams);
  } catch (error) {
    console.error('Error fetching league teams:', error);
    res.status(500).json({ error: 'Failed to fetch league teams' });
  }
};

// Get leagues by confederation
exports.getLeaguesByConfederation = async (req, res) => {
  try {
    const { confederation } = req.params;
    const { limit = 50, offset = 0 } = req.query;


    // Get leagues
    const [leagues] = await pool.query(
      'SELECT * FROM leagues WHERE confederation = ? ORDER BY name ASC LIMIT ? OFFSET ?',
      [confederation, parseInt(limit), parseInt(offset)]
    );

    // Get total count
    const [countResult] = await pool.query(
      'SELECT COUNT(*) as total FROM leagues WHERE confederation = ?',
      [confederation]
    );


    res.json({
      data: leagues,
      confederation,
      pagination: {
        total: countResult[0].total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        pages: Math.ceil(countResult[0].total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('Error fetching leagues by confederation:', error);
    res.status(500).json({ error: 'Failed to fetch leagues' });
  }
};

// Get leagues by country
exports.getLeaguesByCountry = async (req, res) => {
  try {
    const { country } = req.params;
    const { limit = 50, offset = 0 } = req.query;


    // Get leagues
    const [leagues] = await pool.query(
      'SELECT * FROM leagues WHERE country = ? ORDER BY level_in_pyramid ASC, name ASC LIMIT ? OFFSET ?',
      [country, parseInt(limit), parseInt(offset)]
    );

    // Get total count
    const [countResult] = await pool.query(
      'SELECT COUNT(*) as total FROM leagues WHERE country = ?',
      [country]
    );


    res.json({
      data: leagues,
      country,
      pagination: {
        total: countResult[0].total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        pages: Math.ceil(countResult[0].total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('Error fetching leagues by country:', error);
    res.status(500).json({ error: 'Failed to fetch leagues' });
  }
};

// Get leagues by level in pyramid
exports.getLeaguesByLevel = async (req, res) => {
  try {
    const { level } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    const levelNum = parseInt(level);
    if (isNaN(levelNum) || levelNum < 1) {
      return res.status(400).json({ error: 'Level must be a positive integer' });
    }


    // Get leagues
    const [leagues] = await pool.query(
      'SELECT * FROM leagues WHERE level_in_pyramid = ? ORDER BY country ASC, name ASC LIMIT ? OFFSET ?',
      [levelNum, parseInt(limit), parseInt(offset)]
    );

    // Get total count
    const [countResult] = await pool.query(
      'SELECT COUNT(*) as total FROM leagues WHERE level_in_pyramid = ?',
      [levelNum]
    );


    res.json({
      data: leagues,
      level: levelNum,
      pagination: {
        total: countResult[0].total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        pages: Math.ceil(countResult[0].total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('Error fetching leagues by level:', error);
    res.status(500).json({ error: 'Failed to fetch leagues' });
  }
};

// Get professional leagues only
exports.getProfessionalLeagues = async (req, res) => {
  try {
    const { confederation, limit = 50, offset = 0 } = req.query;


    let query = 'SELECT * FROM leagues WHERE professional_status = "fully_professional" ORDER BY country ASC, name ASC LIMIT ? OFFSET ?';
    const params = [parseInt(limit), parseInt(offset)];

    if (confederation) {
      query = 'SELECT * FROM leagues WHERE professional_status = "fully_professional" AND confederation = ? ORDER BY country ASC, name ASC LIMIT ? OFFSET ?';
      params.unshift(confederation);
    }

    const [leagues] = await pool.query(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM leagues WHERE professional_status = "fully_professional"';
    const countParams = [];

    if (confederation) {
      countQuery += ' AND confederation = ?';
      countParams.push(confederation);
    }

    const [countResult] = await pool.query(countQuery, countParams);


    res.json({
      data: leagues,
      filter: 'fully_professional',
      confederation: confederation || 'all',
      pagination: {
        total: countResult[0].total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        pages: Math.ceil(countResult[0].total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('Error fetching professional leagues:', error);
    res.status(500).json({ error: 'Failed to fetch leagues' });
  }
};
