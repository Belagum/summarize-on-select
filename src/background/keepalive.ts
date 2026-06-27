// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig
//
// Keeps the MV3 service worker alive during streaming: an in-flight fetch does NOT
// reset the idle timer, but port message traffic does. A 20s ping (< the ~30s idle
// limit) covers the silent pre-first-token window of reasoning models.

import type { Runtime } from 'webextension-polyfill';

export function startKeepalive(port: Runtime.Port): () => void {
  const ping = setInterval(() => {
    try {
      port.postMessage({ t: 'pong' });
    } catch {
      /* port closed */
    }
  }, 20000);
  return () => clearInterval(ping);
}
