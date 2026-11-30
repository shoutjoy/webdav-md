import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat, mkdtemp, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join, extname, sep } from 'node:path';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { createShareService } from '../server.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = resolve(import.meta.dirname, '../../..');
const key = 'browser-owner-key-over-32-characters-long';
const raw = '\ufeff' + String.raw`# NAS 외부 공유 검증

원문 😀 **굵은 글씨**

일반 인라인: \(\beta = .792\)

이중 이스케이프: \\(\\beta = .792\\)

괄호 안 수식: (\(\beta = .792\))

통계 유의성: \(*p<.05, **p<.01, ***p<.001\)

합계: \(\sum \beta_i^2\)

분수: \(\text{AVE}=\frac{2.7069}{4}=0.677\)

코드와 수식: ` + '`result$points`' + String.raw` 다음 값은 $x_i$이다.

일반 문장: (Self-Efficacy), (A/B testing), (→ 동기 부여)

정렬 환경:
$$
\begin{aligned}
a &= b \\
c &= d
\end{aligned}
$$

fit$eig, fit$row$coord, fit$col$coord

| 항목 | 값 |
| --- | --- |
| 가 | 1 |

![비공개 이미지](../private.png)
![외부 이미지](https://tracker.example.test/image.png)
[상대 파일](../secret.md)
<script>window.pwShareXss = 1</script>
<img src=x onerror="window.pwShareXss=2">

` + '```mermaid\ngraph LR\n  A[시작] --> B[완료]\n```\n';
const bytes = Buffer.from(raw.replace(/\n/g, '\r\n'));
const dir = await mkdtemp(join(tmpdir(), 'pwshare-browser-'));
let browser; let service; let creatorServer;
const close = server => server ? new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }) : Promise.resolve();
try {
  creatorServer = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      let file = resolve(root, 'dist', '.' + path);
      if (!file.startsWith(resolve(root, 'dist') + sep)) file = resolve(root, 'dist/index.html');
      if (!(await stat(file).catch(() => null))?.isFile()) file = resolve(root, 'dist/index.html');
      const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm' };
      const data = await readFile(file);
      res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' }); res.end(data);
    } catch { if (!res.headersSent) res.writeHead(500); res.end(); }
  });
  creatorServer.listen(0, '127.0.0.1'); await once(creatorServer, 'listening');
  const creatorBase = `http://127.0.0.1:${creatorServer.address().port}`;
  const reservation = createServer(); reservation.listen(0, '127.0.0.1'); await once(reservation, 'listening');
  const port = reservation.address().port; await close(reservation);
  const base = `http://127.0.0.1:${port}`;
  service = createShareService({ ownerKey: key, publicBaseUrl: base, development: true, allowedOrigins: [creatorBase], dataDir: dir });
  service.listen(port, '127.0.0.1'); await once(service, 'listening');
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const errors = [];
  async function writer() {
    const context = await browser.newContext(); const page = await context.newPage(); page.setDefaultTimeout(15000);
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      localStorage.setItem('webdav-file-tools-mode', 'always');
      sessionStorage.setItem('webdav-viewer-active-session', JSON.stringify({ url: 'https://nas.test', username: 'fixture-user', password: 'fixture-webdav-password' }));
    });
    await page.route('https://nas.test/**', route => {
      const request = route.request(); const path = new URL(request.url()).pathname;
      if (request.method() === 'PROPFIND' && path === '/') return route.fulfill({ status: 207, contentType: 'application/xml', body: '<?xml version="1.0"?><d:multistatus xmlns:d="DAV:"><d:response><d:href>/</d:href><d:propstat><d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response><d:response><d:href>/result.md</d:href><d:propstat><d:prop><d:resourcetype/><d:getcontentlength>2000</d:getcontentlength></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response></d:multistatus>' });
      if (request.method() === 'GET' && path === '/result.md') return route.fulfill({ contentType: 'text/markdown; charset=utf-8', body: bytes });
      return route.fulfill({ status: 404, body: '' });
    });
    await page.goto(creatorBase);
    await page.getByTitle('pwShare / innerShare / 내부 링크 만들기').click();
    await page.getByRole('button', { name: 'NAS 외부 공유', exact: true }).click();
    await page.getByLabel('서버 주소', { exact: true }).fill(base);
    await page.getByLabel('발행 키', { exact: true }).fill(key);
    return { context, page };
  }
  const creator = await writer();
  let uploaded;
  creator.page.on('request', req => {
    if (req.method() === 'POST' && req.url() === `${base}/api/v1/shares`) uploaded = req.postDataJSON();
  });
  await creator.page.getByLabel('NAS 공유 비밀번호', { exact: true }).fill('shared-password-123');
  await creator.page.getByRole('button', { name: 'NAS 외부 공유 링크 만들기' }).click();
  await creator.page.getByText('공유 링크 생성 완료').waitFor();
  const link = await creator.page.getByLabel('복사할 링크').inputValue(); assert.match(link, /\/s\/[A-Za-z0-9_-]{32}$/);
  assert.deepEqual(Buffer.from(uploaded.contentBase64, 'base64'), bytes);
  assert.ok(!JSON.stringify(uploaded).includes('fixture-webdav-password')); assert.ok(!JSON.stringify(uploaded).includes('nas.test'));
  const storage = await creator.page.evaluate(() => JSON.stringify({ ...localStorage })); assert.ok(!storage.includes(key));
  await creator.context.close(); // Publication remains available with publisher gone.
  console.log('PASS: real MDpro UI -> independent NAS API publication, raw BOM/CRLF preserved, no WebDAV credential upload or stored owner key');

  const receiver = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await receiver.newPage(); page.setDefaultTimeout(15000); const receiverRequests = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', req => receiverRequests.push(req.url()));
  await page.goto(link);
  await page.locator('#unlock:not([hidden])').waitFor();
  assert.equal(await page.locator('#document').isVisible(), false);
  await page.getByLabel('공유 비밀번호').fill('incorrect'); await page.getByRole('button', { name: '문서 열기' }).click();
  await page.getByRole('alert').filter({ hasText: '공유 비밀번호가 올바르지 않습니다.' }).waitFor();
  await page.getByLabel('공유 비밀번호').fill('shared-password-123'); await page.getByRole('button', { name: '문서 열기' }).click();
  await page.locator('#document:not([hidden])').waitFor();
  console.log('Recipient visible:', await page.locator('#render-status').textContent());
  try { await page.getByRole('heading', { name: 'NAS 외부 공유 검증' }).waitFor(); }
  catch (error) { console.log('Document diagnostics:', await page.evaluate(() => ({ content: document.getElementById('content').innerHTML.slice(0, 800), status: document.getElementById('render-status').textContent, parser: typeof window.markdownit, math: typeof window.MathRender, purify: typeof window.DOMPurify })), errors); throw error; }
  try {
    await page.waitForFunction(() => document.querySelectorAll('#content mjx-container').length >= 8 && document.querySelector('.mermaid-diagram svg'), null, { timeout: 15000 });
  } catch (error) {
    console.log('Render diagnostics:', await page.evaluate(() => ({ math: document.querySelectorAll('mjx-container').length, diagrams: document.querySelectorAll('.mermaid-diagram').length, errors: document.querySelectorAll('[data-render-error]').length, status: document.getElementById('render-status').textContent, text: document.getElementById('content').textContent?.slice(0, 500), engine: typeof window.MathJax?.typesetPromise })), errors);
    throw error;
  }
  assert.ok((await page.locator('.mermaid-diagram').textContent()).includes('시작'));
  assert.ok((await page.locator('.mermaid-diagram').textContent()).includes('완료'));
  assert.equal(await page.locator('#content table').count(), 1);
  assert.equal(await page.locator('#content script, #content img, #content mjx-merror, #content [data-mjx-error]').count(), 0);
  assert.equal(await page.evaluate(() => window.pwShareXss), undefined);
  assert.equal(await page.locator('#content code').filter({ hasText: 'result$points' }).count(), 1);
  assert.ok((await page.locator('#content').textContent()).includes('Self-Efficacy'));
  assert.ok((await page.locator('#content').textContent()).includes('fit$row$coord'));
  assert.ok(!(await page.locator('#content').innerHTML()).includes('@@MATHSEG_'));
  assert.equal(await page.locator('#content a').filter({ hasText: '상대 파일' }).getAttribute('href'), '#');
  assert.ok(receiverRequests.every(url => url.startsWith(base)));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
  const pending = page.waitForEvent('download'); await page.getByRole('link', { name: '.md 다운로드' }).click();
  const download = await pending; assert.equal(download.suggestedFilename(), 'result.md');
  const stream = await download.createReadStream(); const parts = []; for await (const part of stream) parts.push(part);
  assert.deepEqual(Buffer.concat(parts), bytes);
  const artifacts = resolve(root, '.tmp/pwshare-browser'); await mkdir(artifacts, { recursive: true });
  await page.screenshot({ path: join(artifacts, 'recipient-mobile.png'), fullPage: true });
  console.log('PASS: isolated mobile recipient, password gate, local-only MathJax/Mermaid, XSS/image blocking and exact-byte .md download');
  await page.reload(); await page.getByRole('heading', { name: 'NAS 외부 공유 검증' }).waitFor();
  const manager = await writer();
  await manager.page.getByRole('button', { name: '내 공유 목록 새로고침' }).click();
  await manager.page.getByRole('button', { name: '공유 중지', exact: true }).click();
  await manager.page.getByText('공유 중지됨', { exact: false }).waitFor();
  await page.reload(); await page.getByRole('alert').filter({ hasText: /만료·중지/ }).waitFor();
  assert.equal(await page.locator('#document').isVisible(), false);
  assert.deepEqual(errors, []);
  console.log('PASS: management list and revocation block an existing recipient session; no uncaught browser errors');
} finally {
  await browser?.close(); await close(service); await close(creatorServer); await rm(dir, { recursive: true, force: true });
}
