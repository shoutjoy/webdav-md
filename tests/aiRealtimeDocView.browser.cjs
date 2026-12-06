const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const {createServer}=await import('vite');const server=await createServer({plugins:[{name:'jena-test-shell',configureServer(s){s.middlewares.use('/jena-test-shell',(_req,res)=>{res.setHeader('Content-Type','text/html');res.end('<iframe id="fixture" src="/mdpro/index.html?webdav=1" style="width:1200px;height:900px"></iframe>');});}}],server:{host:'127.0.0.1',port:5217},logLevel:'error'});await server.listen();
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jena-cdp-'));
 const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:'ignore'});
 let ws;
 try{
  for(let n=0;n<100&&!fs.existsSync(path.join(dir,'DevToolsActivePort'));n++)await delay(100);
  const port=fs.readFileSync(path.join(dir,'DevToolsActivePort'),'utf8').split('\n')[0];
  const targets=await (await fetch('http://127.0.0.1:'+port+'/json')).json();
  ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
  let id=0;const pending=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}});
  const send=(method,params={})=>new Promise((resolve,reject)=>{pending.set(++id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
  let evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
  await send('Page.enable');await send('Page.navigate',{url:'http://127.0.0.1:5217/jena-test-shell'});await delay(500);
  const parentEvaluate=evaluate; evaluate=expression=>parentEvaluate('document.getElementById("fixture").contentWindow.eval('+JSON.stringify(expression)+')');
  for(let n=0;n<100;n++){if(await evaluate('window.__mdproAppInitialized === true'))break;await delay(100);}
  await evaluate(`updateContent('원본 본문');toggleMode('view');AIChatBridge.startRealtimeDocStream({target:'document-end'});AIChatBridge.writeRealtimeDocStreamChunk('\\n## 실시간 제목\\n\\n첫 번째 문장');`);
  for(let n=0;n<100;n++){if(await evaluate(`document.querySelector('#viewer h2')?.textContent==='실시간 제목'`))break;await delay(100);}
  assert.equal(await evaluate('isEditMode'),false);
  assert(await evaluate(`document.getElementById('viewer').textContent.includes('첫 번째 문장')`));
  assert(await evaluate('!!activeRealtimeDocStream'));
  await evaluate(`AIChatBridge.writeRealtimeDocStreamChunk('\\n\\n두 번째 문장 **강조**');`);
  for(let n=0;n<100;n++){if(await evaluate(`document.querySelector('#viewer strong, #viewer b')?.textContent==='강조'`))break;await delay(100);}
  assert.equal(await evaluate(`document.querySelector('#viewer strong, #viewer b')?.textContent`),'강조');
  await evaluate(`AIChatBridge.writeRealtimeDocStreamChunk('\\n\\n중지 직전 문장');AIChatBridge.cancelRealtimeDocStream();`);
  for(let n=0;n<100;n++){if(await evaluate(`document.getElementById('viewer').textContent.includes('중지 직전 문장')`))break;await delay(100);}
  assert.equal(await evaluate('isEditMode'),false);
  assert.equal(await evaluate('activeRealtimeDocStream'),null);
  assert(await evaluate(`document.getElementById('viewer').textContent.includes('중지 직전 문장')`));
  await evaluate(`AIChatBridge.startRealtimeDocStream({target:'document-end'});AIChatBridge.writeRealtimeDocStreamChunk('임시');AIChatBridge.finishRealtimeDocStream('최종 정리 문장');`);
  for(let n=0;n<100;n++){if(await evaluate(`document.getElementById('viewer').textContent.includes('최종 정리 문장')`))break;await delay(100);}
  assert(await evaluate(`document.getElementById('viewer').textContent.includes('최종 정리 문장')`));
  assert.equal(await evaluate('isEditMode'),false);
  console.log('PASS: view mode stays active; heading and bold render before completion; cancel flushes pending chunk; finish renders final answer');
 }finally{if(ws)ws.close();chrome.kill();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});