// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig
//
// In-memory ring buffer of diagnostic lines, copyable by the user on error.
// API keys are never logged; redact() is a safety net regardless.

import { browser } from '../lib/polyfill';

const MAX = 300;
const buffer: string[] = [];

function stamp(): string {
  return new Date().toISOString().slice(11, 23);
}

export function redact(s: string): string {
  return s
    .replace(/(Bearer\s+)[\w.-]+/gi, '$1***')
    .replace(/(sk-[A-Za-z0-9]{2})[\w-]+/g, '$1***')
    .replace(/([?&](?:key|api_key)=)[^&\s"']+/gi, '$1***')
    .replace(
      /("?(?:api[_-]?key|x-api-key|x-goog-api-key|authorization)"?\s*[:=]\s*"?)[^"\s,}]+/gi,
      '$1***',
    );
}

export type Logger = (msg: string, data?: unknown) => void;

export function createLogger(scope: string): Logger {
  return (msg, data) => {
    let line = `${stamp()} [${scope}] ${msg}`;
    if (data !== undefined) {
      let extra: string;
      try {
        extra = typeof data === 'string' ? data : JSON.stringify(data);
      } catch {
        extra = '[unserializable]';
      }
      line += ` ${extra}`;
    }
    buffer.push(redact(line));
    if (buffer.length > MAX) buffer.shift();
  };
}

export function getLogText(): string {
  return buffer.join('\n');
}

export function envHeader(): string {
  let version = '?';
  try {
    version = browser.runtime.getManifest().version ?? '?';
  } catch {
    /* not in extension context */
  }
  const ua = globalThis.navigator?.userAgent ?? 'unknown';
  return `Summarize On Select v${version}\nUA: ${ua}\nTime: ${new Date().toISOString()}`;
}
