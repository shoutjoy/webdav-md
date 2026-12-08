import { readPublishedLogin } from './publishedLogin.js';
const endpoint = '/api/local-login';
const headers = { 'X-WebDAV-Local-Login': '1' };
export async function readLocalLogin({ fetcher = fetch, hostname = window.location.hostname, signal, interactive = false } = {}) {
  if (hostname === 'shoutjoy.github.io') return readPublishedLogin({ interactive });
  if (hostname !== '127.0.0.1') return { available: false, credentials: null };
  const response = await fetcher(endpoint, { headers, cache: 'no-store', signal });
  if (response.status === 404) return { available: false, credentials: null };
  if (!response.ok) throw new Error('로컬 앱에 저장된 접속 정보를 읽지 못했습니다.');
  return response.json();
}
export async function saveLocalLogin(credentials, { fetcher = fetch } = {}) {
  const response = await fetcher(endpoint, { method: credentials ? 'POST' : 'DELETE', headers: { ...headers, 'Content-Type': 'application/json' }, body: credentials ? JSON.stringify({ ...credentials, autoConnect: true }) : undefined, cache: 'no-store' });
  if (!response.ok) throw new Error('접속은 완료했지만 로컬 앱의 로그인 정보 저장을 변경하지 못했습니다. 실행 앱의 접속 정보 설정을 확인하세요.');
}
