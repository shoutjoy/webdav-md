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
        await page.evaluate(() => {
            window.jenaMentionCalls = [];
            window.AIChatBridge = Object.assign({}, AIChatBridge, { complete: async request => {
                jenaMentionCalls.push(request);
                return { text: '```mermaid\nxychart-beta\nline [1,2,3]\n```', finishReason:'stop', provider:'openai',model:'fixture' };
            } });
        });
        const send = async (value, count) => {
            await page.locator('#ai-chat-input').fill(value);
            await page.locator('#ai-chat-send').click();
            await page.waitForFunction(count => jenaMentionCalls.length === count, count);
            await page.waitForFunction(() => !document.getElementById('ai-chat-send').disabled);
        };
        await send('@mermaid 잠재 프로파일별 변수의 복합 차트에 점과 막대 숫자를 표시해줘', 1);
        assert.match(await page.evaluate(() => jenaMentionCalls[0].systemInstruction), /JENA_ME_CHART_SKILL/);
        assert.match(await page.evaluate(() => jenaMentionCalls[0].systemInstruction), /%% bar-labels true/);
        await send('일반 질문입니다. 안녕하세요', 2);
        assert.doesNotMatch(await page.evaluate(() => jenaMentionCalls[1].systemInstruction), /JENA_ME_CHART_SKILL/);
        await send('`@mermaid`라는 명령어의 뜻을 설명해줘', 3);
        assert.doesNotMatch(await page.evaluate(() => jenaMentionCalls[2].systemInstruction), /JENA_ME_CHART_SKILL/);
        console.log('PASS actual AI Jena send UI: @mermaid fetches shared ME skill, ordinary/literal requests excluded; provider stubbed');
    } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
