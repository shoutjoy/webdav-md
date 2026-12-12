import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
function setup(fetch) {
 const data=new Map(), c=vm.createContext({localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},fetch,setTimeout,clearTimeout,DOMException});
 vm.runInContext(readFileSync(new URL('../mdpro/js/model-token-settings.js',import.meta.url),'utf8'),c);
 return c.AIModelTokens;
}
const c={provider:'openai-compatible',profile:'groq',baseUrl:'https://fixture.test/v1',model:'test'};
test('model/endpoint profiles are independent and metadata caps output',()=>{
 const api=setup(); api.save(c,{maxTokens:12000});
 assert.equal(api.describe(c,{max_completion_tokens:5000}).maxTokens,5000);
 assert.equal(api.describe({...c,model:'other'}).maxTokens,8192);
 assert.equal(api.describe({...c,baseUrl:'https://other.test'}).maxTokens,8192);
 assert.equal(api.describe({...c,profile:'openrouter'}).maxTokens,8192);
});
test('budget applies account and context limits without mutating continuation messages',()=>{
 const api=setup();api.save(c,{maxTokens:9000,accountOutputTokens:1000,contextTokens:3000});
 const messages=[{role:'user',content:'original'},{role:'assistant',content:'partial'},{role:'user',content:'continue'}];
 const body={messages,max_tokens:9000};api.budget(c,body,{},()=>500);
 assert.equal(body.max_tokens,1000);assert.equal(body.messages,messages);
 assert.throws(()=>api.budget(c,body,{},()=>4000),/컨텍스트/);
});
test('explicit OTPM error reduces request once and persists account limit',async()=>{
 const requests=[], tokenBody={max_tokens:6000};
 const api=setup(async(_url,options)=>{requests.push(JSON.parse(options.body));return requests.length===1?new Response(JSON.stringify({error:{message:'Request too large on output tokens per minute (OTPM): Limit 1000, Requested 6000. expected output tokens exceed'}}),{status:413}):new Response('{}');});
 const response=await api.fetchChat(c,'https://fixture.test',{body:JSON.stringify({model:'test',max_tokens:6000}),tokenBody});
 assert.equal(response.status,200);assert.equal(requests[1].max_tokens,1000);assert.equal(tokenBody.max_tokens,1000);assert.equal(api.describe(c).accountOutputTokens,1000);
});
test('authentication and combined TPM failures are not retried as output limits',async()=>{
 for(const status of [401,413]){let count=0;const api=setup(async()=>{count++;return new Response('tokens per minute (TPM): Limit 1000, Requested 6000',{status});});
 await api.fetchChat(c,'x',{body:'{"max_tokens":6000}'});assert.equal(count,1);assert.equal(api.describe(c).accountOutputTokens,0);}
});
test('rate-limit wait is abortable before a second request',async()=>{
 let count=0;const controller=new AbortController();const api=setup(async()=>{count++;return new Response('Rate limit reached on output tokens per minute (OTPM): Limit 1000, Used 875, Requested 537. Please try again in 24.72s',{status:429});});
 const task=api.fetchChat(c,'x',{body:'{"max_tokens":537}',signal:controller.signal},()=>controller.abort());
 await assert.rejects(task,{name:'AbortError'});assert.equal(count,1);
});

test('unknown API limit allows a manually configured larger budget',()=>{const api=setup();api.save(c,{automatic:false,maxTokens:64000});assert.equal(api.describe(c).maxTokens,64000);});
test('API maximum and cached metadata survive automatic mode and model switches',()=>{const api=setup();api.rememberModels({provider:'groq',baseUrl:c.baseUrl},[{id:c.model,max_completion_tokens:32000,context_window:131072}]);assert.equal(api.describe(c).maxTokens,32000);assert.equal(api.describe(c).quickMaxTokens,32000);assert.equal(api.describe({...c,model:'other'}).maxTokens,8192);});
