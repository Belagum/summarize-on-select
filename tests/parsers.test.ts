// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import { describe, it, expect } from 'vitest';
import { parseOpenAISSE } from '../src/providers/stream/openai-sse';
import { parseAnthropicSSE } from '../src/providers/stream/anthropic-sse';
import { parseGeminiSSE } from '../src/providers/stream/gemini-sse';
import type { NormalizedDelta } from '../src/providers/types';

function sseResponse(blocks: string[]): Response {
  const body = blocks.join('\n\n') + '\n\n';
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(body));
      controller.close();
    },
  });
  return new Response(stream);
}

async function collect(it: AsyncIterable<NormalizedDelta>): Promise<{ text: string; reasoning: string }> {
  let text = '';
  let reasoning = '';
  for await (const d of it) {
    if (d.kind === 'reasoning') reasoning += d.value;
    else text += d.value;
  }
  return { text, reasoning };
}

const signal = new AbortController().signal;

describe('openai sse', () => {
  it('parses content, reasoning_content, content-array and stops at [DONE]', async () => {
    const res = sseResponse([
      'data: {"choices":[{"delta":{"role":"assistant","content":""}}]}',
      'data: {"choices":[{"delta":{"content":"Hel"}}]}',
      'data: {"choices":[{"delta":{"reasoning_content":"think"}}]}',
      'data: {"choices":[{"delta":{"content":"lo"}}]}',
      'data: {"choices":[{"delta":{"content":[{"type":"text","text":"!"}]}}]}',
      'data: [DONE]',
      'data: {"choices":[{"delta":{"content":"IGNORED"}}]}',
    ]);
    const out = await collect(parseOpenAISSE(res, signal));
    expect(out.text).toBe('Hello!');
    expect(out.reasoning).toBe('think');
  });

  it('handles CRLF-framed streams', async () => {
    const body =
      'data: {"choices":[{"delta":{"content":"X"}}]}\r\n\r\ndata: [DONE]\r\n\r\n';
    const res = new Response(
      new ReadableStream<Uint8Array>({
        start(c) {
          c.enqueue(new TextEncoder().encode(body));
          c.close();
        },
      }),
    );
    const out = await collect(parseOpenAISSE(res, signal));
    expect(out.text).toBe('X');
  });
});

describe('anthropic sse', () => {
  it('parses text_delta + thinking_delta and stops at message_stop', async () => {
    const res = sseResponse([
      'event: content_block_delta\ndata: {"type":"content_block_delta","delta":{"type":"text_delta","text":"Hi"}}',
      'event: content_block_delta\ndata: {"type":"content_block_delta","delta":{"type":"thinking_delta","thinking":"hmm"}}',
      'event: message_stop\ndata: {"type":"message_stop"}',
    ]);
    const out = await collect(parseAnthropicSSE(res, signal));
    expect(out.text).toBe('Hi');
    expect(out.reasoning).toBe('hmm');
  });
});

describe('gemini sse', () => {
  it('parses parts and routes thought parts to reasoning', async () => {
    const res = sseResponse([
      'data: {"candidates":[{"content":{"parts":[{"text":"A"}]}}]}',
      'data: {"candidates":[{"content":{"parts":[{"thought":true,"text":"plan"},{"text":"B"}]}}]}',
    ]);
    const out = await collect(parseGeminiSSE(res, signal));
    expect(out.text).toBe('AB');
    expect(out.reasoning).toBe('plan');
  });
});
