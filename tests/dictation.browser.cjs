const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../mdpro');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
 const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
 const missingCss=false;
      await context.addInitScript(() => {
        window.engines=[];
        window.SpeechRecognition=class { constructor(){engines.push(this);} start(){this.startedAt=performance.now();this.onstart?.();} stop(){queueMicrotask(()=>this.onend?.());} abort(){this.aborted=true;} };
        window.emitSpeech=values=>engines.at(-1).onresult?.({results:values.map(([transcript,isFinal])=>Object.assign([{transcript}],{isFinal}))});
        const descriptor = Object.getOwnPropertyDescriptor(window, 'onload');
        Object.defineProperty(window, 'onload', { configurable: true, get() { return descriptor.get.call(window); }, set(fn) { descriptor.set.call(window, async function (event) { try { await fn.call(this, event); } finally { window.testAppReady = true; } }); } });
      });
      await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if(missingCss && url.pathname.endsWith('/css/jena-background.css'))return route.fulfill({status:404,body:''});
        if(url.pathname==='/__fixture')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>DB10 fixture</title>'});
        let file;
        if (url.hostname === 'localhost') file = path.join(root, decodeURIComponent(url.pathname));
        else if (url.href.includes('marked/marked.min.js')) file = path.join(root, 'vendor/marked/marked.umd.js');
        else if (url.href.includes('mathjax')) file = path.join(root, 'vendor/mathjax/tex-mml-svg.min.js');
        else if (url.hostname === 'unpkg.com' && url.pathname.includes('lucide')) return route.fulfill({ contentType: 'text/javascript', body: 'window.lucide={createIcons(){}};' });
        else return route.abort();
        if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: '' });
        return route.fulfill({ path: file, contentType: ({ '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm' })[path.extname(file)] || 'application/octet-stream' });
      });
      const page = await context.newPage(), errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto('http://localhost/__fixture');
      await page.evaluate(()=>new Promise((resolve,reject)=>{
        const q=indexedDB.open('MarkdownProDB',10);
        q.onupgradeneeded=()=>{q.result.createObjectStore('documents',{keyPath:'id'});q.result.createObjectStore('ai_chat',{keyPath:'id'});};
        q.onerror=()=>reject(q.error);q.onsuccess=()=>{const tx=q.result.transaction(['documents','ai_chat'],'readwrite');tx.objectStore('documents').put({id:'keep',content:'기존 문서'});tx.objectStore('ai_chat').put({id:'keep-chat',content:'기존 대화'});tx.oncomplete=()=>{q.result.close();resolve();};};
      }));
      await page.goto('http://localhost/index.html', { waitUntil: 'load' });
      await page.waitForFunction(() => window.testAppReady && window.Dictation && window.InDbStorage?.getDatabase());

  assert.deepEqual(await page.evaluate(async()=>{const d=await ensureMainDatabaseReady();const read=(store,id)=>new Promise(r=>{const q=d.transaction(store).objectStore(store).get(id);q.onsuccess=()=>r(q.result.content);});return [d.version,await read('documents','keep'),await read('ai_chat','keep-chat')];}),[11,'기존 문서','기존 대화']);
  await page.evaluate(()=>loadAiSettingsToUI());assert.equal(await page.locator('#btn-dictation').isVisible(),false);
  await page.evaluate(async()=>{await openSettingsModal();await loadAiSettingsToUI();setAllSettingsContainersFolded(false);});
  await page.locator('#dictation-visible').check();await page.locator('#dictation-name-visible').uncheck();
  await page.waitForFunction(async()=>{const s=await getAiSettings();return s.dictationVisible===true&&s.dictationNameVisible===false;});
  await page.evaluate(()=>closeSettingsModal());await page.reload();await page.waitForFunction(()=>window.testAppReady&&window.Dictation&&window.InDbStorage?.getDatabase());await page.evaluate(()=>loadAiSettingsToUI());
  assert.equal(await page.locator('#btn-dictation').isVisible(),true);assert.equal(await page.locator('#btn-dictation span').isVisible(),false);
  await page.evaluate(()=>{if(!isEditMode)toggleMode('edit');editorTextarea.value='ABC';editorTextarea.setSelectionRange(0,2);Dictation.open();});
  const panel=page.locator('#dictation-panel'),text=panel.locator('textarea');
  assert.equal(await panel.evaluate(p=>p.matches(':modal')),false);
  await page.evaluate(()=>emitSpeech([['첫 문장입니다 다음 문장입니다',true],['지금',false]]));assert.equal(await text.inputValue(),'첫 문장입니다. 다음 문장입니다.');assert.equal(await panel.locator('[data-interim]').innerText(),'지금');
  await page.evaluate(()=>emitSpeech([['첫 문장입니다 다음 문장입니다',true],['지금',false]]));assert.equal(await text.inputValue(),'첫 문장입니다. 다음 문장입니다.');
  await text.press('Enter');assert.match(await text.inputValue(),/지금\.\n$/);await page.waitForFunction(()=>engines.length===2);const delay=await page.evaluate(()=>engines[1].startedAt-engines[0].startedAt);assert.ok(delay>=1000);
  await panel.locator('[data-stop]').click();await text.fill('<b>기록</b>');
  await page.evaluate(()=>editorTextarea.setSelectionRange(0,2));await panel.locator('[data-insert]').click();assert.equal(await page.locator('#viewer-edit-ta').inputValue(),'AB<b>기록</b>C');
  await panel.locator('[data-insert]').click();await panel.locator('[data-history]').click();await page.waitForFunction(()=>document.querySelectorAll('.dictation-history-item').length===2);
  assert.equal(await panel.locator('.dictation-history-item b').count(),0);
  const records=await page.evaluate(async()=>{const d=await ensureMainDatabaseReady();return new Promise(r=>{const q=d.transaction('dictation_history').objectStore('dictation_history').getAll();q.onsuccess=()=>r(q.result);});});assert.equal(records.length,2);assert.notEqual(records[0].id,records[1].id);assert.equal(records[0].content,'<b>기록</b>');
  await page.evaluate(()=>currentDocumentDisplayRequest++);await panel.locator('[data-insert]').click();assert.match(await panel.locator('[data-status]').innerText(),/文書|문서가 바뀌/);
  await panel.locator('[data-close]').click();
  await page.evaluate(()=>{applyDictationVisibility({dictationVisible:false});editorTextarea.value='@받아적기';editorTextarea.focus();editorTextarea.setSelectionRange(editorTextarea.value.length,editorTextarea.value.length);editorTextarea.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.getByRole('searchbox',{name:'앱 기능 검색'}).fill('받아적기');await page.getByRole('searchbox',{name:'앱 기능 검색'}).press('Enter');await panel.waitFor({state:'visible'});assert.equal(await page.locator('#viewer-edit-ta').inputValue(),'');
  await panel.locator('[data-stop]').click();
  for(const width of [320,390,1440]){await page.setViewportSize({width,height:800});for(const dark of [true,false]){await page.evaluate(v=>document.documentElement.classList.toggle('dark',v),dark);const r=await panel.boundingBox();assert.ok(r.x>=0&&r.x+r.width<=width+1);for(const selector of ['[data-copy]','[data-insert]','[data-history]']){await panel.locator(selector).scrollIntoViewIfNeeded();assert.ok(await panel.locator(selector).isVisible());}}}
  await page.evaluate(()=>setInDbStorageEnabled(false));
  await panel.locator('[data-insert]').click();await page.waitForFunction(()=>document.querySelector('[data-history-status]').textContent.includes('저장 실패'));assert.match(await page.locator('#viewer-edit-ta').inputValue(),/<b>기록<\/b>/);
  await page.evaluate(()=>setInDbStorageEnabled(true));
  await panel.locator('[data-full]').click();await panel.locator('[data-full]').click();assert.equal(await text.inputValue(),'<b>기록</b>');
  await text.press('Escape');await panel.waitFor({state:'hidden'});
  await page.reload();await page.waitForFunction(()=>window.testAppReady&&window.Dictation&&window.InDbStorage?.getDatabase());
  assert.equal(await page.evaluate(async()=>{const d=await ensureMainDatabaseReady();return new Promise(r=>{const q=d.transaction('dictation_history').objectStore('dictation_history').count();q.onsuccess=()=>r(q.result);});}),2);
  console.log('PASS dictation: ENV persistence, mock STT/final deduplication, Enter resume, selection append, actual IndexedDB histories/reload, document guard, hidden-button @, themes/widths/fullscreen/Escape');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
