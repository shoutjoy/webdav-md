import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID, createHash, timingSafeEqual, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve, extname, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const hash = value => createHash('sha256').update(value).digest('hex');
const derive = promisify(scrypt);
const kdfOptions = { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 };
const error = (status, message) => Object.assign(new Error(message), { status });
const filename = value => `${String(value).split(/[\\/]/).pop().replace(/[<>:"|?*\x00-\x1f\x7f]/g, '_').replace(/\.(md|markdown|txt)$/i, '').replace(/[. ]+$/, '').slice(0, 160) || 'document'}.md`;

function validBase(value, development) {
  const base = new URL(value);
  if (base.username || base.password || base.search || base.hash || base.pathname !== '/') throw new Error('PUBLIC_BASE_URL must be an origin without a path.');
  if (base.protocol !== 'https:' && !(development && base.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname))) throw new Error('PUBLIC_BASE_URL requires HTTPS (loopback HTTP is development only).');
  return base.origin;
}

export function createShareService(options = {}) {
  const development = options.development === true;
  const base = validBase(options.publicBaseUrl || process.env.PUBLIC_BASE_URL || '', development);
  const ownerKey = options.ownerKey || process.env.PWSHARE_OWNER_KEY || '';
  if (ownerKey.length < 32) throw new Error('PWSHARE_OWNER_KEY must contain at least 32 characters.');
  const allowedOrigins = new Set(options.allowedOrigins || (process.env.ALLOWED_ORIGINS || '').split(',').map(x => x.trim()).filter(Boolean));
  allowedOrigins.add(base);
  const maxBytes = options.maxBytes || 5 * 1024 * 1024;
  const maxStorage = options.maxStorage || 256 * 1024 * 1024;
  const dataDir = resolve(options.dataDir || process.env.DATA_DIR || resolve(here, 'data'));
  mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  // One transaction covers metadata and original bytes; no filesystem/DB split commit.
  const db = new DatabaseSync(resolve(dataDir, 'shares.sqlite'));
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS shares (
      id TEXT PRIMARY KEY, token_hash TEXT UNIQUE NOT NULL, title TEXT NOT NULL, filename TEXT NOT NULL,
      content BLOB NOT NULL, digest TEXT NOT NULL, size INTEGER NOT NULL,
      password_hash TEXT, salt TEXT, created_at INTEGER NOT NULL, expires_at INTEGER, revoked_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS sessions (
      hash TEXT PRIMARY KEY, share_id TEXT NOT NULL REFERENCES shares(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL
    );`);
  const stmt = sql => db.prepare(sql);
  const now = options.now || Date.now;
  let kdfBusy = false;
  const buckets = new Map();
  function rate(key, limit, windowMs = 60000) {
    const time = now();
    let bucket = buckets.get(key);
    if (!bucket || bucket.until <= time) {
      if (buckets.size >= 10000) {
        for (const [id, item] of buckets) if (item.until <= time) buckets.delete(id);
        if (buckets.size >= 10000) throw error(429, '요청이 많습니다. 잠시 후 다시 시도해 주세요.');
      }
      bucket = { count: 0, until: time + windowMs }; buckets.set(key, bucket);
    }
    if (++bucket.count > limit) throw error(429, '시도 횟수를 초과했습니다. 잠시 후 다시 시도해 주세요.');
  }
  async function passwordKey(password, salt) {
    if (kdfBusy) throw error(429, '다른 비밀번호를 확인 중입니다. 잠시 후 다시 시도해 주세요.');
    kdfBusy = true;
    try { return await derive(password, salt, 32, kdfOptions); }
    finally { kdfBusy = false; }
  }
  function clean() {
    const time = now();
    stmt('DELETE FROM sessions WHERE expires_at <= ?').run(time);
    // Keep expired/revoked records for one day; then free original bytes.
    stmt('DELETE FROM shares WHERE (expires_at IS NOT NULL AND expires_at < ?) OR (revoked_at IS NOT NULL AND revoked_at < ?)').run(time - 86400000, time - 86400000);
  }
  clean();
  const cleanup = setInterval(clean, 3600000); cleanup.unref();
  function json(res, status, body) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(body));
  }
  async function readJson(req) {
    const chunks = []; let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > Math.ceil(maxBytes * 4 / 3) + 32768) throw error(413, '문서 크기 제한을 초과했습니다.');
      chunks.push(chunk);
    }
    if (!String(req.headers['content-type'] || '').startsWith('application/json')) throw error(415, 'JSON 요청이 필요합니다.');
    try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
    catch { throw error(400, '요청 형식이 올바르지 않습니다.'); }
  }
  function owner(req) {
    const supplied = String(req.headers.authorization || '').replace(/^Bearer /, '');
    if (!timingSafeEqual(Buffer.from(hash(supplied)), Buffer.from(hash(ownerKey)))) throw error(401, '발행 키를 확인해 주세요.');
  }
  function active(token) {
    const record = stmt('SELECT * FROM shares WHERE token_hash = ?').get(hash(token));
    if (!record || record.revoked_at !== null || (record.expires_at !== null && record.expires_at <= now())) throw error(404, '공유 링크가 없거나 만료·중지되었습니다.');
    return record;
  }
  function authorize(req, record) {
    if (!record.password_hash) return;
    const cookie = String(req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith('pwshare-session='))?.slice(16) || '';
    const session = stmt('SELECT share_id, expires_at FROM sessions WHERE hash = ?').get(hash(cookie));
    if (!session || session.share_id !== record.id || session.expires_at <= now()) throw error(401, '공유 비밀번호를 입력하세요.');
  }
  const staticDirectory = resolve(options.staticDirectory || resolve(here, 'static'));
  const mime = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
  function sendStatic(res, path) {
    const target = resolve(staticDirectory, path);
    if (!target.startsWith(staticDirectory + sep) || !statSync(target, { throwIfNoEntry: false })?.isFile()) throw error(404, '파일을 찾을 수 없습니다.');
    res.writeHead(200, { 'Content-Type': `${mime[extname(target)] || 'application/octet-stream'}; charset=utf-8` });
    res.end(readFileSync(target));
  }
  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    try {
      const origin = req.headers.origin;
      if (origin && !allowedOrigins.has(origin)) throw error(403, '허용되지 않은 요청 출처입니다.');
      if (origin) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
      if (req.method === 'OPTIONS') {
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
        res.writeHead(204); return res.end();
      }
      const path = new URL(req.url, base).pathname;
      // Never trust caller-controlled X-Forwarded-For for security limits.
      const ip = req.socket.remoteAddress || 'unknown';
      rate(`request:${ip}`, 600);
      if (req.method === 'GET' && path === '/healthz') return json(res, 200, { ok: true });
      if (req.method === 'GET' && path === '/api/v1/capabilities') return json(res, 200, { protocol: 'mdpro-nas-share', version: 1, snapshot: true, download: true, expiry: true, revoke: true, maxBytes });
      if (path === '/api/v1/shares' || /^\/api\/v1\/shares\/[^/]+$/.test(path)) {
        owner(req);
        if (path === '/api/v1/shares' && req.method === 'GET') {
          return json(res, 200, { shares: stmt('SELECT id, title, filename, size, created_at AS createdAt, expires_at AS expiresAt, revoked_at AS revokedAt, password_hash IS NOT NULL AS passwordProtected FROM shares ORDER BY created_at DESC LIMIT 1000').all() });
        }
        if (path === '/api/v1/shares' && req.method === 'POST') {
          const body = await readJson(req);
          if (!body || typeof body !== 'object' || typeof body.contentBase64 !== 'string' || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(body.contentBase64)) throw error(400, '원문 파일 형식이 올바르지 않습니다.');
          const content = Buffer.from(body.contentBase64, 'base64');
          if (content.length > maxBytes) throw error(413, '문서 크기 제한을 초과했습니다.');
          try { new TextDecoder('utf-8', { fatal: true }).decode(content); } catch { throw error(400, 'UTF-8 문서만 공유할 수 있습니다.'); }
          if (content.includes(0)) throw error(400, '텍스트 문서만 공유할 수 있습니다.');
          if (typeof body.filename !== 'string' || !/\.(md|markdown|txt)$/i.test(body.filename)) throw error(400, 'MD/Markdown/TXT 파일을 선택해 주세요.');
          const title = String(body.title || body.filename).trim().slice(0, 200);
          const password = body.password ?? '';
          if (typeof password !== 'string' || password.length > 256 || (password && password.length < 8)) throw error(400, '공유 비밀번호는 8~256자로 입력하세요.');
          const createdAt = now();
          const expiresAt = body.expiresAt === null ? null : (body.expiresAt === undefined ? createdAt + 7 * 86400000 : body.expiresAt);
          if (expiresAt !== null && (!Number.isSafeInteger(expiresAt) || expiresAt <= createdAt || expiresAt > createdAt + 365 * 86400000)) throw error(400, '만료일은 현재 이후 365일 이내로 지정하세요.');
          const salt = password ? randomBytes(16).toString('hex') : null;
          const digest = password ? (await passwordKey(password, salt)).toString('hex') : null;
          // Recheck quota after async KDF so concurrent uploads cannot bypass it.
          const usage = stmt('SELECT COUNT(*) AS count, COALESCE(SUM(size), 0) AS bytes FROM shares').get();
          if (usage.count >= 1000 || usage.bytes + content.length > maxStorage) throw error(507, '공유 저장 공간이 부족합니다. 이전 공유를 정리해 주세요.');
          const id = randomUUID(); const token = randomBytes(24).toString('base64url');
          stmt('INSERT INTO shares (id, token_hash, title, filename, content, digest, size, password_hash, salt, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, hash(token), title, filename(body.filename), content, hash(content), content.length, digest, salt, createdAt, expiresAt);
          return json(res, 201, { id, url: `${base}/s/${token}`, createdAt, expiresAt, size: content.length });
        }
        if (req.method === 'DELETE' && path.startsWith('/api/v1/shares/')) {
          const id = path.slice('/api/v1/shares/'.length);
          if (!stmt('UPDATE shares SET revoked_at = ? WHERE id = ?').run(now(), id).changes) throw error(404, '공유를 찾을 수 없습니다.');
          stmt('DELETE FROM sessions WHERE share_id = ?').run(id);
          return json(res, 200, { revoked: true });
        }
        throw error(405, '지원하지 않는 요청입니다.');
      }
      const match = path.match(/^\/api\/v1\/public\/([A-Za-z0-9_-]{32})\/(document|download|unlock)$/);
      if (match) {
        const [, token, action] = match;
        const record = active(token);
        if (action === 'unlock' && req.method === 'POST') {
          rate(`unlock-ip:${ip}`, 20); rate(`unlock-share:${hash(token)}`, 10);
          const body = await readJson(req);
          if (!body || typeof body.password !== 'string' || body.password.length > 256) throw error(400, '비밀번호를 확인하세요.');
          if (record.password_hash) {
            const candidate = await passwordKey(body.password, record.salt);
            if (!timingSafeEqual(candidate, Buffer.from(record.password_hash, 'hex'))) throw error(401, '공유 비밀번호가 올바르지 않습니다.');
            active(token); // May have expired/revoked during KDF.
            const session = randomBytes(32).toString('base64url');
            const expires = Math.min(now() + 1800000, record.expires_at ?? Infinity);
            stmt('INSERT INTO sessions (hash, share_id, expires_at) VALUES (?, ?, ?)').run(hash(session), record.id, expires);
            res.setHeader('Set-Cookie', `pwshare-session=${session}; HttpOnly; SameSite=Strict; Path=/api/v1/public/${token}; Max-Age=${Math.max(0, Math.floor((expires - now()) / 1000))}${base.startsWith('https:') ? '; Secure' : ''}`);
          }
          return json(res, 200, { unlocked: true });
        }
        if (req.method !== 'GET' || action === 'unlock') throw error(405, '지원하지 않는 요청입니다.');
        authorize(req, record);
        if (action === 'document') return json(res, 200, { title: record.title, filename: record.filename, content: Buffer.from(record.content).toString('utf8'), createdAt: record.created_at, expiresAt: record.expires_at, revision: 1 });
        res.writeHead(200, {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Content-Disposition': `attachment; filename="document.md"; filename*=UTF-8''${encodeURIComponent(record.filename).replace(/['()*]/g, c => `%${c.charCodeAt(0).toString(16)}`)}`,
          'Content-Length': record.size,
        }); return res.end(Buffer.from(record.content));
      }
      if (req.method === 'GET' && (path === '/' || /^\/s\/[A-Za-z0-9_-]{32}$/.test(path))) return sendStatic(res, 'index.html');
      if (req.method === 'GET' && path.startsWith('/assets/')) return sendStatic(res, decodeURIComponent(path.slice(8)));
      throw error(404, '페이지를 찾을 수 없습니다.');
    } catch (err) {
      if (res.destroyed) return;
      if (res.headersSent) return res.destroy();
      if (!err.status) console.error('pwShare request failed:', err.code || err.name); // No URL, key, password or document.
      if (err.status === 429) res.setHeader('Retry-After', '60');
      json(res, err.status || 500, { error: err.status ? err.message : '공유 서버 오류가 발생했습니다.' });
    }
  });
  server.requestTimeout = 30000;
  server.headersTimeout = 10000;
  server.keepAliveTimeout = 5000;
  server.on('close', () => { clearInterval(cleanup); db.close(); });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const server = createShareService({ development: process.env.PWSHARE_DEV_HTTP === '1' });
  server.listen(Number(process.env.PORT || 8080), process.env.HOST || '127.0.0.1', () => console.log('pwShare service ready.'));
  for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => server.close(() => process.exit(0)));
}
