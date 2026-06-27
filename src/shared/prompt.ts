// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import type { Compression, ResponseLanguage, SummarizeRequest } from '../providers/types';

const BASE = [
  'You are a precise summarizer.',
  'Convey the same meaning, shorter. Do NOT add facts, opinions, or advice.',
  'Preserve names, numbers, dates, decisions, constraints, metrics, risks, next steps, and causal links.',
  'Keep the original order of ideas. No prefaces or closings like "Summary:" or "In conclusion".',
].join(' ');

const LANGUAGE: Record<ResponseLanguage, string> = {
  auto: 'Detect the dominant language of the source text and write the summary STRICTLY in that same language. Do not translate.',
  english: 'Write the summary STRICTLY in English, regardless of the source language.',
  russian: 'Write the summary STRICTLY in Russian, regardless of the source language.',
};

const COMPRESSION: Record<Compression, string> = {
  weak: 'Lightly condense. Keep most details and nuances; remove only redundancy, filler, and repetition. Target ~40–60% of the original length. Prefer short paragraphs.',
  medium:
    'Condense to the core ideas and concrete takeaways; drop process talk and vague intentions. Target ~20–30% of the original length. Use bullet points when there are 3 or more distinct points, otherwise 2–4 sentences.',
  strong:
    'Aggressively compress to the essentials only. Target ~10–15% of the original length; hard cap of 80 words or 500 characters. Use tight bullet points and keep only the most load-bearing facts and decisions.',
};

export interface PromptOptions {
  text: string;
  compression: Compression;
  responseLanguage: ResponseLanguage;
}

export function buildPrompts(opts: PromptOptions): Pick<SummarizeRequest, 'system' | 'user'> {
  const system = [BASE, LANGUAGE[opts.responseLanguage], COMPRESSION[opts.compression]].join('\n');
  const user = `Summarize the text between the <text> tags.\n<text>\n${opts.text}\n</text>`;
  return { system, user };
}
