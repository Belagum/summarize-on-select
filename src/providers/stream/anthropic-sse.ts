// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import type { NormalizedDelta } from '../types';
import { SosError } from '../../shared/errors';
import { readSSE } from './sse';

export async function* parseAnthropicSSE(
  res: Response,
  signal: AbortSignal,
): AsyncIterable<NormalizedDelta> {
  for await (const { event, data } of readSSE(res, signal)) {
    if (!data) continue;
    let json: {
      type?: string;
      delta?: { type?: string; text?: string; thinking?: string };
      error?: { message?: string };
    };
    try {
      json = JSON.parse(data);
    } catch {
      continue;
    }
    const type = json.type ?? event;
    if (type === 'content_block_delta') {
      const d = json.delta;
      if (d?.type === 'text_delta' && d.text) yield { kind: 'text', value: d.text };
      else if (d?.type === 'thinking_delta' && d.thinking)
        yield { kind: 'reasoning', value: d.thinking };
    } else if (type === 'message_stop') {
      return;
    } else if (type === 'error') {
      throw new SosError('bad_request', json.error?.message ?? 'Provider error.');
    }
  }
}
