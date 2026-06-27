// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig
//
// Keeps the MV3 service worker alive during streaming: an in-flight fetch does NOT
// reset the idle timer, and reasoning models can be silent for tens of seconds.

import { browser } from '../lib/polyfill';
import type { Runtime } from 'webextension-polyfill';

let alarmSeq = 0;

export function startKeepalive(port: Runtime.Port): () => void {
  const ping = setInterval(() => {
    try {
      port.postMessage({ t: 'pong' });
    } catch {
      /* port closed */
    }
  }, 20000);

  const name = `sos-keepalive-${++alarmSeq}`;
  const noop = (a: { name: string }) => void a;
  try {
    browser.alarms.create(name, { periodInMinutes: 0.5 });
    browser.alarms.onAlarm.addListener(noop);
  } catch {
    /* alarms unavailable */
  }

  return () => {
    clearInterval(ping);
    try {
      browser.alarms.onAlarm.removeListener(noop);
      browser.alarms.clear(name);
    } catch {
      /* ignore */
    }
  };
}
