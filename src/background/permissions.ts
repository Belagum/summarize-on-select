// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import { browser } from '../lib/polyfill';
import type { ProviderId, ProviderConfig } from '../providers/types';
import { getProviderMeta } from '../providers/registry';

export function isLoopback(host: string): boolean {
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.localhost')
  );
}

/** A custom endpoint must be https, or http only on loopback. */
export function isSecureCustomUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || (u.protocol === 'http:' && isLoopback(u.hostname));
  } catch {
    return false;
  }
}

export function originsFor(providerId: ProviderId, cfg: ProviderConfig): string[] {
  if (providerId === 'custom') {
    const base = cfg.baseUrl?.trim();
    if (!base) return [];
    try {
      const u = new URL(base);
      return [`${u.protocol}//${u.host}/*`];
    } catch {
      return [];
    }
  }
  return getProviderMeta(providerId).origins;
}

export async function hasPermission(origins: string[]): Promise<boolean> {
  if (origins.length === 0) return true;
  try {
    return await browser.permissions.contains({ origins });
  } catch {
    return false;
  }
}
