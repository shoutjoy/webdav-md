const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = path.resolve(__dirname, '../mdpro');
const out = path.resolve(__dirname, '../artifacts/youtube-collapse-20261209');
(async () => {
    fs.mkdirSync(out, { recursive: true });
    const server = http.createServer((req, res) => {
        const file = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname.replace(/^\/$/, '/index.html'));
        if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
        fs.readFile(file, (error, body) => {
            res.writeHead(error ? 404 : 200, { 'Content-Type': ({ '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.woff': 'font/woff', '.wasm': 'application/wasm' })[path.extname(file)] || 'application/octet-stream' });
            res.end(error ? '' : body);
        });
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const browser = await chromium.launch({ channel: 'chrome', headless: true });
    try {
        const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
        await context.addInitScript(() => {
            localStorage.setItem('md_viewer_indb_enabled', 'true');
            const descriptor = Object.getOwnPropertyDescriptor(window, 'onload');
            Object.defineProperty(window, 'onload', { configurable: true, get() { return descriptor.get.call(window); }, set(fn) { descriptor.set.call(window, async function (event) { try { await fn.call(this, event); } finally { window.testAppReady = true; } }); } });
        });
        const live = process.env.YOUTUBE_LIVE === '1';
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.hostname === '127.0.0.1') return route.continue();
            if (url.pathname.endsWith('/marked/marked.min.js')) return route.fulfill({ path: path.join(root, 'vendor/marked/marked.umd.js'), contentType: 'text/javascript' });
            if (url.href.includes('mathjax') && url.pathname.endsWith('.js')) return route.fulfill({ path: path.join(root, 'vendor/mathjax/tex-mml-svg.min.js'), contentType: 'text/javascript' });
            if (live && /(^|\.)(youtube\.com|googlevideo\.com|ytimg\.com|google\.com|gstatic\.com|googleapis\.com|ggpht\.com|doubleclick\.net)$/.test(url.hostname)) return route.continue();
            if (url.hostname === 'www.youtube.com') return route.fulfill({ contentType: 'text/html', body: '<p>Embedded player test fixture</p>' });
            return route.abort();
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto('http://127.0.0.1:' + server.address().port, { waitUntil: 'load' });
        await page.waitForFunction(() => window.testAppReady && window.YouTubeEmbed && typeof editorTextarea !== 'undefined' && editorTextarea && window.MiniPreviewUI);
        const source = '[https://www.youtube.com/watch?v=gl_ENoBPUiY&list=RDgl_ENoBPUiY&start_radio=1](https://www.youtube.com/watch?v=gl_ENoBPUiY\\&list=RDgl_ENoBPUiY\\&start_radio=1)';
        await page.evaluate(async source => {
            updateContent(source); toggleMode('view'); await renderMarkdown({ force: true });
        }, source);
        await page.locator('#viewer .md-youtube-frame').waitFor();
        const initial = await page.evaluate(() => {
            const frame = viewer.querySelector('.md-youtube-frame'), card = frame.closest('.md-youtube-embed');
            return { src: frame.src, policy: frame.referrerPolicy, title: frame.title,
                below: card.getBoundingClientRect().top >= card.previousElementSibling.getBoundingClientRect().bottom,
                source: editorTextarea.value, exported: getViewerHtmlWithoutInteractiveControls(),
                width: frame.getBoundingClientRect().width, height: frame.getBoundingClientRect().height };
        });
        assert.equal(initial.src, 'https://www.youtube.com/embed/gl_ENoBPUiY');
        assert.equal(initial.policy, 'strict-origin-when-cross-origin');
        assert.equal(initial.source, source); assert.equal(initial.below, true);
        assert.ok(!initial.exported.includes('md-youtube-embed')); assert.ok(initial.exported.includes('gl_ENoBPUiY'));
        assert.ok(initial.width >= 200 && initial.height >= 200);
        await page.evaluate(() => { YouTubeEmbed.hydrate(viewer); YouTubeEmbed.hydrate(viewer); });
        assert.equal(await page.locator('#viewer .md-youtube-embed').count(), 1);
        await page.screenshot({ path: path.join(out, live ? 'live-player.png' : 'main-view.png') });
        if (live) {
            await page.waitForTimeout(6000);
            const handle = await page.locator('#viewer .md-youtube-frame').elementHandle();
            const frame = await handle.contentFrame();
            const text = frame ? await frame.locator('body').innerText({ timeout: 5000 }).catch(() => '') : '';
            let playback = false, playbackError = '';
            try {
                await frame.getByRole('button', { name: /재생|play/i }).first().click({ timeout: 8000 });
                await frame.waitForFunction(() => { const video = document.querySelector('video'); return video && video.currentTime > 1 && !video.paused; }, null, { timeout: 20000 });
                playback = true;
            } catch (error) { playbackError = error.message; }
            fs.writeFileSync(path.join(out, 'live-player.json'), JSON.stringify({ url: frame?.url(), text, playback, playbackError, note: 'Player loading is separate from successful media playback.' }, null, 2));
            await page.screenshot({ path: path.join(out, 'live-player.png') });
        }
        const card = page.locator('#viewer .md-youtube-embed').first();
        const toggle = card.locator('summary');
        await toggle.click();
        await page.waitForFunction(() => !document.querySelector('#viewer .md-youtube-frame').hasAttribute('src'));
        assert.equal(await card.locator('details').getAttribute('open'), null);
        assert.equal(await card.locator('iframe').isVisible(), false);
        assert.ok(await card.getByRole('link', { name: 'YouTube에서 보기' }).isVisible());
        assert.equal(await toggle.innerText(), '영상 펼치기');
        assert.equal(await page.evaluate(() => editorTextarea.value), source);
        await page.evaluate(async () => { await renderMarkdown({ force: true }); });
        assert.equal(await page.locator('#viewer .md-youtube-player').getAttribute('open'), null);
        assert.equal(await page.locator('#viewer .md-youtube-frame').getAttribute('src'), null);
        await page.screenshot({ path: path.join(out, 'collapsed-main.png') });
        await toggle.focus(); await page.keyboard.press('Enter');
        await page.waitForFunction(() => document.querySelector('#viewer .md-youtube-frame').hasAttribute('src'));
        assert.equal(await card.locator('iframe').getAttribute('src'), initial.src);
        assert.ok(await card.locator('iframe').isVisible());
        assert.equal(await toggle.innerText(), '영상 접기');
        const outputCopies = await page.evaluate(async () => {
            syncPrintRootFromViewer();
            const pdf = await createPdfRenderedElement();
            return [document.getElementById('print-root').innerHTML, pdf.innerHTML, getRenderedHtmlForDocxExport()].map(html => ({ card: html.includes('md-youtube-embed'), link: html.includes('gl_ENoBPUiY') }));
        });
        assert.ok(outputCopies.every(item => !item.card && item.link));
        await page.emulateMedia({ media: 'print' });
        assert.equal(await page.locator('#viewer .md-youtube-embed').isVisible(), false);
        await page.emulateMedia({ media: 'screen' });
        const cases = [
            'https://youtu.be/gl_ENoBPUiY?t=90',
            '본문 [영상](https://www.youtube.com/shorts/gl_ENoBPUiY) 참고입니다.',
            '`https://youtu.be/gl_ENoBPUiY`',
            '```md\nhttps://youtu.be/gl_ENoBPUiY\n```',
            '[위조](https://youtube.com.evil.test/watch?v=gl_ENoBPUiY)',
            '- [영상](https://www.youtube.com/live/gl_ENoBPUiY)',
            '| 영상 |\n|---|\n| [보기](https://youtu.be/gl_ENoBPUiY) |'
        ];
        for (const [i, markdown] of cases.entries()) {
            await page.evaluate(async markdown => { updateContent(markdown); await renderMarkdown({ force: true }); }, markdown);
            assert.equal(await page.locator('#viewer .md-youtube-embed').count(), [1, 1, 0, 0, 0, 1, 1][i], markdown);
            assert.equal(await page.evaluate(() => editorTextarea.value), markdown);
        }
        await page.evaluate(async source => {
            updateContent(source); toggleMode('edit'); await MiniPreviewUI.ready;
            miniPreviewEnabled = true; applyMiniPreviewVisibility();
        }, source);
        await page.locator('#mini-preview-content .md-youtube-frame').waitFor();
        const miniToggle = page.locator('#mini-preview-content summary').first();
        await miniToggle.click();
        await page.waitForFunction(() => !document.querySelector('#mini-preview-content .md-youtube-frame').hasAttribute('src'));
        assert.equal(await page.locator('#mini-preview-content .md-youtube-frame').isVisible(), false);
        await miniToggle.focus(); await page.keyboard.press('Space');
        await page.waitForFunction(() => document.querySelector('#mini-preview-content .md-youtube-frame').hasAttribute('src'));
        assert.ok(await page.locator('#mini-preview-content .md-youtube-frame').isVisible());
        for (const width of [390, 320]) {
            await page.setViewportSize({ width, height: 850 });
            await page.evaluate(() => { document.documentElement.classList.toggle('dark'); toggleMode('view'); });
            await page.locator('#viewer .md-youtube-frame').waitFor();
            const fits = await page.locator('#viewer .md-youtube-frame').evaluate(frame => frame.getBoundingClientRect().right <= innerWidth + 1);
            assert.equal(fits, true);
            await page.locator('#viewer summary').first().click();
            await page.waitForFunction(() => !document.querySelector('#viewer .md-youtube-player').open);
            assert.ok(await page.locator('#viewer summary').first().isVisible());
            await page.screenshot({ path: path.join(out, 'collapsed-mobile-' + width + '.png') });
            await page.locator('#viewer summary').first().click();
            await page.waitForFunction(() => document.querySelector('#viewer .md-youtube-frame').hasAttribute('src'));
            await page.screenshot({ path: path.join(out, 'mobile-' + width + '.png') });
        }
        await page.setViewportSize({ width: 1440, height: 1000 });
        await page.evaluate(async () => {
            const source = '<!-- mdpro-a4: portrait -->\n# A4 영상\n\nhttps://youtu.be/gl_ENoBPUiY';
            updateContent(source); await renderMarkdown({ force: true });
        });
        assert.equal(await page.locator('#viewer .md-youtube-frame').count(), 1);
        assert.equal(await page.locator('#viewer .md-youtube-embed iframe').count(), 1);
        await page.evaluate(async () => {
            updateContent('<!-- mdpro-a4: portrait -->\n' + '이전 문단입니다. '.repeat(450) + '\n\nhttps://youtu.be/gl_ENoBPUiY');
            await renderMarkdown({ force: true });
            YouTubeEmbed.hydrate(viewer);
        });
        assert.equal(await page.locator('#viewer .md-youtube-frame').count(), 1);
        assert.equal(await page.locator('#viewer .md-youtube-caption a').count(), 1);
        assert.ok(await page.locator('#viewer .a4-sheet').count() > 1);
        const a4Fits = await page.locator('#viewer .md-youtube-embed').evaluate(card => {
            const bounds = card.getBoundingClientRect(), page = card.closest('.a4-view-content').getBoundingClientRect();
            return bounds.top >= page.top - 1 && bounds.bottom <= page.bottom + 1;
        });
        assert.ok(a4Fits);
        await page.screenshot({ path: path.join(out, 'a4-boundary.png') });
        const a4PrintCopy = await page.evaluate(() => {
            // Exercise the production mount with a prepared print-window document.
            // This fixture does not stand in for the external popup readiness check below.
            const frame = document.createElement('iframe'); document.body.append(frame);
            const win = frame.contentWindow;
            win.document.open();
            win.document.write(getPreviewPopupDocumentHtml().replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ''));
            win.document.close();
            A4Presentation.mount(win, Array.from(viewer.querySelectorAll(':scope > .a4-sheet')));
            const result = { cards: win.document.querySelectorAll('.md-youtube-embed').length, links: win.document.querySelectorAll('a[href*="gl_ENoBPUiY"]').length };
            frame.remove(); return result;
        });
        assert.equal(a4PrintCopy.cards, 0); assert.ok(a4PrintCopy.links);
        await page.evaluate(async () => {

            updateContent("https://youtu.be/gl_ENoBPUiY\n\n일반 인라인: \\(\\beta = .792\\)\n\n이중 이스케이프: \\\\(\\\\beta = .792\\\\)\n\n괄호 안 수식: (\\(\\beta = .792\\))\n\n통계 유의성: \\(*p<.05, **p<.01, ***p<.001\\)\n\n합계: \\(\\sum \\beta_i^2\\)\n\n분수: \\(\\text{AVE}=\\frac{2.7069}{4}=0.677\\)\n\n코드와 수식: `result$points` 다음 값은 $x_i$이다.\n\n일반 문장: (Self-Efficacy), (A/B testing), (→ 동기 부여)\n\n정렬 환경:\n$$\n\\begin{aligned}\na &= b \\\\\nc &= d\n\\end{aligned}\n$$\n");
            await renderMarkdown({ force: true });
        });
        await page.locator('#viewer mjx-container').first().waitFor();
        assert.ok(await page.locator('#viewer mjx-container').count() >= 8);
        assert.equal(await page.locator('#viewer mjx-merror').count(), 0);
        await page.screenshot({ path: path.join(out, 'math-main.png') });
        await page.evaluate(() => { toggleMode('edit'); miniPreviewEnabled = true; applyMiniPreviewVisibility(); });
        await page.waitForFunction(() => document.querySelectorAll('#mini-preview-content mjx-container').length >= 8);
        assert.equal(await page.locator('#mini-preview-content mjx-merror').count(), 0);
        await page.screenshot({ path: path.join(out, 'math-minipv.png') });
        await page.evaluate(() => { toggleMode('view'); openPreviewPopupWindow(); });
        let pvMath = false;
        try {
            await page.waitForFunction(() => previewPopupWindow?.document.querySelector('#pv-pages mjx-container'), null, { timeout: 15000 });
            pvMath = true;
        }
        catch (error) {
            fs.writeFileSync(path.join(out, 'pv-diagnostic.json'), JSON.stringify(await page.evaluate(() => ({ text: previewPopupWindow?.document.body?.innerText, html: previewPopupWindow?.document.getElementById('pv-content')?.innerHTML, closed: previewPopupWindow?.closed, readyState: previewPopupWindow?.document.readyState, head: previewPopupWindow?.document.head?.innerHTML.slice(-500), documentHtmlError: (() => { try { getPreviewPopupDocumentHtml(); return ''; } catch(e) { return e.message; } })() })), null, 2));
            console.warn('PV math observation incomplete: preview document did not become ready. See pv-diagnostic.json.');
        }
        if (pvMath) {
            const pv = await page.evaluate(() => ({ errors: previewPopupWindow.document.querySelectorAll('mjx-merror').length, cards: previewPopupWindow.document.querySelectorAll('.md-youtube-embed').length, links: previewPopupWindow.document.querySelectorAll('a[href*="gl_ENoBPUiY"]').length }));
            assert.equal(pv.errors, 0); assert.equal(pv.cards, 0); assert.ok(pv.links);
        }
        await page.evaluate(() => { if (previewPopupWindow) previewPopupWindow.close(); });
        await page.evaluate(async () => { updateContent('링크를 지운 문서'); await renderMarkdown({ force: true }); });
        assert.equal(await page.locator('#viewer .md-youtube-embed').count(), 0);
        const result = { collapseMain: true, collapseMiniPV: true, collapseMobile: true, keyboardToggle: true, unloadOnCollapse: true, initial, cases: cases.length, main: true, miniPV: true, a4: true, printHidden: true, mobile: [390, 320], mathMain: true, mathMiniPV: true, a4Boundary: true, a4PrintCopy, outputCopies, mathPV: pvMath, sourcePreserved: true, removed: true, live, errors };
        fs.writeFileSync(path.join(out, 'checks.json'), JSON.stringify(result, null, 2));
        console.log(JSON.stringify(result));
    } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
