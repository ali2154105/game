// For lawful use only. Do not use for impersonation or phishing.
const path = require('path');
const fs = require('fs');
const { app, BrowserWindow, ipcMain, clipboard, shell } = require('electron');
const { createBackendService } = require('./backend');

let win;
let service;
let storePath;

function ensureStore() {
  const userData = app.getPath('userData');
  storePath = path.join(userData, 'settings.json');

  if (!fs.existsSync(storePath)) {
    fs.writeFileSync(storePath, JSON.stringify({ apiBaseUrl: '' }, null, 2));
  }
}

function readSettings() {
  try {
    return JSON.parse(fs.readFileSync(storePath, 'utf8'));
  } catch (_e) {
    return { apiBaseUrl: '' };
  }
}

function writeSettings(next) {
  fs.writeFileSync(storePath, JSON.stringify(next, null, 2));
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 860,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadFile(path.join(__dirname, 'desktop', 'index.html'));
}

function trackingSnippet(baseUrl) {
  return `<script>\n(function(){\n  const API_BASE = '${baseUrl}';\n  const KEY = 'analytics_session_id';\n  let sessionId = localStorage.getItem(KEY);\n  if (!sessionId && window.crypto?.randomUUID) {\n    sessionId = window.crypto.randomUUID();\n    localStorage.setItem(KEY, sessionId);\n  }\n\n  fetch(API_BASE + '/track', {\n    method: 'POST',\n    headers: { 'Content-Type': 'application/json' },\n    body: JSON.stringify({\n      path: location.pathname,\n      referrer: document.referrer || '',\n      sessionId: sessionId || ''\n    })\n  }).catch(() => {});\n})();\n<\/script>`;
}

function formSnippet(baseUrl) {
  return `<script>\n(function(){\n  const API_BASE = '${baseUrl}';\n  const KEY = 'analytics_session_id';\n  let sessionId = localStorage.getItem(KEY);\n  if (!sessionId && window.crypto?.randomUUID) {\n    sessionId = window.crypto.randomUUID();\n    localStorage.setItem(KEY, sessionId);\n  }\n\n  document.addEventListener('submit', async function(e){\n    const form = e.target;\n    if (!(form instanceof HTMLFormElement)) return;\n\n    const fields = Object.fromEntries(new FormData(form).entries());\n\n    await fetch(API_BASE + '/submit', {\n      method: 'POST',\n      headers: { 'Content-Type': 'application/json' },\n      body: JSON.stringify({\n        path: location.pathname,\n        sessionId: sessionId || '',\n        data: fields\n      })\n    }).catch(() => {});\n  }, true);\n})();\n<\/script>`;
}

app.whenReady().then(async () => {
  ensureStore();
  service = createBackendService({
    dataDir: path.join(app.getPath('userData'), 'data'),
    defaultPort: Number(process.env.PORT || 3010)
  });
  await service.start();
  createWindow();

  ipcMain.handle('service:status', async () => {
    return service.getStatus();
  });

  ipcMain.handle('service:start', async (_event, port) => {
    return service.start(port);
  });

  ipcMain.handle('service:stop', async () => {
    return service.stop();
  });

  ipcMain.handle('service:get-data', async (_event, params) => {
    const status = service.getStatus();
    const q = new URLSearchParams({
      range: params?.range || '24h',
      path: params?.path || '',
      ip: params?.ip || ''
    });

    const [visitsRes, submissionsRes] = await Promise.all([
      fetch(`http://127.0.0.1:${status.port}/api/visits?${q}`),
      fetch(`http://127.0.0.1:${status.port}/api/submissions?${q}`)
    ]);

    return {
      visits: await visitsRes.json(),
      submissions: await submissionsRes.json()
    };
  });

  ipcMain.handle('settings:get', async () => {
    const status = service.getStatus();
    const settings = readSettings();
    return {
      ...settings,
      fallbackLocalBaseUrl: `http://localhost:${status.port}`
    };
  });

  ipcMain.handle('settings:set-base-url', async (_event, value) => {
    const settings = readSettings();
    const next = { ...settings, apiBaseUrl: String(value || '').trim() };
    writeSettings(next);
    return next;
  });

  ipcMain.handle('snippet:tracking', async () => {
    const status = service.getStatus();
    const settings = readSettings();
    const baseUrl = settings.apiBaseUrl || `http://localhost:${status.port}`;
    const snippet = trackingSnippet(baseUrl);
    clipboard.writeText(snippet);
    return { copied: true, snippet };
  });

  ipcMain.handle('snippet:form', async () => {
    const status = service.getStatus();
    const settings = readSettings();
    const baseUrl = settings.apiBaseUrl || `http://localhost:${status.port}`;
    const snippet = formSnippet(baseUrl);
    clipboard.writeText(snippet);
    return { copied: true, snippet };
  });

  ipcMain.handle('external:open', async (_event, url) => {
    await shell.openExternal(url);
    return { ok: true };
  });
});

app.on('window-all-closed', async () => {
  if (service) {
    await service.shutdown();
  }
  app.quit();
});
