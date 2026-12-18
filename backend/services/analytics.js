/**
 * Analytics Service
 * Tracks page views, events, and user interactions
 */

const pool = require('../config/database');

class AnalyticsService {
  /**
   * Track page view
   */
  async trackPageView(data) {
    try {

      const [result] = await pool.query(
        'INSERT INTO analytics_pageviews (page_path, referrer, user_agent, ip_address, timestamp) VALUES (?, ?, ?, ?, NOW())',
        [data.pagePath, data.referrer || null, data.userAgent || null, data.ipAddress || null]
      );


      return { ok: true, id: result.insertId };
    } catch (err) {
      console.error('Error tracking page view:', err);
      throw err;
    }
  }

  /**
   * Track event
   */
  async trackEvent(data) {
    try {

      const [result] = await pool.query(
        'INSERT INTO analytics_events (event_name, event_category, event_value, page_path, timestamp) VALUES (?, ?, ?, ?, NOW())',
        [data.eventName, data.eventCategory || null, data.eventValue || null, data.pagePath || null]
      );


      return { ok: true, id: result.insertId };
    } catch (err) {
      console.error('Error tracking event:', err);
      throw err;
    }
  }

  /**
   * Get page view statistics
   */
  async getPageViewStats(days = 30) {
    try {

      const [rows] = await pool.query(
        `SELECT 
          page_path,
          COUNT(*) as views,
          DATE(timestamp) as date
        FROM analytics_pageviews
        WHERE timestamp >= DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY page_path, DATE(timestamp)
        ORDER BY date DESC, views DESC`,
        [days]
      );


      return rows;
    } catch (err) {
      console.error('Error getting page view stats:', err);
      return [];
    }
  }

  /**
   * Get event statistics
   */
  async getEventStats(days = 30) {
    try {

      const [rows] = await pool.query(
        `SELECT 
          event_name,
          event_category,
          COUNT(*) as count,
          DATE(timestamp) as date
        FROM analytics_events
        WHERE timestamp >= DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY event_name, event_category, DATE(timestamp)
        ORDER BY date DESC, count DESC`,
        [days]
      );


      return rows;
    } catch (err) {
      console.error('Error getting event stats:', err);
      return [];
    }
  }

  /**
   * Get top pages
   */
  async getTopPages(limit = 10, days = 30) {
    try {

      const [rows] = await pool.query(
        `SELECT 
          page_path,
          COUNT(*) as views
        FROM analytics_pageviews
        WHERE timestamp >= DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY page_path
        ORDER BY views DESC
        LIMIT ?`,
        [days, limit]
      );


      return rows;
    } catch (err) {
      console.error('Error getting top pages:', err);
      return [];
    }
  }

  /**
   * Get referrer statistics
   */
  async getReferrerStats(limit = 10, days = 30) {
    try {

      const [rows] = await pool.query(
        `SELECT 
          referrer,
          COUNT(*) as count
        FROM analytics_pageviews
        WHERE timestamp >= DATE_SUB(NOW(), INTERVAL ? DAY) AND referrer IS NOT NULL
        GROUP BY referrer
        ORDER BY count DESC
        LIMIT ?`,
        [days, limit]
      );


      return rows;
    } catch (err) {
      console.error('Error getting referrer stats:', err);
      return [];
    }
  }

  /**
   * Get daily statistics
   */
  async getDailyStats(days = 30) {
    try {

      const [rows] = await pool.query(
        `SELECT 
          DATE(timestamp) as date,
          COUNT(*) as pageviews,
          COUNT(DISTINCT ip_address) as unique_visitors
        FROM analytics_pageviews
        WHERE timestamp >= DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY DATE(timestamp)
        ORDER BY date DESC`,
        [days]
      );


      return rows;
    } catch (err) {
      console.error('Error getting daily stats:', err);
      return [];
    }
  }

  /**
   * Get summary statistics
   */
  async getSummaryStats(days = 30) {
    try {

      const [pageviews] = await pool.query(
        'SELECT COUNT(*) as count FROM analytics_pageviews WHERE timestamp >= DATE_SUB(NOW(), INTERVAL ? DAY)',
        [days]
      );

      const [uniqueVisitors] = await pool.query(
        'SELECT COUNT(DISTINCT ip_address) as count FROM analytics_pageviews WHERE timestamp >= DATE_SUB(NOW(), INTERVAL ? DAY)',
        [days]
      );

      const [events] = await pool.query(
        'SELECT COUNT(*) as count FROM analytics_events WHERE timestamp >= DATE_SUB(NOW(), INTERVAL ? DAY)',
        [days]
      );


      return {
        pageviews: pageviews[0].count,
        uniqueVisitors: uniqueVisitors[0].count,
        events: events[0].count,
        period: `${days} days`,
      };
    } catch (err) {
      console.error('Error getting summary stats:', err);
      return { pageviews: 0, uniqueVisitors: 0, events: 0, period: `${days} days` };
    }
  }
}

module.exports = new AnalyticsService();
