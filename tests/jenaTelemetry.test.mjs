import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../mdpro/js/app.js',import.meta.url),'utf8');
function fn(name){const match=new RegExp('^(?:async )?function '+name+'\\(','m').exec(source);const rest=source.slice(match.index);return rest.slice(0,rest.indexOf('\n}')+2);}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function runtime(fetcher){
  const events=[],timers=new Map();let next=0;
  const context=vm.createContext({AbortController,DOMException,TextDecoder,window:{},fetch:fetcher,
    setTimeout:(callback,ms)=>{const id=++next;timers.set(id,{callback,ms});return id;},clearTimeout:id=>timers.delete(id),
    openAICompatibleRequestUrl:(_connection,path)=>'http://local/'+path,openAICompatibleHeaders:()=>({}),
    estimateAIChatTokens:()=>10,readOpenAICompatibleError:async response=>'HTTP '+response.status});
  vm.runInContext(fn('fetchModelTokenChat')+fn('watchLemonadeModelLoad')+fn('streamOpenAICompatibleChat')+fn('streamNPUChat'),context);
  return {context,events,timers,start:signal=>context.watchLemonadeModelLoad({provider:'lemonade'},'text-model',signal,event=>events.push(event)),async poll(){const entry=[...timers].find(([,value])=>value.ms===1000);assert.ok(entry);timers.delete(entry[0]);await entry[1].callback();await tick();}};
}
test('cold model observation reports start and loaded without invented percentages',async()=>{
  let loaded=false,calls=0;
  const state=runtime(async()=>{calls++;return Response.json({all_models_loaded:loaded?[{model_name:'text-model',loaded:true,backend_alive:true}]:[]});});
  const stop=state.start();await tick();
  assert.equal(state.events[0].type,'model_load.start');assert.equal(state.events[0].progress,undefined);
  loaded=true;await state.poll();assert.equal(state.events.at(-1).type,'model_load.end');assert.equal(calls,2);
  stop();assert.equal(state.timers.size,0);
});
test('warm model and unsupported health cause no false model loading or repeated polling',async()=>{
  for(const health of [{all_models_loaded:[{model_name:'text-model'}]},{}]){
    const state=runtime(async()=>Response.json(health));state.start();await tick();assert.equal(state.events.length,0);assert.equal(state.timers.size,0);
  }
});
test('abort prevents late health results and removes polling timers',async()=>{
  let release;const state=runtime(()=>new Promise(resolve=>{release=resolve;})),controller=new AbortController();
  state.start(controller.signal);controller.abort();release(Response.json({all_models_loaded:[]}));await tick();
  assert.equal(state.events.length,0);assert.equal(state.timers.size,0);
});
test('inference preserves real server speed statistics and cleans health observation',async()=>{
  const state=runtime(async url=>url.endsWith('/health')?Response.json({all_models_loaded:[{model_name:'text-model'}]}):new Response('data: '+JSON.stringify({choices:[{delta:{content:'실제 본문'}}],usage:{completion_tokens:12,decoding_speed_tps:24.5}})+'\n\ndata: [DONE]\n\n',{headers:{'Content-Type':'text/event-stream'}}));
  const result=await state.context.streamOpenAICompatibleChat({provider:'lemonade'},{model:'text-model',messages:[],max_tokens:100},undefined,event=>state.events.push(event));
  assert.equal(result.text,'실제 본문');assert.equal(state.events.find(event=>event.type==='chat.end').result.stats.tokens_per_second,24.5);assert.equal(state.timers.size,0);
});

test('unsupported health cannot fail an otherwise successful inference',async()=>{
  const state=runtime(async url=>{if(url.endsWith('/health'))throw Error('unsupported health');return new Response('data: '+JSON.stringify({choices:[{delta:{content:'본문 유지'}}]})+'\n\ndata: [DONE]\n\n',{headers:{'Content-Type':'text/event-stream'}});});
  const result=await state.context.streamOpenAICompatibleChat({provider:'lemonade'},{model:'text-model',messages:[]},undefined,event=>state.events.push(event));
  assert.equal(result.text,'본문 유지');assert.equal(state.events.some(event=>event.type==='model_load.start'),false);assert.equal(state.timers.size,0);
});

test('Lemonade FLM retains native streaming transport and forwards server speed',async()=>{
  const state=runtime(async()=>Response.json({all_models_loaded:[{model_name:'flm-model'}]}));
  state.context.requestLocalAITextStream=async(_url,_options,onChunk)=>onChunk('data: '+JSON.stringify({choices:[{delta:{content:'NPU 본문'}}],usage:{completion_tokens:8,decoding_speed_tps:13.5}})+'\n\ndata: [DONE]\n\n');
  const result=await state.context.streamNPUChat({model:'flm-model'},{provider:'ollama-npu',baseUrl:'http://local',contextLength:8192,maxGen:100},undefined,event=>state.events.push(event));
  assert.equal(result.text,'NPU 본문');assert.equal(state.events.find(event=>event.type==='chat.end').result.stats.tokens_per_second,13.5);assert.equal(state.timers.size,0);
});
