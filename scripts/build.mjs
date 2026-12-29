import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { portfolioContent } from './portfolio.mjs';

const root = new URL('../', import.meta.url);
const brandColor = '#004c8e';
const logoBytes = await readFile(new URL('assets/brand/logo.png', root));
if (logoBytes.length < 24 || !logoBytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
  throw new Error('The brand logo must be a PNG image.');
}
const logoWidth = logoBytes.readUInt32BE(16);
const logoHeight = logoBytes.readUInt32BE(20);

function logoImage(base, className = 'brand-logo') {
  return `<img class="${className}" src="${base}assets/brand/logo.png" width="${logoWidth}" height="${logoHeight}" alt="" decoding="async">`;
}

await writeFile(new URL('assets/favicon.svg', root), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${brandColor}"/><image width="64" height="64" preserveAspectRatio="xMidYMid meet" href="data:image/png;base64,${logoBytes.toString('base64')}"/></svg>\n`);

const arrow = '<span aria-hidden="true">↗</span>';
const services = [
  {
    slug: 'development', number: '01', tag: 'SOFTWARE DEVELOPMENT', short: '서비스 개발',
    title: '웹·앱·업무 시스템 개발', headline: '아이디어를 서비스로.<br>필요한 기능을 확실하게.',
    description: '신규 서비스의 첫 출시부터 기존 제품의 개선까지. 고객 경험과 업무 흐름을 바탕으로 웹·앱·업무 시스템을 설계하겠습니다.',
    card: '새로운 제품을 출시하고 기존 서비스의 사용 경험을 개선하겠습니다.',
    tags: ['웹·모바일', '업무 시스템', '서비스 고도화'],
    situations: [ ['출시할 서비스가 있을 때', '아이디어와 요구사항을 정리하고 첫 출시에 필요한 기능부터 범위를 잡겠습니다.'], ['수작업을 시스템으로 바꿀 때', '흩어진 업무 흐름을 정리해 관리자 화면과 업무 도구로 연결하겠습니다.'], ['기존 제품을 개선할 때', '현재 구조와 사용 경험을 검토해 개선할 기능과 전환 순서를 정하겠습니다.'] ],
    scope: [ ['기획·설계', '핵심 사용자 흐름, 기능 목록, 화면 구조와 기술 구성을 정리하겠습니다.'], ['웹·앱 구현', '사용자 화면, 관리자 기능, 필요한 서버와 데이터 연동을 구현하겠습니다.'], ['출시·인수인계', '검증과 배포를 진행하고 운영에 필요한 문서와 인수인계 범위를 협의하겠습니다.'] ],
    outputs: ['요구사항과 구현 범위', '화면·기술 구성 문서', '협의된 범위의 소스 코드', '배포·운영 인수인계 자료'],
    prepare: '주요 사용자, 필요한 기능, 참고 서비스, 현재 운영 환경을 알려 주세요. 기획서가 없어도 상담을 시작할 수 있습니다.',
    boundary: '디자인, 데이터 이전, 외부 서비스 이용료와 출시 후 유지보수는 프로젝트에 따라 포함 여부를 협의하겠습니다.',
  },
  {
    slug: 'ai-agents', number: '02', tag: 'AI AGENTS & AUTOMATION', short: 'AI 에이전트',
    title: 'AI 에이전트·업무 자동화', headline: '반복 업무에 AI를.<br>실제 업무 흐름 안으로.',
    description: '문서를 찾고 정보를 정리하며 기존 시스템을 조회하는 업무부터 시작하겠습니다. AI를 적용할 범위를 정하고 작은 검증을 거쳐 운영까지 연결하겠습니다.',
    card: '문서와 시스템을 연결해 반복되는 업무에 AI를 적용하겠습니다.',
    tags: ['문서 기반 응답', '업무 자동화', '시스템 연동'],
    situations: [ ['문서를 찾는 시간이 길 때', '업무 문서를 바탕으로 질문에 답하고 확인할 근거를 함께 제시하는 흐름을 검토하겠습니다.'], ['문의 처리가 반복될 때', '문의 분류, 관련 정보 조회, 답변 초안 작성의 자동화 가능성을 확인하겠습니다.'], ['정보 취합이 번거로울 때', '기존 시스템의 정보를 조회하고 정리해 보고서 초안을 만드는 업무를 검토하겠습니다.'] ],
    scope: [ ['도입 진단', '업무 흐름, 데이터 접근 범위, 자동화의 이점과 제약을 함께 정리하겠습니다.'], ['파일럿 검증', '한 가지 업무와 평가 기준을 정해 정확성, 사용성, 처리 비용을 확인하겠습니다.'], ['운영 설계', '권한, 사람의 승인 지점, 실패 시 대응, 모니터링 방식을 설계하겠습니다.'] ],
    outputs: ['업무·데이터 적용 범위', '파일럿과 평가 시나리오', '연동·승인 흐름 문서', '운영 전환 검토 결과'],
    prepare: '반복되는 업무의 예시, 활용할 문서 종류, 연동 대상과 데이터 접근 조건을 알려 주세요. 상담 단계에서는 비밀정보나 원본 고객 데이터를 보내지 않아도 됩니다.',
    boundary: '정확도·절감 효과·처리 비용은 실제 데이터와 평가를 통해 확인하겠습니다. 외부 모델 사용, 모델 이용료, 데이터 처리 환경은 별도로 협의하겠습니다.',
  },
  {
    slug: 'integration', number: '03', tag: 'INTEGRATION & OPERATIONS', short: '시스템 연동',
    title: '시스템 연동·운영 개선', headline: '흩어진 시스템을 연결하고<br>운영 흐름을 만들겠습니다.',
    description: '장비와 데이터, 기존 시스템과 신규 서비스를 연결하겠습니다. 현재 환경을 살피고 데이터가 흐르는 경로와 운영 방식을 함께 설계하겠습니다.',
    card: '장비·데이터·레거시 시스템을 연결하고 운영 구조를 개선하겠습니다.',
    tags: ['IoT·장비', 'API·데이터', '운영 개선'],
    situations: [ ['장비 데이터를 활용할 때', '장비와 센서에서 나오는 데이터를 수집하고 서비스에서 사용할 흐름을 설계하겠습니다.'], ['시스템이 나뉘어 있을 때', '기존 API와 데이터 구조를 검토하고 중복 작업을 줄일 연결 방법을 정하겠습니다.'], ['운영 구조를 개선할 때', '현재 배포와 장애 확인 방식을 살펴보고 개선 우선순위를 정하겠습니다.'] ],
    scope: [ ['환경·연동 진단', '프로토콜, 데이터 형식, 접근 조건과 기존 운영 환경을 확인하겠습니다.'], ['데이터 흐름 구현', 'MQTT, CoAP, HTTP API 등 환경에 맞는 수집·가공·전달 방식을 검토하겠습니다.'], ['운영 체계 정리', '관측 항목, 장애 대응, 배포·복구 절차와 인수인계 범위를 정리하겠습니다.'] ],
    outputs: ['현행 시스템과 연동 구성도', '데이터 규격·인터페이스 문서', '협의된 연동 기능', '운영·장애 대응 가이드'],
    prepare: '장비·시스템 종류, 사용 프로토콜, 데이터 예시의 형식, 현재 불편한 점을 알려 주세요. 접근 권한이나 인증정보는 상담 폼에 입력하지 마세요.',
    boundary: '장비 신규 개발, 현장 설치, 클라우드 비용, 상시 대응과 운영 대행은 범위에 따라 별도로 협의하겠습니다.',
  },
];

function serviceCards(base) {
  return services.map(s => `<a class="service-card" href="${base}services/${s.slug}/"><div class="card-top"><span class="index">${s.number}</span>${arrow}</div><p class="eyebrow">${s.tag}</p><h3>${s.title}</h3><p>${s.card}</p><div class="tags">${s.tags.map(t => `<span>${t}</span>`).join('')}</div><span class="card-link">서비스 살펴보기 <span aria-hidden="true">→</span></span></a>`).join('');
}

const steps = [
  ['DISCOVER', '문제와 목표 확인', '만들고 싶은 서비스와 해결할 업무, 현재 환경을 같이 살펴 보겠습니다.'],
  ['DEFINE', '범위와 방법 설계', '우선순위, 산출물, 일정과 비용 산정 기준을 정리하겠습니다.'],
  ['BUILD', '구현과 검증', '합의한 범위에 따라 구현하고 실제 사용 흐름으로 검증하겠습니다.'],
  ['OPERATE', '출시와 운영 연결', '배포와 인수인계를 진행하고 필요한 운영 지원을 협의하겠습니다.'],
];

function stepCards() {
  return steps.map(([en, title, description], i) => `<li><span class="step-number">0${i + 1}</span><p class="eyebrow">${en}</p><h3>${title}</h3><p>${description}</p></li>`).join('');
}

const faqs = [
  ['기획서가 없어도 상담할 수 있나요?', '네. 만들고 싶은 서비스나 해결하려는 문제를 알려 주시면 됩니다. 주요 사용자, 현재 불편한 점, 참고할 서비스가 있다면 함께 적어 주세요. 상담에서 필요한 정리 범위를 확인하겠습니다.'],
  ['개발 비용과 기간은 어떻게 정하나요?', '기능 범위, 화면 수, 연동 대상, 데이터 이전, 검증과 운영 조건을 확인한 뒤 산정하겠습니다. 상담 폼의 예산·일정은 계획을 파악하기 위한 정보이며, 확정 견적이나 납기 약속이 아닙니다.'],
  ['기존 서비스에 AI 기능만 추가할 수 있나요?', '가능 여부를 검토할 수 있습니다. 기존 시스템의 API, 데이터 접근 조건과 운영 환경을 먼저 확인하고 독립적인 파일럿으로 검증할지 서비스에 직접 연결할지 결정하겠습니다.'],
  ['AI가 모든 업무를 자동으로 처리하나요?', '업무의 특성과 오류의 영향을 먼저 확인하겠습니다. 초안 작성이나 조회부터 시작하고 외부 발송·데이터 변경처럼 영향이 큰 작업은 사람의 승인 단계를 포함하도록 범위를 설계하겠습니다.'],
  ['소스 코드와 운영 자료도 받을 수 있나요?', '전달할 소스 코드, 문서, 계정과 배포 자료의 범위를 계약 단계에서 정하겠습니다. 외부 서비스와 라이선스가 있는 구성 요소는 사용 조건을 함께 확인하겠습니다.'],
  ['출시 후 유지보수도 의뢰할 수 있나요?', '수정 대응, 기능 개선, 모니터링과 운영 지원의 범위를 별도로 협의하겠습니다. 대응 시간, 지원 방식, 클라우드와 외부 서비스 비용도 함께 정리하겠습니다.'],
  ['상담할 때 고객 데이터나 비밀번호가 필요한가요?', '아니요. 초기 상담에는 업무 설명과 데이터의 종류, 연동 대상 정도면 충분합니다. 비밀번호, API 키, 민감한 고객 정보는 상담 폼에 입력하지 마세요.'],
];

function faqList(items = faqs) {
  return `<div class="faq-list">${items.map(([q, a]) => `<details><summary>${q}<span aria-hidden="true">+</span></summary><p>${a}</p></details>`).join('')}</div>`;
}

function cta(base, service) {
  return `<section class="cta-section"><div class="container cta-inner"><div><p class="eyebrow">LET’S MAKE IT WORK</p><h2>다음 프로젝트,<br>함께 구체화해 볼까요?</h2><p>완성된 기획서가 없어도 괜찮습니다.<br>만들고 싶은 것과 해결할 문제부터 알려 주세요.</p></div><a class="button button-light" href="${base}contact/${service ? `?service=${service}` : ''}">프로젝트 상담하기 <span aria-hidden="true">↗</span></a></div></section>`;
}

function diagram() {
  return `<div class="system-diagram" role="img" aria-label="웹과 앱, 업무 시스템, 장비와 데이터를 연결하고 AI와 운영으로 이어지는 서비스 구조"><div class="diagram-top"><span class="tiny-dot"></span> CONNECTED BY DESIGN <span class="diagram-corner">↗</span></div><div class="diagram-inputs"><span><i aria-hidden="true">▤</i> 웹·앱</span><span><i aria-hidden="true">⌘</i> 업무 시스템</span><span><i aria-hidden="true">◇</i> 장비·데이터</span></div><div class="diagram-lines" aria-hidden="true"><span></span><span></span><span></span></div><div class="diagram-core">${logoImage('', 'core-logo')}<div><strong>아이디어에서 실제 운영까지</strong><small>DESIGN / BUILD / CONNECT</small></div><span class="core-star" aria-hidden="true">✳</span></div><div class="diagram-trunk" aria-hidden="true"></div><div class="diagram-outputs"><span><b aria-hidden="true">✳</b> AI 에이전트</span><span><b aria-hidden="true">↗</b> 서비스 운영</span></div><p class="diagram-caption"><span class="tiny-dot"></span> 하나의 기능부터, 서로 연결되는 시스템까지.</p></div>`;
}

function layout({ title, description, base, active, content }) {
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="${brandColor}"><title>${title} | Cultr.Camp</title><meta name="description" content="${description}"><meta property="og:type" content="website"><meta property="og:title" content="${title} | Cultr.Camp"><meta property="og:description" content="${description}"><meta property="og:locale" content="ko_KR"><link rel="icon" type="image/svg+xml" href="${base}assets/favicon.svg"><link rel="stylesheet" href="${base}assets/css/site.css"><script type="module" src="${base}assets/js/site.js"></script></head>
<body><a class="skip-link" href="#main">본문으로 건너뛰기</a><header class="site-header"><div class="container header-inner"><a class="brand" href="${base}" aria-label="Cultr.Camp 홈">${logoImage(base)}</a><button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" hidden>메뉴 <span aria-hidden="true">☰</span></button><nav id="site-nav" aria-label="주 메뉴"><a href="${base}#services"${active === 'services' ? ' aria-current="true"' : ''}>서비스</a><a href="${base}portfolio/"${active === 'portfolio' ? ' aria-current="page"' : ''}>포트폴리오</a><a href="${base}process/"${active === 'process' ? ' aria-current="page"' : ''}>진행 방식·FAQ</a><a class="nav-cta" href="${base}contact/"${active === 'contact' ? ' aria-current="page"' : ''}>프로젝트 상담 <span aria-hidden="true">↗</span></a></nav></div></header><main id="main">${content}</main><footer class="site-footer"><div class="container footer-top"><a class="brand" href="${base}">${logoImage(base)}<span>Cultr.Camp</span></a><p>아이디어에서 서비스로.<br>연결에서 운영으로.</p><div class="footer-links"><a href="${base}services/development/">서비스 개발</a><a href="${base}services/ai-agents/">AI 에이전트</a><a href="${base}services/integration/">시스템 연동</a><a href="${base}portfolio/">포트폴리오</a><a href="${base}contact/">프로젝트 상담</a></div></div><div class="container footer-bottom"><small>&copy; Cultr.Camp, all rights reserved.</small><span>SOFTWARE · AI · CONNECTED SYSTEMS</span></div></footer></body></html>\n`;
}

const home = `<section class="hero"><div class="container hero-grid"><div class="hero-copy"><p class="eyebrow"><span class="tiny-dot"></span> SOFTWARE & AI ENGINEERING</p><h1>서비스를 만들고,<br><span>업무를 연결하겠습니다.</span></h1><p class="hero-lead">웹·앱 개발부터 기존 시스템과 연결되는 AI 에이전트까지.<br class="desktop-break"> 기획, 구현, 운영에 필요한 기술을 함께 설계하겠습니다.</p><div class="hero-actions"><a class="button button-primary" href="contact/?service=development">서비스 개발 상담 <span aria-hidden="true">↗</span></a><a class="button button-outline" href="contact/?service=ai-agents">AI 업무 자동화 상담 <span aria-hidden="true">↗</span></a></div><a class="text-link hero-more" href="#services">우리에게 필요한 서비스 찾기 <span aria-hidden="true">↓</span></a></div>${diagram()}</div><div class="container hero-bottom"><span>FROM IDEA TO OPERATIONS</span><span>웹·앱 <b> / </b> AI 에이전트 <b> / </b> IoT·시스템 연동</span><span aria-hidden="true">SCROLL TO EXPLORE ↓</span></div></section>
<section class="section services-section" id="services"><div class="container"><div class="section-heading"><div><p class="eyebrow">WHAT WE DO</p><h2>지금 필요한 일부터,<br>다음 단계까지.</h2></div><p>새로운 서비스의 시작도, 반복 업무의 개선도.<br>목표에 맞는 범위와 방법을 함께 찾겠습니다.</p></div><div class="service-grid">${serviceCards('')}</div></div></section>
<section class="section approach-section"><div class="container approach-grid"><div><p class="eyebrow">BUILT TO CONNECT</p><h2>기능이 연결되는<br>흐름을 살펴 보겠습니다.</h2><p>사용자 화면과 업무 시스템, 데이터와 운영 환경까지.<br>필요한 연결을 먼저 이해하고 구현 방향을 정하겠습니다.</p><a class="text-link" href="services/integration/">시스템 연동 살펴보기 ${arrow}</a></div><div class="approach-list"><article><span>01 / CONTEXT</span><h3>현재 환경부터 살펴 보겠습니다.</h3><p>기존 서비스와 데이터, 장비와 업무 방식을 살펴보고 필요한 변화를 정리하겠습니다.</p></article><article><span>02 / VALIDATION</span><h3>작게 검증한 뒤 범위를 정하겠습니다.</h3><p>핵심 사용자 흐름이나 한 가지 업무부터 확인해 구현의 우선순위를 정하겠습니다.</p></article><article><span>03 / OPERATIONS</span><h3>출시 이후까지 함께 설계하겠습니다.</h3><p>인수인계, 관측과 장애 대응 등 실제 운영에 필요한 조건을 미리 확인하겠습니다.</p></article></div></div></section>
<section class="section process-section"><div class="container"><div class="section-heading"><div><p class="eyebrow">HOW WE WORK</p><h2>막연한 아이디어를<br>명확한 다음 단계로.</h2></div><a class="text-link" href="process/">진행 방식 자세히 보기 ${arrow}</a></div><ol class="steps">${stepCards()}</ol></div></section>
<section class="section"><div class="container faq-grid"><div><p class="eyebrow">BEFORE WE START</p><h2>궁금한 점을<br>먼저 확인하세요.</h2><a class="text-link" href="process/#faq">자주 묻는 질문 전체 보기 ${arrow}</a></div>${faqList(faqs.slice(0, 3))}</div></section>${cta('')}`;

await writePage('index.html', { title: '서비스 개발과 AI 업무 자동화', description: '웹·앱·업무 시스템 개발부터 AI 에이전트, IoT·시스템 연동까지. 기획·구현·운영을 연결하는 프로젝트를 상담하세요.', base: '', content: home });

for (const service of services) {
  const content = `<section class="page-hero"><div class="container"><nav class="breadcrumbs" aria-label="현재 위치"><a href="../../">홈</a><span aria-hidden="true">/</span><a href="../../#services">서비스</a><span aria-hidden="true">/</span><span>${service.short}</span></nav><div class="detail-hero-grid"><div><p class="eyebrow">${service.tag}</p><h1>${service.headline}</h1><p class="page-lead">${service.description}</p><a class="button button-primary" href="../../contact/?service=${service.slug}">이 서비스 상담하기 <span aria-hidden="true">↗</span></a></div><div class="detail-aside"><span class="large-index">${service.number}</span><p>${service.title}</p><div class="tags">${service.tags.map(t => `<span>${t}</span>`).join('')}</div></div></div></div></section>
  <section class="section"><div class="container"><div class="section-heading"><div><p class="eyebrow">WHEN TO START</p><h2>이런 고민이 있다면<br>함께 시작할 수 있습니다.</h2></div></div><div class="info-grid">${service.situations.map(([title, body], i) => `<article class="info-card"><span class="index">0${i + 1}</span><h3>${title}</h3><p>${body}</p></article>`).join('')}</div></div></section>
  <section class="section muted-section"><div class="container scope-grid"><div><p class="eyebrow">SCOPE OF WORK</p><h2>무엇을 함께<br>만들게 되나요?</h2><p>프로젝트의 목표와 환경에 따라<br>세부 구현 범위를 협의하겠습니다.</p></div><div class="scope-list">${service.scope.map(([title, body]) => `<article><h3>${title}</h3><p>${body}</p></article>`).join('')}</div></div></section>
  <section class="section"><div class="container deliverable-grid"><div><p class="eyebrow">DELIVERABLES</p><h2>결과물도<br>시작할 때 정하겠습니다.</h2><p>아래는 협의할 수 있는 산출물의 예시입니다.<br>최종 전달 범위는 계약 단계에서 확정하겠습니다.</p></div><ul class="deliverables">${service.outputs.map(t => `<li><span aria-hidden="true">↗</span>${t}</li>`).join('')}</ul></div><div class="container"><aside class="scope-note"><strong>범위 확인</strong><p>${service.boundary}</p></aside></div></section>
  <section class="section dark-section"><div class="container prepare-grid"><div><p class="eyebrow">READY TO TALK</p><h2>상담 전,<br>이 정도면 충분합니다.</h2></div><div><p class="page-lead">${service.prepare}</p><a class="text-link" href="../../process/">진행 방식·FAQ 확인하기 ${arrow}</a></div></div></section>
  <section class="section"><div class="container"><div class="section-heading"><div><p class="eyebrow">EXPLORE MORE</p><h2>다른 서비스도 살펴보세요.</h2></div></div><div class="related-grid">${services.filter(s => s.slug !== service.slug).map(s => `<a class="related-card" href="../${s.slug}/"><span class="eyebrow">${s.tag}</span><h3>${s.title} ${arrow}</h3><p>${s.card}</p></a>`).join('')}</div></div></section>${cta('../../', service.slug)}`;
  await writePage(`services/${service.slug}/index.html`, { title: service.title, description: service.description, base: '../../', active: 'services', content });
}

const processContent = `<section class="page-hero"><div class="container"><p class="eyebrow">HOW WE WORK</p><h1>함께 정하고,<br><span>확인하며 만들겠습니다.</span></h1><p class="page-lead">첫 상담부터 출시와 인수인계까지.<br>목표와 범위를 먼저 맞추고 각 단계에서 결과를 확인할 수 있도록 진행하겠습니다.</p><a class="text-link" href="#faq">자주 묻는 질문 바로 보기 ↓</a></div></section><section class="section"><div class="container"><div class="section-heading"><div><p class="eyebrow">PROJECT FLOW</p><h2>프로젝트의 네 단계.</h2></div><p>프로젝트의 성격에 따라 단계와 산출물을 조율하겠습니다.<br>일정과 비용은 범위를 확인한 뒤 협의하겠습니다.</p></div><ol class="process-timeline">${steps.map(([en, title, body], i) => `<li><span class="step-number">0${i + 1}</span><div><p class="eyebrow">${en}</p><h3>${title}</h3><p>${body}</p></div><div class="step-output"><span>이 단계에서 확인할 것</span><p>${['해결할 문제 · 사용자 · 기존 환경', '우선순위 · 산출물 · 일정·비용', '동작 확인 · 평가 결과 · 수정 사항', '배포 · 문서 · 운영 지원 범위'][i]}</p></div></li>`).join('')}</ol></div></section><section class="section dark-section"><div class="container ai-process-grid"><div><p class="eyebrow">FOR AI PROJECTS</p><h2>AI 도입은<br>검증부터 시작하겠습니다.</h2><p>바로 전체 업무를 바꾸기보다<br>적용할 업무 하나와 확인할 기준부터 정하겠습니다.</p></div><div class="ai-checks"><article><span>01</span><div><h3>실제로 줄일 업무가 무엇인가요?</h3><p>반복 빈도, 현재 처리 방법과 원하는 결과를 확인하겠습니다.</p></div></article><article><span>02</span><div><h3>어떤 기준으로 평가하나요?</h3><p>대표 사례와 예외 상황으로 정확성, 비용과 사용성을 검증하겠습니다.</p></div></article><article><span>03</span><div><h3>어디에서 사람의 확인이 필요한가요?</h3><p>데이터 접근 권한과 실행·승인 범위를 나눠 운영 흐름을 정하겠습니다.</p></div></article></div></div></section><section class="section muted-section" id="faq"><div class="container faq-grid"><div><p class="eyebrow">FREQUENTLY ASKED QUESTIONS</p><h2>상담 전<br>자주 묻는 질문.</h2><p>더 구체적인 상황은<br>프로젝트 상담에서 알려 주세요.</p></div>${faqList()}</div></section>${cta('../')}`;
await writePage('process/index.html', { title: '진행 방식·FAQ', description: '상담, 범위 설계, 구현과 검증, 출시와 운영까지. 프로젝트 진행 방식과 개발 비용·일정·AI 도입에 관한 질문을 확인하세요.', base: '../', active: 'process', content: processContent });

const contactContent = `<section class="contact-hero"><div class="container"><p class="eyebrow">START A CONVERSATION</p><h1>어떤 일을<br><span>함께 만들어 볼까요?</span></h1><p class="page-lead">만들고 싶은 서비스와 해결할 문제를 알려 주세요.<br>내용을 확인한 후 남겨 주신 이메일로 회신드리겠습니다.</p></div></section>
<section class="section contact-section"><div class="container contact-grid"><aside class="contact-aside"><span class="section-marker">PROJECT INQUIRY ↗</span><h2>아이디어를 <br>들려 주세요.</h2><p>정리된 기획서가 없어도 괜찮습니다.<br> 현재 상황부터 같이 살펴 보겠습니다</p><ol class="contact-steps"><li><span>01</span> 프로젝트 내용 입력</li><li><span>02</span> 전송 전 내용 검토</li><li><span>03</span> 접수 확인·이메일 회신</li></ol><div class="contact-note"><strong>상담 전에 확인해 주세요.</strong><p>비밀번호, API 키, 민감한 고객 정보는 입력하지 마세요. 기존 시스템의 종류와 연결할 기능만 설명해 주셔도 됩니다.</p></div><a class="text-link" href="../process/#faq">진행 방식·FAQ ${arrow}</a></aside>
<div class="form-card"><form id="inquiry-form" method="post" action="./"><fieldset disabled><legend>프로젝트 상담 내용</legend><p class="form-intro">필수 항목에는 <span class="required" aria-hidden="true">*</span> 표시가 있습니다.</p><p class="form-safety">비밀번호, API 키, 민감한 고객 정보는 입력하지 마세요.</p>
<div class="field"><label for="service">어떤 서비스가 필요하신가요? <span class="required" aria-hidden="true">*</span></label><select id="service" name="service" required><option value="undecided">상담 후 결정</option value="development">웹·앱·업무 시스템 개발</option><option value="ai-agents">AI 에이전트·업무 자동화</option><option value="integration">시스템 연동·운영 개선</option></select></div>
<div class="field"><label for="project">프로젝트 이름 <span class="required" aria-hidden="true">*</span></label><input id="project" name="project" type="text" required maxlength="100" placeholder="예: 예약 서비스 개발 / 문의 처리 자동화" autocomplete="off"></div>
<div class="field"><label for="email">회신받을 이메일 <span class="required" aria-hidden="true">*</span></label><input id="email" name="email" type="email" required maxlength="254" autocomplete="email" inputmode="email" placeholder="업무용 이메일을 입력해 주세요"><p class="field-hint">상담 내용 확인과 회신에 사용하겠습니다.</p></div>
<div class="field"><label for="message">어떤 문제를 해결하고 싶으신가요? <span class="required" aria-hidden="true">*</span></label><textarea id="message" name="message" required maxlength="4000" rows="6" aria-describedby="message-hint" placeholder="주요 사용자, 필요한 기능, 현재 불편한 점을 자유롭게 적어 주세요."></textarea><p class="field-hint" id="message-hint">아직 범위가 정해지지 않았다면 현재 상황부터 알려 주세요. 최대 4,000자.</p></div>
<div class="field"><label for="systems">기존 시스템·연동 대상 <span class="optional">선택</span></label><textarea id="systems" name="systems" maxlength="500" rows="3" placeholder="예: 현재 사용 중인 업무 도구, 연결할 API, 장비 종류"></textarea></div>
<div class="field-row"><div class="field"><label for="timeline">희망 일정 <span class="optional">선택</span></label><select id="timeline" name="timeline"><option value="undecided">상담 후 결정</option value="soon">가능한 빠르게</option><option value="1-3-months">1~3개월 이내</option><option value="3-6-months">3~6개월 이내</option><option value="flexible">일정 조율 가능</option></select></div><div class="field"><label for="budget">예산 범위 <span class="optional">선택</span></label><select id="budget" name="budget"><option value="undecided">상담 후 결정</option><option value="under-10m">1천만 원 미만</option><option value="10m-30m">1천만~3천만 원</option><option value="30m-50m">3천만~5천만 원</option><option value="over-50m">5천만 원 이상</option></select></div></div><p class="field-hint budget-note">일정과 예산은 상담을 위한 참고 정보입니다. 실제 범위·견적·일정은 별도로 협의하겠습니다.</p>
<details class="privacy-details"><summary>전송하는 정보와 사용 목적 확인</summary><p>프로젝트 이름, 서비스 유형, 회신 이메일, 상담 내용과 선택 입력한 정보를 상담 접수와 회신을 위해 전송하겠습니다. 전송 전 내용을 검토하고 수정할 수 있습니다. 이 페이지는 입력 내용을 브라우저 저장소에 자동 저장하지 않습니다.</p></details><label class="consent"><input id="privacy-consent" name="privacyConsent" type="checkbox" required><span>상담 접수와 회신을 위한 위 정보의 전송에 동의합니다. <span class="required">(필수)</span></span></label><button class="button button-primary button-full" type="submit">입력 내용 검토하기 <span aria-hidden="true">→</span></button><p class="form-footnote">다음 화면에서 내용을 확인하신 뒤 전송해 주세요.</p></fieldset></form>
<noscript><div class="notice">상담 폼은 JavaScript가 필요합니다. JavaScript를 활성화한 뒤 다시 이용해 주세요. 입력 내용은 전송되지 않았습니다.</div></noscript>
<section id="inquiry-review" hidden aria-labelledby="review-title"><p class="eyebrow">REVIEW YOUR REQUEST</p><h2 id="review-title" tabindex="-1">전송 전에 확인해 주세요.</h2><p>아래 내용으로 상담 요청을 보내겠습니다.</p><pre id="review-text" tabindex="0" aria-label="상담 요청 내용"></pre><div class="turnstile-verification" aria-labelledby="turnstile-title"><p id="turnstile-title">자동 입력 방지 확인</p><div id="turnstile-widget"></div><p id="turnstile-status" class="turnstile-status" role="status" aria-live="polite" aria-atomic="true">전송 전에 자동 입력 방지 확인을 완료해 주세요.</p><button id="retry-turnstile" class="button button-soft" type="button" hidden>다시 확인하기</button></div><div class="review-actions"><button id="edit-inquiry" class="button button-soft" type="button">내용 수정</button><button id="send-inquiry" class="button button-primary" type="button" aria-describedby="turnstile-status" disabled>상담 요청 보내기 →</button></div><div class="fallback-actions"><button id="copy-inquiry" type="button">내용 복사</button><button id="download-inquiry" type="button">파일로 저장</button></div><p class="field-hint">연결이 원활하지 않다면 내용을 복사하거나 파일로 저장해 둘 수 있습니다.</p></section>
<section id="inquiry-complete" class="complete-panel" hidden aria-labelledby="complete-title"><span class="complete-icon" aria-hidden="true">✓</span><p class="eyebrow">REQUEST RECEIVED</p><h2 id="complete-title" tabindex="-1">상담 요청이 접수되었습니다.</h2><p>보내 주신 내용을 확인한 뒤<br>남겨 주신 이메일로 회신드리겠습니다.</p><p class="receipt">접수 번호 <span id="receipt-id"></span></p><a class="button button-primary" href="../">홈으로 돌아가기 ↗</a></section><p id="form-status" class="form-status" role="status" aria-live="polite" aria-atomic="true"></p></div></div></section>`;
await writePage('contact/index.html', { title: '프로젝트 상담', description: '서비스 개발, AI 에이전트와 업무 자동화, 시스템 연동 프로젝트를 상담하세요. 입력한 내용을 검토한 뒤 상담 요청을 보낼 수 있습니다.', base: '../', active: 'contact', content: contactContent });

async function writePage(filename, options) {
  const target = new URL(filename, root);
  await mkdir(fileURLToPath(new URL('./', target)), { recursive: true });
  await writeFile(target, layout(options), 'utf8');
  console.log(`Built ${filename}`);
}

await writePage('portfolio/index.html', {
  title: '포트폴리오',
  description: '프로젝트별 소개와 진행 기간, 발주사, 상세 내용을 확인하세요. 현재 두 개의 플레이스홀더를 준비했습니다.',
  base: '../', active: 'portfolio', content: portfolioContent,
});
