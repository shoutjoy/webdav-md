import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../mdpro/js/app.js',import.meta.url),'utf8');
test('live view serializes renders and follows only the document end',async()=>{
 let release;let calls=0;const viewport={scrollTop:17,scrollHeight:1200,clientHeight:200};
 const c=vm.createContext({currentMarkdown:'abc',isEditMode:false,console,setTimeout,requestAnimationFrame:fn=>setTimeout(fn,0),getActiveScrollTarget:()=>viewport,renderMarkdown:async()=>{calls++;if(calls===1)await new Promise(r=>release=r);}});
 vm.runInContext(source.slice(source.indexOf('// Serialize live view renders'),source.indexOf('let realtimeDocFollowFrame')),c);
 const first=c.scheduleRealtimeDocViewRender(3);await c.scheduleRealtimeDocViewRender(3);assert.equal(calls,1);release();await first;assert.equal(calls,2);assert.equal(viewport.scrollTop,1000);
 viewport.scrollTop=42;await c.scheduleRealtimeDocViewRender(1);assert.equal(viewport.scrollTop,42);
});
test('stream preserves view mode and FLM quick fields stay conditional',()=>{
 const start=source.slice(source.indexOf('function startRealtimeDocStream'),source.indexOf('let aiChatDocumentViewFollowEnd'));
 assert.doesNotMatch(start,/toggleMode\('edit'\)/);
 assert.match(source,/if \(isEditMode\) followRealtimeDocCaret\(caret\);\s*else scheduleRealtimeDocViewRender\(caret\)/);
 assert.match(source,/connection.provider === 'lemonade-flm' && !enableThinking/);
 assert.match(source,/requestBody.think = false; requestBody.reasoning_effort = 'none'/);
});
