// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import { browser } from '../lib/polyfill';
import { getSettings } from '../shared/storage';
import { setLocale, t } from '../shared/i18n';
import { resolveTheme } from '../shared/theme';

async function init(): Promise<void> {
  const settings = await getSettings();
  setLocale(settings.uiLanguage);
  document.documentElement.setAttribute('data-theme', resolveTheme(settings.theme));
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n as Parameters<typeof t>[0]);
  });

  document.getElementById('openOptions')!.addEventListener('click', () => {
    void browser.runtime.openOptionsPage();
    window.close();
  });
  document.getElementById('openShortcuts')!.addEventListener('click', () => {
    const isFirefox = navigator.userAgent.includes('Firefox');
    void browser.tabs.create({
      url: isFirefox ? 'about:addons' : 'chrome://extensions/shortcuts',
    });
    window.close();
  });
}

void init();
