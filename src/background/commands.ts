// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import { browser } from '../lib/polyfill';
import { getSettings } from '../shared/storage';
import { setLocale, t } from '../shared/i18n';
import type { RuntimeMsg } from '../shared/messages';

const MENU_ID = 'sos-summarize';

function injectable(url?: string): boolean {
  return !!url && (/^https?:\/\//i.test(url) || /^file:\/\//i.test(url));
}

async function sendTrigger(tabId: number, source: 'hotkey' | 'context-menu'): Promise<void> {
  const msg: RuntimeMsg = { t: 'trigger-summarize', source };
  try {
    await browser.tabs.sendMessage(tabId, msg);
    return;
  } catch {
    /* content script not loaded yet */
  }
  try {
    await browser.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
    await browser.tabs.sendMessage(tabId, msg);
  } catch (e) {
    console.error('[sos] trigger failed', e);
  }
}

export async function rebuildContextMenu(): Promise<void> {
  const settings = await getSettings();
  setLocale(settings.uiLanguage);
  try {
    await browser.contextMenus.removeAll();
  } catch {
    /* ignore */
  }
  if (!settings.triggers.menu) return;
  try {
    browser.contextMenus.create({ id: MENU_ID, title: t('cm_summarize'), contexts: ['selection'] });
  } catch {
    /* ignore */
  }
}

export function registerCommands(): void {
  browser.commands?.onCommand.addListener(async (command) => {
    if (command !== 'summarize-selection') return;
    const settings = await getSettings();
    if (!settings.triggers.hotkey) return;
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab?.id && injectable(tab.url)) await sendTrigger(tab.id, 'hotkey');
  });

  browser.contextMenus?.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId !== MENU_ID || !tab?.id) return;
    await sendTrigger(tab.id, 'context-menu');
  });

  browser.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes.settings) void rebuildContextMenu();
  });
}
