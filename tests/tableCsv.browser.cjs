const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve(__dirname, '../mdpro');
const output = path.resolve(__dirname, '../artifacts/table-copy-20261207');

(async () => {
    fs.mkdirSync(output, { recursive: true });
    const server = http.createServer((req, res) => {
        const file = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname.replace(/^\/$/, '/index.html'));
        if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
        const mime = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
        fs.readFile(file, (err, bytes) => {
            res.writeHead(err ? 404 : 200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
            res.end(err ? '' : bytes);
        });
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    let browser;
    try {
        browser = await chromium.launch({ channel: 'chrome', headless: true });
        const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
        page.setDefaultTimeout(10000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const initApp = () => {
            localStorage.setItem('md_viewer_indb_enabled', 'true');
            const property = Object.getOwnPropertyDescriptor(window, 'onload');
            Object.defineProperty(window, 'onload', {
                configurable: true,
                get() { return property.get.call(window); },
                set(fn) { property.set.call(window, async function (event) { try { await fn.call(this, event); } finally { window.testAppReady = true; } }); }
            });
        };
        await page.addInitScript(initApp);
        // Keep the real app/parser pipeline; remove network availability from this CSV check.
        await page.route('**/marked/marked.min.js', route => route.fulfill({
            path: path.join(root, 'vendor/marked/marked.umd.js'), contentType: 'text/javascript'
        }));
        await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'load' });
        await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.waitForFunction(() => window.testAppReady && window.InDbStorage?.getDatabase());
        await page.evaluate(() => document.fonts.ready);
        const button = page.locator('.md-table-csv');
        const tables = page.locator('#viewer table');
        async function render(source) {
            await page.evaluate(async source => {
                updateContent(source);
                if (isEditMode) toggleMode('view');
                await renderMarkdown({ force: true });
            }, source);
            await tables.first().waitFor();
            // toggleMode reapplies synchronized scrolling over five layout frames.
            await page.evaluate(() => new Promise(resolve => {
                let frames = 6;
                function settle() { if (--frames) requestAnimationFrame(settle); else resolve(); }
                requestAnimationFrame(settle);
            }));
        }
        async function downloadCsv(index, expectedName) {
            await page.mouse.move(0, 0);
            await tables.nth(index).hover();
            await button.waitFor({ state: 'visible' });
            const pending = page.waitForEvent('download');
            await button.click();
            const download = await pending;
            assert.equal(download.suggestedFilename(), expectedName);
            const saved = path.join(output, expectedName);
            await download.saveAs(saved);
            const bytes = fs.readFileSync(saved);
            assert.equal(bytes.subarray(0, 3).toString('hex'), 'efbbbf');
            return bytes.subarray(3).toString('utf8');
        }
        const snapshot = () => page.evaluate(() => ({
            source: currentMarkdown, editor: editorTextarea.value, html: viewer.innerHTML,
            name: currentFileName, path: currentFilePath,
            start: editorTextarea.selectionStart, end: editorTextarea.selectionEnd
        }));

        await render('# 표 CSV 확인\n\n| 항목 | 값 |\n| --- | --- |\n| **평균** | -12.5 |\n| 표준편차 | 3.2 |\n\n<table><tbody><tr><th rowspan="2">병합</th><th colspan="2">점수</th></tr><tr><td>A</td><td>B</td></tr></tbody></table>');
        await page.evaluate(() => { currentFileName = '한글 보고서.md'; });
        await page.mouse.move(0, 0);
        assert.equal(await button.isVisible(), false);
        await tables.first().hover();
        await button.waitFor({ state: 'visible' }).catch(async error => {
            await page.screenshot({ path: path.join(output, 'failure.png') });
            throw error;
        });
        await page.evaluate(() => editorTextarea.dispatchEvent(new Event('scroll')));
        assert.equal(await button.isVisible(), true, 'Background editor scroll must not dismiss viewer controls');
        await page.screenshot({ path: path.join(output, 'desktop.png') });
        await page.keyboard.press('Escape');
        assert.equal(await button.isVisible(), false);
        const before = await snapshot();
        const copyButton = page.locator('.md-table-copy');
        async function readTableClipboard() {
            return page.evaluate(async () => {
                const items = await navigator.clipboard.read();
                return { html: await (await items[0].getType('text/html')).text(), text: await (await items[0].getType('text/plain')).text() };
            });
        }
        await tables.first().hover();
        await copyButton.click();
        await page.waitForFunction(() => document.querySelector('.md-table-copy').textContent === '복사됨');
        let copied = await readTableClipboard();
        assert.equal(copied.text, '항목\t값\r\n평균\t-12.5\r\n표준편차\t3.2');
        assert.match(copied.html, /<table/);
        assert.match(copied.html, /<(strong|b)>평균<\/(strong|b)>/);
        assert.doesNotMatch(copied.html, /md-table-copy|CSV 저장/);
        assert.deepEqual(await snapshot(), before);
        // Real execCommand clipboard fallback after the async API is denied.
        await page.evaluate(() => {
            window.originalClipboardWrite = navigator.clipboard.write;
            navigator.clipboard.write = async () => { throw new Error('denied'); };
        });
        await tables.nth(1).hover();
        await copyButton.click();
        await page.waitForFunction(() => document.querySelector('.md-table-copy').textContent === '복사됨');
        copied = await readTableClipboard();
        assert.match(copied.html, /rowspan="2"/);
        assert.match(copied.html, /colspan="2"/);
        assert.equal(copied.text, '병합\t점수\t\r\n\tA\tB');
        await page.evaluate(() => { navigator.clipboard.write = window.originalClipboardWrite; });
        assert.deepEqual(await snapshot(), before);
        assert.equal(await downloadCsv(0, '한글 보고서-table-1.csv'), '"항목","값"\r\n"평균","-12.5"\r\n"표준편차","3.2"\r\n');
        assert.equal(await downloadCsv(1, '한글 보고서-table-2.csv'), '"병합","점수",""\r\n"","A","B"\r\n');
        assert.deepEqual(await snapshot(), before);
        assert.equal(await page.locator('#viewer .md-table-csv').count(), 0);
        assert.equal(await page.locator('.md-table-resize-overlay.is-open').count(), 0);
        assert.equal(await page.locator('#btn-copy-view-rich').isVisible(), true);

        await render('<table><tr><th>항목</th><th>값</th><th>빈 칸</th></tr><tr><td>쉼표, 따옴표 "검사"</td><td>첫 줄<br>둘째 줄</td><td></td></tr><tr><td>짧은 행</td></tr></table>');
        assert.equal(await downloadCsv(0, '한글 보고서-table-1.csv'), '"항목","값","빈 칸"\r\n"쉼표, 따옴표 ""검사""","첫 줄\r\n둘째 줄",""\r\n"짧은 행","",""\r\n');
        // rowSpan=0 and excessive positive spans stop at their own row group.
        await render('<table><thead><tr><th>범위</th><th>값</th></tr></thead><tbody><tr><td rowspan="0">그룹</td><td>A</td></tr><tr><td>B</td></tr></tbody><tbody><tr><td rowspan="99">다음</td><td>C</td></tr></tbody><tfoot><tr><td>합계</td><td>3</td></tr></tfoot></table>');
        assert.equal(await downloadCsv(0, '한글 보고서-table-1.csv'), '"범위","값"\r\n"그룹","A"\r\n"","B"\r\n"다음","C"\r\n"합계","3"\r\n');

        // Simulated adapter errors and busy state, separate from real downloads above.
        await page.evaluate(() => {
            window.originalCsvDownload = window.downloadBlobFile;
            window.downloadBlobFile = () => { throw new Error('download denied'); };
        });
        await button.click();
        assert.equal(await button.textContent(), '저장 실패');
        assert.equal(await button.isEnabled(), true);
        await page.evaluate(() => { window.downloadBlobFile = () => new Promise(resolve => { window.finishCsvSave = resolve; }); });
        await button.click();
        assert.equal(await button.isDisabled(), true);
        await page.evaluate(() => { toggleMode('edit'); finishCsvSave(false); });
        await page.waitForFunction(() => !document.querySelector('.md-table-csv').disabled);
        assert.equal(await button.textContent(), '저장 취소');
        assert.equal(await button.isVisible(), false);
        await page.evaluate(() => { window.downloadBlobFile = window.originalCsvDownload; });

        await render('| 새 표 | 값 |\n| --- | --- |\n| 다시 렌더 | 1 |');
        await tables.first().hover();
        await button.focus();
        assert.equal(await button.evaluate(node => node === document.activeElement), true);
        assert.equal(await button.count(), 1);
        await page.evaluate(() => document.documentElement.classList.add('dark'));
        assert.equal(await button.evaluate(node => getComputedStyle(node).backgroundColor), 'rgb(30, 41, 59)');
        await page.screenshot({ path: path.join(output, 'dark.png') });
        await page.evaluate(() => document.documentElement.classList.remove('dark'));
        await page.setViewportSize({ width: 390, height: 844 });
        await tables.first().hover();
        const mobileBounds = await button.boundingBox();
        assert.ok(mobileBounds.x >= 0 && mobileBounds.x + mobileBounds.width <= 390);
        await page.screenshot({ path: path.join(output, 'mobile.png') });
        await page.evaluate(() => window.dispatchEvent(new Event('scroll')));
        assert.equal(await button.isVisible(), false);
        await tables.first().hover();
        await page.emulateMedia({ media: 'print' });
        assert.equal(await button.isVisible(), false);

        // A real touch event in Chrome emulation must expose and download a one-row table.
        const touchPage = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
        touchPage.on('pageerror', error => errors.push(error.message));
        await touchPage.addInitScript(initApp);
        await touchPage.route('**/marked/marked.min.js', route => route.fulfill({ path: path.join(root, 'vendor/marked/marked.umd.js'), contentType: 'text/javascript' }));
        await touchPage.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'load' });
        await touchPage.waitForFunction(() => window.testAppReady && window.InDbStorage?.getDatabase());
        await touchPage.evaluate(async () => {
            updateContent('<table><tr><td>작은 표</td></tr></table>');
            toggleMode('view');
            await renderMarkdown({ force: true });
            await new Promise(resolve => {
                let frames = 6;
                function settle() { if (--frames) requestAnimationFrame(settle); else resolve(); }
                requestAnimationFrame(settle);
            });
        });
        await touchPage.locator('#viewer td').tap();
        const touchButton = touchPage.locator('.md-table-csv');
        assert.equal(await touchButton.isVisible(), true);
        assert.ok((await touchButton.boundingBox()).height >= 44);
        const touchDownload = touchPage.waitForEvent('download');
        await touchButton.tap();
        await (await touchDownload).saveAs(path.join(output, 'touch-single-row.csv'));
        assert.equal(fs.readFileSync(path.join(output, 'touch-single-row.csv'), 'utf8'), '\uFEFF"작은 표"\r\n');
        await touchPage.screenshot({ path: path.join(output, 'touch.png') });
        assert.deepEqual(errors, []);
        const result = {
            browser: browser.version(), parser: 'local vendor Marked at CDN URL (test only)',
            actualCsvDownloads: true, bomKoreanCrLfEscapingAndMultiline: true,
            mergedRaggedAndRowGroups: true, sourceDomFilenamePathSelectionPreserved: true,
            existingViewCopyVisible: true, noResizeOverlayFromCsvClick: true,
            actualHtmlTsvClipboardAndFallback: true, mergedCellsAndBoldCopied: true,
            simulatedErrorCancelAndBusy: true, modeRerenderEscScroll: true,
            desktopMobileDarkFocus: true, touchSingleRow44pxDownload: true,
            printControlsHidden: true, pageErrors: errors
        };
        fs.writeFileSync(path.join(output, 'result.json'), JSON.stringify(result, null, 2));
        console.log(result);
    } finally {
        if (browser) await browser.close();
        await new Promise(resolve => server.close(resolve));
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
