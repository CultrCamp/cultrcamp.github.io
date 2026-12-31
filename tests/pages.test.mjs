import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const pages = ['index.html', 'services/development/index.html', 'services/ai-agents/index.html', 'services/integration/index.html', 'process/index.html', 'contact/index.html', 'portfolio/index.html'];

test('every generated page has crawlable content, a unique title and one main heading', async () => {
  const titles = new Set();
  for (const page of pages) {
    const html = await readFile(path.join(root, page), 'utf8');
    assert.match(html, /<html lang="ko">/);
    assert.equal([...html.matchAll(/<h1[ >]/g)].length, 1, page);
    assert.match(html, /<meta name="description" content="[^"]+"/);
    assert.match(html, /<main id="main">/);
    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    assert.ok(!titles.has(title), `Duplicate title: ${page}`);
    titles.add(title);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length, `Duplicate IDs: ${page}`);
  }
});

test('all local links, fragments, scripts and styles resolve', async () => {
  for (const page of pages) {
    const url = new URL(page, new URL('../', import.meta.url));
    const html = await readFile(url, 'utf8');
    for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:|data:)/.test(href)) continue;
      const resolved = new URL(href, url);
      let target = fileURLToPath(resolved);
      if ((await stat(target)).isDirectory()) target = path.join(target, 'index.html');
      assert.ok((await stat(target)).isFile(), `${page}: ${href}`);
      if (resolved.hash) {
        const destination = await readFile(target, 'utf8');
        assert.ok(destination.includes(`id="${resolved.hash.slice(1)}"`), `${page}: missing ${href}`);
      }
    }
  }
});

test('contact page ships no complete email address and uses the mailto flow', async () => {
  const files = ['contact/index.html', 'assets/js/site.js', 'assets/js/inquiry.mjs'];
  const emailPattern = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;
  for (const file of files) {
    const text = await readFile(path.join(root, file), 'utf8');
    assert.equal(text.match(emailPattern), null, `${file} must not contain a complete email address`);
  }
  const html = await readFile(path.join(root, 'contact/index.html'), 'utf8');
  assert.doesNotMatch(html, /turnstile/i);
  const script = await readFile(path.join(root, 'assets/js/site.js'), 'utf8');
  assert.doesNotMatch(script, /turnstile\.mjs|sendInquiry/);
  assert.match(script, /inquiryMailto\(inquiry\)/);
});

test('consultation cannot submit a native GET or expose data in query parameters', async () => {
  const html = await readFile(path.join(root, 'contact/index.html'), 'utf8');
  assert.match(html, /<form id="inquiry-form" method="post" action="\.\/">/);
  assert.match(html, /<fieldset disabled>/);
  assert.match(html, /<noscript>/);
  assert.match(html, /id="privacy-consent"[^>]*required/);
  const script = await readFile(path.join(root, 'assets/js/site.js'), 'utf8');
  assert.doesNotMatch(script, /localStorage|sessionStorage|innerHTML/);
  assert.match(script, /reviewText\.textContent = inquirySummary/);
});
