const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../mdpro');
const output = path.resolve(__dirname, '../artifacts/jena-math-preview-split-20261207');
const rows = [
    ['**0.92**', '**0.80**'], ['**0.85**', '**0.25**'], ['***-2.3***', '**1**'], ['.42**', '***'], ['1***', '`**literal**`'], ['CA()', '이원분할표에 대한 대응분석 수행'], ['chisq.test()', '카이제곱 독립성 검정'],
    ['prop.table()', '행 또는 열의 조건부 응답비율 계산'], ['fit$eig', '차원별 고유값 및 설명력'],
    ['fit$row$coord', '행 범주의 주좌표'], ['fit$col$coord', '열 범주의 주좌표'],
    ['contrib', '각 차원에 대한 범주별 기여도'], ['cos2', '각 범주가 해당 차원에 의해 표현되는 정도'],
    ['fviz_ca_biplot()', '행과 열의 대응분석 지도 생성'], ['fviz_contrib()', '차원별 범주 기여도 시각화']
];
const source = '| 함수 | 기능 |\n| --- | --- |\n' + rows.map(row => '| ' + row.join(' | ') + ' |').join('\n')
    + '\n\n일반 인라인: \\(\\beta = .792\\)\n\n이중 이스케이프: \\\\(\\\\beta = .792\\\\)'
    + '\n\n괄호 안 수식: (\\(\\beta = .792\\))\n\n통계 유의성: \\(*p<.05, **p<.01, ***p<.001\\)'
    + '\n\n합계: \\(\\sum \\beta_i^2\\)\n\n분수: \\(\\text{AVE}=\\frac{2.7069}{4}=0.677\\)'
    + '\n\n코드와 수식: `result$points` 다음 값은 $x_i$이다.\n\n**굵게** (Self-Efficacy), (A/B testing), (→ 동기 부여)'
    + '\n\n$$\n\\begin{aligned}\na &= b \\\\\nc &= d\n\\end{aligned}\n$$';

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
            else if (url.href.includes('mathjax')) file = path.join(root, 'vendor/mathjax/tex-mml-svg.min.js');
            else if (url.hostname === 'unpkg.com' && url.pathname.includes('lucide')) return route.fulfill({ contentType: 'text/javascript', body: 'window.lucide={createIcons(){}};' });
            else return route.abort();
            if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: '' });
            return route.fulfill({ path: file, contentType: ({ '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png' })[path.extname(file)] || 'application/octet-stream' });
        });
        const page = await context.newPage(), errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto('http://table-bold.test/index.html', { waitUntil: 'load' });
        await page.waitForFunction(() => window.testAppReady && window.InDbStorage?.getDatabase());

        await page.evaluate(() => { updateContent('Math preview'); if (!isEditMode) toggleMode('edit'); openImg2MathPopup(); });
        const latex = String.raw`\mathrm{BIC}=-2\ln(L)+k\ln(N)`;
        await page.fill('#img2math-result',latex);
        await page.evaluate(() => renderImg2MathPreview());
        await page.click('#img2math-render mjx-container');
        const dialog = page.locator('#img2math-preview-dialog');
        assert.ok(await dialog.evaluate(d => d.open));
        await page.click('[data-math-preview-view="source"]');
        assert.equal(await page.inputValue('#img2math-preview-source'), latex);
        assert.ok(await page.locator('#img2math-preview-content').isHidden());
        await page.fill('#img2math-preview-source',String.raw`\frac{a}{b}`);
        assert.equal(await page.inputValue('#img2math-result'),String.raw`\frac{a}{b}`);
        await page.click('[data-math-preview-view="both"]');
        assert.ok(await page.locator('#img2math-preview-content').isVisible());
        assert.ok(await page.locator('#img2math-preview-source').isVisible());
        await page.waitForSelector('#img2math-preview-content mjx-container');
        assert.equal(await dialog.getAttribute('data-layout'),'vertical');
        const stackedRender=await page.locator('#img2math-preview-content').boundingBox(), stackedCode=await page.locator('#img2math-preview-source').boundingBox();
        assert.ok(stackedCode.y > stackedRender.y+stackedRender.height);
        await page.locator('#img2math-preview-divider').focus();
        await page.keyboard.press('ArrowUp');
        assert.ok((await page.locator('#img2math-preview-content').boundingBox()).height < stackedRender.height);
        const matrix = String.raw`\text{Probability Matrix} = \begin{pmatrix}P(P_1|Data_1)&P(P_2|Data_1)&\cdots&P(P_K|Data_1)\\ P(P_1|Data_2)&P(P_2|Data_2)&\cdots&P(P_K|Data_2)\\ \vdots&\vdots&\ddots&\vdots\\ P(P_1|Data_N)&P(P_2|Data_N)&\cdots&P(P_K|Data_N)\end{pmatrix}`;
        await page.fill('#img2math-preview-source',matrix);
        await page.evaluate(() => renderImg2MathPreview());
        await page.screenshot({path:path.join(output,'stacked-matrix.png')});
        await page.click('[data-math-preview-layout="horizontal"]');
        let divider=await page.locator('#img2math-preview-divider').boundingBox();
        const renderBefore=await page.locator('#img2math-preview-content').boundingBox();
        await page.mouse.move(divider.x+4,divider.y+20);await page.mouse.down();
        await page.mouse.move(divider.x+115,divider.y+20,{steps:5});await page.mouse.up();
        const renderAfter=await page.locator('#img2math-preview-content').boundingBox();
        assert.ok(renderAfter.width > renderBefore.width+80);
        await page.waitForFunction(() => {
            const p=document.getElementById('img2math-preview-content').getBoundingClientRect();
            const s=document.querySelector('#img2math-render mjx-container > svg').getBoundingClientRect();
            return s.right<=p.right+1;
        }, null, {timeout:3000}).catch(async error => { console.log(await page.evaluate(()=>({p:document.getElementById('img2math-preview-content').getBoundingClientRect().toJSON(),s:document.querySelector('#img2math-render svg').getBoundingClientRect().toJSON(),font:document.getElementById('img2math-render').style.fontSize}))); throw error; });
        await page.screenshot({path:path.join(output,'horizontal-matrix.png')});

        const before = await dialog.boundingBox(), handle = await page.locator('#img2math-preview-resize').boundingBox();
        await page.mouse.move(handle.x+8,handle.y+8); await page.mouse.down();
        await page.mouse.move(handle.x-170,handle.y-110,{steps:8}); await page.mouse.up();
        const after = await dialog.boundingBox();
        assert.ok(after.width < before.width-100 && after.height < before.height-50, JSON.stringify({before,after}));
        await page.screenshot({path:path.join(output,'both-resized.png')});
        await page.click('[data-math-preview-layout="vertical"]');
        await page.click('[data-math-preview-view="render"]');
        assert.ok(await page.locator('#img2math-preview-source').isHidden());
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => document.querySelector('.img2math-result-card #img2math-render'));
        const buttons = ['#img2math-insert','#img2math-replace','#img2math-insert-image'];
        const sameRow = async () => {
            await page.locator(buttons[0]).scrollIntoViewIfNeeded();
            const boxes=await Promise.all(buttons.map(id=>page.locator(id).boundingBox()));
            assert.ok(boxes.every(b=>Math.abs(b.y-boxes[0].y)<2), JSON.stringify(boxes));
            assert.ok(boxes[2].x+boxes[2].width<= (await page.viewportSize()).width);
        };
        await sameRow();
        await page.screenshot({path:path.join(output,'bottom-row.png')});
        await page.setViewportSize({width:390,height:844});
        await sameRow();
        await page.click('#img2math-render');
        await page.click('[data-math-preview-view="both"]');
        for (const name of ['render','source','both']) {
            const r=await page.locator('[data-math-preview-view="'+name+'"]').boundingBox();
            assert.ok(r.x>=0 && r.x+r.width<=390);
        }
        await page.screenshot({path:path.join(output,'mobile-both.png')});
        await page.click('#img2math-preview-close');
        await page.waitForFunction(() => document.querySelector('.img2math-result-card #img2math-render'));
        await page.locator('#img2math-render').focus();
        await page.keyboard.press('Enter');
        assert.ok(await dialog.evaluate(d=>d.open));
        console.log('PASS stacked default, vertical keyboard divider, horizontal pointer divider, full matrix visibility, resize, modes/mobile/bottom-row regression');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
