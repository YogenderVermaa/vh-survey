/* ============================================================
   Survey Admin Console
   ============================================================ */
const API = window.SURVEY_API_BASE_URL || '';
const TOKEN_KEY = 'survey_admin_token';
const USER_KEY = 'survey_admin_user';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, children = []) => {
  const n = document.createElement(tag);
  Object.entries(props).forEach(([k, v]) => {
    if (k === 'class') n.className = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else if (v !== null && v !== undefined) n.setAttribute(k, v);
  });
  (Array.isArray(children) ? children : [children]).forEach(c => {
    if (c == null) return;
    n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  });
  return n;
};

/* ---------------- Auth state ---------------- */
const auth = {
  get token() { return localStorage.getItem(TOKEN_KEY); },
  get user() { try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; } },
  set(token, user) { localStorage.setItem(TOKEN_KEY, token); localStorage.setItem(USER_KEY, JSON.stringify(user)); },
  clear() { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); },
};

/* ---------------- API wrapper ---------------- */
async function api(path, { method = 'GET', body, auth: needAuth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (needAuth && auth.token) headers['Authorization'] = `Bearer ${auth.token}`;

  const res = await fetch(API + path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && needAuth) {
    handleSessionExpired();
    throw new Error('Unauthorized');
  }
  if (res.status === 204) return null;

  let data = null;
  const text = await res.text();
  if (text) { try { data = JSON.parse(text); } catch { data = text; } }

  if (!res.ok) {
    const msg = (data && data.message) || (typeof data === 'string' && data) || `${res.status} ${res.statusText}`;
    throw new Error(msg);
  }
  return data;
}

function handleSessionExpired() {
  auth.clear();
  showLogin();
  toast('Session expired — please sign in again.', 'error');
}

/* ---------------- Toasts ---------------- */
function toast(message, type = 'info', ms = 3200) {
  const t = el('div', { class: `toast ${type}`, text: message });
  $('toasts').appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateX(20px)'; }, ms - 250);
  setTimeout(() => t.remove(), ms);
}

/* ---------------- Confirm modal ---------------- */
function confirmDialog({ title = 'Are you sure?', text = '', okLabel = 'Delete' }) {
  return new Promise((resolve) => {
    $('confirm-title').textContent = title;
    $('confirm-text').textContent = text;
    $('confirm-ok').textContent = okLabel;
    const overlay = $('confirm-overlay');
    overlay.classList.remove('hidden');
    const done = (val) => {
      overlay.classList.add('hidden');
      $('confirm-ok').onclick = null;
      $('confirm-cancel').onclick = null;
      resolve(val);
    };
    $('confirm-ok').onclick = () => done(true);
    $('confirm-cancel').onclick = () => done(false);
    overlay.onclick = (e) => { if (e.target === overlay) done(false); };
  });
}

/* ============================================================
   Views: login <-> app
   ============================================================ */
function showLogin() {
  $('app-view').classList.add('hidden');
  $('login-view').classList.remove('hidden');
  $('login-password').value = '';
}
function showApp() {
  $('login-view').classList.add('hidden');
  $('app-view').classList.remove('hidden');
  const u = auth.user || {};
  const name = u.displayName || u.username || 'Admin';
  $('user-name').textContent = u.username || 'admin';
  $('user-avatar').textContent = (name[0] || 'A').toUpperCase();
  $('dd-name').textContent = name;
  $('dd-role').textContent = u.role || 'Admin';
}

/* ---------------- Login form ---------------- */
$('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('login-btn');
  const err = $('login-error');
  err.classList.add('hidden');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span>';
  try {
    const data = await api('/api/admin/auth/login', {
      method: 'POST',
      auth: false,
      body: { username: $('login-username').value.trim(), password: $('login-password').value },
    });
    auth.set(data.token, data.user);
    showApp();
    navigate('dashboard');
    toast(`Welcome back, ${data.user.displayName || data.user.username}!`, 'success');
  } catch (ex) {
    err.textContent = ex.message || 'Login failed';
    err.classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Sign in';
  }
});

/* ---------------- Logout / user menu ---------------- */
$('user-btn').addEventListener('click', (e) => {
  e.stopPropagation();
  $('user-dropdown').classList.toggle('hidden');
});
document.addEventListener('click', () => $('user-dropdown').classList.add('hidden'));
$('user-dropdown').addEventListener('click', (e) => e.stopPropagation());
$('logout-btn').addEventListener('click', () => {
  auth.clear();
  showLogin();
  toast('Signed out.', 'info');
});

/* ============================================================
   Routing
   ============================================================ */
const ROUTES = ['dashboard', 'submissions', 'master', 'settings'];
const TITLES = { dashboard: 'Dashboard', submissions: 'Submissions', master: 'Master Data', settings: 'Settings' };

function navigate(route) {
  if (!ROUTES.includes(route)) route = 'dashboard';
  ROUTES.forEach(r => $('route-' + r).classList.toggle('hidden', r !== route));
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.route === route));
  $('page-title').textContent = TITLES[route];
  $('app-view') && document.querySelector('.shell').classList.remove('nav-open');
  if (route === 'dashboard') loadDashboard();
  if (route === 'submissions') loadSubmissions();
  if (route === 'master') loadMaster();
  if (route === 'settings') loadSettings();
}

document.querySelectorAll('[data-route]').forEach(b =>
  b.addEventListener('click', () => navigate(b.dataset.route)));

$('sidebar-toggle').addEventListener('click', () =>
  document.querySelector('.shell').classList.toggle('nav-open'));

$('global-refresh').addEventListener('click', () => {
  const active = document.querySelector('.nav-item.active');
  navigate(active ? active.dataset.route : 'dashboard');
  toast('Refreshed', 'info', 1400);
});

/* ============================================================
   Dashboard
   ============================================================ */
function statCard({ label, value, sub, icon, tone }) {
  return el('div', { class: 'stat' }, [
    el('div', { class: `ic ${tone}`, html: icon }),
    el('div', { class: 'label', text: label }),
    el('div', { class: 'value', text: String(value) }),
    sub ? el('div', { class: 'sub', text: sub }) : null,
  ]);
}

async function loadDashboard() {
  const grid = $('stat-grid');
  grid.innerHTML = '<div class="center-load"><span class="spinner"></span> Loading…</div>';
  try {
    const [o, ts, dist] = await Promise.all([
      api('/api/admin/stats/overview'),
      api('/api/admin/stats/timeseries?days=14'),
      api('/api/admin/stats/by-district?top=7'),
    ]);

    grid.innerHTML = '';
    grid.appendChild(statCard({
      label: 'Total submissions', value: o.total, sub: `${o.households} household · ${o.villages} village`,
      tone: 'ic-blue', icon: '<svg viewBox="0 0 24 24"><path d="M3 5h18v2H3V5zm0 6h18v2H3v-2zm0 6h18v2H3v-2z"/></svg>',
    }));
    grid.appendChild(statCard({
      label: 'Today', value: o.today, sub: 'submitted today',
      tone: 'ic-green', icon: '<svg viewBox="0 0 24 24"><path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V9h14v11z"/></svg>',
    }));
    grid.appendChild(statCard({
      label: 'Last 7 days', value: o.last7Days, sub: 'recent activity',
      tone: 'ic-amber', icon: '<svg viewBox="0 0 24 24"><path d="M3 13h2v7H3v-7zm4-6h2v13H7V7zm4 3h2v10h-2V10zm4-6h2v16h-2V4zm4 9h2v7h-2v-7z"/></svg>',
    }));
    grid.appendChild(statCard({
      label: 'Districts covered', value: o.districts, sub: `${o.masterKeys} master lists`,
      tone: 'ic-purple', icon: '<svg viewBox="0 0 24 24"><path d="M12 2C8 2 5 5 5 9c0 5 7 13 7 13s7-8 7-13c0-4-3-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z"/></svg>',
    }));

    renderTimeSeries(ts);
    renderDistricts(dist);
  } catch (ex) {
    grid.innerHTML = `<div class="center-load">Failed to load dashboard: ${ex.message}</div>`;
  }
}

function renderTimeSeries(series) {
  const host = $('chart-timeseries');
  host.innerHTML = '';
  if (!series || series.length === 0) { host.innerHTML = '<div class="empty">No data yet</div>'; return; }

  const W = 640, H = 200, pad = { l: 28, r: 12, t: 12, b: 26 };
  const max = Math.max(1, ...series.map(d => Math.max(d.household, d.village)));
  const innerW = W - pad.l - pad.r, innerH = H - pad.t - pad.b;
  const x = (i) => pad.l + (series.length === 1 ? innerW / 2 : (i / (series.length - 1)) * innerW);
  const y = (v) => pad.t + innerH - (v / max) * innerH;
  const line = (key) => series.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(' ');

  const gridLines = [0, 0.5, 1].map(f => {
    const gy = pad.t + innerH - f * innerH;
    return `<line x1="${pad.l}" y1="${gy}" x2="${W - pad.r}" y2="${gy}" stroke="#eef1f6"/>
            <text x="2" y="${gy + 3}" font-size="9" fill="#8a93a6">${Math.round(f * max)}</text>`;
  }).join('');

  const ticks = series.map((d, i) => (i % Math.ceil(series.length / 7) === 0)
    ? `<text x="${x(i)}" y="${H - 8}" font-size="9" fill="#8a93a6" text-anchor="middle">${d.date.slice(5)}</text>` : '').join('');

  const dots = (key, color) => series.map((d, i) =>
    `<circle cx="${x(i)}" cy="${y(d[key])}" r="2.5" fill="${color}"/>`).join('');

  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" preserveAspectRatio="xMidYMid meet">
    ${gridLines}
    <path d="${line('household')}" fill="none" stroke="#2f6bff" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="${line('village')}" fill="none" stroke="#13b884" stroke-width="2.5" stroke-linejoin="round"/>
    ${dots('household', '#2f6bff')}${dots('village', '#13b884')}
    ${ticks}
  </svg>`;
}

function renderDistricts(data) {
  const host = $('chart-district');
  host.innerHTML = '';
  if (!data || data.length === 0) { host.innerHTML = '<div class="empty">No district data yet</div>'; return; }
  const max = Math.max(1, ...data.map(d => d.count));
  data.forEach(d => {
    host.appendChild(el('div', { class: 'bar-row' }, [
      el('div', { class: 'name', text: d.district || '(blank)' }),
      el('div', { class: 'bar-track' }, [el('div', { class: 'bar-fill', style: `width:${(d.count / max) * 100}%` })]),
      el('div', { class: 'count', text: String(d.count) }),
    ]));
  });
}

/* ============================================================
   Submissions
   ============================================================ */
const subState = { type: 'household', page: 0, pageSize: 25, search: '', total: 0, rows: [] };
let searchTimer = null;

const HH_COLUMNS = [
  { key: 'surveyDate', label: 'Date' },
  { key: 'respondentName', label: 'Respondent' },
  { key: 'headName', label: 'Head' },
  { key: 'village', label: 'Village' },
  { key: 'district', label: 'District' },
  { key: 'contact', label: 'Contact' },
  { key: 'filledBy', label: 'Filled by' },
];
const VV_COLUMNS = [
  { key: 'surveyDate', label: 'Date' },
  { key: 'villageName', label: 'Village' },
  { key: 'gramPanchayat', label: 'Gram Panchayat' },
  { key: 'district', label: 'District' },
  { key: 'block', label: 'Block' },
  { key: 'contactNumber', label: 'Contact' },
  { key: 'filledBy', label: 'Filled by' },
];

document.querySelectorAll('#type-seg .seg-btn').forEach(b =>
  b.addEventListener('click', () => {
    document.querySelectorAll('#type-seg .seg-btn').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    subState.type = b.dataset.type;
    subState.page = 0;
    loadSubmissions();
  }));

$('sub-search').addEventListener('input', (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { subState.search = e.target.value.trim(); subState.page = 0; loadSubmissions(); }, 300);
});
$('page-size').addEventListener('change', (e) => { subState.pageSize = parseInt(e.target.value, 10); subState.page = 0; loadSubmissions(); });
$('prev').addEventListener('click', () => { if (subState.page > 0) { subState.page--; loadSubmissions(); } });
$('next').addEventListener('click', () => {
  if ((subState.page + 1) * subState.pageSize < subState.total) { subState.page++; loadSubmissions(); }
});
$('export-csv').addEventListener('click', exportCsv);

function fmtDate(v) {
  if (!v) return '';
  const d = new Date(v);
  if (isNaN(d)) return v;
  return d.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function fmtDay(v) {
  if (!v) return '';
  const d = new Date(v);
  return isNaN(d) ? v : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function normalizeRow(row) {
  const normalized = { ...row };
  Object.keys(row || {}).forEach(key => {
    const camelKey = key.charAt(0).toLowerCase() + key.slice(1);
    if (!(camelKey in normalized)) normalized[camelKey] = row[key];
  });
  return normalized;
}

async function loadSubmissions() {
  const tbody = $('sub-table').querySelector('tbody');
  const thead = $('sub-table').querySelector('thead');
  const cols = subState.type === 'household' ? HH_COLUMNS : VV_COLUMNS;

  thead.innerHTML = '';
  const hr = el('tr', {}, [
    ...cols.map(c => el('th', { text: c.label })),
    el('th', { text: 'Submitted' }),
    el('th', { text: 'Actions' }),
  ]);
  thead.appendChild(hr);
  tbody.innerHTML = `<tr><td colspan="${cols.length + 2}" class="center-load"><span class="spinner"></span> Loading…</td></tr>`;

  try {
    const skip = subState.page * subState.pageSize;
    const q = `skip=${skip}&take=${subState.pageSize}&search=${encodeURIComponent(subState.search)}`;
    const data = await api(`/api/admin/${subState.type}s?${q}`);
    subState.total = data.total;
    subState.rows = (data.rows || []).map(normalizeRow);
    renderSubRows(cols);
  } catch (ex) {
    tbody.innerHTML = `<tr><td colspan="${cols.length + 2}" class="empty">Failed to load: ${ex.message}</td></tr>`;
  }
}

function renderSubRows(cols) {
  const tbody = $('sub-table').querySelector('tbody');
  tbody.innerHTML = '';

  if (!subState.rows.length) {
    tbody.innerHTML = `<tr><td colspan="${cols.length + 2}" class="empty">
      <svg viewBox="0 0 24 24"><path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z"/></svg>
      <div>No submissions found${subState.search ? ' for "' + subState.search + '"' : ''}.</div></td></tr>`;
    updateSubFooter();
    return;
  }

  subState.rows.forEach(r => {
    const tr = el('tr', {}, [
      ...cols.map(c => {
        const v = r[c.key];
        const text = c.key === 'surveyDate' ? fmtDay(v) : (v == null ? '' : String(v));
        return el('td', { text, title: text });
      }),
      el('td', { text: fmtDate(r.submittedAtUtc), title: fmtDate(r.submittedAtUtc) }),
      el('td', { class: 'row-actions-cell' }, [
        el('button', { class: 'link-btn', text: 'View', onclick: () => openDetail(r) }),
        el('button', { class: 'link-btn danger', text: 'Delete', onclick: () => deleteSub(r) }),
      ]),
    ]);
    tbody.appendChild(tr);
  });
  updateSubFooter();
}

function updateSubFooter() {
  const { page, pageSize, total } = subState;
  const from = total === 0 ? 0 : page * pageSize + 1;
  const to = Math.min(total, (page + 1) * pageSize);
  $('sub-summary').textContent = `Showing ${from}–${to} of ${total}`;
  $('page-info').textContent = `Page ${page + 1} of ${Math.max(1, Math.ceil(total / pageSize))}`;
  $('prev').disabled = page === 0;
  $('next').disabled = to >= total;
}

async function deleteSub(row) {
  const label = row.respondentName || row.villageName || row.id;
  const ok = await confirmDialog({
    title: 'Delete submission?',
    text: `This will permanently delete the submission for "${label}". This cannot be undone.`,
  });
  if (!ok) return;
  try {
    await api(`/api/admin/${subState.type}s/${row.id}`, { method: 'DELETE' });
    toast('Submission deleted.', 'success');
    if (subState.rows.length === 1 && subState.page > 0) subState.page--;
    loadSubmissions();
  } catch (ex) {
    toast('Delete failed: ' + ex.message, 'error');
  }
}

/* ---------------- Detail drawer ---------------- */
function openDetail(row) {
  const isHH = subState.type === 'household';
  $('drawer-title').textContent = isHH ? 'Household submission' : 'Village submission';
  const body = $('drawer-body');
  body.innerHTML = '';

  const meta = isHH
    ? { 'Respondent': row.respondentName, 'Head of family': row.headName, 'Contact': row.contact,
        'Village': row.village, 'Gram Panchayat': row.gramPanchayat, 'Block': row.block,
        'District': row.district, 'State': row.state, 'Survey date': fmtDay(row.surveyDate),
        'Filled by': row.filledBy }
    : { 'Village': row.villageName, 'Village ID': row.villageId, 'Contact': row.contactNumber,
        'Gram Panchayat': row.gramPanchayat, 'Block': row.block, 'District': row.district,
        'State': row.state, 'Survey date': fmtDay(row.surveyDate), 'Filled by': row.filledBy };

  const kv = el('dl', { class: 'kv' });
  Object.entries(meta).forEach(([k, v]) => {
    kv.appendChild(el('dt', { text: k }));
    kv.appendChild(el('dd', { text: v == null || v === '' ? '—' : String(v) }));
  });
  body.appendChild(el('div', { class: 'detail-group' }, [el('h4', { text: 'Overview' }), kv]));

  body.appendChild(el('div', { class: 'detail-group' }, [
    el('h4', { text: 'Metadata' }),
    (() => {
      const m = el('dl', { class: 'kv' });
      [['ID', row.id], ['Submitted', fmtDate(row.submittedAtUtc)]].forEach(([k, v]) => {
        m.appendChild(el('dt', { text: k })); m.appendChild(el('dd', { text: String(v) }));
      });
      return m;
    })(),
  ]));

  let payload = {};
  try { payload = JSON.parse(row.payloadJson || '{}'); } catch { payload = { raw: row.payloadJson }; }
  body.appendChild(el('div', { class: 'detail-group' }, [
    el('h4', { text: `Full response (${Object.keys(payload).length} fields)` }),
    el('pre', { class: 'payload-pre', text: JSON.stringify(payload, null, 2) }),
  ]));

  $('drawer').classList.remove('hidden');
  $('drawer-overlay').classList.remove('hidden');
}
function closeDrawer() { $('drawer').classList.add('hidden'); $('drawer-overlay').classList.add('hidden'); }
$('drawer-close').addEventListener('click', closeDrawer);
$('drawer-overlay').addEventListener('click', closeDrawer);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });

/* ---------------- CSV export ---------------- */
function exportCsv() {
  if (!subState.rows.length) { toast('Nothing to export on this page.', 'info'); return; }
  const cols = subState.type === 'household' ? HH_COLUMNS : VV_COLUMNS;
  const headers = [...cols.map(c => c.label), 'Submitted', 'Id'];
  const esc = (v) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.join(',')];
  subState.rows.forEach(r => {
    const cells = cols.map(c => esc(c.key === 'surveyDate' ? fmtDay(r[c.key]) : r[c.key]));
    cells.push(esc(fmtDate(r.submittedAtUtc)), esc(r.id));
    lines.push(cells.join(','));
  });
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a = el('a', { href: URL.createObjectURL(blob), download: `${subState.type}-submissions-page${subState.page + 1}.csv` });
  document.body.appendChild(a); a.click(); a.remove();
  toast(`Exported ${subState.rows.length} rows.`, 'success');
}

/* ============================================================
   Master data
   ============================================================ */
const SUGGESTED_MASTER = {
  "village": ["Village A", "Village B", "Village C"],
  "gram-panchayat": ["GP 1", "GP 2", "GP 3"],
  "block": ["Block 1", "Block 2"],
  "district": ["District X", "District Y"],
  "state": ["State One", "State Two"],
  "relationship": ["Self (Head)", "Spouse", "Son / Daughter", "Father / Mother", "Other Relative"],
  "category": ["Gen", "SC", "ST", "OBC"],
  "poverty-status": ["APL", "BPL"],
  "house-type": ["Kutcha", "Semi Pucca", "Pucca", "Homeless"],
  "toilet-facility": ["Private", "Community", "Open Defecation"],
  "drainage": ["Covered", "Open", "None"],
  "waste-collection": ["Door Step", "Common Point", "No Collection"],
  "compost": ["Individual", "Group", "None"],
  "biogas": ["Individual", "Group", "Community", "None"],
  "lighting-source": ["Electricity", "Solar", "Kerosene", "Other"],
  "occupation-codes": ["01-Farming", "02-Sharecropping", "06-Skilled Wage", "12-Trade"],
  "education-codes": ["01-Not Literate", "03-Class 5", "08-Graduate", "09-PG/Professional"]
};

function populateSuggestions() {
  const sel = $('master-suggest');
  sel.innerHTML = '<option value="">— choose a suggestion —</option>';
  Object.keys(SUGGESTED_MASTER).forEach(k => sel.appendChild(el('option', { value: k, text: k })));
}
$('master-suggest').addEventListener('change', () => {
  const k = $('master-suggest').value;
  if (!k) { $('master-key').value = ''; $('master-values').value = ''; return; }
  $('master-key').value = k;
  $('master-values').value = JSON.stringify(SUGGESTED_MASTER[k] || [], null, 2);
});

async function loadMaster() {
  const wrap = $('master-list');
  wrap.innerHTML = '<div class="center-load"><span class="spinner"></span> Loading…</div>';
  try {
    const data = await api('/api/admin/master');
    wrap.innerHTML = '';
    if (!data.length) { wrap.innerHTML = '<div class="empty">No master lists yet. Add one above.</div>'; return; }
    data.forEach(item => {
      const values = item.values || [];
      wrap.appendChild(el('div', { class: 'master-item' }, [
        el('div', { class: 'master-item-head' }, [
          el('strong', { text: item.key }),
          el('span', { class: 'count-badge', text: `${values.length} value${values.length === 1 ? '' : 's'}` }),
        ]),
        el('div', { class: 'master-chips' },
          values.slice(0, 24).map(v => el('span', { class: 'chip', text: String(v) }))
            .concat(values.length > 24 ? [el('span', { class: 'chip', text: `+${values.length - 24} more` })] : [])),
        el('div', { class: 'master-item-foot' }, [
          el('button', { class: 'btn btn-sm', text: 'Edit', onclick: () => editMaster(item) }),
          el('button', { class: 'btn btn-sm btn-danger', text: 'Delete', onclick: () => deleteMaster(item.key) }),
        ]),
      ]));
    });
  } catch (ex) {
    wrap.innerHTML = `<div class="empty">Failed to load: ${ex.message}</div>`;
  }
}

function editMaster(item) {
  $('master-key').value = item.key;
  $('master-values').value = JSON.stringify(item.values || [], null, 2);
  $('master-suggest').value = '';
  navigate('master');
  $('master-key').scrollIntoView({ behavior: 'smooth', block: 'center' });
  toast(`Editing "${item.key}" — change values and Save.`, 'info');
}

async function deleteMaster(key) {
  const ok = await confirmDialog({ title: 'Delete master list?', text: `Delete the "${key}" list and all its values?` });
  if (!ok) return;
  try {
    await api('/api/admin/master/' + encodeURIComponent(key), { method: 'DELETE' });
    toast('Master list deleted.', 'success');
    loadMaster();
  } catch (ex) { toast('Delete failed: ' + ex.message, 'error'); }
}

$('save-master').addEventListener('click', async () => {
  const key = $('master-key').value.trim();
  if (!key) { toast('Enter a master key (or pick a suggestion).', 'error'); return; }
  let values;
  try {
    values = JSON.parse($('master-values').value || '[]');
    if (!Array.isArray(values)) throw new Error('not array');
  } catch { toast('Values must be a valid JSON array, e.g. ["A","B"].', 'error'); return; }

  try {
    await api('/api/admin/master', { method: 'POST', body: { key, values } });
    $('master-key').value = ''; $('master-values').value = ''; $('master-suggest').value = '';
    toast(`Saved "${key}".`, 'success');
    loadMaster();
  } catch (ex) { toast('Save failed: ' + ex.message, 'error'); }
});
$('reload-master').addEventListener('click', loadMaster);

/* ============================================================
   Settings
   ============================================================ */
async function loadSettings() {
  try {
    const me = await api('/api/admin/auth/me');
    $('set-username').textContent = me.username;
    $('set-display').textContent = me.displayName;
    $('set-role').textContent = me.role;
    $('set-last').textContent = me.lastLoginUtc ? fmtDate(me.lastLoginUtc) : '—';
  } catch { /* 401 handled in api() */ }
}

$('pw-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const cur = $('pw-current').value, nw = $('pw-new').value, cf = $('pw-confirm').value;
  if (nw !== cf) { toast('New passwords do not match.', 'error'); return; }
  if (nw.length < 6) { toast('New password must be at least 6 characters.', 'error'); return; }
  try {
    await api('/api/admin/auth/change-password', { method: 'POST', body: { currentPassword: cur, newPassword: nw } });
    $('pw-form').reset();
    toast('Password updated successfully.', 'success');
  } catch (ex) { toast(ex.message, 'error'); }
});

/* ============================================================
   Boot
   ============================================================ */
async function boot() {
  populateSuggestions();
  if (!auth.token) { showLogin(); return; }
  // Validate the saved token before showing the app.
  try {
    const me = await api('/api/admin/auth/me');
    auth.set(auth.token, { username: me.username, displayName: me.displayName, role: me.role, lastLoginUtc: me.lastLoginUtc });
    showApp();
    navigate('dashboard');
  } catch {
    auth.clear();
    showLogin();
  }
}
boot();
