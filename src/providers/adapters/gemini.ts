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
import { parseGeminiSSE } from '../stream/gemini-sse';

const BASE = 'https://generativelanguage.googleapis.com/v1beta';

export const geminiAdapter: ProviderAdapter = {
  id: 'google',
  defaultBaseUrl: BASE,

  buildRequest(req: SummarizeRequest, model: ModelSpec, cfg: ProviderConfig): BuiltRequest {
    const caps = model.capabilities;
    const generationConfig: Record<string, unknown> = {
      maxOutputTokens: req.maxTokens ?? caps.defaultMaxTokens,
    };
    if (caps.supportsTemperature && typeof req.temperature === 'number') {
      generationConfig.temperature = req.temperature;
    }
    // For Gemini, extraBody carries generationConfig fields (e.g. thinkingConfig).
    if (caps.extraBody) Object.assign(generationConfig, caps.extraBody);

    const base = (cfg.baseUrl?.trim() || BASE).replace(/\/+$/, '');
    return {
      url: `${base}/models/${model.id}:streamGenerateContent?alt=sse`,
      headers: {
        'content-type': 'application/json',
        'x-goog-api-key': cfg.apiKey,
      },
      body: {
        systemInstruction: { parts: [{ text: req.system }] },
        contents: [{ role: 'user', parts: [{ text: req.user }] }],
        generationConfig,
      },
    };
  },

  parseStream(res: Response, _model: ModelSpec, signal: AbortSignal): AsyncIterable<NormalizedDelta> {
    return parseGeminiSSE(res, signal);
  },
};
