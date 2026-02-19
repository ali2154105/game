// For lawful use only. Do not use for impersonation or phishing.
const path = require('path');
const express = require('express');
const dotenv = require('dotenv');
const { run, all } = require('./db');

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: '256kb' }));
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || '';
}

function getDateCutoff(range) {
  const now = Date.now();
  const ranges = { '24h': 24, '7d': 24 * 7, '30d': 24 * 30 };
  const hours = ranges[range] || 24;
  return new Date(now - (hours * 60 * 60 * 1000)).toISOString();
}

function basicAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const [scheme, encoded] = authHeader.split(' ');

  if (scheme !== 'Basic' || !encoded) {
    res.set('WWW-Authenticate', 'Basic realm="Admin Dashboard"');
    return res.status(401).send('Authentication required.');
  }

  const decoded = Buffer.from(encoded, 'base64').toString('utf8');
  const sep = decoded.indexOf(':');
  const username = sep >= 0 ? decoded.slice(0, sep) : '';
  const password = sep >= 0 ? decoded.slice(sep + 1) : '';

  const expectedUser = process.env.ADMIN_USER || 'admin';
  const expectedPass = process.env.ADMIN_PASS || 'change-me';

  if (username !== expectedUser || password !== expectedPass) {
    res.set('WWW-Authenticate', 'Basic realm="Admin Dashboard"');
    return res.status(401).send('Invalid credentials.');
  }

  next();
}

app.post('/track', async (req, res) => {
  try {
    const payload = req.body || {};
    const ts = new Date().toISOString();
    const pathValue = typeof payload.path === 'string' ? payload.path : '/';
    const referrer = typeof payload.referrer === 'string' ? payload.referrer : '';
    const sessionId = typeof payload.sessionId === 'string' ? payload.sessionId : '';
    const userAgent = req.headers['user-agent'] || '';
    const ipAddress = getClientIp(req);

    await run(
      `INSERT INTO visits (ts, path, referrer, user_agent, ip, session_id) VALUES (?, ?, ?, ?, ?, ?)`,
      [ts, pathValue, referrer, userAgent, ipAddress, sessionId]
    );

    res.status(201).json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, error: 'Failed to record visit.' });
  }
});

app.post('/submit', async (req, res) => {
  try {
    const payload = req.body || {};
    const ts = new Date().toISOString();
    const pathValue = typeof payload.path === 'string' ? payload.path : '/';
    const sessionId = typeof payload.sessionId === 'string' ? payload.sessionId : '';
    const formData = payload.data && typeof payload.data === 'object' ? payload.data : {};
    const dataJson = JSON.stringify(formData);
    const userAgent = req.headers['user-agent'] || '';
    const ipAddress = getClientIp(req);

    await run(
      `INSERT INTO submissions (ts, path, data_json, user_agent, ip, session_id) VALUES (?, ?, ?, ?, ?, ?)`,
      [ts, pathValue, dataJson, userAgent, ipAddress, sessionId]
    );

    res.status(201).json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, error: 'Failed to record submission.' });
  }
});

app.get('/admin', basicAuth, (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/admin/visits', basicAuth, async (req, res) => {
  try {
    const range = typeof req.query.range === 'string' ? req.query.range : '24h';
    const pathFilter = typeof req.query.path === 'string' ? req.query.path.trim() : '';
    const ipFilter = typeof req.query.ip === 'string' ? req.query.ip.trim() : '';
    const cutoff = getDateCutoff(range);

    const rows = await all(
      `SELECT ts, path, referrer, user_agent, ip, session_id
       FROM visits
       WHERE ts >= ?
         AND (? = '' OR path LIKE '%' || ? || '%')
         AND (? = '' OR ip LIKE '%' || ? || '%')
       ORDER BY ts DESC
       LIMIT 1000`,
      [cutoff, pathFilter, pathFilter, ipFilter, ipFilter]
    );

    res.json({ ok: true, rows });
  } catch (error) {
    res.status(500).json({ ok: false, error: 'Failed to fetch visits.' });
  }
});

app.get('/admin/submissions', basicAuth, async (req, res) => {
  try {
    const range = typeof req.query.range === 'string' ? req.query.range : '24h';
    const pathFilter = typeof req.query.path === 'string' ? req.query.path.trim() : '';
    const ipFilter = typeof req.query.ip === 'string' ? req.query.ip.trim() : '';
    const cutoff = getDateCutoff(range);

    const rows = await all(
      `SELECT ts, path, data_json, user_agent, ip, session_id
       FROM submissions
       WHERE ts >= ?
         AND (? = '' OR path LIKE '%' || ? || '%')
         AND (? = '' OR ip LIKE '%' || ? || '%')
       ORDER BY ts DESC
       LIMIT 1000`,
      [cutoff, pathFilter, pathFilter, ipFilter, ipFilter]
    );

    res.json({ ok: true, rows });
  } catch (error) {
    res.status(500).json({ ok: false, error: 'Failed to fetch submissions.' });
  }
});

app.listen(PORT, () => {
  console.log(`Analytics server running on http://localhost:${PORT}`);
});
