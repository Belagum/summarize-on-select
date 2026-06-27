// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import type {
  ProviderAdapter,
  ProviderId,
  SummarizeRequest,
  ModelSpec,
  ProviderConfig,
  BuiltRequest,
  NormalizedDelta,
} from '../types';
import { parseOpenAISSE } from '../stream/openai-sse';

export interface OpenAICompatOptions {
  id: ProviderId;
  defaultBaseUrl: string;
  extraHeaders?: Record<string, string>;
}

function resolveUrl(base: string): string {
  const trimmed = base.replace(/\/+$/, '');
  return trimmed.endsWith('/chat/completions') ? trimmed : `${trimmed}/chat/completions`;
}

export function createOpenAICompatibleAdapter(opts: OpenAICompatOptions): ProviderAdapter {
  return {
    id: opts.id,
    defaultBaseUrl: opts.defaultBaseUrl,

    buildRequest(req: SummarizeRequest, model: ModelSpec, cfg: ProviderConfig): BuiltRequest {
      const caps = model.capabilities;
      const url = resolveUrl(cfg.baseUrl?.trim() || opts.defaultBaseUrl);
      const systemRole = caps.systemStyle === 'developer_message' ? 'developer' : 'system';

      const body: Record<string, unknown> = {
        model: model.id,
        stream: true,
        messages: [
          { role: systemRole, content: req.system },
          { role: 'user', content: req.user },
        ],
        [caps.maxTokensParam]: req.maxTokens ?? caps.defaultMaxTokens,
      };

      if (caps.supportsTemperature && typeof req.temperature === 'number') {
        body.temperature = req.temperature;
      }
      if (caps.reasoningEffort && req.reasoningEffort) {
        body[caps.reasoningEffort.param] = req.reasoningEffort;
      }
      if (caps.includeUsage) {
        body.stream_options = { include_usage: true };
      }
      if (caps.extraBody) {
        // User-supplied extraBody must not clobber the core request shape.
        const { stream: _s, messages: _m, model: _mo, ...safe } = caps.extraBody;
        Object.assign(body, safe);
      }

      return {
        url,
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${cfg.apiKey}`,
          ...opts.extraHeaders,
        },
        body,
      };
    },

    parseStream(res: Response, _model: ModelSpec, signal: AbortSignal): AsyncIterable<NormalizedDelta> {
      return parseOpenAISSE(res, signal);
    },
  };
}
