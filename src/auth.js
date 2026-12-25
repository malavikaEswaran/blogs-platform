import crypto from 'node:crypto';
import { db } from './db.js';

export const SESSION_COOKIE_NAME = 'blog_session';
const SESSION_TTL_DAYS = 7;

/**
 * Hash a plain-text password using scrypt and a random 16-byte salt.
 */
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}

/**
 * Verify a plain-text password against a stored "salt:hash" string.
 */
export function verifyPassword(password, storedHash) {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuffer = Buffer.from(keyHex, 'hex');
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

/**
 * Create a new session row in SQLite and return its token and expiry.
 */
export function createSession(userId) {
  const sessionId = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();

  db.prepare(
    'INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)'
  ).run(sessionId, userId, expiresAt);

  return { sessionId, expiresAt };
}

/**
 * Delete a session by token.
 */
export function deleteSession(sessionId) {
  if (!sessionId) return;
  db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
}

/**
 * Parse cookies from the HTTP Cookie header into a key-value object.
 */
export function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;

  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex === -1) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    if (key) {
      cookies[key] = decodeURIComponent(val);
    }
  }
  return cookies;
}

/**
 * Attach req.user and req.sessionId if a valid session cookie is present.
 */
export function attachCurrentUser(req, _res, next) {
  const cookies = parseCookies(req.headers.cookie);
  const sessionId = cookies[SESSION_COOKIE_NAME];

  if (!sessionId) {
    req.user = null;
    req.sessionId = null;
    return next();
  }

  const row = db.prepare(`
    SELECT u.id, u.username, u.email, s.expires_at
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.id = ?
  `).get(sessionId);

  if (!row || new Date(row.expires_at) <= new Date()) {
    if (row) {
      deleteSession(sessionId);
    }
    req.user = null;
    req.sessionId = null;
    return next();
  }

  req.user = {
    id: row.id,
    username: row.username,
    email: row.email,
  };
  req.sessionId = sessionId;
  return next();
}

/**
 * Middleware that requires an authenticated user.
 */
export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'You must be logged in to perform this action.' });
  }
  return next();
}
