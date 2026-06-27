// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig
//
// Content <-> background Port protocol. One Port per overlay session.

import type { ProviderId, ResponseLanguage, Compression } from '../providers/types';

export const PORT_NAME = 'sos-summarize';

export type ErrorCode =
  | 'no_key'
  | 'no_permission'
  | 'auth'
  | 'cors_blocked'
  | 'rate_limit'
  | 'network'
  | 'bad_request'
  | 'aborted'
  | 'empty'
  | 'unknown';

export interface StartMsg {
  t: 'start';
  reqId: string;
  providerId: ProviderId;
  modelId: string;
  text: string;
  responseLanguage: ResponseLanguage;
  compression: Compression;
}

export type ClientMsg = StartMsg | { t: 'abort'; reqId: string } | { t: 'ping' };

export interface Usage {
  in?: number;
  out?: number;
}

export type ServerMsg =
  | { t: 'accepted'; reqId: string; modelLabel: string }
  | { t: 'delta'; reqId: string; value: string }
  | { t: 'reasoning'; reqId: string; value: string }
  | { t: 'done'; reqId: string; usage?: Usage }
  | { t: 'error'; reqId: string; code: ErrorCode; message: string; debug?: string }
  | { t: 'pong' };

/** Simple runtime messages (non-streaming), e.g. triggers fired from background. */
export type RuntimeMsg =
  | { t: 'trigger-summarize'; source: 'hotkey' | 'context-menu' }
  | { t: 'request-permission'; origins: string[] };
