const { chromium } = require('C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
(async () => {
 const {createServer}=await import('vite');
 const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'});await server.listen();
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-features=OverlayScrollbar']});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:1000},serviceWorkers:'block'});
  await page.goto(server.resolvedUrls.local[0]+'mdpro/index.html?webdav=1',{waitUntil:'networkidle'});
  await page.waitForFunction(()=>window.__mdproAppInitialized===true,{},{timeout:60000});
  await page.evaluate(()=>{updateContent(Array.from({length:150},(_,i)=>`문서 ${i+1}\n\n`).join(''));toggleMode('edit');});
  await page.waitForTimeout(800);
  for (const mode of ['edit','view','a4-edit','a4-view','mobile-edit','mobile-view']) {
   if(mode==='mobile-edit') await page.setViewportSize({width:390,height:900});
   await page.evaluate(a4=>{toggleMode('edit');updateContent((a4?'<!-- mdpro-a4: portrait -->\n':'')+Array.from({length:150},(_,i)=>`문서 ${i+1}\n\n`).join(''));},mode.startsWith('a4'));
   const view=mode.endsWith('view');
   await page.evaluate(m=>toggleMode(m),view?'view':'edit');await page.waitForTimeout(800);
   const target=page.locator(view?'#viewer-container':'#content-viewport');
   await target.evaluate(el=>{el.scrollTop=0;});await page.waitForTimeout(80);
   const thumb=page.locator('#document-scrollbar-thumb');
   const r=await thumb.boundingBox();assert(r,mode+' has thumb');
   const source=await page.locator('#viewer-edit-ta').inputValue();
   const checkSource=async stage=>assert.equal((await page.locator('#viewer-edit-ta').inputValue()).length,source.length,mode+' source '+stage);
   await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();
   // Pointer capture keeps dragging when the mouse leaves the narrow track.
   await page.mouse.move(r.x-100,r.y+r.height/2+180,{steps:20});await page.mouse.up();
   const down=await target.evaluate(el=>el.scrollTop);assert(down>300,mode+' dragged down: '+down);
   await checkSource('down');
   const r2=await thumb.boundingBox();
   await page.mouse.move(r2.x+r2.width/2,r2.y+r2.height/2);await page.mouse.down();
   await page.mouse.move(r2.x+r2.width/2,r2.y+r2.height/2-100,{steps:15});await page.mouse.up();
   assert(await target.evaluate(el=>el.scrollTop)<down,mode+' dragged up');
   await checkSource('up');
   await thumb.focus();await page.keyboard.press('End');await page.waitForTimeout(100);
   assert(await target.evaluate(el=>Math.abs(el.scrollTop-(el.scrollHeight-el.clientHeight)))<2,mode+' End');
   await checkSource('End');
   await page.keyboard.press('Home');await page.waitForTimeout(100);assert.equal(await target.evaluate(el=>el.scrollTop),0);
   await checkSource('Home');
   if(!mode.startsWith('mobile')) {
    await page.locator('[data-scroll-jump="bottom"]').click();
    await page.waitForFunction(id=>document.getElementById(id).scrollTop>300,view?'viewer-container':'content-viewport',{timeout:5000});
    await page.waitForTimeout(1500);
   } else {
    // MobileUI intentionally hides the existing jump rail.
    await thumb.focus();await page.keyboard.press('End');
   }
   await checkSource('jump');
   const track=await page.locator('#document-scrollbar').boundingBox();
   const beforeWheel=await target.evaluate(el=>el.scrollTop);
   await page.mouse.move(track.x+8,track.y+40);await page.mouse.wheel(0,-200);await page.waitForTimeout(200);
   assert(await target.evaluate(el=>el.scrollTop)<beforeWheel,mode+' wheel over rail');
   const finalThumb=await thumb.boundingBox();
   assert(finalThumb.y+finalThumb.height <= (mode.startsWith('mobile')?792:1000),mode+' thumb stays above bottom controls');
   assert.equal(await thumb.evaluate(el=>document.elementFromPoint(el.getBoundingClientRect().x+5,el.getBoundingClientRect().y+el.getBoundingClientRect().height/2)===el),true,mode+' thumb remains reachable');
   assert.equal(await page.locator('#viewer-edit-ta').inputValue(),source,mode+' source preserved');
   if(view) assert.match(await page.locator('#viewer').innerText(),/문서 150/,mode+' rendered content');
   assert.equal(await page.locator('#document-scrollbar').evaluate(el=>el.classList.contains('is-dragging')),false);
   fs.mkdirSync('artifacts/document-scrollbar-20261207',{recursive:true});
   await page.screenshot({path:`artifacts/document-scrollbar-20261207/${mode}.png`});
   console.log('PASS',mode,'drag down/up outside rail, keyboard, wheel, desktop jump, source preserved');
  }
  await page.evaluate(()=>{toggleMode('edit');updateContent('짧은 문서');});await page.waitForTimeout(600);
  assert.equal(await page.locator('#document-scrollbar').isVisible(),false);
  console.log('PASS short document hides rail');
 }finally{await browser.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
