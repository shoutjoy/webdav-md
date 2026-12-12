const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve(__dirname, '../mdpro');
const output = path.resolve(__dirname, '../artifacts/webdav-save-20261212');
(async () => {
    fs.mkdirSync(output, { recursive: true });
    const server = http.createServer((req, res) => {
        const pathname = new URL(req.url, 'http://localhost').pathname;
        if (pathname === '/host') return res.end('<iframe id="editor" src="/index.html?webdav=1" style="width:100%;height:95vh"></iframe>');
        const file = path.resolve(root, '.' + pathname);
        if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
        fs.readFile(file, (error, bytes) => {
            res.writeHead(error ? 404 : 200, { 'Content-Type': { '.js':'text/javascript', '.html':'text/html', '.css':'text/css', '.svg':'image/svg+xml', '.mjs':'text/javascript', '.wasm':'application/wasm' }[path.extname(file)] || 'application/octet-stream' });
            res.end(error ? '' : bytes);
        });
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    let browser;
    try {
        browser = await chromium.launch({ channel: 'chrome', headless: true });
        const results = [];
        for (const pickerAvailable of [false, true]) {
            const page = await browser.newPage({ viewport: { width:1440, height:950 } });
            page.on('pageerror', error => console.error('pageerror:', error.message));
            page.on('console', message => { if (message.type() === 'error') console.error('browser:', message.text()); });
            await page.addInitScript(available => {
                localStorage.setItem('md_viewer_indb_enabled', 'true');
                window.showSaveFilePicker = available ? () => { throw Error('Local picker must not run for WebDAV'); } : undefined;
            }, pickerAvailable);
            await page.route('**/marked/marked.min.js', route => route.fulfill({ path:path.join(root,'vendor/marked/marked.umd.js'), contentType:'text/javascript' }));
            await page.goto(`http://127.0.0.1:${server.address().port}/host`);
            const frame = page.frames().find(f => f.url().includes('webdav=1'));
            await frame.waitForFunction(() => window.__mdproAppInitialized === true);
            await page.evaluate(() => {
                window.requests = []; window.failSave = false; window.writes = [];
                window.addEventListener('message', event => {
                    if (event.source !== document.querySelector('iframe').contentWindow || event.origin !== location.origin) return;
                    const data = event.data; window.requests.push(data);
                    if (/^webdav-save-document(?:-and-close)?$/.test(data.type)) {
                        if (!window.failSave) window.writes.push({ path:data.path, content:data.content });
                        event.source.postMessage({ ...data, type:'webdav-document-save-result', ok:!window.failSave, error:window.failSave ? 'offline' : undefined }, location.origin);
                        if (!window.failSave) event.source.postMessage({ type:'webdav-document-saved', path:data.path, content:data.content }, location.origin);
                    }
                });
            });
            await frame.addScriptTag({ url:`http://127.0.0.1:${server.address().port}/js/webdav-host-bridge.js` });
            await page.evaluate(() => document.querySelector('iframe').contentWindow.postMessage({ type:'webdav-open-document', path:'/한글/원본.md', fileName:'원본.md', content:'# 원본\n본문' }, location.origin));
            await frame.waitForFunction(() => window.__webdavHostDocument?.path === '/한글/원본.md');
            await frame.waitForSelector('#header-webdav-save-button');
            await frame.evaluate(() => { editorTextarea.value = '# 수정\n저장할 내용'; currentStorageSourceTab = 'local'; });
            await frame.locator('#header-save-file-button').click();
            await page.waitForFunction(() => window.writes.length === 1);
            await frame.locator('#header-webdav-save-button').click();
            await page.waitForFunction(() => window.writes.length === 2);
            await frame.locator('#viewer-edit-ta').focus();
            await page.keyboard.press('Control+s');
            await page.waitForFunction(() => window.writes.length === 3);
            assert.equal(await frame.evaluate(() => currentMarkdown), '# 수정\n저장할 내용');
            await page.evaluate(() => { window.failSave = true; });
            assert.equal(await frame.evaluate(() => saveToDB({closeAfterSave:true})), false);
            await page.evaluate(() => { window.failSave = false; });
            assert.equal(await frame.evaluate(() => saveAndCloseCurrentDocument()), true);
            // Explicit Save As retains the source path for the host's copy dialog.
            await frame.evaluate(() => window.saveCurrentDocumentToWebDavAs());
            await page.waitForFunction(() => window.requests.some(r => r.type === 'webdav-save-document-as'));
            const state = await page.evaluate(() => ({ writes:window.writes, saves:window.requests.filter(r => r.type.startsWith('webdav-save-document')) }));
            assert(state.writes.every(w => w.path === '/한글/원본.md' && w.content === '# 수정\n저장할 내용'));
            assert.equal(state.saves.filter(r => r.type === 'webdav-save-document-as').length, 1);
            assert.equal(state.saves.filter(r => r.type === 'webdav-save-document-and-close').length, 2);
            results.push({pickerAvailable, ...state});
            await page.screenshot({path:path.join(output, `picker-${pickerAvailable}.png`)});
            await page.close();
        }
        fs.writeFileSync(path.join(output, 'result.json'), JSON.stringify({ runtime:'Windows Chrome; simulated picker availability; mock WebDAV host', results }, null, 2));
        console.log('WebDAV browser save routing passed with and without a local picker');
    } finally {
        if (browser) await browser.close();
        await new Promise(resolve => server.close(resolve));
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
