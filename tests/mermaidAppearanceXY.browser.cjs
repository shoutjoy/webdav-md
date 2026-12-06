const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = path.resolve(__dirname, '../mdpro'), output = path.resolve(root, '../artifacts/mermaid-xy-style-20261207');
const code = 'xychart-beta\n title "Monthly Revenue"\n x-axis [Jan, Feb, Mar, Apr, May, Jun]\n y-axis "Revenue (USD)" 0 --> 10000\n bar [5000, 6200, 7800, 5500, 8900, 9200]\n line [5000, 6200, 7800, 5500, 8900, 9200]';
(async () => {
    const server = http.createServer((req, res) => {
        const file = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname.replace(/^\/$/, '/index.html'));
        if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
        fs.readFile(file, (error, bytes) => { res.writeHead(error ? 404 : 200, { 'Content-Type': ({ '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.wasm': 'application/wasm' })[path.extname(file)] || 'application/octet-stream' }); res.end(error ? '' : bytes); });
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const browser = await chromium.launch({ channel: 'chrome', headless: true });
    fs.mkdirSync(output, { recursive: true });
    try {
        const page = await browser.newPage({ viewport: { width: 1500, height: 1050 } });
        page.on('pageerror', e => console.log('PAGE ERROR', e.message));
        await page.addInitScript(() => {
            localStorage.setItem('md_viewer_mermaid_display_mode', 'fixed'); localStorage.setItem('md_viewer_indb_enabled', 'true');
            const p = Object.getOwnPropertyDescriptor(window, 'onload'); Object.defineProperty(window, 'onload', { configurable: true, get() { return p.get.call(window); }, set(fn) { p.set.call(window, async function (e) { try { await fn.call(this, e); } finally { window.testAppReady = true; } }); } });
        });
        await page.route('**/marked/marked.min.js', route => route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(root, 'vendor/marked/marked.umd.js')) }));
        await page.route('**/dist/mermaid.min.js', route => route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(process.env.MERMAID_TEST_SCRIPT || path.resolve(root, '../../check/pv-mermaid-proof/mermaid.min.js')) }));
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.waitForFunction(() => window.testAppReady && window.MermaidAppearanceCustom2 && window.InDbStorage?.getDatabase());

        const wrapper = page.locator('#viewer .trt-mermaid-wrapper');
        const panel = page.locator('.trt-mermaid-xy');
        const mixed = 'xychart-beta\n title "Mixed"\n x-axis [A,B,C]\n y-axis "Value" -10 --> 10\n bar "Bars" [-4,0,7]\n line "Trend" [2,6,-3]\n line "Other" [1,3,5]';
        async function show(value) {
            await page.evaluate(value => { updateContent('```mermaid\n' + value + '\n```'); if (isEditMode) toggleMode('view'); }, value);
            await page.waitForFunction(() => document.querySelector('#viewer .trt-mermaid-wrapper svg'));
            await wrapper.getByRole('button', { name: '도표 스타일 조절', exact: true }).click();
        }
        async function set(label, value) {
            const input = panel.getByLabel(label, { exact: true });
            if (typeof value === 'boolean') await input.setChecked(value);
            else if (await input.evaluate(e => e.tagName === 'SELECT')) await input.selectOption(value);
            else { await input.fill(value); await input.dispatchEvent('change'); }
            await page.waitForFunction(() => !document.querySelector('.trt-mermaid-xy select').disabled);
        }
        const bic = 'xychart-beta\n title "BIC 값에 따른 잠재 프로파일 수 탐색"\n x-axis "잠재 프로파일 수 (K)" 2 --> 6\n y-axis "BIC 값" 260 --> 330\n line [315.6,288.9,275.4,292.1,310.8]';
        await show('---\nconfig:\n  xyChart:\n    showDataLabel: true\n---\n' + bic);
        await set('값 글자 표시', true);
        assert.equal(await wrapper.locator('[data-mdpro-xy-label]').count(), 5);
        await set('데이터 점 표시', true); await set('데이터 점 크기', '8');
        assert.equal(await wrapper.locator('[data-mdpro-xy-point]').count(), 5);
        const positions = () => wrapper.locator('[data-mdpro-xy-label]').evaluateAll(es => es.map(e => [+e.getAttribute('x'), +e.getAttribute('y')]));
        const beforeMove = await positions();
        // Input must preview before blur/change, and keep focus for continued typing.
        await panel.getByLabel('값 글자 가로 이동', { exact: true }).fill('6');
        await panel.getByLabel('값 글자 세로 이동', { exact: true }).fill('17');
        assert.deepEqual(await positions(), beforeMove.map(([x,y]) => [x+6,y+17]));
        assert.equal(await panel.getByLabel('값 글자 세로 이동', { exact: true }).evaluate(e => e === document.activeElement), true);
        await set('값 글자 가로 이동', '-12'); await set('값 글자 세로 이동', '-9');
        assert.deepEqual(await positions(), beforeMove.map(([x,y]) => [x-12,y-9]));
        await panel.getByRole('button', {name:'선택 계열 초기화', exact:true}).evaluate(e => {
            const r = e.getBoundingClientRect(); if (r.width < 120 || r.height > 50) throw Error('Reset button wraps vertically');
        });
        await wrapper.locator('.trt-mermaid-canvas').screenshot({path:path.join(output, 'bic-fixed.png')});
        const appearance = page.locator('.trt-mermaid-appearance-panel').filter({has: panel});
        await appearance.getByRole('button', {name:'변경 기록',exact:true}).click();
        await page.waitForFunction(() => document.querySelector('#mdpro-mermaid-action-notice')?.textContent.includes('저장된 변경 기록이 없습니다'));
        await appearance.getByRole('button', {name:'변경 기록',exact:true}).click();
        await page.waitForFunction(() => document.querySelector('#mdpro-mermaid-action-notice')?.textContent.includes('닫았습니다'));
        await page.evaluate(() => { window.testRealApply = MermaidAppearanceSource.apply; MermaidAppearanceSource.apply = async () => {throw Error('검증용 적용 실패');}; });
        await appearance.getByRole('button', {name:'코드에 적용',exact:true}).click();
        await page.waitForFunction(() => document.querySelector('#mdpro-mermaid-action-notice')?.textContent.includes('코드 적용 실패: 검증용 적용 실패'));
        await page.evaluate(() => { MermaidAppearanceSource.apply = window.testRealApply; });
        await show(mixed);
        assert.equal(await panel.evaluate(e => e.previousElementSibling.querySelector('legend').textContent), '도형');
        await set('막대 색', '#2266aa'); await set('막대 테두리 색', '#aa2233'); await set('막대 테두리 두께', '3');
        await panel.locator('summary').click(); await set('막대 2 색', '#00cc44');
        await set('값 글자 표시', true); await set('값 글자색', '#9933aa'); await set('값 글자 크기', '22'); await set('값 글자 위치', 'below');
        assert.deepEqual(await wrapper.locator('.bar-plot-0 rect').evaluateAll(es => es.map(e => getComputedStyle(e).fill)), ['rgb(34, 102, 170)', 'rgb(0, 204, 68)', 'rgb(34, 102, 170)']);
        assert.equal(await wrapper.locator('.bar-plot-0 rect').first().evaluate(e => getComputedStyle(e).strokeWidth), '3px');
        assert.deepEqual(await wrapper.locator('[data-mdpro-xy-label]').allTextContents(), ['-4', '0', '7']);
        await set('꾸밀 그래프 계열', '1'); await set('선 색', '#aa5500'); await set('선 두께', '5'); await set('선 형태', 'dashdot');
        await set('데이터 점 표시', true); await set('데이터 점 크기', '7'); await set('값 글자 표시', true);
        await set('값 글자색', '#114488'); await set('값 글자 크기', '18'); await set('값 글자 위치', 'right'); await set('값 글자 가로 이동', '12');
        const state = await wrapper.evaluate(w => ({
            color: getComputedStyle(w.querySelector('.line-plot-1 path')).stroke,
            dash: getComputedStyle(w.querySelector('.line-plot-1 path')).strokeDasharray,
            width: getComputedStyle(w.querySelector('.line-plot-1 path')).strokeWidth,
            points: [...w.querySelectorAll('[data-mdpro-xy-point]')].map(p => p.getAttribute('r')),
            text: [...w.querySelectorAll('.line-plot-1 [data-mdpro-xy-label]')].map(p => [p.textContent, getComputedStyle(p).fill, getComputedStyle(p).fontSize]),
            other: w.querySelector('.line-plot-2 path').style.stroke
        }));
        assert.equal(state.color, 'rgb(170, 85, 0)'); assert.equal(state.width, '5px'); assert.match(state.dash, /10px, 5px, 2px, 5px/);
        assert.deepEqual(state.points, ['7','7','7']); assert.deepEqual(state.text, [['2','rgb(17, 68, 136)','18px'],['6','rgb(17, 68, 136)','18px'],['-3','rgb(17, 68, 136)','18px']]); assert.equal(state.other, '');
        await set('꾸밀 그래프 계열', '2'); await set('선 색', '#5544cc'); await set('선 형태', 'dotted');
        assert.equal(await wrapper.locator('.line-plot-1 path').evaluate(e => getComputedStyle(e).stroke), 'rgb(170, 85, 0)');
        const exported = await wrapper.evaluate(async w => ({ svg: (await MermaidTRT.exportWrapperImage(w, 'svg')).dataUrl, png: (await MermaidTRT.exportWrapperImage(w, 'png')).dataUrl }));
        const svgText = decodeURIComponent(exported.svg.slice(exported.svg.indexOf(',') + 1));
        assert.match(svgText, /data-mdpro-xy-point/); assert.match(svgText, /data-mdpro-xy-label/);
        fs.writeFileSync(path.join(output, 'mixed.svg'), svgText); fs.writeFileSync(path.join(output, 'mixed.png'), Buffer.from(exported.png.split(',')[1], 'base64'));
        const persistedDocId = await page.evaluate(async () => {
            const doc = await MDPStorage.createDocument({id:crypto.randomUUID(),title:'스타일 저장 검사',content:editorTextarea.value,folderId:null,createdAt:Date.now(),updatedAt:Date.now()});
            setCurrentDocumentRef(doc, getActiveStorageMode()); return doc.id;
        });
        await page.locator('.trt-mermaid-appearance-panel').filter({has: panel}).getByRole('button', {name:'코드에 적용',exact:true}).click();
        await page.waitForFunction(() => document.querySelector('#mdpro-mermaid-action-notice')?.textContent.includes('코드에 적용되었습니다'));
        const saved = await page.evaluate(() => editorTextarea.value);
        assert.match(saved, /"xy"/); assert.match(saved, /bar "Bars" \[-4,0,7\]/);
        assert.equal(await page.evaluate(async id => (await MDPStorage.getDocument(id)).content, persistedDocId), saved);
        await page.waitForFunction(() => document.querySelector('#viewer .trt-mermaid-wrapper')?.dataset.mermaidOriginalSource.includes('MDPRO appearance values'));
        const retry = await wrapper.evaluate(async w => {
            const persist=MermaidAppearanceEditor.persist;
            MermaidAppearanceEditor.persist=async()=>{throw Error('검증용 저장 실패');};
            let failure='';try{await MermaidAppearanceSource.apply(w);}catch(error){failure=error.message;}
            finally{MermaidAppearanceEditor.persist=persist;}
            const result=await MermaidAppearanceSource.apply(w);
            return {failure,unchanged:result.unchanged,saved:result.persistence.saved};
        });
        assert.match(retry.failure,/코드는 적용되었지만 문서 저장에 실패/);
        assert.equal(retry.unchanged,true); assert.equal(retry.saved,true);
        // Actual MD download normalizes named series. Reopen it with no old IDB/cache.
        const persistenceOutput = path.resolve(root, '../artifacts/mermaid-style-persistence-20261207');
        fs.mkdirSync(persistenceOutput, {recursive:true});
        const downloadEvent = page.waitForEvent('download');
        await page.evaluate(saved => downloadMarkdownFile(saved, 'styled-chart.md'), saved);
        const download = await downloadEvent;
        const portablePath = path.join(persistenceOutput, 'styled-chart.md');
        await download.saveAs(portablePath);
        const portable = fs.readFileSync(portablePath, 'utf8');
        assert.doesNotMatch(portable, /line "Trend"/);
        const fresh = await browser.newPage({viewport:{width:1400,height:1000}});
        await fresh.addInitScript(() => {
            const p = Object.getOwnPropertyDescriptor(window,'onload');
            Object.defineProperty(window,'onload',{configurable:true,get(){return p.get.call(window);},set(fn){p.set.call(window,async function(e){try{await fn.call(this,e);}finally{window.testAppReady=true;}});}});
        });
        await fresh.route('**/marked/marked.min.js', route => route.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(root,'vendor/marked/marked.umd.js'))}));
        await fresh.route('**/dist/mermaid.min.js', route => route.fulfill({contentType:'text/javascript',body:fs.readFileSync(process.env.MERMAID_TEST_SCRIPT || path.resolve(root,'../../check/pv-mermaid-proof/mermaid.min.js'))}));
        await fresh.goto('http://127.0.0.1:' + server.address().port);
        await fresh.waitForFunction(() => window.testAppReady && window.MermaidAppearanceXY);
        await fresh.evaluate(async portable => {
            const file = new File([portable], '다른 위치.md', {type:'text/markdown'});
            const text = await new Promise((resolve,reject) => {const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsText(file);});
            loadFromExternalContent(text, file.name, {notebookLmSeparators:false}); if(isEditMode)toggleMode('view');
        }, portable);
        await fresh.waitForFunction(() => document.querySelectorAll('#viewer [data-mdpro-xy-point]').length === 3).catch(async error => {
            console.log('Fresh restore diagnostic', await fresh.evaluate(() => ({content:editorTextarea.value, html:document.querySelector('#viewer')?.innerHTML.slice(0,900), appearance:document.querySelector('.trt-mermaid-wrapper')?.__mdvMermaidAppearance, key:document.querySelector('.trt-mermaid-wrapper') && MermaidAppearanceCustom.sourceKey(document.querySelector('.trt-mermaid-wrapper').dataset.mermaidOriginalSource)}))); throw error;
        });
        const restored = fresh.locator('#viewer .trt-mermaid-wrapper');
        assert.equal(await restored.locator('.line-plot-1 path').evaluate(e => getComputedStyle(e).stroke), 'rgb(170, 85, 0)');
        assert.equal(await restored.locator('.line-plot-1 path').evaluate(e => getComputedStyle(e).strokeWidth), '5px');
        assert.deepEqual(await restored.locator('.line-plot-1 [data-mdpro-xy-label]').allTextContents(), ['2','6','-3']);
        assert.equal(await restored.locator('.bar-plot-0 rect').nth(1).evaluate(e => getComputedStyle(e).fill), 'rgb(0, 204, 68)');
        await fresh.screenshot({path:path.join(persistenceOutput,'fresh-context.png')});
        await fresh.close();
        // Preview-style containers use the same renderer and must restore saved styles.
        await page.evaluate(async saved => {
            const host = document.createElement('div'); host.id = 'xy-preview-proof'; document.body.append(host);
            const pre = document.createElement('pre'), code = document.createElement('code'); code.className = 'language-mermaid';
            code.textContent = MermaidAppearanceSource.blocks(saved)[0].code; pre.append(code); host.append(pre); await MermaidTRT.renderIn(host);
        }, saved);
        assert.equal(await page.locator('#xy-preview-proof [data-mdpro-xy-point]').count(), 3);
        assert.equal(await page.locator('#xy-preview-proof .line-plot-1 path').evaluate(e => getComputedStyle(e).stroke), 'rgb(170, 85, 0)');
        await page.reload(); await page.waitForFunction(() => window.testAppReady && window.InDbStorage?.getDatabase());
        await page.evaluate(async ({saved,id}) => { setCurrentDocumentRef(await MDPStorage.getDocument(id),getActiveStorageMode()); updateContent(saved); if (isEditMode) toggleMode('view'); }, {saved,id:persistedDocId});
        await page.waitForFunction(() => document.querySelectorAll('#viewer [data-mdpro-xy-point]').length === 3);
        assert.equal(await wrapper.locator('.bar-plot-0 rect').nth(1).evaluate(e => getComputedStyle(e).fill), 'rgb(0, 204, 68)');
        await wrapper.getByRole('button', { name: '도표 스타일 조절', exact: true }).click();
        await page.locator('.trt-mermaid-appearance-panel').filter({has: panel}).getByRole('button', {name:'변경 기록',exact:true}).click();
        await page.waitForFunction(() => /변경 기록 \d+건/.test(document.querySelector('#mdpro-mermaid-action-notice')?.textContent));
        await page.screenshot({path:path.join(output, 'action-feedback.png')});
        await set('꾸밀 그래프 계열', '1'); await set('데이터 점 표시', false);
        assert.equal(await wrapper.locator('[data-mdpro-xy-point]').count(), 0);
        await panel.getByRole('button', { name: '선택 계열 초기화', exact: true }).click();
        await page.waitForFunction(() => !document.querySelector('.trt-mermaid-xy select').disabled);
        assert.equal(await wrapper.locator('.line-plot-1 path').evaluate(e => e.style.stroke), '');
        assert.equal(await wrapper.locator('.bar-plot-0 rect').nth(1).evaluate(e => getComputedStyle(e).fill), 'rgb(0, 204, 68)');
        await page.setViewportSize({ width: 390, height: 844 }); await panel.scrollIntoViewIfNeeded();
        assert.ok(await panel.getByLabel('선 형태', {exact:true}).isVisible());
        assert.equal(await panel.getByRole('button',{name:'선택 계열 초기화',exact:true}).evaluate(e => getComputedStyle(e).whiteSpace), 'nowrap');
        await page.screenshot({ path: path.join(output, 'mobile.png') });
        await page.setViewportSize({ width: 1500, height: 1050 });
        await show(mixed.replace('xychart-beta', 'xychart-beta horizontal'));
        await set('값 글자 표시', true); await set('값 글자 위치', 'left');
        assert.equal(await wrapper.locator('[data-mdpro-xy-label]').count(), 3);
        await wrapper.locator('.trt-mermaid-canvas').screenshot({ path: path.join(output, 'horizontal.png') });
        const example = 'xychart-beta\n title "잠재 프로파일별 주요 변수 평균 비교"\n x-axis [P1,P2,P3]\n y-axis "평균 점수" 0 --> 5\n line "변수 A" [4.2,1.5,3.0]\n line "변수 B" [2.1,1.8,3.5]\n line "변수 C" [3.8,1.2,2.5]\n%% points true';
        await show(example); await set('데이터 점 크기', '9');
        assert.deepEqual(await wrapper.locator('.line-plot-0 [data-mdpro-points] circle').evaluateAll(es => es.map(e => e.getAttribute('r'))), ['9','9','9']);
        await set('데이터 점 표시', false); assert.equal(await wrapper.locator('.line-plot-0 circle').count(), 0);
        assert.equal(await wrapper.locator('.line-plot-1 circle').count(), 3);
        await set('선 색', '#cc2255'); await set('선 두께', '3'); await set('선 형태', 'dashed'); await set('데이터 점 표시', true); await set('값 글자 표시', true);
        await wrapper.locator('.trt-mermaid-canvas').screenshot({ path: path.join(output, 'profile.png') });
        await page.locator('.trt-mermaid-appearance-panel').filter({has: panel}).getByRole('button',{name:'초기화',exact:true}).click();
        await page.waitForFunction(() => document.querySelector('#mdpro-mermaid-action-notice')?.textContent.includes('도표 스타일을 초기화했습니다'));
        await show('flowchart LR\n A --> B'); assert.equal(await panel.count(), 0);
        console.log('PASS: panel order, series/bar colors, borders, line patterns/points, value text/positions, independence, SVG/PNG, save/reload, reset, horizontal, mobile, flowchart');
    } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
