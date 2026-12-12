const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve(__dirname, '../mdpro');
const output = path.resolve(__dirname, '../artifacts/minipv-sync-20261212');

(async () => {
    fs.mkdirSync(output, { recursive: true });
    const server = http.createServer((req, res) => {
        const file = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname.replace(/^\/$/, '/index.html'));
        if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
        const mime = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
        fs.readFile(file, (err, bytes) => {
            res.writeHead(err ? 404 : 200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
            res.end(err ? '' : bytes);
        });
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    let browser;
    try {
        browser = await chromium.launch({ channel: 'chrome', headless: true });
        const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
        page.setDefaultTimeout(10000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const initApp = () => {
            localStorage.setItem('md_viewer_indb_enabled', 'true');
            const property = Object.getOwnPropertyDescriptor(window, 'onload');
            Object.defineProperty(window, 'onload', {
                configurable: true,
                get() { return property.get.call(window); },
                set(fn) { property.set.call(window, async function (event) { try { await fn.call(this, event); } finally { window.testAppReady = true; } }); }
            });
        };
        await page.addInitScript(initApp);
        // Keep the real app/parser pipeline; remove network availability from this CSV check.
        await page.route('**/marked/marked.min.js', route => route.fulfill({
            path: path.join(root, 'vendor/marked/marked.umd.js'), contentType: 'text/javascript'
        }));
        await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'load' });
        await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.waitForFunction(() => window.testAppReady && window.InDbStorage?.getDatabase());
        await page.evaluate(() => document.fonts.ready);


        const source = Array.from({length:80}, (_,i) => '## Section ' + i + '\n\n' + 'Document paragraph wraps across different widths. '.repeat(25)).join('\n\n');
        await page.evaluate(async source => {
            updateContent(source); if (!isEditMode) toggleMode('edit');
            await window.MiniPreviewUI.ready;
            if (!miniPreviewEnabled) toggleMiniPreview();
            toggleMiniPreviewEditorSync(true); toggleMiniPreviewRightDock(true);
            editorTextarea.setSelectionRange(0,0); editorTextarea.blur();
        },source);
        await page.locator('#mini-preview-content h2').first().waitFor();
        await page.waitForFunction(()=>miniPreviewSyncTimer===null);
        const scroll = async ratio => {
            await page.evaluate(ratio => {
                const root=getMiniPreviewEditorScrollRoot();
                root.scrollTop=(root.scrollHeight-root.clientHeight)*ratio;
                root.dispatchEvent(new Event('scroll'));
            }, ratio);
            await page.waitForTimeout(200);
            return page.evaluate(()=>{
                const ed=getMiniPreviewEditorScrollRoot(), pv=getMiniPreviewScrollRoot();
                return {ed:ed.scrollTop/(ed.scrollHeight-ed.clientHeight),pv:pv.scrollTop/(pv.scrollHeight-pv.clientHeight),caret:editorTextarea.selectionStart,edRoot:ed.id};
            });
        };
        const dock = await scroll(.6);



        assert(Math.abs(dock.ed-dock.pv)<.01,'ED ON must follow editor scrolling with an unchanged caret');
        await page.evaluate(()=>{renderMiniPreviewContent();layoutMiniPreviewRightDock();});
        await page.waitForFunction(()=>miniPreviewSyncTimer===null);
        await page.waitForTimeout(200);
        const afterRender = await scroll(.6);
        assert(Math.abs(afterRender.ed-afterRender.pv)<.01,'Delayed render must retain the viewport anchor');
        // A real caret move still targets the selected source line.
        await page.evaluate(()=>{
            editorTextarea.focus({preventScroll:true});
            const offset=editorTextarea.value.indexOf('## Section 12\n');
            editorTextarea.setSelectionRange(offset,offset);
        });
        await page.waitForTimeout(200);
        const caret=await page.evaluate(()=>({following:miniPreviewSyncFollowsScroll,top:getMiniPreviewScrollRoot().scrollTop}));
        assert.equal(caret.following,false); assert(caret.top>0,'Caret line navigation remains enabled');
        const afterCaret=await scroll(.8);
        assert(Math.abs(afterCaret.ed-afterCaret.pv)<.01,'Scrolling must override the old caret line');
        // Native selectionchange may fire again without moving the source caret.
        await page.evaluate(()=>document.dispatchEvent(new Event('selectionchange')));
        await page.waitForTimeout(100);
        assert.equal(await page.evaluate(()=>miniPreviewSyncFollowsScroll),true);
        await page.locator('#btn-mini-preview-sync-editor').click();
        assert.equal(await page.locator('#btn-mini-preview-sync-editor').getAttribute('aria-pressed'),'false');
        const offBefore=await page.evaluate(()=>getMiniPreviewScrollRoot().scrollTop);
        const off=await scroll(.3);
        await page.evaluate(()=>{window.MiniPreviewUI.scrollToLine(0,getMiniPreviewSyncContext());applyMiniPreviewLineSync();});
        assert.equal(await page.evaluate(()=>getMiniPreviewScrollRoot().scrollTop),offBefore,'ED OFF blocks scroll and line sync');
        assert.equal(await page.evaluate(()=>localStorage.getItem('md_viewer_minipv_editor_sync_enabled')),'0');

        const frozen=await page.locator('#mini-preview-content').innerHTML();
        await page.evaluate(()=>{editorTextarea.value+='\n\nOFF_INPUT_SENTINEL';editorTextarea.dispatchEvent(new Event('input',{bubbles:true}));});
        await page.waitForTimeout(300);
        assert.equal(await page.locator('#mini-preview-content').innerHTML(),frozen,'ED OFF keeps the existing live-render policy');
        // PV is an explicit one-shot action and remains available with ED off.
        await page.evaluate(()=>{const r=getMiniPreviewScrollRoot();r.scrollTop=(r.scrollHeight-r.clientHeight)*.25;});
        await page.locator('#btn-mini-preview-sync-pv').click();
        await page.waitForTimeout(100);
        const manual=await page.evaluate(()=>{const r=getMiniPreviewEditorScrollRoot();return r.scrollTop/(r.scrollHeight-r.clientHeight);});
        assert(Math.abs(manual-.25)<.01);
        await scroll(.4);
        await page.locator('#btn-mini-preview-sync-editor').click();
        await page.waitForTimeout(200);

        await page.waitForFunction(()=>document.getElementById('mini-preview-content').textContent.includes('OFF_INPUT_SENTINEL'));
        await page.evaluate(source=>{editorTextarea.value=source;editorTextarea.dispatchEvent(new Event('input',{bubbles:true}));},source);
        await page.waitForFunction(()=>!document.getElementById('mini-preview-content').textContent.includes('OFF_INPUT_SENTINEL'));
        const resumed=await scroll(.4);
        assert(Math.abs(resumed.ed-resumed.pv)<.01,'ED ON resumes viewport sync');
        await page.evaluate(()=>{const r=getMiniPreviewScrollRoot();r.scrollTop=(r.scrollHeight-r.clientHeight)*.25;});
        await page.locator('#btn-mini-preview-sync-pv').click();
        await page.waitForTimeout(200);
        const manualOn=await page.evaluate(()=>{const e=getMiniPreviewEditorScrollRoot(),p=getMiniPreviewScrollRoot();return {ed:e.scrollTop/(e.scrollHeight-e.clientHeight),pv:p.scrollTop/(p.scrollHeight-p.clientHeight)};});
        assert(Math.abs(manualOn.ed-.25)<.01 && Math.abs(manualOn.pv-.25)<.01,'PV jump must not bounce to stale caret');
        await page.locator('#btn-mini-preview-view-mode').click();
        assert.equal(await page.locator('#btn-mini-preview-sync-editor').isDisabled(),true);
        assert.equal(await page.locator('#btn-mini-preview-sync-pv').isDisabled(),true);
        await page.locator('#btn-mini-preview-view-mode').click();
        await page.locator('#mini-preview-content h2').first().waitFor();
        await page.evaluate(()=>toggleMiniPreviewRightDock(false));
        const popup=await scroll(.5);assert(Math.abs(popup.ed-popup.pv)<.01);
        await page.evaluate(()=>toggleMiniPreviewSidebarDock());
        const sidebar=await scroll(.65);assert(Math.abs(sidebar.ed-sidebar.pv)<.01);
        await page.evaluate(()=>toggleMiniPreviewRightDock(true));
        await page.locator('#btn-mini-preview-fullscreen').click();
        await page.locator('#btn-mini-preview-fullscreen').click();
        const returned=await scroll(.7);assert(Math.abs(returned.ed-returned.pv)<.01);
        await page.locator('#content-viewport').hover();
        await page.mouse.wheel(0,600);
        await page.waitForTimeout(200);
        const wheel=await page.evaluate(()=>{const e=getMiniPreviewEditorScrollRoot(),p=getMiniPreviewScrollRoot();return {ed:e.scrollTop/(e.scrollHeight-e.clientHeight),pv:p.scrollTop/(p.scrollHeight-p.clientHeight)};});
        assert(wheel.ed>returned.ed && Math.abs(wheel.ed-wheel.pv)<.01,'Real wheel scroll follows the editor');
        assert.equal(await page.evaluate(()=>editorTextarea.value),source);
        await page.screenshot({path:path.join(output,'dock-synced.png')});
        fs.writeFileSync(path.join(output,'after.json'),JSON.stringify({dock,afterRender,caret,afterCaret,off,resumed,manual,manualOn,popup,sidebar,returned,wheel,errors},null,2));
        assert.deepEqual(errors,[]);
        console.log('miniPV sync browser checks passed');

    } finally {
        if (browser) await browser.close();
        await new Promise(resolve => server.close(resolve));
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
