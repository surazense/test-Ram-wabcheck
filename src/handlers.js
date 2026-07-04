/**
 * All API handler functions — wired to buttons in main.js
 */
import { $, val, numberOrUndefined, putIfDefined } from './utils.js';
import { show, toast } from './ui.js';
import { apiFetch, proxyFetch, authHeaders, hmacSha256Base64Url } from './api.js';
import { saveState, syncSerials, base } from './state.js';

/* ============ Helpers ============ */

function getToken() {
  return val('token', true);
}

function getAuthHeaders() {
  return authHeaders(getToken());
}

/* ============ Health Check ============ */

export async function healthCheck() {
  const out = {};
  try { out.auth = await apiFetch(base('authBase'), '/v1/health'); } catch (e) { out.authError = e.message; }
  try { out.account = await apiFetch(base('accountBase'), '/v1/health'); } catch (e) { out.accountError = e.message; }
  try { out.ingest = await apiFetch(base('ingestBase'), '/health'); } catch (e) { out.ingestError = e.message; }
  show(out, 'ok', 'Health Check');
}

/* ============ Auth ============ */

export async function registerUser() {
  const body = {
    email: val('regEmail'),
    password: $('regPassword').value,
    username: val('regUsername'),
    organization: val('regOrg'),
  };
  const inviteCode = val('regInvite');
  if (inviteCode) body.inviteCode = inviteCode;

  const data = await apiFetch(base('authBase'), '/v1/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const token = data.tokens?.access_token || data.access_token || '';
  const refresh = data.tokens?.refresh_token || data.refresh_token || '';
  if (token) $('token').value = token;
  if (refresh) $('refreshTokenField').value = refresh;
  saveState();
  show(data, 'ok', 'Register User');
}

export async function login() {
  const data = await apiFetch(base('authBase'), '/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: val('email'), password: $('password').value }),
  });

  const token = data.access_token || data.tokens?.access_token || '';
  const refresh = data.refresh_token || data.tokens?.refresh_token || '';
  if (token) $('token').value = token;
  if (refresh) $('refreshTokenField').value = refresh;
  saveState();
  show(data, 'ok');
  toast('Login successful!', 'ok');
}

export async function refreshToken() {
  const data = await apiFetch(base('authBase'), '/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: val('refreshTokenField') }),
  });
  if (data.access_token) $('token').value = data.access_token;
  if (data.refresh_token) $('refreshTokenField').value = data.refresh_token;
  saveState();
  show(data, 'ok');
}

export async function me() {
  const data = await apiFetch(base('authBase'), '/me', { method: 'GET', headers: getAuthHeaders() });
  show(data, 'ok');
}

export async function whoami() {
  const data = await apiFetch(base('accountBase'), '/v1/whoami', { method: 'GET', headers: getAuthHeaders() });
  show(data, 'ok');
}

/* ============ Invites ============ */

export async function verifyInvite() {
  const inviteCode = val('regInvite', true);
  const data = await apiFetch(base('authBase'), '/v1/auth/invites/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ inviteCode }),
  });
  show(data, 'ok', 'Verify Invite');
}

export async function createInvite() {
  const data = await apiFetch(base('authBase'), '/v1/auth/invites', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      org: val('inviteOrg'),
      role: val('inviteRole') || 'member',
      ttlSeconds: Number($('inviteTTL').value || 604800),
      note: val('inviteNote'),
    }),
  });
  if (data.inviteCode) $('inviteCode').value = data.inviteCode;
  show(data, 'ok');
}

export async function verifyInviteFromBox() {
  const data = await apiFetch(base('authBase'), '/v1/auth/invites/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ inviteCode: val('inviteCode') }),
  });
  show(data, 'ok');
}

export async function voidInvite() {
  const data = await apiFetch(base('authBase'), '/v1/auth/invites/void', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ inviteCode: val('inviteCode') }),
  });
  show(data, 'ok');
}

/* ============ Gateway ============ */

export async function createGateway() {
  const serial = val('gatewaySerial');
  const data = await apiFetch(base('accountBase'), '/v1/gateways', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ serial, name: val('gatewayName') }),
  });
  syncSerials(true);
  show(data, 'ok');
}

export async function listGateways() {
  const limit = encodeURIComponent($('gwLimit').value || '50');
  const startAfter = val('gwStartAfter');
  let path = `/v1/gateways?limit=${limit}`;
  if (startAfter) path += `&startAfter=${encodeURIComponent(startAfter)}`;
  const data = await apiFetch(base('accountBase'), path, { method: 'GET', headers: getAuthHeaders() });
  show(data, 'ok');
}

export async function getGateway() {
  const serial = encodeURIComponent(val('gatewaySerial'));
  const data = await apiFetch(base('accountBase'), `/v1/gateways/${serial}`, { method: 'GET', headers: getAuthHeaders() });
  show(data, 'ok');
}

export async function patchGateway() {
  const serial = encodeURIComponent(val('gatewaySerial'));
  const data = await apiFetch(base('accountBase'), `/v1/gateways/${serial}`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify({ name: val('gatewayName') }),
  });
  show(data, 'ok');
}

export async function deleteGateway() {
  if (!confirm('Delete gateway?')) return;
  const serial = encodeURIComponent(val('gatewaySerial'));
  const data = await apiFetch(base('accountBase'), `/v1/gateways/${serial}?confirm=true`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  show(data || { ok: true, deleted: true }, 'ok');
}

/* ============ Sensor ============ */

function buildSensorBody(patch = false) {
  const body = {};
  if (!patch) {
    body.serial = val('sensorSerial');
    body.gatewaySerial = val('sensorGatewaySerial');
  }

  putIfDefined(body, 'name', val('sensorName'));
  putIfDefined(body, 'LOR', numberOrUndefined('LOR'));
  putIfDefined(body, 'maxFrequency', numberOrUndefined('maxFrequency'));
  putIfDefined(body, 'odrThreshold', numberOrUndefined('odrThreshold'));
  putIfDefined(body, 'gThreshold', numberOrUndefined('gThreshold'));
  putIfDefined(body, 'vThreshold', numberOrUndefined('vThreshold'));
  putIfDefined(body, 'frequencyAlarm', numberOrUndefined('frequencyAlarm'));
  putIfDefined(body, 'horizontal', val('horizontal'));
  putIfDefined(body, 'vertical', val('vertical'));
  putIfDefined(body, 'axial', val('axial'));
  putIfDefined(body, 'note', val('sensorNote'));
  putIfDefined(body, 'gScaleN', numberOrUndefined('gScaleN'));
  putIfDefined(body, 'gScaleA', numberOrUndefined('gScaleA'));

  const ih = numberOrUndefined('intervalH');
  const im = numberOrUndefined('intervalMin');
  if (ih !== undefined && im !== undefined) body.interval = { h: ih, min: im };

  const sh = numberOrUndefined('startH');
  const sm = numberOrUndefined('startMin');
  if (sh !== undefined && sm !== undefined) body.start = { h: sh, min: sm };

  return body;
}

export async function createSensor() {
  const data = await apiFetch(base('accountBase'), '/v1/sensors', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(buildSensorBody(false)),
  });
  syncSerials(true);
  show(data, 'ok');
}

export async function getSensor() {
  const serial = encodeURIComponent(val('sensorSerial'));
  const data = await apiFetch(base('accountBase'), `/v1/sensors/${serial}`, { method: 'GET', headers: getAuthHeaders() });
  show(data, 'ok');
}

export async function patchSensor() {
  const serial = encodeURIComponent(val('sensorSerial'));
  const data = await apiFetch(base('accountBase'), `/v1/sensors/${serial}`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify(buildSensorBody(true)),
  });
  show(data, 'ok');
}

export async function deleteSensor() {
  if (!confirm('Delete sensor?')) return;
  const serial = encodeURIComponent(val('sensorSerial'));
  const data = await apiFetch(base('accountBase'), `/v1/sensors/${serial}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  show(data || { ok: true, deleted: true }, 'ok');
}

export async function relinkSensor() {
  const serial = encodeURIComponent(val('sensorSerial'));
  const data = await apiFetch(base('accountBase'), `/v1/sensors/${serial}/relink`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ newGatewaySerial: val('newGatewaySerial') }),
  });
  show(data, 'ok');
}

export async function listGatewaySensors() {
  const gw = encodeURIComponent(val('gatewaySerial'));
  const data = await apiFetch(base('accountBase'), `/v1/gateways/${gw}/sensors`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  show(data, 'ok');
}

/* ============ Device ============ */

export async function createDevice() {
  const data = await apiFetch(base('accountBase'), '/v1/devices', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      gatewaySerial: val('deviceGatewaySerial'),
      sensorSerial: val('deviceSensorSerial'),
      note: val('deviceNote'),
    }),
  });

  $('deviceId').value = data.deviceId || '';
  $('deviceSecret').value = data.secret || '';
  $('ingestDeviceId').value = data.deviceId || '';
  $('ingestSecret').value = data.secret || '';
  saveState();
  copyEspConstants();
  show({ message: 'เอา deviceId และ secret ไปใส่ ESP32', ...data }, 'ok');
}

export function copyEspConstants() {
  const deviceId = val('deviceId');
  const secret = val('deviceSecret');
  const gateway = val('deviceGatewaySerial') || val('gatewaySerial');
  const sensor = val('deviceSensorSerial') || val('sensorSerial');

  const text = `const char* DEVICE_ID = "${deviceId}";
const char* DEVICE_SECRET = "${secret}";
const char* GATEWAY_SERIAL = "${gateway}";
const char* SENSOR_SERIAL = "${sensor}";`;

  $('espConstants').value = text;
  navigator.clipboard?.writeText(text).catch(() => {});
  show({ copied: true, espConstants: text }, 'ok');
  toast('ESP Constants copied!', 'ok');
}

/* ============ Ingest ============ */

function defaultIngestBody() {
  return {
    gatewaySerial: val('gatewaySerial'),
    sensorSerial: val('sensorSerial'),
    function: 'normal',
    amplitudeH: [1.19, 2.29, 3.39, 4.49, 5.59],
    frequencyH: [10, 20, 30, 40, 50],
    rmsG_H: 2.11,
    rmsV_H: 2.12,
    amplitudeV: [1.19, 2.29, 3.39, 4.49, 5.59],
    frequencyV: [15, 25, 35, 45, 55],
    rmsG_V: 3.21,
    rmsV_V: 3.22,
    amplitudeA: [1.19, 2.29, 3.39, 4.49, 5.59],
    frequencyA: [12, 22, 32, 42, 52],
    rmsG_A: 4.31,
    rmsV_A: 4.32,
    battery: 3.95,
  };
}

export function fillDefaultPayload() {
  $('ingestBody').value = JSON.stringify(defaultIngestBody(), null, 2);
  show('Default payload filled', 'ok');
}

async function testIngestPath(path) {
  const deviceId = val('ingestDeviceId') || val('deviceId');
  const secret = val('ingestSecret') || val('deviceSecret');
  if (!deviceId) throw new Error('Missing deviceId');
  if (!secret) throw new Error('Missing deviceSecret');

  let raw = val('ingestBody');
  if (!raw) {
    fillDefaultPayload();
    raw = val('ingestBody');
  }

  const bodyObject = JSON.parse(raw);
  const minifiedBody = JSON.stringify(bodyObject);
  const ts = Date.now().toString();
  const signingString = ts + '.' + minifiedBody;
  const signature = await hmacSha256Base64Url(secret, signingString);

  const res = await proxyFetch(base('ingestBase') + path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-device-id': deviceId,
      'x-timestamp': ts,
      'x-signature': signature,
    },
    body: minifiedBody,
  });

  const text = await res.text();
  let data;
  try { data = text ? JSON.parse(text) : null; }
  catch { data = text; }

  show(
    {
      status: res.status,
      expectedSuccessStatus: 202,
      response: data,
      debug: { deviceId, timestamp: ts, body: bodyObject, signingString, signature },
    },
    res.ok ? 'ok' : 'err'
  );
}

export async function testIngest() {
  return testIngestPath('/ingest');
}

export async function testIngestV1() {
  return testIngestPath('/v1/ingest');
}

/* ============ Readings ============ */

function buildReadingsQuery(mode) {
  const params = new URLSearchParams();
  const gw = val('readGatewaySerial');
  const sn = val('readSensorSerial');
  const fn = val('readFunction');
  const start = val('readStart');
  const end = val('readEnd');

  if (mode === 'gateway' || mode === 'custom') {
    if (gw) params.set('gatewaySerial', gw);
  }
  if (mode === 'sensor' || mode === 'custom') {
    if (sn) params.set('sensorSerial', sn);
  }

  if (fn) params.set('function', fn);
  if (start) params.set('start', start);
  if (end) params.set('end', end);

  params.set('limit', $('readLimit').value || '10');
  params.set('order', $('readOrder').value || 'desc');
  return '/v1/readings?' + params.toString();
}

export async function getReadingsByGateway() {
  const data = await apiFetch(base('accountBase'), buildReadingsQuery('gateway'), { method: 'GET', headers: getAuthHeaders() });
  show(data, 'ok', 'Readings (By Gateway)');
}

export async function getReadingsBySensor() {
  const data = await apiFetch(base('accountBase'), buildReadingsQuery('sensor'), { method: 'GET', headers: getAuthHeaders() });
  show(data, 'ok', 'Readings (By Sensor)');
}

export async function getReadingsCustom() {
  const data = await apiFetch(base('accountBase'), buildReadingsQuery('custom'), { method: 'GET', headers: getAuthHeaders() });
  show(data, 'ok', 'Readings (Custom)');
}

/* ============ Photo ============ */

export async function initAndUploadPhoto() {
  const serial = encodeURIComponent(val('photoSensorSerial'));
  const file = $('photoFile').files[0];
  if (!file) throw new Error('Select image file first');

  const data = await apiFetch(base('accountBase'), `/v1/sensors/${serial}/photo/initiate`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ contentType: file.type }),
  });

  const putRes = await proxyFetch(data.uploadUrl, {
    method: data.method || 'PUT',
    headers: { 'Content-Type': file.type },
    body: file,
  });

  if (!putRes.ok) {
    const txt = await putRes.text().catch(() => '');
    throw new Error(`Upload failed HTTP ${putRes.status}: ${txt}`);
  }

  show({ uploaded: true, objectPath: data.objectPath, init: data }, 'ok');
  toast('Photo uploaded!', 'ok');
}

export async function getSensorPhoto() {
  const serial = encodeURIComponent(val('photoSensorSerial'));
  const data = await apiFetch(base('accountBase'), `/v1/sensors/${serial}/photo`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  show(data, 'ok');
  if (data.imageUrl) window.open(data.imageUrl, '_blank');
}

/* ============ LINE ============ */

export async function putGatewayLine() {
  const serial = encodeURIComponent(val('lineGatewaySerial'));
  const data = await apiFetch(base('accountBase'), `/v1/gateways/${serial}/line`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      channelId: val('lineChannelId'),
      channelSecret: val('lineChannelSecret'),
      pushTo: val('linePushTo'),
    }),
  });
  show(data, 'ok');
}

export async function getGatewayLine() {
  const serial = encodeURIComponent(val('lineGatewaySerial'));
  const data = await apiFetch(base('accountBase'), `/v1/gateways/${serial}/line`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  show(data, 'ok');
}

/* ============ HOME TAB ============ */

export async function populateHomeGateways() {
  const token = getToken();
  if (!token) return; // Not logged in yet
  
  try {
    const data = await apiFetch(base('accountBase'), `/v1/gateways?limit=100`, { method: 'GET', headers: getAuthHeaders() });
    const select = $('homeGatewaySelect');
    if (!select) return;
    
    select.innerHTML = '<option value="">-- Select Gateway --</option>';
    if (data && data.items && data.items.length > 0) {
      data.items.forEach(gw => {
        const opt = document.createElement('option');
        opt.value = gw.serial;
        opt.textContent = gw.serial + (gw.name ? ` (${gw.name})` : '');
        select.appendChild(opt);
      });
    }
  } catch (err) {
    console.error('Failed to populate gateways:', err);
  }
}

export async function loadHomeSensors() {
  const select = $('homeGatewaySelect');
  const tbody = $('homeSensorsTbody');
  if (!select || !tbody) return;
  
  const gw = select.value;
  if (!gw) {
    tbody.innerHTML = '<tr><td colspan="11" style="text-align:center;">Select Gateway to load sensors</td></tr>';
    return;
  }
  
  tbody.innerHTML = '<tr><td colspan="11" style="text-align:center;">Loading sensors...</td></tr>';
  
  try {
    const data = await apiFetch(base('accountBase'), `/v1/gateways/${encodeURIComponent(gw)}/sensors`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    
    if (data && data.items && data.items.length > 0) {
      tbody.innerHTML = '';
      data.items.forEach(sensor => {
        const tr = document.createElement('tr');
        tr.style.cursor = 'pointer';
        tr.onclick = () => openSensorModal(sensor);
        
        // S/N, Name, LOR, Max Freq, Cri Freq, Cri Velo, Interval, H-Axis, V-Axis, A-Axis, Note
        tr.innerHTML = `
          <td>${sensor.serial || '-'}</td>
          <td>${sensor.name || '-'}</td>
          <td>${sensor.LOR || '-'}</td>
          <td>${sensor.maxFrequency || '-'}</td>
          <td>${sensor.frequencyAlarm || '-'}</td>
          <td>${sensor.vThreshold || '-'}</td>
          <td>${sensor.interval ? (sensor.interval.h + 'h ' + sensor.interval.min + 'm') : '-'}</td>
          <td>${sensor.horizontal || '-'}</td>
          <td>${sensor.vertical || '-'}</td>
          <td>${sensor.axial || '-'}</td>
          <td>${sensor.note || '-'}</td>
        `;
        tbody.appendChild(tr);
      });
    } else {
      tbody.innerHTML = '<tr><td colspan="11" style="text-align:center;">No sensors found for this gateway</td></tr>';
    }
  } catch (err) {
    console.error('Failed to load sensors:', err);
    tbody.innerHTML = '<tr><td colspan="11" style="text-align:center; color:#ff6b81;">Error loading sensors</td></tr>';
  }
}

export async function openSensorModal(sensor) {
  const overlay = $('sensorModalOverlay');
  const title = $('modalSensorTitle');
  const body = $('modalBody');
  const closeBtn = $('modalCloseBtn');
  
  if (!overlay || !body) return;
  
  title.textContent = `Sensor Data: ${sensor.name || sensor.serial}`;
  body.innerHTML = 'Fetching latest reading...';
  
  // Show modal
  overlay.classList.add('show');
  
  // Close handler
  const closeModal = () => overlay.classList.remove('show');
  closeBtn.onclick = closeModal;
  overlay.onclick = (e) => { if (e.target === overlay) closeModal(); };
  
  try {
    const data = await apiFetch(base('accountBase'), `/v1/readings?sensorSerial=${encodeURIComponent(sensor.serial)}&limit=1`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    
    if (data && data.items && data.items.length > 0) {
      const r = data.items[0];
      const ts = r.timestamp?.value || r.timestamp;
      const timeStr = new Date(ts).toLocaleString();
      
      body.innerHTML = `
        <div class="reading-box">
          <div class="reading-grid">
            <div>
              <div class="reading-title">Time</div>
              <div class="reading-val">${timeStr}</div>
            </div>
            <div>
              <div class="reading-title">Battery</div>
              <div class="reading-val">${r.battery !== undefined ? r.battery + 'V' : '-'}</div>
            </div>
          </div>
        </div>
        
        <div class="reading-box">
          <div class="reading-title" style="margin-bottom:12px;">RMS Values</div>
          <div class="reading-grid">
            <div>
              <div class="reading-title">G_H</div>
              <div class="reading-val">${r.rmsG_H || '-'}</div>
            </div>
            <div>
              <div class="reading-title">V_H</div>
              <div class="reading-val">${r.rmsV_H || '-'}</div>
            </div>
            <div>
              <div class="reading-title">G_V</div>
              <div class="reading-val">${r.rmsG_V || '-'}</div>
            </div>
            <div>
              <div class="reading-title">V_V</div>
              <div class="reading-val">${r.rmsV_V || '-'}</div>
            </div>
            <div>
              <div class="reading-title">G_A</div>
              <div class="reading-val">${r.rmsG_A || '-'}</div>
            </div>
            <div>
              <div class="reading-title">V_A</div>
              <div class="reading-val">${r.rmsV_A || '-'}</div>
            </div>
          </div>
        </div>
      `;
    } else {
      body.innerHTML = '<div style="padding: 20px; text-align: center; color: var(--text-muted);">No readings found for this sensor.</div>';
    }
  } catch (err) {
    console.error('Failed to fetch reading:', err);
    body.innerHTML = '<div style="padding: 20px; text-align: center; color: #ff6b81;">Error loading data.</div>';
  }
}

/* ============ Copy Result ============ */

export async function copyResult() {
  const text = $('result').textContent;
  await navigator.clipboard?.writeText(text);
  toast('Copied to clipboard!', 'ok');
}
