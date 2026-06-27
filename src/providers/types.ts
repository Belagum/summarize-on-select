// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig
//
// Core contracts. Everything (adapters, registry, background, options) depends on this.

export type ProviderId =
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'deepseek'
  | 'qwen'
  | 'xai'
  | 'mistral'
  | 'openrouter'
  | 'custom';

export type ResponseLanguage = 'auto' | 'english' | 'russian';
export type Compression = 'weak' | 'medium' | 'strong';

/** Which request field caps output tokens (differs across providers/models). */
export type MaxTokensParam = 'max_tokens' | 'max_completion_tokens' | 'maxOutputTokens';

/** Where/how the system prompt is placed. */
export type SystemStyle =
  | 'system_message' // OpenAI-compatible chat: messages[{role:'system'}]
  | 'developer_message' // OpenAI reasoning models: messages[{role:'developer'}]
  | 'top_level' // Anthropic: top-level `system` string
  | 'system_instruction'; // Gemini: top-level `systemInstruction`

/** Streaming wire format → selects the parser. */
export type StreamingStyle = 'openai_sse' | 'anthropic_sse' | 'gemini_sse';

/**
 * Per-model capability descriptor. Keeps every provider/model quirk out of the
 * streaming core: the request builder reads these flags instead of branching on id.
 */
export interface ModelCapabilities {
  supportsTemperature: boolean;
  maxTokensParam: MaxTokensParam;
  maxTokensRequired: boolean;
  defaultMaxTokens: number;
  systemStyle: SystemStyle;
  isReasoning: boolean;
  /** Model streams chain-of-thought in a separate channel (DeepSeek/Qwen/Grok/Gemini thoughts). */
  emitsReasoningContent: boolean;
  /** Reasoning-effort control, when the model supports it. */
  reasoningEffort?: { param: string; values: readonly string[]; default?: string };
  streamingStyle: StreamingStyle;
  /** Some thinking models reject stream:false. */
  streamRequired: boolean;
  /** OpenAI-style stream_options:{include_usage:true}. */
  includeUsage?: boolean;
  /** Static fields merged verbatim into the request body (e.g. disable thinking). */
  extraBody?: Record<string, unknown>;
}

export interface ModelSpec {
  id: string;
  providerId: ProviderId;
  label: string;
  /** USD per 1M tokens (display only). null = varies / unknown. */
  priceInputPerM: number | null;
  priceOutputPerM: number | null;
  contextWindow?: number;
  capabilities: ModelCapabilities;
  recommended?: boolean;
  note?: string;
}

export interface ProviderConfig {
  apiKey: string;
  /** Only the `custom` provider (and OpenRouter attribution) uses this. */
  baseUrl?: string;
}

export interface NormalizedDelta {
  kind: 'text' | 'reasoning';
  value: string;
}

/** Normalized, provider-agnostic request handed to an adapter. */
export interface SummarizeRequest {
  system: string;
  user: string;
  temperature?: number;
  maxTokens?: number;
  reasoningEffort?: string;
}

export interface BuiltRequest {
  url: string;
  headers: Record<string, string>;
  body: unknown;
}

export interface ProviderAdapter {
  id: ProviderId;
  defaultBaseUrl: string;
  /** Pure: no I/O, fully unit-testable. */
  buildRequest(req: SummarizeRequest, model: ModelSpec, cfg: ProviderConfig): BuiltRequest;
  parseStream(res: Response, model: ModelSpec, signal: AbortSignal): AsyncIterable<NormalizedDelta>;
}

/** Static, user-facing provider metadata (label, key page, permission origins). */
export interface ProviderMeta {
  id: ProviderId;
  label: string;
  keyUrl: string;
  keyHint: string;
  /** Whether the user must supply a base URL (custom / self-hosted). */
  needsBaseUrl: boolean;
  /** Origins to request via optional_host_permissions. Empty for `custom` (runtime). */
  origins: string[];
}

/**
 * User overrides for a model — drives the per-provider "Custom model…" entry and
 * the advanced settings panel. Merged over a registry ModelSpec at request time.
 */
export interface ModelOverride {
  /** Wire model id for a user-defined "Custom model…" entry. */
  modelId?: string;
  label?: string;
  /** null => omit temperature entirely (reasoning models). */
  temperature?: number | null;
  maxTokens?: number;
  reasoningEffort?: string;
  isReasoning?: boolean;
  emitsReasoningContent?: boolean;
  systemStyle?: SystemStyle;
  maxTokensParam?: MaxTokensParam;
  streamingStyle?: StreamingStyle;
  /** Raw JSON merged into the request body. */
  extraBody?: Record<string, unknown>;
}

/** Sentinel model id for a provider's user-defined custom model. */
export const CUSTOM_MODEL_ID = '__custom__';
