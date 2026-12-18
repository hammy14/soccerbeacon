const pool = require('../config/database');

// Get all seasons for a league
exports.getLeagueSeasons = async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 50, offset = 0 } = req.query;


    // Verify league exists
    const [leagues] = await pool.query(
      'SELECT * FROM leagues WHERE id = ?',
      [id]
    );

    if (leagues.length === 0) {
      return res.status(404).json({ error: 'League not found' });
    }

    // Get seasons
    const [seasons] = await pool.query(
      `SELECT ls.*, 
              t1.name as champion_team_name, t1.logo_url as champion_logo,
              t2.name as runner_up_team_name, t2.logo_url as runner_up_logo,
              p.name as top_scorer_name
       FROM league_seasons ls
       LEFT JOIN teams t1 ON ls.champion_team_id = t1.id
       LEFT JOIN teams t2 ON ls.runner_up_team_id = t2.id
       LEFT JOIN players p ON ls.top_scorer_player_id = p.id
       WHERE ls.league_id = ?
       ORDER BY ls.season_name DESC
       LIMIT ? OFFSET ?`,
      [id, parseInt(limit), parseInt(offset)]
    );

    // Get total count
    const [countResult] = await pool.query(
      'SELECT COUNT(*) as total FROM league_seasons WHERE league_id = ?',
      [id]
    );


    res.json({
      data: seasons,
      league_id: id,
      pagination: {
        total: countResult[0].total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        pages: Math.ceil(countResult[0].total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('Error fetching league seasons:', error);
    res.status(500).json({ error: 'Failed to fetch league seasons' });
  }
};

// Get specific season for a league
exports.getLeagueSeason = async (req, res) => {
  try {
    const { id, season } = req.params;


    // Verify league exists
    const [leagues] = await pool.query(
      'SELECT * FROM leagues WHERE id = ?',
      [id]
    );

    if (leagues.length === 0) {
      return res.status(404).json({ error: 'League not found' });
    }

    // Get season
    const [seasonData] = await pool.query(
      `SELECT ls.*, 
              t1.name as champion_team_name, t1.logo_url as champion_logo,
              t2.name as runner_up_team_name, t2.logo_url as runner_up_logo,
              p.name as top_scorer_name,
              lss.total_matches, lss.total_goals, lss.average_goals_per_match,
              t3.name as highest_scoring_team_name, t3.logo_url as highest_scoring_logo,
              t4.name as lowest_scoring_team_name, t4.logo_url as lowest_scoring_logo
       FROM league_seasons ls
       LEFT JOIN teams t1 ON ls.champion_team_id = t1.id
       LEFT JOIN teams t2 ON ls.runner_up_team_id = t2.id
       LEFT JOIN players p ON ls.top_scorer_player_id = p.id
       LEFT JOIN league_season_stats lss ON ls.id = lss.league_season_id
       LEFT JOIN teams t3 ON lss.highest_scoring_team_id = t3.id
       LEFT JOIN teams t4 ON lss.lowest_scoring_team_id = t4.id
       WHERE ls.league_id = ? AND ls.season_name = ?`,
      [id, season]
    );

    if (seasonData.length === 0) {
      return res.status(404).json({ error: 'Season not found' });
    }


    res.json(seasonData[0]);
  } catch (error) {
    console.error('Error fetching league season:', error);
    res.status(500).json({ error: 'Failed to fetch league season' });
  }
};

// Get standings for a specific season
exports.getLeagueSeasonStandings = async (req, res) => {
  try {
    const { id, season } = req.params;


    // Verify league exists
    const [leagues] = await pool.query(
      'SELECT * FROM leagues WHERE id = ?',
      [id]
    );

    if (leagues.length === 0) {
      return res.status(404).json({ error: 'League not found' });
    }

    // Verify season exists
    const [seasonData] = await pool.query(
      'SELECT id FROM league_seasons WHERE league_id = ? AND season_name = ?',
      [id, season]
    );

    if (seasonData.length === 0) {
      return res.status(404).json({ error: 'Season not found' });
    }

    // Get standings - for now, return current standings as we don't have historical standings
    // In a full implementation, you'd have a league_season_standings table
    const [standings] = await pool.query(
      `SELECT s.*, t.name as team_name, t.logo_url 
       FROM standings s
       JOIN teams t ON s.team_id = t.id
       WHERE s.league_id = ?
       ORDER BY s.position ASC`,
      [id]
    );


    res.json({
      league_id: id,
      season,
      standings,
      note: 'Showing current standings. Historical standings not yet available.',
    });
  } catch (error) {
    console.error('Error fetching season standings:', error);
    res.status(500).json({ error: 'Failed to fetch season standings' });
  }
};

// Get matches for a specific season
exports.getLeagueSeasonMatches = async (req, res) => {
  try {
    const { id, season } = req.params;
    const { status, limit = 50, offset = 0 } = req.query;


    // Verify league exists
    const [leagues] = await pool.query(
      'SELECT * FROM leagues WHERE id = ?',
      [id]
    );

    if (leagues.length === 0) {
      return res.status(404).json({ error: 'League not found' });
    }

    // Verify season exists
    const [seasonData] = await pool.query(
      'SELECT id FROM league_seasons WHERE league_id = ? AND season_name = ?',
      [id, season]
    );

    if (seasonData.length === 0) {
      return res.status(404).json({ error: 'Season not found' });
    }

    // Build query for matches
    let query = `SELECT m.*, 
                        ht.name as home_team_name, ht.logo_url as home_logo,
                        at.name as away_team_name, at.logo_url as away_logo
                 FROM matches m
                 JOIN teams ht ON m.home_team_id = ht.id
                 JOIN teams at ON m.away_team_id = at.id
                 WHERE m.league_id = ?`;
    const params = [id];

    // Filter by status if provided
    if (status) {
      query += ' AND m.status = ?';
      params.push(status);
    }

    query += ' ORDER BY m.match_date DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [matches] = await pool.query(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM matches WHERE league_id = ?';
    const countParams = [id];

    if (status) {
      countQuery += ' AND status = ?';
      countParams.push(status);
    }

    const [countResult] = await pool.query(countQuery, countParams);


    res.json({
      league_id: id,
      season,
      data: matches,
      pagination: {
        total: countResult[0].total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        pages: Math.ceil(countResult[0].total / parseInt(limit)),
      },
    });
  } catch (error) {
    console.error('Error fetching season matches:', error);
    res.status(500).json({ error: 'Failed to fetch season matches' });
  }
};

// Create a new season (admin only)
exports.createLeagueSeason = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      season_name,
      start_date,
      end_date,
      number_of_teams,
      champion_team_id,
      runner_up_team_id,
      top_scorer_player_id,
      top_scorer_goals,
    } = req.body;

    if (!season_name) {
      return res.status(400).json({ error: 'Season name is required' });
    }


    // Verify league exists
    const [leagues] = await pool.query(
      'SELECT * FROM leagues WHERE id = ?',
      [id]
    );

    if (leagues.length === 0) {
      return res.status(404).json({ error: 'League not found' });
    }

    // Check if season already exists
    const [existing] = await pool.query(
      'SELECT id FROM league_seasons WHERE league_id = ? AND season_name = ?',
      [id, season_name]
    );

    if (existing.length > 0) {
      return res.status(400).json({ error: 'Season already exists for this league' });
    }

    // Insert season
    const [result] = await pool.query(
      `INSERT INTO league_seasons 
       (league_id, season_name, start_date, end_date, number_of_teams, 
        champion_team_id, runner_up_team_id, top_scorer_player_id, top_scorer_goals)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        season_name,
        start_date || null,
        end_date || null,
        number_of_teams || null,
        champion_team_id || null,
        runner_up_team_id || null,
        top_scorer_player_id || null,
        top_scorer_goals || null,
      ]
    );


    res.status(201).json({
      id: result.insertId,
      league_id: id,
      season_name,
      message: 'Season created successfully',
    });
  } catch (error) {
    console.error('Error creating season:', error);
    res.status(500).json({ error: 'Failed to create season' });
  }
};

// Update a season (admin only)
exports.updateLeagueSeason = async (req, res) => {
  try {
    const { id, season } = req.params;
    const {
      start_date,
      end_date,
      number_of_teams,
      champion_team_id,
      runner_up_team_id,
      top_scorer_player_id,
      top_scorer_goals,
    } = req.body;


    // Verify league exists
    const [leagues] = await pool.query(
      'SELECT * FROM leagues WHERE id = ?',
      [id]
    );

    if (leagues.length === 0) {
      return res.status(404).json({ error: 'League not found' });
    }

    // Verify season exists
    const [seasonData] = await pool.query(
      'SELECT id FROM league_seasons WHERE league_id = ? AND season_name = ?',
      [id, season]
    );

    if (seasonData.length === 0) {
      return res.status(404).json({ error: 'Season not found' });
    }

    const updateFields = [];
    const updateValues = [];

    if (start_date !== undefined) {
      updateFields.push('start_date = ?');
      updateValues.push(start_date || null);
    }
    if (end_date !== undefined) {
      updateFields.push('end_date = ?');
      updateValues.push(end_date || null);
    }
    if (number_of_teams !== undefined) {
      updateFields.push('number_of_teams = ?');
      updateValues.push(number_of_teams || null);
    }
    if (champion_team_id !== undefined) {
      updateFields.push('champion_team_id = ?');
      updateValues.push(champion_team_id || null);
    }
    if (runner_up_team_id !== undefined) {
      updateFields.push('runner_up_team_id = ?');
      updateValues.push(runner_up_team_id || null);
    }
    if (top_scorer_player_id !== undefined) {
      updateFields.push('top_scorer_player_id = ?');
      updateValues.push(top_scorer_player_id || null);
    }
    if (top_scorer_goals !== undefined) {
      updateFields.push('top_scorer_goals = ?');
      updateValues.push(top_scorer_goals || null);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updateValues.push(id, season);

    await pool.query(
      `UPDATE league_seasons SET ${updateFields.join(', ')} 
       WHERE league_id = ? AND season_name = ?`,
      updateValues
    );


    res.json({
      league_id: id,
      season,
      message: 'Season updated successfully',
    });
  } catch (error) {
    console.error('Error updating season:', error);
    res.status(500).json({ error: 'Failed to update season' });
  }
};

// Delete a season (admin only)
exports.deleteLeagueSeason = async (req, res) => {
  try {
    const { id, season } = req.params;


    // Verify league exists
    const [leagues] = await pool.query(
      'SELECT * FROM leagues WHERE id = ?',
      [id]
    );

    if (leagues.length === 0) {
      return res.status(404).json({ error: 'League not found' });
    }

    // Verify season exists
    const [seasonData] = await pool.query(
      'SELECT id FROM league_seasons WHERE league_id = ? AND season_name = ?',
      [id, season]
    );

    if (seasonData.length === 0) {
      return res.status(404).json({ error: 'Season not found' });
    }

    // Delete season (cascade will delete related stats)
    await pool.query(
      'DELETE FROM league_seasons WHERE league_id = ? AND season_name = ?',
      [id, season]
    );


    res.json({
      league_id: id,
      season,
      message: 'Season deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting season:', error);
    res.status(500).json({ error: 'Failed to delete season' });
  }
};
