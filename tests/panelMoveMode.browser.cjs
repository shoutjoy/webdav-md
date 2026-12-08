const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../dist');
const origin = 'http://localhost:5173';
const target = origin + '/?document=%2FB.md&server=https%3A%2F%2Fnas.test';
const writes = [];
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
      localStorage.setItem('webdav-autosave-minutes', '1');
      const nativeTimeout = window.setTimeout.bind(window);
      window.setTimeout = (fn, delay, ...args) => nativeTimeout(fn, window.__fastAutosave && delay === 60000 ? 50 : delay, ...args);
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
        if (route.request().method() === 'PROPFIND' && (pathname === '/tempSave' || contents[pathname])) return route.fulfill({status:207,contentType:'application/xml',body:`<d:multistatus xmlns:d="DAV:"><d:response><d:href>${pathname}</d:href><d:propstat><d:prop><d:resourcetype>${pathname === '/tempSave' ? '<d:collection/>' : ''}</d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response></d:multistatus>`});
        if (route.request().method() === 'PUT') { writes.push({path:pathname,content:route.request().postData()}); contents[pathname]=route.request().postData(); return route.fulfill({status:204}); }
        if (route.request().method() === 'MKCOL') return route.fulfill({status:201});
        if (route.request().method() === 'HEAD') return route.fulfill({status:pathname === '/tempSave' ? 200 : 404});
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
    let frame=page.frames().find(f=>f.url().includes('/mdpro/index.html'));
    if (!frame) { await page.locator('.mdpro-frame').waitFor(); frame=page.frames().find(f=>f.url().includes('/mdpro/index.html')); }
    await frame.waitForFunction(()=>window.testAppReady);
    await frame.evaluate(()=>{openSettingsModal();setAllSettingsContainersFolded(false);});
    const immediate=frame.getByRole('radio',{name:'즉시이동',exact:true});
    assert.ok(await immediate.isChecked());
    assert.ok(await frame.evaluate(()=>document.getElementById('pwa-settings-card').nextElementSibling.id==='mdpro-panel-move-settings'));
    assert.ok(await frame.locator('#header-file-action-style-settings').count());
    fs.mkdirSync(path.join(__dirname,'../artifacts/panel-move-20261130'),{recursive:true});
    await page.screenshot({path:path.join(__dirname,'../artifacts/panel-move-20261130/env-options.png')});
    await frame.evaluate(()=>closeSettingsModal());
    const panel=page.locator('.webdav-app-layout > .mdpro-stage');
    const bar=panel.locator('.mdpro-stage-bar');
    async function drag(delay,dx=-45,dy=0) {
      const rect=await bar.boundingBox();await page.mouse.move(rect.x+65,rect.y+22);await page.mouse.down();
      if(delay) await page.waitForTimeout(delay);
      await page.mouse.move(rect.x+65+dx,rect.y+22+dy);await page.mouse.up();
    }
    const initial=await panel.boundingBox();await drag(0);const moved=await panel.boundingBox();
    assert.ok(moved.x<initial.x-30);
    console.log('PASS PWA-adjacent ENV options, immediate default and immediate drag');
    await frame.evaluate(()=>{openSettingsModal();setAllSettingsContainersFolded(false);});
    await frame.getByRole('radio',{name:'인식이동 (3초 이상 누르기)',exact:true}).check();
    await frame.evaluate(()=>closeSettingsModal());
    await page.waitForFunction(()=>document.querySelector('.mdpro-stage-bar').title.includes('3초'));
    const beforeEarly=await panel.boundingBox(); await drag(200);
    assert.ok(Math.abs((await panel.boundingBox()).x-beforeEarly.x)<1);
    console.log('PASS hold mode rejects early movement');
    const rect=await bar.boundingBox();await page.mouse.move(rect.x+65,rect.y+22);await page.mouse.down();
    await page.waitForTimeout(2500);await page.mouse.move(rect.x+68,rect.y+22);
    assert.ok(Math.abs((await panel.boundingBox()).x-beforeEarly.x)<1);
    await page.waitForTimeout(700);await page.mouse.move(rect.x+20,rect.y+22);await page.mouse.up();
    assert.ok((await panel.boundingBox()).x<beforeEarly.x-30);
    console.log('PASS no movement at 2.5 seconds; movement after 3.2 seconds (real timer)');
    const resize=await panel.locator('[data-panel-edge=bottom-right]').boundingBox();const beforeResize=await panel.boundingBox();
    await page.mouse.move(resize.x+8,resize.y+8);await page.mouse.down();await page.mouse.move(resize.x-45,resize.y-20);await page.mouse.up();
    assert.ok((await panel.boundingBox()).width<beforeResize.width);
    console.log('PASS resizing stays immediate in hold mode');
    await page.reload();await page.waitForFunction(()=>document.querySelector('.mdpro-frame')?.contentWindow?.__mdproAppInitialized===true);
    frame=page.frames().find(f=>f.url().includes('/mdpro/index.html'));await frame.waitForFunction(()=>window.testAppReady);
    await frame.evaluate(()=>{openSettingsModal();setAllSettingsContainersFolded(false);});
    assert.ok(await frame.getByRole('radio',{name:'인식이동 (3초 이상 누르기)',exact:true}).isChecked());
    await frame.evaluate(()=>closeSettingsModal());
    console.log('PASS move setting survives reload');
    await page.getByRole('button',{name:'WD Dock 열기',exact:true}).click();await page.getByRole('button',{name:'＋ MDPRO 추가',exact:true}).click();
    await page.getByRole('button',{name:/MDPRO 2 · 새 문서$/,exact:false}).waitFor();
    await page.getByRole('button',{name:'WD Dock 접기',exact:true}).click();
    const child=page.frames().find(f=>f.url().includes('mdproWindow=1'));
    const childEditor=child.childFrames().find(f=>f.url().includes('/mdpro/index.html'));
    await childEditor.evaluate(()=>{openSettingsModal();setAllSettingsContainersFolded(false);});
    assert.ok(await childEditor.getByRole('radio',{name:'인식이동 (3초 이상 누르기)',exact:true}).isChecked());
    await childEditor.getByRole('radio',{name:'즉시이동',exact:true}).check();
    await frame.waitForFunction(()=>document.querySelector('input[name="mdpro-panel-move-mode"][value="immediate"]').checked);
    await childEditor.evaluate(()=>closeSettingsModal());
    const extra=page.locator('[data-mdpro-window]'); const extraBar=await extra.locator('.mdpro-stage-bar').boundingBox(); const extraBefore=await extra.boundingBox();
    await page.mouse.move(extraBar.x+60,extraBar.y+22);await page.mouse.down();await page.mouse.move(extraBar.x+20,extraBar.y+22);await page.mouse.up();
    assert.ok((await extra.boundingBox()).x<extraBefore.x-30);
    console.log('PASS new window inherits setting; child ENV syncs parent and enables immediate extra-window drag');
    await childEditor.evaluate(()=>{localStorage.setItem('mdpro-panel-move-mode','invalid');});
    await page.getByRole('button',{name:'WD Dock 열기',exact:true}).click();await page.getByRole('button',{name:/MDPRO 1 · 기본 MDPRO/}).click();await page.getByRole('button',{name:'WD Dock 접기',exact:true}).click();
    const invalidBefore=await panel.boundingBox();await drag(0);assert.ok((await panel.boundingBox()).x<invalidBefore.x-20);
    console.log('PASS invalid saved value falls back to immediate');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
