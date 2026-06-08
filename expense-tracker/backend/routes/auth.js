// routes/auth.js - Login, logout, profile, password change, avatar update
const router  = require('express').Router();
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const { getDb, sqlGet, sqlAll, sqlRun } = require('../db/database');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { validators, handleValidation } = require('../middleware/validate');
const { body, validationResult } = require('express-validator');

const COOKIE_OPTS = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge:   7 * 24 * 60 * 60 * 1000,
};

// POST /api/auth/login
router.post('/login', validators.login, handleValidation, async (req, res) => {
  const { username, password } = req.body;
  await getDb();
  const user = sqlGet('SELECT * FROM users WHERE username = ?', [username]);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) return res.status(401).json({ error: 'Invalid credentials' });

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
  res.cookie('token', token, COOKIE_OPTS);
  res.json({
    user: { id: user.id, username: user.username, email: user.email, role: user.role, avatar_color: user.avatar_color },
  });
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logged out' });
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  await getDb();
  const user = sqlGet('SELECT id,username,email,role,avatar_color,created_at FROM users WHERE id=?', [req.user.id]);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

// PUT /api/auth/password  – change own password
router.put('/password',
  requireAuth,
  [
    body('current_password').isLength({ min: 1 }).withMessage('Current password required'),
    body('new_password')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^])[A-Za-z\d@$!%*?&#^]{8,64}$/)
      .withMessage('New password must be 8-64 chars with uppercase, lowercase, digit and special char (@$!%*?&#^)'),
  ],
  handleValidation,
  async (req, res) => {
    await getDb();
    const { current_password, new_password } = req.body;
    const user = sqlGet('SELECT * FROM users WHERE id=?', [req.user.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const match = await bcrypt.compare(current_password, user.password_hash);
    if (!match) return res.status(401).json({ error: 'Current password is incorrect' });

    const hash = await bcrypt.hash(new_password, 12);
    sqlRun('UPDATE users SET password_hash=? WHERE id=?', [hash, req.user.id]);
    res.json({ message: 'Password updated successfully' });
  }
);

// PUT /api/auth/avatar  – update avatar color
router.put('/avatar',
  requireAuth,
  [body('avatar_color').matches(/^#[0-9a-fA-F]{6}$/).withMessage('Must be a valid hex color e.g. #6366f1')],
  handleValidation,
  async (req, res) => {
    await getDb();
    const { avatar_color } = req.body;
    sqlRun('UPDATE users SET avatar_color=? WHERE id=?', [avatar_color, req.user.id]);
    const user = sqlGet('SELECT id,username,email,role,avatar_color,created_at FROM users WHERE id=?', [req.user.id]);
    res.json({ user });
  }
);

// POST /api/auth/users  (admin only – no open registration)
router.post('/users', requireAuth, requireAdmin, validators.register, handleValidation, async (req, res) => {
  const { username, email, password, role = 'user' } = req.body;
  await getDb();
  const existing = sqlGet('SELECT id FROM users WHERE username=? OR email=?', [username, email]);
  if (existing) return res.status(409).json({ error: 'Username or email already taken' });

  const hash = await bcrypt.hash(password, 12);
  const result = sqlRun(
    'INSERT INTO users(username,email,password_hash,role) VALUES(?,?,?,?)',
    [username, email, hash, role]
  );
  res.status(201).json({ user: { id: result.lastInsertRowid, username, email, role } });
});

// GET /api/auth/users (admin only)
router.get('/users', requireAuth, requireAdmin, async (req, res) => {
  await getDb();
  const users = sqlAll('SELECT id,username,email,role,avatar_color,created_at FROM users ORDER BY id', []);
  res.json({ users });
});

// DELETE /api/auth/users/:id (admin only)
router.delete('/users/:id', requireAuth, requireAdmin, async (req, res) => {
  await getDb();
  const targetId = parseInt(req.params.id);
  if (targetId === req.user.id) return res.status(400).json({ error: "Cannot delete your own account" });
  sqlRun('DELETE FROM users WHERE id=?', [targetId]);
  res.json({ message: 'User deleted' });
});

module.exports = router;
