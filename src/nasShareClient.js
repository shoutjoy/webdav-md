export function nasShareBase(value) {
  const base = new URL(value);
  if (base.username || base.password || base.search || base.hash || base.pathname !== '/') throw new Error('NAS 서버 주소는 경로 없이 입력하세요. 예: https://share.example.com');
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname);
  if (base.protocol !== 'https:' && !(base.protocol === 'http:' && loopback)) throw new Error('NAS 공유 서버에는 HTTPS 주소가 필요합니다.');
  return base.origin;
}

async function request(base, path, key, options = {}) {
  let response;
  try { response = await fetch(`${nasShareBase(base)}${path}`, { ...options, credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(30000), headers: { ...(key ? { Authorization: `Bearer ${key}` } : {}), ...options.headers } }); }
  catch { throw new Error('NAS 공유 서버에 접속하지 못했습니다. 주소·HTTPS·허용된 작성자 주소를 확인하세요.'); }
  const result = await response.json().catch(() => { throw new Error('NAS 공유 API 응답이 아닙니다. 서버 주소와 설치 상태를 확인하세요.'); });
  if (!response.ok) throw new Error(result.error || 'NAS 공유 요청에 실패했습니다.');
  return result;
}
export async function checkNasShare(base) {
  const capabilities = await request(base, '/api/v1/capabilities');
  if (capabilities.protocol !== 'mdpro-nas-share' || capabilities.version !== 1 || !capabilities.snapshot || !capabilities.download) throw new Error('지원되는 NAS 공유 서버가 아닙니다.');
  return capabilities;
}
export function listNasShares(base, key) { return request(base, '/api/v1/shares', key); }
export function revokeNasShare(base, key, id) { return request(base, `/api/v1/shares/${encodeURIComponent(id)}`, key, { method: 'DELETE' }); }
export async function createNasShare({ base, key, file, content, password, days }) {
  if (key.length < 32) throw new Error('NAS 발행 키를 입력해 주세요.');
  if (!['1', '7', '30', 'none'].includes(days)) throw new Error('공유 만료 기간을 선택하세요.');
  const capabilities = await checkNasShare(base);
  const bytes = content instanceof ArrayBuffer ? new Uint8Array(content) : ArrayBuffer.isView(content) ? new Uint8Array(content.buffer, content.byteOffset, content.byteLength) : new TextEncoder().encode(String(content));
  if (bytes.length > capabilities.maxBytes) throw new Error('NAS 공유 서버의 문서 크기 제한을 초과했습니다.');
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const result = await request(base, '/api/v1/shares', key, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename: file.name, title: file.name, contentBase64: btoa(binary), password, expiresAt: days === 'none' ? null : Date.now() + Number(days) * 86400000 }),
  });
  const target = new URL(result.url);
  if (target.origin !== nasShareBase(base) || !/^\/s\/[A-Za-z0-9_-]{32}$/.test(target.pathname) || target.search || target.hash) throw new Error('NAS 서버의 공유 URL이 올바르지 않습니다. PUBLIC_BASE_URL을 확인하세요.');
  return result;
}
