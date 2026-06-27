// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import { browser } from '../lib/polyfill';
import { PORT_NAME } from '../shared/messages';
import type { ServerMsg, ErrorCode, StartMsg } from '../shared/messages';
import type { ProviderId, ResponseLanguage, Compression } from '../providers/types';
import type { Runtime } from 'webextension-polyfill';

export interface StartPayload {
  providerId: ProviderId;
  modelId: string;
  text: string;
  responseLanguage: ResponseLanguage;
  compression: Compression;
}

export interface PortHandlers {
  onAccepted(label: string): void;
  onDelta(value: string): void;
  onReasoning(value: string): void;
  onDone(): void;
  onWorking(): void;
  onError(code: ErrorCode, message: string, debug?: string): void;
}

const TICK_MS = 3000;
const WORKING_MS = 9000;
const PING_EVERY = 5; // ~15s

export class PortClient {
  private port: Runtime.Port | null = null;
  private seq = 0;
  private currentReqId = '';
  private active = false;
  private lastActivity = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private ticks = 0;
  private workingFired = false;
  private h: PortHandlers;

  constructor(h: PortHandlers) {
    this.h = h;
  }

  private ensure(): Runtime.Port {
    if (this.port) return this.port;
    const port = browser.runtime.connect({ name: PORT_NAME });
    this.port = port;
    port.onMessage.addListener((raw) => this.onMessage(raw as ServerMsg));
    port.onDisconnect.addListener(() => {
      this.port = null;
      this.stopTimer();
      if (this.active) {
        this.active = false;
        this.h.onError('network', 'Connection lost.');
      }
    });
    return port;
  }

  start(payload: StartPayload): void {
    const port = this.ensure();
    this.currentReqId = String(++this.seq);
    this.active = true;
    this.workingFired = false;
    this.lastActivity = Date.now();
    this.startTimer();
    const msg: StartMsg = { t: 'start', reqId: this.currentReqId, ...payload };
    port.postMessage(msg);
  }

  abort(): void {
    if (this.port && this.active) {
      try {
        this.port.postMessage({ t: 'abort', reqId: this.currentReqId });
      } catch {
        /* closed */
      }
    }
    this.active = false;
    this.stopTimer();
  }

  disconnect(): void {
    this.active = false;
    this.stopTimer();
    if (this.port) {
      try {
        this.port.disconnect();
      } catch {
        /* closed */
      }
      this.port = null;
    }
  }

  private onMessage(msg: ServerMsg): void {
    if (msg.t === 'pong') {
      this.lastActivity = Date.now();
      return;
    }
    if (msg.reqId !== this.currentReqId) return; // stale (e.g. after regenerate)
    this.lastActivity = Date.now();
    switch (msg.t) {
      case 'accepted':
        this.h.onAccepted(msg.modelLabel);
        break;
      case 'delta':
        this.h.onDelta(msg.value);
        break;
      case 'reasoning':
        this.h.onReasoning(msg.value);
        break;
      case 'done':
        this.active = false;
        this.stopTimer();
        this.h.onDone();
        break;
      case 'error':
        this.active = false;
        this.stopTimer();
        this.h.onError(msg.code, msg.message, msg.debug);
        break;
    }
  }

  private startTimer(): void {
    this.stopTimer();
    this.ticks = 0;
    this.timer = setInterval(() => {
      if (!this.active) return;
      this.ticks++;
      if (!this.workingFired && Date.now() - this.lastActivity > WORKING_MS) {
        this.workingFired = true;
        this.h.onWorking();
      }
      if (this.ticks % PING_EVERY === 0 && this.port) {
        try {
          this.port.postMessage({ t: 'ping' });
        } catch {
          /* closed */
        }
      }
    }, TICK_MS);
  }

  private stopTimer(): void {
    if (this.timer != null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
