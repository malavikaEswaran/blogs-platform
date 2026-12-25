import express from 'express';
import { db } from '../db.js';
import { requireAuth } from '../auth.js';

const router = express.Router();

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// GET /api/posts — list all posts with author and comment count
router.get('/posts', (_req, res) => {
  const posts = db.prepare(`
    SELECT
      p.id,
      p.user_id,
      p.title,
      p.content,
      p.created_at,
      p.updated_at,
      u.username AS author_username,
      (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count
    FROM posts p
    JOIN users u ON u.id = p.user_id
    ORDER BY p.created_at DESC, p.id DESC
  `).all();

  return res.json({ posts });
});

// GET /api/posts/:id — get a single post and its comments
router.get('/posts/:id', (req, res) => {
  const postId = parseId(req.params.id);
  if (!postId) {
    return res.status(400).json({ error: 'Invalid post ID.' });
  }

  const post = db.prepare(`
    SELECT
      p.id,
      p.user_id,
      p.title,
      p.content,
      p.created_at,
      p.updated_at,
      u.username AS author_username
    FROM posts p
    JOIN users u ON u.id = p.user_id
    WHERE p.id = ?
  `).get(postId);

  if (!post) {
    return res.status(404).json({ error: 'Post not found.' });
  }

  const comments = db.prepare(`
    SELECT
      c.id,
      c.post_id,
      c.user_id,
      c.content,
      c.created_at,
      u.username AS author_username
    FROM comments c
    JOIN users u ON u.id = c.user_id
    WHERE c.post_id = ?
    ORDER BY c.created_at ASC, c.id ASC
  `).all(postId);

  return res.json({ post, comments });
});

// POST /api/posts — create a new post
router.post('/posts', requireAuth, (req, res) => {
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';

  if (title.length < 3 || title.length > 150) {
    return res.status(400).json({ error: 'Title must be between 3 and 150 characters.' });
  }
  if (content.length < 10 || content.length > 10000) {
    return res.status(400).json({ error: 'Content must be between 10 and 10,000 characters.' });
  }

  const result = db
    .prepare('INSERT INTO posts (user_id, title, content) VALUES (?, ?, ?)')
    .run(req.user.id, title, content);

  const postId = Number(result.lastInsertRowid);
  const post = db.prepare(`
    SELECT
      p.id,
      p.user_id,
      p.title,
      p.content,
      p.created_at,
      p.updated_at,
      u.username AS author_username
    FROM posts p
    JOIN users u ON u.id = p.user_id
    WHERE p.id = ?
  `).get(postId);

  return res.status(201).json({ post });
});

// PUT /api/posts/:id — update an existing post (author only)
router.put('/posts/:id', requireAuth, (req, res) => {
  const postId = parseId(req.params.id);
  if (!postId) {
    return res.status(400).json({ error: 'Invalid post ID.' });
  }

  const existing = db.prepare('SELECT id, user_id FROM posts WHERE id = ?').get(postId);
  if (!existing) {
    return res.status(404).json({ error: 'Post not found.' });
  }
  if (existing.user_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only edit your own posts.' });
  }

  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';

  if (title.length < 3 || title.length > 150) {
    return res.status(400).json({ error: 'Title must be between 3 and 150 characters.' });
  }
  if (content.length < 10 || content.length > 10000) {
    return res.status(400).json({ error: 'Content must be between 10 and 10,000 characters.' });
  }

  db.prepare(`
    UPDATE posts
    SET title = ?, content = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(title, content, postId);

  const post = db.prepare(`
    SELECT
      p.id,
      p.user_id,
      p.title,
      p.content,
      p.created_at,
      p.updated_at,
      u.username AS author_username
    FROM posts p
    JOIN users u ON u.id = p.user_id
    WHERE p.id = ?
  `).get(postId);

  return res.json({ post });
});

// DELETE /api/posts/:id — delete a post (author only)
router.delete('/posts/:id', requireAuth, (req, res) => {
  const postId = parseId(req.params.id);
  if (!postId) {
    return res.status(400).json({ error: 'Invalid post ID.' });
  }

  const existing = db.prepare('SELECT id, user_id FROM posts WHERE id = ?').get(postId);
  if (!existing) {
    return res.status(404).json({ error: 'Post not found.' });
  }
  if (existing.user_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete your own posts.' });
  }

  db.prepare('DELETE FROM posts WHERE id = ?').run(postId);
  return res.json({ message: 'Post deleted.' });
});

// POST /api/posts/:id/comments — add a comment to a post (authenticated users)
router.post('/posts/:id/comments', requireAuth, (req, res) => {
  const postId = parseId(req.params.id);
  if (!postId) {
    return res.status(400).json({ error: 'Invalid post ID.' });
  }

  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);
  if (!post) {
    return res.status(404).json({ error: 'Post not found.' });
  }

  const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';
  if (content.length < 1 || content.length > 2000) {
    return res.status(400).json({ error: 'Comment must be between 1 and 2,000 characters.' });
  }

  const result = db
    .prepare('INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)')
    .run(postId, req.user.id, content);

  const commentId = Number(result.lastInsertRowid);
  const comment = db.prepare(`
    SELECT
      c.id,
      c.post_id,
      c.user_id,
      c.content,
      c.created_at,
      u.username AS author_username
    FROM comments c
    JOIN users u ON u.id = c.user_id
    WHERE c.id = ?
  `).get(commentId);

  return res.status(201).json({ comment });
});

// DELETE /api/comments/:id — delete a comment (comment author only)
router.delete('/comments/:id', requireAuth, (req, res) => {
  const commentId = parseId(req.params.id);
  if (!commentId) {
    return res.status(400).json({ error: 'Invalid comment ID.' });
  }

  const existing = db.prepare('SELECT id, user_id FROM comments WHERE id = ?').get(commentId);
  if (!existing) {
    return res.status(404).json({ error: 'Comment not found.' });
  }
  if (existing.user_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete your own comments.' });
  }

  db.prepare('DELETE FROM comments WHERE id = ?').run(commentId);
  return res.json({ message: 'Comment deleted.' });
});

export default router;
