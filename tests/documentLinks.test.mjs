import assert from 'node:assert/strict';
import test from 'node:test';
import { internalDocumentUrl, snapshotShareUrl, hasSnapshotShare, readSnapshotShare, readShareResponse } from '../src/documentLinks.js';
import { parseInternalDocumentLink } from '../src/documentLinks.js';
import { sharedMarkdownFilename } from '../src/shareDownload.js';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

test('internal route accepts same app paths and keeps unrelated web links external', () => {
  const app = 'https://example.test/app/';
  assert.deepEqual(parseInternalDocumentLink(app + '?document=%2F한글.md&server=https%3A%2F%2Fnas.test', app), { remotePath: '/한글.md', server: 'https://nas.test' });
  assert.ok(parseInternalDocumentLink('https://example.test/app/index.html?document=/a.md', app));
  for (const link of ['https://other.test/app/?document=/a.md', 'https://example.test/other/?document=/a.md', app + '#anchor', app + '?document=relative.md', app + '?document=/folder/']) assert.equal(parseInternalDocumentLink(link, app), null);
});

test('shared link handler delegates internal links and preserves external new-window behavior', () => {
  const source = readFileSync(new URL('../mdpro/js/app.js', import.meta.url), 'utf8');
  const code = source.slice(source.indexOf('function isDocumentNavigationLink('), source.indexOf('function applyInline2RefLinkTargets('));
  let listener, delegated = false, opened = 0;
  const window = { openWebdavDocumentLink: () => delegated, open: () => opened++ };
  const context = vm.createContext({ window }); vm.runInContext(code, context);
  const link = { href: 'https://example.test/', getAttribute: () => 'https://example.test/' };
  context.applyDocumentLinkTargets({ querySelectorAll: () => [], addEventListener: (_, fn) => listener = fn, contains: () => true });
  const event = () => ({ target: { closest: () => link }, preventDefault() {}, stopImmediatePropagation() {} });
  delegated = true; listener(event()); assert.equal(opened, 0);
  delegated = false; listener(event()); assert.equal(opened, 1);
});

test('download filename is a safe basename with .md extension', () => {
  assert.equal(sharedMarkdownFilename('../폴더/한글 보고서.markdown'), '한글 보고서.md');
  assert.equal(sharedMarkdownFilename('C:\\docs\\원문.txt'), '원문.md');
  assert.equal(sharedMarkdownFilename('<a>?.md'), '_a__.md');
  assert.equal(sharedMarkdownFilename(''), 'document.md');
});

test('internal link preserves application base and encodes Korean paths without credentials', () => {
  const link = new URL(internalDocumentUrl('https://example.test/app/?pwShare=old#old', '/폴더/결과 #1.md', 'https://nas.test/dav/'));
  assert.equal(link.pathname, '/app/');
  assert.equal(link.searchParams.get('document'), '/폴더/결과 #1.md');
  assert.equal(link.searchParams.get('server'), 'https://nas.test/dav');
  assert.equal(link.searchParams.has('pwShare'), false);
  assert.equal(link.hash, '');
});

test('innerShare snapshot round trips Unicode Markdown and uses only whitelisted fields', () => {
  const content = '# 결과 😀\n[측정도구](https://example.test/app/?document=measure.md)\n<script>alert(1)</script>';
  const link = new URL(snapshotShareUrl('https://example.test/app/?document=secret#old', '결과.md', content));
  assert.equal(link.search, '');
  assert.ok(hasSnapshotShare(link.hash));
  assert.ok(link.hash.startsWith('#innerShare=v1.'));
  assert.deepEqual(readSnapshotShare(link.hash), { name: '결과.md', content, mode: 'innerShare · 생성 시점 사본' });
  assert.deepEqual(readSnapshotShare(link.hash.replace('#innerShare=', '#openShare=')), readSnapshotShare(link.hash));
});

test('damaged, unsupported, oversized snapshots show actionable errors', () => {
  for (const hash of ['#innerShare=v1.not-json', '#innerShare=v2.abc', '#innerShare=v1.' + 'x'.repeat(48001)]) {
    assert.throws(() => readSnapshotShare(hash), /공유 링크/);
  }
  assert.throws(() => snapshotShareUrl('https://example.test/', 'large.md', '가'.repeat(12000)), /내부 링크/);
});

test('HTML fallback responses are recognized without leaking an unexpected-token error', async () => {
  for (const status of [200, 404, 405]) {
    await assert.rejects(readShareResponse(new Response('<!doctype html><html>fallback</html>', { status })), error => {
      assert.equal(error.shareServerUnavailable, true);
      assert.match(error.message, /공유 서버/);
      return true;
    });
  }
});

test('JSON auth and server errors remain intact; malformed service errors do not enable snapshot fallback', async () => {
  assert.deepEqual(await readShareResponse(new Response('{"error":"비밀번호 오류","passwordRequired":true}', { status: 401 })), { error: '비밀번호 오류', passwordRequired: true });
  await assert.rejects(readShareResponse(new Response('<html>bad gateway</html>', { status: 502 })), error => !error.shareServerUnavailable);
  await assert.rejects(readShareResponse(new Response('null')), error => !error.shareServerUnavailable);
});
