const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = path.resolve(process.cwd(), 'mdpro'), output = path.resolve(root, '../artifacts/mermaid-code-view-20261207');
const code = 'xychart-beta\n title "Monthly Revenue"\n x-axis [Jan, Feb, Mar, Apr, May, Jun]\n y-axis "Revenue (USD)" 0 --> 10000\n bar [5000, 6200, 7800, 5500, 8900, 9200]\n line [5000, 6200, 7800, 5500, 8900, 9200]';
(async () => {
    const server = http.createServer((req, res) => {
        const file = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname.replace(/^\/$/, '/index.html'));
        if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
        fs.readFile(file, (error, bytes) => { res.writeHead(error ? 404 : 200, { 'Content-Type': ({ '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.wasm': 'application/wasm' })[path.extname(file)] || 'application/octet-stream' }); res.end(error ? '' : bytes); });
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const browser = await chromium.launch({ channel: 'chrome', headless: true });
    fs.mkdirSync(output, { recursive: true });
    try {
        const page = await browser.newPage({ viewport: { width: 1500, height: 1050 } });
        page.on('pageerror', e => console.log('PAGE ERROR', e.message));
        await page.addInitScript(() => {
            localStorage.setItem('md_viewer_mermaid_display_mode', 'fixed'); localStorage.setItem('md_viewer_indb_enabled', 'true');
            const p = Object.getOwnPropertyDescriptor(window, 'onload'); Object.defineProperty(window, 'onload', { configurable: true, get() { return p.get.call(window); }, set(fn) { p.set.call(window, async function (e) { try { await fn.call(this, e); } finally { window.testAppReady = true; } }); } });
        });
        await page.route('**/marked/marked.min.js', route => route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(root, 'vendor/marked/marked.umd.js')) }));
        await page.route('**/dist/mermaid.min.js', route => route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(process.env.MERMAID_TEST_SCRIPT || path.resolve(root, '../../check/pv-mermaid-proof/mermaid.min.js')) }));
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.waitForFunction(() => window.testAppReady && window.MermaidAppearanceCustom2 && window.InDbStorage?.getDatabase());

        const source = 'flowchart LR\n A["<b>코드 원문</b>"] --> B[끝]\n%% 원본 주석';
        await page.evaluate(source => { updateContent('```mermaid\n' + source + '\n```\n\n```mermaid\nflowchart LR\nC-->D\n```'); if (isEditMode) toggleMode('view'); }, source);
        const wrapper = page.locator('#viewer .trt-mermaid-wrapper').first();
        await wrapper.locator('svg').waitFor();
        const toggle = wrapper.locator('.trt-mermaid-code-toggle');
        const panel = wrapper.locator('.trt-mermaid-code-panel');
        assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
        assert.equal(await panel.isVisible(), false);
        assert.equal(await toggle.evaluate(e => e.previousElementSibling.classList.contains('trt-mermaid-theme-toggle')), true);
        await toggle.click();
        assert.equal(await panel.locator('code').textContent(), source);
        assert.equal(await panel.locator('b').count(), 0);
        assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
        assert.equal(await page.locator('#viewer .trt-mermaid-code-panel').nth(1).isVisible(), false);
        await wrapper.locator('.trt-mermaid-theme-toggle').click();
        await page.waitForFunction(() => document.querySelector('#viewer .trt-mermaid-wrapper').getAttribute('data-mermaid-theme') === 'dark');
        assert.equal(await panel.isVisible(), true);
        await panel.locator('pre').focus(); await page.keyboard.press('Escape');
        assert.equal(await panel.isVisible(), false);
        assert.equal(await toggle.evaluate(e => e === document.activeElement), true);
        await toggle.click(); await toggle.click();
        assert.equal(await panel.isVisible(), false);
        await page.setViewportSize({width:390,height:844}); await toggle.click();
        for (const b of await wrapper.locator('.trt-mermaid-fixed-controls > button').all()) {
            const r = await b.boundingBox(); assert.ok(r && r.width > 0 && r.x >= 0 && r.x + r.width <= 390, 'mobile control reachable');
        }
        await page.waitForTimeout(500);
        assert.equal(await panel.locator('code').textContent(), source);
        assert.equal(await page.locator('#viewer .trt-mermaid-wrapper').count(), 2);
        await wrapper.screenshot({path:path.join(output,'mobile.png')});
        await page.setViewportSize({width:1500,height:1050});
        await wrapper.screenshot({path:path.join(output,'desktop.png')});
        console.log('PASS: real Chrome toggle, source, safe text, isolation, theme, Escape, focus, mobile controls');
    } finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
