function textOrDash(value) {
  if (value === null || value === undefined || value === '') return '-';
  return String(value);
}

function truncate(value, maxLen = 90) {
  const str = textOrDash(value);
  return str.length > maxLen ? `${str.slice(0, maxLen)}…` : str;
}

async function loadTables() {
  const range = document.getElementById('range').value;
  const path = document.getElementById('pathFilter').value.trim();
  const ip = document.getElementById('ipFilter').value.trim();

  const query = new URLSearchParams({ range, path, ip }).toString();

  const [visitsRes, submissionsRes] = await Promise.all([
    fetch(`/admin/visits?${query}`),
    fetch(`/admin/submissions?${query}`)
  ]);

  const visitsData = await visitsRes.json();
  const submissionsData = await submissionsRes.json();

  const visitsBody = document.getElementById('visitsBody');
  const submissionsBody = document.getElementById('submissionsBody');
  visitsBody.innerHTML = '';
  submissionsBody.innerHTML = '';

  for (const row of visitsData.rows || []) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${textOrDash(row.ts)}</td>
      <td>${textOrDash(row.path)}</td>
      <td>${truncate(row.referrer, 70)}</td>
      <td>${textOrDash(row.ip)}</td>
      <td title="${textOrDash(row.user_agent)}">${truncate(row.user_agent, 70)}</td>
      <td>${truncate(row.session_id, 36)}</td>
    `;
    visitsBody.appendChild(tr);
  }

  for (const row of submissionsData.rows || []) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${textOrDash(row.ts)}</td>
      <td>${textOrDash(row.path)}</td>
      <td>${textOrDash(row.ip)}</td>
      <td title="${textOrDash(row.user_agent)}">${truncate(row.user_agent, 70)}</td>
      <td><pre>${textOrDash(row.data_json)}</pre></td>
    `;
    submissionsBody.appendChild(tr);
  }
}

document.getElementById('refreshBtn').addEventListener('click', () => {
  loadTables().catch((err) => console.error('Failed to load admin data', err));
});

loadTables().catch((err) => console.error('Failed to load admin data', err));
