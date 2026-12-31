import test from 'node:test';
import assert from 'node:assert/strict';
import { ENDPOINT, makeInquiry, validateInquiry, inquirySummary, inquiryRecipient, inquiryMailto, sendInquiry } from '../assets/js/inquiry.mjs';

const values = () => ({ service: 'ai-agents', project: ' Example project ', email: ' requester@example.com ', message: ' Review support inquiries. ', systems: 'HTTP API', budget: 'undecided', timeline: 'flexible', privacyConsent: 'on' });
const payload = () => makeInquiry(values());
const receipt = 'receipt-example';
const turnstileToken = 'test-only-turnstile-token';

test('normalizes form data, limits text and rejects unsupported selections', () => {
  const inquiry = makeInquiry({ ...values(), service: '__proto__', budget: 'invented', timeline: 'unknown', systems: 'x'.repeat(600) });
  assert.equal(inquiry.project, 'Example project');
  assert.equal(inquiry.email, 'requester@example.com');
  assert.equal(inquiry.service, 'undecided');
  assert.equal(inquiry.budget, 'undecided');
  assert.equal(inquiry.timeline, 'undecided');
  assert.equal(inquiry.systems.length, 500);
  assert.equal(inquiry.privacyConsent, true);
});

test('requires nonblank project, message, email and consent', () => {
  assert.doesNotThrow(() => validateInquiry(payload()));
  for (const changes of [{ project: ' ' }, { message: ' ' }, { email: 'invalid' }, { privacyConsent: false }]) {
    assert.throws(() => validateInquiry(makeInquiry({ ...values(), ...changes })));
  }
});

test('summary uses readable service labels without converting user text to markup', () => {
  const inquiry = makeInquiry({ ...values(), message: '<script>example</script>' });
  const summary = inquirySummary(inquiry);
  assert.match(summary, /AI 에이전트·업무 자동화/);
  assert.match(summary, /<script>example<\/script>/);
  assert.doesNotMatch(summary, /undefined/);
});

test('assembles the recipient address from separate parts', () => {
  assert.equal(inquiryRecipient(), ['contact', ['cultr', 'camp'].join('.')].join('@'));
});

test('builds a mailto URL with an encoded subject and CRLF body', () => {
  const inquiry = makeInquiry({ ...values(), message: '첫 줄\n둘째 줄 & details' });
  const url = inquiryMailto(inquiry);
  assert.match(url, /^mailto:/);
  const [address, query] = url.slice('mailto:'.length).split('?');
  assert.equal(address, inquiryRecipient());
  const params = new URLSearchParams(query);
  assert.equal(params.get('subject'), '프로젝트 상담 요청: Example project');
  assert.equal(params.get('body'), inquirySummary(inquiry).replace(/\n/g, '\r\n'));
  assert.equal(url.includes(' '), false);
});

test('mailto creation refuses invalid inquiries', () => {
  assert.throws(() => inquiryMailto({ ...payload(), privacyConsent: false }));
});

test('sends a JSON POST only to the configured endpoint and requires a receipt', async () => {
  let captured;
  const result = await sendInquiry(payload(), 'request-example', { turnstileToken, fetchImpl: async (url, options) => {
    captured = { url, options };
    return new Response(JSON.stringify({ accepted: true, requestId: receipt }), { status: 201 });
  } });
  assert.equal(captured.url, ENDPOINT);
  assert.equal(captured.options.method, 'POST');
  assert.equal(captured.options.credentials, 'omit');
  assert.equal(captured.options.headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(captured.options.body), { ...payload(), requestId: 'request-example', 'cf-turnstile-response': turnstileToken });
  assert.deepEqual(result, { requestId: receipt });
});

test('validation failure never makes a network request', async () => {
  let calls = 0;
  await assert.rejects(sendInquiry({ ...payload(), privacyConsent: false }, 'request-example', { turnstileToken, fetchImpl: async () => { calls++; } }));
  assert.equal(calls, 0);
});

test('HTTP errors never show a successful receipt', async () => {
  for (const status of [400, 422, 429, 500, 503]) {
    await assert.rejects(sendInquiry(payload(), 'request-example', { turnstileToken, fetchImpl: async () => new Response('{}', { status }) }), status === 429 ? /요청이 많아/ : /접수하지 못했습니다/);
  }
});

test('unexpected successful HTTP bodies do not imply acceptance', async () => {
  for (const body of ['', '<html>Not accepted</html>', '{}', '{"accepted":false}', '{"accepted":true}', '{"accepted":true,"requestId":""}']) {
    await assert.rejects(sendInquiry(payload(), 'request-example', { turnstileToken, fetchImpl: async () => new Response(body, { status: 200 }) }), /접수 결과를 확인하지 못했습니다/);
  }
});

test('network failure produces a recoverable message', async () => {
  await assert.rejects(sendInquiry(payload(), 'request-example', { turnstileToken, fetchImpl: async () => { throw new TypeError('Failed to fetch'); } }), /입력 내용은 유지됩니다/);
});

test('timeout aborts a pending request without reporting acceptance', async () => {
  await assert.rejects(sendInquiry(payload(), 'request-example', { timeoutMs: 5, turnstileToken, fetchImpl: async (_, { signal }) => new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true })) }), /접수 결과를 확인하지 못했습니다/);
});

test('retries reuse the caller-provided ID and never mutate the inquiry', async () => {
  const inquiry = payload();
  const before = JSON.stringify(inquiry);
  const requestIds = [];
  const tokens = [];
  const fakeFetch = async (_, options) => {
    const body = JSON.parse(options.body);
    requestIds.push(body.requestId);
    tokens.push(body['cf-turnstile-response']);
    if (requestIds.length === 1) throw new TypeError('Temporary network failure');
    return new Response(JSON.stringify({ accepted: true, requestId: receipt }));
  };
  await assert.rejects(sendInquiry(inquiry, 'same-request', { turnstileToken: 'first-test-token', fetchImpl: fakeFetch }));
  await sendInquiry(inquiry, 'same-request', { turnstileToken: 'fresh-test-token', fetchImpl: fakeFetch });
  assert.deepEqual(requestIds, ['same-request', 'same-request']);
  assert.deepEqual(tokens, ['first-test-token', 'fresh-test-token']);
  assert.equal(JSON.stringify(inquiry), before);
});

test('missing, blank, invalid or oversized Turnstile tokens never reach the API', async () => {
  let calls = 0;
  for (const token of [undefined, null, '', '  ', 123, 'x'.repeat(2049)]) {
    await assert.rejects(sendInquiry(payload(), 'request-example', {
      turnstileToken: token,
      fetchImpl: async () => { calls++; },
    }), /자동 입력 방지 확인/);
  }
  assert.equal(calls, 0);
});

test('server-side Turnstile rejection is reported as a verification failure', async () => {
  await assert.rejects(sendInquiry(payload(), 'request-example', {
    turnstileToken,
    fetchImpl: async () => new Response('{}', { status: 403 }),
  }), /자동 입력 방지 확인을 통과하지 못했습니다/);
});

test('tokens never enter normalized form data or the copy/download summary', () => {
  const withToken = { ...values(), 'cf-turnstile-response': turnstileToken };
  assert.equal(Object.hasOwn(makeInquiry(withToken), 'cf-turnstile-response'), false);
  assert.doesNotMatch(inquirySummary({ ...payload(), 'cf-turnstile-response': turnstileToken }), /test-only-turnstile-token|cf-turnstile-response/);
});
