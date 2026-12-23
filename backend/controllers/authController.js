const { authPool } = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getJwtSecret } = require('../middleware/auth');

const JWT_EXPIRE = process.env.JWT_EXPIRE || '7d';
// SoccerBeacon's id in the shared multi-site Auth database. Auth is scoped to
// this site so accounts from other sites (CardSparky, CaseCipher, ...) cannot
// log in here.
const SITE_ID = parseInt(process.env.SITE_ID || '4', 10);

// Login user (against shared Auth database)
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }


    // Find user in Auth database
    const [users] = await authPool.query(
      'SELECT * FROM users WHERE email = ? AND is_active = 1 AND site_id = ?',
      [email.toLowerCase(), SITE_ID]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = users[0];

    // Check password
    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }


    // Map Auth roles to Soccer Beacon roles
    const roleMap = { 'Admin': 'admin', 'Standard': 'editor' };
    const role = roleMap[user.role] || 'viewer';

    // Generate JWT token
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: role,
        display_name: user.display_name || user.full_name || user.email,
      },
      getJwtSecret(),
      { expiresIn: JWT_EXPIRE }
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        first_name: user.display_name || user.full_name || '',
        last_name: '',
        role: role,
      },
      message: 'Login successful',
    });
  } catch (error) {
    console.error('Error logging in:', error);
    res.status(500).json({ error: 'Failed to login' });
  }
};

// Get current user
exports.getCurrentUser = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }


    const [users] = await authPool.query(
      'SELECT id, email, display_name, full_name, role, is_active FROM users WHERE id = ?',
      [userId]
    );


    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = users[0];
    const roleMap = { 'Admin': 'admin', 'Standard': 'editor' };

    res.json({
      id: user.id,
      email: user.email,
      first_name: user.display_name || user.full_name || '',
      last_name: '',
      role: roleMap[user.role] || 'viewer',
      is_active: user.is_active,
    });
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
};

// Verify token
exports.verifyToken = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, getJwtSecret());

    res.json({
      valid: true,
      user: decoded,
    });
  } catch (error) {
    res.status(401).json({
      valid: false,
      error: 'Invalid or expired token',
    });
  }
};

// Register — creates user in Auth database with site_id=4 (SoccerBeacon)
exports.register = async (req, res) => {
  try {
    const { email, password, display_name } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    // Basic email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }


    // Check if user already exists
    const [existing] = await authPool.query(
      'SELECT id FROM users WHERE email = ?',
      [email.toLowerCase()]
    );

    if (existing.length > 0) {
      return res.status(400).json({ error: 'An account with this email already exists' });
    }

    // Hash password
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user with site_id=4 (SoccerBeacon)
    const [result] = await authPool.query(
      `INSERT INTO users (email, password_hash, display_name, role, site_id, is_active)
       VALUES (?, ?, ?, 'Standard', ?, 1)`,
      [email.toLowerCase(), hashedPassword, display_name || null, SITE_ID]
    );


    // Generate token so they're logged in immediately
    const token = jwt.sign(
      {
        id: result.insertId,
        email: email.toLowerCase(),
        role: 'editor',
        display_name: display_name || email,
      },
      getJwtSecret(),
      { expiresIn: JWT_EXPIRE }
    );

    res.status(201).json({
      token,
      user: {
        id: result.insertId,
        email: email.toLowerCase(),
        first_name: display_name || '',
        last_name: '',
        role: 'editor',
      },
      message: 'Account created successfully',
    });
  } catch (error) {
    console.error('Error registering user:', error);
    res.status(500).json({ error: 'Failed to create account' });
  }
};

// Change password
exports.changePassword = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { currentPassword, newPassword } = req.body;

    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new passwords are required' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters' });
    }


    const [users] = await authPool.query(
      'SELECT * FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = users[0];

    const passwordMatch = await bcrypt.compare(currentPassword, user.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await authPool.query(
      'UPDATE users SET password_hash = ? WHERE id = ?',
      [hashedPassword, userId]
    );


    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ error: 'Failed to change password' });
  }
};
