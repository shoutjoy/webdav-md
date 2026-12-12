const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async () => {
  const { createServer } = await import('vite');
  const html = `<!doctype html><html><body><div id="root"></div><script src="/mdpro/js/jena-image-actions.js"></script><script type="module">
    import React from 'react';
    import {createRoot} from 'react-dom/client';
    import ImageFilePreview from '/src/components/ImageFilePreview.jsx';
    window.saved=[]; window.failSave=true; window.fmaCalls=0;
    const api={...window.JenaImageActions,transcribeBlob:()=>new Promise(resolve=>window.finishTranscription=resolve)};
    const frameRef={current:{contentWindow:{JenaImageActions:api,InternalImageApp:{openFiles(){window.fmaCalls++}}}}};
    let binary=new Uint8Array([137,80,78,71]);
    const root=createRoot(document.getElementById('root'));
    const render=()=>root.render(React.createElement(ImageFilePreview,{selectedFile:{remotePath:'/sample.png',name:'sample.png'},binaryContent:binary,frameRef,onSaveImageTranscript:async record=>{if(window.failSave)throw Error('NAS unavailable');window.saved.push(record);return '/sample.png.transcription.md';}}));
    window.replaceImage=()=>{binary=new Uint8Array([137,80,78,71,1]);render()};render();
  </script></body></html>`;
  const server = await createServer({ root: path.resolve(__dirname, '..'), server: { port: 0, host: '127.0.0.1' }, plugins: [{ name: 'image-preview-fixture', configureServer(vite) {
    vite.middlewares.use(async (req, res, next) => {
      if (req.url !== '/__image-preview-test') return next();
      res.setHeader('Content-Type', 'text/html');
      res.end(await vite.transformIndexHtml(req.url, html));
    });
  } }] });
  let browser;
  try {
    await server.listen();
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/__image-preview-test');
    const imageButton = page.getByRole('button', { name: '이미지 FMA 및 전사 도구', exact: true });
    await imageButton.focus();
    await imageButton.press('Enter');
    for (const name of ['FMA', '전사']) {
      const bounds = await page.getByRole('button', { name, exact: true }).boundingBox();
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 390, name + ' stays reachable at 390px');
    }
    await page.getByRole('button', { name: 'FMA', exact: true }).click();
    assert.equal(await page.evaluate(() => window.fmaCalls), 1);
    await page.getByRole('button', { name: '전사', exact: true }).click();
    await page.waitForFunction(() => !!window.finishTranscription);
    await page.evaluate(() => window.finishTranscription('원문\n\n| 이름 | 값 |\n| --- | --- |\n| A | 12 |\n\n<script>window.unsafe=1</script>'));
    await page.getByRole('status').filter({ hasText: 'NAS unavailable' }).waitFor();
    assert.equal(await page.locator('.markdown-preview table').count(), 1);
    assert.match(await page.locator('.markdown-preview').textContent(), /원문/);
    assert.equal(await page.locator('.markdown-preview script').count(), 0);
    assert.equal(await page.evaluate(() => window.unsafe), undefined);
    assert.equal(await page.getByRole('button', { name: '전사 기록 다운로드' }).count(), 1);
    await page.evaluate(() => window.failSave = false);
    await page.getByRole('button', { name: '전사 기록 다시 저장' }).click();
    await page.waitForFunction(() => window.saved.length === 1);
    assert.match(await page.evaluate(() => window.saved[0].markdown), /\| A \| 12 \|/);
    await page.evaluate(() => window.finishTranscription = null);
    await page.getByRole('button', { name: '전사', exact: true }).click();
    await page.waitForFunction(() => !!window.finishTranscription);
    await page.evaluate(() => window.replaceImage());
    await page.waitForFunction(() => document.querySelector('[aria-label="이미지 FMA 및 전사 도구"]').getAttribute('aria-expanded') === 'false');
    await page.evaluate(() => window.finishTranscription('변경 전 이미지의 결과'));
    await page.getByRole('status').filter({ hasText: '이미지가 변경되어' }).waitFor();
    assert.equal(await page.evaluate(() => window.saved.length), 1);
    assert.match(await page.locator('.markdown-preview').textContent(), /변경 전 이미지의 결과/);
    assert.equal(await page.getByRole('button', { name: '전사 기록 다시 저장' }).isDisabled(), true);
    console.log('PASS image file: 390px keyboard controls, FMA launch, text/table rendering, HTML safety, save retry, changed binary guard and retained result');
  } finally {
    await browser?.close();
    await server.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
