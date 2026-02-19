// For lawful use only. Do not use for impersonation or phishing.
const express = require('express');
const rateLimit = require('express-rate-limit');
const { createDatabase } = require('./db');

function getDateCutoff(range) {
  const now = Date.now();
  const ranges = { '24h': 24, '7d': 24 * 7, '30d': 24 * 30 };
  const hours = ranges[range] || 24;
  return new Date(now - hours * 60 * 60 * 1000).toISOString();
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || '';
}

function sanitizePath(input) {
  if (typeof input !== 'string') return '/';
  const value = input.trim().slice(0, 500);
  return value || '/';
}

function sanitizeSessionId(input) {
  if (typeof input !== 'string') return '';
  return input.trim().slice(0, 128);
}

function buildFilterQuery(table, range, pathFilter, ipFilter) {
  const cutoff = getDateCutoff(range);
  const pathValue = typeof pathFilter === 'string' ? pathFilter.trim().slice(0, 255) : '';
  const ipValue = typeof ipFilter === 'string' ? ipFilter.trim().slice(0, 64) : '';

  const columnSet = table === 'visits'
    ? 'ts, path, referrer, user_agent, ip, session_id'
    : 'ts, path, data_json, user_agent, ip, session_id';

  return {
    sql: `SELECT ${columnSet}
          FROM ${table}
          WHERE ts >= ?
            AND (? = '' OR path LIKE '%' || ? || '%')
            AND (? = '' OR ip LIKE '%' || ? || '%')
          ORDER BY ts DESC
          LIMIT 2000`,
    params: [cutoff, pathValue, pathValue, ipValue, ipValue]
  };
}

function createBackendService({ dataDir, defaultPort = 3010 }) {
  const db = createDatabase(dataDir);
  const app = express();
  app.set('trust proxy', true);

  app.use(express.json({ limit: '256kb' }));

  const writeLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { ok: false, error: 'Rate limit exceeded. Please try again later.' }
  });

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/track', writeLimiter, async (req, res) => {
    try {
      const body = req.body || {};
      const ts = new Date().toISOString();
      const pathValue = sanitizePath(body.path);
      const referrer = typeof body.referrer === 'string' ? body.referrer.trim().slice(0, 2000) : '';
      const sessionId = sanitizeSessionId(body.sessionId);
      const userAgent = String(req.headers['user-agent'] || '').slice(0, 1000);
      const ip = getClientIp(req).slice(0, 64);

      await db.run(
        `INSERT INTO visits (ts, path, referrer, user_agent, ip, session_id) VALUES (?, ?, ?, ?, ?, ?)`,
        [ts, pathValue, referrer, userAgent, ip, sessionId]
      );

      res.status(201).json({ ok: true });
    } catch (error) {
      res.status(500).json({ ok: false, error: 'Failed to record visit.' });
    }
  });

  app.post('/submit', writeLimiter, async (req, res) => {
    try {
      const body = req.body || {};
      const ts = new Date().toISOString();
      const pathValue = sanitizePath(body.path);
      const sessionId = sanitizeSessionId(body.sessionId);
      const data = body.data && typeof body.data === 'object' && !Array.isArray(body.data) ? body.data : {};
      const dataJson = JSON.stringify(data).slice(0, 50000);
      const userAgent = String(req.headers['user-agent'] || '').slice(0, 1000);
      const ip = getClientIp(req).slice(0, 64);

      await db.run(
        `INSERT INTO submissions (ts, path, data_json, user_agent, ip, session_id) VALUES (?, ?, ?, ?, ?, ?)`,
        [ts, pathValue, dataJson, userAgent, ip, sessionId]
      );

      res.status(201).json({ ok: true });
    } catch (error) {
      res.status(500).json({ ok: false, error: 'Failed to record submission.' });
    }
  });

  app.get('/api/visits', async (req, res) => {
    try {
      const { range = '24h', path = '', ip = '' } = req.query;
      const query = buildFilterQuery('visits', range, path, ip);
      const rows = await db.all(query.sql, query.params);
      res.json({ ok: true, rows });
    } catch (error) {
      res.status(500).json({ ok: false, error: 'Failed to fetch visits.' });
    }
  });

  app.get('/api/submissions', async (req, res) => {
    try {
      const { range = '24h', path = '', ip = '' } = req.query;
      const query = buildFilterQuery('submissions', range, path, ip);
      const rows = await db.all(query.sql, query.params);
      res.json({ ok: true, rows });
    } catch (error) {
      res.status(500).json({ ok: false, error: 'Failed to fetch submissions.' });
    }
  });

  let server;
  let currentPort = Number(defaultPort);

  async function start(port = defaultPort) {
    if (server) {
      return { port: currentPort, running: true, dbPath: db.dbPath };
    }

    currentPort = Number(port) || defaultPort;
    await new Promise((resolve, reject) => {
      server = app.listen(currentPort, '127.0.0.1', () => resolve());
      server.on('error', reject);
    });

    return { port: currentPort, running: true, dbPath: db.dbPath };
  }

  async function stop() {
    if (!server) {
      return { port: currentPort, running: false, dbPath: db.dbPath };
    }

    await new Promise((resolve, reject) => {
      server.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    server = null;
    return { port: currentPort, running: false, dbPath: db.dbPath };
  }

  async function shutdown() {
    await stop();
    await db.close();
  }

  function getStatus() {
    return { port: currentPort, running: Boolean(server), dbPath: db.dbPath };
  }

  return { start, stop, shutdown, getStatus };
}

module.exports = { createBackendService };
