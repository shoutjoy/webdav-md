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
            await page.waitForFunction(()=>{const w=document.querySelector('#viewer .trt-mermaid-wrapper');return w?.dataset.mermaidOriginalSource.includes('315.6')&&w.querySelector('svg');});
        };
        const code = 'xychart-beta\n    title "BIC 값에 따른 잠재 프로파일 수 탐색"\n    x-axis "잠재 프로파일 수 (K)" [2, 3, 4, 5, 6]\n    y-axis "BIC 값" 260 --> 330\n    line [315.6, 288.9, 275.4, 292.1, 310.8]';
        const verify = async page => {
            assert.equal(await page.locator('#viewer [data-mdpro-xy-style-layer] circle').count(),5);
            assert.deepEqual(await page.locator('#viewer [data-mdpro-xy-style-layer] text').allTextContents(),['315.6','288.9','275.4','292.1','310.8']);
            assert.equal(await page.locator('#viewer .line-plot-0 path').evaluate(e=>getComputedStyle(e).stroke),'rgb(0, 0, 255)');
        };
        for(const [name, block] of [
            ['tagged','```mermaid\n'+code+'\n```'],
            ['untagged','```\n'+code+'\n```'],
            ['crlf',('```mermaid\n'+code+'\n```').replace(/\n/g,'\r\n')],
            ['indented','  ```mermaid\n'+code.split('\n').map(s=>'  '+s).join('\n')+'\n  ```']
        ]) {
            const page=await ready();
            try {
                await show(page,'# 테스트\n\n'+block+'\n\n끝 문장');
                const w=page.locator('#viewer .trt-mermaid-wrapper');
                await w.getByRole('button',{name:'도표 스타일 조절',exact:true}).click();
                const panel=page.locator('.trt-mermaid-xy');
                const set=async(label,value)=>{
                    const field=panel.getByLabel(label,{exact:true});
                    await field.evaluate((e,value)=>{if(e.type==='checkbox')e.checked=value;else e.value=value;e.dispatchEvent(new Event('change'));},value);
                    await page.waitForFunction(()=>!document.querySelector('#viewer .trt-mermaid-wrapper').__mdvMermaidThemeRequest);
                };
                await set('선 색','#0000ff');await set('데이터 점 표시',true);await set('값 글자 표시',true);await set('값 글자 크기','18');
                await verify(page);
                await page.getByRole('button',{name:'코드에 적용',exact:true}).click();
                await page.waitForFunction(()=>editorTextarea.value.includes('%% MDPRO appearance values')&&document.querySelector('#viewer .trt-mermaid-wrapper svg'));
                const saved=await page.evaluate(()=>editorTextarea.value);
                assert.equal((saved.match(/%% MDPRO appearance values/g)||[]).length,1);
                assert.match(saved,/"color":"#0000ff"/);assert.match(saved,/"points":true/);assert.match(saved,/"labels":true/);assert.match(saved,/"fontSize":18/);
                assert.ok(saved.startsWith('# 테스트\n\n'));assert.ok(saved.endsWith('\n\n끝 문장'));
                await verify(page);
                await w.getByRole('button',{name:'코드보기',exact:true}).click();
                assert.match(await w.locator('.trt-mermaid-code-panel').innerText(),/%% MDPRO appearance values/);
                assert.match(await page.locator('#mdpro-mermaid-action-notice').innerText(),/적용/);
                if(name==='untagged'){
                    const out=path.resolve(root,'../artifacts/mermaid-source-apply-20261207');fs.mkdirSync(out,{recursive:true});
                    await w.screenshot({path:path.join(out,'bic-with-metadata.png')});fs.writeFileSync(path.join(out,'bic-with-metadata.md'),saved);
                    const fresh=await ready();try{await show(fresh,saved);await verify(fresh);}finally{await fresh.close();}
                }
                console.log('PASS '+name+': actual Apply button stores metadata, code view and chart keep values/colors/points');
            }finally{await page.close();}
        }
    } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error=>{console.error(error);process.exitCode=1;});
