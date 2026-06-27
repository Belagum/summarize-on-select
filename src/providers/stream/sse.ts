// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

export interface SSEEvent {
  event?: string;
  data: string;
}

function parseBlock(block: string): SSEEvent {
  let event: string | undefined;
  const dataLines: string[] = [];
  for (const rawLine of block.split('\n')) {
    const line = rawLine.replace(/\r$/, '');
    if (line.startsWith(':')) continue;
    if (line.startsWith('event:')) event = line.slice(6).trim();
    else if (line.startsWith('data:')) dataLines.push(line.slice(5).replace(/^ /, ''));
  }
  return { event, data: dataLines.join('\n') };
}

/** Reads an SSE response body, yielding one event per `\n\n`-delimited block. */
export async function* readSSE(res: Response, signal: AbortSignal): AsyncGenerator<SSEEvent> {
  if (!res.body) return;
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    while (true) {
      if (signal.aborted) break;
      const { value, done } = await reader.read();
      if (done) break;
      // Normalize CRLF so \r\n\r\n event boundaries are found by the \n\n split.
      buffer = (buffer + decoder.decode(value, { stream: true })).replace(/\r\n/g, '\n');
      let idx: number;
      while ((idx = buffer.indexOf('\n\n')) >= 0) {
        const block = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);
        if (block.trim()) yield parseBlock(block);
      }
    }
    if (buffer.trim()) yield parseBlock(buffer);
  } finally {
    try {
      reader.releaseLock();
    } catch {
      /* already released */
    }
  }
}
