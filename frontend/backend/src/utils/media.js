import path from 'node:path';
import env from '../config/env.js';

/**
 * Returns a stable protected media path for files stored by the RMS upload
 * pipeline. Legacy /uploads and duplicated /v1 URLs are normalized without
 * modifying the stored file itself.
 */
export function protectedMediaPath(value) {
  if (value === undefined || value === null) return '';
  const raw = String(value).trim();
  if (!raw || raw.startsWith('blob:') || raw.startsWith('data:')) return '';

  let pathname = raw;
  try {
    if (/^https?:\/\//i.test(raw)) pathname = new URL(raw).pathname;
  } catch {
    pathname = raw;
  }

  pathname = pathname.replace(/\\/g, '/');
  const marker = pathname.match(/\/(?:files|uploads)\/((?:purchase_order|user|qa|rework)\/)?([^/?#]+)$/i);
  if (marker) {
    const folder = marker[1] ? marker[1].replace(/\/$/, '') + '/' : '';
    return `${env.api.prefix.replace(/\/+$/, '')}/files/${folder.split('/').filter(Boolean).map(encodeURIComponent).join('/')}${folder ? '/' : ''}${encodeURIComponent(path.basename(decodeURIComponent(marker[2])))}`;
  }

  if (!/^https?:\/\//i.test(raw) && !pathname.startsWith('/')) {
    return `${env.api.prefix.replace(/\/+$/, '')}/files/${encodeURIComponent(path.basename(pathname))}`;
  }

  // Preserve intentionally external URLs. Browser blob/data URLs were
  // handled above because they must never be persisted as profile media.
  return raw;
}

export function storedFilename(value) {
  const normalized = protectedMediaPath(value);
  if (!normalized) return '';
  const match = normalized.match(/\/files\/(?:purchase_order|user|qa|rework\/)?([^/?#]+)$/i);
  return match?.[1] ? path.basename(decodeURIComponent(match[1])) : '';
}

export function protectedMediaUrl(value, req) {
  const relative = protectedMediaPath(value);
  if (!relative) return '';
  if (/^https?:\/\//i.test(relative)) return relative;
  const origin = `${req.protocol}://${req.get('host')}`;
  return `${origin}${relative}`;
}
