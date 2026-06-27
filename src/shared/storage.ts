// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import { browser } from '../lib/polyfill';
import type {
  ProviderId,
  ProviderConfig,
  ResponseLanguage,
  Compression,
  ModelOverride,
} from '../providers/types';
import type { Theme } from './theme';
import type { UiLanguage } from './i18n';

export interface TriggerSettings {
  hotkey: boolean;
  button: boolean;
  menu: boolean;
}

export interface Settings {
  schemaVersion: number;
  activeProviderId: ProviderId;
  activeModelId: string;
  responseLanguage: ResponseLanguage;
  compression: Compression;
  theme: Theme;
  uiLanguage: UiLanguage;
  triggers: TriggerSettings;
  /** Keyed by `${providerId}:${modelId}`. */
  overrides: Record<string, ModelOverride>;
}

export const DEFAULT_SETTINGS: Settings = {
  schemaVersion: 2,
  activeProviderId: 'openai',
  activeModelId: 'gpt-4.1-mini',
  responseLanguage: 'auto',
  compression: 'medium',
  theme: 'auto',
  uiLanguage: 'auto',
  triggers: { hotkey: true, button: true, menu: true },
  overrides: {},
};

const SECRETS_KEY = 'providers';

export function overrideKey(providerId: ProviderId, modelId: string): string {
  return `${providerId}:${modelId}`;
}

export async function getSettings(): Promise<Settings> {
  const raw = ((await browser.storage.sync.get('settings')) as { settings?: Partial<Settings> })
    .settings;
  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    triggers: { ...DEFAULT_SETTINGS.triggers, ...raw?.triggers },
    overrides: { ...raw?.overrides },
  };
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const next = { ...(await getSettings()), ...patch };
  await browser.storage.sync.set({ settings: next });
  return next;
}

export async function getProviderConfig(id: ProviderId): Promise<ProviderConfig> {
  const all = ((await browser.storage.local.get(SECRETS_KEY)) as {
    providers?: Record<string, ProviderConfig>;
  }).providers;
  return all?.[id] ?? { apiKey: '' };
}

export async function getAllProviderConfigs(): Promise<Record<string, ProviderConfig>> {
  return (
    ((await browser.storage.local.get(SECRETS_KEY)) as {
      providers?: Record<string, ProviderConfig>;
    }).providers ?? {}
  );
}

export async function saveProviderConfig(id: ProviderId, cfg: ProviderConfig): Promise<void> {
  const all = await getAllProviderConfigs();
  all[id] = cfg;
  await browser.storage.local.set({ [SECRETS_KEY]: all });
}

/** One-time migration from the v1 flat OpenAI-only schema. */
export async function migrate(): Promise<void> {
  // Read the RAW stored object — getSettings() always defaults schemaVersion to 2,
  // which would make the v1 (no `settings` key) case look already-migrated.
  const raw = ((await browser.storage.sync.get('settings')) as { settings?: Partial<Settings> })
    .settings;
  if (raw && (raw.schemaVersion ?? 0) >= 2) return;

  const legacy = (await browser.storage.sync.get({
    openai_api_key: '',
    openai_model: '',
    response_language: 'auto',
  })) as { openai_api_key: string; openai_model: string; response_language: string };

  if (legacy.openai_api_key) {
    await saveProviderConfig('openai', { apiKey: legacy.openai_api_key });
  }
  const lang: ResponseLanguage =
    legacy.response_language === 'russian' || legacy.response_language === 'english'
      ? legacy.response_language
      : 'auto';

  await saveSettings({
    schemaVersion: 2,
    activeProviderId: 'openai',
    activeModelId: legacy.openai_model || DEFAULT_SETTINGS.activeModelId,
    responseLanguage: lang,
  });

  await browser.storage.sync
    .remove(['openai_api_key', 'openai_model', 'response_language'])
    .catch(() => {});
}
