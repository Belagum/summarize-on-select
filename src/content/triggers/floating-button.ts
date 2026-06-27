// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

import { applyStyles } from '../overlay/styles';

const CSS = `
:host { all: initial; }
.b { position: fixed; z-index: 2147483646; }
button {
  display: flex; align-items: center; gap: 5px;
  font: 12px/1 system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
  background: #1f6feb; color: #fff; border: none; border-radius: 8px;
  padding: 6px 9px; cursor: pointer; box-shadow: 0 4px 14px rgba(0,0,0,.28);
}
button:hover { background: #1a5fd0; }
svg { width: 14px; height: 14px; }
`;

export class FloatingButton {
  private host: HTMLElement;
  private root: ShadowRoot;
  private wrap: HTMLElement;
  private onActivate: () => void;

  constructor(onActivate: () => void) {
    this.onActivate = onActivate;
    this.host = document.createElement('div');
    this.root = this.host.attachShadow({ mode: 'open' });
    applyStyles(this.root, CSS);
    this.wrap = document.createElement('div');
    this.wrap.className = 'b';
    this.wrap.innerHTML = `<button type="button" aria-label="Summarize">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h10M4 18h7"/></svg>
      <span>TL;DR</span></button>`;
    this.root.appendChild(this.wrap);

    const btn = this.wrap.querySelector('button')!;
    // preventDefault on mousedown so the page selection is not collapsed before click;
    // stopPropagation so the gesture cannot reach a freshly-mounted overlay's outside-click handler.
    btn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.onActivate();
    });
  }

  showAt(rect: DOMRect): void {
    if (!this.host.isConnected) document.documentElement.appendChild(this.host);
    const margin = 6;
    const w = this.wrap.offsetWidth || 64;
    const rtl = document.dir === 'rtl';
    let left = rtl ? rect.left - w - margin : rect.right + margin;
    left = Math.min(Math.max(margin, left), window.innerWidth - w - margin);
    const top = Math.min(Math.max(margin, rect.top - 4), window.innerHeight - 40);
    this.wrap.style.left = `${Math.round(left)}px`;
    this.wrap.style.top = `${Math.round(top)}px`;
  }

  hide(): void {
    this.host.remove();
  }

  contains(node: EventTarget | null): boolean {
    return node instanceof Node && (this.host === node || this.host.contains(node));
  }
}
