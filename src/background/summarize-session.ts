// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import { browser } from '../lib/polyfill';
import type { Runtime } from 'webextension-polyfill';
import { PORT_NAME } from '../shared/messages';
import type { ClientMsg, ServerMsg, StartMsg } from '../shared/messages';
import { getSettings, getProviderConfig, overrideKey } from '../shared/storage';
import { resolveModelSpec } from '../providers/registry';
import { getAdapter } from '../providers/adapters';
import { buildPrompts } from '../shared/prompt';
import { SosError, classifyHttp, normalizeError } from '../shared/errors';
import { createLogger, getLogText, envHeader } from '../shared/debuglog';
import { startKeepalive } from './keepalive';
import { originsFor, hasPermission, isSecureCustomUrl } from './permissions';

const log = createLogger('bg');

export function registerSessions(): void {
  browser.runtime.onConnect.addListener((port: Runtime.Port) => {
    if (port.name !== PORT_NAME) return;

    let current: AbortController | null = null;
    let activeReqId = '';
    let stopKeepalive: (() => void) | null = null;

    const post = (msg: ServerMsg) => {
      try {
        port.postMessage(msg);
      } catch {
        /* port closed */
      }
    };

    port.onMessage.addListener((raw) => {
      const msg = raw as ClientMsg;
      if (msg.t === 'ping') post({ t: 'pong' });
      else if (msg.t === 'abort') {
        if (msg.reqId === activeReqId) current?.abort();
      } else if (msg.t === 'start') void run(msg);
    });

    port.onDisconnect.addListener(() => {
      current?.abort();
      stopKeepalive?.();
    });

    async function run(msg: StartMsg): Promise<void> {
      current?.abort();
      const ac = new AbortController();
      current = ac;
      activeReqId = msg.reqId;
      stopKeepalive?.();
      stopKeepalive = startKeepalive(port);

      try {
        const settings = await getSettings();
        const override = settings.overrides[overrideKey(msg.providerId, msg.modelId)];
        const spec = resolveModelSpec(msg.providerId, msg.modelId, override);
        if (!spec.id) throw new SosError('bad_request', 'No model selected.');

        const cfg = await getProviderConfig(msg.providerId);
        if (!cfg.apiKey) throw new SosError('no_key');
        if (msg.providerId === 'custom') {
          if (!cfg.baseUrl?.trim()) {
            throw new SosError('bad_request', 'Set a base URL for the custom provider in settings.');
          }
          if (!isSecureCustomUrl(cfg.baseUrl)) {
            throw new SosError('bad_request', 'Use https (or http on localhost) for the custom endpoint.');
          }
        }
        if (!(await hasPermission(originsFor(msg.providerId, cfg)))) {
          throw new SosError('no_permission');
        }

        const { system, user } = buildPrompts({
          text: msg.text,
          compression: msg.compression,
          responseLanguage: msg.responseLanguage,
        });
        const caps = spec.capabilities;
        const adapter = getAdapter(msg.providerId);
        const built = adapter.buildRequest(
          {
            system,
            user,
            temperature:
              override?.temperature !== undefined ? (override.temperature ?? undefined) : 0.3,
            maxTokens: override?.maxTokens ?? caps.defaultMaxTokens,
            reasoningEffort: override?.reasoningEffort ?? caps.reasoningEffort?.default,
          },
          spec,
          cfg,
        );
        log(`request ${msg.providerId}/${spec.id}`, built.url);

        const res = await fetch(built.url, {
          method: 'POST',
          headers: built.headers,
          body: JSON.stringify(built.body),
          signal: ac.signal,
        });
        log(`status ${res.status}`);
        if (!res.ok) {
          const text = await res.text().catch(() => '');
          throw classifyHttp(res.status, text);
        }

        post({ t: 'accepted', reqId: msg.reqId, modelLabel: spec.label });
        let gotAny = false;
        for await (const d of adapter.parseStream(res, spec, ac.signal)) {
          if (ac.signal.aborted) return;
          gotAny = true;
          post({ t: d.kind === 'reasoning' ? 'reasoning' : 'delta', reqId: msg.reqId, value: d.value });
        }
        if (ac.signal.aborted) return;
        if (!gotAny) throw new SosError('empty');
        post({ t: 'done', reqId: msg.reqId });
        log('done');
      } catch (e) {
        if (ac.signal.aborted) return;
        const { code, message } = normalizeError(e);
        log(`error ${code}`, message);
        post({
          t: 'error',
          reqId: msg.reqId,
          code,
          message,
          debug: `${envHeader()}\n\n${getLogText()}`,
        });
      } finally {
        if (current === ac) {
          stopKeepalive?.();
          stopKeepalive = null;
          current = null;
        }
      }
    }
  });
}
