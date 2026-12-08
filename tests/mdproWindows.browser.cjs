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
    const mainEditor = page.frameLocator('iframe[title="MDPRO 문서 편집기"]');
    await page.getByRole('button',{name:'/A.md',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('.mdpro-frame')?.contentWindow?.__webdavHostDocument?.path === '/A.md');
    await page.getByRole('button',{name:'WD Dock 열기',exact:true}).click();
    await page.getByRole('button',{name:'＋ MDPRO 추가',exact:true}).click();
    await page.getByRole('button',{name:/MDPRO 2 · 새 문서$/,exact:false}).waitFor();
    await page.getByRole('button',{name:'/B.md',exact:true}).click();
    const child = page.frames().find(f=>f.url().includes('mdproWindow=1'));
    assert.ok(child);
    await child.waitForFunction(()=>document.querySelector('.mdpro-frame')?.contentWindow?.__webdavHostDocument?.path === '/B.md');
    const editor = child.childFrames().find(f=>f.url().includes('/mdpro/index.html'));
    await editor.waitForFunction(()=>document.getElementById('viewer-edit-ta')?.value.includes('# B 대상 문서')).catch(async e=>{console.log('DEBUG',await editor.evaluate(()=>({host:window.__webdavHostDocument,text:document.getElementById('viewer-edit-ta')?.value,ready:window.testAppReady}))); throw e;});
    assert.equal(await page.evaluate(()=>document.querySelector('.mdpro-frame').contentWindow.__webdavHostDocument.path), '/A.md');
    assert.equal(page.frames().filter(f=>f.url().includes('mdproWindow=1')).length,1);
    console.log('PASS independent A/B editors, no recursive windows');
    await editor.evaluate(()=>{
      const ta=document.getElementById('viewer-edit-ta'); ta.value='# B 독립 편집'; ta.dispatchEvent(new Event('input',{bubbles:true}));
      window.parent.postMessage({type:'webdav-document-changed',path:'/B.md',content:ta.value,dirty:true},location.origin);
    });
    await page.getByRole('button',{name:/MDPRO 2 · ● B.md/}).waitFor();
    await page.getByRole('button',{name:/MDPRO 1 · A.md/}).click();
    await page.getByRole('button',{name:/MDPRO 2 · ● B.md/}).click();
    assert.equal(await editor.locator('#viewer-edit-ta').inputValue(),'# B 독립 편집');
    assert.ok(await mainEditor.locator('#viewer-edit-ta').inputValue().then(s=>s.includes('# A 문서')));
    console.log('PASS switching retains independent unsaved text');
    await page.getByRole('button',{name:'WD Dock 접기',exact:true}).click();
    page.once('dialog',dialog=>dialog.dismiss());
    await page.getByRole('button',{name:'MDPRO 2 창 닫기',exact:true}).click();
    await page.waitForTimeout(250);
    assert.equal(await page.locator('[data-mdpro-window]').count(),1);
    console.log('PASS cancelling dirty close preserves window');
    await editor.evaluate(()=>window.parent.postMessage({type:'webdav-save-document',path:'/B.md',content:document.getElementById('viewer-edit-ta').value},location.origin));
    await page.getByRole('button',{name:'WD Dock 열기',exact:true}).click();
    await page.waitForFunction(()=>!document.querySelector('.wd-document-windows').textContent.includes('● B.md')).catch(async e=>{console.log('SAVE DEBUG',writes,await child.locator('body').innerText());throw e;});
    assert.ok(writes.some(w=>w.path==='/B.md' && w.content==='# B 독립 편집'));
    assert.ok(!writes.some(w=>w.path==='/A.md'));
    console.log('PASS save targets B only; A original retained');
    await child.evaluate(()=>{window.__fastAutosave=true;});
    const autosaved = page.waitForRequest(request=>request.method()==='PUT' && new URL(request.url()).pathname==='/B.md' && request.postData()==='# B 자동저장');
    await editor.evaluate(()=>{const ta=document.getElementById('viewer-edit-ta');ta.value='# B 자동저장';ta.dispatchEvent(new Event('input',{bubbles:true}));});
    await autosaved;
    await page.waitForFunction(()=>!document.querySelector('.wd-document-windows').textContent.includes('● B.md'));
    assert.ok(!writes.some(w=>w.path==='/A.md'));
    console.log('PASS independent B autosave while A stays untouched (accelerated 1-minute timer)');

    await page.getByRole('button',{name:'WD Dock 접기',exact:true}).click();
    await page.getByRole('button',{name:'MDPRO 2 창 닫기',exact:true}).click();
    await page.locator('[data-mdpro-window]').waitFor({state:'detached'});
    console.log('PASS saved window closes');
    await page.getByRole('button',{name:'WD Dock 열기',exact:true}).click();
    await page.getByRole('button',{name:'＋ MDPRO 추가',exact:true}).click();
    await page.getByRole('button',{name:'＋ MDPRO 추가',exact:true}).click();
    assert.equal(await page.locator('[data-mdpro-window]').count(),2);
    await page.waitForFunction(()=>!document.querySelector('.wd-document-windows').textContent.includes('준비 중'));
    await page.setViewportSize({width:1440,height:900});
    fs.mkdirSync(path.join(__dirname,'../artifacts/mdpro-windows-20261130'),{recursive:true});
    await page.screenshot({path:path.join(__dirname,'../artifacts/mdpro-windows-20261130/three-windows.png')});
    await page.getByRole('button',{name:'WD Dock 접기',exact:true}).click();
    const panel=page.locator('[data-mdpro-window]').last();
    const bar=panel.locator('.mdpro-stage-bar');
    const beforeMove=await panel.boundingBox();
    const barBox=await bar.boundingBox();
    await page.mouse.move(barBox.x+60,barBox.y+22); await page.mouse.down(); await page.waitForTimeout(2100); await page.mouse.move(barBox.x+100,barBox.y+52); await page.mouse.up();
    const afterMove=await panel.boundingBox(); assert.ok(afterMove.x>beforeMove.x);
    const resize=await panel.locator('[data-panel-edge=bottom-right]').boundingBox();
    await page.mouse.move(resize.x+8,resize.y+8);await page.mouse.down();await page.mouse.move(resize.x-60,resize.y-40);await page.mouse.up();
    assert.ok((await panel.boundingBox()).width<afterMove.width);
    console.log('PASS additional window drag and resize');
    await page.getByRole('button',{name:'WD Dock 열기',exact:true}).click();
    await page.setViewportSize({width:390,height:844});
    assert.ok(await page.getByRole('button',{name:'＋ MDPRO 추가',exact:true}).isVisible());
    console.log('PASS three total MDPRO windows and mobile dock control');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
