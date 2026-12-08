const SNAPSHOT_PREFIX = '#innerShare=v1.';
const MAX_SNAPSHOT_LENGTH = 48000;

export function parseInternalDocumentLink(href, location) {
  try {
    const app = new URL(location);
    const link = new URL(href, app);
    const page = path => path.replace(/\/index\.html$/, '/').replace(/\/$/, '');
    if (link.origin !== app.origin || page(link.pathname) !== page(app.pathname)) return null;
    const remotePath = link.searchParams.get('document');
    if (!remotePath || !remotePath.startsWith('/') || remotePath.endsWith('/')) return null;
    return { remotePath, server: link.searchParams.get('server') || '' };
  } catch { return null; }
}

export function internalDocumentUrl(location, remotePath, webdavUrl) {
  const link = new URL(location);
  link.search = ''; link.hash = '';
  link.searchParams.set('document', remotePath);
  link.searchParams.set('server', webdavUrl.trim().replace(/\/$/, ''));
  return link.toString();
}

export function snapshotShareUrl(location, name, content) {
  // Deliberately whitelist fields: never serialize the connection or file object.
  const bytes = new TextEncoder().encode(JSON.stringify({ name: String(name), content: String(content) }));
  if (bytes.length > 35000) throw new Error('문서가 공유 링크에 담기에는 큽니다. 내부 링크를 사용하거나 공유 서버에서 실행해 주세요.');
  const encoded = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const link = new URL(location);
  link.search = ''; link.hash = `${SNAPSHOT_PREFIX}${encoded}`;
  if (link.toString().length > MAX_SNAPSHOT_LENGTH) throw new Error('공유 링크가 너무 깁니다. 내부 링크를 사용해 주세요.');
  return link.toString();
}

export function readSnapshotShare(hash) {
  if (hash.startsWith('#openShare=v1.')) hash = hash.replace('#openShare=v1.', SNAPSHOT_PREFIX);
  if (!hash.startsWith(SNAPSHOT_PREFIX)) throw new Error('지원하지 않는 공유 링크입니다.');
  try {
    if (hash.length > MAX_SNAPSHOT_LENGTH) throw new Error();
    const encoded = hash.slice(SNAPSHOT_PREFIX.length).replace(/-/g, '+').replace(/_/g, '/');
    const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(encoded), c => c.charCodeAt(0))));
    if (typeof value.name !== 'string' || typeof value.content !== 'string') throw new Error();
    return { name: value.name, content: value.content, mode: 'innerShare · 생성 시점 사본' };
  } catch { throw new Error('공유 링크가 손상되었거나 너무 깁니다. 링크 전체를 다시 복사해 주세요.'); }
}

export function hasSnapshotShare(hash) { return hash.startsWith('#innerShare=') || hash.startsWith('#openShare='); }

export async function readShareResponse(response) {
  const raw = await response.text();
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error();
    return value;
  } catch {
    const error = new Error('이 주소에는 공유 서버가 없습니다. 내부 링크 또는 innerShare 문서 사본 링크를 사용해 주세요.');
    error.shareServerUnavailable = [200, 404, 405].includes(response.status) && /^\s*(?:<!doctype html|<html)/i.test(raw);
    throw error;
  }
}
