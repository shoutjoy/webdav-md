import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nasShareBase, createNasShare, checkNasShare } from '../src/nasShareClient.js';

test('NAS endpoints require HTTPS, reject embedded credentials/paths, and permit loopback development', () => {
  assert.equal(nasShareBase('https://share.example.com/'), 'https://share.example.com');
  assert.equal(nasShareBase('http://127.0.0.1:8080'), 'http://127.0.0.1:8080');
  for (const value of ['http://nas.example.com', 'ftp://share.example.com', 'https://user:secret@share.example.com', 'https://share.example.com/path', 'https://share.example.com/?key=secret']) assert.throws(() => nasShareBase(value));
});

test('publishing preserves original bytes and refuses a server-directed cross-origin share URL', async t => {
  const calls = []; let foreign = false;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options });
    return Response.json(url.endsWith('/capabilities') ? { protocol: 'mdpro-nas-share', version: 1, snapshot: true, download: true, maxBytes: 1024 } : { url: `${foreign ? 'https://attacker.example.com' : 'https://share.example.com'}/s/${'A'.repeat(32)}` });
  });
  const content = new Uint8Array([239, 187, 191, 65, 13, 10]);
  const request = { base: 'https://share.example.com', key: 'a'.repeat(40), file: { name: '한글.md' }, content, password: 'test-password', days: '7' };
  const result = await createNasShare(request); assert.ok(result.url.startsWith(request.base));
  const body = JSON.parse(calls[1].options.body); assert.deepEqual(Buffer.from(body.contentBase64, 'base64'), Buffer.from(content));
  assert.equal(calls[1].options.credentials, 'omit'); assert.equal(calls[1].options.referrerPolicy, 'no-referrer');
  assert.equal(calls[1].options.headers.Authorization, `Bearer ${request.key}`);
  assert.ok(!('webdavPassword' in body)); assert.ok(!('key' in body));
  foreign = true; await assert.rejects(() => createNasShare(request), /공유 URL/);
});

test('unavailable or incompatible NAS APIs fail explicitly without snapshot fallback', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('<html>static site</html>'));
  await assert.rejects(() => checkNasShare('https://share.example.com'), /NAS 공유 API 응답/);
  globalThis.fetch = async () => Response.json({ version: 0 });
  await assert.rejects(() => checkNasShare('https://share.example.com'), /지원되는 NAS/);
});
