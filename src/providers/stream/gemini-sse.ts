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
      promptFeedback?: { blockReason?: string };
      candidates?: {
        finishReason?: string;
        content?: { parts?: { text?: string; thought?: boolean }[] };
      }[];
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
    if (Array.isArray(parts)) {
      for (const part of parts) {
        if (typeof part.text === 'string' && part.text) {
          yield { kind: part.thought ? 'reasoning' : 'text', value: part.text };
        }
      }
    }
    const block = json.promptFeedback?.blockReason;
    if (block) throw new SosError('bad_request', `Gemini blocked the prompt: ${block}`);
    const finish = json.candidates?.[0]?.finishReason;
    if (finish && finish !== 'STOP' && finish !== 'MAX_TOKENS') {
      throw new SosError('bad_request', `Gemini stopped: ${finish}`);
    }
  }
}
