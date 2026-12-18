const db = require('../config/database')

// Get all competitions
exports.getAllCompetitions = async (req, res) => {
  try {
    const { type, confederation, search, limit = 50, offset = 0 } = req.query

    let query = 'SELECT * FROM competitions WHERE 1=1'
    const params = []

    if (type) {
      query += ' AND competition_type = ?'
      params.push(type)
    }

    if (confederation) {
      query += ' AND confederation = ?'
      params.push(confederation)
    }

    if (search) {
      query += ' AND name LIKE ?'
      params.push(`%${search}%`)
    }

    // Get total count first
    let countQuery = 'SELECT COUNT(*) as total FROM competitions WHERE 1=1'
    const countParams = []

    if (type) {
      countQuery += ' AND competition_type = ?'
      countParams.push(type)
    }

    if (confederation) {
      countQuery += ' AND confederation = ?'
      countParams.push(confederation)
    }

    if (search) {
      countQuery += ' AND name LIKE ?'
      countParams.push(`%${search}%`)
    }

    const [countResult] = await db.query(countQuery, countParams)
    const total = countResult[0].total

    query += ' ORDER BY name ASC LIMIT ? OFFSET ?'
    params.push(parseInt(limit), parseInt(offset))

    const [competitions] = await db.query(query, params)

    res.json({
      data: competitions,
      pagination: {
        total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        pages: Math.ceil(total / parseInt(limit)),
      },
    })
  } catch (error) {
    console.error('Error fetching competitions:', error)
    res.status(500).json({ error: 'Failed to fetch competitions' })
  }
}

// Get single competition
exports.getCompetitionById = async (req, res) => {
  try {
    const { id } = req.params

    const [competitions] = await db.query(
      'SELECT * FROM competitions WHERE id = ?',
      [id]
    )

    if (competitions.length === 0) {
      return res.status(404).json({ error: 'Competition not found' })
    }

    res.json(competitions[0])
  } catch (error) {
    console.error('Error fetching competition:', error)
    res.status(500).json({ error: 'Failed to fetch competition' })
  }
}

// Get competition participants
exports.getCompetitionParticipants = async (req, res) => {
  try {
    const { id } = req.params
    const { season } = req.query

    let query = `
      SELECT cp.*, 
             t.name as team_name,
             l.name as league_name
      FROM competition_participants cp
      LEFT JOIN teams t ON cp.team_id = t.id
      LEFT JOIN leagues l ON cp.league_id = l.id
      WHERE cp.competition_id = ?
    `
    const params = [id]

    if (season) {
      query += ' AND cp.season_name = ?'
      params.push(season)
    }

    query += ' ORDER BY cp.seeding_position ASC, cp.status DESC'

    const [participants] = await db.query(query, params)

    res.json(participants)
  } catch (error) {
    console.error('Error fetching competition participants:', error)
    res.status(500).json({ error: 'Failed to fetch participants' })
  }
}

// Get competition matches
exports.getCompetitionMatches = async (req, res) => {
  try {
    const { id } = req.params
    const { season, round, limit = 50, offset = 0 } = req.query

    let query = `
      SELECT m.*, 
             ht.name as home_team_name,
             at.name as away_team_name
      FROM matches m
      JOIN teams ht ON m.home_team_id = ht.id
      JOIN teams at ON m.away_team_id = at.id
      WHERE m.competition_id = ?
    `
    const params = [id]

    if (season) {
      query += ' AND m.season_name = ?'
      params.push(season)
    }

    if (round) {
      query += ' AND m.round_name = ?'
      params.push(round)
    }

    query += ' ORDER BY m.match_date DESC LIMIT ? OFFSET ?'
    params.push(parseInt(limit), parseInt(offset))

    const [matches] = await db.query(query, params)

    res.json(matches)
  } catch (error) {
    console.error('Error fetching competition matches:', error)
    res.status(500).json({ error: 'Failed to fetch matches' })
  }
}

// Create competition (admin only)
exports.createCompetition = async (req, res) => {
  try {
    const {
      name,
      competition_type,
      confederation,
      frequency,
      host_country,
      qualifying_method,
      founded_year,
      current_season_name,
      official_website_url,
      logo_url,
      description,
    } = req.body

    if (!name || !competition_type) {
      return res.status(400).json({ error: 'Name and competition_type are required' })
    }

    const [result] = await db.query(
      `INSERT INTO competitions 
       (name, competition_type, confederation, frequency, host_country, qualifying_method, 
        founded_year, current_season_name, official_website_url, logo_url, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        competition_type,
        confederation,
        frequency,
        host_country,
        qualifying_method,
        founded_year,
        current_season_name,
        official_website_url,
        logo_url,
        description,
      ]
    )

    res.status(201).json({
      id: result.insertId,
      message: 'Competition created successfully',
    })
  } catch (error) {
    console.error('Error creating competition:', error)
    res.status(500).json({ error: 'Failed to create competition' })
  }
}

// Update competition (admin only)
exports.updateCompetition = async (req, res) => {
  try {
    const { id } = req.params
    const updates = req.body

    const allowedFields = [
      'name',
      'competition_type',
      'confederation',
      'frequency',
      'host_country',
      'qualifying_method',
      'founded_year',
      'current_season_name',
      'official_website_url',
      'logo_url',
      'description',
    ]

    const fields = Object.keys(updates).filter(key => allowedFields.includes(key))

    if (fields.length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' })
    }

    const query = `UPDATE competitions SET ${fields.map(f => `${f} = ?`).join(', ')} WHERE id = ?`
    const values = [...fields.map(f => updates[f]), id]

    await db.query(query, values)

    res.json({ message: 'Competition updated successfully' })
  } catch (error) {
    console.error('Error updating competition:', error)
    res.status(500).json({ error: 'Failed to update competition' })
  }
}

// Delete competition (admin only)
exports.deleteCompetition = async (req, res) => {
  try {
    const { id } = req.params

    await db.query('DELETE FROM competitions WHERE id = ?', [id])

    res.json({ message: 'Competition deleted successfully' })
  } catch (error) {
    console.error('Error deleting competition:', error)
    res.status(500).json({ error: 'Failed to delete competition' })
  }
}
