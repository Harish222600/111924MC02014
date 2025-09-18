
const express = require('express');
const cors = require('cors');
const loggingMiddleware = require('./logger');

const app = express();
const PORT = 5000;

// In-memory storage for demo purposes
const shortUrls = new Map();
const clicks = new Map();

app.use(loggingMiddleware);
app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json());

// Helper functions
const isValidUrl = (url) => {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const isValidShortcode = (code) => {
  const pattern = /^[A-Za-z0-9_-]{4,12}$/;
  const reservedWords = new Set(['admin', 'login', 'api', 'shorturls']);
  return pattern.test(code) && !reservedWords.has(code.toLowerCase());
};

const generateShortcode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let code;
  do {
    code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  } while (shortUrls.has(code));
  return code;
};

// POST /shorturls - create short URL
app.post('/shorturls', (req, res) => {
  const { url, validity, shortcode } = req.body;
  const logger = req.logger;

  if (!url || !isValidUrl(url)) {
    logger.info('Invalid URL format');
    return res.status(400).json({ error: 'Invalid URL format' });
  }

  let validMinutes = 30;
  if (validity !== undefined) {
    if (!Number.isInteger(validity) || validity <= 0) {
      logger.info('Invalid validity type');
      return res.status(400).json({ error: 'Invalid validity type' });
    }
    validMinutes = validity;
  }

  let code = shortcode;
  if (code !== undefined) {
    if (!isValidShortcode(code)) {
      logger.info('Shortcode invalid');
      return res.status(422).json({ error: 'Shortcode invalid' });
    }
    if (shortUrls.has(code)) {
      logger.info('Shortcode already in use');
      return res.status(409).json({ error: 'Shortcode already in use' });
    }
  } else {
    code = generateShortcode();
  }

  const now = new Date();
  const expiry = new Date(now.getTime() + validMinutes * 60000);

  shortUrls.set(code, {
    originalUrl: url,
    createdAt: now.toISOString(),
    expiryAt: expiry.toISOString(),
    clickCount: 0,
    active: true,
  });

  logger.info(`Short URL created: ${code}`);

  res.status(201).json({
    shortLink: `http://localhost:${PORT}/${code}`,
    expiry: expiry.toISOString(),
  });
});

// GET /shorturls - get all active short URLs
app.get('/shorturls', (req, res) => {
  const logger = req.logger;
  const allUrls = Array.from(shortUrls.entries())
    .filter(([_, record]) => record.active)
    .map(([shortcode, record]) => ({
      shortcode,
      originalUrl: record.originalUrl,
      createdAt: record.createdAt,
      expiry: record.expiryAt,
      totalClicks: record.clickCount,
    }));
  logger.info(`Retrieved all active short URLs: ${allUrls.length} items`);
  res.json(allUrls);
});

// GET /:shortcode - redirect
app.get('/:shortcode', (req, res) => {
  const { shortcode } = req.params;
  const logger = req.logger;

  if (!shortUrls.has(shortcode)) {
    logger.info(`Shortcode not found: ${shortcode}`);
    return res.status(404).json({ error: 'Shortcode not found' });
  }

  const record = shortUrls.get(shortcode);
  const now = new Date();

  if (new Date(record.expiryAt) < now) {
    logger.info(`Shortcode expired: ${shortcode}`);
    return res.status(410).json({ error: 'Shortcode expired' });
  }

  // Async click logging (simulate with setImmediate)
  setImmediate(() => {
    const clickData = {
      timestamp: new Date().toISOString(),
      referrer: req.get('Referrer') || null,
      ip: req.ip,
      userAgent: req.get('User-Agent') || null,
      geo: { country: 'XX' }, // Placeholder for geo lookup
    };
    if (!clicks.has(shortcode)) {
      clicks.set(shortcode, []);
    }
    clicks.get(shortcode).push(clickData);
    record.clickCount++;
    logger.info(`Click recorded for shortcode: ${shortcode}`);
  });

  res.redirect(302, record.originalUrl);
});

// GET /shorturls/:shortcode - stats
app.get('/shorturls/:shortcode', (req, res) => {
  const { shortcode } = req.params;
  const logger = req.logger;

  if (!shortUrls.has(shortcode)) {
    logger.info(`Shortcode not found for stats: ${shortcode}`);
    return res.status(404).json({ error: 'Shortcode not found' });
  }

  const record = shortUrls.get(shortcode);

  if (!record.active) {
    logger.info(`Shortcode is deactivated: ${shortcode}`);
    return res.status(410).json({ error: 'Shortcode is deactivated' });
  }

  const clickData = clicks.get(shortcode) || [];

  res.json({
    shortcode,
    originalUrl: record.originalUrl,
    createdAt: record.createdAt,
    expiry: record.expiryAt,
    totalClicks: record.clickCount,
    clicks: clickData.map(({ timestamp, referrer, geo }) => ({
      timestamp,
      referrer,
      geo,
    })),
  });
});

// PATCH /shorturls/:shortcode/deactivate - deactivate a short URL
app.patch('/shorturls/:shortcode/deactivate', (req, res) => {
  const { shortcode } = req.params;
  const logger = req.logger;

  if (!shortUrls.has(shortcode)) {
    logger.info(`Shortcode not found for deactivation: ${shortcode}`);
    return res.status(404).json({ error: 'Shortcode not found' });
  }

  const record = shortUrls.get(shortcode);

  if (!record.active) {
    logger.info(`Shortcode already deactivated: ${shortcode}`);
    return res.status(400).json({ error: 'Shortcode already deactivated' });
  }

  record.active = false;
  logger.info(`Shortcode deactivated: ${shortcode}`);

  res.json({ message: `Shortcode ${shortcode} deactivated successfully` });
});

app.listen(PORT, () => {
  console.log(`URL Shortener backend listening on port ${PORT}`);
});
