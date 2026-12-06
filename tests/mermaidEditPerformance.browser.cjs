const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = path.resolve(__dirname, '../mdpro');
const output = path.resolve(__dirname, '../artifacts/mermaid-edit-performance-20261207');
(async () => {
  const server = http.createServer((req, res) => {
    const file = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname.replace(/^\/$/, '/index.html'));
    if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
    fs.readFile(file, (error, bytes) => {
      res.writeHead(error ? 404 : 200, { 'Content-Type': ({ '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.wasm': 'application/wasm' })[path.extname(file)] || 'application/octet-stream' }); res.end(error ? '' : bytes);
    });
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    fs.mkdirSync(output, { recursive: true });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await page.addInitScript(() => {
      localStorage.setItem('md_viewer_mermaid_display_mode', 'fixed');
      const descriptor = Object.getOwnPropertyDescriptor(window, 'onload');
      Object.defineProperty(window, 'onload', { configurable: true, get() { return descriptor.get.call(window); }, set(fn) { descriptor.set.call(window, async function (event) { try { await fn.call(this, event); } finally { window.testAppReady = true; } }); } });
    });
    await page.route('**/marked/marked.min.js', route => route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(root, 'vendor/marked/marked.umd.js')) }));
    await page.route('**/dist/mermaid.min.js', route => route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.resolve(root, '../../check/pv-mermaid-proof/mermaid.min.js')) }));
    if (process.env.MERMAID_PERF_BASELINE) await page.route('**/js/mermaid/mermaid_render.js?*', route => route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(process.env.MERMAID_PERF_BASELINE) }));
    const url = 'http://127.0.0.1:' + server.address().port;
    await page.goto(url);
    await page.waitForFunction(() => window.testAppReady && window.MermaidTRT && window.MermaidExtensions && typeof updateContent === 'function');
    await page.evaluate(async () => {
      localStorage.setItem('md_viewer_mermaid_display_mode', 'fixed');
      updateContent('```mermaid\nxychart-beta\n x-axis [A,B,C]\n bar [2,4,3]\n line [1,3,2]\n%% points on\n```');
      if (isEditMode) toggleMode('view');
      await MermaidTRT.renderIn(document.getElementById('viewer'));
    });
    await page.waitForFunction(() => document.querySelector('#viewer .trt-mermaid-wrapper svg'));
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      window.enhanceCalls = 0;
      const original = MermaidExtensions.enhance;
      MermaidExtensions.enhance = function (...args) { window.enhanceCalls++; return original.apply(this, args); };
    });
    await page.waitForTimeout(1200);
    const idleEnhancements = await page.evaluate(() => window.enhanceCalls);
    if (process.env.MERMAID_PERF_BASELINE) {
      const result = { idleEnhancements, sampleMilliseconds: 1200 };
      fs.writeFileSync(path.join(output, 'baseline.json'), JSON.stringify(result, null, 2));
      console.log(JSON.stringify(result)); return;
    }
    assert.equal(idleEnhancements, 0, 'idle SVG must not keep enhancing itself');
    await page.locator('#viewer .trt-mermaid-appearance-toggle').click();
    await page.waitForTimeout(250);
    const before = await page.evaluate(() => window.enhanceCalls);
    await page.waitForTimeout(800);
    assert.equal(await page.evaluate(() => window.enhanceCalls), before, 'opening editor must settle');
    await page.getByRole('spinbutton', { name: '글자 값', exact: true }).fill('18');
    await page.getByRole('spinbutton', { name: '글자 값', exact: true }).press('Tab');
    await page.waitForFunction(() => document.querySelector('#viewer .trt-mermaid-wrapper')?.__mdvMermaidAppearance?.font === 18 && !document.querySelector('[aria-label="글자 값"]').disabled);
    await page.waitForTimeout(250);
    const afterStyle = await page.evaluate(() => window.enhanceCalls);
    await page.waitForTimeout(800);
    assert.equal(await page.evaluate(() => window.enhanceCalls), afterStyle, 'style edits must settle');
    await page.evaluate(() => {
      const pre = document.createElement('pre'), code = document.createElement('code');
      code.className = 'language-mermaid'; code.textContent = 'flowchart LR\n New-->Diagram';
      pre.append(code); document.getElementById('viewer').append(pre);
    });
    await page.waitForFunction(() => document.querySelectorAll('#viewer .trt-mermaid-wrapper svg').length === 2);
    await page.screenshot({ path: path.join(output, 'main.png') });
    await page.goto(url + '/js/mermaid/mermaid-editor/index.html');
    await page.waitForFunction(() => document.querySelector('#render svg'));
    const burst = await page.evaluate(async () => {
      const native = mermaid.render.bind(mermaid); let calls = 0, active = 0, maxActive = 0;
      mermaid.render = async (...args) => {
        calls++; active++; maxActive = Math.max(maxActive, active);
        try { await new Promise(resolve => setTimeout(resolve, 150)); return await native(...args); }
        finally { active--; }
      };
      editor.value = 'flowchart LR\nA-->Start'; const first = render();
      await new Promise(resolve => setTimeout(resolve, 30));
      for (let i = 0; i < 100; i++) { editor.value = 'flowchart LR\nA-->Last' + i; render(); }
      await first;
      return { calls, maxActive, text: Array.from(renderDiv.querySelectorAll('.nodeLabel')).map(node => node.textContent).join(' ') };
    });
    assert.equal(burst.calls, 2); assert.equal(burst.maxActive, 1); assert.match(burst.text, /Last99/);
    await page.evaluate(() => {
      window.beforeTypingRenderSeq = renderSeq;
      for (let i = 0; i < 100; i++) { editor.value = 'flowchart LR\nA-->Typed' + i; editor.dispatchEvent(new Event('input', { bubbles: true })); }
    });
    await page.waitForFunction(() => Array.from(document.querySelectorAll('#render .nodeLabel')).some(node => node.textContent === 'Typed99'));
    const typingRenders = await page.evaluate(() => renderSeq - window.beforeTypingRenderSeq);
    assert.equal(typingRenders, 1);
    await page.screenshot({ path: path.join(output, 'editor.png') });
    const result = { idleEnhancements, burst, typingRenders, styleEditSettled: true, newDiagramObserved: true, engine: await page.evaluate(() => mermaid.version || 'bundled test script'), note: 'Actual Chrome, local fixture engine; not production latency benchmark' };
    fs.writeFileSync(path.join(output, 'result.json'), JSON.stringify(result, null, 2));
    console.log(JSON.stringify(result));
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
