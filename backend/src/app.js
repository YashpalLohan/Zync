import './config/env.js'; // validate env at startup
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';

import authRoutes   from './routes/auth.routes.js';
import repoRoutes   from './routes/repo.routes.js';
import commitRoutes from './routes/commit.routes.js';
import { errorHandler } from './middleware/error.middleware.js';

const app = express();

// ── Middleware ────────────────────────────────────────
app.use(cors({
  origin:      env.FRONTEND_URL,
  credentials: true,
}));
app.use(express.json({ limit: '5mb' }));
app.use(cookieParser());

// ── Health check ──────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ success: true, message: 'Zync API is running', timestamp: new Date().toISOString() });
});

// ── Routes ────────────────────────────────────────────
app.use('/auth',    authRoutes);
app.use('/repos',   repoRoutes);
app.use('/commits', commitRoutes);

// ── 404 catch-all ─────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found', code: 'NOT_FOUND' });
});

// ── Centralized error handler (must be last) ──────────
app.use(errorHandler);

// ── Start ─────────────────────────────────────────────
const PORT = Number(env.PORT) || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Zync API running at http://localhost:${PORT}`);
  console.log(`   Environment: ${env.NODE_ENV}`);
});

export default app;
