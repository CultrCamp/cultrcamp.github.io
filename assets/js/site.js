import { SERVICE_LABELS, makeInquiry, validateInquiry, inquirySummary, inquiryMailto } from './inquiry.mjs';

const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#site-nav');
if (menuButton && navigation) {
  menuButton.hidden = false;
  const closeMenu = () => { menuButton.setAttribute('aria-expanded', 'false'); navigation.classList.remove('is-open'); };
  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    menuButton.setAttribute('aria-expanded', String(open));
    navigation.classList.toggle('is-open', open);
  });
  navigation.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') { closeMenu(); menuButton.focus(); } });
}

const form = document.querySelector('#inquiry-form');
if (form) {
  const fields = form.querySelector('fieldset');
  const review = document.querySelector('#inquiry-review');
  const reviewText = document.querySelector('#review-text');
  const status = document.querySelector('#form-status');
  const sendButton = document.querySelector('#send-inquiry');
  const editButton = document.querySelector('#edit-inquiry');
  const sendLabel = sendButton.textContent;
  let inquiry;
  fields.disabled = false;
  const requestedService = new URLSearchParams(location.search).get('service');
  if (Object.hasOwn(SERVICE_LABELS, requestedService)) form.elements.service.value = requestedService;

  const announce = message => { status.textContent = message; };
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    inquiry = makeInquiry(Object.fromEntries(new FormData(form)));
    try { validateInquiry(inquiry); } catch (error) { announce(error.message); return; }
    reviewText.textContent = inquirySummary(inquiry);
    form.hidden = true;
    review.hidden = false;
    sendButton.textContent = sendLabel;
    announce('아직 전송되지 않았습니다. 내용을 확인하신 뒤 상담 요청을 보내 주세요.');
    document.querySelector('#review-title').focus();
  });
  editButton.addEventListener('click', () => {
    review.hidden = true;
    form.hidden = false;
    announce('입력하신 내용을 수정할 수 있습니다.');
    form.elements.project.focus();
  });
  sendButton.addEventListener('click', () => {
    if (!inquiry) return;
    let mailto;
    try { mailto = inquiryMailto(inquiry); } catch (error) { announce(error.message); return; }
    location.href = mailto;
    sendButton.textContent = '메일 앱 다시 열기 →';
    announce('메일 앱을 열었습니다. 메일 앱에서 전송을 완료해 주세요. 메일 앱이 열리지 않으면 내용을 복사하거나 파일로 저장해 주세요.');
  });
  document.querySelector('#copy-inquiry').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(inquirySummary(inquiry)); announce('상담 내용을 복사했습니다.'); }
    catch { announce('복사하지 못했습니다. 아래 내용을 직접 선택하거나 파일로 저장해 주세요.'); reviewText.focus(); }
  });
  document.querySelector('#download-inquiry').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([inquirySummary(inquiry)], { type: 'text/plain;charset=utf-8' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: 'project-inquiry.txt' });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    announce('상담 내용을 파일로 저장했습니다. 파일에는 입력한 정보가 포함됩니다.');
  });
}
