// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig
//
// Parses the OpenAI Chat Completions SSE shape, shared by OpenAI, DeepSeek, Qwen,
// xAI, Mistral, OpenRouter and custom endpoints. Handles the variations:
//  - reasoning channel: delta.reasoning_content (DeepSeek/Qwen/xAI) or delta.reasoning (OpenRouter)
//  - delta.content may be a string OR an array of typed chunks (Mistral Magistral)
//  - the trailing usage chunk has choices: []

import type { NormalizedDelta } from '../types';
import { SosError, classifyHttp, extractProviderMessage } from '../../shared/errors';
import { readSSE } from './sse';

function* fromContentArray(parts: unknown[]): Generator<NormalizedDelta> {
  for (const part of parts) {
    if (!part || typeof part !== 'object') continue;
    const p = part as { type?: string; text?: string; thinking?: unknown };
    if (p.type === 'thinking') {
      const value =
        typeof p.thinking === 'string'
          ? p.thinking
          : Array.isArray(p.thinking)
            ? p.thinking
                .map((c) => (c && typeof c === 'object' ? ((c as { text?: string }).text ?? '') : ''))
                .join('')
            : '';
      if (value) yield { kind: 'reasoning', value };
    } else if (typeof p.text === 'string' && p.text) {
      yield { kind: 'text', value: p.text };
    }
  }
}

export async function* parseOpenAISSE(
  res: Response,
  signal: AbortSignal,
): AsyncIterable<NormalizedDelta> {
  for await (const { data } of readSSE(res, signal)) {
    if (!data || data === '[DONE]') {
      if (data === '[DONE]') return;
      continue;
    }
    let json: {
      error?: { code?: number; status?: number; message?: string };
      choices?: { delta?: { content?: unknown; reasoning_content?: unknown; reasoning?: unknown } }[];
    };
    try {
      json = JSON.parse(data);
    } catch {
      continue;
    }
    if (json.error) {
      // Some providers (e.g. OpenRouter) return HTTP 200 then an in-stream error.
      const status = json.error.code ?? json.error.status;
      if (typeof status === 'number') throw classifyHttp(status, JSON.stringify(json));
      throw new SosError('bad_request', extractProviderMessage(JSON.stringify(json)));
    }
    const delta = json.choices?.[0]?.delta;
    if (!delta) continue;

    const reasoning = delta.reasoning_content ?? delta.reasoning;
    if (typeof reasoning === 'string' && reasoning) {
      yield { kind: 'reasoning', value: reasoning };
    }

    const content = delta.content;
    if (typeof content === 'string' && content) {
      yield { kind: 'text', value: content };
    } else if (Array.isArray(content)) {
      yield* fromContentArray(content);
    }
  }
}
