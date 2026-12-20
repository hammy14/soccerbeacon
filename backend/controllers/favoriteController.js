const pool = require('../config/database');

// Followable entity types -> the table + columns used to enrich a favorite row.
const ENTITY = {
  team: { table: 'teams', cols: 'id, name, logo_url, league_id' },
  league: { table: 'leagues', cols: 'id, name, logo_url, country' },
};

// GET /api/favorites — current user's favorites, enriched with entity details.
// Optional ?type=team|league to filter.
exports.listFavorites = async (req, res) => {
  try {
    const userId = req.user.id;
    const { type } = req.query;
    const params = [userId];
    let where = 'WHERE user_id = ?';
    if (type) {
      if (!ENTITY[type]) return res.status(400).json({ error: 'Invalid type' });
      where += ' AND entity_type = ?';
      params.push(type);
    }
    const [rows] = await pool.query(
      `SELECT id, entity_type, entity_id, created_at FROM user_favorites ${where} ORDER BY created_at DESC`,
      params
    );

    // Enrich each favorite with its entity's name/logo. Group ids per type to
    // avoid N+1 queries.
    const byType = {};
    for (const r of rows) (byType[r.entity_type] ||= []).push(r.entity_id);
    const details = {};
    for (const [t, ids] of Object.entries(byType)) {
      const meta = ENTITY[t];
      if (!meta || !ids.length) continue;
      const [recs] = await pool.query(
        `SELECT ${meta.cols} FROM ${meta.table} WHERE id IN (${ids.map(() => '?').join(',')})`,
        ids
      );
      details[t] = Object.fromEntries(recs.map((x) => [x.id, x]));
    }

    const favorites = rows.map((r) => ({
      id: r.id,
      entity_type: r.entity_type,
      entity_id: r.entity_id,
      created_at: r.created_at,
      entity: details[r.entity_type]?.[r.entity_id] || null,
    }));
    res.json({ favorites });
  } catch (error) {
    console.error('Error listing favorites:', error);
    res.status(500).json({ error: 'Failed to list favorites' });
  }
};

// GET /api/favorites/ids — compact list of the user's followed entities, for the
// frontend to render follow/unfollow state without fetching full details.
exports.listFavoriteIds = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT entity_type, entity_id FROM user_favorites WHERE user_id = ?',
      [req.user.id]
    );
    res.json({ favorites: rows });
  } catch (error) {
    console.error('Error listing favorite ids:', error);
    res.status(500).json({ error: 'Failed to list favorites' });
  }
};

// POST /api/favorites  { entity_type, entity_id } — follow (idempotent).
exports.addFavorite = async (req, res) => {
  try {
    const userId = req.user.id;
    const entity_type = String(req.body.entity_type || '');
    const entity_id = parseInt(req.body.entity_id, 10);
    if (!ENTITY[entity_type]) return res.status(400).json({ error: 'Invalid entity_type' });
    if (!Number.isInteger(entity_id) || entity_id <= 0) {
      return res.status(400).json({ error: 'Invalid entity_id' });
    }
    // Ensure the target exists before following.
    const [[exists]] = await pool.query(
      `SELECT id FROM ${ENTITY[entity_type].table} WHERE id = ?`,
      [entity_id]
    );
    if (!exists) return res.status(404).json({ error: `${entity_type} not found` });

    await pool.query(
      `INSERT INTO user_favorites (user_id, entity_type, entity_id) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE created_at = created_at`,
      [userId, entity_type, entity_id]
    );
    res.status(201).json({ ok: true, entity_type, entity_id });
  } catch (error) {
    console.error('Error adding favorite:', error);
    res.status(500).json({ error: 'Failed to add favorite' });
  }
};

// DELETE /api/favorites/:type/:id — unfollow.
exports.removeFavorite = async (req, res) => {
  try {
    const { type, id } = req.params;
    if (!ENTITY[type]) return res.status(400).json({ error: 'Invalid type' });
    const entityId = parseInt(id, 10);
    if (!Number.isInteger(entityId)) return res.status(400).json({ error: 'Invalid id' });
    await pool.query(
      'DELETE FROM user_favorites WHERE user_id = ? AND entity_type = ? AND entity_id = ?',
      [req.user.id, type, entityId]
    );
    res.json({ ok: true });
  } catch (error) {
    console.error('Error removing favorite:', error);
    res.status(500).json({ error: 'Failed to remove favorite' });
  }
};
