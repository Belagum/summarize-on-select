// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig
//
// Minimal, safe Markdown renderer: builds DOM nodes (never innerHTML of model text).
// Supports headings, bullet/ordered lists, code fences, and inline bold/italic/code/links.

function safeHref(url: string): string | null {
  try {
    const u = new URL(url, location.href);
    return ['http:', 'https:', 'mailto:'].includes(u.protocol) ? u.href : null;
  } catch {
    return null;
  }
}

function renderInline(text: string, parent: Node): void {
  const re =
    /(\*\*([^*]+)\*\*)|(\*([^*]+)\*)|(?<![\w])(_([^_]+)_)(?![\w])|(`([^`]+)`)|(\[([^\]]+)\]\(([^)]+)\))/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    if (match.index > last) parent.appendChild(document.createTextNode(text.slice(last, match.index)));
    if (match[2] !== undefined) {
      const el = document.createElement('strong');
      el.textContent = match[2];
      parent.appendChild(el);
    } else if (match[4] !== undefined || match[6] !== undefined) {
      const el = document.createElement('em');
      el.textContent = (match[4] ?? match[6]) as string;
      parent.appendChild(el);
    } else if (match[8] !== undefined) {
      const el = document.createElement('code');
      el.textContent = match[8];
      parent.appendChild(el);
    } else if (match[10] !== undefined) {
      const href = safeHref(match[11] as string);
      if (href) {
        const a = document.createElement('a');
        a.href = href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = match[10];
        parent.appendChild(a);
      } else {
        parent.appendChild(document.createTextNode(match[10]));
      }
    }
    last = re.lastIndex;
  }
  if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
}

export function renderMarkdown(container: HTMLElement, text: string): void {
  container.textContent = '';
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  let i = 0;

  const flushList = (ordered: boolean, items: string[]) => {
    const list = document.createElement(ordered ? 'ol' : 'ul');
    for (const item of items) {
      const li = document.createElement('li');
      renderInline(item, li);
      list.appendChild(li);
    }
    container.appendChild(list);
  };

  while (i < lines.length) {
    const line = lines[i] ?? '';

    if (line.startsWith('```')) {
      const buf: string[] = [];
      i++;
      while (i < lines.length && !(lines[i] ?? '').startsWith('```')) buf.push(lines[i] ?? '');
      i++;
      const pre = document.createElement('pre');
      const code = document.createElement('code');
      code.textContent = buf.join('\n');
      pre.appendChild(code);
      container.appendChild(pre);
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      const level = Math.min(3, heading[1]!.length);
      const h = document.createElement(`h${level}`);
      renderInline(heading[2] ?? '', h);
      container.appendChild(h);
      i++;
      continue;
    }

    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i] ?? '')) {
        items.push((lines[i] ?? '').replace(/^\s*[-*+]\s+/, ''));
        i++;
      }
      flushList(false, items);
      continue;
    }

    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i] ?? '')) {
        items.push((lines[i] ?? '').replace(/^\s*\d+[.)]\s+/, ''));
        i++;
      }
      flushList(true, items);
      continue;
    }

    if (line.trim() === '') {
      i++;
      continue;
    }

    const para: string[] = [];
    while (i < lines.length && (lines[i] ?? '').trim() !== '' && !/^\s*([-*+]|\d+[.)])\s+/.test(lines[i] ?? '') && !(lines[i] ?? '').startsWith('#') && !(lines[i] ?? '').startsWith('```')) {
      para.push(lines[i] ?? '');
      i++;
    }
    const p = document.createElement('p');
    renderInline(para.join('\n'), p);
    container.appendChild(p);
  }
}
