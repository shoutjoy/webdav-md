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
        await page.evaluate(() => { localStorage.setItem('ss_ai_chat_provider','openai'); });
        await page.evaluate(() => openAiJenaFromMenu());
        await page.waitForSelector('#ai-chat-input');
        const good = '```mermaid\nsequenceDiagram\nparticipant A\nparticipant B\nA->>B: 결과\n```'.replace(/\\n/g,'\n');
        const bad = '```mermaid\nsequenceDiagram\nparticipant A\nparticipant B\nA =>> B: 결과\n```'.replace(/\\n/g,'\n');
        await page.evaluate(({ good, bad }) => {
            window.grammarCalls = []; window.grammarMode = 'repair'; window.grammarGood = good; window.grammarBad = bad;
            window.AIChatBridge = Object.assign({}, AIChatBridge, { complete: async request => {
                grammarCalls.push(request);
                request.onStreamEvent?.({ type:'message.delta', content:'UNVALIDATED_DRAFT_TOKEN' });
                if (grammarMode === 'repair' && grammarCalls.length === 2) return new Promise(resolve => { window.releaseRepair = () => resolve({ text:grammarGood, finishReason:'stop' }); });
                return { text:grammarBad, finishReason:'stop' };
            } });
        }, { good, bad });
        await page.locator('#ai-chat-input').fill('@mermaid 시퀀스 다이어그램을 그려줘');
        await page.locator('#ai-chat-send').click();
        await page.waitForFunction(() => typeof releaseRepair === 'function');
        assert.equal(await page.evaluate(() => grammarCalls.length), 2);
        assert.match(await page.evaluate(() => grammarCalls[0].systemInstruction), /OFFICIAL_MERMAID_GRAMMAR/);
        assert.match(await page.evaluate(() => grammarCalls[1].messages.at(-1).content), /PARSER_ERRORS/);
        assert.doesNotMatch(await page.locator('#ai-chat-messages').innerText(), /UNVALIDATED_DRAFT_TOKEN/);
        await page.evaluate(() => releaseRepair());
        await page.waitForFunction(() => !document.getElementById('ai-chat-send').disabled);
        assert.doesNotMatch(await page.locator('#ai-chat-messages').innerText(), /UNVALIDATED_DRAFT_TOKEN/);
        console.log('PASS actual AI Jena UI: native parser rejects initial draft, docs+diagnostics guide one retry, no invalid streaming');
        await page.evaluate(() => { grammarCalls = []; grammarMode = 'fail'; });
        await page.locator('#ai-chat-input').fill('mermaid 시퀀스 다이어그램을 작성해줘');
        await page.locator('#ai-chat-send').click();
        await page.waitForFunction(() => grammarCalls.length === 2 && !document.getElementById('ai-chat-send').disabled);
        assert.match(await page.locator('#ai-chat-messages').innerText(), /구문 검사를 통과하지/);
        console.log('PASS ordinary Mermaid generation gets official references; two invalid attempts fail visibly');
        const me = await page.evaluate(async ({ good, bad }) => {
            let calls = 0; const requests = [], replies = [];
            window.AIChatBridge = Object.assign({}, AIChatBridge, { complete:async request => { requests.push(request); return { text:++calls === 1 ? bad : good }; } });
            await analyzeImageToMermaidForEditor({ requestId:'official-me', mode:'edit', sourceCode:'sequenceDiagram\nparticipant A\nparticipant B\nA =>> B: 결과', prompt:'공식 문법으로 오류를 고쳐줘', selection:{provider:'openai',model:'fixture'} }, { closed:false, postMessage:value => replies.push(value) });
            return { calls, instructions:requests.map(r => r.systemInstruction), reply:replies.find(r => r.type === 'mdv-image-to-mermaid-result') };
        }, { good, bad });
        assert.equal(me.calls, 2); assert.equal(me.reply.ok, true);
        assert.match(me.instructions[0], /OFFICIAL_MERMAID_GRAMMAR/); assert.match(me.instructions[0], /SOURCE_SYNTAX_DIAGNOSTICS/);
        assert.match(me.reply.code, /A->>B/);
        console.log('PASS actual JENA ME edit bridge: input parser diagnostics + official reference + corrected output parser validation');
    } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
