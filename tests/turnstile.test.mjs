import test from 'node:test';
import assert from 'node:assert/strict';
import { createTurnstile, TURNSTILE_ACTION, TOKEN_LIFETIME_MS } from '../assets/js/turnstile.mjs';

function setup(overrides = {}) {
  const events = [];
  const removed = [];
  const resets = [];
  const rendered = [];
  let time = 1000;
  let expired = false;
  const container = {};
  const api = {
    render(target, options) {
      assert.equal(target, container);
      rendered.push(options);
      return 'test-widget-id';
    },
    remove: id => removed.push(id),
    reset: id => resets.push(id),
    isExpired: () => expired,
  };
  const controller = createTurnstile({
    container,
    onChange: state => events.push(state),
    loadApi: async () => api,
    now: () => time,
    ...overrides,
  });
  return { controller, api, events, rendered, removed, resets, advance: amount => { time += amount; }, expire: () => { expired = true; } };
}

test('review starts unverified and uses the contact action without copying form data to Cloudflare', async () => {
  const { controller, events, rendered } = setup();
  await controller.start();
  assert.equal(events.at(-1).ready, false);
  assert.equal(controller.takeToken(), '');
  assert.equal(rendered[0].action, TURNSTILE_ACTION);
  assert.equal(rendered[0].action, 'contact');
  assert.equal(rendered[0].language, 'ko');
  assert.equal(rendered[0].size, 'compact');
  assert.equal(rendered[0]['response-field'], false);
  assert.equal(Object.hasOwn(rendered[0], 'cData'), false);
});

test('a token can be taken once and readiness notifications do not expose it', async () => {
  const { controller, events, rendered } = setup();
  await controller.start();
  rendered[0].callback('test-only-token');
  assert.equal(events.at(-1).ready, true);
  assert.equal(JSON.stringify(events).includes('test-only-token'), false);
  assert.equal(controller.takeToken(), 'test-only-token');
  assert.equal(controller.takeToken(), '');
  assert.equal(events.at(-1).ready, false);
});

test('retry resets the retained widget ID and requires a newly issued token', async () => {
  const { controller, rendered, resets, events } = setup();
  await controller.start();
  rendered[0].callback('first-test-token');
  assert.equal(controller.takeToken(), 'first-test-token');
  controller.reset();
  assert.deepEqual(resets, ['test-widget-id']);
  assert.equal(events.at(-1).ready, false);
  assert.equal(controller.takeToken(), '');
  rendered[0].callback('fresh-test-token');
  assert.equal(controller.takeToken(), 'fresh-test-token');
});

test('expiration, challenge timeout and widget errors invalidate a previously ready token', async () => {
  for (const callback of ['expired-callback', 'timeout-callback', 'error-callback']) {
    const { controller, rendered, events } = setup();
    await controller.start();
    rendered[0].callback('test-only-token');
    rendered[0][callback]();
    assert.equal(controller.takeToken(), '', callback);
    assert.equal(events.at(-1).ready, false, callback);
    assert.equal(events.at(-1).retry, true, callback);
  }
});

test('tokens older than five minutes or expired according to the widget are not sent', async () => {
  for (const expireByClock of [true, false]) {
    const state = setup();
    await state.controller.start();
    state.rendered[0].callback('test-only-token');
    if (expireByClock) state.advance(TOKEN_LIFETIME_MS);
    else state.expire();
    assert.equal(state.controller.takeToken(), '');
    assert.equal(state.events.at(-1).ready, false);
  }
});

test('editing or successful completion removes the widget and ignores stale callbacks', async () => {
  const { controller, rendered, events, removed } = setup();
  await controller.start();
  rendered[0].callback('test-only-token');
  controller.stop();
  assert.deepEqual(removed, ['test-widget-id']);
  const count = events.length;
  rendered[0].callback('stale-token');
  rendered[0]['expired-callback']();
  assert.equal(events.length, count);
  assert.equal(controller.takeToken(), '');
});

test('leaving review while the script loads cannot later render or enable submission', async () => {
  let resolve;
  const loading = new Promise(done => { resolve = done; });
  const { controller, api, rendered, events } = setup({ loadApi: () => loading });
  const pending = controller.start();
  controller.stop();
  resolve(api);
  await pending;
  assert.equal(rendered.length, 0);
  assert.equal(events.at(-1).ready, false);
});

test('script failures keep submission disabled and allow a later loading retry', async () => {
  let attempts = 0;
  let api;
  const state = setup({ loadApi: async () => { if (++attempts === 1) throw new Error('Unavailable'); return api; } });
  api = state.api;
  await state.controller.start();
  assert.equal(state.events.at(-1).ready, false);
  assert.equal(state.events.at(-1).retry, true);
  assert.equal(state.controller.takeToken(), '');
  await state.controller.start();
  assert.equal(state.rendered.length, 1);
});

test('invalid widget callbacks never enable submission', async () => {
  for (const token of [undefined, null, '', ' ', 123, 'x'.repeat(2049)]) {
    const { controller, rendered, events } = setup();
    await controller.start();
    rendered[0].callback(token);
    assert.equal(events.at(-1).ready, false);
    assert.equal(controller.takeToken(), '');
  }
});

test('widget status errors do not release an unverified token', async () => {
  const { controller, rendered, api, events } = setup();
  await controller.start();
  rendered[0].callback('test-only-token');
  api.isExpired = () => { throw new Error('Widget unavailable'); };
  assert.equal(controller.takeToken(), '');
  assert.equal(events.at(-1).ready, false);
  assert.equal(events.at(-1).retry, true);
});
