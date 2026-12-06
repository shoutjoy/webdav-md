const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../mdpro');
const output = path.resolve(__dirname, '../artifacts/jena-math-edit-20261207');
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
        page.on('pageerror', error => { errors.push(error.message); console.log('PAGE ERROR',error.message); });
        await page.goto('http://table-bold.test/index.html', { waitUntil: 'load' });
        await page.waitForFunction(() => window.testAppReady && window.InDbStorage?.getDatabase());

        const matrix = String.raw`\begin{pmatrix}a&b\\ c&d\end{pmatrix}`;
        const fraction = String.raw`\frac{p}{q}`;
        const doc = 'Before $x_1$ middle $x_1$ after.\n\n`$code$` fit$eig\n\n$$\n' + matrix + '\n$$\n\nEnd';
        await page.evaluate(async text => { updateContent(text); if (isEditMode) toggleMode('view'); }, doc);
        await page.waitForFunction(() => document.querySelectorAll('#viewer mjx-container:not(mjx-assistive-mml mjx-container)').length === 3, null, {timeout:5000}).catch(async e => { console.log(await page.evaluate(() => ({html:viewer.innerHTML,raw:editorTextarea.value,errors:typeof MathRender,math:document.querySelectorAll('#viewer mjx-container:not(mjx-assistive-mml mjx-container)').length}))); throw e; });
        await page.waitForFunction(() => viewer.__mathEditDocument === editorTextarea.value);
        await page.locator('#viewer mjx-container:not(mjx-assistive-mml mjx-container)').nth(1).hover();
        await page.mouse.move(10,10);
        assert.ok(await page.locator('#document-math-edit').evaluate(b=>b.hidden), 'hover action hides immediately outside formula');
        await page.locator('#viewer mjx-container:not(mjx-assistive-mml mjx-container)').nth(1).hover();
        await page.click('#document-math-edit');
        await page.waitForSelector('#img2math-result:visible',{timeout:3000}).catch(async e=> { console.log(await page.locator('body').innerText()); throw e; });
        assert.equal(await page.inputValue('#img2math-result'),'x_1');
        await page.fill('#img2math-result','y^2');
        await page.click('#img2math-replace');
        const replaced = doc.replace('middle $x_1$', 'middle $y^2$');
        assert.equal(await page.evaluate(() => editorTextarea.value), replaced);
        await page.waitForFunction(() => document.querySelectorAll('#viewer mjx-container:not(mjx-assistive-mml mjx-container)').length === 3);
        await page.waitForFunction(() => viewer.__mathEditDocument === editorTextarea.value);
        await page.locator('#viewer mjx-container:not(mjx-assistive-mml mjx-container)').last().hover();
        await page.screenshot({path:path.join(output,'hover.png')});
        await page.click('#document-math-edit');
        assert.equal(await page.inputValue('#img2math-result'), matrix);
        await page.fill('#img2math-source-text',fraction);
        await page.click('#img2math-import-source');
        assert.equal(await page.inputValue('#img2math-result'),fraction);
        await page.waitForSelector('#img2math-render mjx-container');
        await page.screenshot({path:path.join(output,'editing.png')});
        await page.click('#img2math-replace');
        await page.waitForFunction(() => document.querySelectorAll('#viewer mjx-container:not(mjx-assistive-mml mjx-container)').length === 3);
        assert.equal(await page.evaluate(() => editorTextarea.value), replaced.replace(matrix, fraction));
        // Stale document must not overwrite another formula.
        await page.waitForFunction(() => viewer.__mathEditDocument === editorTextarea.value);
        await page.locator('#viewer mjx-container:not(mjx-assistive-mml mjx-container)').first().hover();
        await page.click('#document-math-edit');
        await page.evaluate(() => { editorTextarea.value += '\nchanged'; });
        const changed = await page.evaluate(() => editorTextarea.value);
        await page.click('#img2math-replace');
        assert.equal(await page.evaluate(() => editorTextarea.value), changed);
        assert.match(await page.locator('#img2math-status').textContent(), /문서가 변경/);
        assert.ok(await page.locator('#img2math-replace').isDisabled());
        console.log('PASS view hover/edit, duplicate-specific inline replacement, matrix edit, source text transfer, block replacement, stale-source protection');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
