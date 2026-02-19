const state = {
  range: '24h',
  path: '',
  ip: ''
};

function esc(text) {
  return String(text || '').replace(/[&<>"']/g, (s) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]));
}

function truncate(text, max = 64) {
  const value = String(text || '');
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

function toPrettyJson(value) {
  try {
    return JSON.stringify(JSON.parse(value || '{}'), null, 2);
  } catch (_e) {
    return value || '{}';
  }
}

function renderVisits(rows) {
  const table = document.getElementById('visitsTable');
  const head = `<tr><th>Timestamp</th><th>Path</th><th>Referrer</th><th>IP</th><th>User Agent</th><th>Session ID</th></tr>`;
  const body = rows.map((r) => `<tr>
    <td>${esc(r.ts)}</td>
    <td>${esc(r.path)}</td>
    <td>${esc(r.referrer)}</td>
    <td>${esc(r.ip)}</td>
    <td title="${esc(r.user_agent)}">${esc(truncate(r.user_agent, 70))}</td>
    <td>${esc(r.session_id)}</td>
  </tr>`).join('');
  table.innerHTML = head + body;
}

function renderSubmissions(rows) {
  const table = document.getElementById('submissionsTable');
  const head = `<tr><th>Timestamp</th><th>Path</th><th>IP</th><th>User Agent</th><th>Data JSON</th></tr>`;
  const body = rows.map((r) => `<tr>
    <td>${esc(r.ts)}</td>
    <td>${esc(r.path)}</td>
    <td>${esc(r.ip)}</td>
    <td title="${esc(r.user_agent)}">${esc(truncate(r.user_agent, 70))}</td>
    <td><pre>${esc(toPrettyJson(r.data_json))}</pre></td>
  </tr>`).join('');
  table.innerHTML = head + body;
}

async function refresh() {
  const data = await window.desktopApi.getData(state);
  renderVisits(data.visits.rows || []);
  renderSubmissions(data.submissions.rows || []);
}

async function refreshStatus() {
  const status = await window.desktopApi.getStatus();
  document.getElementById('statusPill').textContent = `Status: ${status.running ? 'Running' : 'Stopped'} on ${status.port}`;
  document.getElementById('portInput').value = status.port;
}

async function initSettings() {
  const settings = await window.desktopApi.getSettings();
  document.getElementById('baseUrlInput').value = settings.apiBaseUrl || settings.fallbackLocalBaseUrl;
}

function attachEvents() {
  document.getElementById('startBtn').addEventListener('click', async () => {
    const port = Number(document.getElementById('portInput').value || 3010);
    await window.desktopApi.startServer(port);
    await refreshStatus();
    await refresh();
  });

  document.getElementById('stopBtn').addEventListener('click', async () => {
    await window.desktopApi.stopServer();
    await refreshStatus();
  });

  document.getElementById('saveSettingsBtn').addEventListener('click', async () => {
    const value = document.getElementById('baseUrlInput').value;
    await window.desktopApi.setBaseUrl(value);
  });

  document.getElementById('copyTrackBtn').addEventListener('click', async () => {
    await window.desktopApi.copyTrackingSnippet();
  });

  document.getElementById('copySubmitBtn').addEventListener('click', async () => {
    await window.desktopApi.copyFormSnippet();
  });

  document.getElementById('applyFiltersBtn').addEventListener('click', async () => {
    state.range = document.getElementById('rangeInput').value;
    state.path = document.getElementById('pathInput').value;
    state.ip = document.getElementById('ipInput').value;
    await refresh();
  });

}

(async function bootstrap() {
  attachEvents();
  await initSettings();
  await refreshStatus();
  await refresh();
})();
