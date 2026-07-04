/**
 * IoT Admin Console — Main entry point
 * Wires up all event handlers and initialises the app.
 */
import './style.css';

import { $ } from './utils.js';
import { initTabs, show, withLoading } from './ui.js';
import { loadState, saveState, clearLocal, syncSerials } from './state.js';
import {
  healthCheck,
  registerUser,
  login,
  refreshToken,
  me,
  whoami,
  verifyInvite,
  createInvite,
  verifyInviteFromBox,
  voidInvite,
  createGateway,
  listGateways,
  getGateway,
  patchGateway,
  deleteGateway,
  createSensor,
  getSensor,
  patchSensor,
  deleteSensor,
  relinkSensor,
  listGatewaySensors,
  createDevice,
  copyEspConstants,
  fillDefaultPayload,
  testIngest,
  testIngestV1,
  getReadingsByGateway,
  getReadingsBySensor,
  getReadingsCustom,
  initAndUploadPhoto,
  getSensorPhoto,
  putGatewayLine,
  getGatewayLine,
  copyResult,
  populateHomeGateways,
  loadHomeSensors,
} from './handlers.js';

/* ========== Error Handler ========== */
window.onerror = function (message, source, lineno, colno) {
  show({ jsError: String(message), line: lineno, column: colno, source }, 'err');
};

/* ========== Safe wrapper — shows errors in result panel ========== */
function safe(fn) {
  return async () => {
    try {
      await fn();
    } catch (e) {
      show(e.message, 'err');
    }
  };
}

/* ========== Wire up buttons ========== */
function bindAll() {
  // Settings
  $('btnSaveSettings')?.addEventListener('click', safe(() => { saveState(); show('Settings saved', 'ok'); }));
  $('btnLoadSettings')?.addEventListener('click', safe(() => { loadState(); syncSerials(false); show('Settings loaded', 'ok'); }));
  $('btnHealthCheck')?.addEventListener('click', withLoading('btnHealthCheck', safe(healthCheck)));
  $('btnClearLocal')?.addEventListener('click', safe(() => { clearLocal(); show('Local data cleared', 'ok'); }));

  // Auth
  $('btnRegister')?.addEventListener('click', withLoading('btnRegister', safe(registerUser)));
  $('btnVerifyInvite')?.addEventListener('click', withLoading('btnVerifyInvite', safe(verifyInvite)));
  $('btnLogin')?.addEventListener('click', withLoading('btnLogin', safe(login)));
  $('btnRefreshToken')?.addEventListener('click', withLoading('btnRefreshToken', safe(refreshToken)));
  $('btnMe')?.addEventListener('click', withLoading('btnMe', safe(me)));
  $('btnWhoami')?.addEventListener('click', withLoading('btnWhoami', safe(whoami)));

  // Invites
  $('btnCreateInvite')?.addEventListener('click', withLoading('btnCreateInvite', safe(createInvite)));
  $('btnVerifyInviteFromBox')?.addEventListener('click', withLoading('btnVerifyInviteFromBox', safe(verifyInviteFromBox)));
  $('btnVoidInvite')?.addEventListener('click', withLoading('btnVoidInvite', safe(voidInvite)));

  // Gateway
  $('btnCreateGateway')?.addEventListener('click', withLoading('btnCreateGateway', safe(createGateway)));
  $('btnGetGateway')?.addEventListener('click', withLoading('btnGetGateway', safe(getGateway)));
  $('btnPatchGateway')?.addEventListener('click', withLoading('btnPatchGateway', safe(patchGateway)));
  $('btnDeleteGateway')?.addEventListener('click', safe(deleteGateway));
  $('btnListGateways')?.addEventListener('click', withLoading('btnListGateways', safe(listGateways)));

  // Sensor
  $('btnCreateSensor')?.addEventListener('click', withLoading('btnCreateSensor', safe(createSensor)));
  $('btnGetSensor')?.addEventListener('click', withLoading('btnGetSensor', safe(getSensor)));
  $('btnPatchSensor')?.addEventListener('click', withLoading('btnPatchSensor', safe(patchSensor)));
  $('btnDeleteSensor')?.addEventListener('click', safe(deleteSensor));
  $('btnRelinkSensor')?.addEventListener('click', withLoading('btnRelinkSensor', safe(relinkSensor)));
  $('btnListGatewaySensors')?.addEventListener('click', withLoading('btnListGatewaySensors', safe(listGatewaySensors)));

  // Device
  $('btnCreateDevice')?.addEventListener('click', withLoading('btnCreateDevice', safe(createDevice)));
  $('btnCopyEsp')?.addEventListener('click', safe(copyEspConstants));

  // Ingest
  $('btnFillPayload')?.addEventListener('click', safe(fillDefaultPayload));
  $('btnTestIngest')?.addEventListener('click', withLoading('btnTestIngest', safe(testIngest)));
  $('btnTestIngestV1')?.addEventListener('click', withLoading('btnTestIngestV1', safe(testIngestV1)));

  // Readings
  $('btnReadByGateway')?.addEventListener('click', withLoading('btnReadByGateway', safe(getReadingsByGateway)));
  $('btnReadBySensor')?.addEventListener('click', withLoading('btnReadBySensor', safe(getReadingsBySensor)));
  $('btnReadCustom')?.addEventListener('click', withLoading('btnReadCustom', safe(getReadingsCustom)));

  // Photo / LINE
  $('btnUploadPhoto')?.addEventListener('click', withLoading('btnUploadPhoto', safe(initAndUploadPhoto)));
  $('btnGetPhoto')?.addEventListener('click', withLoading('btnGetPhoto', safe(getSensorPhoto)));
  $('btnSaveLine')?.addEventListener('click', withLoading('btnSaveLine', safe(putGatewayLine)));
  $('btnGetLine')?.addEventListener('click', withLoading('btnGetLine', safe(getGatewayLine)));

  // Result
  $('btnCopyResult')?.addEventListener('click', safe(copyResult));

  // Serial sync on change
  $('gatewaySerial')?.addEventListener('change', () => syncSerials(true));
  $('sensorSerial')?.addEventListener('change', () => syncSerials(true));

  // Home tab events
  $('homeGatewaySelect')?.addEventListener('change', safe(loadHomeSensors));
  $('btnHomeRegister')?.addEventListener('click', () => {
    document.querySelector('[data-tab="gateway"]')?.click();
  });
  document.querySelector('[data-tab="home"]')?.addEventListener('click', safe(populateHomeGateways));

  // Result Drawer Toggle
  $('btnToggleResult')?.addEventListener('click', () => {
    $('resultDrawer')?.classList.toggle('open');
  });
  $('btnCloseResult')?.addEventListener('click', () => {
    $('resultDrawer')?.classList.remove('open');
  });
  
  // Result Drawer Resizer
  const resizer = $('drawerResizer');
  const drawer = $('resultDrawer');
  let isResizing = false;

  resizer?.addEventListener('mousedown', (e) => {
    isResizing = true;
    drawer.classList.add('is-resizing');
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none'; // Prevent text selection while dragging
  });

  document.addEventListener('mousemove', (e) => {
    if (!isResizing) return;
    // Calculate new width (window width - mouse X position)
    const newWidth = window.innerWidth - e.clientX;
    // Apply min/max constraints (250px to 90vw)
    const clampedWidth = Math.max(250, Math.min(newWidth, window.innerWidth * 0.9));
    drawer.style.width = `${clampedWidth}px`;
  });

  document.addEventListener('mouseup', () => {
    if (isResizing) {
      isResizing = false;
      drawer.classList.remove('is-resizing');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }
  });
}

/* ========== Password visibility toggle ========== */
function initPasswordToggles() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-toggle-pw');
    if (!btn) return;

    const targetId = btn.dataset.target;
    const input = $(targetId);
    if (!input) return;

    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';

    const eyeIcon = btn.querySelector('.icon-eye');
    const eyeOffIcon = btn.querySelector('.icon-eye-off');
    if (eyeIcon) eyeIcon.style.display = isPassword ? 'none' : '';
    if (eyeOffIcon) eyeOffIcon.style.display = isPassword ? '' : 'none';
  });
}

/* ========== Init ========== */
function init() {
  initTabs();
  bindAll();
  initPasswordToggles();
  loadState();
  syncSerials(false);

  if (!$('ingestBody')?.value?.trim()) {
    try { fillDefaultPayload(); } catch { /* ignore if gateway serial empty */ }
  }

  console.log('IoT Admin Console loaded ✓');
}

init();
