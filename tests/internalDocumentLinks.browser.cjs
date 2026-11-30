const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../dist');
const origin = 'http://localhost:5173';
const target = origin + '/?document=%2FB.md&server=https%3A%2F%2Fnas.test';
const contents = { '/A.md': `# A 문서\n\n[B 문서](${target})`, '/B.md': '# B 대상 문서\n원본 내용' };

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(15000);
    const popups = [], navigations = [];
    page.on('pageerror', error => console.log('PAGEERROR', error.message));
    page.on('popup', popup => popups.push(popup));
    page.on('request', request => {if(request.isNavigationRequest() && (request.frame() === page.mainFrame() || new URL(request.url()).pathname === '/mdpro/index.html')) navigations.push(request.url());});
    await page.addInitScript(() => {
      localStorage.setItem('md_viewer_indb_enabled', 'true');
      const property = Object.getOwnPropertyDescriptor(window, 'onload');
      Object.defineProperty(window, 'onload', {
        configurable:true, get(){return property.get.call(window);},
        set(fn){property.set.call(window,async function(event){try{await fn.call(this,event);}finally{window.testAppReady=true;}});}
      });
      sessionStorage.setItem('webdav-viewer-active-session', JSON.stringify({ url: 'https://nas.test', username: 'user', password: 'nas-secret' }));
    });
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.hostname === 'nas.test') {
        const pathname = decodeURIComponent(url.pathname);
        if (route.request().method() === 'PROPFIND' && pathname === '/') {
          const nodes = ['', 'A.md', 'B.md'].map(name => `<d:response><d:href>/${name}</d:href><d:propstat><d:prop><d:resourcetype>${name ? '' : '<d:collection/>'}</d:resourcetype><d:getcontentlength>32</d:getcontentlength></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response>`).join('');
          return route.fulfill({ status: 207, contentType: 'application/xml', body: `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:">${nodes}</d:multistatus>` });
        }
        if (route.request().method() === 'GET' && contents[pathname]) return route.fulfill({ body: contents[pathname], contentType: 'text/plain' });
        return route.fulfill({ status: 404, body: '' });
      }
      if (url.pathname.endsWith('/marked/marked.min.js')) return route.fulfill({ path: path.join(root, 'mdpro/vendor/marked/marked.umd.js'), contentType: 'application/javascript' });
      if (url.origin !== origin) return route.abort();
      const file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
      const mime = { '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
      if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ path: file, contentType: mime[path.extname(file)] || 'application/octet-stream' });
    });
    await page.goto(origin + '/');
    await page.locator('iframe[title="MDPRO 문서 편집기"]').waitFor();
    const frame = page.frames().find(frame => frame.url().includes('/mdpro/index.html'));
    assert.ok(frame);
    await frame.waitForFunction(()=>window.testAppReady);
    await page.getByRole('button',{name:'/A.md',exact:true}).click();
    await frame.waitForFunction(() => window.__webdavHostDocument?.path === '/A.md' && typeof renderMarkdown === 'function').catch(async error => {console.log(await frame.evaluate(()=>({bridge:typeof openWebdavDocumentLink,host:window.__webdavHostDocument,render:typeof renderMarkdown,loaded:typeof loadFromExternalContent,text:document.getElementById('viewer-edit-ta')?.value})));throw error;});
    await frame.waitForFunction(()=>document.getElementById('viewer-edit-ta')?.value.includes('# A 문서'));
    await frame.evaluate(async () => { if (isEditMode) toggleMode('view'); await renderMarkdown({ force: true }); });
    await frame.locator('#viewer a').filter({ hasText: 'B 문서' }).waitFor();
    const before = navigations.length;
    await frame.locator('#viewer a').filter({ hasText: 'B 문서' }).click();
    await page.locator('[data-remote-path="/B.md"][aria-selected="true"]').waitFor();
    await frame.waitForFunction(() => window.__webdavHostDocument?.path === '/B.md');
    assert.equal(navigations.length, before);
    assert.equal(popups.length, 0);
    assert.ok(new URL(page.url()).searchParams.get('document') === '/B.md');
    assert.ok(await page.evaluate(() => sessionStorage.getItem('webdav-viewer-active-session')));
    console.log('PASS: actual Markdown-rendered link opens B in current editor without popup/reload/login');

    // Capture freshly edited text before the bridge debounce can report dirty state.
    await frame.evaluate(href => {
      document.getElementById('viewer-edit-ta').value = '# B 문서의 미저장 수정';
      window.openWebdavDocumentLink(href);
    }, origin + '/?document=%2FA.md&server=https%3A%2F%2Fnas.test');
    await page.getByRole('heading', { name: '현재 문서에 변경사항이 있습니다' }).waitFor();
    await page.getByRole('button', { name: '취소', exact: true }).click();
    assert.ok(await page.locator('[data-remote-path="/B.md"][aria-selected="true"]').count());
    await frame.evaluate(href => {
      document.getElementById('viewer-edit-ta').value=''; window.openWebdavDocumentLink(href);
    }, origin+'/?document=%2FA.md&server=https%3A%2F%2Fnas.test');
    await page.getByRole('heading', { name: '현재 문서에 변경사항이 있습니다' }).waitFor();
    await page.getByRole('button', { name: '취소', exact: true }).click();
    console.log('PASS: immediate unsaved text, including empty edits, retains save/cancel protection');
    await frame.evaluate(href => window.openWebdavDocumentLink(href), origin + '/?document=%2FA.md&server=https%3A%2F%2Fother.test');
    await page.getByText('내부 링크의 WebDAV 서버와 현재 연결이 다릅니다. 현재 연결은 유지됩니다.').waitFor();
    assert.ok(await page.locator('[data-remote-path="/B.md"][aria-selected="true"]').count());
    // PV/miniPV use this exact root handler, including roots in another document.
    await frame.evaluate(({href,content}) => {
      document.getElementById('viewer-edit-ta').value = content;
      const detached = document.implementation.createHTMLDocument('PV');
      const anchor = detached.createElement('a'); anchor.href=href; anchor.textContent='A 문서';
      detached.body.appendChild(anchor); applyDocumentLinkTargets(detached.body); anchor.click();
    }, {href:origin + '/?document=%2FA.md&server=https%3A%2F%2Fnas.test',content:contents['/B.md']});
    await page.locator('[data-remote-path="/A.md"][aria-selected="true"]').waitFor();
    assert.equal(navigations.length,before); assert.equal(popups.length,0);
    console.log('PASS: different-server link is blocked; shared PV root handler navigates in the same session');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
