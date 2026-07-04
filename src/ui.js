/**
 * UI helpers — status pill, result panel, toast, tab switching.
 */
import { $ } from './utils.js';

/* ---------- Status Pill ---------- */
export function setStatus(text, kind = '') {
  const pill = $('statusPill');
  if (!pill) return;

  pill.textContent = text;
  pill.className = 'pill' + (kind === 'ok' ? ' ok' : kind === 'err' ? ' err' : '');
}

/* ---------- Result Panel ---------- */
export function show(data, kind = '', actionName = 'Result') {
  const el = $('result');
  if (el) el.textContent = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  setStatus(kind === 'err' ? 'Error' : kind === 'ok' ? 'OK' : 'Updated', kind);
  
  const titleEl = $('resultTitle');
  if (titleEl) {
    titleEl.textContent = actionName;
  }
  
  const drawer = $('resultDrawer');
  if (drawer) drawer.classList.add('open');
}

/* ---------- Toast ---------- */
let toastTimer = null;
export function toast(message, kind = '') {
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.className = 'toast show' + (kind ? ` toast-${kind}` : '');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('show');
  }, 2500);
}

/* ---------- Tab Switching ---------- */
export function initTabs() {
  const nav = $('tabNav');
  if (!nav) return;

  nav.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab');
    if (!btn || !btn.dataset.tab) return;

    // Deactivate all
    document.querySelectorAll('.section').forEach((s) => s.classList.remove('active'));
    nav.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));

    // Activate target
    const target = $(btn.dataset.tab);
    if (target) target.classList.add('active');
    btn.classList.add('active');
  });
}

/* ---------- Button Loading ---------- */
export function btnLoading(btn, loading) {
  if (!btn) return;
  if (loading) {
    btn.classList.add('loading');
    btn.disabled = true;
  } else {
    btn.classList.remove('loading');
    btn.disabled = false;
  }
}

/**
 * Wraps an async handler so the button shows a spinner while running.
 */
export function withLoading(btnId, handler) {
  return async () => {
    const btn = $(btnId);
    btnLoading(btn, true);
    try {
      await handler();
    } finally {
      btnLoading(btn, false);
    }
  };
}
