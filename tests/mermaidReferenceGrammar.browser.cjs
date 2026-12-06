const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const directory = path.resolve(__dirname, '../mdpro/js/mermaid/mermaid-editor/references');
(async () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(directory, 'manifest.json'), 'utf8'));
  const examples = Object.entries(manifest.diagrams).map(([key, file]) => {
    const text = fs.readFileSync(path.join(directory, file), 'utf8');
    return { key, code: text.match(/^```mermaid\r?\n([\s\S]*?)^```/m)[1] };
  });
  const browser = await chromium.launch({ channel:'chrome', headless:true });
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><html><body></body></html>');
    await page.addScriptTag({ path: process.env.MERMAID_TEST_SCRIPT || path.resolve(__dirname, '../../check/pv-mermaid-proof/mermaid.min.js') });
    const results = await page.evaluate(async examples => {
      mermaid.initialize({ startOnLoad:false, suppressErrorRendering:true });
      const rows = [];
      for (const { key, code } of examples) {
        try { rows.push({ key, valid:(await mermaid.parse(code, { suppressErrors:true })) !== false }); }
        catch (error) { rows.push({ key, valid:false, error:String(error.message || error) }); }
      }
      return rows;
    }, examples);
    for (const row of results) assert.ok(row.valid, JSON.stringify(row));
    console.log('PASS pinned official reference examples: ' + results.length + ' native 11.14 diagram grammars parsed in actual Chrome');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
