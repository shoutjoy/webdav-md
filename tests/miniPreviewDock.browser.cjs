const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve(__dirname, '../mdpro');
const output = path.resolve(__dirname, '../artifacts/minipv-dock-20261209');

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

        const source = '# Dock test\n\n| Item | Value |\n| --- | --- |\n| Mean | 12 |\n\n' + Array.from({length:70}, (_,i) => '## Section ' + i + '\n\n' + 'Long document text. '.repeat(30)).join('\n\n');
        await page.evaluate(async source => {
            updateContent(source);
            if (!isEditMode) toggleMode('edit');
            await window.MiniPreviewUI.ready;
            if (!miniPreviewEnabled) toggleMiniPreview();
        }, source);
        await page.locator('#mini-preview-content table').waitFor();
        async function hoverTable() {
            for (let i=0;i<20;i++) {
                await page.mouse.move(0,0);
                await page.locator('#mini-preview-content table').hover();
                if (await page.locator('.md-table-copy').isVisible()) return;
                await page.waitForTimeout(100);
            }
            throw new Error('Table controls did not appear after layout/render settled');
        }
        const panel = page.locator('#mini-preview-panel');
        const popup = await panel.boundingBox();
        await page.locator('#btn-mini-preview-dock').click();
        const measure = () => page.evaluate(() => {
            const e = document.getElementById('content-viewport').getBoundingClientRect();
            const p = document.getElementById('mini-preview-panel').getBoundingClientRect();
            return {editor:e.width, panel:p.width, edge:e.right, left:p.left, width:window.innerWidth};
        });
        let split = await measure();
        assert(await page.evaluate(()=>{const v=document.getElementById('content-viewport').getBoundingClientRect();const e=document.getElementById('editor-doc-wrap').getBoundingClientRect();return e.left>=v.left && e.right<=v.right;}),'Editor reflows inside split');
        assert(split.panel > 0 && split.editor > 0 && split.edge <= split.left + 1);
        const separator = page.getByRole('separator', {name:'miniPV Dock 너비 조절'});
        const width = await separator.getAttribute('aria-valuenow');
        await separator.focus(); await page.keyboard.press('ArrowRight');
        assert.equal(Number(await separator.getAttribute('aria-valuenow')), Number(width)-20);
        const box = await separator.boundingBox();
        await page.mouse.move(box.x+3, box.y+50); await page.mouse.down(); await page.mouse.move(box.x-37,box.y+50); await page.mouse.up();
        assert.equal(Number(await separator.getAttribute('aria-valuenow')), Number(width)+20);
        await page.locator('#btn-mini-preview-fullscreen').click();
        assert.equal(await page.locator('#mini-preview-right-dock').count(),0);
        await page.locator('#btn-mini-preview-fullscreen').click();
        assert.equal(await page.locator('#mini-preview-right-dock').count(),1);
        await hoverTable();
        // Opening/fullscreen starts existing debounced render/sync work. Wait for it before hovering.
        await page.waitForFunction(() => miniPreviewSyncTimer === null);
        await page.evaluate(() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
        await page.mouse.move(0,0);
        await hoverTable();
        await page.locator('.md-table-copy').click();
        await page.waitForFunction(() => document.querySelector('.md-table-copy').textContent === '복사됨');
        assert.match(await page.evaluate(() => navigator.clipboard.readText()), /Mean\t12/);
        await hoverTable();
        const downloadPending = page.waitForEvent('download');
        await page.locator('.md-table-csv').click();
        const download = await downloadPending; await download.saveAs(path.join(output,'table.csv'));
        assert.match(fs.readFileSync(path.join(output,'table.csv'),'utf8'), /"Mean","12"/);
        await page.screenshot({path:path.join(output,'desktop.png')});
        await page.locator('#btn-mini-preview-dock').click();
        assert(Math.abs((await panel.boundingBox()).width-popup.width)<2);
        await hoverTable();
        await page.locator('.md-table-copy').waitFor({state:'visible'});
        await page.evaluate(() => { toggleMiniPreviewRightDock(true); toggleMiniPreviewSidebarDock(); });
        assert.equal(await page.locator('#mini-preview-right-dock').count(),0);
        assert.equal(await page.locator('#sidebar-mini-preview-host #mini-preview-panel').count(),1);
        await page.waitForFunction(() => miniPreviewSyncTimer === null);
        await page.mouse.move(0,0);
        await hoverTable();
        await page.screenshot({path:path.join(output,'sidebar.png')});
        await page.locator('.md-table-copy').waitFor({state:'visible'});
        await page.evaluate(() => toggleMiniPreviewRightDock(true));
        assert.equal(await page.locator('#mini-preview-right-dock #mini-preview-panel').count(),1);

        await page.evaluate(() => {
            toggleMiniPreviewViewMode();
        });
        await page.locator('.mini-preview-toc-item').first().waitFor();
        await page.evaluate(() => toggleMiniPreviewViewMode());
        await page.locator('#mini-preview-content table').waitFor();
        await page.evaluate(() => { toggleMiniPreviewEditorSync(false); });

        const off = await page.locator('#mini-preview-content').innerHTML();
        const pvSync = await page.evaluate(() => {
            const root=getMiniPreviewScrollRoot(); root.scrollTop=(root.scrollHeight-root.clientHeight)*.25;
            syncEditorScrollToMiniPreview();
            const ed=getMiniPreviewEditorScrollRoot();return ed.scrollTop/(ed.scrollHeight-ed.clientHeight);
        });
        assert(Math.abs(pvSync-.25)<.005,'PV button preserves proportional editor jump');

        await page.evaluate(() => { getMiniPreviewEditorScrollRoot().scrollTop = 300; syncMiniPreviewScrollToEditor(); });
        assert.equal(await page.locator('#mini-preview-content').innerHTML(),off);

        await page.evaluate(() => { toggleMiniPreviewEditorSync(true); editorTextarea.value += '\n\nINPUT_SENTINEL'; editorTextarea.dispatchEvent(new Event('input',{bubbles:true})); });
        await page.waitForFunction(() => document.getElementById('mini-preview-content').textContent.includes('INPUT_SENTINEL'));
        await page.evaluate(source => { editorTextarea.value=source;editorTextarea.dispatchEvent(new Event('input',{bubbles:true})); },source);
        await page.waitForFunction(() => !document.getElementById('mini-preview-content').textContent.includes('INPUT_SENTINEL'));


        // Dock transitions must never change source or undo/save input.
        assert.equal(await page.evaluate(() => editorTextarea.value),source);
        await page.evaluate(() => { toggleMode('view'); });
        assert.equal(await page.locator('#mini-preview-right-dock').count(),0);
        await page.evaluate(() => { toggleMode('edit'); });
        assert.equal(await page.locator('#mini-preview-right-dock').count(),0);
        for (const viewport of [390,320]) {
            await page.setViewportSize({width:viewport,height:850});
            await page.evaluate(() => { document.getElementById('sidebar').classList.add('hidden'); document.documentElement.classList.add('dark'); toggleMiniPreviewRightDock(true); });
            split = await measure(); assert(split.editor>0 && split.panel>0 && split.edge<=split.left+1);
            const actions = await page.locator('#mini-preview-actions button').evaluateAll(buttons => buttons.map(b=>{const r=b.getBoundingClientRect(); const p=b.closest('#mini-preview-panel').getBoundingClientRect(); return r.left>=p.left && r.right<=p.right+1;}));
            assert(actions.every(Boolean),'All miniPV controls remain inside panel');
            await page.screenshot({path:path.join(output,`dark-${viewport}.png`)});
            await page.evaluate(() => toggleMiniPreviewRightDock(false));
        }
        await page.evaluate(() => { toggleMiniPreviewRightDock(true); toggleMiniPreview(); });
        assert.equal(await page.locator('#mini-preview-right-dock').count(),0);
        fs.writeFileSync(path.join(output,'checks.json'), JSON.stringify({split,errors,passed:true},null,2));
        console.log('miniPV Dock browser checks passed');
    } finally {
        if (browser) await browser.close();
        await new Promise(resolve => server.close(resolve));
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
