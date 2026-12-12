const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve(__dirname, '../mdpro');
const output = path.resolve(__dirname, '../artifacts/cloud-provider-20261212');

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


        const field = name => page.locator('[data-token="' + name + '"]');
        await page.evaluate(async () => {
            await ensureAiChatLoaded();
            openSettingsModal();
            document.getElementById('openai-compatible-settings-card').open=true;
        });
        const checkedLinks = [];
        for (const id of ['exaone','orcarouter','openrouter','groq','together','mistral','xai','perplexity','cerebras','fireworks']) {
            await page.selectOption('#openai-compatible-provider', id);
            const href=await page.locator('#cloud-provider-links a').first().getAttribute('href');
            assert.equal(href,await page.evaluate(id=>CloudAIProviders.providers[id][1],id));
            checkedLinks.push([id,href]);
        }
        for (const id of ['llamacpp','openai-compatible']) {
            await page.selectOption('#openai-compatible-provider',id);
            assert.equal(await page.locator('#cloud-provider-links a').count(),0);
        }
        await page.selectOption('#openai-compatible-provider','groq');
        assert.equal(await field('maxTokens').inputValue(),'16384');
        assert.equal(await field('contextTokens').inputValue(),'131072');
        assert.equal(await field('fastMaxTokens').inputValue(),'16384');
        assert.equal(await field('quickMaxTokens').inputValue(),'16384');
        assert.equal(await field('reasoningMaxTokens').inputValue(),'16384');
        await field('maxTokens').fill('6000');
        await field('quickMaxTokens').fill('2500');
        await page.evaluate(async()=>{document.getElementById('openai-compatible-api-key').value='synthetic';await saveOpenAICompatibleSettings();AIChat.openDock();});
        assert.equal(await page.locator('#ai-chat-max-token-limit').inputValue(),'6000');
        assert.equal(await page.locator('#ai-chat-quick-token-limit').inputValue(),'2500');
        // Every returned cloud model creates a durable token profile, independent of the active model.
        await page.evaluate(()=>AIModelTokens.rememberModels({provider:'openrouter',baseUrl:'https://openrouter.ai/api/v1'},[
            {id:'alpha',context_length:32000,top_provider:{max_completion_tokens:5000}},
            {id:'beta',max_context_length:12000,max_completion_tokens:2000}
        ]));
        await page.selectOption('#openai-compatible-provider','openrouter');
        await page.fill('#openai-compatible-model-id','beta');
        await page.locator('#openai-compatible-model-id').dispatchEvent('change');
        assert.equal(await field('maxTokens').inputValue(),'2000');
        await page.selectOption('#openai-compatible-provider','groq');
        assert.equal(await field('maxTokens').inputValue(),'6000');
        assert.equal(await field('quickMaxTokens').inputValue(),'2500');
        await page.evaluate(async()=>{await saveOpenAICompatibleSettings();});
        await page.reload({waitUntil:'load'}); await page.waitForFunction(()=>window.testAppReady);
        await page.evaluate(async()=>{await ensureAiChatLoaded();openSettingsModal();document.getElementById('openai-compatible-settings-card').open=true;});
        assert.equal(await field('maxTokens').inputValue(),'6000');
        assert.equal(await field('quickMaxTokens').inputValue(),'2500');
        await page.getByRole('button',{name:'모델별 자동 토큰 설정 적용',exact:true}).click();
        assert.equal(await field('maxTokens').inputValue(),'16384');
        assert.equal(await field('quickMaxTokens').inputValue(),'16384');
        await page.locator('#openai-compatible-token-settings').scrollIntoViewIfNeeded();
        await page.screenshot({path:path.join(output,'env-cloud-tokens.png')});
        await page.setViewportSize({width:390,height:844});
        await page.locator('#openai-compatible-provider').scrollIntoViewIfNeeded();
        await page.screenshot({path:path.join(output,'env-cloud-mobile.png')});
        assert.equal(errors.length,0,JSON.stringify(errors));
        fs.writeFileSync(path.join(output,'result.json'),JSON.stringify({checkedLinks,checks:['Groq official defaults','manual ENV/Jena sync','every model metadata profile','model/provider isolation','reload persistence','reset auto','390px layout'],errors},null,2));
        console.log('PASS: cloud key links, automatic/manual token budgets, model isolation, Jena sync and reload');
    } finally {
        if (browser) await browser.close();
        await new Promise(resolve=>server.close(resolve));
    }
})().catch(error=>{console.error(error);process.exitCode=1;});
