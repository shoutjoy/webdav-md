import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { createPublishedLoginMiddleware, PUBLISHED_SITE, PUBLISHED_ORIGIN, TICKET_PATH, REDEEM_PATH } from '../src/publishedLoginServer.js';
import { createPublishedLoginReader } from '../src/publishedLogin.js';

const fake = { url: 'https://example.invalid/dav', username: 'fake-user', password: 'fake-only-secret', autoConnect: false };
async function fixture(t, saved = fake) {
  let clock = 1000, reads = 0;
  const middleware = createPublishedLoginMiddleware({ exe: path.resolve('dist_exe/WebDAV-Launcher.exe'), now: () => clock, ttl: 1000, bridge: async () => { reads++; return { credentials: saved }; } });
  const server = http.createServer((req, res) => middleware(req, res, () => { res.statusCode = 404; res.end(); }));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const request = (route, headers = {}, method = 'POST') => new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port: server.address().port, path: route, method, headers: { Host: '127.0.0.1:5173', ...headers } }, res => {
      let text = ''; res.setEncoding('utf8'); res.on('data', chunk => text += chunk); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text, json: () => text ? JSON.parse(text) : null }));
    }); req.on('error', reject); req.end();
  });
  const issue = async () => { const r = await request(TICKET_PATH, { 'X-WebDAV-Local-Login': '1' }); return { response: r, token: r.json()?.url?.split('=')[1] }; };
  return { request, issue, reads: () => reads, expire: () => { clock += 1001; } };
}
test('native click issues password-free URL; exact published origin redeems once', async t => {
  const f = await fixture(t); const { response, token } = await f.issue();
  assert.equal(response.status, 200); assert.equal(response.json().url, `${PUBLISHED_SITE}#webdav-launch=${token}`);
  assert.match(token, /^[a-f0-9]{64}$/); assert.ok(!response.text.includes(fake.username)); assert.ok(!response.text.includes(fake.password));
  const headers = { Origin: PUBLISHED_ORIGIN, 'X-WebDAV-Handoff': token };
  const redeemed = await f.request(REDEEM_PATH, headers);
  assert.equal(redeemed.status, 200); assert.equal(redeemed.headers['access-control-allow-origin'], PUBLISHED_ORIGIN); assert.equal(redeemed.headers['cache-control'], 'no-store');
  assert.deepEqual(redeemed.json().credentials, { ...fake, autoConnect: true });
  assert.equal((await f.request(REDEEM_PATH, headers)).status, 410);
});
test('foreign origin cannot create/consume tickets or expand CORS; GET cannot redeem', async t => {
  const f = await fixture(t);
  assert.equal((await f.request(TICKET_PATH, { Origin: PUBLISHED_ORIGIN, 'X-WebDAV-Local-Login': '1' })).status, 403);
  assert.equal(f.reads(), 0);
  const { token } = await f.issue();
  const wrong = await f.request(REDEEM_PATH, { Origin: 'https://evil.invalid', 'X-WebDAV-Handoff': token });
  assert.equal(wrong.status, 403); assert.equal(wrong.headers['access-control-allow-origin'], undefined);
  assert.equal((await f.request(REDEEM_PATH, { Origin: PUBLISHED_ORIGIN, 'X-WebDAV-Handoff': token }, 'GET')).status, 405);
  assert.equal((await f.request(REDEEM_PATH, { Origin: PUBLISHED_ORIGIN, 'X-WebDAV-Handoff': token })).status, 200);
});
test('short expiry, missing credentials, absent token and concurrency are enforced', async t => {
  const f = await fixture(t); const { token } = await f.issue(); f.expire();
  assert.equal((await f.request(REDEEM_PATH, { Origin: PUBLISHED_ORIGIN, 'X-WebDAV-Handoff': token })).status, 410);
  assert.equal((await f.request(REDEEM_PATH, { Origin: PUBLISHED_ORIGIN })).status, 403);
  const next = await f.issue(); const headers = { Origin: PUBLISHED_ORIGIN, 'X-WebDAV-Handoff': next.token };
  assert.deepEqual((await Promise.all([f.request(REDEEM_PATH, headers), f.request(REDEEM_PATH, headers)])).map(r => r.status).sort(), [200, 410]);
  const empty = await fixture(t, null); assert.equal((await empty.issue()).response.status, 409);
});
test('only exact published origin and handoff header get preflight permission', async t => {
  const f = await fixture(t);
  const preflight = { Origin: PUBLISHED_ORIGIN, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'x-webdav-handoff' };
  assert.equal((await f.request(REDEEM_PATH, preflight, 'OPTIONS')).status, 204);
  assert.equal((await f.request(REDEEM_PATH, { ...preflight, 'Access-Control-Request-Headers': 'authorization' }, 'OPTIONS')).status, 403);
});
function readerFixture(permission = 'prompt', hash = '#webdav-launch=' + 'a'.repeat(64), pathname = '/webdav-md/') {
  let calls = 0, erased;
  const location = { origin: PUBLISHED_ORIGIN, pathname, hash, search: '?keep=1' };
  const read = createPublishedLoginReader({ location, history: { state: {}, replaceState: (_, __, href) => { erased = href; } }, permissions: { query: async () => ({ state: permission }) }, fetcher: async (url, init) => {
    calls++; assert.equal(url, 'http://127.0.0.1:5173/api/published-login'); assert.equal(init.headers['X-WebDAV-Handoff'], 'a'.repeat(64)); assert.equal(init.targetAddressSpace, 'loopback'); assert.equal(init.credentials, 'omit');
    return { ok: true, json: async () => ({ available: false, publishedHandoff: true, credentials: fake }) };
  } });
  return { read, calls: () => calls, erased: () => erased };
}
test('first permission waits for a user gesture; fragment removed without exposing password', async () => {
  const f = readerFixture(); assert.equal(f.erased(), '/webdav-md/?keep=1');
  assert.equal((await f.read()).publishedPending, true); assert.equal(f.calls(), 0);
  assert.equal((await f.read({ interactive: true })).credentials.password, fake.password); assert.equal(f.calls(), 1);
});
test('granted permission auto-connects with one shared redemption across StrictMode', async () => {
  const f = readerFixture('granted'); const [a, b] = await Promise.all([f.read(), f.read()]);
  assert.equal(f.calls(), 1); assert.equal(a, b); assert.equal((await f.read()).credentials.password, fake.password);
});
test('normal published visits and wrong repository never read local data', async () => {
  for (const f of [readerFixture('granted', ''), readerFixture('granted', '#webdav-launch=' + 'a'.repeat(64), '/other/')]) {
    assert.equal((await f.read()).credentials, null); assert.equal(f.calls(), 0);
  }
  assert.match((await readerFixture('denied').read()).notice, /차단/);
});
