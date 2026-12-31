// Project data is loaded at runtime from assets/portpolio.json and rendered by assets/js/portfolio.js.
export const portfolioContent = `
<section class="page-hero"><div class="container"><p class="eyebrow">PORTFOLIO</p><h1>포트폴리오</h1><p class="page-lead">프로젝트의 시작부터 결과까지.<br>각 카드에서 자세한 내용을 확인해 보세요.</p></div></section>
<section class="section portfolio-section" aria-labelledby="projects-heading"><div class="container">
  <div class="section-heading"><div><p class="eyebrow" data-portfolio-count>PROJECTS</p><h2 id="projects-heading">프로젝트 모아보기.</h2></div><p>프로젝트별 소개와 진행 기간,<br>상세 내용을 확인해 보세요.</p></div>
  <p class="notice" data-portfolio-status role="status" aria-live="polite" hidden></p>
  <div class="portfolio-grid" data-portfolio-grid></div>
  <noscript><p class="notice">프로젝트 정보를 보려면 JavaScript를 활성화해 주세요.</p></noscript>
</div></section>
<div data-portfolio-dialogs></div>
<script type="module" src="../assets/js/portfolio.js"></script>`;
