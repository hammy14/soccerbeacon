/**
 * Affiliate Links Service
 * Manages affiliate links and tracking
 */

const pool = require('../config/database');

class AffiliatesService {
  /**
   * Get all affiliate links
   */
  async getAffiliateLinks(category = null) {
    try {

      let query = 'SELECT * FROM affiliate_links WHERE status = "active"';
      const params = [];

      if (category) {
        query += ' AND category = ?';
        params.push(category);
      }

      query += ' ORDER BY category, name';

      const [rows] = await pool.query(query, params);

      return rows;
    } catch (err) {
      console.error('Error fetching affiliate links:', err);
      return [];
    }
  }

  /**
   * Get affiliate link by ID
   */
  async getAffiliateLink(id) {
    try {

      const [rows] = await pool.query(
        'SELECT * FROM affiliate_links WHERE id = ? AND status = "active"',
        [id]
      );


      return rows[0] || null;
    } catch (err) {
      console.error('Error fetching affiliate link:', err);
      return null;
    }
  }

  /**
   * Create affiliate link
   */
  async createAffiliateLink(data) {
    try {

      const [result] = await pool.query(
        'INSERT INTO affiliate_links (name, category, url, commission_rate, description, status, created_at) VALUES (?, ?, ?, ?, ?, "active", NOW())',
        [data.name, data.category, data.url, data.commissionRate || 0, data.description || '']
      );


      console.log(`✅ Affiliate link created: ${data.name}`);
      return { ok: true, id: result.insertId };
    } catch (err) {
      console.error('Error creating affiliate link:', err);
      throw err;
    }
  }

  /**
   * Track affiliate click
   */
  async trackClick(affiliateId, userId = null, source = null) {
    try {

      const [result] = await pool.query(
        'INSERT INTO affiliate_clicks (affiliate_id, user_id, source, clicked_at) VALUES (?, ?, ?, NOW())',
        [affiliateId, userId, source]
      );

      // Update click count
      await pool.query(
        'UPDATE affiliate_links SET click_count = click_count + 1 WHERE id = ?',
        [affiliateId]
      );


      return { ok: true, clickId: result.insertId };
    } catch (err) {
      console.error('Error tracking affiliate click:', err);
      throw err;
    }
  }

  /**
   * Get affiliate statistics
   */
  async getStats(affiliateId = null) {
    try {

      let query = 'SELECT id, name, category, click_count, conversion_count FROM affiliate_links WHERE status = "active"';
      const params = [];

      if (affiliateId) {
        query += ' AND id = ?';
        params.push(affiliateId);
      }

      const [rows] = await pool.query(query, params);

      return rows;
    } catch (err) {
      console.error('Error getting affiliate stats:', err);
      return [];
    }
  }

  /**
   * Get affiliate categories
   */
  async getCategories() {
    try {

      const [rows] = await pool.query(
        'SELECT DISTINCT category FROM affiliate_links WHERE status = "active" ORDER BY category'
      );


      return rows.map((r) => r.category);
    } catch (err) {
      console.error('Error getting affiliate categories:', err);
      return [];
    }
  }
}

module.exports = new AffiliatesService();
