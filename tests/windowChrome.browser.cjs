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
      if (url.pathname === '/api/system-usage') return route.fulfill({json:{cpu:34,ram:51,npu:3,gpu:8}});
      if (url.pathname === '/api/system-memory-cleanup') return route.fulfill({json:{processed:4,releasedMB:123,ram:49}});
      if (url.pathname.endsWith('/marked/marked.min.js')) return route.fulfill({ path: path.join(root, 'mdpro/vendor/marked/marked.umd.js'), contentType: 'application/javascript' });
      if (url.origin !== origin) return route.abort();
      const file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
      const mime = { '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
      if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ path: file, contentType: mime[path.extname(file)] || 'application/octet-stream' });
    });
    await page.goto(origin + '/');
    await page.locator('.mdpro-frame').waitFor();
    const main=page.locator('.webdav-app-layout > .mdpro-stage');
    const frame=page.frames().find(f=>f.url().includes('/mdpro/index.html'));await frame.waitForFunction(()=>window.testAppReady);
    await page.getByRole('button',{name:'/A.md',exact:true}).click();
    await frame.waitForFunction(()=>window.__webdavHostDocument?.path==='/A.md');
    assert.equal(await main.locator('.system-usage-details').count(),0);
    await main.getByRole('button',{name:'시스템 사용량 펼치기',exact:true}).click();
    assert.ok(await main.getByRole('button',{name:'RAM 정리',exact:true}).isVisible());
    const details=await main.locator('.system-usage-details').boundingBox();const toggle=await main.getByRole('button',{name:'시스템 사용량 접기',exact:true}).boundingBox();
    assert.ok(details.x<toggle.x);
    await main.getByRole('button',{name:'RAM 정리',exact:true}).click();await main.getByRole('status').filter({hasText:'4개 프로세스'}).waitFor();
    await main.getByRole('button',{name:'시스템 사용량 접기',exact:true}).click();
    console.log('PASS usage collapsed by default, unfolds left; cleanup control reachable (mock API)');
    const frameCount=page.frames().length;
    await main.getByRole('button',{name:'MDPRO 최소화',exact:true}).click();
    assert.ok(await main.isHidden());assert.equal(page.frames().length,frameCount);
    const dock=page.getByRole('complementary',{name:'MDPRO 최소화 보관함',exact:true});
    await dock.getByRole('button',{name:'A.md 복원',exact:true}).click();
    assert.ok(await main.isVisible());assert.equal(await frame.evaluate(()=>window.__webdavHostDocument.path),'/A.md');
    console.log('PASS main minimize/restore keeps iframe and document mounted');
    const old=await main.boundingBox();await main.getByRole('button',{name:'MDPRO 전체화면',exact:true}).click();
    const full=await main.boundingBox();assert.ok(full.width>=1279);assert.equal(Math.round(full.x),0);
    await main.getByRole('button',{name:'MDPRO 전체화면 복원',exact:true}).click();assert.ok(Math.abs((await main.boundingBox()).width-old.width)<1);
    await main.getByRole('button',{name:'MDPRO 전체화면',exact:true}).click();await frame.locator('body').press('Escape');
    await page.waitForFunction(()=>!document.querySelector('.webdav-app-layout > .mdpro-stage').classList.contains('is-window-fullscreen'));
    console.log('PASS main fullscreen restores geometry and iframe Escape exits');
    await page.getByRole('button',{name:'WD Dock 열기',exact:true}).click();await page.getByRole('button',{name:'＋ MDPRO 추가',exact:true}).click();
    await page.getByRole('button',{name:/MDPRO 2 · 새 문서$/,exact:false}).waitFor();await page.getByRole('button',{name:'/B.md',exact:true}).click();
    const extra=page.locator('[data-mdpro-window]');const child=page.frames().find(f=>f.url().includes('mdproWindow=1'));const editor=child.childFrames().find(f=>f.url().includes('/mdpro/index.html'));
    await editor.waitForFunction(()=>window.__webdavHostDocument?.path==='/B.md');
    await page.getByRole('button',{name:'WD Dock 접기',exact:true}).click();
    await extra.getByRole('button',{name:'MDPRO 2 전체화면',exact:true}).click();assert.equal(Math.round((await extra.boundingBox()).x),0);
    await editor.locator('body').press('Escape');await page.waitForFunction(()=>!document.querySelector('[data-mdpro-window]').classList.contains('is-window-fullscreen'));
    console.log('PASS additional window fullscreen and nested iframe Escape');
    await editor.evaluate(()=>{const ta=document.getElementById('viewer-edit-ta');ta.value='# B minimized unsaved';ta.dispatchEvent(new Event('input',{bubbles:true}));});
    await extra.getByRole('button',{name:'MDPRO 2 최소화',exact:true}).click();
    await main.getByRole('button',{name:'MDPRO 전체화면',exact:true}).click();
    await dock.getByRole('button',{name:'B.md 복원',exact:true}).click();
    assert.ok(await extra.isVisible());assert.ok(!(await main.getAttribute('class')).includes('is-window-fullscreen'));
    await extra.getByRole('button',{name:'MDPRO 2 최소화',exact:true}).click();await main.getByRole('button',{name:'MDPRO 최소화',exact:true}).click();
    assert.equal(await dock.locator('.minimized-window-item').count(),2);
    await dock.getByRole('combobox',{name:'MDPRO 최소화 보관함 배치'}).selectOption('left');
    assert.ok(await dock.evaluate(el=>el.classList.contains('is-left')));
    const chips=await dock.locator('.minimized-window-item').all();const first=await chips[0].boundingBox();const second=await chips[1].boundingBox();assert.ok(second.y>first.y);
    const grip=await dock.getByRole('button',{name:'MDPRO 최소화 보관함 이동'}).boundingBox();const before=await dock.boundingBox();
    await page.mouse.move(grip.x+7,grip.y+7);await page.mouse.down();await page.mouse.move(grip.x+70,grip.y+65);await page.mouse.up();
    assert.ok((await dock.boundingBox()).x>before.x+30);
    await dock.getByRole('combobox',{name:'MDPRO 최소화 보관함 배치'}).selectOption('bottom');
    const a=await chips[0].boundingBox();const b=await chips[1].boundingBox();assert.ok(b.x>a.x);
    fs.mkdirSync(path.join(__dirname,'../artifacts/window-chrome-20261130'),{recursive:true});
    await page.screenshot({path:path.join(__dirname,'../artifacts/window-chrome-20261130/minimized-bottom.png')});
    await dock.getByRole('button',{name:'B.md 복원',exact:true}).click();assert.equal(await editor.locator('#viewer-edit-ta').inputValue(),'# B minimized unsaved');
    console.log('PASS multiple minimized windows stack horizontally/vertically, dock drags and unsaved content survives');
    page.once('dialog',dialog=>dialog.dismiss());await extra.getByRole('button',{name:'MDPRO 2 창 닫기',exact:true}).click();await page.waitForTimeout(150);assert.ok(await extra.isVisible());
    page.once('dialog',dialog=>dialog.accept());await extra.getByRole('button',{name:'MDPRO 2 창 닫기',exact:true}).click();await extra.waitFor({state:'detached'});
    console.log('PASS additional window dirty-close cancel and confirm');
    await dock.getByRole('button',{name:'A.md 복원',exact:true}).click();
    await page.getByRole('button',{name:'WebDAV 닫아 보관함에 넣기',exact:true}).click();
    assert.ok(await page.locator('#webdav-explorer-panel').isHidden());
    const wd=page.getByRole('complementary',{name:'WebDAV 보관함',exact:true});assert.ok(await wd.evaluate(el=>el.classList.contains('is-right')));
    await wd.getByRole('combobox',{name:'WebDAV 보관함 배치'}).selectOption('left');
    await wd.getByRole('button',{name:'WebDAV 탐색기 복원',exact:true}).click();assert.ok(await page.locator('#webdav-explorer-panel').isVisible());
    assert.ok(await page.getByRole('button',{name:'/A.md',exact:true}).isVisible());
    console.log('PASS WebDAV close goes to right dock, supports left layout and restores without disconnect');
    await frame.evaluate(()=>{const ta=document.getElementById('viewer-edit-ta');ta.value='# A dirty close';ta.dispatchEvent(new Event('input',{bubbles:true}));});
    page.once('dialog',dialog=>dialog.dismiss());await main.getByRole('button',{name:'MDPRO 창 닫기',exact:true}).click();await page.waitForTimeout(100);assert.ok(await main.isVisible());
    page.once('dialog',dialog=>dialog.accept());await main.getByRole('button',{name:'MDPRO 창 닫기',exact:true}).click();assert.ok(await main.isHidden());
    await page.getByRole('button',{name:'WD Dock 열기',exact:true}).click();await page.getByRole('button',{name:/MDPRO 1 · 기본 MDPRO/}).click();assert.ok(await main.isVisible());
    await frame.waitForFunction(()=>document.getElementById('viewer-edit-ta').value==='');
    console.log('PASS main dirty close protection, closed-window reopening starts empty');
    await page.getByRole('button',{name:'WD Dock 접기',exact:true}).click();await main.getByRole('button',{name:'MDPRO 최소화',exact:true}).click();
    await page.setViewportSize({width:390,height:844});
    const mobile=await dock.boundingBox();assert.ok(mobile.x>=0 && mobile.x+mobile.width<=391);assert.ok(mobile.y+mobile.height<=845);
    await dock.getByRole('button',{name:'기본 MDPRO 복원',exact:true}).click();
    console.log('PASS mobile dock stays on screen and restores main');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
