// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig
//
// Curated providers + models with prices. Verified against provider docs in 2026-06.
// Prices are USD per 1M tokens (display only) and editable per provider's pricing page.

import type {
  ModelCapabilities,
  ModelOverride,
  ModelSpec,
  ProviderId,
  ProviderMeta,
  StreamingStyle,
  SystemStyle,
  MaxTokensParam,
} from './types';
import { CUSTOM_MODEL_ID } from './types';

// ---- capability presets ----------------------------------------------------

const GPT5_EFFORT = ['minimal', 'low', 'medium', 'high', 'xhigh'] as const;
const O_EFFORT = ['low', 'medium', 'high'] as const;

function stdChat(max = 1024, extraBody?: Record<string, unknown>): ModelCapabilities {
  return {
    supportsTemperature: true,
    maxTokensParam: 'max_tokens',
    maxTokensRequired: false,
    defaultMaxTokens: max,
    systemStyle: 'system_message',
    isReasoning: false,
    emitsReasoningContent: false,
    streamingStyle: 'openai_sse',
    streamRequired: false,
    includeUsage: true,
    extraBody,
  };
}

// OpenAI reasoning models: no temperature, max_completion_tokens, developer role,
// reasoning hidden on Chat Completions.
function oaiReasoning(values: readonly string[], max = 2048): ModelCapabilities {
  return {
    supportsTemperature: false,
    maxTokensParam: 'max_completion_tokens',
    maxTokensRequired: false,
    defaultMaxTokens: max,
    systemStyle: 'developer_message',
    isReasoning: true,
    emitsReasoningContent: false,
    reasoningEffort: { param: 'reasoning_effort', values, default: 'low' },
    streamingStyle: 'openai_sse',
    streamRequired: false,
    includeUsage: true,
  };
}

// OpenAI-compatible reasoning that streams reasoning_content (xAI, Mistral Magistral).
function compatReasoning(
  values: readonly string[],
  extraBody?: Record<string, unknown>,
  max = 2048,
): ModelCapabilities {
  return {
    supportsTemperature: false,
    maxTokensParam: 'max_tokens',
    maxTokensRequired: false,
    defaultMaxTokens: max,
    systemStyle: 'system_message',
    isReasoning: true,
    emitsReasoningContent: true,
    reasoningEffort: { param: 'reasoning_effort', values, default: 'low' },
    streamingStyle: 'openai_sse',
    streamRequired: false,
    includeUsage: true,
    extraBody,
  };
}

function anthropicCaps(temperature: boolean, max = 1024): ModelCapabilities {
  return {
    supportsTemperature: temperature,
    maxTokensParam: 'max_tokens',
    maxTokensRequired: true,
    defaultMaxTokens: max,
    systemStyle: 'top_level',
    isReasoning: false,
    emitsReasoningContent: false,
    streamingStyle: 'anthropic_sse',
    streamRequired: false,
  };
}

function geminiCaps(max = 1024, extraBody?: Record<string, unknown>): ModelCapabilities {
  return {
    supportsTemperature: true,
    maxTokensParam: 'maxOutputTokens',
    maxTokensRequired: false,
    defaultMaxTokens: max,
    systemStyle: 'system_instruction',
    isReasoning: false,
    emitsReasoningContent: false,
    streamingStyle: 'gemini_sse',
    streamRequired: false,
    extraBody,
  };
}

function m(
  providerId: ProviderId,
  id: string,
  label: string,
  priceInputPerM: number | null,
  priceOutputPerM: number | null,
  capabilities: ModelCapabilities,
  extra: Partial<Pick<ModelSpec, 'recommended' | 'note' | 'contextWindow'>> = {},
): ModelSpec {
  return { providerId, id, label, priceInputPerM, priceOutputPerM, capabilities, ...extra };
}

// ---- providers -------------------------------------------------------------

export const PROVIDERS: ProviderMeta[] = [
  {
    id: 'openai',
    label: 'OpenAI (ChatGPT)',
    keyUrl: 'https://platform.openai.com/api-keys',
    keyHint: 'sk-...',
    needsBaseUrl: false,
    origins: ['https://api.openai.com/*'],
  },
  {
    id: 'anthropic',
    label: 'Anthropic (Claude)',
    keyUrl: 'https://console.anthropic.com/settings/keys',
    keyHint: 'sk-ant-...',
    needsBaseUrl: false,
    origins: ['https://api.anthropic.com/*'],
  },
  {
    id: 'google',
    label: 'Google (Gemini)',
    keyUrl: 'https://aistudio.google.com/apikey',
    keyHint: 'AIza...',
    needsBaseUrl: false,
    origins: ['https://generativelanguage.googleapis.com/*'],
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    keyUrl: 'https://platform.deepseek.com/api_keys',
    keyHint: 'sk-...',
    needsBaseUrl: false,
    origins: ['https://api.deepseek.com/*'],
  },
  {
    id: 'qwen',
    label: 'Qwen (DashScope)',
    keyUrl: 'https://modelstudio.console.alibabacloud.com/',
    keyHint: 'sk-...',
    needsBaseUrl: false,
    origins: ['https://dashscope-intl.aliyuncs.com/*'],
  },
  {
    id: 'xai',
    label: 'xAI (Grok)',
    keyUrl: 'https://console.x.ai/',
    keyHint: 'xai-...',
    needsBaseUrl: false,
    origins: ['https://api.x.ai/*'],
  },
  {
    id: 'mistral',
    label: 'Mistral',
    keyUrl: 'https://console.mistral.ai/api-keys/',
    keyHint: '...',
    needsBaseUrl: false,
    origins: ['https://api.mistral.ai/*'],
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    keyUrl: 'https://openrouter.ai/keys',
    keyHint: 'sk-or-...',
    needsBaseUrl: false,
    origins: ['https://openrouter.ai/*'],
  },
  {
    id: 'custom',
    label: 'Custom (OpenAI-compatible)',
    keyUrl: '',
    keyHint: 'sk-...',
    needsBaseUrl: true,
    origins: [],
  },
];

// ---- models ----------------------------------------------------------------

export const MODELS: ModelSpec[] = [
  // OpenAI
  m('openai', 'gpt-4.1-mini', 'GPT-4.1 mini', 0.4, 1.6, stdChat(1024), { recommended: true }),
  m('openai', 'gpt-4o-mini', 'GPT-4o mini', 0.15, 0.6, stdChat(1024)),
  m('openai', 'gpt-5.4-mini', 'GPT-5.4 mini', 0.75, 4.5, oaiReasoning(GPT5_EFFORT)),
  m('openai', 'gpt-5.4-nano', 'GPT-5.4 nano', 0.2, 1.25, oaiReasoning(GPT5_EFFORT)),
  m('openai', 'gpt-5.5', 'GPT-5.5', 5, 30, oaiReasoning(GPT5_EFFORT), { note: 'flagship' }),

  // Anthropic
  m('anthropic', 'claude-haiku-4-5', 'Claude Haiku 4.5', 1, 5, anthropicCaps(true), {
    recommended: true,
  }),
  m('anthropic', 'claude-sonnet-4-6', 'Claude Sonnet 4.6', 3, 15, anthropicCaps(true)),
  m('anthropic', 'claude-opus-4-8', 'Claude Opus 4.8', 5, 25, anthropicCaps(false)),
  m('anthropic', 'claude-fable-5', 'Claude Fable 5', 10, 50, anthropicCaps(false), {
    note: 'flagship',
  }),

  // Google Gemini (disable thinking on 2.5-flash for speed; field confirmed for 2.5 series)
  m('google', 'gemini-2.5-flash', 'Gemini 2.5 Flash', 0.3, 2.5, geminiCaps(1024, {
    thinkingConfig: { thinkingBudget: 0 },
  }), { recommended: true }),
  m('google', 'gemini-2.5-flash-lite', 'Gemini 2.5 Flash-Lite', 0.1, 0.4, geminiCaps(1024)),
  m('google', 'gemini-3.1-flash-lite', 'Gemini 3.1 Flash-Lite', 0.25, 1.5, geminiCaps(1024)),
  m('google', 'gemini-3.5-flash', 'Gemini 3.5 Flash', 1.5, 9, geminiCaps(1024)),
  m('google', 'gemini-2.5-pro', 'Gemini 2.5 Pro', 1.25, 10, geminiCaps(2048), { note: 'pro' }),

  // DeepSeek (hybrid; thinking disabled for fast summaries)
  m('deepseek', 'deepseek-v4-flash', 'DeepSeek V4 Flash', 0.14, 0.28, stdChat(1024, {
    thinking: { type: 'disabled' },
  }), { recommended: true }),
  m('deepseek', 'deepseek-v4-pro', 'DeepSeek V4 Pro', 0.435, 0.87, stdChat(1024, {
    thinking: { type: 'disabled' },
  })),

  // Qwen (DashScope international; thinking off for speed)
  m('qwen', 'qwen-plus', 'Qwen Plus', 0.4, 1.2, stdChat(1024, { enable_thinking: false }), {
    recommended: true,
  }),
  m('qwen', 'qwen-flash', 'Qwen Flash', 0.05, 0.4, stdChat(1024, { enable_thinking: false })),
  m('qwen', 'qwen-max', 'Qwen Max', 1.6, 6.4, stdChat(1024, { enable_thinking: false })),

  // xAI Grok
  m('xai', 'grok-4-fast-non-reasoning', 'Grok 4 Fast', null, null, stdChat(1024), {
    recommended: true,
  }),
  m('xai', 'grok-4-fast-reasoning', 'Grok 4 Fast (reasoning)', null, null, compatReasoning(O_EFFORT)),
  m('xai', 'grok-4.3', 'Grok 4.3', 1.25, 2.5, stdChat(1024), { note: 'flagship' }),

  // Mistral
  m('mistral', 'ministral-8b-latest', 'Ministral 8B', 0.15, 0.15, stdChat(1024)),
  m('mistral', 'mistral-small-latest', 'Mistral Small', 0.15, 0.6, stdChat(1024), {
    recommended: true,
  }),
  m('mistral', 'magistral-small-latest', 'Magistral Small (reasoning)', 0.5, 1.5, compatReasoning(
    ['low', 'medium', 'high'],
  )),
  m('mistral', 'mistral-medium-latest', 'Mistral Medium', null, null, stdChat(1024), {
    note: 'flagship',
  }),

  // OpenRouter (prices vary per model; shown live from their dashboard)
  m('openrouter', 'google/gemini-2.5-flash', 'Gemini 2.5 Flash', null, null, stdChat(1024), {
    recommended: true,
  }),
  m('openrouter', 'anthropic/claude-haiku-4.5', 'Claude Haiku 4.5', null, null, stdChat(1024)),
  m('openrouter', 'openai/gpt-4o-mini', 'GPT-4o mini', null, null, stdChat(1024)),
  m('openrouter', 'x-ai/grok-4-fast', 'Grok 4 Fast', null, null, stdChat(1024)),
  m('openrouter', 'deepseek/deepseek-chat', 'DeepSeek Chat', null, null, stdChat(1024)),
];

// ---- lookups + resolution --------------------------------------------------

export function getProviderMeta(id: ProviderId): ProviderMeta {
  return PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[0]!;
}

export function listModels(providerId: ProviderId): ModelSpec[] {
  return MODELS.filter((mdl) => mdl.providerId === providerId);
}

export function getCuratedModel(providerId: ProviderId, modelId: string): ModelSpec | undefined {
  return MODELS.find((mdl) => mdl.providerId === providerId && mdl.id === modelId);
}

function defaultStreamingStyle(providerId: ProviderId): StreamingStyle {
  if (providerId === 'anthropic') return 'anthropic_sse';
  if (providerId === 'google') return 'gemini_sse';
  return 'openai_sse';
}

function synthesizeCustomSpec(providerId: ProviderId, ov: ModelOverride): ModelSpec {
  const isReasoning = ov.isReasoning ?? false;
  const streamingStyle: StreamingStyle = ov.streamingStyle ?? defaultStreamingStyle(providerId);
  const maxTokensParam: MaxTokensParam =
    ov.maxTokensParam ??
    (providerId === 'google'
      ? 'maxOutputTokens'
      : providerId === 'openai' && isReasoning
        ? 'max_completion_tokens'
        : 'max_tokens');
  const systemStyle: SystemStyle =
    ov.systemStyle ??
    (providerId === 'google'
      ? 'system_instruction'
      : providerId === 'anthropic'
        ? 'top_level'
        : providerId === 'openai' && isReasoning
          ? 'developer_message'
          : 'system_message');

  return {
    providerId,
    id: ov.modelId ?? '',
    label: ov.label ?? 'Custom model',
    priceInputPerM: null,
    priceOutputPerM: null,
    capabilities: {
      supportsTemperature: ov.temperature === null ? false : !isReasoning,
      maxTokensParam,
      maxTokensRequired: providerId === 'anthropic',
      defaultMaxTokens: ov.maxTokens ?? 1024,
      systemStyle,
      isReasoning,
      emitsReasoningContent: ov.emitsReasoningContent ?? (isReasoning && providerId !== 'openai'),
      reasoningEffort: isReasoning
        ? { param: 'reasoning_effort', values: ['low', 'medium', 'high'], default: 'low' }
        : undefined,
      streamingStyle,
      streamRequired: false,
      includeUsage: false, // custom/local endpoints may reject unknown stream_options
      extraBody: ov.extraBody,
    },
  };
}

/** Resolve the effective ModelSpec for a provider+model, applying any user override. */
export function resolveModelSpec(
  providerId: ProviderId,
  modelId: string,
  override?: ModelOverride,
): ModelSpec {
  if (modelId === CUSTOM_MODEL_ID) {
    return synthesizeCustomSpec(providerId, override ?? {});
  }
  const base = getCuratedModel(providerId, modelId);
  if (!base) {
    return synthesizeCustomSpec(providerId, { ...override, modelId });
  }
  if (!override) return base;

  const caps: ModelCapabilities = { ...base.capabilities };
  if (override.isReasoning !== undefined) caps.isReasoning = override.isReasoning;
  if (override.emitsReasoningContent !== undefined)
    caps.emitsReasoningContent = override.emitsReasoningContent;
  if (override.systemStyle) caps.systemStyle = override.systemStyle;
  if (override.maxTokensParam) caps.maxTokensParam = override.maxTokensParam;
  if (override.streamingStyle) caps.streamingStyle = override.streamingStyle;
  if (override.maxTokens) caps.defaultMaxTokens = override.maxTokens;
  if (override.extraBody) caps.extraBody = { ...caps.extraBody, ...override.extraBody };
  if (override.temperature === null) caps.supportsTemperature = false;

  return { ...base, capabilities: caps };
}
