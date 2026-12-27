const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');

// Accept best-effort client error reports from the frontend error boundaries
// and log them server-side (free, no third-party monitoring service).
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

const clip = (v, n) => String(v ?? '').slice(0, n);

router.post('/', limiter, (req, res) => {
  const { message, stack, digest, url, fatal } = req.body || {};
  console.error(
    '[client-error]',
    JSON.stringify({
      ts: new Date().toISOString(),
      fatal: !!fatal,
      message: clip(message, 500),
      digest: clip(digest, 100),
      url: clip(url, 300),
      ua: clip(req.headers['user-agent'], 200),
      stack: clip(stack, 2000),
    })
  );
  res.status(204).end();
});

module.exports = router;
