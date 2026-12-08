const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../dist');
const site = 'https://shoutjoy.github.io/webdav-md/';
const token = 'a'.repeat(64);
const fake = { url: 'https://webdav.freemath.synology.me', username: 'handoff-test', password: 'fake-test-only', autoConnect: true };
const xml = '<?xml version="1.0"?><d:multistatus xmlns:d="DAV:"><d:response><d:href>/</d:href><d:propstat><d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response></d:multistatus>';
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    for (const permission of ['prompt', 'granted', 'expired', 'normal']) {
      const context = await browser.newContext();
      await context.addInitScript(state => { navigator.permissions.query = async ({ name }) => ({ state: name === 'loopback-network' ? state : 'prompt' }); }, permission === 'granted' ? 'granted' : 'prompt');
      const page = await context.newPage(); let redeemed = 0, nas = 0;
      await page.route('**/*', async route => {
        const req = route.request(), url = new URL(req.url());
        if (url.origin === 'https://shoutjoy.github.io') {
          let relative = url.pathname.replace(/^\/webdav-md\//, ''); if (!relative || relative === '/') relative = 'index.html';
          relative = relative.replace(/^\//, ''); const file = path.resolve(root, relative);
          if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
          return route.fulfill({ contentType: ({ '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' })[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
        }
        if (url.href === 'http://127.0.0.1:5173/api/published-login') {
          redeemed++; assert.equal(req.method(), 'POST'); assert.equal(req.headers()['x-webdav-handoff'], token);
          return route.fulfill({ status: permission === 'expired' ? 410 : 200, headers: { 'Access-Control-Allow-Origin': 'https://shoutjoy.github.io', 'Cache-Control': 'no-store' }, json: { available: false, publishedHandoff: true, credentials: fake } });
        }
        if (url.origin === fake.url) {
          nas++; assert.equal(req.headers().authorization, 'Basic ' + Buffer.from(fake.username + ':' + fake.password).toString('base64'));
          return route.fulfill({ status: req.method() === 'PROPFIND' && url.pathname === '/' ? 207 : 404, contentType: 'application/xml', body: xml });
        }
        return route.abort(); // no real credentials or remote NAS access in this test
      });
      try {
        await page.goto(site + (permission === 'normal' ? '' : '#webdav-launch=' + token));
        if (permission === 'normal') {
          await page.getByRole('heading', { name: 'WebDAV 접속' }).waitFor(); assert.equal(redeemed, 0); assert.equal(nas, 0);
        } else {
          if (permission !== 'granted') {
            const button = page.getByRole('button', { name: '로컬 앱 저장 계정으로 접속', exact: true }); await button.waitFor();
            assert.equal(redeemed, 0); assert.equal(new URL(page.url()).hash, '');
            await button.click();
          }
          if (permission === 'expired') {
            await page.getByText('전달 시간이 만료되었거나 이미 사용했습니다. 실행 앱에서 배포 사이트 열기를 다시 눌러 주세요.').waitFor(); assert.equal(nas, 0);
            assert.equal(await page.getByRole('button', { name: '접속하기', exact: true }).isVisible(), true);
          } else {
            await page.locator('.webdav-shell').waitFor(); assert.equal(redeemed, 1); assert.ok(nas > 0); assert.equal(new URL(page.url()).hash, '');
            assert.equal(await page.evaluate(() => localStorage.getItem('webdav-viewer-login')), null);
          }
        }
        console.log('PASS: hosted origin ' + permission + ' handoff flow');
      } catch (error) { console.error('Test page:', (await page.locator('body').innerText()).slice(0, 700)); throw error; }
      finally { await context.close(); }
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
