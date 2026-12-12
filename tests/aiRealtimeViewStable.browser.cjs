const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../mdpro');
const output=path.resolve(__dirname,'../artifacts/jena-view-stable-20261211');

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const results = [];
  try {
    for (const mobile of [false, true]) {
      const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 }, userAgent: mobile ? 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Mobile Chrome/131.0 Safari/537.36' : undefined });
      await context.addInitScript(() => {
        localStorage.setItem('md_viewer_indb_enabled', 'true');
        const descriptor = Object.getOwnPropertyDescriptor(window, 'onload');
        Object.defineProperty(window, 'onload', { configurable: true, get() { return descriptor.get.call(window); }, set(fn) { descriptor.set.call(window, async function (event) { try { await fn.call(this, event); } finally { window.testAppReady = true; } }); } });
      });
      await context.route('**/*', route => {
        const url = new URL(route.request().url());
        let file;
        if (url.hostname === 'jena.test') file = path.join(root, decodeURIComponent(url.pathname));
        else if (url.href.includes('marked/marked.min.js')) file = path.join(root, 'vendor/marked/marked.umd.js');
        else if (url.href.includes('mathjax')) file = path.join(root, 'vendor/mathjax/tex-mml-svg.min.js');
        else if (url.hostname === 'unpkg.com' && url.pathname.includes('lucide')) return route.fulfill({ contentType: 'text/javascript', body: 'window.lucide={createIcons(){}};' });
        else return route.abort();
        if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: '' });
        return route.fulfill({ path: file, contentType: ({ '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm' })[path.extname(file)] || 'application/octet-stream' });
      });
      const page = await context.newPage(), errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto('http://jena.test/index.html', { waitUntil: 'load' });
      await page.waitForFunction(()=>window.testAppReady&&window.InDbStorage?.getDatabase());
      await page.waitForFunction(()=>document.getElementById('toast')?.getAttribute('aria-hidden')==='true');
      for(const mode of ['reading','following','interrupt']){
        await page.evaluate(async mode=>{
          window.viewSource=Array.from({length:65},(_,i)=>`문단 ${i} 읽기 위치를 보존하는 내용입니다. `+'본문 내용 '.repeat(12)+(i%10===0?'\n\n수식: \\(\\frac{a+b}{c} = 2\\)':'')).join('\n\n');
          updateContent(viewSource);if(isEditMode)toggleMode('view');await renderMarkdown({force:true});
          for(let i=0;i<6;i++)await new Promise(resolve=>requestAnimationFrame(resolve));
          const target=getActiveScrollTarget();
          target.scrollTop=mode==='reading'?Math.min(850,target.scrollHeight-target.clientHeight):target.scrollHeight-target.clientHeight;
          window.readingAnchorText=[...viewer.querySelectorAll('p')].find(p=>p.textContent.startsWith('문단 ')&&p.getBoundingClientRect().top>=target.getBoundingClientRect().top+15)?.textContent;
          window.viewSamples=[];window.interrupted=false;window.sampling=true;window.sampleTarget=target;
          function sample(){if(!sampling)return;viewSamples.push({top:target.scrollTop,height:target.scrollHeight,client:target.clientHeight,left:target.scrollLeft,id:target.id,min:viewer.style.minHeight,realHeight:viewer.offsetHeight,anchorTop:[...viewer.querySelectorAll('p')].find(p=>p.textContent===window.readingAnchorText)?.getBoundingClientRect().top,interrupted:window.interrupted});requestAnimationFrame(sample);}sample();
          startRealtimeDocStream({target:'document-end'});
          for(let i=0;i<16;i++){if(mode==='interrupt'&&i===6){target.dispatchEvent(new WheelEvent('wheel',{deltaY:-300,bubbles:true}));target.scrollTop=500;window.interrupted=true;}writeRealtimeDocStreamChunk('추가 문단 '+i+' 화면 위치를 유지합니다. '+('새 내용 '.repeat(12))+'\n\n');await new Promise(resolve=>setTimeout(resolve,110));}
          finishRealtimeDocStream();
        },mode);
        await page.waitForFunction(()=>!aiChatDocumentViewRenderRunning&&!aiChatDocumentViewRenderRequested);
        const result=await page.evaluate(()=>{sampling=false;return {samples:viewSamples,source:getCurrentTocMarkdown(),math:document.querySelectorAll('#viewer mjx-container').length,style:sampleTarget.style.cssText};});
        const tops=result.samples.map(sample=>sample.top);
        if(mode==='reading'){const anchors=result.samples.map(sample=>sample.anchorTop).filter(Number.isFinite);assert.ok(anchors.length>10,'reading anchor exists');assert.ok(Math.max(...anchors)-Math.min(...anchors)<=1,'visible paragraph must not move during rendering');}
        if(mode==='reading')assert.ok(Math.max(...tops)-Math.min(...tops)<=1,'reading offset must remain stable: '+JSON.stringify(result.samples.slice(0,8)));
        else if(mode==='interrupt')assert.ok(result.samples.filter(sample=>sample.interrupted).every(sample=>Math.abs(sample.top-500)<=1),'manual scroll must not be stolen');
        else for(let i=1;i<tops.length;i++)assert.ok(tops[i]>=tops[i-1]-1,'following must not jump backward: '+JSON.stringify(tops));
        assert.equal(result.math,7);assert.ok(result.source.includes('추가 문단 15'));
        assert.ok(!result.style.includes('overflow-anchor'));assert.ok(!result.style.includes('scroll-behavior'));
        await page.screenshot({path:path.join(output,(mobile?'mobile':'desktop')+'-'+mode+'.png')});
        results.push({mobile,mode,...result});
      }
      assert.deepEqual(errors,[]);await context.close();
    }
    fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(results,null,2));console.log('PASS stable reading, manual scroll and monotonic tail following: desktop/mobile, common math renderer');
  } finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
