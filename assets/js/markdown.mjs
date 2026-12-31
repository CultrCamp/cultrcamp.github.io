// Small dependency-free Markdown renderer for portfolio descriptions.
// Raw HTML is escaped; only a safe subset of Markdown is converted to HTML.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ESCAPES[character]);
}

function safeUrl(raw) {
  const value = raw.trim();
  if (!value || value.startsWith('//')) return null;
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(value);
  if (scheme && !['http', 'https', 'mailto', 'tel'].includes(scheme[1].toLowerCase())) return null;
  return value;
}

function renderEmphasis(html) {
  return html
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_\n]+)__/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/(^|[^\p{L}\p{N}_])_([^_\n]+)_/gu, '$1<em>$2</em>')
    .replace(/~~([^~\n]+)~~/g, '<del>$1</del>');
}

function renderInline(source) {
  const tokens = [];
  const stash = html => {
    tokens.push(html);
    return `\u0000${tokens.length - 1}\u0000`;
  };

  let html = escapeHtml(source);

  // Code spans stay literal.
  html = html.replace(/`([^`\n]+)`/g, (_, code) => stash(`<code>${code}</code>`));

  // Images and links are stashed before emphasis so URLs and labels are not altered.
  html = html.replace(/!\[([^\]\n]*)\]\(([^)\s]+)\)/g, (match, alt, url) => {
    const src = safeUrl(url);
    if (!src) return match;
    return stash(`<img src="${src}" alt="${alt}" loading="lazy">`);
  });
  html = html.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (match, label, url) => {
    const href = safeUrl(url);
    if (!href) return match;
    return stash(`<a href="${href}">${renderEmphasis(label)}</a>`);
  });

  html = html.replace(/ {2,}\n/g, '<br>\n').replace(/\\\n/g, '<br>\n');
  html = renderEmphasis(html);

  // Resolve stashed tokens, including tokens nested inside link labels.
  let previous;
  do {
    previous = html;
    html = html.replace(/\u0000(\d+)\u0000/g, (_, index) => tokens[Number(index)] ?? '');
  } while (html !== previous);

  return html;
}

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([\w-]*)\s*$/;
const HEADING = /^ {0,3}(#{1,6})\s+(.*)$/;
const HR = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
const QUOTE = /^ {0,3}>/;
const LIST = /^ {0,3}([-*+]|\d+[.)])\s+(.*)$/;

function isBlockStart(line) {
  return FENCE.test(line) || HEADING.test(line) || HR.test(line) || QUOTE.test(line) || LIST.test(line);
}

export function renderMarkdown(source) {
  if (typeof source !== 'string' || !source.trim()) return '';
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const output = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (!line.trim()) {
      index += 1;
      continue;
    }

    const fence = line.match(FENCE);
    if (fence) {
      const marker = fence[1][0];
      const length = fence[1].length;
      const language = fence[2];
      const code = [];
      index += 1;
      const close = new RegExp(`^ {0,3}${marker}{${length},}\\s*$`);
      while (index < lines.length && !close.test(lines[index])) {
        code.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      const className = language ? ` class="language-${escapeHtml(language)}"` : '';
      output.push(`<pre><code${className}>${escapeHtml(code.join('\n'))}</code></pre>`);
      continue;
    }

    const heading = line.match(HEADING);
    if (heading) {
      // Shift levels down so headings sit below the dialog's h2 project title.
      const level = Math.min(6, heading[1].length + 1);
      const text = heading[2].replace(/\s+#+\s*$/, '');
      output.push(`<h${level}>${renderInline(text)}</h${level}>`);
      index += 1;
      continue;
    }

    if (HR.test(line)) {
      output.push('<hr>');
      index += 1;
      continue;
    }

    if (QUOTE.test(line)) {
      const quoted = [];
      while (index < lines.length && QUOTE.test(lines[index])) {
        quoted.push(lines[index].replace(/^ {0,3}>\s?/, ''));
        index += 1;
      }
      output.push(`<blockquote>${renderMarkdown(quoted.join('\n'))}</blockquote>`);
      continue;
    }

    const list = line.match(LIST);
    if (list) {
      const ordered = /\d/.test(list[1]);
      const items = [];
      while (index < lines.length) {
        const item = lines[index].match(LIST);
        if (!item || /\d/.test(item[1]) !== ordered) break;
        let text = item[2];
        index += 1;
        while (index < lines.length && lines[index].trim() && !isBlockStart(lines[index])) {
          text += `\n${lines[index].trim()}`;
          index += 1;
        }
        items.push(`<li>${renderInline(text)}</li>`);
      }
      const tag = ordered ? 'ol' : 'ul';
      output.push(`<${tag}>${items.join('')}</${tag}>`);
      continue;
    }

    const paragraph = [line];
    index += 1;
    while (index < lines.length && lines[index].trim() && !isBlockStart(lines[index])) {
      paragraph.push(lines[index]);
      index += 1;
    }
    output.push(`<p>${renderInline(paragraph.join('\n'))}</p>`);
  }

  return output.join('\n');
}
