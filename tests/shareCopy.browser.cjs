const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../dist');
const origin = 'http://localhost:5173';

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(10000);
    await page.addInitScript(() => {
      localStorage.setItem('webdav-file-tools-mode', 'always');
      sessionStorage.setItem('webdav-viewer-active-session', JSON.stringify({ url: 'https://nas.test', username: 'fixture', password: 'fixture-secret' }));
      window.copyFixture = { nativeFail: false, fallback: false, values: [] };
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => {
        if (window.copyFixture.nativeFail) throw new Error('permission denied');
        window.copyFixture.values.push(value);
      } } });
      const original = document.execCommand.bind(document);
      document.execCommand = (command, ...args) => {
        if (command !== 'copy') return original(command, ...args);
        if (!window.copyFixture.fallback) return false;
        window.copyFixture.values.push(document.querySelector('textarea').value); return true;
      };
    });
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.hostname === 'nas.test') {
        if (route.request().method() === 'PROPFIND' && url.pathname === '/') {
          const nodes = ['', '첫 문서.md', '둘째 문서.md'].map(name => `<d:response><d:href>/${encodeURIComponent(name)}</d:href><d:propstat><d:prop><d:resourcetype>${name ? '' : '<d:collection/>'}</d:resourcetype><d:getcontentlength>32</d:getcontentlength></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response>`).join('');
          return route.fulfill({ status: 207, contentType: 'application/xml', body: `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:">${nodes}</d:multistatus>` });
        }
        return route.fulfill({ status: 404, body: '' });
      }
      if (url.origin !== origin) return route.abort();
      // The editor is outside this share-dialog test; keep its document unloaded.
      if (url.pathname === '/mdpro/index.html') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body></body></html>' });
      const file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
      const mime = { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.html': 'text/html' };
      if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ path: file, contentType: mime[path.extname(file)] || 'application/octet-stream' });
    });
    await page.goto(origin);
    const shareButtons = name => page.locator(`[data-remote-path="/${name}"]`).getByTitle('pwShare / innerShare / 내부 링크 만들기');
    await shareButtons('첫 문서.md').click();
    await page.getByRole('button', { name: '내부 링크', exact: true }).click();
    await page.getByRole('button', { name: '내부 링크 만들기', exact: true }).click();
    const url = await page.getByRole('textbox', { name: '복사할 링크' }).inputValue();
    assert.deepEqual(await page.evaluate(() => copyFixture.values), [], 'generation must leave clipboard untouched');
    assert.equal(await page.getByLabel('복사 후 닫기').isChecked(), true);
    await page.getByRole('button', { name: '복사', exact: true }).click();
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
    await page.getByRole('status').filter({ hasText: '링크가 복사되었습니다.' }).waitFor();
    assert.deepEqual(await page.evaluate(() => copyFixture.values), [url]);
    console.log('PASS: URL copy shows completion and default checked option closes dialog');

    await shareButtons('첫 문서.md').click();
    await page.getByLabel('Markdown', { exact: true }).check();
    assert.equal(await page.getByRole('textbox', { name: '링크 이름', exact: true }).inputValue(), '첫 문서.md');
    await page.getByRole('button', { name: '내부 링크 만들기', exact: true }).click();
    assert.equal(await page.getByRole('textbox', { name: '복사할 링크' }).inputValue(), `[첫 문서.md](${url})`);
    await page.getByLabel('복사 후 닫기').uncheck();
    await page.getByRole('textbox', { name: '링크 이름', exact: true }).fill('측정 [1]');
    await page.getByRole('button', { name: '복사', exact: true }).click();
    await page.getByRole('status').filter({ hasText: 'Markdown 링크가 복사되었습니다.' }).waitFor();
    assert.ok(await page.getByRole('dialog').isVisible());
    assert.equal((await page.evaluate(() => copyFixture.values)).at(-1), `[측정 \\[1\\]](${url})`);
    const levels = await page.evaluate(() => ({ status: Number(getComputedStyle(document.querySelector('[role=status]')).zIndex), dialog: Number(getComputedStyle(document.querySelector('[role=dialog]')).zIndex) }));
    assert.ok(levels.status > levels.dialog);
    console.log('PASS: Markdown default/custom names copy as a link; unchecked option stays open with visible toast');

    await page.getByLabel('복사 후 닫기').check();
    await page.evaluate(() => { copyFixture.nativeFail = true; });
    await page.getByRole('button', { name: '복사', exact: true }).click();
    await page.getByRole('alert').filter({ hasText: '링크를 복사하지 못했습니다' }).waitFor();
    assert.ok(await page.getByRole('dialog').isVisible());
    await page.evaluate(() => { copyFixture.fallback = true; });
    await page.getByRole('button', { name: '복사', exact: true }).click();
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
    console.log('PASS: clipboard failure stays open; successful fallback copy closes');

    await shareButtons('둘째 문서.md').click();
    assert.equal(await page.getByRole('textbox', { name: '링크 이름', exact: true }).inputValue(), '둘째 문서.md');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: '내부 링크 만들기', exact: true }).click();
    await page.getByRole('button', { name: '복사', exact: true }).scrollIntoViewIfNeeded();
    assert.ok(await page.getByLabel('복사 후 닫기').isVisible());
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    console.log('PASS: next document resets default name; mobile controls remain reachable');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
