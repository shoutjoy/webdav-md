const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const sample = { url: 'https://webdav.freemath.synology.me', username: 'local-test-user', password: 'fake-test-only-123', autoConnect: false };
const rootXml = '<?xml version="1.0"?><d:multistatus xmlns:d="DAV:"><d:response><d:href>/</d:href><d:propstat><d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response></d:multistatus>';
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const cases = [];
  async function scenario(initial, task, unauthorized = false) {
    const context = await browser.newContext();
    const page = await context.newPage();
    let stored = initial;
    const writes = [], auth = [], davRequests = [];
    await page.route('**/*', async route => {
      const request = route.request(), url = new URL(request.url());
      if (url.hostname !== '127.0.0.1') return route.abort(); // no real NAS/third-party requests
      if (url.pathname === '/api/local-login') {
        assert.equal(request.headers()['x-webdav-local-login'], '1');
        if (request.method() === 'POST') { stored = request.postDataJSON(); writes.push('POST'); }
        if (request.method() === 'DELETE') { stored = null; writes.push('DELETE'); }
        return route.fulfill({ json: request.method() === 'GET' ? { available: true, credentials: stored } : { ok: true } });
      }
      if (url.pathname.startsWith('/__webdav_proxy')) {
        davRequests.push(request.method() + ' ' + url.pathname);
        auth.push(request.headers().authorization || '');
        if (unauthorized) return route.fulfill({ status: 401, body: 'Unauthorized' });
        if (request.method() === 'PROPFIND' && url.pathname === '/__webdav_proxy/') return route.fulfill({ status: 207, contentType: 'application/xml', body: rootXml });
        return route.fulfill({ status: 404, body: '' });
      }
      return route.continue();
    });
    try { await page.goto('http://127.0.0.1:5173/'); await task({ page, writes, auth, stored: () => stored }); }
    catch (error) { console.error('Mock DAV requests:', davRequests); console.error('Visible test page:', (await page.locator('body').innerText()).slice(0, 1500)); throw error; }
    finally { await context.close(); }
  }
  try {
    await scenario(sample, async ({ page, auth }) => {
      await page.getByText('로컬 앱의 저장 정보를 불러왔습니다. 접속하기를 눌러 주세요.').waitFor();
      assert.equal(await page.getByLabel('아이디', { exact: true }).inputValue(), sample.username);
      assert.equal(await page.getByLabel('비밀번호', { exact: true }).inputValue(), sample.password);
      assert.equal(await page.getByLabel('비밀번호', { exact: true }).getAttribute('type'), 'password');
      assert.equal(auth.length, 0); cases.push('saved credentials prefilled, masked, automatic connection opt-out honored');
    });
    await scenario({ ...sample, autoConnect: true }, async ({ page, auth }) => {
      await page.locator('.webdav-shell').waitFor(); assert.ok(auth.length > 0);
      assert.equal(auth[0], 'Basic ' + Buffer.from(sample.username + ':' + sample.password).toString('base64'));
      cases.push('saved credentials automatically authenticate and show integrated WebDAV shell');
    });
    await scenario(null, async ({ page, writes, stored }) => {
      await page.getByText('저장을 선택하면 비밀번호까지 로컬 실행 앱에 암호화하여 보관합니다.').waitFor();
      await page.getByLabel('아이디', { exact: true }).fill(sample.username);
      await page.getByLabel('비밀번호', { exact: true }).fill(sample.password);
      await page.getByRole('checkbox', { name: '로컬 앱에 로그인 정보 저장' }).check();
      await page.getByRole('button', { name: '접속하기', exact: true }).click();
      await page.locator('.webdav-shell').waitFor();
      assert.deepEqual(writes, ['POST']); assert.equal(stored().password, sample.password); assert.equal(stored().autoConnect, true);
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('webdav-viewer-login')).password), undefined);
      cases.push('successful browser login persists to native bridge, no password in localStorage');
    });
    await scenario(sample, async ({ page, writes }) => {
      await page.getByText('로컬 앱의 저장 정보를 불러왔습니다. 접속하기를 눌러 주세요.').waitFor();
      await page.getByRole('checkbox', { name: '로컬 앱에 로그인 정보 저장' }).uncheck();
      await page.getByRole('button', { name: '접속하기', exact: true }).click();
      await page.locator('.webdav-shell').waitFor(); assert.deepEqual(writes, ['DELETE']); cases.push('save opt-out deletes native saved login after successful authentication');
    });
    await scenario({ ...sample, autoConnect: true }, async ({ page, writes }) => {
      await page.getByText('인증이 필요합니다(401). 비밀번호를 확인한 뒤 다시 접속해 주세요.').waitFor();
      assert.equal(await page.getByLabel('비밀번호', { exact: true }).inputValue(), sample.password); assert.deepEqual(writes, []);
      cases.push('invalid credentials stop auto-login and allow manual correction without overwriting saved data');
    }, true);
    for (const item of cases) console.log('PASS: ' + item);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
