const pool = require('../config/database');

// Get events for a match
exports.getMatchEvents = async (req, res) => {
  try {
    const { match_id } = req.params;

    const [events] = await pool.query(
      `SELECT me.*, p.name AS player_name, p.number AS player_number,
              rp.name AS related_player_name,
              t.name AS team_name
       FROM match_events me
       LEFT JOIN players p ON me.player_id = p.id
       LEFT JOIN players rp ON me.related_player_id = rp.id
       JOIN teams t ON me.team_id = t.id
       WHERE me.match_id = ?
       ORDER BY me.minute ASC, me.extra_minute ASC`,
      [match_id]
    );

    res.json(events);
  } catch (error) {
    console.error('Error fetching match events:', error);
    res.status(500).json({ error: 'Failed to fetch match events' });
  }
};

// Get statistics for a match
exports.getMatchStatistics = async (req, res) => {
  try {
    const { match_id } = req.params;

    const [stats] = await pool.query(
      'SELECT * FROM match_statistics WHERE match_id = ?',
      [match_id]
    );

    res.json(stats.length > 0 ? stats[0] : null);
  } catch (error) {
    console.error('Error fetching match statistics:', error);
    res.status(500).json({ error: 'Failed to fetch match statistics' });
  }
};

// Create match event (admin)
exports.createMatchEvent = async (req, res) => {
  try {
    const { match_id } = req.params;
    const { team_id, player_id, event_type, minute, extra_minute, related_player_id, description } = req.body;

    if (!team_id || !event_type || minute === undefined) {
      return res.status(400).json({ error: 'team_id, event_type, and minute are required' });
    }

    const [result] = await pool.query(
      `INSERT INTO match_events (match_id, team_id, player_id, event_type, minute, extra_minute, related_player_id, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [match_id, team_id, player_id || null, event_type, minute, extra_minute || null, related_player_id || null, description || null]
    );
    res.status(201).json({ id: result.insertId, message: 'Event created' });
  } catch (error) {
    console.error('Error creating match event:', error);
    res.status(500).json({ error: 'Failed to create match event' });
  }
};

// Update/set match statistics (admin)
exports.upsertMatchStatistics = async (req, res) => {
  try {
    const { match_id } = req.params;
    const {
      home_possession, away_possession, home_shots, away_shots,
      home_shots_on_target, away_shots_on_target, home_corners, away_corners,
      home_fouls, away_fouls, home_offsides, away_offsides,
      home_yellow_cards, away_yellow_cards, home_red_cards, away_red_cards
    } = req.body;

    await pool.query(
      `INSERT INTO match_statistics (match_id, home_possession, away_possession, home_shots, away_shots,
        home_shots_on_target, away_shots_on_target, home_corners, away_corners,
        home_fouls, away_fouls, home_offsides, away_offsides,
        home_yellow_cards, away_yellow_cards, home_red_cards, away_red_cards)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        home_possession=VALUES(home_possession), away_possession=VALUES(away_possession),
        home_shots=VALUES(home_shots), away_shots=VALUES(away_shots),
        home_shots_on_target=VALUES(home_shots_on_target), away_shots_on_target=VALUES(away_shots_on_target),
        home_corners=VALUES(home_corners), away_corners=VALUES(away_corners),
        home_fouls=VALUES(home_fouls), away_fouls=VALUES(away_fouls),
        home_offsides=VALUES(home_offsides), away_offsides=VALUES(away_offsides),
        home_yellow_cards=VALUES(home_yellow_cards), away_yellow_cards=VALUES(away_yellow_cards),
        home_red_cards=VALUES(home_red_cards), away_red_cards=VALUES(away_red_cards)`,
      [match_id, home_possession || 50, away_possession || 50, home_shots || 0, away_shots || 0,
       home_shots_on_target || 0, away_shots_on_target || 0, home_corners || 0, away_corners || 0,
       home_fouls || 0, away_fouls || 0, home_offsides || 0, away_offsides || 0,
       home_yellow_cards || 0, away_yellow_cards || 0, home_red_cards || 0, away_red_cards || 0]
    );
    res.json({ message: 'Statistics saved' });
  } catch (error) {
    console.error('Error saving match statistics:', error);
    res.status(500).json({ error: 'Failed to save match statistics' });
  }
};

// Delete match event (admin)
exports.deleteMatchEvent = async (req, res) => {
  try {
    const { event_id } = req.params;
    await pool.query('DELETE FROM match_events WHERE id = ?', [event_id]);
    res.json({ message: 'Event deleted' });
  } catch (error) {
    console.error('Error deleting match event:', error);
    res.status(500).json({ error: 'Failed to delete match event' });
  }
};
