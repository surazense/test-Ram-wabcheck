/**
 * DOM Utilities
 */

/** Shortcut for getElementById */
export const $ = (id) => document.getElementById(id);

/**
 * Get trimmed value of an input, or throw if required and empty.
 * @param {string} id  element id
 * @param {boolean} required  throw if empty?
 * @returns {string}
 */
export function val(id, required = false) {
  const v = $(id)?.value?.trim() ?? '';
  if (required && !v) throw new Error(`Missing field: ${id}`);
  return v;
}

/**
 * Parse number from an input, return undefined if empty / NaN.
 */
export function numberOrUndefined(id) {
  const v = $(id)?.value?.trim();
  if (v === '' || v == null) return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Set key on obj only if value is non-null/undefined/empty.
 */
export function putIfDefined(obj, key, value) {
  if (value !== undefined && value !== null && value !== '') obj[key] = value;
}
