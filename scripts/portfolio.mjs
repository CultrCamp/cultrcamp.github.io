// Replace these placeholders with approved project information when available.
const projects = [
  {
    id: 'project-01', number: '01', title: '프로젝트 01',
    thumbnail: 'project-01.svg',
    summary: '첫 번째 프로젝트의 간단한 소개가 들어갈 자리입니다.',
    description: [
      '첫 번째 프로젝트의 상세 설명이 들어갈 자리입니다. 프로젝트의 배경과 목표, 해결하려던 문제를 소개합니다.',
      '구현한 주요 기능과 작업 범위, 진행 과정과 결과를 여기에 자세히 정리할 예정입니다.',
    ],
    period: '기간 입력 예정', client: '발주사 입력 예정',
  },
  {
    id: 'project-02', number: '02', title: '프로젝트 02',
    thumbnail: 'project-02.svg',
    summary: '두 번째 프로젝트의 간단한 소개가 들어갈 자리입니다.',
    description: [
      '두 번째 프로젝트의 상세 설명이 들어갈 자리입니다. 프로젝트의 배경과 목표, 해결하려던 문제를 소개합니다.',
      '구현한 주요 기능과 작업 범위, 진행 과정과 결과를 여기에 자세히 정리할 예정입니다.',
    ],
    period: '기간 입력 예정', client: '발주사 입력 예정',
  },
];

const thumbnail = project => `<img class="project-thumbnail" src="../assets/images/${project.thumbnail}" width="960" height="600" alt="${project.title} 임시 썸네일" decoding="async">`;
const metadata = project => `<dl class="project-meta"><div><dt>진행 기간</dt><dd>${project.period}</dd></div><div><dt>발주사</dt><dd>${project.client}</dd></div></dl>`;

export const portfolioContent = `
<section class="page-hero"><div class="container"><p class="eyebrow">PORTFOLIO</p><h1>포트폴리오</h1><p class="page-lead">프로젝트의 시작부터 결과까지.<br>각 카드에서 자세한 내용을 확인해 보세요.</p></div></section>
<section class="section portfolio-section" aria-labelledby="projects-heading"><div class="container">
  <div class="section-heading"><div><p class="eyebrow">PROJECTS / 02</p><h2 id="projects-heading">프로젝트 모아보기.</h2></div><p>현재는 플레이스홀더입니다.<br>프로젝트 정보는 순차적으로 업데이트할 예정입니다.</p></div>
  <div class="portfolio-grid">${projects.map(project => `
    <article class="project-card">
      ${thumbnail(project)}
      <div class="project-card-body"><p class="eyebrow">PLACEHOLDER / ${project.number}</p>
        <h3><button class="project-open" type="button" data-project-open="${project.id}" aria-haspopup="dialog" aria-controls="${project.id}">${project.title}<span aria-hidden="true">↗</span></button></h3>
        <p class="project-summary">${project.summary}</p>
        ${metadata(project)}
        <span class="project-card-link" aria-hidden="true">자세히 보기 <span>→</span></span>
      </div>
    </article>`).join('')}
  </div>
  <noscript><p class="notice">프로젝트 상세 내용을 보려면 JavaScript를 활성화해 주세요.</p></noscript>
</div></section>
${projects.map(project => `
<dialog class="project-dialog" id="${project.id}" aria-labelledby="${project.id}-title">
  <div class="project-dialog-toolbar"><span>PROJECT / ${project.number}</span><button class="project-close" type="button" data-project-close autofocus>닫기 <span aria-hidden="true">×</span></button></div>
  ${thumbnail(project)}
  <div class="project-dialog-body"><p class="eyebrow">PLACEHOLDER / ${project.number}</p><h2 id="${project.id}-title">${project.title}</h2>
    ${metadata(project)}
    <div class="project-description"><h3>프로젝트 소개</h3>${project.description.map(paragraph => `<p>${paragraph}</p>`).join('')}</div>
  </div>
</dialog>`).join('')}
<script type="module" src="../assets/js/portfolio.js"></script>`;
