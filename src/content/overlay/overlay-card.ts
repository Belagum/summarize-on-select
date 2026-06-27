// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import { t } from '../../shared/i18n';
import type { ErrorCode } from '../../shared/messages';
import { OVERLAY_CSS, applyStyles } from './styles';
import { placeCard, shouldPlaceAbove } from './position';
import { renderMarkdown } from './markdown';

export interface OverlayCallbacks {
  onClose: () => void;
  onRegenerate: () => void;
  onOpenSettings: () => void;
}

const SKELETON = `
<div class="sos-root">
  <div class="sos-card" role="dialog" aria-modal="false" tabindex="-1">
    <div class="sos-head">
      <span class="sos-title"></span>
      <span class="sos-model" hidden></span>
      <span class="sos-spacer"></span>
      <span class="sos-status"></span>
      <button class="sos-icon sos-close" type="button">×</button>
    </div>
    <div class="sos-reason" hidden>
      <details><summary></summary><div class="sos-reason-body"></div></details>
    </div>
    <div class="sos-body" aria-live="polite"></div>
    <div class="sos-error" hidden></div>
    <details class="sos-source" hidden><summary></summary><div class="sos-source-body"></div></details>
    <div class="sos-foot">
      <button class="sos-btn sos-copy" type="button"></button>
      <button class="sos-btn sos-regen" type="button"></button>
      <span class="sos-grow"></span>
      <button class="sos-btn sos-settings" type="button" hidden></button>
      <button class="sos-btn sos-logs" type="button" hidden></button>
    </div>
  </div>
</div>`;

export class OverlayCard {
  private host: HTMLElement;
  private root: ShadowRoot;
  private el: Record<string, HTMLElement>;
  private rect: DOMRect | null = null;
  private text = '';
  private reasoning = '';
  private debug = '';
  private workingShown = false;
  private placeAbove = false;
  private rafPending = false;
  private cb: OverlayCallbacks;

  constructor(theme: 'light' | 'dark', dir: 'ltr' | 'rtl', cb: OverlayCallbacks) {
    this.cb = cb;
    this.host = document.createElement('div');
    this.host.style.cssText = 'position:fixed;top:0;left:0;z-index:2147483647;';
    this.root = this.host.attachShadow({ mode: 'open' });
    applyStyles(this.root, OVERLAY_CSS);
    const wrap = document.createElement('div');
    wrap.innerHTML = SKELETON;
    this.root.appendChild(wrap);

    const q = (sel: string) => this.root.querySelector(sel) as HTMLElement;
    (q('.sos-root') as HTMLElement).setAttribute('data-theme', theme);
    (q('.sos-root') as HTMLElement).setAttribute('dir', dir);
    this.el = {
      card: q('.sos-card'),
      title: q('.sos-title'),
      model: q('.sos-model'),
      status: q('.sos-status'),
      body: q('.sos-body'),
      reason: q('.sos-reason'),
      reasonSummary: q('.sos-reason summary'),
      reasonBody: q('.sos-reason-body'),
      error: q('.sos-error'),
      source: q('.sos-source'),
      sourceSummary: q('.sos-source summary'),
      sourceBody: q('.sos-source-body'),
      copy: q('.sos-copy'),
      regen: q('.sos-regen'),
      settings: q('.sos-settings'),
      logs: q('.sos-logs'),
      close: q('.sos-close'),
    };

    this.el.title!.textContent = t('ov_title');
    this.el.reasonSummary!.textContent = t('ov_reasoning');
    this.el.sourceSummary!.textContent = t('ov_source');
    this.el.copy!.textContent = t('ov_copy');
    this.el.regen!.textContent = t('ov_regenerate');
    this.el.settings!.textContent = t('ov_open_settings');
    this.el.logs!.textContent = t('ov_copy_logs');
    this.el.close!.title = t('ov_close');

    this.el.close!.addEventListener('click', () => this.cb.onClose());
    this.el.regen!.addEventListener('click', () => this.cb.onRegenerate());
    this.el.settings!.addEventListener('click', () => this.cb.onOpenSettings());
    this.el.copy!.addEventListener('click', () => this.copyText());
    this.el.logs!.addEventListener('click', () => this.copyLogs());

    this.onKeydown = this.onKeydown.bind(this);
    this.onResize = this.onResize.bind(this);
    this.onDocMouseDown = this.onDocMouseDown.bind(this);
  }

  mount(rect: DOMRect | null): void {
    this.rect = rect;
    if (rect) this.placeAbove = shouldPlaceAbove(rect, Math.min(window.innerHeight * 0.6, 560));
    document.addEventListener('keydown', this.onKeydown, true);
    window.addEventListener('resize', this.onResize, true);
    window.addEventListener('mousedown', this.onDocMouseDown, true);
    (document.fullscreenElement ?? document.documentElement).appendChild(this.host);
    this.setLoading(true);
    this.reposition();
    this.el.card!.focus({ preventScroll: true });
  }

  private setLoading(on: boolean): void {
    this.el.status!.innerHTML = on ? '<span class="dot">.</span><span class="dot">.</span><span class="dot">.</span>' : '';
  }

  setModel(label: string): void {
    this.el.model!.textContent = label;
    this.el.model!.hidden = false;
  }

  setSource(text: string): void {
    this.el.sourceBody!.textContent = text;
    this.el.source!.hidden = false;
  }

  private restoreLoading(): void {
    if (this.workingShown) {
      this.workingShown = false;
      this.setLoading(true);
    }
  }

  appendText(value: string): void {
    this.restoreLoading();
    this.text += value;
    const body = this.el.body as HTMLElement;
    const atBottom = body.scrollHeight - body.scrollTop - body.clientHeight < 24;
    const prev = body.scrollTop;
    renderMarkdown(body, this.text);
    body.scrollTop = atBottom ? body.scrollHeight : prev;
    this.scheduleReposition();
  }

  appendReasoning(value: string): void {
    this.restoreLoading();
    this.reasoning += value;
    this.el.reasonBody!.textContent = this.reasoning;
    this.el.reason!.hidden = false;
    this.scheduleReposition();
  }

  done(): void {
    this.setLoading(false);
  }

  working(): void {
    this.workingShown = true;
    this.el.status!.textContent = t('ov_working');
  }

  showError(code: ErrorCode, message: string, debug: string | undefined, canSettings: boolean): void {
    this.setLoading(false);
    this.debug = debug ?? '';
    const friendly = t(`err_${code}` as Parameters<typeof t>[0]) || message;
    this.el.error!.textContent = code === 'unknown' || code === 'bad_request' ? `${friendly} ${message}` : friendly;
    this.el.error!.hidden = false;
    this.el.regen!.textContent = t('ov_retry');
    this.el.settings!.hidden = !canSettings;
    this.el.logs!.hidden = !this.debug;
    this.scheduleReposition();
  }

  resetForRetry(): void {
    this.text = '';
    this.reasoning = '';
    this.el.body!.textContent = '';
    this.el.error!.hidden = true;
    this.el.reason!.hidden = true;
    this.el.regen!.textContent = t('ov_regenerate');
    this.el.logs!.hidden = true;
    this.el.settings!.hidden = true;
    this.setLoading(true);
  }

  private async copyText(): Promise<void> {
    await this.writeClipboard(this.text);
    this.flash(this.el.copy as HTMLElement, t('ov_copied'), t('ov_copy'));
  }

  private async copyLogs(): Promise<void> {
    await this.writeClipboard(this.debug);
    this.flash(this.el.logs as HTMLElement, t('ov_logs_copied'), t('ov_copy_logs'));
  }

  private async writeClipboard(value: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch {
        /* ignore */
      }
      ta.remove();
    }
  }

  private flash(btn: HTMLElement, on: string, off: string): void {
    btn.textContent = on;
    setTimeout(() => (btn.textContent = off), 1200);
  }

  private scheduleReposition(): void {
    if (this.rafPending) return;
    this.rafPending = true;
    requestAnimationFrame(() => {
      this.rafPending = false;
      this.reposition();
    });
  }

  private reposition(): void {
    placeCard(this.host, this.el.card as HTMLElement, this.rect, this.rect ? this.placeAbove : undefined);
  }

  private onResize(): void {
    this.reposition();
  }

  private onKeydown(e: KeyboardEvent): void {
    // Don't stopPropagation: let the host page also react to Esc.
    if (e.key === 'Escape') this.cb.onClose();
  }

  private onDocMouseDown(e: MouseEvent): void {
    if (!e.composedPath().includes(this.host)) this.cb.onClose();
  }

  destroy(): void {
    document.removeEventListener('keydown', this.onKeydown, true);
    window.removeEventListener('resize', this.onResize, true);
    window.removeEventListener('mousedown', this.onDocMouseDown, true);
    this.host.remove();
  }
}
