const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = path.resolve(__dirname, '../mdpro');
const code = "xychart-beta\n title \"잠재 프로파일별 주요 변수 평균 비교\"\n x-axis [P1, P2, P3]\n y-axis \"평균 점수\" 0 --> 5\n line \"변수 A\" [4.2, 1.5, 3.0]\n line \"변수 B\" [2.1, 1.8, 3.5]\n line \"변수 C\" [3.8, 1.2, 2.5]\n bar \"변수 A\" [4.2, 1.5, 3.0]\n bar \"변수 B\" [2.1, 1.8, 3.5]\n bar \"변수 C\" [3.8, 1.2, 2.5]\n%% legend [\"변수 A\", \"변수 B\", \"변수 C\"]\n%% points true\n%% bar-labels true\n%% bars grouped";
(async () => {
    const server = http.createServer((req, res) => {
        const file = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname.replace(/^\/$/, '/index.html'));
        if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
        fs.readFile(file, (error, bytes) => { res.writeHead(error ? 404 : 200, { 'Content-Type': ({ '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' })[path.extname(file)] || 'application/octet-stream' }); res.end(error ? '' : bytes); });
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const browser = await chromium.launch({ channel: 'chrome', headless: true });
    try {
        const page = await browser.newPage({ viewport: { width: 1500, height: 1050 } });
        await page.context().route('**/marked/marked.min.js', route => route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(root, 'vendor/marked/marked.umd.js')) }));
        await page.context().route('**/dist/mermaid.min.js', route => route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.resolve(root, '../../check/pv-mermaid-proof/mermaid.min.js')) }));
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.waitForFunction(() => window.MermaidTRT && window.MermaidExtensions);
        // Use the actual main renderer, isolated from document startup updates.
        await page.evaluate(async code => {
            const host = document.createElement('div'); host.id = 'extension-test'; document.body.append(host);
            host.style.cssText = 'position:relative;background:white;color:black;width:1000px;z-index:999999';
            host.innerHTML = '<pre><code class="language-mermaid"></code></pre>';
            host.querySelector('code').textContent = code;
            await MermaidTRT.renderIn(host);
        }, code);
        const host = page.locator('#extension-test'), rows = host.locator('[data-mdpro-series]');
        await host.scrollIntoViewIfNeeded();
        const verify = async () => {
            assert.equal(await host.locator('[data-mdpro-points] circle').count(), 9);
            assert.deepEqual(await host.locator('.bar-plot-3 text').allTextContents(), ['4.2','1.5','3.0']);
            assert.deepEqual(await host.locator('.bar-plot-4 text').allTextContents(), ['2.1','1.8','3.5']);
            assert.deepEqual(await host.locator('.bar-plot-5 text').allTextContents(), ['3.8','1.2','2.5']);
            assert.ok(await host.evaluate(host => {
                const rects = [3,4,5].map(i => host.querySelector('.bar-plot-' + i + ' rect').getBBox());
                return rects[0].x + rects[0].width < rects[1].x && rects[1].x + rects[1].width < rects[2].x;
            }));
        };
        await verify();
        assert.deepEqual(await page.evaluate(code => MermaidAppearanceCustom2.parse(code).series.map(s => s.values), code), [[4.2,1.5,3],[2.1,1.8,3.5],[3.8,1.2,2.5]]);
        await host.evaluate(host => { MermaidExtensions.enhance(host, host.querySelector('.trt-mermaid-wrapper').dataset.mermaidOriginalSource); });
        await verify();
        assert.equal(await rows.count(), 3);
        assert.equal(await host.locator('.trt-mermaid-error').count(), 0);
        await rows.first().dispatchEvent('click');
        assert.equal(await rows.first().getAttribute('aria-pressed'), 'false');
        assert.equal(await host.locator('.line-plot-0').evaluate(el => el.style.opacity), '0.15');
        assert.equal(await host.locator('.bar-plot-3').evaluate(el => el.style.opacity), '0.15');
        await rows.first().dispatchEvent('keydown', { key: 'Enter' });
        assert.equal(await rows.first().getAttribute('aria-pressed'), 'true');
        const portable = await page.evaluate(code => MermaidExtensions.prepare(code).portable, code);
        // Raw Mermaid, without the extension, must parse and render the portable text.
        assert.ok(await page.evaluate(async portable => { const result = await mermaid.render('external-basic', portable); return result.svg.includes('bar-plot-5') && !result.svg.includes('data-mdpro-points') && !result.svg.includes('data-mdpro-legend'); }, portable));
        await host.locator('.trt-mermaid-wrapper').evaluate(async w => { await MermaidTRT.setBlockTheme(w, 'dark'); });
        assert.equal(await rows.count(), 3);
        await verify();
        await rows.nth(1).dispatchEvent('click'); assert.equal(await rows.nth(1).getAttribute('aria-pressed'), 'false');
        await rows.nth(1).dispatchEvent('keydown', { key: 'Enter' });
        const png = await host.locator('.trt-mermaid-wrapper').evaluate(async w => { const r = await MermaidTRT.exportWrapperImage(w, 'png'); return { width: r.width, height: r.height }; });
        assert.ok(png.width > 0 && png.height > 0);
        const out = path.resolve(root, '../artifacts/mermaid-xy-combo-20261207'); fs.mkdirSync(out, { recursive: true });
        await host.screenshot({ path: path.join(out, 'combo.png') });
        console.log('PASS main renderer, 3 legends, click/keyboard, raw Mermaid fallback, theme rebind, PNG', png);
        const pv = await page.evaluate(async ({ code, library }) => {
            previewPopupWindow = window.open('', 'extension-pv');
            const doc = previewPopupWindow.document;
            doc.open(); doc.write('<!doctype html><html><head></head><body></body></html>'); doc.close();
            doc.body.innerHTML = '<div id="pv-test"><pre><code class="language-mermaid"></code></pre></div>';
            doc.querySelector('code').textContent = code;
            const script = doc.createElement('script'); script.textContent = library; doc.head.append(script);
            previewPopupWindow.__mdvMermaidReady = true;
            await renderMermaidInPreviewPopup(doc.querySelector('#pv-test'));
            return { legend: doc.querySelectorAll('[data-mdpro-series]').length, error: doc.querySelectorAll('.trt-mermaid-error').length, points: doc.querySelectorAll('[data-mdpro-points] circle').length, labels: Array.from(doc.querySelectorAll('.bar-plot-4 text')).map(n => n.textContent) };
        }, { code, library: fs.readFileSync(path.resolve(root, '../../check/pv-mermaid-proof/mermaid.min.js'), 'utf8') });
        assert.deepEqual(pv, { legend: 3, error: 0, points: 9, labels: ['2.1','1.8','3.5'] });
        console.log('PASS PV popup renderer', pv);
        const instructions = await page.evaluate(async code => {
            const original = window.AIChatBridge, captured = [];
            window.AIChatBridge = { complete: async request => { captured.push(request.systemInstruction); return { text: code }; } };
            const replies = []; const target = { closed: false, postMessage(value) { replies.push(value); } };
            try {
                await analyzeImageToMermaidForEditor({ requestId:'chart-generate', referenceText:'세 변수의 선과 막대, 점과 숫자', selection:{ provider:'ollama', model:'fixture' } }, target);
                await analyzeImageToMermaidForEditor({ requestId:'chart-edit', mode:'edit', sourceCode:code, prompt:'점과 숫자를 유지해줘', selection:{ provider:'ollama', model:'fixture' } }, target);
                if (captured.length !== 2) throw new Error(JSON.stringify(replies));
                return captured;
            } finally { window.AIChatBridge = original; }
        }, code);
        assert.equal(instructions.length, 2);
        for (const instruction of instructions) { assert.match(instruction, /showDataLabel/); assert.match(instruction, /%% bar-labels true/); assert.match(instruction, /%% points true/); }
        console.log('PASS actual JENA ME generation/revision bridge includes fetched skill (provider stubbed)');
        await page.goto('http://127.0.0.1:' + server.address().port + '/js/mermaid/mermaid-editor/index.html');
        await page.waitForFunction(() => window.MermaidExtensions && typeof render === 'function');
        await page.evaluate(async code => { editor.value = code; await render(); }, code);
        assert.equal(await page.locator('[data-mdpro-series]').count(), 3);
        assert.equal(await page.locator('[data-mdpro-points] circle').count(), 9);
        assert.deepEqual(await page.locator('.bar-plot-4 text').allTextContents(), ['2.1','1.8','3.5']);
        await page.evaluate(async () => { editor.value = EXAMPLE_LIBRARY['xychart-combo']; await render(); });
        assert.equal(await page.locator('[data-mdpro-points] circle').count(), 9);
        console.log('PASS standalone editor combo and template');
        for (const source of [
            'xychart-beta horizontal\nx-axis [A,B,C]\ny-axis 0 --> 5\nline [4,2,3]\nbar [2,0,4]\n%% points true\n%% bar-labels true\n%% bars grouped',
            'xychart-beta\nx-axis [A]\ny-axis 0 --> 5\nline [3]\nbar [0]\n%% points true\n%% bar-labels true'
        ]) {
            await page.evaluate(async source => { editor.value = source; await render(); }, source);
            assert.equal(await page.locator('[data-mdpro-points] circle').count(), source.includes('[A]') ? 1 : 3);
            assert.deepEqual(await page.locator('.bar-plot-1 text').allTextContents(), source.includes('[A]') ? ['0'] : ['2','0','4']);
        }
        console.log('PASS horizontal, zero bar labels, one-point line');
    } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
