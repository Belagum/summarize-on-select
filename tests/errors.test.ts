// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import { describe, it, expect } from 'vitest';
import { classifyHttp, extractProviderMessage, normalizeError, SosError } from '../src/shared/errors';

describe('classifyHttp', () => {
  it('maps status codes to error codes', () => {
    expect(classifyHttp(401, '{"error":{"message":"bad key"}}').code).toBe('auth');
    expect(classifyHttp(403, '').code).toBe('auth');
    expect(classifyHttp(429, '').code).toBe('rate_limit');
    expect(classifyHttp(400, '').code).toBe('bad_request');
    expect(classifyHttp(503, '').code).toBe('network');
  });
  it('keeps the provider message', () => {
    expect(classifyHttp(401, '{"error":{"message":"bad key"}}').message).toContain('bad key');
  });
});

describe('extractProviderMessage', () => {
  it('reads nested and flat shapes', () => {
    expect(extractProviderMessage('{"error":{"message":"x"}}')).toBe('x');
    expect(extractProviderMessage('{"message":"y"}')).toBe('y');
    expect(extractProviderMessage('plain text')).toBe('plain text');
  });
});

describe('normalizeError', () => {
  it('preserves SosError code and detects abort', () => {
    expect(normalizeError(new SosError('no_key')).code).toBe('no_key');
    expect(normalizeError(new DOMException('x', 'AbortError')).code).toBe('aborted');
    expect(normalizeError(new TypeError('failed to fetch')).code).toBe('cors_blocked');
  });
});
