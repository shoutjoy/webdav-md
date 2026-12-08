const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../mdpro');
const output = path.resolve(__dirname, '../artifacts/jena-math-hwp-20261207');
(async () => {
    fs.mkdirSync(output, { recursive: true });
    const browser = await chromium.launch({ channel: 'chrome', headless: true });
    try {
        let popupDocument = '';
        const context = await browser.newContext({ viewport: { width: 1450, height: 1100 }, permissions: ['clipboard-read', 'clipboard-write'] });
        await context.addInitScript(() => {
            localStorage.setItem('md_viewer_indb_enabled', 'true');
            const property = Object.getOwnPropertyDescriptor(window, 'onload');
            Object.defineProperty(window, 'onload', {
                configurable: true,
                get() { return property.get.call(window); },
                set(fn) { property.set.call(window, async function (event) { try { await fn.call(this, event); } finally { window.testAppReady = true; } }); }
            });
        });
        let releaseImport, sawImport;
        const gate = new Promise(resolve => { releaseImport = resolve; });
        const requested = new Promise(resolve => { sawImport = resolve; });
        await context.route('**/*', async route => {
            const url = new URL(route.request().url());
            if (url.hostname === 'localhost' && url.pathname === '/table-bold-pv-fixture.html') return route.fulfill({ contentType: 'text/html', body: popupDocument });
            if (url.pathname === '/rHwp/tex-equation.mjs') { sawImport(); await gate; }
            let file;
            if (url.hostname === 'localhost') file = path.join(root, decodeURIComponent(url.pathname));
            else if (url.href.includes('marked/marked.min.js')) file = path.join(root, 'vendor/marked/marked.umd.js');
            else if (url.href.includes('mathjax')) file = path.join(root, 'vendor/mathjax/tex-mml-svg.min.js');
            else if (url.hostname === 'unpkg.com' && url.pathname.includes('lucide')) return route.fulfill({ contentType: 'text/javascript', body: 'window.lucide={createIcons(){}};' });
            else return route.abort();
            if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: '' });
            return route.fulfill({ path: file, contentType: ({ '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png' })[path.extname(file)] || 'application/octet-stream' });
        });
        const page = await context.newPage(), errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto('http://localhost/index.html', { waitUntil: 'load' });
        await page.waitForFunction(() => window.testAppReady && window.InDbStorage?.getDatabase());


        await page.evaluate(() => { updateContent('before AFTER'); if (!isEditMode) toggleMode('edit'); editorTextarea.setSelectionRange(7,7); openImg2MathPopup(); });
        const formula = String.raw`x=-\frac{3}{4}+\sqrt{a_1^2+\beta}`;
        await page.fill('#img2math-result', formula);
        await page.click('#img2math-tab-hwp');
        await Promise.race([requested, new Promise((_,reject) => setTimeout(() => reject(Error('Missing converter import')),5000))]);
        await page.evaluate(() => { document.getElementById('img2math-result').value=''; renderImg2MathPreview(); });
        releaseImport();
        await page.evaluate(() => import('/rHwp/tex-equation.mjs?v=20261207-hwp-1'));
        assert.equal(await page.inputValue('#img2math-hwp-result'),'');
        assert.ok(await page.isDisabled('#img2math-copy-hwp'));
        await page.evaluate(formula => { document.getElementById('img2math-result').value=formula; renderImg2MathPreview(); },formula);
        await page.waitForFunction(() => document.getElementById('img2math-hwp-result').value.includes('over'));
        const script = await page.inputValue('#img2math-hwp-result');
        assert.match(script, /\{3\} over \{4\}.*sqrt.*beta/);
        assert.equal(await page.inputValue('#img2math-result'), formula);
        await page.click('#img2math-copy-hwp');
        assert.equal(await page.evaluate(() => navigator.clipboard.readText()), script);
        await page.fill('#img2math-hwp-result','custom over {2}');
        await page.click('#img2math-tab-latex'); await page.click('#img2math-tab-hwp');
        assert.equal(await page.inputValue('#img2math-hwp-result'),'custom over {2}');
        await page.click('#img2math-copy-hwp');
        assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'custom over {2}');
        await page.evaluate(() => Object.defineProperty(navigator.clipboard,'writeText',{configurable:true,value:async()=>{throw Error('test denial');}}));
        await page.click('#img2math-copy-hwp');
        assert.match(await page.textContent('#img2math-copy-status'),/복사했습니다/);
        assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'custom over {2}');
        await page.evaluate(() => {delete navigator.clipboard.writeText;});
        await page.locator('#img2math-tab-hwp').focus(); await page.keyboard.press('ArrowLeft');
        assert.equal(await page.getAttribute('#img2math-tab-latex','aria-selected'),'true');
        await page.click('#img2math-copy-result');
        assert.equal(await page.evaluate(() => navigator.clipboard.readText()), formula);
        const examples = [
            [String.raw`\bar{x}+\overline{y}`,/bar/],
            [String.raw`\begin{aligned}a&=b\\c&=d\end{aligned}`,/eqalign.*#/],
            [String.raw`\begin{pmatrix}a&b\\c&d\end{pmatrix}`,/matrix.*#/],
            [String.raw`\begin{cases}x&x>0\\0&x\leq0\end{cases}`,/cases/],
            [String.raw`\binom{n}{k}`,/atop/],
            [String.raw`\sum_{i=1}^n x_i`,/sum_/]
        ];
        for (const [latex, expected] of examples) {
            await page.fill('#img2math-result',latex); await page.click('#img2math-tab-hwp');
            await page.waitForFunction(() => document.getElementById('img2math-hwp-result').value !== '');
            assert.match(await page.inputValue('#img2math-hwp-result'),expected);
            await page.click('#img2math-tab-latex');
        }
        await page.fill('#img2math-result',String.raw`\overbrace{x}`); await page.click('#img2math-tab-hwp');
        await page.waitForFunction(() => document.getElementById('img2math-hwp-status').textContent.includes('실패'));
        assert.ok(await page.isDisabled('#img2math-copy-hwp'));
        await page.click('#img2math-tab-latex'); await page.fill('#img2math-result',formula); await page.click('#img2math-tab-hwp');
        await page.waitForFunction(() => document.getElementById('img2math-hwp-result').value.includes('over'));
        assert.equal(await page.evaluate(() => editorTextarea.value),'before AFTER');
        await page.screenshot({path:path.join(output,'desktop.png')});
        await page.locator('#img2math-close-after-insert').scrollIntoViewIfNeeded();
        await page.screenshot({path:path.join(output,'insert-option.png')});
        for (const width of [390,320]) {
            await page.setViewportSize({width,height:844});
            for (const id of ['#img2math-tab-latex','#img2math-tab-hwp','#img2math-copy-hwp','#img2math-copy-result','#img2math-close-after-insert']) {
                const box=await page.locator(id).boundingBox(); assert.ok(box && box.x>=0 && box.x+box.width<=width,id+JSON.stringify(box));
            }
        }
        await page.screenshot({path:path.join(output,'mobile.png')});
        await page.setViewportSize({width:1450,height:1100});
        assert.ok(await page.isChecked('#img2math-close-after-insert'));
        await page.uncheck('#img2math-close-after-insert');
        await page.click('#img2math-insert');
        const once = 'before $$\n'+formula+'\n$$AFTER';
        assert.equal(await page.evaluate(() => editorTextarea.value),once);
        assert.ok(await page.isVisible('#img2math-popup'));
        await page.click('#img2math-insert');
        assert.equal(await page.evaluate(() => editorTextarea.value),'before $$\n'+formula+'\n$$$$\n'+formula+'\n$$AFTER');
        await page.evaluate(() => { closeImg2MathPopup(); openImg2MathPopup(); });
        assert.equal(await page.isChecked('#img2math-close-after-insert'),false);
        await page.check('#img2math-close-after-insert');
        await page.click('#img2math-insert');
        assert.ok(await page.isHidden('#img2math-popup'));
        await page.reload(); await page.waitForFunction(() => window.testAppReady && window.InDbStorage?.getDatabase());
        await page.evaluate(() => { if (!isEditMode) toggleMode('edit'); openImg2MathPopup(); });
        assert.ok(await page.isChecked('#img2math-close-after-insert'));
        await page.click('#img2math-tab-latex'); await page.fill('#img2math-result','');
        await page.click('#img2math-insert'); assert.ok(await page.isVisible('#img2math-popup'));
        await page.uncheck('#img2math-close-after-insert');
        await page.reload(); await page.waitForFunction(() => window.testAppReady && window.InDbStorage?.getDatabase());
        await page.evaluate(() => { if (!isEditMode) toggleMode('edit'); openImg2MathPopup(); });
        assert.equal(await page.isChecked('#img2math-close-after-insert'),false);
        fs.writeFileSync(path.join(output,'result.json'),JSON.stringify({script,examples:examples.length,errors},null,2));
        assert.deepEqual(errors,[]);
        console.log('PASS HWP conversion/copy/fallback/edit/source preservation/error/keyboard/mobile; cursor insertion, repeat insertion, close toggle, persistence and empty guard');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
