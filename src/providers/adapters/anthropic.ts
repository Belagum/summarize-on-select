// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import type {
  ProviderAdapter,
  SummarizeRequest,
  ModelSpec,
  ProviderConfig,
  BuiltRequest,
  NormalizedDelta,
} from '../types';
import { parseAnthropicSSE } from '../stream/anthropic-sse';

const BASE = 'https://api.anthropic.com';

export const anthropicAdapter: ProviderAdapter = {
  id: 'anthropic',
  defaultBaseUrl: BASE,

  buildRequest(req: SummarizeRequest, model: ModelSpec, cfg: ProviderConfig): BuiltRequest {
    const caps = model.capabilities;
    const body: Record<string, unknown> = {
      model: model.id,
      max_tokens: req.maxTokens ?? caps.defaultMaxTokens,
      system: req.system,
      stream: true,
      messages: [{ role: 'user', content: req.user }],
    };
    if (caps.supportsTemperature && typeof req.temperature === 'number') {
      body.temperature = req.temperature;
    }
    if (caps.extraBody) {
      const { stream: _s, messages: _m, model: _mo, system: _sy, ...safe } = caps.extraBody;
      Object.assign(body, safe);
    }

    return {
      url: `${(cfg.baseUrl?.trim() || BASE).replace(/\/+$/, '')}/v1/messages`,
      headers: {
        'content-type': 'application/json',
        'x-api-key': cfg.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body,
    };
  },

  parseStream(res: Response, _model: ModelSpec, signal: AbortSignal): AsyncIterable<NormalizedDelta> {
    return parseAnthropicSSE(res, signal);
  },
};
