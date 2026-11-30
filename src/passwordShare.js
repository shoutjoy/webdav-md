const PREFIX = '#pwShare=v1.';
const MAX_LENGTH = 48000;
const ITERATIONS = 310000;
const encoder = new TextEncoder();
const aad = encoder.encode('MDpro:pwShare:v1');

function localHost(host) {
  host = host.replace(/\.$/, '');
  return /^(localhost|.*\.localhost|.*\.local|\[::1\]|\[::\]|0\.0\.0\.0)$/i.test(host)
    || /^(0|127|10|192\.168|169\.254)\./.test(host)
    || /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    || /^\[(fc|fd|fe80:|::ffff:)/i.test(host);
}

export function isLocalShareLocation(location) { return localHost(new URL(location).hostname); }

export function publicShareBase(location, configured = '') {
  const link = new URL(configured || (isLocalShareLocation(location) ? 'https://shoutjoy.github.io/webdav-md/' : location));
  if (link.protocol !== 'https:' || localHost(link.hostname) || link.username || link.password) {
    throw new Error('공유 페이지 주소에는 외부에서 접속할 수 있는 HTTPS 주소를 입력해 주세요. localhost·내부 IP는 공유할 수 없습니다.');
  }
  link.search = ''; link.hash = '';
  return link.toString();
}

export async function ensurePasswordSharePage(base, request = globalThis.fetch) {
  try {
    const response = await request(new URL('mdpro-share-capabilities.json', publicShareBase(base)), {
      cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(10000),
    });
    if (!response.ok || (await response.json()).passwordSnapshotVersion !== 1) throw new Error();
  } catch {
    throw new Error('공유 페이지에 pwShare 업데이트가 필요하거나 접속할 수 없습니다. 최신 앱을 공개 주소에 배포한 뒤 다시 만들어 주세요.');
  }
}

function encode(bytes) { return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function decode(value) {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error();
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
}
function cryptoApi() {
  if (!globalThis.crypto?.subtle) throw new Error('암호화 공유에는 HTTPS 또는 localhost에서 실행한 최신 브라우저가 필요합니다.');
  return globalThis.crypto;
}
async function keyFor(password, salt, usage) {
  const crypto = cryptoApi();
  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, [usage]);
}
function parse(hash) {
  try {
    if (hash.length > MAX_LENGTH || !hash.startsWith(PREFIX)) throw new Error();
    const parts = hash.slice(PREFIX.length).split('.');
    if (parts.length !== 3) throw new Error();
    const [salt, iv, data] = parts.map(decode);
    if (salt.length !== 16 || iv.length !== 12 || data.length < 16) throw new Error();
    return { salt, iv, data };
  } catch { throw new Error('공유 링크가 손상되었습니다. 링크 전체를 다시 복사해 주세요.'); }
}

export function hasPasswordSnapshot(hash) { return hash.startsWith('#pwShare='); }
export function validatePasswordSnapshot(hash) { parse(hash); }

export async function passwordSnapshotUrl(base, name, content, password) {
  const link = new URL(publicShareBase(base));
  if (!String(password || '').trim()) throw new Error('공유 비밀번호를 입력해 주세요.');
  const plain = encoder.encode(JSON.stringify({ name: String(name), content: String(content) }));
  if (plain.length > 35000) throw new Error('문서가 공유 링크에 담기에는 큽니다. 외부에서 접속할 수 있는 공유 서버를 사용해 주세요.');
  const crypto = cryptoApi();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFor(password, salt, 'encrypt');
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad }, key, plain));
  link.hash = `${PREFIX}${encode(salt)}.${encode(iv)}.${encode(data)}`;
  if (link.toString().length > MAX_LENGTH) throw new Error('공유 링크가 너무 깁니다. 공유 서버를 사용해 주세요.');
  return link.toString();
}

export async function readPasswordSnapshot(hash, password) {
  const { salt, iv, data } = parse(hash);
  const crypto = cryptoApi();
  try {
    const key = await keyFor(password, salt, 'decrypt');
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: aad }, key, data);
    const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(plain));
    if (typeof value.name !== 'string' || typeof value.content !== 'string') throw new Error();
    return { name: value.name, content: value.content, mode: 'pwShare · 생성 시점 사본' };
  } catch { throw new Error('공유 비밀번호가 올바르지 않거나 링크가 손상되었습니다.'); }
}
