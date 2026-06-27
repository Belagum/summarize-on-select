// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import type { ProviderAdapter, ProviderId } from '../types';
import { createOpenAICompatibleAdapter } from './openai-compatible';
import { anthropicAdapter } from './anthropic';
import { geminiAdapter } from './gemini';

const openrouterHeaders = {
  'HTTP-Referer': 'https://github.com/Belagum/summarize-on-select',
  'X-Title': 'Summarize On Select',
};

export const ADAPTERS: Record<ProviderId, ProviderAdapter> = {
  openai: createOpenAICompatibleAdapter({ id: 'openai', defaultBaseUrl: 'https://api.openai.com/v1' }),
  deepseek: createOpenAICompatibleAdapter({
    id: 'deepseek',
    defaultBaseUrl: 'https://api.deepseek.com',
  }),
  qwen: createOpenAICompatibleAdapter({
    id: 'qwen',
    defaultBaseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
  }),
  xai: createOpenAICompatibleAdapter({ id: 'xai', defaultBaseUrl: 'https://api.x.ai/v1' }),
  mistral: createOpenAICompatibleAdapter({ id: 'mistral', defaultBaseUrl: 'https://api.mistral.ai/v1' }),
  openrouter: createOpenAICompatibleAdapter({
    id: 'openrouter',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    extraHeaders: openrouterHeaders,
  }),
  custom: createOpenAICompatibleAdapter({ id: 'custom', defaultBaseUrl: '' }),
  anthropic: anthropicAdapter,
  google: geminiAdapter,
};

export function getAdapter(id: ProviderId): ProviderAdapter {
  return ADAPTERS[id];
}
