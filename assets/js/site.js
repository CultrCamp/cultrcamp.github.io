import { SERVICE_LABELS, makeInquiry, validateInquiry, inquirySummary, sendInquiry } from './inquiry.mjs';
import { createTurnstile } from './turnstile.mjs';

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
  const complete = document.querySelector('#inquiry-complete');
  const verificationStatus = document.querySelector('#turnstile-status');
  const retryVerification = document.querySelector('#retry-turnstile');
  let inquiry;
  let requestId;
  let previousPayload;
  let sending = false;
  let verificationReady = false;
  const verification = createTurnstile({
    container: document.querySelector('#turnstile-widget'),
    onChange: ({ ready, message, retry }) => {
      verificationReady = ready;
      verificationStatus.textContent = message;
      retryVerification.hidden = !retry;
      retryVerification.disabled = sending;
      sendButton.disabled = sending || !ready;
    },
  });
  fields.disabled = false;
  const requestedService = new URLSearchParams(location.search).get('service');
  if (Object.hasOwn(SERVICE_LABELS, requestedService)) form.elements.service.value = requestedService;

  const announce = message => { status.textContent = message; };
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (sending || !form.reportValidity()) return;
    inquiry = makeInquiry(Object.fromEntries(new FormData(form)));
    try { validateInquiry(inquiry); } catch (error) { announce(error.message); return; }
    const payload = JSON.stringify(inquiry);
    if (payload !== previousPayload) {
      requestId = crypto.randomUUID();
      previousPayload = payload;
    }
    reviewText.textContent = inquirySummary(inquiry);
    form.hidden = true;
    review.hidden = false;
    announce('아직 전송되지 않았습니다. 내용을 확인하신 뒤 상담 요청을 보내 주세요.');
    document.querySelector('#review-title').focus();
    void verification.start();
  });
  editButton.addEventListener('click', () => {
    if (sending) return;
    verification.stop();
    review.hidden = true;
    form.hidden = false;
    announce('입력하신 내용을 수정할 수 있습니다.');
    form.elements.project.focus();
  });
  sendButton.addEventListener('click', async () => {
    if (sending || !inquiry) return;
    const turnstileToken = verification.takeToken();
    if (!turnstileToken) {
      announce('자동 입력 방지 확인을 완료한 뒤 전송해 주세요.');
      return;
    }
    sending = true;
    sendButton.disabled = true;
    editButton.disabled = true;
    review.setAttribute('aria-busy', 'true');
    sendButton.textContent = '접수 중…';
    announce('상담 요청을 보내고 있습니다.');
    try {
      const receipt = await sendInquiry(inquiry, requestId, { turnstileToken });
      verification.stop();
      review.hidden = true;
      complete.hidden = false;
      document.querySelector('#receipt-id').textContent = receipt.requestId;
      announce('상담 요청이 접수되었습니다. 남겨 주신 이메일로 회신드리겠습니다.');
      document.querySelector('#complete-title').focus();
      form.reset();
      reviewText.textContent = '';
      inquiry = null;
      previousPayload = null;
      requestId = null;
    } catch (error) {
      announce(error.message);
    } finally {
      sending = false;
      if (inquiry) verification.reset();
      sendButton.disabled = !verificationReady;
      editButton.disabled = false;
      retryVerification.disabled = false;
      review.removeAttribute('aria-busy');
      sendButton.textContent = '상담 요청 보내기 →';
    }
  });
  retryVerification.addEventListener('click', () => {
    if (!sending) verification.reset();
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
