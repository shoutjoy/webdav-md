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
  assert.deepEqual(await page.evaluate(()=>CharacterCount.count('한글 English\n👨‍👩‍👧‍👦 e\u0301 한')),{total:16,withoutSpace:12});
  assert.deepEqual(await page.evaluate(()=>CharacterCount.count('가\r\nA\t B')),{total:6,withoutSpace:3});
  await page.evaluate(()=>loadAiSettingsToUI()); assert.equal(await page.locator('#btn-character-count').isVisible(),false);
  await page.evaluate(async()=>{await openSettingsModal();await loadAiSettingsToUI();setAllSettingsContainersFolded(false);});
  await page.locator('#character-count-visible').check(); await page.locator('#character-count-name-visible').uncheck();
  await page.waitForFunction(async()=>{const s=await getAiSettings();return s.characterCountVisible===true&&s.characterCountNameVisible===false;});
  await page.evaluate(()=>closeSettingsModal()); await page.reload(); await page.waitForFunction(()=>window.CharacterCount&&window.InDbStorage?.getDatabase());await page.evaluate(()=>loadAiSettingsToUI());
  assert.equal(await page.locator('#btn-character-count').isVisible(),true);assert.equal(await page.locator('#btn-character-count span').isVisible(),false);
  await page.evaluate(()=>{if(!isEditMode)toggleMode('edit');editorTextarea.value='한글 ABC';editorTextarea.focus();editorTextarea.setSelectionRange(0,6);editorTextarea.dispatchEvent(new Event('select'));});
  await page.locator('#btn-character-count').click(); const panel=page.locator('#character-count-panel'), text=panel.locator('textarea');await panel.waitFor({state:'visible'});
  assert.equal(await text.inputValue(),'한글 ABC');assert.match(await panel.locator('output').innerText(),/포함 6자.*제외 5자/);
  assert.equal(await panel.evaluate(e=>e.matches(':modal')),false);
  await page.evaluate(()=>{editorTextarea.focus();editorTextarea.value='새 text';editorTextarea.setSelectionRange(0,6);editorTextarea.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.waitForFunction(()=>document.querySelector('#character-count-panel textarea').value==='새 text');
  await text.fill('수정 Hello 👋'); assert.match(await panel.locator('output').innerText(),/포함 10자.*제외 8자/);assert.equal(await page.locator('#viewer-edit-ta').inputValue(),'새 text');
  await panel.locator('[data-dock]').click();assert.equal(await panel.getAttribute('data-mode'),'dock');assert.ok(await page.locator('#character-count-dock').isVisible());
  const editorBox=await page.locator('#viewer-edit-ta').boundingBox();
  await page.locator('#viewer-edit-ta').click({position:{x:Math.min(editorBox.width-20,100),y:250}});await page.keyboard.press('Control+End');await page.keyboard.type(' live');
  assert.match(await page.locator('#viewer-edit-ta').inputValue(),/ live$/);assert.equal(await text.inputValue(),'수정 Hello 👋');

  await panel.locator('[data-full]').click();assert.equal(await panel.getAttribute('data-mode'),'full');await panel.locator('[data-full]').click();assert.equal(await panel.getAttribute('data-mode'),'dock');assert.equal(await text.inputValue(),'수정 Hello 👋');
  await panel.locator('[data-dock]').click();
  for(const edge of ['n','s','e','w','nw','ne','sw','se']){await panel.locator(`[data-edge=${edge}]`).focus();await page.keyboard.press('ArrowRight');}
  const downloadPromise=page.waitForEvent('download');await panel.locator('[data-md]').click();const download=await downloadPromise;assert.equal(fs.readFileSync(await download.path(),'utf8'),'수정 Hello 👋');
  await page.evaluate(()=>setInDbStorageEnabled(false));await panel.locator('[data-indb]').click();await page.waitForFunction(()=>document.querySelector('#character-count-panel [data-status]').textContent.includes('저장 실패'));assert.equal(await text.inputValue(),'수정 Hello 👋');
  await page.evaluate(()=>setInDbStorageEnabled(true));await panel.locator('[data-indb]').click();await page.waitForFunction(()=>document.querySelector('#character-count-panel [data-status]').textContent.includes('새 문서로 저장'),null,{timeout:5000}).catch(async e=>{console.error(await panel.locator('[data-status]').innerText());throw e;});
  const saved=await page.evaluate(async()=>{const records=await MDPStorage.listDocuments();return records.find(r=>r.title.startsWith('글자수세기 '));}); assert.equal(saved.content,'수정 Hello 👋');
  await panel.locator('[data-close]').click();
  // Hidden toolbar does not gate @ commands.
  await page.evaluate(()=>{applyCharacterCountVisibility({characterCountVisible:false});editorTextarea.value='@글자수세기';editorTextarea.focus();editorTextarea.setSelectionRange(editorTextarea.value.length,editorTextarea.value.length);editorTextarea.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.getByRole('searchbox',{name:'앱 기능 검색'}).fill('글자수세기');assert.equal(await page.locator('#at-command-menu .at-item').count(),1);await page.getByRole('searchbox',{name:'앱 기능 검색'}).press('Enter');await panel.waitFor({state:'visible'});
  assert.equal(await page.locator('#viewer-edit-ta').inputValue(),'');
  for(const width of [320,390,1440]){await page.setViewportSize({width,height:800});for(const dark of [true,false]){await page.evaluate(v=>document.documentElement.classList.toggle('dark',v),dark);const r=await panel.boundingBox();assert.ok(r.x>=0&&r.x+r.width<=width+1);}}
  await text.focus();await page.keyboard.press('Escape');await panel.waitFor({state:'hidden'});
  console.log('PASS: Unicode counts, ENV persistence, selection/live editing, source preservation, popup/Dock/full restoration, handles, real MD download/inDB document, @ command, mobile/theme, Escape');

 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
