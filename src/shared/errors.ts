// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import type { ErrorCode } from './messages';

export class SosError extends Error {
  code: ErrorCode;
  constructor(code: ErrorCode, message?: string) {
    super(message ?? code);
    this.code = code;
    this.name = 'SosError';
  }
}

/** Try to pull a human-readable message out of a provider error body. */
export function extractProviderMessage(bodyText: string): string {
  try {
    const json = JSON.parse(bodyText);
    const msg =
      json?.error?.message ??
      json?.error?.message?.toString?.() ??
      json?.message ??
      (typeof json?.error === 'string' ? json.error : undefined);
    if (typeof msg === 'string' && msg.trim()) return msg.trim();
  } catch {
    /* not JSON */
  }
  return bodyText.slice(0, 300).trim();
}

/** Map an HTTP error response to a typed SosError. */
export function classifyHttp(status: number, bodyText: string): SosError {
  const detail = extractProviderMessage(bodyText);
  if (status === 401 || status === 403) {
    return new SosError('auth', detail || 'Invalid or missing API key.');
  }
  if (status === 429) {
    return new SosError('rate_limit', detail || 'Rate limit or quota exceeded.');
  }
  if (status >= 500) {
    return new SosError('network', detail || `Provider error (HTTP ${status}).`);
  }
  // 400 / 404 / 413 etc.
  return new SosError('bad_request', detail || `Bad request (HTTP ${status}).`);
}

/** Normalize any thrown value into a transmittable {code, message}. */
export function normalizeError(e: unknown): { code: ErrorCode; message: string } {
  if (e instanceof SosError) return { code: e.code, message: e.message };
  if (e instanceof DOMException && e.name === 'AbortError') {
    return { code: 'aborted', message: 'Aborted.' };
  }
  if (e instanceof TypeError && /fetch|network|load failed/i.test(e.message)) {
    // fetch() throws TypeError on network/CORS failure (but NOT for parse-stage bugs).
    return { code: 'cors_blocked', message: e.message };
  }
  const message = e instanceof Error ? e.message : String(e);
  return { code: 'unknown', message: message || 'Unknown error.' };
}
