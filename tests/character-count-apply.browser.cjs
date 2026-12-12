const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../mdpro');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
 const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
 const missingCss=false;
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
      await page.waitForFunction(() => window.testAppReady && window.CharacterCount && window.InDbStorage?.getDatabase());
  const panel=page.locator('#character-count-panel'),draft=panel.locator('textarea'),editor=page.locator('#viewer-edit-ta');
  async function prepare(content,start,end){
   await page.evaluate(({content,start,end})=>{if(!isEditMode)toggleMode('edit');editorTextarea.value=content;editorTextarea.focus();editorTextarea.dispatchEvent(new Event('input',{bubbles:true}));replaceUndoStack.length=0;replaceRedoStack.length=0;editorTextarea.setSelectionRange(start,end);editorTextarea.dispatchEvent(new Event('select'));CharacterCount.open();},{content,start,end});
   await panel.locator('[data-import]').click();
  }
  await prepare('처음\n같은 말\n중간\n같은 말\n끝',3,7);await draft.fill('  수정 Hello 👋  ');
  // Selecting another equal string while editing must not move the imported origin.
  await page.evaluate(()=>{editorTextarea.focus();editorTextarea.setSelectionRange(11,15);editorTextarea.dispatchEvent(new Event('select'));});
  await panel.locator('[data-replace]').click();assert.equal(await editor.inputValue(),'처음\n  수정 Hello 👋  \n중간\n같은 말\n끝');
  await page.evaluate(()=>editorTextarea.focus());await page.keyboard.press('Control+z');assert.equal(await editor.inputValue(),'처음\n같은 말\n중간\n같은 말\n끝');
  await panel.locator('[data-replace]').click();assert.match(await panel.locator('[data-status]').innerText(),/변경되었습니다/);assert.equal(await draft.inputValue(),'  수정 Hello 👋  ');
  await prepare('선택 삭제 원문',0,2);await draft.fill('');await panel.locator('[data-replace]').click();assert.equal(await editor.inputValue(),' 삭제 원문');await editor.focus();await page.keyboard.press('Control+z');assert.equal(await editor.inputValue(),'선택 삭제 원문');
  await prepare('첫 줄\n두번째 줄 끝\n마지막',1,7);await draft.fill('삽입본');await panel.locator('[data-below]').click();assert.equal(await editor.inputValue(),'첫 줄\n두번째 줄 끝\n삽입본\n마지막');
  await page.evaluate(()=>editorTextarea.focus());await page.keyboard.press('Control+z');assert.equal(await editor.inputValue(),'첫 줄\n두번째 줄 끝\n마지막');
  await prepare('첫 줄\n마지막',4,7);await draft.fill('아래');await panel.locator('[data-below]').click();assert.equal(await editor.inputValue(),'첫 줄\n마지막\n아래');
  await prepare('첫 줄\n다음',0,4);await draft.fill('사이');await panel.locator('[data-below]').click();assert.equal(await editor.inputValue(),'첫 줄\n사이\n다음');
  await prepare('보호할 원문',0,3);await draft.fill('수정');await page.evaluate(()=>{editorTextarea.value+=' 외부 변경';editorTextarea.dispatchEvent(new Event('input',{bubbles:true}));});await panel.locator('[data-replace]').click();assert.match(await panel.locator('[data-status]').innerText(),/변경되었습니다/);assert.equal(await editor.inputValue(),'보호할 원문 외부 변경');
  await prepare('읽기 전용',0,2);await draft.fill('수정');await page.evaluate(()=>editorTextarea.readOnly=true);await panel.locator('[data-replace]').click();assert.match(await panel.locator('[data-status]').innerText(),/읽기 전용/);assert.equal(await editor.inputValue(),'읽기 전용');await page.evaluate(()=>editorTextarea.readOnly=false);
  await prepare('문서 보호',0,2);await draft.fill('수정');await page.evaluate(()=>currentDocumentDisplayRequest++);await panel.locator('[data-below]').click();assert.match(await panel.locator('[data-status]').innerText(),/변경되었습니다/);assert.equal(await editor.inputValue(),'문서 보호');
  // Real rendered-view selection of an unambiguous source substring.
  await prepare('# 제목\n\n보기 원문입니다.\n\n마지막',6,8);
  await page.evaluate(()=>{toggleMode('view');renderMarkdown();});await page.waitForFunction(()=>document.getElementById('viewer').textContent.includes('보기 원문입니다.'));
  await page.evaluate(()=>{const viewer=document.getElementById('viewer');const walker=document.createTreeWalker(viewer,NodeFilter.SHOW_TEXT);let n;while(n=walker.nextNode()){const i=n.textContent.indexOf('보기 원문입니다.');if(i>=0){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+'보기 원문입니다.'.length);const s=getSelection();s.removeAllRanges();s.addRange(r);viewer.setAttribute('tabindex','-1');viewer.focus();break;}}document.dispatchEvent(new Event('selectionchange'));});
  await panel.locator('[data-import]').click();assert.equal(await draft.inputValue(),'보기 원문입니다.');await draft.fill('보기 수정본입니다.');await panel.locator('[data-replace]').click();assert.equal(await editor.inputValue(),'# 제목\n\n보기 수정본입니다.\n\n마지막');await page.waitForFunction(()=>document.getElementById('viewer').textContent.includes('보기 수정본입니다.'));assert.equal(await page.evaluate(()=>isEditMode),false);
  await page.evaluate(()=>undoFromReplaceStack());assert.equal(await editor.inputValue(),'# 제목\n\n보기 원문입니다.\n\n마지막');await page.waitForFunction(()=>document.getElementById('viewer').textContent.includes('보기 원문입니다.'));
  // Do not guess between repeated source substrings selected from rendered text.
  await prepare('중복 문장\n\n중복 문장',0,5);await page.evaluate(()=>{toggleMode('view');renderMarkdown();});await page.waitForFunction(()=>document.getElementById('viewer').textContent.includes('중복 문장'));
  await page.evaluate(()=>{const w=document.createTreeWalker(document.getElementById('viewer'),NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(n.textContent.includes('중복 문장'))break;}const r=document.createRange();const at=n.textContent.indexOf('중복 문장');r.setStart(n,at);r.setEnd(n,at+5);const s=getSelection();s.removeAllRanges();s.addRange(r);document.getElementById('viewer').setAttribute('tabindex','-1');document.getElementById('viewer').focus();document.dispatchEvent(new Event('selectionchange'));});await panel.locator('[data-import]').click();await draft.fill('수정');await panel.locator('[data-replace]').click();assert.match(await panel.locator('[data-status]').innerText(),/위치를 특정할 수 없습니다/);assert.equal(await editor.inputValue(),'중복 문장\n\n중복 문장');
  for(const width of [320,390,1440]){await page.setViewportSize({width,height:850});const r=await panel.boundingBox();for(const selector of ['[data-replace]','[data-below]']){const b=await panel.locator(selector).boundingBox();assert.ok(b.x>=r.x&&b.x+b.width<=r.x+r.width+1);}}
  console.log('PASS: original-range replacement, whitespace, one-step undo, multi-line/end/trailing-newline below, stale source/document/read-only guards, actual rendered-view selection/apply/render, compact mobile buttons');

 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
