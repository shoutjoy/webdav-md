const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../mdpro');
const output = path.resolve(__dirname, '../artifacts/jena-math-preview-geometry-20261207');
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


        await page.evaluate(() => { updateContent('Formula'); if(!isEditMode) toggleMode('edit'); openImg2MathPopup(); });
        await page.fill('#img2math-result',String.raw`\text{Probability Matrix}=\begin{pmatrix}P(P_1|Data_1)&P(P_2|Data_1)&\cdots&P(P_K|Data_1)\\ P(P_1|Data_2)&P(P_2|Data_2)&\cdots&P(P_K|Data_2)\\ \vdots&\vdots&\ddots&\vdots\\ P(P_1|Data_N)&P(P_2|Data_N)&\cdots&P(P_K|Data_N)\end{pmatrix}`);
        await page.evaluate(() => renderImg2MathPreview());
        await page.click('#img2math-render');
        const dialog=page.locator('#img2math-preview-dialog');
        let rect=await dialog.boundingBox();
        assert.equal(Math.round(rect.width),700); assert.equal(Math.round(rect.height),340);
        await page.waitForFunction(()=>{
            const p=document.getElementById('img2math-preview-content').getBoundingClientRect();
            const svg=document.querySelector('#img2math-render svg')?.getBoundingClientRect();
            return svg && svg.left>=p.left && svg.right<=p.right+1 && svg.top>=p.top && svg.bottom<=p.bottom+1;
        });
        await page.screenshot({path:path.join(output,'default-whole-matrix.png')});
        const title=await page.locator('#img2math-preview-title').boundingBox();
        await page.mouse.move(title.x+20,title.y+10);await page.mouse.down();
        await page.mouse.move(title.x+100,title.y+50,{steps:5});await page.mouse.up();
        let moved=await dialog.boundingBox();
        assert.ok(moved.x>rect.x+60 && moved.y>rect.y+20);
        for(const dir of ['n','s','e','w','ne','nw','sw','se']){
            const before=await dialog.boundingBox();
            const h=await page.locator('[data-math-preview-resize="'+dir+'"]').boundingBox();
            const x=h.x+h.width/2, y=h.y+h.height/2;
            const dx=dir.includes('e')?12:dir.includes('w')?-12:0;
            const dy=dir.includes('s')?12:dir.includes('n')?-12:0;
            await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:3});await page.mouse.up();
            const after=await dialog.boundingBox();
            if(dx)assert.ok(after.width>before.width+8,dir+JSON.stringify({before,after}));
            if(dy)assert.ok(after.height>before.height+8,dir+JSON.stringify({before,after}));
        }
        await page.screenshot({path:path.join(output,'moved-resized.png')});
        await page.keyboard.press('Escape');
        await page.setViewportSize({width:390,height:844});
        await page.click('#img2math-render');
        const mobile=await dialog.boundingBox();assert.ok(mobile.x>=0&&mobile.x+mobile.width<=390);
        console.log('PASS 700x340 default, whole matrix bounds, header drag, all eight resize directions, mobile reopen constraints');
    }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
