const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../dist');
const publicBase = 'https://public-share.test/app/';

function serveBuild(route) {
  let pathname = new URL(route.request().url()).pathname.replace(/^\/app\//, '/');
  if (pathname === '/') pathname = '/index.html';
  const file = path.join(root, pathname);
  const mime = { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.html': 'text/html' };
  return route.fulfill({ path: fs.existsSync(file) && fs.statSync(file).isFile() ? file : path.join(root, 'index.html'), contentType: mime[path.extname(file)] || 'text/html' });
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const creator = await browser.newContext();
    const page = await creator.newPage();
    page.setDefaultTimeout(10000);
    let apiPosts = 0;
    let ready = false;
    await page.route('http://localhost:5173/**', route => {
      if (route.request().url().includes('/api/webdav-shares')) apiPosts++;
      return serveBuild(route);
    });
    await page.route('https://public-share.test/**', route => {
      if (route.request().url().endsWith('/mdpro-share-capabilities.json')) return route.fulfill({ json: { passwordSnapshotVersion: ready ? 1 : 0 } });
      return serveBuild(route);
    });
    await page.addInitScript(() => {
      localStorage.setItem('webdav-file-tools-mode', 'always');
      sessionStorage.setItem('webdav-viewer-active-session', JSON.stringify({ url: 'https://nas.test', username: 'fixture-user', password: 'fixture-NAS-password' }));
    });
    await page.route('https://nas.test/**', route => {
      const req = route.request();
      const pathname = decodeURIComponent(new URL(req.url()).pathname);
      if (req.method() === 'PROPFIND' && pathname === '/') return route.fulfill({ status: 207, contentType: 'application/xml', body: '<?xml version="1.0"?><d:multistatus xmlns:d="DAV:"><d:response><d:href>/</d:href><d:propstat><d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response><d:response><d:href>/result.md</d:href><d:propstat><d:prop><d:resourcetype/><d:getcontentlength>32</d:getcontentlength></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response></d:multistatus>' });
      if (req.method() === 'GET' && pathname === '/result.md') return route.fulfill({ contentType: 'text/plain', body: '# 암호화 공유\n비밀 결과 😀' });
      return route.fulfill({ status: 404, body: '' });
    });
    await page.goto('http://localhost:5173/');
    await page.getByTitle('pwShare / innerShare / 내부 링크 만들기').click();
    await page.getByLabel('파일 공유 비밀번호').fill('share-secret-1234');
    await page.getByLabel(/공유 페이지 주소/).fill(publicBase);
    await page.getByRole('button', { name: 'pwShare 링크 만들기' }).click();
    await page.getByText(/공유 페이지에 pwShare 업데이트가 필요/).waitFor();
    assert.equal(await page.getByText('공유 링크 생성 완료').count(), 0);
    ready = true;
    await page.getByRole('button', { name: 'pwShare 링크 만들기' }).click();
    await page.getByText('공유 링크 생성 완료').waitFor();
    const link = await page.locator('input[readonly]').inputValue();
    assert.ok(link.startsWith(publicBase + '#pwShare=v1.'));
    assert.ok(!link.includes('fixture-NAS-password') && !link.includes('share-secret-1234'));
    assert.equal(apiPosts, 0);
    await creator.close();
    console.log('PASS: localhost creates an encrypted public URL; old viewer is rejected before success');

    const receiver = await browser.newContext();
    const recipient = await receiver.newPage();
    const forbidden = [];
    recipient.on('request', request => {
      if (request.url().includes('nas.test') || request.url().includes('/api/webdav-shares')) forbidden.push(request.url());
    });
    await recipient.route('https://public-share.test/**', serveBuild);
    await recipient.goto(link);
    assert.equal(await recipient.locator('article').count(), 0);
    assert.equal(await recipient.getByRole('button', {name:'.md 다운로드'}).count(), 0);
    await recipient.getByPlaceholder('공유 비밀번호').fill('wrong-password');
    await recipient.getByRole('button', { name: '문서 열기' }).click();
    await recipient.getByRole('alert').filter({ hasText: /비밀번호가 올바르지/ }).waitFor();
    assert.equal(await recipient.locator('article').count(), 0);
    assert.equal(await recipient.getByRole('button', {name:'.md 다운로드'}).count(), 0);
    await recipient.getByPlaceholder('공유 비밀번호').fill('share-secret-1234');
    await recipient.getByRole('button', { name: '문서 열기' }).click();
    await recipient.getByRole('heading', { name: '암호화 공유' }).waitFor();
    await recipient.getByText('비밀 결과 😀').waitFor();
    const pendingDownload = recipient.waitForEvent('download');
    await recipient.getByRole('button', { name: '.md 다운로드' }).click();
    const download = await pendingDownload;
    assert.equal(download.suggestedFilename(), 'result.md');
    const stream = await download.createReadStream();
    const chunks = []; for await (const chunk of stream) chunks.push(chunk);
    assert.equal(Buffer.concat(chunks).toString('utf8'), '# 암호화 공유\n비밀 결과 😀');
    await recipient.setViewportSize({width:390,height:844});
    assert.ok(await recipient.getByRole('button', {name:'.md 다운로드'}).isVisible());
    assert.equal(await recipient.evaluate(()=>document.documentElement.scrollWidth > innerWidth), false);
    console.log('PASS: unlocked .md download preserves exact UTF-8 source; mobile button remains reachable');
    assert.deepEqual(forbidden, []);
    await recipient.reload();
    await recipient.getByPlaceholder('공유 비밀번호').waitFor();
    assert.equal(await recipient.locator('article').count(), 0);
    assert.equal(await recipient.getByRole('button', {name:'.md 다운로드'}).count(), 0);
    console.log('PASS: independent recipient unlocks without sender PC/NAS/login/API; wrong password and reload stay locked');
    await receiver.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
