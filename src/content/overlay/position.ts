// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

const MARGIN = 8;

/** Position a fixed host so its card sits near `rect`, clamped to the viewport. */
export function placeCard(host: HTMLElement, card: HTMLElement, rect: DOMRect | null): void {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const cw = card.offsetWidth || 360;
  const ch = card.offsetHeight || 180;

  let left: number;
  let top: number;

  if (!rect || (rect.width === 0 && rect.height === 0)) {
    left = (vw - cw) / 2;
    top = Math.max(MARGIN, (vh - ch) / 3);
  } else {
    left = rect.left;
    top = rect.bottom + MARGIN;
    if (top + ch > vh - MARGIN) {
      const above = rect.top - ch - MARGIN;
      top = above >= MARGIN ? above : Math.max(MARGIN, vh - ch - MARGIN);
    }
  }

  left = Math.min(Math.max(MARGIN, left), Math.max(MARGIN, vw - cw - MARGIN));
  top = Math.min(Math.max(MARGIN, top), Math.max(MARGIN, vh - ch - MARGIN));
  host.style.left = `${Math.round(left)}px`;
  host.style.top = `${Math.round(top)}px`;
}
