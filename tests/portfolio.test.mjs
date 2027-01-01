import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { formatClient, formatPeriod, formatUrl, normalizeProjects } from '../assets/js/portfolio.js';

test('formats project period and client values', () => {
  assert.equal(formatPeriod({ start: null, end: null, status: 'unknown' }), '미정');
  assert.equal(formatPeriod({ start: '2026-01', end: '2026-03', status: 'completed' }), '2026-01 – 2026-03');
  assert.equal(formatPeriod({ start: '2026-01', end: null, status: 'ongoing' }), '2026-01 – 진행 중');
  assert.equal(formatPeriod({ start: null, end: '2026-03', status: 'completed' }), '– 2026-03');
  assert.equal(formatPeriod({ start: null, end: null, status: 'ongoing' }), '진행 중');
  assert.equal(formatPeriod(null), '미정');
  assert.equal(formatClient(null), '미정');
  assert.equal(formatClient('  '), '미정');
  assert.equal(formatClient('Cultr.Camp'), 'Cultr.Camp');
});

test('normalizes projects from JSON with fallbacks', () => {
  const projects = normalizeProjects([
    {
      name: '프로젝트 A',
      summary: '요약',
      thumbnail: '/assets/images.svg',
      period: { start: null, end: null, status: 'unknown' },
      client: null,
      description: '## 개요\n\n본문',
    },
    null,
  ]);
  assert.equal(projects.length, 2);
  assert.deepEqual(projects[0], {
    id: 'project-1',
    number: '01',
    name: '프로젝트 A',
    summary: '요약',
    thumbnail: '/assets/images.svg',
    url: '',
    period: '미정',
    client: '미정',
    description: '## 개요\n\n본문',
  });
  assert.equal(projects[1].id, 'project-2');
  assert.equal(projects[1].name, '프로젝트');
  assert.throws(() => normalizeProjects({}), /배열/);
});

test('normalizes project links and drops unsupported URLs', () => {
  const [linked, unlinked, unsafe, relative] = normalizeProjects([
    { url: 'https://github.com/CultrCamp/PDA' },
    { url: null },
    { url: 'javascript:alert(1)' },
    { url: '/portfolio/' },
  ]);
  assert.equal(linked.url, 'https://github.com/CultrCamp/PDA');
  assert.equal(unlinked.url, '');
  assert.equal(unsafe.url, '');
  assert.equal(relative.url, '');
  assert.equal(formatUrl('  '), '');
  assert.equal(formatUrl('http://example.com'), 'http://example.com/');
});

test('portfolio page is a data-driven shell', async () => {
  const html = await readFile(new URL('../portfolio/index.html', import.meta.url), 'utf8');
  assert.match(html, /data-portfolio-grid/);
  assert.match(html, /data-portfolio-status/);
  assert.match(html, /assets\/js\/portfolio\.js/);
  assert.doesNotMatch(html, /PLACEHOLDER/);
});
