import { renderMarkdown } from './markdown.mjs';

const UNKNOWN = '미정';
const STATUS_LABELS = Object.freeze({
  planned: '예정',
  upcoming: '예정',
  ongoing: '진행 중',
  'in-progress': '진행 중',
  in_progress: '진행 중',
  active: '진행 중',
  completed: '완료',
  complete: '완료',
  done: '완료',
  paused: '중단',
  'on-hold': '중단',
  unknown: UNKNOWN,
});

const text = value => (typeof value === 'string' ? value.trim() : '');

function statusLabel(status) {
  const value = text(status);
  if (!value) return UNKNOWN;
  return STATUS_LABELS[value.toLowerCase()] ?? value;
}

export function formatPeriod(period) {
  if (!period || typeof period !== 'object' || Array.isArray(period)) return UNKNOWN;
  const start = text(period.start);
  const end = text(period.end);
  const status = statusLabel(period.status);
  if (start && end) return `${start} – ${end}`;
  if (start) return status === UNKNOWN ? `${start} –` : `${start} – ${status}`;
  if (end) return `– ${end}`;
  return status;
}

export function formatClient(client) {
  return text(client) || UNKNOWN;
}

export function formatUrl(value) {
  const raw = text(value);
  if (!raw) return '';
  try {
    const url = new URL(raw);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

export function normalizeProjects(data) {
  if (!Array.isArray(data)) throw new Error('프로젝트 데이터는 배열이어야 합니다.');
  return data.map((entry, index) => {
    const project = entry && typeof entry === 'object' && !Array.isArray(entry) ? entry : {};
    return {
      id: `project-${index + 1}`,
      number: String(index + 1).padStart(2, '0'),
      name: text(project.name) || '프로젝트',
      summary: text(project.summary),
      thumbnail: text(project.thumbnail),
      url: formatUrl(project.url),
      period: formatPeriod(project.period),
      client: formatClient(project.client),
      description: typeof project.description === 'string' ? project.description : '',
    };
  });
}

const SITE_ROOT = new URL('../../', import.meta.url);
const FALLBACK_THUMBNAIL = new URL('../images/project-01.svg', import.meta.url).href;

function resolveThumbnail(value) {
  if (!value) return FALLBACK_THUMBNAIL;
  try {
    const url = new URL(value, SITE_ROOT);
    return ['http:', 'https:', 'file:'].includes(url.protocol) ? url.href : FALLBACK_THUMBNAIL;
  } catch {
    return FALLBACK_THUMBNAIL;
  }
}

function element(tag, className, textContent) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (textContent !== undefined) node.textContent = textContent;
  return node;
}

function icon(symbol) {
  const span = element('span', '', symbol);
  span.setAttribute('aria-hidden', 'true');
  return span;
}

function createThumbnail(project) {
  const img = document.createElement('img');
  img.className = 'project-thumbnail';
  img.width = 960;
  img.height = 600;
  img.decoding = 'async';
  img.alt = `${project.name} 썸네일`;
  img.src = resolveThumbnail(project.thumbnail);
  img.addEventListener('error', () => {
    if (img.src === FALLBACK_THUMBNAIL) return;
    img.src = FALLBACK_THUMBNAIL;
  });
  return img;
}

function createMeta(project, { showUrl = false } = {}) {
  const list = element('dl', 'project-meta');
  for (const [label, value] of [['진행 기간', project.period], ['발주사', project.client]]) {
    const row = document.createElement('div');
    row.append(element('dt', '', label), element('dd', '', value));
    list.append(row);
  }
  if (showUrl && project.url) {
    const row = document.createElement('div');
    const link = element('a', '', project.url);
    link.href = project.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.append(icon(' ↗'));
    const value = document.createElement('dd');
    value.append(link);
    row.append(element('dt', '', '링크'), value);
    list.append(row);
  }
  return list;
}

function createCard(project) {
  const card = element('article', 'project-card');
  card.append(createThumbnail(project));

  const body = element('div', 'project-card-body');
  body.append(element('p', 'eyebrow', `PROJECT / ${project.number}`));

  const heading = document.createElement('h3');
  const open = element('button', 'project-open', project.name);
  open.type = 'button';
  open.dataset.projectOpen = project.id;
  open.setAttribute('aria-haspopup', 'dialog');
  open.setAttribute('aria-controls', project.id);
  open.append(icon('↗'));
  heading.append(open);
  body.append(heading);

  if (project.summary) body.append(element('p', 'project-summary', project.summary));
  body.append(createMeta(project));

  const more = element('span', 'project-card-link', '자세히 보기 ');
  more.setAttribute('aria-hidden', 'true');
  more.append(icon('→'));
  body.append(more);

  card.append(body);
  return card;
}

function createDialog(project) {
  const dialog = element('dialog', 'project-dialog');
  dialog.id = project.id;
  dialog.setAttribute('aria-labelledby', `${project.id}-title`);

  const toolbar = element('div', 'project-dialog-toolbar');
  const close = element('button', 'project-close', '닫기 ');
  close.type = 'button';
  close.dataset.projectClose = '';
  close.autofocus = true;
  close.append(icon('×'));
  toolbar.append(element('span', '', `PROJECT / ${project.number}`), close);

  const body = element('div', 'project-dialog-body');
  body.append(element('p', 'eyebrow', `PROJECT / ${project.number}`));
  const title = element('h2', '', project.name);
  title.id = `${project.id}-title`;
  body.append(title, createMeta(project, { showUrl: true }));

  const descriptionHtml = renderMarkdown(project.description);
  if (descriptionHtml) {
    const description = element('div', 'project-description');
    description.innerHTML = descriptionHtml;
    body.append(description);
  }

  dialog.append(toolbar, createThumbnail(project), body);
  return dialog;
}

function bindDialog(button, dialog) {
  button.addEventListener('click', () => {
    if (dialog.open) return;
    dialog.showModal();
    document.documentElement.classList.add('project-modal-open');
  });

  const close = dialog.querySelector('[data-project-close]');
  close?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('project-modal-open');
    button.focus({ preventScroll: true });
  });

  // Close only when both the press and release happen on the backdrop.
  const outside = event => {
    const rect = dialog.getBoundingClientRect();
    return event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom;
  };
  let pressedOutside = false;
  dialog.addEventListener('pointerdown', event => { pressedOutside = event.target === dialog && outside(event); });
  dialog.addEventListener('click', event => {
    if (pressedOutside && event.target === dialog && outside(event)) dialog.close();
    pressedOutside = false;
  });
}

function renderProjects(projects, grid, dialogRoot) {
  const cards = document.createDocumentFragment();
  const dialogs = document.createDocumentFragment();
  for (const project of projects) {
    cards.append(createCard(project));
    dialogs.append(createDialog(project));
  }
  grid.replaceChildren(cards);
  dialogRoot.replaceChildren(dialogs);

  for (const button of grid.querySelectorAll('[data-project-open]')) {
    const dialog = document.getElementById(button.dataset.projectOpen);
    if (dialog) bindDialog(button, dialog);
  }
}

async function initPortfolio() {
  const grid = document.querySelector('[data-portfolio-grid]');
  const status = document.querySelector('[data-portfolio-status]');
  const count = document.querySelector('[data-portfolio-count]');
  const dialogRoot = document.querySelector('[data-portfolio-dialogs]');
  if (!grid || !status || !dialogRoot) return;

  status.hidden = false;
  status.textContent = '프로젝트 정보를 불러오는 중…';

  try {
    const response = await fetch(new URL('../portpolio.json', import.meta.url), { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const projects = normalizeProjects(await response.json());
    renderProjects(projects, grid, dialogRoot);
    if (count) count.textContent = `PROJECTS / ${String(projects.length).padStart(2, '0')}`;
    if (projects.length === 0) {
      status.textContent = '등록된 프로젝트가 없습니다.';
    } else {
      status.hidden = true;
      status.textContent = '';
    }
  } catch (error) {
    console.error('Failed to load portfolio data', error);
    status.hidden = false;
    status.textContent = '프로젝트 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';
  }
}

if (typeof document !== 'undefined') {
  initPortfolio();
}
