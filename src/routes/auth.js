import express from 'express';
import { db } from '../db.js';
import {
  SESSION_COOKIE_NAME,
  createSession,
  deleteSession,
  hashPassword,
  requireAuth,
  verifyPassword,
} from '../auth.js';

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function setSessionCookie(res, sessionId, expiresAt) {
  res.cookie(SESSION_COOKIE_NAME, sessionId, {
    httpOnly: true,
    sameSite: 'lax',
    expires: new Date(expiresAt),
    path: '/',
  });
}

// POST /api/auth/register
router.post('/register', (req, res) => {
  const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (username.length < 3 || username.length > 30) {
    return res.status(400).json({ error: 'Username must be between 3 and 30 characters.' });
  }
  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    return res.status(400).json({ error: 'Username may only contain letters, numbers, and underscores.' });
  }
  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (password.length < 6 || password.length > 100) {
    return res.status(400).json({ error: 'Password must be between 6 and 100 characters.' });
  }

  const existing = db
    .prepare('SELECT id, username, email FROM users WHERE username = ? OR email = ?')
    .get(username, email);

  if (existing) {
    if (existing.username === username) {
      return res.status(409).json({ error: 'That username is already taken.' });
    }
    return res.status(409).json({ error: 'An account with that email already exists.' });
  }

  const passwordHash = hashPassword(password);
  const result = db
    .prepare('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)')
    .run(username, email, passwordHash);

  const userId = Number(result.lastInsertRowid);
  const { sessionId, expiresAt } = createSession(userId);
  setSessionCookie(res, sessionId, expiresAt);

  return res.status(201).json({
    user: { id: userId, username, email },
  });
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = db
    .prepare('SELECT id, username, email, password_hash FROM users WHERE email = ?')
    .get(email);

  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const { sessionId, expiresAt } = createSession(user.id);
  setSessionCookie(res, sessionId, expiresAt);

  return res.json({
    user: { id: user.id, username: user.username, email: user.email },
  });
});

// POST /api/auth/logout
router.post('/logout', requireAuth, (req, res) => {
  deleteSession(req.sessionId);
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  return res.json({ message: 'Logged out successfully.' });
});

// GET /api/auth/me
router.get('/me', (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated.' });
  }
  return res.json({ user: req.user });
});

export default router;
