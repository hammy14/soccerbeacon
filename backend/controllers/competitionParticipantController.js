const pool = require('../config/database');

// Get all participants for a competition
exports.getCompetitionParticipants = async (req, res) => {
  try {
    const { id } = req.params;
    const { season, status, limit = 50, offset = 0 } = req.query;


    // Verify competition exists
    const [competitions] = await pool.query(
      'SELECT * FROM competitions WHERE id = ?',
      [id]
    );

    if (competitions.length === 0) {
      return res.status(404).json({ error: 'Competition not found' });
    }

    // Build query
    let query = `SELECT cp.*, 
                        t.name as team_name, t.logo_url as team_logo,
                        l.name as league_name
                 FROM competition_participants cp
                 LEFT JOIN teams t ON cp.team_id = t.id
                 LEFT JOIN leagues l ON cp.league_id = l.id
                 WHERE cp.competition_id = ?`;
    const params = [id];

    // Filter by season if provided
    if (season) {
      query += ' AND cp.season_name = ?';
      params.push(season);
    }

    // Filter by status if provided
    if (status) {
      query += ' AND cp.status = ?';
      params.push(status);
    }

    query += ' ORDER BY cp.seeding_position ASC, t.name ASC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [participants] = await pool.query(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM competition_participants WHERE competition_id = ?';
    const countParams = [id];

    if (season) {
      countQuery += ' AND season_name = ?';
      countParams.push(season);
    }
    if (status) {
      countQuery += ' AND status = ?';
      countParams.push(status);
    }

    const [countResult] = await pool.query(countQuery, countParams);


    res.json({
      data: participants,
      competition_id: id,
      filters: {
        season: season || 'all',
        status: status || 'all',
      },
      pagination: {
        total: countResult[0].total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        pages: Math.ceil(countResult[0].total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('Error fetching competition participants:', error);
    res.status(500).json({ error: 'Failed to fetch competition participants' });
  }
};

// Get participants for a specific season
exports.getCompetitionParticipantsBySeason = async (req, res) => {
  try {
    const { id, season } = req.params;
    const { status, limit = 50, offset = 0 } = req.query;


    // Verify competition exists
    const [competitions] = await pool.query(
      'SELECT * FROM competitions WHERE id = ?',
      [id]
    );

    if (competitions.length === 0) {
      return res.status(404).json({ error: 'Competition not found' });
    }

    // Build query
    let query = `SELECT cp.*, 
                        t.name as team_name, t.logo_url as team_logo,
                        l.name as league_name
                 FROM competition_participants cp
                 LEFT JOIN teams t ON cp.team_id = t.id
                 LEFT JOIN leagues l ON cp.league_id = l.id
                 WHERE cp.competition_id = ? AND cp.season_name = ?`;
    const params = [id, season];

    // Filter by status if provided
    if (status) {
      query += ' AND cp.status = ?';
      params.push(status);
    }

    query += ' ORDER BY cp.seeding_position ASC, t.name ASC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [participants] = await pool.query(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM competition_participants WHERE competition_id = ? AND season_name = ?';
    const countParams = [id, season];

    if (status) {
      countQuery += ' AND status = ?';
      countParams.push(status);
    }

    const [countResult] = await pool.query(countQuery, countParams);


    res.json({
      data: participants,
      competition_id: id,
      season,
      filters: {
        status: status || 'all',
      },
      pagination: {
        total: countResult[0].total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        pages: Math.ceil(countResult[0].total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('Error fetching competition participants by season:', error);
    res.status(500).json({ error: 'Failed to fetch competition participants' });
  }
};

// Get competitions for a specific team
exports.getTeamCompetitions = async (req, res) => {
  try {
    const { id } = req.params;
    const { season, status, limit = 50, offset = 0 } = req.query;


    // Verify team exists
    const [teams] = await pool.query(
      'SELECT * FROM teams WHERE id = ?',
      [id]
    );

    if (teams.length === 0) {
      return res.status(404).json({ error: 'Team not found' });
    }

    // Build query
    let query = `SELECT cp.*, 
                        c.name as competition_name, c.competition_type, c.logo_url as competition_logo
                 FROM competition_participants cp
                 JOIN competitions c ON cp.competition_id = c.id
                 WHERE cp.team_id = ?`;
    const params = [id];

    // Filter by season if provided
    if (season) {
      query += ' AND cp.season_name = ?';
      params.push(season);
    }

    // Filter by status if provided
    if (status) {
      query += ' AND cp.status = ?';
      params.push(status);
    }

    query += ' ORDER BY cp.season_name DESC, c.name ASC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [competitions] = await pool.query(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM competition_participants WHERE team_id = ?';
    const countParams = [id];

    if (season) {
      countQuery += ' AND season_name = ?';
      countParams.push(season);
    }
    if (status) {
      countQuery += ' AND status = ?';
      countParams.push(status);
    }

    const [countResult] = await pool.query(countQuery, countParams);


    res.json({
      data: competitions,
      team_id: id,
      filters: {
        season: season || 'all',
        status: status || 'all',
      },
      pagination: {
        total: countResult[0].total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        pages: Math.ceil(countResult[0].total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('Error fetching team competitions:', error);
    res.status(500).json({ error: 'Failed to fetch team competitions' });
  }
};

// Add a participant to a competition (admin only)
exports.addCompetitionParticipant = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      team_id,
      league_id,
      season_name,
      seeding_position,
      status = 'participant',
    } = req.body;

    if (!team_id && !league_id) {
      return res.status(400).json({ error: 'Either team_id or league_id is required' });
    }

    if (!season_name) {
      return res.status(400).json({ error: 'Season name is required' });
    }


    // Verify competition exists
    const [competitions] = await pool.query(
      'SELECT * FROM competitions WHERE id = ?',
      [id]
    );

    if (competitions.length === 0) {
      return res.status(404).json({ error: 'Competition not found' });
    }

    // Check if participant already exists
    let checkQuery = 'SELECT id FROM competition_participants WHERE competition_id = ? AND season_name = ?';
    const checkParams = [id, season_name];

    if (team_id) {
      checkQuery += ' AND team_id = ?';
      checkParams.push(team_id);
    } else {
      checkQuery += ' AND league_id = ?';
      checkParams.push(league_id);
    }

    const [existing] = await pool.query(checkQuery, checkParams);

    if (existing.length > 0) {
      return res.status(400).json({ error: 'Participant already exists for this competition and season' });
    }

    // Insert participant
    const [result] = await pool.query(
      `INSERT INTO competition_participants 
       (competition_id, team_id, league_id, season_name, seeding_position, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        id,
        team_id || null,
        league_id || null,
        season_name,
        seeding_position || null,
        status,
      ]
    );


    res.status(201).json({
      id: result.insertId,
      competition_id: id,
      team_id: team_id || null,
      league_id: league_id || null,
      season_name,
      message: 'Participant added successfully',
    });
  } catch (error) {
    console.error('Error adding competition participant:', error);
    res.status(500).json({ error: 'Failed to add participant' });
  }
};

// Update a participant (admin only)
exports.updateCompetitionParticipant = async (req, res) => {
  try {
    const { id, participantId } = req.params;
    const { seeding_position, status } = req.body;


    // Verify competition exists
    const [competitions] = await pool.query(
      'SELECT * FROM competitions WHERE id = ?',
      [id]
    );

    if (competitions.length === 0) {
      return res.status(404).json({ error: 'Competition not found' });
    }

    // Verify participant exists
    const [participants] = await pool.query(
      'SELECT * FROM competition_participants WHERE id = ? AND competition_id = ?',
      [participantId, id]
    );

    if (participants.length === 0) {
      return res.status(404).json({ error: 'Participant not found' });
    }

    const updateFields = [];
    const updateValues = [];

    if (seeding_position !== undefined) {
      updateFields.push('seeding_position = ?');
      updateValues.push(seeding_position || null);
    }
    if (status !== undefined) {
      updateFields.push('status = ?');
      updateValues.push(status);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updateValues.push(participantId);

    await pool.query(
      `UPDATE competition_participants SET ${updateFields.join(', ')} WHERE id = ?`,
      updateValues
    );


    res.json({
      id: participantId,
      competition_id: id,
      message: 'Participant updated successfully',
    });
  } catch (error) {
    console.error('Error updating participant:', error);
    res.status(500).json({ error: 'Failed to update participant' });
  }
};

// Remove a participant (admin only)
exports.removeCompetitionParticipant = async (req, res) => {
  try {
    const { id, participantId } = req.params;


    // Verify competition exists
    const [competitions] = await pool.query(
      'SELECT * FROM competitions WHERE id = ?',
      [id]
    );

    if (competitions.length === 0) {
      return res.status(404).json({ error: 'Competition not found' });
    }

    // Verify participant exists
    const [participants] = await pool.query(
      'SELECT * FROM competition_participants WHERE id = ? AND competition_id = ?',
      [participantId, id]
    );

    if (participants.length === 0) {
      return res.status(404).json({ error: 'Participant not found' });
    }

    // Delete participant
    await pool.query(
      'DELETE FROM competition_participants WHERE id = ?',
      [participantId]
    );


    res.json({
      id: participantId,
      competition_id: id,
      message: 'Participant removed successfully',
    });
  } catch (error) {
    console.error('Error removing participant:', error);
    res.status(500).json({ error: 'Failed to remove participant' });
  }
};
