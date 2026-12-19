const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { verifyToken, optionalAuth, isAdmin } = require('../middleware/auth');

// Get comments for an article (public)
router.get('/article/:article_id', async (req, res) => {
  try {
    const { article_id } = req.params;
    const connection = await pool.getConnection();

    const [comments] = await connection.query(
      `SELECT id, article_id, user_id, user_name, content, parent_id, created_at
       FROM comments
       WHERE article_id = ? AND status = 'approved'
       ORDER BY created_at ASC`,
      [article_id]
    );

    connection.release();

    // Nest replies under parents
    const topLevel = comments.filter(c => !c.parent_id);
    const replies = comments.filter(c => c.parent_id);
    const nested = topLevel.map(comment => ({
      ...comment,
      replies: replies.filter(r => r.parent_id === comment.id),
    }));

    res.json({ comments: nested, total: comments.length });
  } catch (error) {
    console.error('Error fetching comments:', error);
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
});

// Post a comment (authenticated)
router.post('/article/:article_id', verifyToken, async (req, res) => {
  try {
    const { article_id } = req.params;
    const { content, parent_id } = req.body;
    const user = req.user;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({ error: 'Comment content is required' });
    }

    if (content.length > 2000) {
      return res.status(400).json({ error: 'Comment must be under 2000 characters' });
    }

    // Basic spam detection
    const spamPatterns = /\b(buy now|click here|free money|casino|viagra)\b/i;
    const status = spamPatterns.test(content) ? 'spam' : 'approved';

    const connection = await pool.getConnection();

    const [result] = await connection.query(
      `INSERT INTO comments (article_id, user_id, user_name, user_email, content, parent_id, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [article_id, user.id, user.display_name || user.email, user.email, content.trim(), parent_id || null, status]
    );

    connection.release();

    if (status === 'spam') {
      return res.status(201).json({ id: result.insertId, message: 'Comment submitted for review' });
    }

    res.status(201).json({
      id: result.insertId,
      comment: {
        id: result.insertId,
        article_id: parseInt(article_id),
        user_id: user.id,
        user_name: user.display_name || user.email,
        content: content.trim(),
        parent_id: parent_id || null,
        created_at: new Date().toISOString(),
        replies: [],
      },
    });
  } catch (error) {
    console.error('Error posting comment:', error);
    res.status(500).json({ error: 'Failed to post comment' });
  }
});

// Delete a comment (own comment or admin)
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;

    const connection = await pool.getConnection();

    const [comments] = await connection.query('SELECT user_id FROM comments WHERE id = ?', [id]);
    if (comments.length === 0) {
      connection.release();
      return res.status(404).json({ error: 'Comment not found' });
    }

    // Only allow deletion by comment owner or admin
    if (comments[0].user_id !== user.id && user.role !== 'admin') {
      connection.release();
      return res.status(403).json({ error: 'Not authorized to delete this comment' });
    }

    // Delete comment and its replies
    await connection.query('DELETE FROM comments WHERE id = ? OR parent_id = ?', [id, id]);
    connection.release();

    res.json({ message: 'Comment deleted' });
  } catch (error) {
    console.error('Error deleting comment:', error);
    res.status(500).json({ error: 'Failed to delete comment' });
  }
});

// Admin: get all comments with moderation
router.get('/admin/all', verifyToken, isAdmin, async (req, res) => {
  try {
    const { status, limit = 50 } = req.query;
    const where = status ? 'WHERE c.status = ?' : '';
    const params = status ? [status] : [];

    const connection = await pool.getConnection();
    const [comments] = await connection.query(
      `SELECT c.*, a.title AS article_title
       FROM comments c
       LEFT JOIN articles a ON c.article_id = a.id
       ${where}
       ORDER BY c.created_at DESC LIMIT ?`,
      [...params, parseInt(limit)]
    );
    connection.release();

    res.json(comments);
  } catch (error) {
    console.error('Error fetching comments:', error);
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
});

// Admin: update comment status
router.put('/:id/status', verifyToken, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['approved', 'pending', 'spam'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const connection = await pool.getConnection();
    await connection.query('UPDATE comments SET status = ? WHERE id = ?', [status, id]);
    connection.release();

    res.json({ message: 'Comment status updated' });
  } catch (error) {
    console.error('Error updating comment:', error);
    res.status(500).json({ error: 'Failed to update comment' });
  }
});

module.exports = router;
