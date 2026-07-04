/**
 * API Client — generic fetch wrapper + HMAC signing for ingest.
 *
 * In dev mode every request is routed through Vite's /__proxy
 * middleware so the browser never hits a cross-origin URL,
 * which avoids CORS issues without touching the backend.
 */

/**
 * Wrapper around fetch() that routes through the dev proxy.
 * In production builds it calls the URL directly.
 */
export async function proxyFetch(url, options = {}) {
  if (import.meta.env.DEV) {
    // Same-origin request → no CORS
    return fetch('/__proxy', {
      ...options,
      headers: {
        ...options.headers,
        'x-target-url': url,
      },
    });
  }
  return fetch(url, options);
}

/**
 * Generic API call with JSON parsing and error handling.
 * @param {string} baseUrl
 * @param {string} path
 * @param {RequestInit} options
 * @returns {Promise<any>}
 */
export async function apiFetch(baseUrl, path, options = {}) {
  const url = baseUrl.replace(/\/$/, '') + path;
  const res = await proxyFetch(url, options);
  const text = await res.text();

  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${JSON.stringify(data)}`);
  }
  return data;
}

/**
 * Build Authorization header from a token string.
 * @param {string} token
 * @returns {Record<string, string>}
 */
export function authHeaders(token) {
  if (!token) throw new Error('Missing access token. Login first.');
  return { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token };
}

/**
 * HMAC-SHA256 with base64url encoding (for ingest signature).
 * Requires a secure context (https or localhost).
 */
export async function hmacSha256Base64Url(secret, message) {
  if (!window.crypto || !crypto.subtle) {
    throw new Error('crypto.subtle unavailable — serve via http://localhost or https');
  }

  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  const bytes = new Uint8Array(signature);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
