import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../mdpro/js/webdav-host-bridge.js',import.meta.url),'utf8');
function fixture(host, ready=true){
 const sent=[],listeners=new Map(),editor={value:'# 새 문서\n본문'};let seq=0;
 const parent={postMessage:(data,origin)=>sent.push({data,origin})};
 const window={__webdavHostDocument:host,__mdproAppInitialized:ready,parent,
  addEventListener(type,fn){const list=listeners.get(type)||[];list.push(fn);listeners.set(type,list);},
  dispatchEvent(event){for(const fn of listeners.get(event.type)||[])fn(event);},
  loadFromExternalContent(content){editor.value=content;return content;}};
 const ctx=vm.createContext({window,URLSearchParams,crypto:{randomUUID:()=>String(++seq)},
  location:{search:'?webdav=1',origin:'https://mdpro.example'},
  document:{readyState:'loading',documentElement:{},addEventListener(){},getElementById:id=>id==='viewer-edit-ta'?editor:null},
  MutationObserver:class{observe(){}},MessageEvent:class{constructor(type,data){this.type=type;Object.assign(this,data);}},
  setTimeout(){return ++seq;},clearTimeout(){},setInterval(){}});
 vm.runInContext(src,ctx);sent.length=0;
 const message=data=>window.dispatchEvent({type:'message',data,origin:'https://mdpro.example',source:parent});
 const ack=()=>{const {data}=sent.at(-1);message({...data,type:'webdav-document-save-result',ok:true});};
 return {window,sent,message,ack,editor};
}
test('explicit Save As on a new document keeps full text and no invented path',()=>{
 const f=fixture(null);assert.equal(f.window.saveCurrentDocumentToWebDavAs(),true);
 assert.equal(f.sent[0].data.type,'webdav-save-document-as');assert.equal(f.sent[0].data.path,'');assert.equal(f.sent[0].data.content,'# 새 문서\n본문');
});
test('missing target never silently converts ordinary save or save-and-close to Save As',async()=>{
 for(const closeAfterSave of [false,true]){const f=fixture(null);assert.equal(await f.window.saveCurrentDocumentToWebDav({closeAfterSave}),false);assert.equal(f.sent.length,0);}
});
test('a lost public global retains the exact bound source path for save and close',async()=>{
 const f=fixture({path:'/notes/a.md',fileName:'a.md'});f.window.__webdavHostDocument=null;
 const task=f.window.saveCurrentDocumentToWebDav({closeAfterSave:true});
 assert.equal(f.sent[0].data.type,'webdav-save-document-and-close');assert.equal(f.sent[0].data.path,'/notes/a.md');f.ack();assert.equal(await task,true);
 f.window.saveCurrentDocumentToWebDavAs();assert.equal(f.sent.at(-1).data.type,'webdav-save-document-as');
});
test('explicit local/new document detachment never resurrects the former WebDAV path',async()=>{
 const f=fixture({path:'/notes/a.md',fileName:'a.md'});f.window.detachWebDavHostDocument();
 assert.equal(await f.window.saveCurrentDocumentToWebDav({closeAfterSave:true}),false);assert.equal(f.sent.length,0);assert.equal(f.window.getWebDavHostDocument(),null);
});
test('early opens retain only the latest document and block writes until startup applies it',async()=>{
 const f=fixture(null,false);
 f.message({type:'webdav-open-document',path:'/old.md',fileName:'old.md',content:'old'});
 f.message({type:'webdav-open-document',path:'/latest.md',fileName:'latest.md',content:'latest'});
 assert.equal(await f.window.saveCurrentDocumentToWebDav({closeAfterSave:true}),false);assert.equal(f.sent.length,0);
 assert.equal(f.editor.value,'# 새 문서\n본문');
 f.window.__mdproAppInitialized=true;f.window.dispatchEvent({type:'mdpro-app-initialized'});
 assert.equal(f.editor.value,'latest');assert.equal(f.window.getWebDavHostDocument().path,'/latest.md');
 const task=f.window.saveCurrentDocumentToWebDav();assert.equal(f.sent.at(-1).data.content,'latest');f.ack();assert.equal(await task,true);
});

test('a delayed close message cannot detach a different currently opened document',()=>{
 const f=fixture({path:'/notes/a.md',fileName:'a.md'});
 f.message({type:'webdav-open-document',path:'/notes/b.md',fileName:'b.md',content:'B'});
 f.message({type:'webdav-document-closed',path:'/notes/a.md'});
 assert.equal(f.window.getWebDavHostDocument().path,'/notes/b.md');
 f.message({type:'webdav-document-closed',path:'/notes/b.md'});
 assert.equal(f.window.getWebDavHostDocument(),null);
});

test('core editor readiness opens queued WebDAV content while DB startup remains pending',async()=>{
 const f=fixture(null,false);
 f.message({type:'webdav-open-document',path:'/remote.md',fileName:'remote.md',content:'remote content'});
 f.window.__mdproEditorReady=true;f.window.dispatchEvent({type:'mdpro-editor-ready'});
 assert.equal(f.window.__mdproAppInitialized,false);assert.equal(f.editor.value,'remote content');
 f.editor.value='edited before DB startup';
 f.message({type:'webdav-open-document',preserveCurrentEdits:true,path:'/remote.md',fileName:'remote.md',content:'remote content'});
 assert.equal(f.editor.value,'edited before DB startup');
 const task=f.window.saveCurrentDocumentToWebDav();assert.equal(f.sent.at(-1).data.content,'edited before DB startup');f.ack();assert.equal(await task,true);
});
