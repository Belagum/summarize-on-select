// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import { browser } from '../lib/polyfill';
import type { RuntimeMsg } from '../shared/messages';
import { migrate } from '../shared/storage';
import { registerSessions } from './summarize-session';
import { registerCommands, rebuildContextMenu } from './commands';

registerSessions();
registerCommands();

browser.runtime.onMessage.addListener((raw: unknown) => {
  const msg = raw as RuntimeMsg;
  if (msg.t === 'open-options') void browser.runtime.openOptionsPage();
});

browser.runtime.onInstalled.addListener(async () => {
  await migrate();
  await rebuildContextMenu();
});

browser.runtime.onStartup.addListener(() => {
  void rebuildContextMenu();
});

void rebuildContextMenu();
