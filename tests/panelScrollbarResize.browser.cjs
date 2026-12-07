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
    await frame.waitForFunction(()=>window.__mdproAppInitialized===true);
    await frame.evaluate(()=>{updateContent(Array.from({length:150},(_,i)=>`문서 ${i+1}\n\n`).join(''));toggleMode('edit');});
    for (const width of [1440,800,390]) {
      await page.setViewportSize({width,height:1000});
      for (const mode of ['edit','view']) {
        await frame.evaluate(m=>toggleMode(m),mode);
        await page.waitForTimeout(300);
        const target=frame.locator(mode==='edit'?'#content-viewport':'#viewer-container');
        await target.evaluate(el=>el.scrollTop=0);
        await page.waitForTimeout(80);
        const thumb=frame.locator('#document-scrollbar-thumb');
        const box=await thumb.boundingBox();
        assert(box,`${width} ${mode} thumb`);
        const x=box.x+box.width/2,y=box.y+box.height/2;
        assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.classList.contains('mdpro-frame'),{x,y}),true,'parent exposes scrollbar iframe');
        await page.mouse.move(x,y);await page.mouse.wheel(0,240);await page.waitForTimeout(180);
        assert(await target.evaluate(el=>el.scrollTop)>0,'hover + wheel scrolls');
        const next=await thumb.boundingBox();const before=await target.evaluate(el=>el.scrollTop);
        await page.mouse.move(next.x+next.width/2,next.y+next.height/2);await page.mouse.down();
        await page.mouse.move(next.x-50,next.y+next.height/2+90,{steps:10});await page.mouse.up();
        assert(await target.evaluate(el=>el.scrollTop)>before,'thumb drag scrolls');
        console.log('PASS',width,mode,'hover wheel, captured thumb drag, iframe reachable');
      }
    }
    await page.setViewportSize({width:1440,height:1000});
    const panel=page.locator('.mdpro-stage');const right=page.locator('.mdpro-stage > .panel-resize-handle.is-right');
    const r=await right.boundingBox();const p=await panel.boundingBox();
    const resizeX=r.x+r.width/2,resizeY=r.y+r.height/2;
    assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('[data-panel-edge]')?.dataset.panelEdge,{x:resizeX,y:resizeY}),'right');
    await page.mouse.move(resizeX,resizeY);await page.mouse.down();await page.mouse.move(resizeX-80,resizeY,{steps:10});await page.mouse.up();
    assert((await panel.boundingBox()).width<p.width-40,'outer gutter resizes panel');
    fs.mkdirSync('artifacts/panel-scroll-resize-20261208',{recursive:true});
    await page.screenshot({path:'artifacts/panel-scroll-resize-20261208/after.png'});
    console.log('PASS outer edge resize');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
