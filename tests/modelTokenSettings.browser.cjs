const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve(__dirname, '../mdpro');
const output = path.resolve(__dirname, '../artifacts/model-tokens-20261212');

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


        const calls=[];
        await page.unroute('https://api.groq.com/**');
        await page.route('https://api.groq.com/**', async route => {
            if(route.request().url().endsWith('/models')) return route.fulfill({json:{data:[{id:'qwen/qwen3.8-27b',max_completion_tokens:32000,context_window:131072}]}});
            const body=route.request().postDataJSON();calls.push(body);
            if(body.max_tokens>1000) return route.fulfill({status:413,json:{error:{message:'Request too large for model on output tokens per minute (OTPM): Limit 1000, Requested '+body.max_tokens+'. expected output tokens exceed the enforced limit'}}});
            const first=calls.filter(x=>x.max_tokens<=1000).length===1;
            if(!first) return route.fulfill({contentType:'text/event-stream',body:'data: '+JSON.stringify({model:body.model,choices:[{delta:{content:' 이어서 완성합니다.'},finish_reason:null}]})+'\n\ndata: '+JSON.stringify({choices:[{delta:{},finish_reason:'stop'}],usage:{completion_tokens:20}})+'\n\ndata: [DONE]\n\n'});
            return route.fulfill({json:{model:body.model,choices:[{message:{content:'첫 답변은 여기서 끊긴 문장'},finish_reason:'length'}],usage:{completion_tokens:999}}});
        });
        await page.evaluate(async()=>{await ensureAiChatLoaded();AIChat.openDock();});
        await page.waitForFunction(()=>document.getElementById('ai-chat-send')?.disabled===false);
        await page.evaluate(async()=>{
            document.getElementById('groq-api-key').value='synthetic-test';await saveGroqSettings(false);
            AIModelTokens.refreshUI();
        });
        assert(Number(await page.locator('[data-token="maxTokens"]').inputValue())>=8192);
        await page.evaluate(async()=>{
            document.querySelector('[data-token="maxTokens"]').value='6000';document.querySelector('[data-auto-max]').checked=false;for(const name of ['fastMaxTokens','quickMaxTokens','reasoningMaxTokens'])document.querySelector('[data-token="'+name+'"]').value='6000';await saveOpenAICompatibleSettings();
            window.AIChat.openDock();
        });
        await page.waitForFunction(()=>document.getElementById('ai-chat-max-token-limit')?.value==='6000');
        await page.locator('#ai-chat-input').fill('설명을 이어서 작성할 수 있게 해줘');await page.locator('#ai-chat-send').click();
        await page.waitForFunction(()=>document.querySelector('.ai-chat-continuation button:not(:disabled)')).catch(async error=>{throw new Error(error.message+' '+JSON.stringify({errors,calls:calls.map(x=>x.max_tokens),ui:await page.locator('#ai-chat-panel').innerText()}));});
        await page.locator('.ai-chat-continuation button').first().click();
        await page.waitForFunction(()=>document.getElementById('ai-chat-messages').textContent.includes('이어서 완성합니다'));
        assert(calls.length>=3,JSON.stringify(calls));
        assert.equal(calls[0].max_tokens,6000);assert.equal(calls[1].max_tokens,1000);assert.equal(calls[2].max_tokens,1000);
        assert(calls[2].messages.some(m=>String(m.content).includes('첫 답변은 여기서')),'continuation retains original answer');
        await page.screenshot({path:path.join(output,'jena-continuation.png')});
        await page.evaluate(()=>{const input=document.getElementById('ai-chat-max-token-limit');input.value='5000';input.dispatchEvent(new Event('change',{bubbles:true}));});
        await page.waitForFunction(()=>document.querySelector('[data-token="maxTokens"]').value==='5000');
        await page.reload({waitUntil:'load'});await page.waitForFunction(()=>window.testAppReady);await page.evaluate(async()=>{await ensureAiChatLoaded();loadOpenAICompatibleSettingsUI();});
        assert.equal(await page.locator('[data-token="maxTokens"]').inputValue(),'5000');
        assert.equal(await page.locator('[data-token="accountOutputTokens"]').inputValue(),'1000');
        console.log('PASS: ENV model save/reload; Jena MAX; OTPM adjustment; real continuation button and preserved context');
    } finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
})().catch(error=>{console.error(error);process.exitCode=1;});
