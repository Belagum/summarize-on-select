// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

export const OVERLAY_CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.sos-root {
  --bg: #ffffff; --fg: #1f1f24; --muted: #6b6f76; --border: rgba(0,0,0,.12);
  --chip: rgba(0,0,0,.06); --accent: #3b82f6; --err-bg: #fdecea; --err-fg: #b00020;
  --shadow: 0 8px 30px rgba(0,0,0,.18);
  font: 14px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
  color: var(--fg);
}
.sos-root[data-theme="dark"] {
  --bg: #202124; --fg: #e8eaed; --muted: #9aa0a6; --border: rgba(255,255,255,.14);
  --chip: rgba(255,255,255,.12); --accent: #8ab4f8; --err-bg: #4a2020; --err-fg: #f28b82;
  --shadow: 0 8px 30px rgba(0,0,0,.5);
}
.sos-card {
  width: min(420px, calc(100vw - 24px));
  max-height: min(60vh, 560px);
  display: flex; flex-direction: column;
  background: var(--bg); color: var(--fg);
  border: 1px solid var(--border); border-radius: 12px;
  box-shadow: var(--shadow); overflow: hidden;
}
.sos-head { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-bottom: 1px solid var(--border); }
.sos-title { font-weight: 600; }
.sos-model { font-size: 11px; color: var(--muted); background: var(--chip); padding: 2px 8px; border-radius: 999px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 160px; }
.sos-spacer { flex: 1; }
.sos-status { font-size: 12px; color: var(--muted); min-width: 14px; text-align: right; }
.sos-status .dot { display: inline-block; animation: sos-bounce 1.4s infinite ease-in-out; }
.sos-status .dot:nth-child(2) { animation-delay: .2s; }
.sos-status .dot:nth-child(3) { animation-delay: .4s; }
@keyframes sos-bounce { 0%,60%,100% { transform: translateY(0); opacity:.5 } 30% { transform: translateY(-4px); opacity:1 } }
.sos-body { padding: 12px; overflow: auto; white-space: normal; word-break: break-word; }
.sos-body p { margin: 0 0 8px; }
.sos-body ul, .sos-body ol { margin: 0 0 8px; padding-left: 20px; }
.sos-body li { margin: 2px 0; }
.sos-body h1,.sos-body h2,.sos-body h3 { margin: 6px 0; font-size: 1.05em; }
.sos-body code { background: var(--chip); padding: 1px 4px; border-radius: 4px; font-family: ui-monospace, Consolas, monospace; font-size: .92em; }
.sos-body pre { background: var(--chip); padding: 8px; border-radius: 8px; overflow: auto; }
.sos-body pre code { background: none; padding: 0; }
.sos-body a { color: var(--accent); }
.sos-reason { border-bottom: 1px solid var(--border); }
.sos-reason summary { cursor: pointer; padding: 8px 12px; font-size: 12px; color: var(--muted); }
.sos-reason-body { padding: 0 12px 10px; font-size: 12px; color: var(--muted); white-space: pre-wrap; max-height: 160px; overflow: auto; }
.sos-source summary { cursor: pointer; padding: 8px 12px; font-size: 12px; color: var(--muted); }
.sos-source-body { padding: 0 12px 10px; font-size: 12px; color: var(--muted); white-space: pre-wrap; max-height: 120px; overflow: auto; }
.sos-error { margin: 12px; padding: 8px 10px; border-radius: 8px; background: var(--err-bg); color: var(--err-fg); }
.sos-foot { display: flex; gap: 8px; align-items: center; padding: 10px 12px; border-top: 1px solid var(--border); flex-wrap: wrap; }
.sos-btn { font: inherit; font-size: 13px; cursor: pointer; border: 1px solid var(--border); background: var(--bg); color: var(--fg); border-radius: 8px; padding: 6px 12px; }
.sos-btn:hover { background: var(--chip); }
.sos-btn.primary { border-color: transparent; background: var(--accent); color: #fff; }
.sos-icon { border: none; background: none; color: var(--muted); cursor: pointer; font-size: 18px; line-height: 1; padding: 2px 6px; border-radius: 6px; }
.sos-icon:hover { background: var(--chip); color: var(--fg); }
.sos-grow { flex: 1; }
[hidden] { display: none !important; }
`;

export function applyStyles(root: ShadowRoot, css: string): void {
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
  } catch {
    const style = document.createElement('style');
    style.textContent = css;
    root.appendChild(style);
  }
}
