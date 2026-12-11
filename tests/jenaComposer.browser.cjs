const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../mdpro');
const output = path.resolve(__dirname, '../artifacts/jena-composer-20261209');

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const results = [];
  try {
    for (const item of [{width:1440,height:1000},{width:390,height:844},{width:320,height:568},{width:640,height:360}]) for (const missingCss of [false,true]) {
      const mobile = item.width < 700;
      const context = await browser.newContext({ viewport:item, userAgent: mobile ? 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Mobile Chrome/131.0 Safari/537.36' : undefined });
      await context.addInitScript(() => {
        localStorage.setItem('md_viewer_indb_enabled', 'true');
        const descriptor = Object.getOwnPropertyDescriptor(window, 'onload');
        Object.defineProperty(window, 'onload', { configurable: true, get() { return descriptor.get.call(window); }, set(fn) { descriptor.set.call(window, async function (event) { try { await fn.call(this, event); } finally { window.testAppReady = true; } }); } });
      });
      await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if(missingCss && url.pathname.endsWith('/css/jena-background.css'))return route.fulfill({status:404,body:''});
        let file;
        if (url.hostname === 'jena.test') file = path.join(root, decodeURIComponent(url.pathname));
        else if (url.href.includes('marked/marked.min.js')) file = path.join(root, 'vendor/marked/marked.umd.js');
        else if (url.href.includes('mathjax')) file = path.join(root, 'vendor/mathjax/tex-mml-svg.min.js');
        else if (url.hostname === 'unpkg.com' && url.pathname.includes('lucide')) return route.fulfill({ contentType: 'text/javascript', body: 'window.lucide={createIcons(){}};' });
        else return route.abort();
        if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: '' });
        return route.fulfill({ path: file, contentType: ({ '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm' })[path.extname(file)] || 'application/octet-stream' });
      });
      const page = await context.newPage(), errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto('http://jena.test/index.html', { waitUntil: 'load' });
      await page.waitForFunction(() => window.testAppReady && window.JenaBackground && window.InDbStorage?.getDatabase());
      await page.evaluate(() => {
        window.composerRequests=[];
        window.ensureAiChatLoaded=async()=>true;
        window.AIChat={init:async()=>{},isOpen:()=>false,writeInBackground:async(prompt,validate)=>{
          if(!validate())throw Error('changed document');
          window.composerRequests.push(prompt);
        }};
        JenaBackground.openComposer();
      });
      const dialog=page.getByRole('dialog',{name:'@jena 작성 요청'});
      const input=dialog.getByRole('textbox',{name:'@jena 작성 요청'});
      await input.fill('부모 코칭 역량의 개념과 요인을 작성하세요.');
      await input.press('Enter');
      await input.press('End');
      await input.press('a');
      assert.equal(await page.evaluate(()=>composerRequests.length),0,'Enter inserts newline rather than sending');
      const geometry=await dialog.evaluate(node=>{
        const elements=[node.querySelector('label'),node.querySelector('textarea'),...node.querySelectorAll('button')];
        return {dialog:node.getBoundingClientRect().toJSON(),items:elements.map(el=>{
          const rect=el.getBoundingClientRect(),hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
          return {tag:el.tagName,rect:rect.toJSON(),hit:el.contains(hit)};
        })};
      });
      assert.ok(geometry.dialog.x>=0&&geometry.dialog.right<=item.width&&geometry.dialog.y>=0&&geometry.dialog.bottom<=item.height);
      assert.ok(geometry.items[0].rect.bottom<=geometry.items[1].rect.top,'title above input');
      for(const control of geometry.items.slice(1))assert.ok(control.hit&&control.rect.x>=0&&control.rect.right<=item.width&&control.rect.y>=0&&control.rect.bottom<=item.height,'control reachable');
      for(const control of geometry.items.slice(2))assert.ok(control.rect.top>=geometry.items[1].rect.bottom,'buttons below input');
      await page.screenshot({path:path.join(output,`${item.width}x${item.height}-${missingCss?'without-css':'normal'}.png`)});
      const request=await input.inputValue();
      await dialog.getByRole('button',{name:'작성',exact:true}).click();
      await page.waitForFunction(()=>composerRequests.length===1);
      assert.equal(await page.evaluate(()=>composerRequests[0]),request.trim());
      assert.equal(await page.locator('#jena-request-dialog').count(),0);
      await page.evaluate(()=>{JenaBackground.openComposer();JenaBackground.openComposer();});
      assert.equal(await page.locator('#jena-request-dialog').count(),1);
      await page.getByRole('dialog').getByRole('button',{name:'닫기',exact:true}).click();
      await page.waitForFunction(()=>!document.getElementById('jena-request-dialog'));
      await page.evaluate(()=>JenaBackground.openComposer());
      await page.keyboard.press('Escape');
      await page.waitForFunction(()=>!document.getElementById('jena-request-dialog'));
      assert.equal(await page.evaluate(()=>composerRequests.length),1);
      await page.evaluate(()=>JenaBackground.openComposer());
      const shortcutInput=page.getByRole('textbox',{name:'@jena 작성 요청'});
      await shortcutInput.press('Control+Enter');
      assert.equal(await page.locator('#jena-request-dialog').count(),1,'empty prompt cannot submit');
      await shortcutInput.fill('Ctrl+Enter 작성 요청');
      await shortcutInput.dispatchEvent('keydown',{key:'Enter',ctrlKey:true,isComposing:true});
      assert.equal(await page.evaluate(()=>composerRequests.length),1,'IME composition cannot submit');
      await shortcutInput.dispatchEvent('keydown',{key:'Enter',ctrlKey:true,repeat:true});
      assert.equal(await page.evaluate(()=>composerRequests.length),1,'key repeat cannot submit');
      await shortcutInput.press('Control+Enter');
      await page.waitForFunction(()=>composerRequests.length===2);
      assert.equal(await page.evaluate(()=>composerRequests[1]),'Ctrl+Enter 작성 요청');
      await page.waitForFunction(()=>!document.getElementById('jena-request-dialog'));
      results.push({viewport:item,missingCss,geometry,submit:true,ctrlEnter:true,imeGuard:true,emptyGuard:true,close:true,escape:true});
      await context.close();
    }
    fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(results,null,2));
    console.log('PASS request dialog: 4 viewports × CSS available/missing; non-overlap, hit testing, multiline, submit, close, Escape and duplicate-open');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
