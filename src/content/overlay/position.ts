// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

const MARGIN = 8;

/** Decide once whether the card should sit above the selection (kept stable while streaming). */
export function shouldPlaceAbove(rect: DOMRect, maxCardHeight: number): boolean {
  const below = window.innerHeight - rect.bottom;
  return below < Math.min(maxCardHeight, 260) && rect.top > below;
}

/**
 * Position a fixed host so its card sits near `rect`, clamped to the viewport.
 * `lockAbove` fixes the vertical side so a growing card doesn't flip mid-stream.
 */
export function placeCard(
  host: HTMLElement,
  card: HTMLElement,
  rect: DOMRect | null,
  lockAbove?: boolean,
): void {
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
    const above =
      lockAbove ?? (rect.bottom + MARGIN + ch > vh - MARGIN && rect.top - ch - MARGIN >= MARGIN);
    top = above ? rect.top - ch - MARGIN : rect.bottom + MARGIN;
  }

  left = Math.min(Math.max(MARGIN, left), Math.max(MARGIN, vw - cw - MARGIN));
  top = Math.min(Math.max(MARGIN, top), Math.max(MARGIN, vh - ch - MARGIN));
  host.style.left = `${Math.round(left)}px`;
  host.style.top = `${Math.round(top)}px`;
}
