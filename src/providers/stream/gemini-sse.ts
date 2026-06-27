// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import type { NormalizedDelta } from '../types';
import { SosError, extractProviderMessage } from '../../shared/errors';
import { readSSE } from './sse';

export async function* parseGeminiSSE(
  res: Response,
  signal: AbortSignal,
): AsyncIterable<NormalizedDelta> {
  for await (const { data } of readSSE(res, signal)) {
    if (!data) continue;
    let json: {
      error?: unknown;
      candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
    };
    try {
      json = JSON.parse(data);
    } catch {
      continue;
    }
    if (json.error) {
      throw new SosError('bad_request', extractProviderMessage(JSON.stringify(json)));
    }
    const parts = json.candidates?.[0]?.content?.parts;
    if (!Array.isArray(parts)) continue;
    for (const part of parts) {
      if (typeof part.text === 'string' && part.text) {
        yield { kind: part.thought ? 'reasoning' : 'text', value: part.text };
      }
    }
  }
}
