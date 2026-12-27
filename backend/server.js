const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const path = require('path');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const { verifyToken, isAdmin } = require('./middleware/auth');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: (process.env.ALLOWED_ORIGINS || 'http://localhost:3000').split(',').map(s => s.trim()),
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

const PORT = process.env.PORT || 5000;

// ── Security: Helmet HTTP headers ──────────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allow cross-origin for API
  contentSecurityPolicy: false, // Disable CSP for API server (frontend handles its own)
}));

// ── Request logging ────────────────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('short'));
}

// ── Rate limiting ──────────────────────────────────────────────────────────────
// General API rate limit: 100 requests per 15 minutes per IP
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
  skip: (req) => req.path === '/api/health', // Don't rate limit health checks
});

// Strict rate limit for auth endpoints: 10 attempts per 15 minutes per IP
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts, please try again later.' },
});

// ── CORS ───────────────────────────────────────────────────────────────────────
const allowedOrigins = (process.env.ALLOWED_ORIGINS || process.env.CORS_ORIGIN || 'http://localhost:3000').split(',').map(s => s.trim());

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));

// ── Body parsing ───────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// ── Health / readiness check (no rate limit) ───────────────────────────────────
// Returns 200 only when the primary database is reachable; 503 otherwise, with a
// per-subsystem breakdown for monitoring and the deploy verify step.
app.get('/api/health', async (req, res) => {
  const checks = {};
  let ready = true;

  const pool = require('./config/database');
  try {
    await pool.query('SELECT 1');
    checks.database = 'ok';
  } catch (err) {
    checks.database = `error: ${err.code || err.message}`;
    ready = false;
  }

  try {
    await pool.authPool.query('SELECT 1');
    checks.authDatabase = 'ok';
  } catch (err) {
    checks.authDatabase = `error: ${err.code || err.message}`;
  }

  try {
    const fd = require('./services/footballDataApi');
    checks.footballData = { configured: fd.isConfigured(), rateLimit: fd.getRateLimitStatus() };
  } catch { checks.footballData = 'unavailable'; }

  try {
    checks.scheduler = require('./services/scheduler').getSchedulerStatus();
  } catch { checks.scheduler = 'unavailable'; }

  try {
    checks.liveScores = require('./services/liveScores').getStatus();
  } catch { checks.liveScores = 'unavailable'; }

  res.status(ready ? 200 : 503).json({
    status: ready ? 'OK' : 'DEGRADED',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    checks,
  });
});

// ── Apply rate limiters ────────────────────────────────────────────────────────
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api', apiLimiter);

// ── Static file serving for uploads ────────────────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Swagger API Documentation ──────────────────────────────────────────────────
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Soccer Beacon API Docs',
}));
app.get('/api/docs.json', (req, res) => res.json(swaggerSpec));

// ── Cache-Control for public GET reads ─────────────────────────────────────────
// Enables browser/CDN caching. Live-ish data gets a short TTL, reference data a
// longer one; user-specific and operational paths are never cached. (The SPA is
// client-rendered, so this API-layer caching is the effective caching lever.)
app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  const p = req.path;
  if (/^\/api\/(auth|notifications|analytics|football-data|websocket|favorites)/.test(p) || p.includes('/admin')) {
    res.set('Cache-Control', 'no-store');
  } else if (/^\/api\/(matches|standings|leaderboards)/.test(p)) {
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
  } else if (/^\/api\/(leagues|competitions|teams|players|articles|comments)/.test(p)) {
    res.set('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
  }
  next();
});

// ── Routes ─────────────────────────────────────────────────────────────────────
app.use('/api/articles', require('./routes/articles'));
app.use('/api/leagues', require('./routes/leagues'));
app.use('/api/competitions', require('./routes/competitions'));
app.use('/api/teams', require('./routes/teams'));
app.use('/api/players', require('./routes/players'));
app.use('/api/matches', require('./routes/matches'));
app.use('/api/standings', require('./routes/standings'));
app.use('/api/leaderboards', require('./routes/leaderboards'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/uploads', require('./routes/uploads'));
app.use('/api/comments', require('./routes/comments'));
app.use('/api/favorites', require('./routes/favorites'));
app.use('/api/client-errors', require('./routes/clientErrors'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/newsletter', require('./routes/newsletter'));
app.use('/api/affiliates', require('./routes/affiliates'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api', require('./routes/sitemap').router);

// Football-Data.org API status (admin check)
app.get('/api/football-data/status', (req, res) => {
  const footballApi = require('./services/footballDataApi');
  const liveScores = require('./services/liveScores');
  res.json({
    configured: footballApi.isConfigured(),
    rateLimitStatus: footballApi.getRateLimitStatus(),
    livePolling: liveScores.getStatus(),
  });
});

// Manual trigger: poll live scores now
app.post('/api/football-data/poll-live', verifyToken, isAdmin, async (req, res) => {
  const liveScores = require('./services/liveScores');
  const result = await liveScores.pollLiveScores();
  res.json(result);
});

// Manual trigger: start/stop live polling
app.post('/api/football-data/polling/:action', verifyToken, isAdmin, (req, res) => {
  const liveScores = require('./services/liveScores');
  if (req.params.action === 'start') {
    liveScores.startPolling();
    res.json({ ok: true, message: 'Polling started' });
  } else if (req.params.action === 'stop') {
    liveScores.stopPolling();
    res.json({ ok: true, message: 'Polling stopped' });
  } else {
    res.status(400).json({ error: 'Use /start or /stop' });
  }
});

// Scheduler status
app.get('/api/football-data/scheduler', (req, res) => {
  const scheduler = require('./services/scheduler');
  res.json(scheduler.getSchedulerStatus());
});

// Manual trigger a sync job
app.post('/api/football-data/sync/:job', verifyToken, isAdmin, async (req, res) => {
  const scheduler = require('./services/scheduler');
  try {
    const result = await scheduler.triggerJob(req.params.job);
    res.json({ ok: true, result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// WebSocket stats endpoint
app.get('/api/websocket/stats', (req, res) => {
  const WebSocketHandler = require('./services/websocketHandler');
  // Note: This will be populated after server starts
  res.json({
    message: 'WebSocket server is running',
    wsUrl: `ws://localhost:${PORT}`,
  });
});

// ── Error handling ─────────────────────────────────────────────────────────────
// ── 404 handler (after all routes, before the error handler) ───────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Error handling (must be the last middleware) ───────────────────────────────
const { errorHandler } = require('./middleware/errorHandler');
app.use(errorHandler);

// ── Start server ───────────────────────────────────────────────────────────────
server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🔒 Security: helmet, rate limiting, morgan enabled`);
  console.log(`🔌 WebSocket server running on ws://localhost:${PORT}`);

  // Initialize WebSocket handler
  const WebSocketHandler = require('./services/websocketHandler');
  const wsHandler = new WebSocketHandler(io);
  
  // Connect WebSocket handler to live scores service
  const liveScores = require('./services/liveScores');
  liveScores.setWebSocketHandler(wsHandler);

  // Start the data sync scheduler
  if (process.env.NODE_ENV !== 'test') {
    const scheduler = require('./services/scheduler');
    scheduler.startScheduler();
  }
});

module.exports = app;
