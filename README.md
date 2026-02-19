# Lawful Analytics Desktop (Electron + Express + SQLite)

> **For lawful use only.** Do not use this project for phishing, impersonation, cloning websites, password capture, or bypassing security mechanisms.

This project is a complete Windows desktop app that bundles:

1. A local analytics backend (`Express + SQLite`) for `POST /track` and `POST /submit`
2. A desktop GUI dashboard (`Electron`) for viewing visits/submissions and managing snippets/settings

## Features

- Desktop app starts local backend automatically
- Start/Stop backend from GUI, with status + active port
- SQLite database in app data folder (not in installation directory)
- Endpoints:
  - `POST /track`
  - `POST /submit`
  - `GET /api/visits?range=24h|7d|30d&path=&ip=`
  - `GET /api/submissions?range=24h|7d|30d&path=&ip=`
- Input validation + basic rate limiting
- Filters in GUI: range, path, IP
- Copy-to-clipboard snippets for tracking and form submission
- Configurable **Public API Base URL** (`http://localhost:PORT` or `https://mydomain.com`)

## Project structure

- `main.js` – Electron main process and IPC
- `preload.js` – secure renderer bridge
- `desktop/index.html` – desktop dashboard UI
- `desktop/renderer.js` – dashboard logic
- `desktop/styles.css` – dashboard styles
- `backend.js` – Express service (start/stop/getStatus)
- `db.js` – SQLite factory + table creation
- `server.js` – optional backend-only launch
- `generate.js` – inspiration-only layout generator
- `.env.example` – environment sample

## Install & run (Windows)

```bash
npm install
npm run dev
```

## Build Windows installer (.exe)

```bash
npm install
npm run dist
```

Expected output:
- `dist/Lawful Analytics Desktop-Setup-2.0.0.exe`

This is the single installer EXE (NSIS target via electron-builder).

## API payloads

### POST /track

```json
{
  "path": "/pricing",
  "referrer": "https://example.com/",
  "sessionId": "uuid"
}
```

### POST /submit

```json
{
  "path": "/contact",
  "sessionId": "uuid",
  "data": {
    "email": "person@example.com",
    "message": "hello"
  }
}
```

## Snippets

Use the app buttons:
- **Copy Tracking Snippet**
- **Copy Form Snippet**

Both snippets use your configured API base URL and send JSON only.

## Exposing backend for web use

- **Option A (recommended): Deploy backend to VPS/cloud**
  - Run backend on a hosted Linux/Windows server
  - Put it behind HTTPS (Nginx/Caddy/Load Balancer)
  - Set app Public API Base URL to `https://mydomain.com`

- **Option B (testing): Tunnel**
  - Use `ngrok` or `cloudflared` to temporarily expose local backend
  - Set app Public API Base URL to tunnel URL

- **Option C (advanced): Port forwarding**
  - Configure router/firewall/NAT forwarding
  - Use TLS reverse proxy and restrict traffic
  - Only for experienced administrators

## Privacy notice text (example)

> We collect limited analytics and form-submission metadata (page path, timestamp, referrer, user agent, IP address, and submitted fields) to operate and improve this website. We process this data lawfully and only for authorized properties. Contact us to request access or deletion where applicable.

## .env example

Copy `.env.example` to `.env` when running backend directly (`npm run backend`).

## Inspiration-only page generator

```bash
node generate.js --ref "https://example.com" --out "./similar"
```

Rules enforced in output warning:
- Inspiration only, no cloning
- No copied assets/logos/text
- No impersonation
