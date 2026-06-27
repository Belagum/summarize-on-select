// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import { describe, it, expect } from 'vitest';
import { getAdapter } from '../src/providers/adapters';
import { resolveModelSpec, MODELS } from '../src/providers/registry';
import type { ProviderId, SummarizeRequest } from '../src/providers/types';

const req: SummarizeRequest = {
  system: 'SYS',
  user: 'USR',
  temperature: 0.3,
  maxTokens: 512,
  reasoningEffort: 'low',
};
const cfg = { apiKey: 'KEY' };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function build(provider: ProviderId, modelId: string): { url: string; headers: any; body: any } {
  const spec = resolveModelSpec(provider, modelId);
  return getAdapter(provider).buildRequest(req, spec, cfg) as never;
}

describe('OpenAI standard model', () => {
  const b = build('openai', 'gpt-4.1-mini');
  it('uses system role + max_tokens + temperature', () => {
    expect(b.body.messages[0].role).toBe('system');
    expect(b.body.max_tokens).toBe(512);
    expect(b.body.temperature).toBe(0.3);
    expect('max_completion_tokens' in b.body).toBe(false);
    expect(b.body.stream_options.include_usage).toBe(true);
  });
  it('hits chat completions with bearer auth', () => {
    expect(b.url).toBe('https://api.openai.com/v1/chat/completions');
    expect(b.headers.authorization).toBe('Bearer KEY');
  });
});

describe('OpenAI reasoning model', () => {
  const b = build('openai', 'gpt-5.4-mini');
  it('omits temperature, uses developer role + max_completion_tokens + reasoning_effort', () => {
    expect('temperature' in b.body).toBe(false);
    expect(b.body.messages[0].role).toBe('developer');
    expect(b.body.max_completion_tokens).toBe(512);
    expect('max_tokens' in b.body).toBe(false);
    expect(b.body.reasoning_effort).toBe('low');
  });
});

describe('Anthropic', () => {
  it('requires max_tokens, top-level system, browser-access header', () => {
    const b = build('anthropic', 'claude-haiku-4-5');
    expect(b.body.max_tokens).toBe(512);
    expect(b.body.system).toBe('SYS');
    expect(b.body.messages[0].role).toBe('user');
    expect(b.body.temperature).toBe(0.3);
    expect(b.url).toBe('https://api.anthropic.com/v1/messages');
    expect(b.headers['x-api-key']).toBe('KEY');
    expect(b.headers['anthropic-version']).toBe('2023-06-01');
    expect(b.headers['anthropic-dangerous-direct-browser-access']).toBe('true');
  });
  it('drops temperature on models that reject it', () => {
    const b = build('anthropic', 'claude-opus-4-8');
    expect('temperature' in b.body).toBe(false);
  });
});

describe('Gemini', () => {
  const b = build('google', 'gemini-2.5-flash');
  it('uses streamGenerateContent + alt=sse and systemInstruction', () => {
    expect(b.url).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse',
    );
    expect(b.body.systemInstruction.parts[0].text).toBe('SYS');
    expect(b.body.contents[0].role).toBe('user');
    expect(b.body.generationConfig.maxOutputTokens).toBe(512);
    expect(b.body.generationConfig.temperature).toBe(0.3);
    expect(b.body.generationConfig.thinkingConfig.thinkingBudget).toBe(0);
    expect(b.headers['x-goog-api-key']).toBe('KEY');
  });
});

describe('OpenAI-compatible thinking toggles', () => {
  it('DeepSeek disables thinking', () => {
    expect(build('deepseek', 'deepseek-v4-flash').body.thinking).toEqual({ type: 'disabled' });
  });
  it('Qwen disables thinking', () => {
    expect(build('qwen', 'qwen-plus').body.enable_thinking).toBe(false);
  });
});

describe('registry integrity', () => {
  it('every model has an adapter and a recommended exists per non-custom provider', () => {
    for (const mdl of MODELS) {
      expect(getAdapter(mdl.providerId)).toBeDefined();
    }
    for (const provider of ['openai', 'anthropic', 'google', 'deepseek', 'qwen'] as ProviderId[]) {
      expect(MODELS.some((m) => m.providerId === provider && m.recommended)).toBe(true);
    }
  });
});
