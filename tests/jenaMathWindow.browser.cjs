const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../mdpro');
const output = path.resolve(__dirname, '../artifacts/jena-math-20261207');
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
        await page.evaluate(() => {
            updateContent('Selected formula: \\frac{a}{b}');
            if (!isEditMode) toggleMode('edit');
            editorTextarea.setSelectionRange(18, editorTextarea.value.length);
            openImg2MathPopup();
        });
        await page.click('#img2math-import-result');
        assert.equal(await page.inputValue('#img2math-result'), '\\frac{a}{b}');
        await page.waitForSelector('#img2math-render mjx-container');
        await page.fill('#img2math-result', String.raw`P = \begin{pmatrix} P(P_1|Data_1)&P(P_2|Data_1)&\cdots&P(P_K|Data_1)\\ P(P_1|Data_2)&P(P_2|Data_2)&\cdots&P(P_K|Data_2)\\ \vdots&\vdots&\ddots&\vdots\\ P(P_1|Data_N)&P(P_2|Data_N)&\cdots&P(P_K|Data_N)\end{pmatrix}`);
        await page.evaluate(() => renderImg2MathPreview());
        assert.equal(await page.locator('#img2math-render [data-mjx-error]').count(), 0);
        const matrix = await page.inputValue('#img2math-result');
        await page.click('#img2math-preview-open');
        assert.equal(await page.locator('#img2math-preview-dialog').evaluate(d => d.open), true);
        await page.waitForSelector('#img2math-preview-content mjx-container');
        await page.screenshot({path:path.join(output,'formula-window.png')});
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => !document.getElementById('img2math-preview-dialog').open && document.querySelector('.img2math-result-card #img2math-render'));
        assert.equal(await page.locator('#img2math-popup').evaluate(d => d.classList.contains('hidden')), false);
        await page.click('#img2math-dock');
        const geometry = await page.evaluate(() => ({doc:document.getElementById('content-viewport').getBoundingClientRect().right, dock:document.querySelector('#img2math-popup .img2math-dialog').getBoundingClientRect().left}));
        assert.ok(geometry.doc <= geometry.dock + 2, JSON.stringify(geometry));
        await page.screenshot({path:path.join(output,'dock.png')});
        await page.click('#img2math-fullscreen');
        assert.ok(await page.locator('#img2math-popup .img2math-dialog').evaluate(d => d.getBoundingClientRect().width >= innerWidth - 2));
        await page.click('#img2math-fullscreen');
        assert.equal(await page.inputValue('#img2math-result'), matrix);
        await page.setViewportSize({width:390,height:844});
        await page.click('#img2math-dock');
        for (const id of ['img2math-dock','img2math-fullscreen','img2math-import-result','img2math-preview-open','img2math-insert','img2math-insert-image']) {
            await page.locator('#'+id).scrollIntoViewIfNeeded();
            const r=await page.locator('#'+id).boundingBox();
            assert.ok(r.x >= 0 && r.x+r.width <= 391, id+JSON.stringify(r));
        }
        await page.screenshot({path:path.join(output,'mobile.png')});
        await page.evaluate(() => closeImg2MathPopup());
        assert.equal(await page.locator('body').evaluate(d=>d.classList.contains('img2math-docked')),false);
        console.log('PASS import, MathJax, formula dialog/Escape, document split, fullscreen/restore, 390px controls, close cleanup');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
