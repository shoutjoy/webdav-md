import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const bridge = readFileSync(new URL('../mdpro/js/webdav-host-bridge.js', import.meta.url), 'utf8');
const host = readFileSync(new URL('../src/components/MdproEditor.jsx', import.meta.url), 'utf8');
const block = host.slice(host.indexOf("        if (event.data.type === 'webdav-save-document'"), host.indexOf("        if (event.data.type === 'webdav-save-document-as'"));

function fixture(save) {
    const listeners = new Map(), timers = new Map(), requests = [], saved = [], editor = {value:'styled document'};
    let seq = 0;
    const frameWindow = {postMessage(data) { listeners.get('message')?.({data, origin:'https://mdpro.test', source:parent}); }};
    const ctx = vm.createContext({URLSearchParams, crypto:{randomUUID:()=>String(++seq)},
        location:{search:'?webdav=1',origin:'https://mdpro.test'},
        document:{documentElement:{},addEventListener(){},getElementById:()=>editor},
        MutationObserver:class{observe(){}}, setInterval(){},
        setTimeout(fn){const id=++seq;timers.set(id,fn);return id;},clearTimeout(id){timers.delete(id);},
        window:{addEventListener(type, fn){listeners.set(type,fn);},__webdavHostDocument:{path:'/chart.md',fileName:'chart.md'}},
    });
    const hostCtx = vm.createContext({window:{location:{origin:'https://mdpro.test'}},
        documentRef:{current:{selectedFile:{remotePath:'/chart.md'}}},
        callbacksRef:{current:{async onSave(content,path){saved.push({content,path});return await save(content,path);}}},
        mdproFrameRef:{current:{contentWindow:frameWindow}}});
    vm.runInContext('function receive(event){' + block + '}', hostCtx);
    const parent = {postMessage(data) { requests.push(data);hostCtx.receive({data,source:frameWindow}); }};
    ctx.window.parent = parent;
    vm.runInContext(bridge,ctx);
    return {ctx,listeners,timers,requests,saved,frameWindow,parent,hostCtx};
}

test('style save waits for the host write and an acknowledgement of the exact content', async () => {
    let finish;
    const f=fixture(()=>new Promise(resolve=>{finish=resolve;}));
    let completed=false;
    const task=f.ctx.window.persistMermaidStylesToWebDav().then(result=>{completed=true;return result;});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(completed,false);
    assert.deepEqual(f.saved,[{content:'styled document',path:'/chart.md'}]);
    const req=f.requests.at(-1);
    f.listeners.get('message')({source:f.parent,origin:'https://wrong.test',data:{type:'webdav-document-save-result',requestId:req.requestId,path:req.path,content:req.content,ok:true}});
    assert.equal(completed,false);
    finish(true);
    assert.equal((await task).saved,true);
});

test('host false/throw and document switches reject rather than announce successful save', async () => {
    for(const mode of ['false','throw','switched']){
        const f=fixture(()=>{if(mode==='throw')throw Error('offline');return false;});
        if(mode==='switched')f.hostCtx.documentRef.current.selectedFile.remotePath='/other.md';
        await assert.rejects(f.ctx.window.persistMermaidStylesToWebDav(),/저장|offline|변경/);
        if(mode==='switched')assert.equal(f.saved.length,0);
    }
});

test('unbound documents do not invent a WebDAV path', async () => {
    const f=fixture(()=>true);f.ctx.window.detachWebDavHostDocument();
    await assert.rejects(f.ctx.window.persistMermaidStylesToWebDav(),/원본 WebDAV/);
    assert.equal(f.saved.length,0);
});

test('ordinary WebDAV save waits for the actual host write and returns its result', async () => {
    let finish;
    const f=fixture(()=>new Promise(resolve=>{finish=resolve;}));
    let completed=false;
    const task=f.ctx.window.saveCurrentDocumentToWebDav().then(result=>{completed=true;return result;});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(completed,false);
    assert.equal(f.requests.at(-1).type,'webdav-save-document');
    finish(true);
    assert.equal(await task,true);
    for(const mode of ['false','throw','switched']) {
        const failed=fixture(()=>{if(mode==='throw')throw Error('offline');return false;});
        if(mode==='switched')failed.hostCtx.documentRef.current.selectedFile.remotePath='/other.md';
        assert.equal(await failed.ctx.window.saveCurrentDocumentToWebDav({closeAfterSave:true}),false);
        assert.equal(failed.requests.at(-1).type,'webdav-save-document-and-close');
    }
});

test('ordinary save without a path preserves content and does not open Save As', async () => {
    const f=fixture(()=>true);f.ctx.window.detachWebDavHostDocument();
    assert.equal(await f.ctx.window.saveCurrentDocumentToWebDav(),false);
    assert.equal(f.requests.some(r=>r.type==='webdav-save-document-as'),false);
    assert.equal(f.saved.length,0);
});

test('a completed save of the former path cannot close the newly selected document',async()=>{
 let finish;let closed=0;
 const f=fixture(()=>new Promise(resolve=>finish=resolve));
 f.hostCtx.callbacksRef.current.onClose=()=>closed++;
 f.hostCtx.callbacksRef.current.onShowDocumentExplorer=()=>{};
 const task=f.ctx.window.saveCurrentDocumentToWebDav({closeAfterSave:true});
 await new Promise(resolve=>setImmediate(resolve));
 f.hostCtx.documentRef.current.selectedFile.remotePath='/other.md';finish(true);
 assert.equal(await task,true);assert.equal(closed,0);
});
