export const PUBLISHED_LOGIN_URL = 'https://shoutjoy.github.io/webdav-md/';
const redeemUrl = 'http://127.0.0.1:5173/api/published-login';

export function createPublishedLoginReader({ location, history, permissions, fetcher = fetch } = {}) {
  let token = null;
  if (location?.origin === 'https://shoutjoy.github.io' && location?.pathname === '/webdav-md/') {
    const match = /^#webdav-launch=([a-f0-9]{64})$/.exec(location.hash || '');
    if (match) {
      token = match[1];
      history.replaceState(history.state, '', location.pathname + (location.search || ''));
    }
  }
  let pending;
  const request = () => {
    if (!pending) pending = (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      try {
        const response = await fetcher(redeemUrl, { method: 'POST', mode: 'cors', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', targetAddressSpace: 'loopback', headers: { 'X-WebDAV-Handoff': token }, signal: controller.signal });
        if (!response.ok) throw new Error(response.status === 410 ? '전달 시간이 만료되었거나 이미 사용했습니다. 실행 앱에서 배포 사이트 열기를 다시 눌러 주세요.' : '로컬 앱의 저장 계정을 가져오지 못했습니다. 실행 앱과 브라우저의 로컬 접근 권한을 확인하세요.');
        const result = await response.json();
        if (!result?.publishedHandoff || !result.credentials?.url || !result.credentials?.username || !result.credentials?.password) throw new Error('로컬 앱이 올바른 접속 정보를 보내지 않았습니다.');
        token = null;
        return { ...result, available: false };
      } finally { clearTimeout(timeout); }
    })().catch(error => { pending = undefined; throw error; });
    return pending;
  };
  return async ({ interactive = false } = {}) => {
    // Share one promise across React StrictMode mounts; never redeem a ticket twice.
    if (pending) return pending;
    if (!token) return { available: false, credentials: null };
    if (interactive) return request();
    let permission = 'prompt';
    for (const name of ['loopback-network', 'local-network-access']) {
      try { permission = (await permissions?.query({ name })).state; break; } catch { /* Older browsers require a user-triggered request. */ }
    }
    if (permission === 'granted') return request();
    return { available: false, credentials: null, publishedPending: true, notice: permission === 'denied'
      ? '브라우저에서 이 사이트의 로컬 접근 권한이 차단되어 있습니다. 사이트 설정에서 허용한 뒤 아래 버튼을 눌러 주세요.'
      : '아래 버튼을 눌러 로컬 앱에 저장한 계정으로 접속하세요. 브라우저가 로컬 접근 권한을 요청하면 허용해 주세요.' };
  };
}

let defaultReader;
export function readPublishedLogin(options = {}) {
  if (!defaultReader) defaultReader = createPublishedLoginReader({ location: window.location, history: window.history, permissions: navigator.permissions });
  return defaultReader(options);
}
