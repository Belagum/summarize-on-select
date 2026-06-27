// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import { browser } from '../lib/polyfill';
import type { ProviderId, ProviderConfig } from '../providers/types';
import { getProviderMeta } from '../providers/registry';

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
