/**
 * Newsletter Service
 * Manages newsletter subscriptions and email delivery
 */

const pool = require('../config/database');

class NewsletterService {
  /**
   * Subscribe email to newsletter
   */
  async subscribe(email, preferences = {}) {
    try {

      // Check if already subscribed
      const [existing] = await pool.query(
        'SELECT id FROM newsletter_subscribers WHERE email = ?',
        [email]
      );

      if (existing.length > 0) {
        return { ok: false, message: 'Already subscribed', id: existing[0].id };
      }

      // Insert new subscriber
      const [result] = await pool.query(
        'INSERT INTO newsletter_subscribers (email, preferences, subscribed_at, status) VALUES (?, ?, NOW(), "active")',
        [email, JSON.stringify(preferences)]
      );


      console.log(`✅ Newsletter subscription: ${email}`);
      return { ok: true, message: 'Successfully subscribed', id: result.insertId };
    } catch (err) {
      console.error('Error subscribing to newsletter:', err);
      throw err;
    }
  }

  /**
   * Unsubscribe email from newsletter
   */
  async unsubscribe(email) {
    try {

      const [result] = await pool.query(
        'UPDATE newsletter_subscribers SET status = "unsubscribed", unsubscribed_at = NOW() WHERE email = ?',
        [email]
      );


      if (result.affectedRows === 0) {
        return { ok: false, message: 'Email not found' };
      }

      console.log(`❌ Newsletter unsubscription: ${email}`);
      return { ok: true, message: 'Successfully unsubscribed' };
    } catch (err) {
      console.error('Error unsubscribing from newsletter:', err);
      throw err;
    }
  }

  /**
   * Get subscriber count
   */
  async getSubscriberCount() {
    try {

      const [rows] = await pool.query(
        'SELECT COUNT(*) as count FROM newsletter_subscribers WHERE status = "active"'
      );


      return rows[0].count;
    } catch (err) {
      console.error('Error getting subscriber count:', err);
      return 0;
    }
  }

  /**
   * Get all active subscribers
   */
  async getActiveSubscribers(limit = 1000, offset = 0) {
    try {

      const [rows] = await pool.query(
        'SELECT id, email, preferences FROM newsletter_subscribers WHERE status = "active" LIMIT ? OFFSET ?',
        [limit, offset]
      );


      return rows;
    } catch (err) {
      console.error('Error getting active subscribers:', err);
      return [];
    }
  }

  /**
   * Send newsletter email
   */
  async sendNewsletter(subject, htmlContent, textContent) {
    try {
      // Get all active subscribers
      const subscribers = await this.getActiveSubscribers(10000);

      if (subscribers.length === 0) {
        console.log('No active subscribers to send newsletter to');
        return { ok: true, sent: 0, failed: 0 };
      }

      // In production, integrate with SendGrid, Mailgun, or similar
      // For now, just log the newsletter
      console.log(`📧 Newsletter ready to send to ${subscribers.length} subscribers`);
      console.log(`Subject: ${subject}`);
      console.log(`Recipients: ${subscribers.map((s) => s.email).join(', ')}`);

      // Record newsletter send

      const [result] = await pool.query(
        'INSERT INTO newsletter_sends (subject, recipient_count, status, sent_at) VALUES (?, ?, "sent", NOW())',
        [subject, subscribers.length]
      );


      return {
        ok: true,
        sent: subscribers.length,
        failed: 0,
        newsletterId: result.insertId,
      };
    } catch (err) {
      console.error('Error sending newsletter:', err);
      throw err;
    }
  }

  /**
   * Create newsletter template
   */
  async createTemplate(name, subject, htmlContent, textContent) {
    try {

      const [result] = await pool.query(
        'INSERT INTO newsletter_templates (name, subject, html_content, text_content, created_at) VALUES (?, ?, ?, ?, NOW())',
        [name, subject, htmlContent, textContent]
      );


      console.log(`✅ Newsletter template created: ${name}`);
      return { ok: true, id: result.insertId };
    } catch (err) {
      console.error('Error creating newsletter template:', err);
      throw err;
    }
  }

  /**
   * Get newsletter statistics
   */
  async getStats() {
    try {

      const [subscribers] = await pool.query(
        'SELECT COUNT(*) as count FROM newsletter_subscribers WHERE status = "active"'
      );

      const [sends] = await pool.query(
        'SELECT COUNT(*) as count FROM newsletter_sends WHERE status = "sent"'
      );

      const [templates] = await pool.query(
        'SELECT COUNT(*) as count FROM newsletter_templates'
      );


      return {
        activeSubscribers: subscribers[0].count,
        newslettersSent: sends[0].count,
        templates: templates[0].count,
      };
    } catch (err) {
      console.error('Error getting newsletter stats:', err);
      return { activeSubscribers: 0, newslettersSent: 0, templates: 0 };
    }
  }
}

module.exports = new NewsletterService();
