import test from 'node:test';
import assert from 'node:assert/strict';
import { renderMarkdown } from '../assets/js/markdown.mjs';

test('renders the portfolio markdown template with headings, paragraphs and lists', () => {
  const html = renderMarkdown('## 프로젝트 개요\n\n프로젝트 소개\n\n## 주요 기능\n\n- 핵심 기능\n- 두 번째 기능');
  assert.equal(html, '<h3>프로젝트 개요</h3>\n<p>프로젝트 소개</p>\n<h3>주요 기능</h3>\n<ul><li>핵심 기능</li><li>두 번째 기능</li></ul>');
});

test('renders inline formatting and escapes link query strings', () => {
  const html = renderMarkdown('**굵게** *기울임* `코드` [링크](https://example.com/?a=1&b=2)');
  assert.equal(html, '<p><strong>굵게</strong> <em>기울임</em> <code>코드</code> <a href="https://example.com/?a=1&amp;b=2">링크</a></p>');
});

test('escapes raw HTML and rejects unsafe link schemes', () => {
  const html = renderMarkdown('<script>alert("x")</script>\n\n[위험](javascript:alert)');
  assert.ok(!html.includes('<script>'));
  assert.match(html, /&lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt;/);
  assert.ok(!html.includes('href="javascript:'));
  assert.ok(!html.includes('<a '));
});

test('renders code blocks, quotes and ordered lists', () => {
  const html = renderMarkdown('> 인용문\n\n1. 첫째\n2. 둘째\n\n```js\nconst x = "<tag>";\n```');
  assert.equal(html, '<blockquote><p>인용문</p></blockquote>\n<ol><li>첫째</li><li>둘째</li></ol>\n<pre><code class="language-js">const x = &quot;&lt;tag&gt;&quot;;</code></pre>');
});

test('renders images only with safe URLs', () => {
  const html = renderMarkdown('![도표](/assets/images/diagram.svg) ![위험](javascript:x)');
  assert.equal(html, '<p><img src="/assets/images/diagram.svg" alt="도표" loading="lazy"> ![위험](javascript:x)</p>');
});

test('keeps markdown inside code spans literal', () => {
  const html = renderMarkdown('`**not bold**` and **bold**');
  assert.equal(html, '<p><code>**not bold**</code> and <strong>bold</strong></p>');
});
