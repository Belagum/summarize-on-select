// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

export type Theme = 'auto' | 'light' | 'dark';

export function resolveTheme(theme: Theme): 'light' | 'dark' {
  if (theme === 'light' || theme === 'dark') return theme;
  return globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(root: HTMLElement, theme: Theme): void {
  root.setAttribute('data-theme', resolveTheme(theme));
}
