const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../mdpro');
const realChtml = process.env.MATH_IMAGE_TEST_CHTML === '1';
const output = path.resolve(__dirname, realChtml ? '../artifacts/math-image-transfer-chtml-20261207' : '../artifacts/math-image-insert-20261207');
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


        await page.evaluate(() => { updateContent('Image test'); if (!isEditMode) toggleMode('edit'); openImg2MathPopup(); });
        const formula=String.raw`\text{Probability Matrix}=\begin{pmatrix}P(P_1|Data_1)&P(P_2|Data_1)&\cdots&P(P_K|Data_1)\\ P(P_1|Data_2)&P(P_2|Data_2)&\cdots&P(P_K|Data_2)\\ \vdots&\vdots&\ddots&\vdots\\ P(P_1|Data_N)&P(P_2|Data_N)&\cdots&P(P_K|Data_N)\end{pmatrix}`;
        await page.fill('#img2math-result',formula);
        await page.evaluate(() => renderImg2MathPreview());
        const svgSize=realChtml ? null : await page.locator('#img2math-render mjx-container > svg').boundingBox();
        assert.equal(await page.locator('#img2math-render mjx-container').first().getAttribute('jax'),realChtml ? 'CHTML' : 'SVG');
        await page.click('#img2math-insert-image');
        await page.waitForSelector('#img-insert-preview:visible');
        const raster=await page.evaluate(async () => { const img=document.getElementById('img-insert-preview');await img.decode();return {width:img.naturalWidth,height:img.naturalHeight,url:img.src}; });
        if (svgSize) {
            assert.ok(raster.width>=Math.floor(svgSize.width*2)+47);
            assert.ok(raster.height>=Math.floor(svgSize.height*2)+47);
        }
        assert.ok(raster.width>1000 && raster.height>150);
        assert.ok(await page.isHidden('#img2math-popup'));
        await page.evaluate(()=>{closeImageInsertModal();openImg2MathPopup();});
        await page.uncheck('#img2math-close-after-insert');
        await page.click('#img2math-insert-image');
        await page.waitForFunction(()=>!document.getElementById('img2math-insert-image').disabled);
        assert.ok(await page.isVisible('#img2math-popup'));
        assert.ok(await page.isVisible('#img-insert-preview'));
        await page.evaluate(()=>{closeImageInsertModal();window.originalImageReceiver=window.applyImageInsertDataUrl;window.applyImageInsertDataUrl=()=>false;});
        await page.check('#img2math-close-after-insert');
        await page.click('#img2math-insert-image');
        await page.waitForFunction(()=>!document.getElementById('img2math-insert-image').disabled);
        assert.ok(await page.isVisible('#img2math-popup'));
        assert.match(await page.textContent('#img2math-status'),/이미지 전달 실패/);
        await page.evaluate(()=>{window.applyImageInsertDataUrl=window.originalImageReceiver;closeImageInsertModal();});
        await page.click('#img2math-insert-image');
        await page.waitForFunction(()=>document.getElementById('img2math-popup').classList.contains('hidden'));
        await page.screenshot({path:path.join(output,'transferred.png')});
        fs.writeFileSync(path.join(output,'matrix.png'),Buffer.from(raster.url.split(',')[1],'base64'));
        const downloadEvent=page.waitForEvent('download');
        assert.ok(await page.evaluate(()=>downloadImageInsertFile('png')));
        const download=await downloadEvent;
        await download.saveAs(path.join(output,'download.png'));
        assert.deepEqual(fs.readFileSync(path.join(output,'download.png')),fs.readFileSync(path.join(output,'matrix.png')));
        const controls=await page.locator('#image-insert-panel button').evaluateAll(nodes=>nodes.map(n=>({id:n.id,text:n.textContent.trim()})));
        assert.ok(controls.some(n=>n.id==='img-insert-clear'));
        assert.ok(controls.some(n=>n.id==='img-insert-sketch-pad-btn'));
        await page.locator('#img-insert-clear').scrollIntoViewIfNeeded();
        await page.screenshot({path:path.join(output,'desktop.png')});
        await page.evaluate(() => saveImageInsertToInternalDb());
        assert.match(await page.inputValue('#img-insert-url'),/^internal:\/\//);
        const savedId=await page.evaluate(()=>imageInsertSavedInternalId);
        await page.click('#img-insert-clear');
        assert.equal(await page.inputValue('#img-insert-url'),''); assert.ok(await page.isHidden('#img-insert-preview'));
        assert.equal(await page.evaluate(()=>imageInsertCurrentDataUrl),'');
        assert.ok(await page.evaluate(async id=>!!(await ImageDB.getImage(db,id)),savedId));
        await page.evaluate(url=>applyImageInsertDataUrl(url,'matrix.png'),raster.url);
        await page.evaluate(()=>saveImageInsertToInternalDb());
        await page.check('#img-insert-close-after');
        await page.locator('.image-insert-output button').first().click();
        assert.ok(await page.isHidden('#image-insert-modal'));
        assert.match(await page.evaluate(()=>editorTextarea.value),/!\[.*\]\(internal:\/\//);
        // Clear invalidates a pending file read (paste uses this same entry point).
        await page.evaluate(() => {
            window.RealFileReader=window.FileReader;
            window.FileReader=class {readAsDataURL(){window.pendingImageReader=this;}};
            readImageFileForInsertModal(new File(['x'],'later.png',{type:'image/png'}));
            clearImageInsertInput();
            pendingImageReader.result='data:image/png;base64,AAAA';pendingImageReader.onload();
            window.FileReader=window.RealFileReader;
        });
        assert.equal(await page.evaluate(()=>imageInsertCurrentDataUrl),'');
        for(const width of [1440,800,390]) {
            await page.setViewportSize({width,height:900});
            await page.evaluate(()=>{openImageInsertModal();});
            await page.evaluate(url=>applyImageInsertDataUrl(url,'matrix.png'),raster.url);
            for (const id of ['#img-insert-clear','#img-insert-crop-btn','#img-insert-topc','#img-insert-url']) {
                await page.locator(id).scrollIntoViewIfNeeded();
                const box=await page.locator(id).boundingBox();assert.ok(box.x>=0 && box.x+box.width<=width+1,id+JSON.stringify(box));
            }
            const sizes=await page.locator('#image-insert-header button,#img-insert-url,.image-insert-output button').evaluateAll(nodes=>nodes.map(n=>parseFloat(getComputedStyle(n).fontSize)));
            assert.ok(sizes.every((n,i)=>n <= (width===390 && i===2 ? 16 : 12)),JSON.stringify({width,sizes}));
            await page.screenshot({path:path.join(output,'width-'+width+'.png')});
        }
        await page.setViewportSize({width:1440,height:1000});
        await page.evaluate(()=>{document.documentElement.classList.add('dark');document.body.classList.add('dark');toggleImageInsertDockRight();});
        assert.ok(await page.isVisible('#image-insert-dock'));
        await page.locator('#img-insert-clear').scrollIntoViewIfNeeded();
        await page.screenshot({path:path.join(output,'dark-dock.png')});
        assert.deepEqual(errors,[]);
        console.log((realChtml?'REAL CHTML + isolated SVG: ':'SVG: ')+'PASS transfer close on/off, rejected transfer stays open; matrix PNG, full dimensions, internal save/insert, clear without DB deletion, pending read guard, 1440/800/390 controls and 12px typography');
    } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
