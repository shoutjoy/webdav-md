import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { createLocalLoginMiddleware } from '../src/localLoginServer.js';
import { readLocalLogin, saveLocalLogin } from '../src/localLogin.js';

async function fixture(t, enabled = true) {
  let stored = null;
  const calls = [];
  const handler = createLocalLoginMiddleware({ exe: enabled ? path.resolve('dist_exe/WebDAV-Launcher.exe') : '', bridge: async (_, action, input) => {
    calls.push(action);
    if (action === 'read') return { available: true, credentials: stored };
    stored = action === 'write' ? JSON.parse(input) : null; return { ok: true };
  } });
  const server = http.createServer((req, res) => handler(req, res, () => { res.statusCode = 404; res.end(); }));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }));
  const request = (method = 'GET', body, headers = {}) => new Promise((resolve, reject) => {
    const req = http.request(`http://127.0.0.1:${server.address().port}/api/local-login`, { method, headers: { Host: '127.0.0.1:5173', 'X-WebDAV-Local-Login': '1', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers } }, res => {
      let text = ''; res.setEncoding('utf8'); res.on('data', chunk => text += chunk);
      res.on('end', () => resolve({ status: res.statusCode, headers: { get: key => res.headers[key] }, json: async () => JSON.parse(text) }));
    }); req.on('error', reject); req.end(body === undefined ? undefined : JSON.stringify(body));
  });
  return { request, calls };
}
test('local encrypted bridge stores/reads/deletes and disables caching', async t => {
  const { request, calls } = await fixture(t);
  const sample = { url: 'https://example.invalid/dav', username: '한글-user', password: 'test-only-한글', autoConnect: false };
  assert.equal((await request('POST', sample, { Origin: 'http://127.0.0.1:5173', 'Sec-Fetch-Site': 'same-origin' })).status, 200);
  const response = await request();
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), { available: true, credentials: sample });
  assert.equal((await request('DELETE')).status, 200);
  assert.equal((await (await request()).json()).credentials, null);
  assert.deepEqual(calls, ['write', 'read', 'delete', 'read']);
});
test('cross-origin, forged Host, cross-site, absent custom header and preflight are denied before accessing credentials', async t => {
  const { request, calls } = await fixture(t);
  for (const headers of [{ Origin: 'https://evil.invalid' }, { Host: 'evil.invalid' }, { 'Sec-Fetch-Site': 'cross-site' }, { 'X-WebDAV-Local-Login': '' }]) {
    assert.equal((await request('GET', undefined, headers)).status, 403);
    assert.equal((await request('DELETE', undefined, headers)).status, 403);
  }
  assert.equal((await request('OPTIONS')).status, 405);
  assert.deepEqual(calls, []);
});
test('invalid and oversized credentials never reach the native bridge', async t => {
  const { request, calls } = await fixture(t);
  for (const body of [{}, { url: 'file:///etc', username: 'x', password: 'x' }, { url: 'https://user:pass@example.invalid', username: 'x', password: 'x' }, { url: 'https://example.invalid', username: 'x', password: '' }]) assert.equal((await request('POST', body)).status, 400);
  assert.equal((await request('POST', { padding: 'x'.repeat(40000) })).status, 413);
  assert.deepEqual(calls, []);
});
test('regular dev servers expose no local credentials without launcher activation', async t => {
  const { request, calls } = await fixture(t, false);
  assert.equal((await request()).status, 404); assert.deepEqual(calls, []);
});
test('hosted sites never fetch local saved credentials and disabled bridge is optional', async () => {
  assert.equal((await readLocalLogin({ hostname: 'example.com', fetcher: () => { throw Error('Must not fetch'); } })).available, false);
  assert.equal((await readLocalLogin({ hostname: '127.0.0.1', fetcher: async () => ({ status: 404 }) })).available, false);
});
test('browser saves passwords only to the local bridge body and surfaces storage failures', async () => {
  let recorded;
  await saveLocalLogin({ url: 'https://example.invalid', username: 'test', password: 'fake' }, { fetcher: async (url, init) => { recorded = { url, ...init }; return { ok: true }; } });
  assert.equal(recorded.url, '/api/local-login'); assert.equal(recorded.headers['X-WebDAV-Local-Login'], '1'); assert.equal(JSON.parse(recorded.body).autoConnect, true);
  await assert.rejects(saveLocalLogin(null, { fetcher: async () => ({ ok: false }) }));
});
