import assert from 'node:assert/strict';
import test from 'node:test';
import { publicShareBase, passwordSnapshotUrl, readPasswordSnapshot, validatePasswordSnapshot, ensurePasswordSharePage } from '../src/passwordShare.js';

test('local URLs use a public viewer, preserving configured application path', () => {
  assert.equal(publicShareBase('http://localhost:5173/?pwShare=local'), 'https://shoutjoy.github.io/webdav-md/');
  assert.equal(publicShareBase('http://127.0.0.1:5173/', 'https://share.example/app/?old=1#old'), 'https://share.example/app/');
  for (const base of ['http://example.com/', 'https://localhost/', 'https://127.0.0.1/', 'https://192.168.1.2/', 'https://10.0.0.3/', 'https://[::1]/', 'https://name:password@example.com/']) {
    assert.throws(() => publicShareBase('http://localhost/', base), /HTTPS/);
  }
});

test('portable pwShare encrypts Korean content; wrong password and tampering cannot reveal it', async () => {
  const base = 'https://viewer.example/subapp/';
  const password = '암호-1234';
  const content = '# 비밀 문서 😀\n한글 결과';
  const first = new URL(await passwordSnapshotUrl(base, '기밀.md', content, password));
  const second = new URL(await passwordSnapshotUrl(base, '기밀.md', content, password));
  assert.equal(first.origin + first.pathname, base);
  assert.equal(first.search, '');
  assert.ok(first.hash.startsWith('#pwShare=v1.'));
  assert.notEqual(first.hash, second.hash);
  assert.ok(!decodeURIComponent(first.href).includes(password));
  assert.ok(!first.href.includes('비밀'));
  assert.deepEqual(await readPasswordSnapshot(first.hash, password), { name: '기밀.md', content, mode: 'pwShare · 생성 시점 사본' });
  await assert.rejects(readPasswordSnapshot(first.hash, 'wrong'), /비밀번호/);
  const chunks = first.hash.split('.');
  chunks[3] = (chunks[3][0] === 'A' ? 'B' : 'A') + chunks[3].slice(1);
  await assert.rejects(readPasswordSnapshot(chunks.join('.'), password), /비밀번호/);
});

test('empty passwords, unsupported versions, oversized and truncated shares fail clearly', async () => {
  await assert.rejects(passwordSnapshotUrl('https://example.test/', 'a.md', 'test', ''), /비밀번호/);
  await assert.rejects(passwordSnapshotUrl('https://example.test/', 'a.md', '가'.repeat(12000), 'abc'), /큽니다/);
  for (const hash of ['#pwShare=v2.abc', '#pwShare=v1.a.b.c', '#pwShare=v1.' + 'x'.repeat(48001)]) {
    assert.throws(() => validatePasswordSnapshot(hash), /손상/);
  }
});

test('viewer readiness prevents false success against old static deployments', async () => {
  let requested;
  await ensurePasswordSharePage('https://viewer.test/sub/', async (url, options) => {
    requested = url.href;
    assert.equal(options.credentials, 'omit');
    return new Response('{"passwordSnapshotVersion":1}');
  });
  assert.equal(requested, 'https://viewer.test/sub/mdpro-share-capabilities.json');
  for (const response of [new Response('<html>old app</html>'), new Response('{}'), new Response('', { status: 404 })]) {
    await assert.rejects(ensurePasswordSharePage('https://viewer.test/', async () => response), /업데이트/);
  }
});
