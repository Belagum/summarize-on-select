// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import { browser } from '../lib/polyfill';
import type { RuntimeMsg } from '../shared/messages';
import { getSettings } from '../shared/storage';
import type { Settings } from '../shared/storage';
import { setLocale } from '../shared/i18n';
import { resolveTheme } from '../shared/theme';
import { getSelectionInfo, MIN_CHARS } from './selection';
import { OverlayCard } from './overlay/overlay-card';
import { FloatingButton } from './triggers/floating-button';
import { PortClient } from './port-client';
import type { StartPayload } from './port-client';

let overlay: OverlayCard | null = null;
let client: PortClient | null = null;
let session: { payload: StartPayload; rect: DOMRect | null } | null = null;
let fbtn: FloatingButton | null = null;
let buttonWired = false;

function close(): void {
  client?.disconnect();
  client = null;
  overlay?.destroy();
  overlay = null;
  session = null;
}

async function open(text: string, rect: DOMRect | null): Promise<void> {
  close();
  fbtn?.hide();
  const settings = await getSettings();
  setLocale(settings.uiLanguage);
  const dir = document.dir === 'rtl' ? 'rtl' : 'ltr';

  const card = new OverlayCard(resolveTheme(settings.theme), dir, {
    onClose: close,
    onRegenerate: () => {
      if (!session) return;
      overlay?.resetForRetry();
      client?.abort();
      client?.start(session.payload);
    },
    onOpenSettings: () => browser.runtime.sendMessage({ t: 'open-options' } as RuntimeMsg),
  });
  overlay = card;
  card.mount(rect);
  card.setSource(text);

  const payload: StartPayload = {
    providerId: settings.activeProviderId,
    modelId: settings.activeModelId,
    text,
    responseLanguage: settings.responseLanguage,
    compression: settings.compression,
  };
  session = { payload, rect };

  client = new PortClient({
    onAccepted: (label) => card.setModel(label),
    onDelta: (v) => card.appendText(v),
    onReasoning: (v) => card.appendReasoning(v),
    onDone: () => card.done(),
    onWorking: () => card.working(),
    onError: (code, message, debug) =>
      card.showError(code, message, debug, code === 'no_key' || code === 'no_permission'),
  });
  client.start(payload);
}

function trigger(): void {
  const info = getSelectionInfo();
  if (info.text.length < MIN_CHARS) return;
  void open(info.text, info.rect);
}

// ---- floating button -------------------------------------------------------

function onMouseUp(e: MouseEvent): void {
  if (overlay || !fbtn) return;
  if (fbtn.contains(e.target)) return;
  setTimeout(() => {
    if (overlay || !fbtn) return;
    const info = getSelectionInfo();
    if (info.text.length >= MIN_CHARS && info.rect) fbtn.showAt(info.rect);
    else fbtn.hide();
  }, 0);
}

function onMouseDown(e: MouseEvent): void {
  if (fbtn && !fbtn.contains(e.target)) fbtn.hide();
}

function setupButton(enabled: boolean): void {
  if (enabled && !buttonWired) {
    fbtn = new FloatingButton(() => {
      const info = getSelectionInfo();
      fbtn?.hide();
      if (info.text.length >= MIN_CHARS) void open(info.text, info.rect);
    });
    document.addEventListener('mouseup', onMouseUp, true);
    document.addEventListener('mousedown', onMouseDown, true);
    buttonWired = true;
  } else if (!enabled && buttonWired) {
    document.removeEventListener('mouseup', onMouseUp, true);
    document.removeEventListener('mousedown', onMouseDown, true);
    fbtn?.hide();
    fbtn = null;
    buttonWired = false;
  }
}

async function init(): Promise<void> {
  const settings = await getSettings();
  setLocale(settings.uiLanguage);
  setupButton(settings.triggers.button);
  browser.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync' || !changes.settings) return;
    const s = changes.settings.newValue as Settings | undefined;
    if (!s) return;
    setLocale(s.uiLanguage);
    setupButton(s.triggers?.button ?? true);
  });
}

// Guard against double-injection (static content script + on-demand executeScript).
const sosWindow = window as Window & { __sosLoaded?: boolean };
if (!sosWindow.__sosLoaded) {
  sosWindow.__sosLoaded = true;
  browser.runtime.onMessage.addListener((raw: unknown) => {
    const msg = raw as RuntimeMsg;
    if (msg.t === 'trigger-summarize') trigger();
  });
  void init();
}
