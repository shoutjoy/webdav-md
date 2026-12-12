const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve(__dirname, '../mdpro');
const output = path.resolve(__dirname, '../artifacts/groq-provider-20261212');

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
        await page.route('https://api.groq.com/**', route => route.fulfill({json:{choices:[{message:{content:'OK'}}]}}));
        // Keep the real app/parser pipeline; remove network availability from this CSV check.
        await page.route('**/marked/marked.min.js', route => route.fulfill({
            path: path.join(root, 'vendor/marked/marked.umd.js'), contentType: 'text/javascript'
        }));
        await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'load' });
        await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.waitForFunction(() => window.testAppReady && window.InDbStorage?.getDatabase());
        await page.evaluate(() => document.fonts.ready);


        await page.evaluate(async () => {
            await ensureAiChatLoaded();
            document.getElementById('groq-settings-card').open = true;
            document.getElementById('groq-api-key').value = 'synthetic-groq-key';
            await saveGroqSettings(false);
            window.AIChat.openDock();
        });
        await page.waitForFunction(() => document.querySelector('#ai-chat-provider option[value="openai-compatible"]')?.textContent === 'Groq / OpenAI 호환');
        assert.match(await page.locator('#ai-chat-header-model').innerText(), /Groq \/ OpenAI 호환.*qwen\/qwen3.8-27b/);
        assert.equal(await page.evaluate(() => localStorage.getItem('ss_openai_compatible_api_key_groq')), 'synthetic-groq-key');
        await page.evaluate(async () => { await saveGroqSettings(true); });
        assert.match(await page.locator('#groq-settings-status').textContent(), /연결 테스트 성공/);
        // Existing profiles remain independently selectable and labels change after save.
        for (const [profile,label] of [['openrouter','OpenRouter'],['orcarouter','OrcaRouter'],['groq','Groq']]) {
            await page.evaluate(async profile => {
                document.getElementById('openai-compatible-provider').value = profile;
                applyOpenAICompatibleProviderPreset();
                document.getElementById('openai-compatible-api-key').value = 'synthetic-' + profile;
                if (!document.getElementById('openai-compatible-model-id').value) document.getElementById('openai-compatible-model-id').value='test-model';
                await saveOpenAICompatibleSettings();
            }, profile);
            assert.equal(await page.locator('#ai-chat-provider option[value="openai-compatible"]').textContent(), label+' / OpenAI 호환');
            assert.match(await page.locator('#ai-chat-header-model').textContent(), new RegExp(label));
        }
        await page.evaluate(() => localStorage.removeItem('ss_orcarouter_lemonade_separation_revision'));
        await page.reload({waitUntil:'load'});
        await page.waitForFunction(() => window.testAppReady);
        await page.evaluate(async () => { await ensureAiChatLoaded(); window.AIChat.openDock(); });
        assert.equal(await page.evaluate(() => localStorage.getItem('ss_openai_compatible_provider')), 'groq');
        assert.equal(await page.locator('#groq-model-id').inputValue(), 'qwen/qwen3.8-27b');
        assert.match(await page.locator('#ai-chat-header-model').textContent(), /Groq/);
        await page.locator('#ai-chat-provider-toggle').click();
        await page.screenshot({path:path.join(output,'jena-groq.png')});
        fs.writeFileSync(path.join(output,'result.json'),JSON.stringify({checks:['ENV save','Jena option/header','mock connection','OpenRouter/OrcaRouter/Groq switches','reload persistence'],pageErrors:errors},null,2));
        console.log('PASS: Groq ENV, Jena labels, mock connection, profile switches and reload');
    } finally {
        if (browser) await browser.close();
        await new Promise(resolve=>server.close(resolve));
    }
})().catch(error=>{console.error(error);process.exitCode=1;});
