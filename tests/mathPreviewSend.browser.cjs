const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../mdpro');
const realChtml = process.env.MATH_IMAGE_TEST_CHTML === '1';
const output = path.resolve(__dirname, '../artifacts/math-preview-send-20261207');
(async () => {
    fs.mkdirSync(output, { recursive: true });
    const browser = await chromium.launch({ channel: 'chrome', headless: true });
    try {
        let popupDocument = '';
        const context = await browser.newContext({ viewport: { width: 1450, height: 1100 } });
        await context.addInitScript(() => {
            localStorage.setItem('md_viewer_indb_enabled', 'true');
            const property = Object.getOwnPropertyDescriptor(window, 'onload');
            Object.defineProperty(window, 'onload', {
                configurable: true,
                get() { return property.get.call(window); },
                set(fn) { property.set.call(window, async function (event) { try { await fn.call(this, event); } finally { window.testAppReady = true; } }); }
            });
        });
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.hostname === 'table-bold.test' && url.pathname === '/table-bold-pv-fixture.html') return route.fulfill({ contentType: 'text/html', body: popupDocument });
            let file;
            if (url.hostname === 'table-bold.test') file = path.join(root, decodeURIComponent(url.pathname));
            else if (url.href.includes('marked/marked.min.js')) file = path.join(root, 'vendor/marked/marked.umd.js');
            else if (url.href.includes('mathjax')) {
                if (realChtml && url.pathname.endsWith('/tex-mml-chtml.min.js')) return route.fulfill({path:path.resolve(__dirname,'../artifacts/math-image-insert-20261207/tex-mml-chtml.min.js'),contentType:'text/javascript'});
                if (realChtml) return route.abort();
                file = path.join(root, 'vendor/mathjax/tex-mml-svg.min.js');
            }
            else if (url.hostname === 'unpkg.com' && url.pathname.includes('lucide')) return route.fulfill({ contentType: 'text/javascript', body: 'window.lucide={createIcons(){}};' });
            else return route.abort();
            if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: '' });
            return route.fulfill({ path: file, contentType: ({ '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png' })[path.extname(file)] || 'application/octet-stream' });
        });
        const page = await context.newPage(), errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto('http://table-bold.test/index.html', { waitUntil: 'load' });
        await page.waitForFunction(() => window.testAppReady && window.InDbStorage?.getDatabase());



        await page.evaluate(()=>{updateContent('Preview send');if(!isEditMode)toggleMode('edit');openImg2MathPopup();});
        await page.fill('#img2math-result',String.raw`\frac{a_1+\beta}{\sqrt{n}}`);
        await page.evaluate(()=>renderImg2MathPreview());
        await page.click('#img2math-render');
        assert.ok(await page.isChecked('#img2math-preview-close-after-send'));
        await page.click('#img2math-preview-send-image');
        await page.waitForFunction(()=>!document.getElementById('img2math-preview-dialog').open);
        assert.ok(await page.isVisible('#img2math-popup'));
        assert.ok(await page.isVisible('#img-insert-preview'));
        assert.ok(await page.locator('#img-insert-preview').evaluate(img=>img.complete && img.naturalWidth>0));
        await page.evaluate(()=>closeImageInsertModal());
        await page.click('#img2math-render');
        await page.uncheck('#img2math-preview-close-after-send');
        await page.click('#img2math-preview-send-image');
        await page.waitForFunction(()=>!document.getElementById('img2math-preview-send-image').disabled);
        assert.ok(await page.locator('#img2math-preview-dialog').evaluate(d=>d.open));
        assert.match(await page.textContent('#img2math-preview-send-status'),/보냈습니다/);
        await page.screenshot({path:path.join(output,'kept-open.png')});
        // Reject the next transfer: preserve preview even with close checked.
        await page.check('#img2math-preview-close-after-send');
        await page.evaluate(()=>{window.originalReceiver=window.applyImageInsertDataUrl;window.applyImageInsertDataUrl=()=>false;});
        await page.click('#img2math-preview-send-image');
        await page.waitForFunction(()=>!document.getElementById('img2math-preview-send-image').disabled);
        assert.ok(await page.locator('#img2math-preview-dialog').evaluate(d=>d.open));
        assert.match(await page.textContent('#img2math-preview-send-status'),/실패/);
        await page.evaluate(()=>{window.applyImageInsertDataUrl=window.originalReceiver;});
        await page.uncheck('#img2math-preview-close-after-send');
        for(const width of [1440,390]) {
            await page.setViewportSize({width,height:900});
            for(const id of ['#img2math-preview-send-image','#img2math-preview-close-after-send','#img2math-preview-close','[data-math-preview-view="render"]','[data-math-preview-view="source"]','[data-math-preview-view="both"]']) {
                const box=await page.locator(id).boundingBox();assert.ok(box && box.x>=0 && box.x+box.width<=width+1,id+JSON.stringify(box));
            }
            await page.screenshot({path:path.join(output,'width-'+width+'.png')});
        }
        await page.reload();await page.waitForFunction(()=>window.testAppReady && window.InDbStorage?.getDatabase());
        await page.evaluate(()=>{if(!isEditMode)toggleMode('edit');openImg2MathPopup();});
        assert.equal(await page.isChecked('#img2math-preview-close-after-send'),false);
        assert.deepEqual(errors,[]);
        console.log('PASS '+(realChtml?'CHTML':'SVG')+' preview send, receive/decode, checked closes preview only, unchecked keeps, rejection stays, saved option and desktop/mobile controls');
    } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
