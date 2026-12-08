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
        const ready = async () => {
            const page = await browser.newPage({ viewport:{width:1500,height:1050} });
            await page.addInitScript(() => {
                localStorage.setItem('md_viewer_mermaid_display_mode','fixed');localStorage.setItem('md_viewer_indb_enabled','true');
                const p=Object.getOwnPropertyDescriptor(window,'onload');Object.defineProperty(window,'onload',{configurable:true,get(){return p.get.call(window)},set(fn){p.set.call(window,async function(e){try{await fn.call(this,e)}finally{window.testAppReady=true}})}});
            });
            await page.route('**/marked/marked.min.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(root,'vendor/marked/marked.umd.js'))}));
            await page.route('**/dist/mermaid.min.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.resolve(root,'../../check/pv-mermaid-proof/mermaid.min.js'))}));
            await page.goto('http://127.0.0.1:'+server.address().port);
            await page.waitForFunction(()=>window.testAppReady&&window.MermaidAppearanceSource&&InDbStorage.getDatabase());
            return page;
        };
        const show = async (page, text) => {
            await page.evaluate(text=>{updateContent(text);if(isEditMode)toggleMode('view');},text);
            await page.waitForFunction(()=>{const w=document.querySelector('#viewer .trt-mermaid-wrapper[data-mermaid-original-source*="4.2"]');return w?.querySelector('svg');});
        };
        const code='xychart-beta\n    title "잠재 프로파일별 주요 변수 평균 비교"\n    x-axis [P1, P2, P3]\n    y-axis "평균 점수" 0 --> 5\n    line "변수 A" [4.2, 1.5, 3.0]\n    line "변수 B" [2.1, 1.8, 3.5]\n    line "변수 C" [3.8, 1.2, 2.5]\n\n\n\n\n%%    legend ["변수 A", "변수 B", "변수 C"]';
        const fenced='```mermaid\n'+code+'\n```';
        const colors=['#ffa500','#0047ff','#ff4500'];
        const selected=page=>page.locator('#viewer .trt-mermaid-wrapper[data-mermaid-original-source*="4.2"]');
        const verify=async page=>{
            const plot=selected(page);
            assert.equal(await plot.locator('[data-mdpro-xy-style-layer] circle').count(),9);
            assert.deepEqual(await plot.locator('[data-mdpro-xy-style-layer] text').allTextContents(),['4.2','1.5','3.0','2.1','1.8','3.5','3.8','1.2','2.5']);
            assert.deepEqual(await plot.locator('.line-plot-0 path,.line-plot-1 path,.line-plot-2 path').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).stroke)),['rgb(255, 165, 0)','rgb(0, 71, 255)','rgb(255, 69, 0)']);
        };
        const other='- [ ] 확인\n- [x] 완료\n\n```mermaid\nxychart-beta\nline [315.6,288.9,275.4]\n```\n\n';
        const commented=code.replace('\n\n\n\n\n%%','\n  <!-- bar "변수 A" [4.2,1.5,3]\n    bar "변수 B" [2.1,1.8,3.5]\n    bar "변수 C" [3.8,1.2,2.5] -->\n\n%%');
        for(const [name,doc] of [
            ['plain',fenced],
            ['blockquote',fenced.split('\n').map(l=>'> '+l).join('\n')],
            ['list','- 항목\n\n'+fenced.split('\n').map(l=>'    '+l).join('\n')],
            ['nested-list-quote','- 항목\n\n'+fenced.split('\n').map(l=>'    > '+l).join('\n')],
            ['css-multiple-charts',other+fenced.replace('```mermaid','```css')],
            ['loose-task-chart',other+'- [x] 그래프\n\n'+fenced.split('\n').map(l=>'    '+l).join('\n')],
            ['hidden-bars-multiple-charts',other+'```mermaid\n'+commented+'\n```']
        ]) {
            const page=await ready();try{
                await show(page,doc);
                let w=selected(page);
                await w.getByRole('button',{name:'도표 스타일 조절',exact:true}).click();
                const active=page.locator('.trt-mermaid-appearance-panel:not([hidden])');
                const panel=active.locator('.trt-mermaid-xy');
                const set=async(label,value)=>{
                    await panel.getByLabel(label,{exact:true}).evaluate((e,value)=>{if(e.type==='checkbox')e.checked=value;else e.value=value;e.dispatchEvent(new Event('change'));},value);
                    await page.waitForFunction(()=>!document.querySelector('#viewer .trt-mermaid-wrapper[data-mermaid-original-source*="4.2"]').__mdvMermaidThemeRequest);
                };
                for(let i=0;i<3;i++){
                    await panel.getByLabel('꾸밀 그래프 계열',{exact:true}).selectOption(String(i));
                    await set('선 색',colors[i]);await set('데이터 점 표시',true);await set('값 글자 표시',true);
                    await set('선 형태',['dashed','dotted','solid'][i]);
                }
                await verify(page);
                await active.getByRole('button',{name:'코드에 적용',exact:true}).click();
                await page.waitForFunction(()=>editorTextarea.value.includes('%% MDPRO appearance values')&&document.querySelector('#viewer .trt-mermaid-wrapper svg'));
                const saved=await page.evaluate(()=>editorTextarea.value);
                if(doc.startsWith(other))assert.ok(saved.startsWith(other),'other chart and task list unchanged');
                if(name==='hidden-bars-multiple-charts')assert.ok(saved.includes('<!-- bar "변수 A"'),'hidden code retained');
                assert.equal((saved.match(/%% MDPRO appearance values/g)||[]).length,1);
                const settings=await w.evaluate(w=>MermaidAppearanceSource.readAppearance(w.dataset.mermaidOriginalSource).xy.series);
                assert.equal(settings.length,3);assert.ok(settings.every(s=>s.points&&s.labels));
                await verify(page);
                await w.getByRole('button',{name:'코드보기',exact:true}).click();
                assert.match(await w.locator('.trt-mermaid-code-panel').innerText(),/"points":true/);
                assert.doesNotMatch(await page.locator('#mdpro-mermaid-action-notice').innerText(),/실패/);
                const fresh=await ready();try{await show(fresh,saved);await verify(fresh);}finally{await fresh.close();}
                if(name==='blockquote'){
                    const out=path.resolve(root,'../artifacts/mermaid-line-metadata-20261207');fs.mkdirSync(out,{recursive:true});
                    await w.screenshot({path:path.join(out,'three-series-with-metadata.png')});fs.writeFileSync(path.join(out,'three-series-with-metadata.md'),saved);
                }
                console.log('PASS '+name+': real controls + Apply save 3 styles, 9 dots/values, fresh context restore');
            }finally{await page.close();}
        }
    }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
