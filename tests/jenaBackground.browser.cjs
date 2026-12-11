const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../mdpro');
const compatibilityMode = process.env.JENA_TEST_COMPAT === '1';
const visibilityMode = process.env.JENA_FLOATING_FALLBACK === '1';
const configuredLauncher = process.env.JENA_CONFIGURED_LAUNCHER === '1';
const output = path.resolve(__dirname, configuredLauncher ? '../artifacts/jena-launcher-lifecycle-20261211/configured' : '../artifacts/jena-launcher-lifecycle-20261211/default');
const cmSource = fs.readFileSync(path.join(root, 'js/editor/codemirror-prototype.mjs'), 'utf8');
const compatibilitySource = cmSource.slice(cmSource.indexOf('function installTextareaCompatibility('), cmSource.indexOf('function percentile('));
const required = ['ai-chat-history-toggle', 'ai-chat-new', 'ai-chat-copy-all', 'ai-chat-save-all', 'ai-chat-data-center-open', 'ai-chat-layout-menu-button', 'ai-chat-close'];

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const results = [];
  try {
    for (const mobile of [false, true]) {
      const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 }, userAgent: mobile ? 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Mobile Chrome/131.0 Safari/537.36' : undefined });
      await context.addInitScript(configured => {
        localStorage.setItem('ss_ai_chat_enabled', configured ? '1' : '0');
        localStorage.setItem('md_viewer_indb_enabled', 'true');
        const descriptor = Object.getOwnPropertyDescriptor(window, 'onload');
        Object.defineProperty(window, 'onload', { configurable: true, get() { return descriptor.get.call(window); }, set(fn) { descriptor.set.call(window, async function (event) { try { await fn.call(this, event); } finally { window.testAppReady = true; } }); } });
      },configuredLauncher);
      let backgroundLoads=0;
      await context.route('**/*', route => {
        const url = new URL(route.request().url());
        let file;
        if(visibilityMode && url.pathname.endsWith('/js/jena-background.js') && ++backgroundLoads===1)return route.fulfill({status:404,body:''});
        if(visibilityMode && url.pathname.endsWith('/css/jena-background.css'))return route.fulfill({status:404,body:''});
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
      await page.waitForFunction(mode => window.testAppReady && (mode || window.JenaBackground) && window.InDbStorage?.getDatabase(),visibilityMode);
      if(visibilityMode)await page.evaluate(()=>ensureAiChatLoaded());
      await page.waitForFunction(()=>document.getElementById('toast')?.getAttribute('aria-hidden')==='true');
      if (compatibilityMode) await page.evaluate(compatibilitySource => {
        const textarea = document.getElementById('viewer-edit-ta');
        let source = textarea.value, from = 0, to = 0;
        const doc = { toString: () => source, get length() { return source.length; } };
        const view = { state: { doc, selection: { main: { get from() {return from;}, get to() {return to;} } } },
          dispatch(transaction) {
            if (transaction.changes) { const change = transaction.changes; source = source.slice(0, change.from) + change.insert + source.slice(change.to); }
            if (transaction.selection) { from = transaction.selection.anchor; to = transaction.selection.head ?? from; }
          }, focus() {}, coordsAtPos() { return null; }, scrollDOM:textarea };
        const install = new Function('EditorSelection', 'return (' + compatibilitySource + ')')({range: (anchor,head) => ({anchor,head})});
        textarea.__mdCm6View = view;
        install(textarea, view);
        // Reproduce the native-method mismatch using the product's actual compatibility accessor.
        textarea.value = '@'; textarea.setRangeText('',0,1);
        if (textarea.value !== '@') throw Error('Legacy native mismatch was not reproduced');
      }, compatibilitySource);
      await page.evaluate(async () => {
        window.mockRequests = [];
        window.AIChatBridge = Object.freeze({ ...window.AIChatBridge,
          abort:()=>window.rejectMockComplete?.(new DOMException('stopped','AbortError')),
          getCachedLemonadeModels: () => ['Qwen3-4B-GGUF'], refreshLemonadeModels: async () => ['Qwen3-4B-GGUF'],
          getCachedGeminiModels: () => ['gemini-3.5-flash-lite'], refreshGeminiModels: async () => ['gemini-3.5-flash-lite'],
          complete: async request => {
            window.mockRequests.push({ provider: request.provider, model: request.model, task:request.task, prompt: request.messages.at(-1).content, images:request.messages.at(-1).attachments?.length || 0, systemInstruction:request.systemInstruction });
            if(request.task==='image-transcription')return {text:'이미지 앞의 본문\n\n| 이름 | 수치 |\n| --- | --- |\n| 홍길동 | 12 |\n\n이미지 뒤의 본문 <script>window.unwanted=1</script>'};
            window.mockGenerated=false;
            window.testModelProgress=()=>request.onStreamEvent?.({type:'model_load.progress',provider:request.provider,progress:0.4});
            window.testGenerate=()=>{
              window.mockGenerated=true;
              request.onStreamEvent?.({type:'model_load.end',provider:request.provider});
              request.onStreamEvent?.({type:'message.delta',provider:request.provider,content:'작성된 본문'});
            };
            window.testStats=()=>request.onStreamEvent?.({type:'chat.end',provider:request.provider,result:{stats:{total_output_tokens:40,tokens_per_second:25.5}}});
            if(request.provider==='lemonade') request.onStreamEvent?.({type:'model_load.start',provider:'lemonade',stage:'선택 모델 메모리 적재 대기'});
            window.testCompleteStarted = true;
            await new Promise((resolve,reject) => { window.finishMockCompletion = resolve; window.rejectMockComplete=reject; request.signal?.addEventListener('abort',()=>reject(new DOMException('stopped','AbortError')),{once:true}); });
            if(!window.mockGenerated)window.testGenerate();
            return { text: '작성된 본문', provider: request.provider, model: request.model };
          }
        });
        updateContent('원래 본문\n\n');
        if (!isEditMode) toggleMode('edit');
        const text = document.getElementById('viewer-edit-ta');
        text.value = '원래 본문\n\n@'; text.setSelectionRange(text.value.length, text.value.length); text.dispatchEvent(new Event('input', { bubbles: true }));
      });
      if (compatibilityMode) await page.evaluate(() => {
        const text = document.getElementById('viewer-edit-ta');
        text.value = '원래 본문\n\n@jena 한국어로 본문 작성';
        text.setSelectionRange(text.value.length,text.value.length);
        text.dispatchEvent(new Event('input',{bubbles:true}));
      });
      await page.waitForSelector('#at-command-menu:not([hidden])');
      assert.match(await page.locator('#at-command-menu').innerText(), /@jena/);
      await page.waitForFunction(()=>document.activeElement===document.querySelector('#at-command-menu .at-search'));
      await page.locator('#at-command-menu .at-search').fill('jena 한국어로 본문 작성');
      await page.locator('#at-command-menu .at-search').press('Enter');
      await page.waitForFunction(() => window.testCompleteStarted, null, { timeout: 15000 }).catch(async error => { console.log(await page.evaluate(() => ({errors:window.testErrors, status:document.getElementById('ai-chat-status')?.textContent, launcher:document.getElementById('jena-background-launcher')?.outerHTML, provider:document.getElementById('ai-chat-provider')?.value, input:document.getElementById('ai-chat-input')?.value, body:document.body.textContent.slice(-1200)}))); throw error; });
      assert.equal(await page.evaluate(() => AIChat.isOpen()), false);
      const launcher = page.locator('#jena-background-launcher');
      assert.equal(await launcher.getAttribute('aria-busy'), 'true');
      assert.equal(await page.locator('#ai-chat-launcher').isVisible(),false,'top floating entry suppressed while status is active');
      assert.equal(await page.locator('#ai-chat-lazy-launcher').count(),0,'lazy entry is replaced by loaded core');
      if(!mobile){
        assert.equal(await launcher.locator('.jena-background-label').textContent(),'Lemonade 모델 로딩 중');
        assert.equal(await launcher.locator('progress').getAttribute('value'),null);
        await page.evaluate(()=>testModelProgress());
        await page.waitForFunction(()=>document.querySelector('#jena-background-launcher progress').value===40);
        await page.screenshot({path:path.join(output,'desktop-model-loading.png')});
      }
      await page.evaluate(()=>testGenerate());
      await page.waitForFunction(()=>document.querySelector('#jena-background-launcher .jena-background-detail')?.textContent.includes('tok/s'));
      assert.equal(await launcher.locator('.jena-background-label').textContent(),'AI JENA 작성중입니다.');
      assert.match(await launcher.locator('.jena-background-detail').textContent(),/≈ .*tok\/s/);
      assert.equal(await launcher.locator('progress').isVisible(),false);
      const speedBounds=await launcher.locator('.jena-background-detail').boundingBox();
      assert.ok(speedBounds.x>=0&&speedBounds.x+speedBounds.width<=(mobile?390:1440));
      await page.screenshot({path:path.join(output,mobile?'mobile-speed.png':'desktop-speed.png')});
      await page.evaluate(()=>testStats());
      await page.waitForFunction(()=>document.querySelector('#jena-background-launcher .jena-background-detail')?.textContent==='25.5 tok/s');
      assert.equal(await launcher.evaluate(node => getComputedStyle(node).animationName), 'jena-background-glow');
      if(visibilityMode){
        await page.evaluate(()=>{
          window.savedBodyStyle=document.body.getAttribute('style');window.savedHtmlStyle=document.documentElement.getAttribute('style');
          document.body.style.transform='translateZ(0)';document.body.style.height='2000px';document.body.style.overflow='visible';document.documentElement.style.overflow='auto';
          window.scrollTo(0,700);
        });
        await page.waitForFunction(()=>{
          const node=document.getElementById('jena-background-launcher'),rect=node.getBoundingClientRect(),hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
          return node.matches(':popover-open')&&rect.x>=0&&rect.right<=innerWidth&&rect.top>=0&&rect.bottom<=innerHeight&&node.contains(hit);
        });
        const halo=await launcher.evaluate(node=>getComputedStyle(node).boxShadow);assert.notEqual(halo,'none');
        await page.emulateMedia({reducedMotion:'reduce'});
        assert.equal(await launcher.evaluate(node=>getComputedStyle(node).animationName),'none');
        assert.notEqual(await launcher.evaluate(node=>getComputedStyle(node).boxShadow),'none');
        await page.emulateMedia({reducedMotion:'no-preference'});
        await page.screenshot({path:path.join(output,mobile?'mobile-missing-css-scroll-glow.png':'desktop-missing-css-scroll-glow.png')});
        await page.evaluate(()=>{
          if(savedBodyStyle===null)document.body.removeAttribute('style');else document.body.setAttribute('style',savedBodyStyle);
          if(savedHtmlStyle===null)document.documentElement.removeAttribute('style');else document.documentElement.setAttribute('style',savedHtmlStyle);
          window.scrollTo(0,0);
        });
      }

      const expectedProvider = mobile ? 'aistudio' : 'lemonade';
      assert.equal(await page.locator('#ai-chat-provider').inputValue(), expectedProvider);
      if (mobile) assert.equal(await page.locator('#ai-chat-model').inputValue(), 'gemini-3.5-flash-lite');
      await launcher.click();
      await page.waitForFunction(() => AIChat.isOpen(), null, { timeout: 5000 });
      assert.equal(await page.evaluate(() => AIChat.isOpen()), true);
      assert.equal(await page.evaluate(()=>localStorage.getItem('ss_ai_chat_enabled')),configuredLauncher?'1':'0','status button must not change top setting');
      for (const id of required) assert.equal(await page.locator('#' + id).isVisible(), true, id + ' must be visible');
      await page.waitForFunction(ids => ids.every(id => {
        const node = document.getElementById(id), rect = node.getBoundingClientRect();
        const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
        return rect.x >= 0 && rect.y >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight && hit && node.contains(hit);
      }), required);
      const headerRects = await page.evaluate(ids => ids.map(id => ({ id, rect: document.getElementById(id).getBoundingClientRect().toJSON() })), required);
      await page.screenshot({ path: path.join(output, mobile ? 'mobile-writing.png' : 'desktop-writing.png') });
      await page.evaluate(() => window.finishMockCompletion());
      await page.waitForFunction(() => document.getElementById('jena-background-launcher').getAttribute('aria-busy') === 'false');
      const result = await page.evaluate(() => ({ markdown: getCurrentTocMarkdown(), requests: mockRequests, open: AIChat.isOpen(), mode: document.getElementById('ai-chat-realtime-doc-toggle').getAttribute('aria-pressed') }));
      assert.match(result.markdown, /^원래 본문\s+작성된 본문$/);
      assert.equal(result.markdown.includes('@'), false);
      assert.equal(result.markdown.includes('한국어로 본문 작성'), false);
      assert.match(result.requests[0].systemInstruction, /요청한 완성 본문만/);
      assert.match(result.requests[0].systemInstruction, /작성 계획이나 완료 보고/);
      assert.equal(result.requests.length, 1);
      assert.equal(result.requests[0].provider, expectedProvider);
      if (mobile) assert.equal(result.requests[0].model, 'gemini-3.5-flash-lite');
      assert.equal(result.mode, 'false');
      assert.equal(await launcher.isVisible(),false,'status disappears on completion');
      assert.equal(await launcher.evaluate(node=>node.matches(':popover-open')),false,'no residual top layer');
      await page.evaluate(()=>AIChat.close());
      assert.equal(await page.locator('#ai-chat-launcher').isVisible(),configuredLauncher,'idle top entry follows saved setting');
      await page.evaluate(()=>{AIChat.openDock();AIChat.close();AIChat.toggleDock();AIChat.close();});
      assert.equal(await page.evaluate(()=>localStorage.getItem('ss_ai_chat_enabled')),configuredLauncher?'1':'0','opening layouts must not enable floating setting');
      await page.evaluate(async()=>{
        const real=AIChat;
        window.AIChat={...real,writeInBackground:async()=>{throw Error('fixture failure');}};
        try {await JenaBackground.write('실패 후 정리');} catch(error){window.expectedFailure=error.message;}
        finally {window.AIChat=real;}
      });
      assert.equal(await page.evaluate(()=>expectedFailure),'fixture failure');
      assert.equal(await launcher.isVisible(),false,'failed task removes status');
      await page.evaluate(()=>{window.testCompleteStarted=false;window.cancelJob=JenaBackground.write('중지 후 정리').catch(()=>{});});
      await page.waitForFunction(()=>window.testCompleteStarted);
      await page.evaluate(()=>document.getElementById('ai-chat-stop').click());
      await page.evaluate(()=>Promise.race([window.cancelJob,new Promise((_,reject)=>setTimeout(()=>reject(Error('fixture cancel timeout')),5000))]));
      assert.equal(await launcher.isVisible(),false,'stopped task removes status');
      assert.equal(await launcher.evaluate(node=>node.matches(':popover-open')),false);
      await page.screenshot({path:path.join(output,mobile?'mobile-finished.png':'desktop-finished.png')});

      assert.deepEqual(errors, []);
      if(!mobile){
        await page.evaluate(()=>{
          window.AIChatBridge=Object.freeze({...AIChatBridge,loadLemonadeModel:async(model,options)=>{
            window.manualLoadStarted=true;options.onProgress('GPU 메모리에 모델 로딩 중');
            await new Promise(resolve=>window.finishManualLoad=resolve);return {model};
          }});
          document.getElementById('ai-chat-lemonade-load-model').click();
        });
        await page.waitForFunction(()=>window.manualLoadStarted);
        assert.match(await launcher.textContent(),/모델 로딩 중/);
        assert.match(await launcher.locator('.jena-background-detail').textContent(),/예상/);
        assert.equal(await launcher.locator('progress').isVisible(),true);
        await page.screenshot({path:path.join(output,'desktop-manual-load-estimate.png')});
        await page.evaluate(()=>finishManualLoad());
        await page.waitForFunction(()=>document.getElementById('jena-background-launcher').getAttribute('aria-busy')==='false');
        assert.equal(await launcher.locator('progress').isVisible(),false);
      }
      // Preserve pre-existing @ characters and surrounding text; consume only the selected invocation.
      await page.evaluate(() => {
        AIChat.close();
        window.savedJenaBackground = JenaBackground;
        window.cleanupCalls = [];
        window.JenaBackground = {write: async prompt => cleanupCalls.push({prompt, source:getCurrentTocMarkdown()})};
        const text = document.getElementById('viewer-edit-ta');
        text.value = '보존 @ 문자 a@b.com\n\n@jena 지울 요청\n보존할 뒷문단';
        text.focus();
        const caret = text.value.indexOf('\n보존할 뒷문단'); text.setSelectionRange(caret,caret);
        text.dispatchEvent(new Event('input',{bubbles:true}));
      });
      await page.waitForSelector('#at-command-menu:not([hidden])', {timeout:3000});
      await page.waitForFunction(()=>document.activeElement===document.querySelector('#at-command-menu .at-search'));
      await page.locator('#at-command-menu .at-search').fill('jena 지울 요청');
      await page.locator('#at-command-menu .at-search').press('Enter');
      await page.waitForFunction(() => cleanupCalls.length === 1);
      assert.deepEqual(await page.evaluate(() => cleanupCalls[0]), {prompt:'지울 요청',source:'보존 @ 문자 a@b.com\n\n\n보존할 뒷문단'});
      await page.evaluate(() => {
        window.JenaBackground = savedJenaBackground;
        AIChat.close();
        window.testImageData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==';
        window.fmaCalls = [];
        window.InternalImageApp = Object.freeze({ ...window.InternalImageApp, openFiles:async (files,name) => { window.fmaCalls.push({name,size:files[0].size,type:files[0].type}); } });
        updateContent('<img src="' + window.testImageData + '" width="180" height="80" alt="표 샘플">\n\n보존할 뒷문단');
        if (isEditMode) toggleMode('view');
      });
      await page.waitForFunction(() => !!document.querySelector('#viewer img')?.__mdImageResizeRecord);
      await page.locator('#viewer img').click();
      await page.waitForSelector('.md-image-resize-overlay.is-open');
      for (const selector of ['confirm','cancel','fma','transcribe']) {
        await page.locator('.md-image-resize-' + selector).scrollIntoViewIfNeeded();
        assert.equal(await page.locator('.md-image-resize-' + selector).isVisible(),true);
      }
      await page.waitForFunction(() => Array.from(document.querySelectorAll('.md-image-resize-actions button')).every(node => {
        const rect=node.getBoundingClientRect(); return rect.x>=0&&rect.y>=0&&rect.right<=innerWidth&&rect.bottom<=innerHeight;
      }));
      await page.screenshot({path:path.join(output,mobile?'mobile-image-actions.png':'desktop-image-actions.png')});
      await page.locator('.md-image-resize-fma').click();
      await page.waitForFunction(() => fmaCalls.length===1);
      await page.locator('.md-image-resize-transcribe').click();
      await page.waitForFunction(() => getCurrentTocMarkdown().includes('**이미지 전사**'));
      await page.waitForFunction(() => document.querySelector('#viewer table tbody td')?.textContent==='홍길동');
      const image = await page.evaluate(() => ({markdown:getCurrentTocMarkdown(),fmaCalls,request:mockRequests.at(-1),cells:Array.from(document.querySelectorAll('#viewer table tbody td')).map(node=>node.textContent),unwanted:!!window.unwanted,opened:AIChat.isOpen()}));
      assert.match(image.markdown,/보존할 뒷문단/); assert.match(image.markdown,/이미지 앞의 본문/); assert.match(image.markdown,/이미지 뒤의 본문/);
      assert.deepEqual(image.cells,['홍길동','12']); assert.equal(image.unwanted,false); assert.equal(image.opened,false); assert.equal(image.request.images,1);
      assert.equal(image.fmaCalls[0].type,'image/png');
      await page.screenshot({path:path.join(output,mobile?'mobile-transcript.png':'desktop-transcript.png')});
      results.push({ mobile, ...result, headerRects, image, errors });
      await context.close();
    }
    fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(results, null, 2));
    console.log(JSON.stringify(results, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
