import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attachCurrentUser } from './auth.js';
import authRoutes from './routes/auth.js';
import postRoutes from './routes/posts.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, '..', 'public');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(attachCurrentUser);

app.use('/api/auth', authRoutes);
app.use('/api', postRoutes);

app.use(express.static(publicDir));

// Fallback for unknown API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Centralized error handler
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`Blog platform running at http://localhost:${PORT}`);
});
