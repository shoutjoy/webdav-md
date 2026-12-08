const { chromium } = require('C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
(async () => {
 const {createServer}=await import('vite');
 const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});await server.listen();
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const output=path.resolve('artifacts/image-large-preview-20261207');fs.mkdirSync(output,{recursive:true});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  await page.goto(server.resolvedUrls.local[0]+'mdpro/index.html?webdav=1',{waitUntil:'networkidle'});
  await page.waitForFunction(()=>typeof applyImageInsertDataUrl==='function');
  const source=await page.evaluate(()=>{
   const canvas=document.createElement('canvas');canvas.width=1800;canvas.height=360;
   const c=canvas.getContext('2d');c.fillStyle='white';c.fillRect(0,0,1800,360);c.fillStyle='black';c.font='60px serif';c.fillText('Probability Matrix = [ P(Data | P1) ... P(Data | Pk) ]',40,190);
   const data=canvas.toDataURL();openImageInsertModal();applyImageInsertDataUrl(data,'matrix.png');return data;
  });
  const controls=await page.locator('#image-insert-panel button').count();
  for(const dock of [false,true]) {
   if(dock)await page.click('#image-insert-dock-button');
   const pending=page.waitForEvent('popup');
   if(dock){await page.locator('#img-insert-preview').focus();await page.keyboard.press('Enter');}
   else await page.click('#img-insert-preview');
   const popup=await pending;
   await popup.waitForFunction(()=>document.querySelector('img')?.naturalWidth===1800);
   assert.equal(await popup.locator('img').getAttribute('src'),source);
   assert.equal(await popup.evaluate(()=>window.opener),null);
   await popup.getByRole('button',{name:'100%',exact:true}).click();
   assert.equal(Math.round((await popup.locator('img').boundingBox()).width),1800);
   await popup.getByRole('button',{name:'확대 +',exact:true}).click();
   assert.equal(Math.round((await popup.locator('img').boundingBox()).width),2250);
   await popup.getByRole('button',{name:'축소 −',exact:true}).click();
   assert.equal(Math.round((await popup.locator('img').boundingBox()).width),1800);
   await popup.getByRole('button',{name:'화면 맞춤',exact:true}).click();
   assert((await popup.locator('img').boundingBox()).width<=await popup.evaluate(()=>innerWidth));
   await popup.screenshot({path:path.join(output,dock?'dock-popup.png':'popup.png')});
   const closed=popup.waitForEvent('close');
   try {
    if(dock)await popup.getByRole('button',{name:'닫기',exact:true}).click();else await popup.keyboard.press('Escape');
   } catch(error) { if(!popup.isClosed())throw error; }
   await closed;
   assert.equal(await page.locator('#img-insert-preview').getAttribute('src'),source);
   assert.equal(await page.locator('#image-insert-panel button').count(),controls);
  }
  await page.evaluate(()=>{window.originalOpen=window.open;window.open=()=>null;openImageInsertLargePreview();window.open=window.originalOpen;});
  assert.match(await page.textContent('#img-insert-status'),/팝업 차단/);
  await page.setViewportSize({width:390,height:900});
  await page.locator('#img-insert-preview-clear').scrollIntoViewIfNeeded();
  await page.screenshot({path:path.join(output,'clear-mobile.png')});
  await page.getByRole('button',{name:'미리보기 이미지 지우기',exact:true}).click();
  assert.equal(await page.locator('#img-insert-preview').getAttribute('src'),null);
  assert.equal(await page.locator('#img-insert-preview').isVisible(),false);
  assert.equal(await page.locator('#img-insert-url').inputValue(),'');
  assert.equal(await page.evaluate(()=>imageInsertCurrentDataUrl),'');
  await page.evaluate(data=>applyImageInsertDataUrl(data,'again.png'),source);
  assert.equal(await page.locator('#img-insert-preview').isVisible(),true);
  await page.locator('#img-insert-preview-clear').click();
  assert.equal(await page.evaluate(()=>openImageInsertLargePreview()),false);
  console.log('PASS: popup/Dock click and keyboard, original pixels, zoom/fit, Escape/close, source/control preservation, blocked popup, cleared input');
 }finally {await browser.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
