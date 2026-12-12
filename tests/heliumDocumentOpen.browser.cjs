const assert=require('node:assert/strict');
const fs=require('node:fs'); const path=require('node:path');
const {chromium}=require('C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const {createServer,preview}=await import('vite');
 const production=process.env.BUILT_APP==='1';
 const server=production?await preview({root:path.resolve(__dirname,'..'),preview:{host:'127.0.0.1',port:0}}):await createServer({root:path.resolve(__dirname,'..'),server:{host:'127.0.0.1',port:0}});
 if(!production)await server.listen();
 const output=path.resolve(__dirname,'../artifacts/helium-document-open-20261212');fs.mkdirSync(output,{recursive:true});const results=[];
 let browser;
 try {
  browser=await chromium.launch({channel:'chrome',headless:true});
  for(const storageMode of ['blocked','denied','late']){
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1440,height:950},userAgent:'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'});
  let failWrites=false;const errors=[]; page.on('pageerror',e=>{errors.push(e.message);console.log('pageerror',e.message);});
  const target='/검증/기존.md';const files=new Map([[target,'# 원본\n저장 검증']]);const dirs=new Set(['/','/검증']);const requests=[];
  await page.route('https://fixture.invalid/**',async route=>{
   const req=route.request(),p=decodeURIComponent(new URL(req.url()).pathname).replace(/\/$/,'')||'/',method=req.method();requests.push([method,p]);
   const send=(status,body='',contentType='text/plain')=>route.fulfill({status,body,contentType,headers:{'Access-Control-Allow-Origin':'*'}});
   if(method==='OPTIONS')return send(204);
   if(method==='MKCOL'){dirs.add(p);return send(201);}
   if(method==='PUT'&&p===target&&failWrites)return send(423,'Locked');
   if(method==='PUT'){files.set(p,req.postData()||'');return send(201);}
   if(!files.has(p)&&!dirs.has(p))return send(404);
   if(method==='GET')return send(200,files.get(p)||'');
   if(method==='PROPFIND'){
    const children=req.headers()['depth']==='0'?[]:[...dirs,...files.keys()].filter(x=>x!==p&&(x.slice(0,x.lastIndexOf('/'))||'/')===p);
    return send(207,`<d:multistatus xmlns:d="DAV:">${[p,...children].map(x=>`<d:response><d:href>${encodeURI(x)}</d:href><d:propstat><d:prop><d:displayname>${x.split('/').pop()}</d:displayname><d:resourcetype>${dirs.has(x)?'<d:collection/>':''}</d:resourcetype><d:getcontentlength>${Buffer.byteLength(files.get(x)||'')}</d:getcontentlength></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response>`).join('')}</d:multistatus>`,'application/xml');
   }
   return send(405);
  });
  if(process.env.BASELINE==='1')await page.route(/\/mdpro\/js\/(app|webdav-host-bridge)\.js/,route=>{
   const file=route.request().url().includes('/webdav-host-bridge.js')?'mdpro/js/webdav-host-bridge.js':'mdpro/js/app.js';
   const original=require('node:child_process').execFileSync('git',['show','bedc73c:'+file],{cwd:path.resolve(__dirname,'..'),encoding:'utf8',maxBuffer:16*1024*1024});
   return route.fulfill({body:original,contentType:'text/javascript'});
  });
  await page.route(/\/js\/inDB\/inDB\.js/,route=>{
   const original=fs.readFileSync(path.resolve(__dirname,'../mdpro/js/inDB/inDB.js'),'utf8');
   const injected=original.replace('function initDB() {',`function initDB() { window.testStorageEntered=true; if('${storageMode}'==='denied')return Promise.reject(Error('Synthetic storage denied')); return new Promise(resolve=>window.releaseStorage=()=>resolve(realInitDB())); }\nfunction realInitDB() {`);
   return route.fulfill({body:injected,contentType:'text/javascript'});
  });
  await page.addInitScript(()=>{sessionStorage.setItem('webdav-viewer-active-session',JSON.stringify({url:'https://fixture.invalid',username:'synthetic',password:'synthetic'}));localStorage.setItem('md_viewer_indb_enabled','true');window.showSaveFilePicker=undefined;});
  await page.route('**/marked/marked.min.js',r=>r.fulfill({path:path.resolve(__dirname,'../mdpro/vendor/marked/marked.umd.js'),contentType:'text/javascript'}));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}${production?'/webdav-md/':'/'}?document=${encodeURIComponent(target)}&server=https%3A%2F%2Ffixture.invalid`,{waitUntil:'load'});
  await page.waitForSelector('iframe[title="MDPRO 문서 편집기"]',{timeout:30000});
  const frame=await (await page.locator('iframe[title="MDPRO 문서 편집기"]').elementHandle()).contentFrame(); await frame.waitForURL('**/*webdav=1*');
  await frame.waitForFunction(()=>window.testStorageEntered,null,{timeout:5000});
  await frame.waitForFunction(()=>document.getElementById('viewer-edit-ta')?.value === '# 원본\n저장 검증',null,{timeout:5000}).catch(async error=>{if(process.env.BASELINE==='1')fs.writeFileSync(path.join(output,'before.json'),JSON.stringify(await frame.evaluate(()=>({storageEntered:window.testStorageEntered,editorReady:!!window.__mdproEditorReady,appReady:!!window.__mdproAppInitialized,text:document.getElementById('viewer-edit-ta')?.value,bound:window.__webdavHostDocument})),null,2));throw error;});
  assert.equal(await frame.evaluate(()=>!!window.__mdproAppInitialized),false);
  if(storageMode==='late'){
   await frame.evaluate(()=>{updateContent('# 초기화 전 수정');document.getElementById('viewer-edit-ta').dispatchEvent(new Event('input',{bubbles:true}));window.releaseStorage();});
   await frame.waitForFunction(()=>window.__mdproAppInitialized===true);
   assert.equal(await frame.evaluate(()=>document.getElementById('viewer-edit-ta').value),'# 초기화 전 수정');
  }
  const bound=await frame.evaluate(()=>({host:window.__webdavHostDocument,text:document.getElementById('viewer-edit-ta')?.value,ready:window.__mdproAppInitialized}));
  await page.screenshot({path:path.join(output,`opened-storage-${storageMode}.png`)});
  await frame.waitForSelector('#header-webdav-save-button');
  await frame.evaluate(()=>{updateContent('# 수정\n실제 부모 저장');document.getElementById('viewer-edit-ta').dispatchEvent(new Event('input',{bubbles:true}));});
  await frame.evaluate(()=>window.__webdavHostDocument=null);
  await frame.locator('#header-save-file-button').click();
  await page.getByText('원본 위치에 저장했습니다: '+target,{exact:true}).waitFor();
  assert.equal(files.get(target),'# 수정\n실제 부모 저장');
  await frame.locator('#viewer-edit-ta').focus();
  const shortcutSaved=page.waitForResponse(r=>r.url().startsWith('https://fixture.invalid/')&&decodeURIComponent(new URL(r.url()).pathname)===target&&r.request().method()==='PUT'&&r.status()===201);
  await page.keyboard.press('Control+s');
  await shortcutSaved;
  failWrites=true;
  assert.equal(await frame.evaluate(()=>saveCurrentDocumentToWebDav({closeAfterSave:true})),false);
  assert.equal(await page.locator('#save-as-title').count(),0);
  failWrites=false;
  await frame.evaluate(()=>{window.__webdavHostDocument=null;});
  await frame.getByRole('button',{name:'WebDAV 저장 메뉴',exact:true}).click();
  await frame.locator('[data-action="save-close"]').click();
  assert.equal(await page.locator('#save-as-title').count(),0);
  assert.equal(files.get(target),'# 수정\n실제 부모 저장');
  await page.waitForFunction(()=>document.querySelector('.mdpro-stage-title')?.textContent==='WebDAV에서 문서를 선택하세요');
  await frame.waitForFunction(()=>getWebDavHostDocument()===null&&document.getElementById('viewer-edit-ta').value==='');
  assert.equal(await frame.evaluate(()=>saveCurrentDocumentToWebDav({closeAfterSave:true})),false);
  assert.equal(await page.locator('#save-as-title').count(),0);
  results.push({storageMode,bound,requests,errors,source:files.get(target),saveAsDialogs:await page.locator('#save-as-title').count()});
  await page.screenshot({path:path.join(output,`closed-storage-${storageMode}.png`)});
  await page.close();
  }
  fs.writeFileSync(path.join(output,'result.json'),JSON.stringify({production,runtime:'Windows Chrome, simulated Linux UA, no local file picker, real React/iframe/SDK with intercepted synthetic WebDAV only',results},null,2));
  console.log('PASS WebDAV document open and save with blocked/denied/late browser DB');
 }finally{await browser?.close();if(production){server.httpServer.closeAllConnections();await new Promise(resolve=>server.httpServer.close(resolve));}else await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
