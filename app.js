const $ = s => document.querySelector(s);
let requests = [];
let lang = 'en';
let gpsWatchId = null;
let gpsRequestId = null;
let lastGpsSentAt = 0;

const labels = {
  en: {
    empty: 'No requests yet. Submit a demo request first.',
    hospitalEmpty: 'No requests waiting for hospital review.',
    controlEmpty: 'No hospital-verified requests waiting for control-centre review.',
    approved: 'Approved (demo)', rejected: 'Rejected',
    pending: 'Awaiting hospital verification',
    verified: 'Hospital verified · Awaiting control-centre decision',
    submitted: 'Request submitted. Save this ID to track its status:'
  },
  kn: {
    empty: 'ಇನ್ನೂ ವಿನಂತಿಗಳಿಲ್ಲ. ಮೊದಲು ಮಾದರಿ ವಿನಂತಿ ಸಲ್ಲಿಸಿ.',
    hospitalEmpty: 'ಆಸ್ಪತ್ರೆ ಪರಿಶೀಲನೆಗಾಗಿ ಕಾಯುತ್ತಿರುವ ವಿನಂತಿಗಳಿಲ್ಲ.',
    controlEmpty: 'ನಿಯಂತ್ರಣ ಕೇಂದ್ರದ ಪರಿಶೀಲನೆಗಾಗಿ ಕಾಯುತ್ತಿರುವ ವಿನಂತಿಗಳಿಲ್ಲ.',
    approved: 'ಅನುಮೋದಿಸಲಾಗಿದೆ (ಮಾದರಿ)', rejected: 'ತಿರಸ್ಕರಿಸಲಾಗಿದೆ',
    pending: 'ಆಸ್ಪತ್ರೆ ಪರಿಶೀಲನೆ ಬಾಕಿ',
    verified: 'ಆಸ್ಪತ್ರೆ ಪರಿಶೀಲಿಸಿದೆ · ನಿಯಂತ್ರಣ ಕೇಂದ್ರದ ನಿರ್ಧಾರ ಬಾಕಿ',
    submitted: 'ವಿನಂತಿ ಸಲ್ಲಿಸಲಾಗಿದೆ. ಸ್ಥಿತಿ ಪರಿಶೀಲಿಸಲು ಈ ಐಡಿಯನ್ನು ಉಳಿಸಿ:'
  }
};

async function api(method = 'GET', body) {
  const response = await fetch('/api/requests', {
    method,
    headers: { 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}

async function refresh() {
  try {
    const data = await api();
    requests = data.requests || [];
    render();
    $('#serviceMessage').textContent = 'Connected to shared demo backend.';
  } catch (e) {
    $('#serviceMessage').textContent = 'Backend connection error: ' + e.message;
  }
}

function statusText(s) {
  return s === 'approved' ? labels[lang].approved :
    s === 'rejected' ? labels[lang].rejected :
    s === 'verified' ? labels[lang].verified : labels[lang].pending;
}
function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function mapMarkup(gps) {
  if (!gps || !Number.isFinite(gps.latitude) || !Number.isFinite(gps.longitude)) {
    return '<p class="muted">No live demo location is being shared for this request.</p>';
  }
  const lat = gps.latitude, lon = gps.longitude;
  const delta = 0.008;
  const bbox = `${lon-delta},${lat-delta},${lon+delta},${lat+delta}`;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${encodeURIComponent(lat+','+lon)}`;
  return `<div class="gps-map-wrap"><iframe class="gps-map" title="Shared demo GPS location" loading="lazy" src="${src}"></iframe><p class="muted">Last update: ${new Date(gps.updated).toLocaleTimeString()} · <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}">Open map</a></p></div>`;
}
function card(r, actions = '', showMap = false) {
  return `<article class="request-card"><div class="card-top"><div><div class="card-title">${esc(r.id)} · ${esc(r.driver)}</div><div class="card-meta">${new Date(r.created).toLocaleString()}</div></div><span class="status ${esc(r.status)}">${statusText(r.status)}</span></div><div class="card-details"><span>🚘 ${esc(r.vehicle)}</span><span>🏥 ${esc(r.hospital)}</span><span>📍 ${esc(r.location)}</span></div><div class="card-details"><span>Reason: ${esc(r.reason || 'Demo request')}</span></div>${showMap && r.gps ? mapMarkup(r.gps) : ''}${actions}</article>`;
}
function render() {
  $('#activeCount').textContent = requests.length;
  $('#hospitalQueue').innerHTML = requests.filter(r => r.status === 'pending').map(r =>
    card(r, `<div class="card-actions"><button class="btn btn-small btn-approve" data-action="verify" data-id="${esc(r.id)}">Verify at hospital</button><button class="btn btn-small btn-reject" data-action="reject" data-id="${esc(r.id)}">Reject</button></div>`)).join('') || `<div class="empty">${labels[lang].hospitalEmpty}</div>`;
  $('#controlQueue').innerHTML = requests.filter(r => r.status === 'verified').map(r =>
    card(r, `<div class="card-actions"><button class="btn btn-small btn-approve" data-action="approve" data-id="${esc(r.id)}">Approve demo priority</button><button class="btn btn-small btn-reject" data-action="reject" data-id="${esc(r.id)}">Reject</button></div>`)).join('') || `<div class="empty">${labels[lang].controlEmpty}</div>`;
  $('#allRequests').innerHTML = requests.slice().reverse().map(r => card(r)).join('') || `<div class="empty">${labels[lang].empty}</div>`;
}

document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.tab,.panel').forEach(x => x.classList.remove('active'));
  b.classList.add('active');
  $('#' + b.dataset.tab).classList.add('active');
}));
$('#requestForm').addEventListener('submit', async e => {
  e.preventDefault();
  const r = {
    id: 'SJ-' + Math.floor(100000 + Math.random() * 900000),
    driver: $('#driverName').value.trim(), vehicle: $('#vehicleNo').value.trim(),
    type: $('#requestType').value, hospital: $('#hospitalName').value.trim(),
    location: $('#location').value.trim(), reason: $('#reason').value.trim()
  };
  try {
    const data = await api('POST', r);
    $('#formMessage').innerHTML = `${labels[lang].submitted} <strong>${esc(data.request.id)}</strong>`;
    $('#trackId').value = data.request.id;
    $('#gpsControls').hidden = false;
    $('#gpsMessage').textContent = 'Location sharing is off. Start it only if you want to share this device location for the demo.';
    e.target.reset();
    await refresh();
  } catch (err) { $('#formMessage').textContent = err.message; }
});
$('#fillDemo').addEventListener('click', () => {
  $('#driverName').value = 'Demo Driver'; $('#vehicleNo').value = 'DEMO-001';
  $('#hospitalName').value = 'Demo General Hospital';
  $('#location').value = 'College Main Gate, Hubballi';
  $('#reason').value = 'Fictional emergency transport request';
});

function stopGpsLocal() {
  if (gpsWatchId !== null) navigator.geolocation.clearWatch(gpsWatchId);
  gpsWatchId = null; gpsRequestId = null; lastGpsSentAt = 0;
}
$('#startGps').addEventListener('click', () => {
  const id = $('#trackId').value.trim().toUpperCase();
  if (!id) { $('#gpsMessage').textContent = 'Submit a demo request first.'; return; }
  if (!navigator.geolocation) { $('#gpsMessage').textContent = 'GPS location is not supported by this browser.'; return; }
  gpsRequestId = id;
  $('#gpsMessage').textContent = 'Waiting for location permission…';
  gpsWatchId = navigator.geolocation.watchPosition(async pos => {
    const now = Date.now();
    if (now - lastGpsSentAt < 20000) return;
    lastGpsSentAt = now;
    try {
      await api('PATCH', { id: gpsRequestId, action: 'location',
        latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      $('#gpsMessage').textContent = 'Location sharing is ON for ' + gpsRequestId + '. Updates are sent about every 20 seconds.';
      await refresh();
    } catch (err) { $('#gpsMessage').textContent = 'Could not update location: ' + err.message; }
  }, err => {
    $('#gpsMessage').textContent = 'Location unavailable: ' + err.message;
    stopGpsLocal();
  }, { enableHighAccuracy: false, maximumAge: 15000, timeout: 20000 });
});
$('#stopGps').addEventListener('click', async () => {
  const id = gpsRequestId || $('#trackId').value.trim().toUpperCase();
  stopGpsLocal();
  if (id) {
    try { await api('PATCH', { id, action: 'stopLocation' }); await refresh(); }
    catch (err) { $('#gpsMessage').textContent = 'Stopped on this phone; server update failed: ' + err.message; return; }
  }
  $('#gpsMessage').textContent = 'Location sharing stopped.';
});

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  b.disabled = true;
  const status = { verify: 'verified', approve: 'approved', reject: 'rejected' }[b.dataset.action];
  try { await api('PATCH', { id: b.dataset.id, status }); await refresh(); }
  catch (err) { alert(err.message); b.disabled = false; }
});
$('#trackBtn').addEventListener('click', async () => {
  await refresh();
  const id = $('#trackId').value.trim().toUpperCase(), r = requests.find(x => x.id === id);
  $('#trackResult').innerHTML = r ?
    card(r, '', true) + `<div class="timeline"><span class="done">Request submitted</span><span class="${['verified','approved'].includes(r.status) ? 'done' : ''}">Hospital review</span><span class="${['approved','rejected'].includes(r.status) ? 'done' : ''}">Control-centre decision</span></div>` :
    '<div class="empty">No demo request found with that ID.</div>';
});
$('#langBtn').addEventListener('click', () => {
  lang = lang === 'en' ? 'kn' : 'en';
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-en]').forEach(el => el.textContent = el.dataset[lang]);
  $('#langBtn').textContent = lang === 'en' ? 'ಕನ್ನಡ' : 'English';
  render();
});

// Poll less often, and pause background polling when the tab is hidden.
refresh();
setInterval(() => { if (!document.hidden) refresh(); }, 20000);
