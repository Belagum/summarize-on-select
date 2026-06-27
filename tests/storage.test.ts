// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import { describe, it, expect, vi, beforeEach } from 'vitest';

const h = vi.hoisted(() => ({
  sync: {} as Record<string, unknown>,
  local: {} as Record<string, unknown>,
}));

vi.mock('../src/lib/polyfill', () => {
  const makeArea = (store: Record<string, unknown>) => ({
    get: async (keys: unknown) => {
      if (typeof keys === 'string') return { [keys]: store[keys] };
      if (Array.isArray(keys)) {
        const r: Record<string, unknown> = {};
        for (const k of keys) r[k] = store[k];
        return r;
      }
      if (keys && typeof keys === 'object') {
        const r: Record<string, unknown> = {};
        for (const [k, d] of Object.entries(keys as Record<string, unknown>)) {
          r[k] = k in store ? store[k] : d;
        }
        return r;
      }
      return { ...store };
    },
    set: async (obj: Record<string, unknown>) => {
      Object.assign(store, obj);
    },
    remove: async (keys: string | string[]) => {
      for (const k of ([] as string[]).concat(keys)) delete store[k];
    },
  });
  return {
    browser: {
      storage: { sync: makeArea(h.sync), local: makeArea(h.local) },
      i18n: { getUILanguage: () => 'en' },
    },
  };
});

import { migrate, getSettings, getProviderConfig } from '../src/shared/storage';

beforeEach(() => {
  for (const k of Object.keys(h.sync)) delete h.sync[k];
  for (const k of Object.keys(h.local)) delete h.local[k];
});

describe('v1 -> v2 migration', () => {
  it('moves the legacy OpenAI key, model and language into the new schema', async () => {
    h.sync.openai_api_key = 'sk-1';
    h.sync.openai_model = 'gpt-4o';
    h.sync.response_language = 'russian';

    await migrate();

    expect((await getProviderConfig('openai')).apiKey).toBe('sk-1');
    const s = await getSettings();
    expect(s.activeProviderId).toBe('openai');
    expect(s.activeModelId).toBe('gpt-4o');
    expect(s.responseLanguage).toBe('russian');
    expect(s.schemaVersion).toBe(2);
  });

  it('does not re-run once already migrated', async () => {
    h.sync.settings = { schemaVersion: 2 };
    h.sync.openai_api_key = 'sk-should-not-import';

    await migrate();

    expect((await getProviderConfig('openai')).apiKey).toBe('');
  });
});
