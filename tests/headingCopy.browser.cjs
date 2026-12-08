const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
    const browser = await chromium.launch({ channel: 'chrome', headless: true });
    try {
        const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] });
        const page = await context.newPage();
        await page.route('http://localhost:5173/**', route => route.fulfill({ contentType: 'text/html', body: '<div id="viewer" class="markdown-body"></div>' }));
        await page.goto('http://localhost:5173/');
        const source = fs.readFileSync(path.join(__dirname, '../mdpro/js/app.js'), 'utf8');
        const start = source.indexOf('function fallbackCopyHtmlFromViewer(');
        const end = source.indexOf('// --- Sidebar Visibility', start);
        await page.addScriptTag({ content: `let isEditMode = false; const viewer = document.getElementById('viewer'); const currentMarkdown = '# 원문'; function showToast() {}\n${source.slice(start, end)}` });
        await page.addStyleTag({ content: fs.readFileSync(path.join(__dirname, '../mdpro/css/style.css'), 'utf8').replace(/@import[^;]+;/g, '') });
        const result = await page.evaluate(async () => {
            viewer.innerHTML = '<p>도입</p>' + Array.from({ length: 6 }, (_, i) => `<h${i + 1}>제목 ${i + 1}</h${i + 1}><p>본문 ${i + 1}</p>`).join('') + '<pre><code># 코드 제목</code></pre><table><tr><td>A</td><td>B</td></tr></table>';
            const original = viewer.innerHTML;
            const spaced = prepareHeadingSpacingForCopy(original);
            const root = document.createElement('div'); root.innerHTML = spaced;
            const headings = Array.from(root.querySelectorAll('h1,h2,h3,h4,h5,h6'));
            const allSpaced = headings.every(h => h.previousElementSibling.tagName === 'BR' && h.nextElementSibling.tagName === 'BR');
            const existing = '<p><BR></p>\n<h4>기존</h4>\n<br>';
            const normalized = document.createElement('div'); normalized.innerHTML = existing;
            const unchanged = prepareHeadingSpacingForCopy(existing) === normalized.innerHTML;
            const idempotent = prepareHeadingSpacingForCopy(spaced) === spaced;
            const copied = await copyViewFormattedToClipboard();
            const item = (await navigator.clipboard.read())[0];
            const html = await (await item.getType('text/html')).text();
            const text = await (await item.getType('text/plain')).text();
            const target = document.createElement('div'); target.style.cssText = 'position:fixed;top:0;left:0;background:white';
            target.innerHTML = html; document.body.append(target);
            const pasted = Array.from(target.querySelectorAll('h1,h2,h3,h4,h5,h6')).every(h => h.nextElementSibling.tagName === 'BR');
            target.remove();
            const mainSpacing = Array.from(viewer.querySelectorAll('h1,h2,h3,h4,h5,h6')).every(h => {
                const style = getComputedStyle(h);
                return parseFloat(style.marginBottom) + 0.02 >= (parseFloat(style.lineHeight) || parseFloat(style.fontSize));
            });
            let fallbackHtml;
            const originalFallback = fallbackCopyHtmlFromViewer;
            fallbackCopyHtmlFromViewer = html => { fallbackHtml = html; return true; };
            const originalWrite = navigator.clipboard.write;
            navigator.clipboard.write = async () => { throw new Error('denied'); };
            const fallbackOk = await copyViewFormattedToClipboard();
            navigator.clipboard.write = originalWrite;
            fallbackCopyHtmlFromViewer = originalFallback;
            await copyViewFormattedToClipboard({ htmlTransform: html => html.replace('본문 1', '변환 본문'), textTransform: (_, __, html) => html.includes('<br>') ? '변환 텍스트' : '실패' });
            const transformed = (await navigator.clipboard.read())[0];
            const transformedHtml = await (await transformed.getType('text/html')).text();
            const transformedText = await (await transformed.getType('text/plain')).text();
            return { allSpaced, unchanged, idempotent, copied, pasted, mainSpacing, html, text, preserved: original === viewer.innerHTML && currentMarkdown === '# 원문', fallback: fallbackOk && fallbackHtml.includes('<br><h1>'), transformed: transformedHtml.includes('변환 본문') && transformedText === '변환 텍스트' };
        });
        for (const key of ['allSpaced', 'unchanged', 'idempotent', 'copied', 'pasted', 'mainSpacing', 'preserved', 'fallback', 'transformed']) assert.equal(result[key], true, key);
        for (let i = 1; i <= 6; i++) assert.ok(result.text.replace(/\r/g, '').includes(`제목 ${i}\n\n`), `plain text h${i} blank line`);
        assert.ok(result.text.includes('# 코드 제목'));
        assert.ok(result.html.includes('<table>'));
        console.log('PASS: Chrome h1–h6 HTML/plain clipboard, pasted DOM, existing BR/idempotence, code/table/source preservation, transforms, fallback routing, main spacing');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
