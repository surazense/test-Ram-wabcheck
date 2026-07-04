/**
 * State management — save / load / clear from localStorage.
 */
import { $ } from './utils.js';

const STATE_KEYS = [
  'authBase',
  'accountBase',
  'ingestBase',
  'token',
  'refreshTokenField',
  'gatewaySerial',
  'gatewayName',
  'sensorSerial',
  'sensorGatewaySerial',
  'sensorName',
  'deviceGatewaySerial',
  'deviceSensorSerial',
  'deviceId',
  'deviceSecret',
  'readGatewaySerial',
  'readSensorSerial',
];

export function saveState() {
  STATE_KEYS.forEach((id) => {
    const el = $(id);
    if (el) localStorage.setItem(id, el.value);
  });
}

export function loadState() {
  STATE_KEYS.forEach((id) => {
    const v = localStorage.getItem(id);
    const el = $(id);
    if (v !== null && el) el.value = v;
  });
}

export function clearLocal() {
  localStorage.clear();
}

/**
 * Sync serial fields across all tabs when the master serial changes.
 */
export function syncSerials(override = true) {
  const gw = $('gatewaySerial')?.value?.trim() ?? '';
  const sn = $('sensorSerial')?.value?.trim() ?? '';

  const gwTargets = ['sensorGatewaySerial', 'deviceGatewaySerial', 'readGatewaySerial', 'lineGatewaySerial'];
  const snTargets = ['deviceSensorSerial', 'readSensorSerial', 'photoSensorSerial'];

  gwTargets.forEach((id) => {
    const el = $(id);
    if (el && (override || !el.value)) el.value = gw;
  });

  snTargets.forEach((id) => {
    const el = $(id);
    if (el && (override || !el.value)) el.value = sn;
  });
}

/**
 * Get a base URL from an input, trimmed and without trailing slash.
 * @param {string} id
 * @returns {string}
 */
export function base(id) {
  const v = $(id)?.value?.trim();
  if (!v) throw new Error(`Missing ${id}`);
  return v.replace(/\/$/, '');
}
