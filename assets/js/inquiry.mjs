export const ENDPOINT = 'https://work.cultr.camp/request';
export const SERVICE_LABELS = Object.freeze({ development: '웹·앱·업무 시스템 개발', 'ai-agents': 'AI 에이전트·업무 자동화', integration: '시스템 연동·운영 개선', undecided: '상담 후 결정' });
export const BUDGET_LABELS = Object.freeze({ undecided: '상담 후 결정', 'under-10m': '1천만 원 미만', '10m-30m': '1천만~3천만 원', '30m-50m': '3천만~5천만 원', 'over-50m': '5천만 원 이상' });
export const TIMELINE_LABELS = Object.freeze({ undecided: '상담 후 결정', soon: '가능한 빠르게', '1-3-months': '1~3개월 이내', '3-6-months': '3~6개월 이내', flexible: '일정 조율 가능' });

const clean = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';

export function makeInquiry(values) {
  const service = Object.hasOwn(SERVICE_LABELS, values.service) ? values.service : 'undecided';
  const budget = Object.hasOwn(BUDGET_LABELS, values.budget) ? values.budget : 'undecided';
  const timeline = Object.hasOwn(TIMELINE_LABELS, values.timeline) ? values.timeline : 'undecided';
  return {
    service,
    project: clean(values.project, 100),
    email: clean(values.email, 254),
    message: clean(values.message, 4000),
    systems: clean(values.systems, 500),
    budget,
    timeline,
    privacyConsent: values.privacyConsent === true || values.privacyConsent === 'on',
  };
}

export function validateInquiry(inquiry) {
  if (!inquiry.project || !inquiry.message) throw new Error('프로젝트 이름과 상담 내용을 입력해 주세요.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inquiry.email)) throw new Error('회신받을 이메일 주소를 확인해 주세요.');
  if (!inquiry.privacyConsent) throw new Error('상담을 위한 정보 전송에 동의해 주세요.');
}

export function inquirySummary(inquiry) {
  return [
    `프로젝트: ${inquiry.project}`,
    `서비스: ${SERVICE_LABELS[inquiry.service]}`,
    `회신 이메일: ${inquiry.email}`,
    `희망 일정: ${TIMELINE_LABELS[inquiry.timeline]}`,
    `예산 범위: ${BUDGET_LABELS[inquiry.budget]}`,
    '', '상담 내용', inquiry.message,
    '', '기존 시스템·연동 대상', inquiry.systems || '상담 시 확인',
  ].join('\n');
}

const RECIPIENT_PARTS = Object.freeze(['contact', 'cultr', 'camp']);

export function inquiryRecipient() {
  const [local, ...domain] = RECIPIENT_PARTS;
  return `${local}@${domain.join('.')}`;
}

export function inquiryMailto(inquiry) {
  validateInquiry(inquiry);
  const subject = `프로젝트 상담 요청: ${inquiry.project}`;
  const body = inquirySummary(inquiry).replace(/\r?\n/g, '\r\n');
  return `mailto:${inquiryRecipient()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export async function sendInquiry(inquiry, requestId, { turnstileToken, fetchImpl = globalThis.fetch, timeoutMs = 15000 } = {}) {
  validateInquiry(inquiry);
  if (typeof turnstileToken !== 'string' || !turnstileToken.trim() || turnstileToken.length > 2048) {
    throw new Error('자동 입력 방지 확인을 완료한 뒤 전송해 주세요.');
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(ENDPOINT, {
      method: 'POST', mode: 'cors', credentials: 'omit', cache: 'no-store',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...inquiry, requestId, 'cf-turnstile-response': turnstileToken }),
      signal: controller.signal,
    });
    if (!response.ok) {
      if (response.status === 403) throw new Error('자동 입력 방지 확인을 통과하지 못했습니다. 다시 확인한 뒤 전송해 주세요.');
      if (response.status === 429) throw new Error('요청이 많아 잠시 접수할 수 없습니다. 잠시 후 다시 시도해 주세요.');
      throw new Error('상담 요청을 접수하지 못했습니다. 입력 내용은 유지됩니다. 잠시 후 다시 시도해 주세요.');
    }
    const result = await response.json().catch(() => null);
    if (!result || result.accepted !== true || typeof result.requestId !== 'string' || !result.requestId.trim()) {
      throw new Error('접수 결과를 확인하지 못했습니다. 중복 접수를 피하려면 잠시 후 같은 내용으로 다시 시도해 주세요.');
    }
    return { requestId: result.requestId };
  } catch (error) {
    if (controller.signal.aborted) throw new Error('응답 시간이 길어 접수 결과를 확인하지 못했습니다. 잠시 후 같은 내용으로 다시 시도해 주세요.');
    if (error instanceof TypeError) throw new Error('연결할 수 없습니다. 네트워크를 확인한 뒤 다시 시도해 주세요. 입력 내용은 유지됩니다.');
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
