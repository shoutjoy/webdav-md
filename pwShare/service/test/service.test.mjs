import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createShareService } from '../server.mjs';

const key = 'test-owner-key-contains-over-32-characters';
async function fixture(t, extra = {}) {
  const dataDir = await mkdtemp(join(tmpdir(), 'pwshare-test-'));
  const options = { publicBaseUrl: 'http://127.0.0.1:8080', development: true, ownerKey: key, dataDir, allowedOrigins: ['http://localhost:5173'], ...extra };
  let server;
  const start = async () => {
    server = createShareService(options); server.listen(0, '127.0.0.1'); await once(server, 'listening');
    return `http://127.0.0.1:${server.address().port}`;
  };
  let base = await start();
  const close = () => new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
  t.after(async () => { await close(); await rm(dataDir, { recursive: true, force: true }); });
  return {
    request: (path, init) => fetch(`${base}${path}`, init),
    publish: async (body, auth = key) => fetch(`${base}/api/v1/shares`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth}` }, body: JSON.stringify({ filename: '한글 문서 😀.md', contentBase64: Buffer.from('# 비밀\r\n원문 😀').toString('base64'), ...body }) }),
    restart: async () => { await close(); base = await start(); },
  };
}
const owner = { Authorization: `Bearer ${key}` };

test('publisher authentication, CORS, private gate, byte-identical download, durable restart and revocation', async t => {
  const f = await fixture(t);
  const original = Buffer.from('\ufeff# 비밀\r\n원문 😀\n<script>alert(1)</script>');
  assert.equal((await f.publish({}, 'incorrect')).status, 401);
  assert.equal((await f.request('/api/v1/shares')).status, 401);
  assert.equal((await f.request('/api/v1/capabilities', { headers: { Origin: 'https://attacker.test' } })).status, 403);
  const preflight = await f.request('/api/v1/shares', { method: 'OPTIONS', headers: { Origin: 'http://localhost:5173' } });
  assert.equal(preflight.status, 204); assert.equal(preflight.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  const response = await f.publish({ password: 'correct-password', contentBase64: original.toString('base64') });
  assert.equal(response.status, 201);
  const published = await response.json(); const token = published.url.split('/').pop();
  assert.match(token, /^[A-Za-z0-9_-]{32}$/); assert.ok(!published.url.includes('correct-password'));
  const path = `/api/v1/public/${token}`;
  for (const kind of ['document', 'download']) {
    const locked = await f.request(`${path}/${kind}`); assert.equal(locked.status, 401);
    assert.ok(!(await locked.text()).includes('# 비밀'));
  }
  const shell = await f.request(`/s/${token}`); assert.equal(shell.status, 200); assert.ok(!(await shell.text()).includes('# 비밀'));
  const unlock = password => f.request(`${path}/unlock`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
  assert.equal((await unlock('wrong-password')).status, 401);
  const success = await unlock('correct-password'); assert.equal(success.status, 200);
  const cookie = success.headers.get('set-cookie').split(';')[0]; const headers = { Cookie: cookie };
  assert.match(success.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
  await f.restart();
  const doc = await f.request(`${path}/document`, { headers }); assert.equal(doc.status, 200); assert.equal((await doc.json()).content, original.toString('utf8'));
  const download = await f.request(`${path}/download`, { headers });
  assert.equal(download.status, 200); assert.deepEqual(Buffer.from(await download.arrayBuffer()), original);
  assert.match(download.headers.get('content-disposition'), /filename\*=UTF-8''/);
  assert.equal(download.headers.get('cache-control'), 'no-store');
  const listing = await (await f.request('/api/v1/shares', { headers: owner })).json();
  assert.equal(listing.shares.length, 1); assert.ok(!JSON.stringify(listing).includes(token)); assert.ok(!JSON.stringify(listing).includes('password_hash'));
  assert.equal((await f.request(`/api/v1/shares/${published.id}`, { method: 'DELETE', headers: owner })).status, 200);
  for (const kind of ['document', 'download']) assert.equal((await f.request(`${path}/${kind}`, { headers })).status, 404);
  await f.restart(); assert.equal((await f.request(`${path}/document`, { headers })).status, 404);
});

test('public snapshot expiry is enforced on document/download without cookies and survives restart', async t => {
  let time = Date.now(); const f = await fixture(t, { now: () => time });
  const created = await (await f.publish({ expiresAt: time + 10000 })).json(); const token = created.url.split('/').pop();
  assert.equal((await f.request(`/api/v1/public/${token}/document`)).status, 200);
  time += 11000;
  for (const action of ['document', 'download', 'unlock']) assert.equal((await f.request(`/api/v1/public/${token}/${action}`)).status, 404);
  await f.restart(); assert.equal((await f.request(`/api/v1/public/${token}/download`)).status, 404);
});

test('validation, quotas, path confinement and bounded unlock attempts', async t => {
  const f = await fixture(t, { maxBytes: 256, maxStorage: 300 });
  for (const body of [
    { password: '1234' }, { expiresAt: 1 }, { filename: 'unsafe.html' },
    { contentBase64: '!!!' }, { contentBase64: Buffer.from([255]).toString('base64') },
    { contentBase64: Buffer.from([0]).toString('base64') },
  ]) assert.equal((await f.publish(body)).status, 400);
  assert.equal((await f.publish({ contentBase64: Buffer.alloc(257, 65).toString('base64') })).status, 413);
  const saved = await (await f.publish({ contentBase64: Buffer.alloc(200, 65).toString('base64') })).json();
  assert.equal((await f.publish({ contentBase64: Buffer.alloc(200, 65).toString('base64') })).status, 507);
  assert.equal((await f.request('/assets/%2e%2e%2fserver.mjs')).status, 404);
  assert.equal((await f.request('/assets/%2e%2e%2fdata/shares.sqlite')).status, 404);
  const token = saved.url.split('/').pop();
  for (let i = 0; i < 10; i++) assert.equal((await f.request(`/api/v1/public/${token}/unlock`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"password":""}' })).status, 200);
  const limited = await f.request(`/api/v1/public/${token}/unlock`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"password":""}' });
  assert.equal(limited.status, 429); assert.equal(limited.headers.get('retry-after'), '60');
});

test('unsafe production configuration is rejected', () => {
  assert.throws(() => createShareService({ publicBaseUrl: 'http://192.168.1.2', ownerKey: key }), /HTTPS/);
  assert.throws(() => createShareService({ publicBaseUrl: 'https://share.example.com/path', ownerKey: key }), /without a path/);
  assert.throws(() => createShareService({ publicBaseUrl: 'https://share.example.com', ownerKey: 'short' }), /32/);
});
