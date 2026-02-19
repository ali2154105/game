# Legal & Safe Website Analytics + Form Capture (Node.js + Express + SQLite)

> **For lawful use only. Do not use for impersonation or phishing.**

This project provides a small analytics server for your own website (or a website you have explicit permission to instrument).
It tracks page visits and form submissions, then exposes protected admin routes with filterable tables.

## Features

- `POST /track` to log page visits.
- `POST /submit` to log JSON form submissions.
- SQLite database with automatic table creation.
- Protected admin dashboard:
  - `GET /admin`
  - `GET /admin/visits`
  - `GET /admin/submissions`
- Basic Auth using credentials from `.env`.
- Date and query filters (24h / 7d / 30d, path, IP).
- Optional layout inspiration generator (`generate.js`) that creates original content only.

## Project Structure

- `server.js`
- `db.js`
- `generate.js`
- `public/admin.html`
- `public/admin.js`
- `public/styles.css`
- `package.json`
- `.env.example`
- `README.md`
- `windows-run.cmd`

## Build a Windows `.exe`

If you want an executable on Windows, build one with `pkg`:

```bash
npm install
npm run build:exe
```

Output:

- `dist/analytics-server.exe`

Run it on Windows:

```bash
.\dist\analytics-server.exe
```

> Note: keep `.env` next to the `.exe` so admin credentials and port settings are loaded.

## Privacy Notice (Generic)

We collect limited technical data (such as page paths, referrer, browser user agent, IP address,
and a pseudonymous session identifier) to understand site usage and improve service quality.
Form submissions are stored only when users send them.
Data should be retained only as long as needed, protected appropriately, and processed according to applicable law.

## Setup (Windows-friendly)

1. Open terminal in project folder.
2. Copy `.env.example` to `.env` and set secure credentials.
3. Install dependencies:

```bash
npm install
```

4. Start server (Node runtime):

```bash
npm start
```

Or run via Windows helper script:

```bat
windows-run.cmd
```

Server runs on `http://localhost:3000` by default.

## API

### `POST /track`

Request JSON fields:

- `path` (`location.pathname`)
- `referrer` (`document.referrer`)
- `sessionId` (UUID in browser localStorage)

Server stores:

- timestamp (server time)
- path
- referrer
- userAgent
- ipAddress
- sessionId

### `POST /submit`

Request JSON fields:

- `path`
- `sessionId`
- `data` (object of submitted form fields)

Server stores:

- timestamp
- path
- data_json (stringified object)
- userAgent
- ipAddress
- sessionId

## Frontend Snippets

### 1) Page visit tracking snippet (`/track`)

```html
<script>
  (function () {
    const key = 'analytics_session_id';
    let sid = localStorage.getItem(key);
    if (!sid) {
      sid = crypto.randomUUID();
      localStorage.setItem(key, sid);
    }

    fetch('/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        path: location.pathname,
        referrer: document.referrer || '',
        sessionId: sid
      })
    });
  })();
</script>
```

### 2) Form submission snippet (`/submit`)

```html
<form id="contactForm">
  <input name="name" required />
  <input name="email" type="email" required />
  <button type="submit">Send</button>
</form>

<script>
  const form = document.getElementById('contactForm');
  const key = 'analytics_session_id';

  function getSessionId() {
    let sid = localStorage.getItem(key);
    if (!sid) {
      sid = crypto.randomUUID();
      localStorage.setItem(key, sid);
    }
    return sid;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(form).entries());

    await fetch('/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        path: location.pathname,
        sessionId: getSessionId(),
        data: fields
      })
    });

    form.reset();
  });
</script>
```

## Generator (Inspiration Only)

Generate an original landing page inspired by section structure only:

```bash
node generate.js --ref "https://example.com" --out "./similar"
```

Output files:

- `similar/index.html`
- `similar/styles.css`
- `similar/app.js`

### Generator safety constraints

- Does **not** clone HTML/CSS/JS/assets verbatim.
- Does **not** download or reuse images, logos, fonts, or text.
- Produces placeholder content and generic layout.
- Includes warning text:
  - "For inspiration and lawful use only. Do not impersonate other sites."
