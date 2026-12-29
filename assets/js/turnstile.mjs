export const TURNSTILE_SITEKEY = '0x4AAAAAAHFXUCRDirm4Pwpl';
export const TURNSTILE_ACTION = 'contact';
export const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
export const TOKEN_LIFETIME_MS = 300_000;

let scriptPromise;

export function loadTurnstile() {
  if (globalThis.turnstile?.render) {
    return new Promise(resolve => globalThis.turnstile.ready(() => resolve(globalThis.turnstile)));
  }
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      clearTimeout(timeout);
      script.remove();
      reject(new Error('Turnstile could not load.'));
    };
    const timeout = setTimeout(fail, 15_000);
    script.src = TURNSTILE_SCRIPT;
    script.async = true;
    script.defer = true;
    script.onerror = fail;
    script.onload = () => {
      if (!globalThis.turnstile?.render) { fail(); return; }
      globalThis.turnstile.ready(() => {
        clearTimeout(timeout);
        resolve(globalThis.turnstile);
      });
    };
    try { document.head.append(script); } catch { fail(); }
  }).catch(error => {
    scriptPromise = undefined;
    throw error;
  });
  return scriptPromise;
}

export function createTurnstile({ container, onChange, loadApi = loadTurnstile, now = Date.now }) {
  let api;
  let widgetId = null;
  let token = '';
  let issuedAt = 0;
  let active = false;
  let generation = 0;

  const clear = () => { token = ''; issuedAt = 0; };
  const notify = (ready, message, retry = false) => onChange({ ready, message, retry });
  const pending = () => notify(false, '자동 입력 방지 확인을 불러오고 있습니다.');
  const failed = () => { clear(); notify(false, '자동 입력 방지 확인을 진행하지 못했습니다. 아래 버튼을 눌러 다시 시도해 주세요.', true); };
  const valid = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 2048;

  async function start() {
    stop();
    active = true;
    const current = generation;
    pending();
    try {
      api = await loadApi();
      if (!active || current !== generation) return;
      widgetId = api.render(container, {
        sitekey: TURNSTILE_SITEKEY,
        action: TURNSTILE_ACTION,
        theme: 'light',
        language: 'ko',
        size: 'compact',
        'response-field': false,
        'refresh-expired': 'auto',
        'refresh-timeout': 'auto',
        callback: value => {
          if (!active || current !== generation) return;
          if (!valid(value)) { failed(); return; }
          token = value;
          issuedAt = now();
          notify(true, '확인이 완료되었습니다. 상담 요청을 보내 주세요.');
        },
        'error-callback': () => { if (active && current === generation) failed(); },
        'expired-callback': () => {
          if (!active || current !== generation) return;
          clear();
          notify(false, '확인 유효 시간이 지났습니다. 다시 확인한 뒤 전송해 주세요.', true);
        },
        'timeout-callback': () => {
          if (!active || current !== generation) return;
          clear();
          notify(false, '확인 시간이 초과되었습니다. 다시 확인해 주세요.', true);
        },
      });
      if (widgetId == null) throw new Error('Turnstile did not render.');
    } catch {
      if (active && current === generation) failed();
    }
  }

  function reset() {
    if (!active) return;
    clear();
    pending();
    if (api && widgetId !== null) {
      try { api.reset(widgetId); } catch { failed(); }
    } else {
      void start();
    }
  }

  function stop() {
    active = false;
    generation++;
    clear();
    if (api && widgetId !== null) {
      try { api.remove(widgetId); } catch { /* The token is already invalidated locally. */ }
    }
    widgetId = null;
    notify(false, '');
  }

  function takeToken() {
    if (!active || !valid(token)) return '';
    let expired;
    try { expired = now() - issuedAt >= TOKEN_LIFETIME_MS || api?.isExpired?.(widgetId); }
    catch { failed(); return ''; }
    if (expired) {
      clear();
      notify(false, '확인 유효 시간이 지났습니다. 다시 확인한 뒤 전송해 주세요.', true);
      return '';
    }
    const value = token;
    clear();
    notify(false, '상담 요청을 보내고 있습니다.');
    return value;
  }

  return { start, stop, reset, takeToken };
}
