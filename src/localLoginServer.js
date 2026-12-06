import { spawn } from 'node:child_process';
import { basename, isAbsolute } from 'node:path';

export const LOCAL_LOGIN_PATH = '/api/local-login';
const limit = 32768;

export function runLocalLoginBridge(exe, action, input = '') {
  return new Promise((resolve, reject) => {
    const child = spawn(exe, [`--local-login-${action}`], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
    let output = '';
    let settled = false;
    const finish = (error, value) => { if (settled) return; settled = true; clearTimeout(timeout); if (error) reject(error); else resolve(value); };
    const timeout = setTimeout(() => { child.kill(); finish(new Error('Local login timeout')); }, 8000);
    child.on('error', () => finish(new Error('Local login bridge unavailable')));
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', chunk => { output += chunk.toString('utf8'); if (Buffer.byteLength(output) > limit) { child.kill(); finish(new Error('Local login response too large')); } });
    child.stdin.on('error', () => {});
    child.on('close', code => {
      if (code !== 0) return finish(new Error('Local login operation failed'));
      try { finish(null, JSON.parse(output)); } catch { finish(new Error('Invalid local login response')); }
    });
    child.stdin.end(input, 'utf8');
  });
}

export function createLocalLoginMiddleware({ exe = process.env.WEBDAV_LAUNCHER_EXE, bridge = runLocalLoginBridge } = {}) {
  const enabled = typeof exe === 'string' && isAbsolute(exe) && ['WebDAV-Launcher.exe', 'WebDAV-MDpro-Launcher.exe'].includes(basename(exe));
  return async (req, res, next) => {
    if (req.url?.split('?')[0] !== LOCAL_LOGIN_PATH) return next();
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const reply = (code, body) => { res.statusCode = code; res.end(JSON.stringify(body)); };
    if (!enabled) return reply(404, { available: false });
    const address = req.socket.remoteAddress;
    // Only the launcher-owned loopback origin can read or change saved credentials.
    // Requiring a custom header prevents cross-origin simple requests and forms.
    if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(address)
      || req.headers.host !== '127.0.0.1:5173'
      || (req.headers.origin && req.headers.origin !== 'http://127.0.0.1:5173')
      || (req.headers['sec-fetch-site'] && !['same-origin', 'none'].includes(req.headers['sec-fetch-site']))
      || req.headers['x-webdav-local-login'] !== '1') return reply(403, { error: 'Forbidden' });
    if (!['GET', 'POST', 'DELETE'].includes(req.method)) return reply(405, { error: 'Method not allowed' });
    try {
      let body = '';
      if (req.method === 'POST') {
        if (!req.headers['content-type']?.startsWith('application/json')) return reply(415, { error: 'JSON required' });
        let size = 0;
        const chunks = [];
        for await (const chunk of req) { size += chunk.length; if (size > limit) return reply(413, { error: 'Request too large' }); chunks.push(chunk); }
        body = Buffer.concat(chunks).toString('utf8');
        try {
          const parsed = JSON.parse(body);
          const url = new URL(parsed.url);
          if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.hash || typeof parsed.username !== 'string' || !parsed.username.trim() || typeof parsed.password !== 'string' || !parsed.password) throw new Error();
          body = JSON.stringify({ url: parsed.url, username: parsed.username, password: parsed.password, autoConnect: parsed.autoConnect !== false });
        } catch { return reply(400, { error: 'Invalid credentials' }); }
      }
      const result = await bridge(exe, req.method === 'GET' ? 'read' : req.method === 'POST' ? 'write' : 'delete', body);
      return reply(200, result);
    } catch { return reply(500, { error: '로컬 접속 정보를 읽거나 저장하지 못했습니다. 실행 앱 설정에서 확인하세요.' }); }
  };
}
