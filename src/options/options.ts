// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import { browser } from '../lib/polyfill';
import { t, setLocale } from '../shared/i18n';
import { resolveTheme } from '../shared/theme';
import {
  getSettings,
  saveSettings,
  getProviderConfig,
  saveProviderConfig,
  overrideKey,
} from '../shared/storage';
import type { Settings } from '../shared/storage';
import { PROVIDERS, listModels, getProviderMeta, resolveModelSpec } from '../providers/registry';
import { CUSTOM_MODEL_ID } from '../providers/types';
import type { ProviderId, ModelOverride, ResponseLanguage, Compression } from '../providers/types';
import type { UiLanguage } from '../shared/i18n';
import type { Theme } from '../shared/theme';
import { isSecureCustomUrl } from '../background/permissions';
import { requestOrigins } from './permission-ui';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const els = {
  provider: $<HTMLSelectElement>('provider'),
  model: $<HTMLSelectElement>('model'),
  customModelRow: $('customModelRow'),
  customModel: $<HTMLInputElement>('customModel'),
  apiKey: $<HTMLInputElement>('apiKey'),
  keyLink: $<HTMLAnchorElement>('keyLink'),
  baseUrlRow: $('baseUrlRow'),
  baseUrl: $<HTMLInputElement>('baseUrl'),
  temperature: $<HTMLInputElement>('temperature'),
  maxTokens: $<HTMLInputElement>('maxTokens'),
  effortRow: $('effortRow'),
  effort: $<HTMLSelectElement>('effort'),
  isReasoningRow: $('isReasoningRow'),
  isReasoning: $<HTMLInputElement>('isReasoning'),
  emitsReasoningRow: $('emitsReasoningRow'),
  emitsReasoning: $<HTMLInputElement>('emitsReasoning'),
  extraBodyRow: $('extraBodyRow'),
  extraBody: $<HTMLTextAreaElement>('extraBody'),
  save: $<HTMLButtonElement>('save'),
  status: $('status'),
  summaryLanguage: $<HTMLSelectElement>('summaryLanguage'),
  compression: $<HTMLSelectElement>('compression'),
  theme: $<HTMLSelectElement>('theme'),
  uiLanguage: $<HTMLSelectElement>('uiLanguage'),
  trHotkey: $<HTMLInputElement>('trHotkey'),
  trButton: $<HTMLInputElement>('trButton'),
  trMenu: $<HTMLInputElement>('trMenu'),
  editShortcut: $<HTMLButtonElement>('editShortcut'),
};

let settings: Settings;

function applyI18n(): void {
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n as Parameters<typeof t>[0];
    el.textContent = t(key);
  });
}

function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute('data-theme', resolveTheme(theme));
}

function priceLabel(input: number | null, output: number | null): string {
  if (input == null || output == null) return '';
  return ` — $${input}/$${output} ${t('op_per_1m')}`;
}

function populateProviders(): void {
  els.provider.innerHTML = '';
  for (const p of PROVIDERS) {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.label;
    els.provider.appendChild(opt);
  }
  els.provider.value = settings.activeProviderId;
}

function populateModels(providerId: ProviderId, selected: string): void {
  els.model.innerHTML = '';
  for (const mdl of listModels(providerId)) {
    const opt = document.createElement('option');
    opt.value = mdl.id;
    opt.textContent = `${mdl.label}${mdl.recommended ? ' ★' : ''}${priceLabel(mdl.priceInputPerM, mdl.priceOutputPerM)}`;
    els.model.appendChild(opt);
  }
  const custom = document.createElement('option');
  custom.value = CUSTOM_MODEL_ID;
  custom.textContent = t('op_custom_model');
  els.model.appendChild(custom);
  els.model.value = [...els.model.options].some((o) => o.value === selected)
    ? selected
    : (els.model.options[0]?.value ?? CUSTOM_MODEL_ID);
}

function currentOverride(): ModelOverride | undefined {
  return settings.overrides[overrideKey(els.provider.value as ProviderId, els.model.value)];
}

function refreshProviderUI(): void {
  const meta = getProviderMeta(els.provider.value as ProviderId);
  els.apiKey.placeholder = meta.keyHint;
  els.baseUrlRow.hidden = !meta.needsBaseUrl;
  if (meta.keyUrl) {
    els.keyLink.href = meta.keyUrl;
    els.keyLink.textContent = meta.keyUrl;
    els.keyLink.parentElement!.hidden = false;
  } else {
    els.keyLink.parentElement!.hidden = true;
  }
}

function refreshAdvancedUI(): void {
  const providerId = els.provider.value as ProviderId;
  const modelId = els.model.value;
  const isCustom = modelId === CUSTOM_MODEL_ID;
  els.customModelRow.hidden = !isCustom;
  els.isReasoningRow.hidden = !isCustom;
  els.emitsReasoningRow.hidden = !isCustom;
  els.extraBodyRow.hidden = !isCustom;

  const override = currentOverride();
  const spec = resolveModelSpec(providerId, modelId, override);
  const effortValues = spec.capabilities.reasoningEffort?.values ?? [];
  els.effortRow.hidden = effortValues.length === 0;
  els.effort.innerHTML = '';
  for (const v of effortValues) {
    const opt = document.createElement('option');
    opt.value = v;
    opt.textContent = v;
    els.effort.appendChild(opt);
  }

  els.temperature.value = override?.temperature != null ? String(override.temperature) : '';
  els.maxTokens.value = override?.maxTokens != null ? String(override.maxTokens) : '';
  if (override?.reasoningEffort) els.effort.value = override.reasoningEffort;
  else if (spec.capabilities.reasoningEffort?.default)
    els.effort.value = spec.capabilities.reasoningEffort.default;
  els.customModel.value = override?.modelId ?? '';
  els.isReasoning.checked = override?.isReasoning ?? false;
  els.emitsReasoning.checked = override?.emitsReasoningContent ?? false;
  els.extraBody.value = override?.extraBody ? JSON.stringify(override.extraBody) : '';
}

async function loadKeyFields(): Promise<void> {
  const cfg = await getProviderConfig(els.provider.value as ProviderId);
  els.apiKey.value = cfg.apiKey;
  els.baseUrl.value = cfg.baseUrl ?? '';
}

function readOverride(): ModelOverride | null {
  const isCustom = els.model.value === CUSTOM_MODEL_ID;
  const ov: ModelOverride = {};
  if (isCustom) {
    ov.modelId = els.customModel.value.trim();
    ov.isReasoning = els.isReasoning.checked;
    ov.emitsReasoningContent = els.emitsReasoning.checked;
    if (els.extraBody.value.trim()) {
      try {
        const parsed = JSON.parse(els.extraBody.value);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
        ov.extraBody = parsed as Record<string, unknown>;
      } catch {
        return null;
      }
    }
  }
  if (els.isReasoning.checked) ov.temperature = null;
  else if (els.temperature.value.trim()) ov.temperature = Number(els.temperature.value);
  if (els.maxTokens.value.trim()) ov.maxTokens = Number(els.maxTokens.value);
  if (!els.effortRow.hidden && els.effort.value) ov.reasoningEffort = els.effort.value;
  return ov;
}

function flashStatus(text: string, ok: boolean): void {
  els.status.textContent = text;
  els.status.className = ok ? 'ok' : 'err';
  setTimeout(() => {
    els.status.textContent = '';
    els.status.className = '';
  }, 2500);
}

async function onSave(): Promise<void> {
  const providerId = els.provider.value as ProviderId;
  const meta = getProviderMeta(providerId);
  const baseUrl = els.baseUrl.value.trim();

  const override = readOverride();
  if (override === null) {
    flashStatus(t('op_save_error') + ': JSON', false);
    return;
  }

  let origins = meta.origins;
  if (meta.needsBaseUrl) {
    if (!baseUrl || !isSecureCustomUrl(baseUrl)) {
      flashStatus(t('op_save_error') + ': URL (https/localhost)', false);
      return;
    }
    const u = new URL(baseUrl);
    origins = [`${u.protocol}//${u.host}/*`];
  }
  // Request host permission inside the gesture, before any await.
  const granted = await requestOrigins(origins);

  await saveProviderConfig(providerId, { apiKey: els.apiKey.value.trim(), baseUrl });
  const key = overrideKey(providerId, els.model.value);
  const overrides = { ...settings.overrides };
  if (Object.keys(override).length === 0) delete overrides[key];
  else overrides[key] = override;
  settings = await saveSettings({
    activeProviderId: providerId,
    activeModelId: els.model.value,
    overrides,
  });

  flashStatus(granted ? t('op_saved') : t('err_no_permission'), granted);
}

async function autoSaveBottom(): Promise<void> {
  settings = await saveSettings({
    responseLanguage: els.summaryLanguage.value as ResponseLanguage,
    compression: els.compression.value as Compression,
    theme: els.theme.value as Theme,
    uiLanguage: els.uiLanguage.value as UiLanguage,
    triggers: {
      hotkey: els.trHotkey.checked,
      button: els.trButton.checked,
      menu: els.trMenu.checked,
    },
  });
  setLocale(settings.uiLanguage);
  applyTheme(settings.theme);
  applyI18n();
  // Re-render selects whose option text is localized.
  populateModels(els.provider.value as ProviderId, els.model.value);
}

function wire(): void {
  els.provider.addEventListener('change', async () => {
    populateModels(els.provider.value as ProviderId, '');
    refreshProviderUI();
    await loadKeyFields();
    refreshAdvancedUI();
  });
  els.model.addEventListener('change', refreshAdvancedUI);
  els.isReasoning.addEventListener('change', refreshAdvancedUI);
  els.save.addEventListener('click', () => void onSave());

  for (const el of [els.summaryLanguage, els.compression, els.theme, els.uiLanguage]) {
    el.addEventListener('change', () => void autoSaveBottom());
  }
  for (const el of [els.trHotkey, els.trButton, els.trMenu]) {
    el.addEventListener('change', () => void autoSaveBottom());
  }
  els.editShortcut.addEventListener('click', () => {
    const isFirefox = navigator.userAgent.includes('Firefox');
    void browser.tabs.create({
      url: isFirefox ? 'about:addons' : 'chrome://extensions/shortcuts',
    });
  });
}

async function init(): Promise<void> {
  settings = await getSettings();
  setLocale(settings.uiLanguage);
  applyTheme(settings.theme);
  applyI18n();

  els.summaryLanguage.value = settings.responseLanguage;
  els.compression.value = settings.compression;
  els.theme.value = settings.theme;
  els.uiLanguage.value = settings.uiLanguage;
  els.trHotkey.checked = settings.triggers.hotkey;
  els.trButton.checked = settings.triggers.button;
  els.trMenu.checked = settings.triggers.menu;

  populateProviders();
  populateModels(settings.activeProviderId, settings.activeModelId);
  refreshProviderUI();
  await loadKeyFields();
  refreshAdvancedUI();
  wire();
}

void init();
