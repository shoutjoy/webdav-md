import { randomBytes } from 'node:crypto';
import { basename, isAbsolute } from 'node:path';
import { runLocalLoginBridge } from './localLoginServer.js';

export const PUBLISHED_SITE = 'https://shoutjoy.github.io/webdav-md/';
export const PUBLISHED_ORIGIN = new URL(PUBLISHED_SITE).origin;
export const TICKET_PATH = '/api/published-login-ticket';
export const REDEEM_PATH = '/api/published-login';

export function createPublishedLoginMiddleware({ exe = process.env.WEBDAV_LAUNCHER_EXE, bridge = runLocalLoginBridge, now = Date.now, ttl = 120000 } = {}) {
  const enabled = typeof exe === 'string' && isAbsolute(exe) && ['WebDAV-Launcher.exe', 'WebDAV-MDpro-Launcher.exe'].includes(basename(exe));
  const tickets = new Map();
  return async (req, res, next) => {
    const path = req.url?.split('?')[0];
    if (path !== TICKET_PATH && path !== REDEEM_PATH) return next();
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const reply = (status, value) => { res.statusCode = status; res.end(value === undefined ? undefined : JSON.stringify(value)); };
    if (!enabled) return reply(404, { error: 'Local launcher unavailable' });
    if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) || req.headers.host !== '127.0.0.1:5173') return reply(403, { error: 'Forbidden' });
    for (const [key, ticket] of tickets) if (ticket.expires <= now()) tickets.delete(key);
    if (path === TICKET_PATH) {
      if ((req.headers.origin && req.headers.origin !== 'http://127.0.0.1:5173')
        || (req.headers['sec-fetch-site'] && !['same-origin', 'none'].includes(req.headers['sec-fetch-site']))
        || req.headers['x-webdav-local-login'] !== '1') return reply(403, { error: 'Forbidden' });
      if (req.method !== 'POST') return reply(405, { error: 'POST required' });
      try {
        const saved = await bridge(exe, 'read');
        if (!saved?.credentials) return reply(409, { error: '접속 정보 설정에서 계정을 먼저 저장하세요.' });
        while (tickets.size >= 16) tickets.delete(tickets.keys().next().value);
        const token = randomBytes(32).toString('hex');
        tickets.set(token, { credentials: { ...saved.credentials, autoConnect: true }, expires: now() + ttl });
        return reply(200, { url: `${PUBLISHED_SITE}#webdav-launch=${token}` });
      } catch { return reply(500, { error: '저장 계정을 읽지 못했습니다. 실행 앱의 접속 정보 설정을 확인하세요.' }); }
    }
    // The public site receives read-only, one-time access after an explicit native click.
    // Never expose the general local credential store through cross-origin CORS.
    if (req.headers.origin !== PUBLISHED_ORIGIN) return reply(403, { error: 'Forbidden' });
    res.setHeader('Access-Control-Allow-Origin', PUBLISHED_ORIGIN);
    res.setHeader('Vary', 'Origin');
    if (req.method === 'OPTIONS') {
      const requestedHeaders = (req.headers['access-control-request-headers'] || '').toLowerCase().split(',').map(value => value.trim()).filter(Boolean);
      if (req.headers['access-control-request-method'] !== 'POST' || requestedHeaders.some(value => value !== 'x-webdav-handoff')) return reply(403, { error: 'Forbidden' });
      res.setHeader('Access-Control-Allow-Methods', 'POST');
      res.setHeader('Access-Control-Allow-Headers', 'X-WebDAV-Handoff');
      return reply(204);
    }
    if (req.method !== 'POST') return reply(405, { error: 'POST required' });
    const token = req.headers['x-webdav-handoff'];
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return reply(403, { error: 'Invalid ticket' });
    const ticket = tickets.get(token);
    if (!ticket) return reply(410, { error: '실행 앱에서 배포 사이트 열기를 다시 눌러 주세요. 전달 시간이 만료되었거나 이미 사용했습니다.' });
    tickets.delete(token); // consume synchronously before sending, including concurrent requests
    return reply(200, { available: false, publishedHandoff: true, credentials: ticket.credentials });
  };
}
