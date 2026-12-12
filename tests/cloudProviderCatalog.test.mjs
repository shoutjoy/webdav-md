import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
function setup() {
    const data = new Map();
    const ctx = vm.createContext({localStorage:{getItem:k=>data.get(k) ?? null,setItem:(k,v)=>data.set(k,v)},setTimeout,clearTimeout});
    for (const name of ['cloud-provider-catalog','model-token-settings']) vm.runInContext(readFileSync(new URL('../mdpro/js/'+name+'.js',import.meta.url),'utf8'),ctx);
    return {api:ctx.AIModelTokens, catalog:ctx.CloudAIProviders,data};
}
const c={provider:'openai-compatible',profile:'groq',baseUrl:'https://api.groq.com/openai/v1',model:'qwen/qwen3.8-27b'};
test('Groq exact model gets official limits and mode budgets; custom hosts cannot inherit them',()=>{
    const {api}=setup(), spec=api.describe(c);
    assert.equal(spec.maxTokens,16384);assert.equal(spec.contextTokens,131072);
    assert.deepEqual([spec.fastMaxTokens,spec.quickMaxTokens,spec.reasoningMaxTokens],[16384,16384,16384]);
    assert.equal(api.describe({...c,baseUrl:'https://custom.test'}).knownMaximum,0);
    assert.equal(api.describe({...c,profile:'openrouter'}).knownMaximum,0);
});
test('model API overrides catalog; metadata survives switching and fresh requests',()=>{
    const {api,data}=setup();
    api.rememberModels({provider:c.profile,baseUrl:c.baseUrl},[{id:c.model,max_output_tokens:12000,context_window:64000,api_key:'never-cache'}]);
    assert.equal(api.describe(c).maxTokens,12000);assert.equal(api.describe(c).contextTokens,64000);
    assert(![...data.values()].join('').includes('never-cache'));
    assert.equal(api.describe({...c,model:'other'}).knownMaximum,0);
});
test('OpenRouter and Mistral metadata fields create separate profiles for every model',()=>{
    const {api}=setup(), connection={provider:'openrouter',baseUrl:'https://openrouter.ai/api/v1'};
    api.rememberModels(connection,[{id:'a',top_provider:{max_completion_tokens:3000,context_length:6000}},{id:'b',max_context_length:16000}]);
    const a=api.describe({provider:'openai-compatible',profile:connection.provider,baseUrl:connection.baseUrl,model:'a'});
    assert.equal(a.maxTokens,3000);assert.equal(a.contextTokens,6000);assert.equal(a.quickMaxTokens,3000);
    const b=api.describe({provider:'openai-compatible',profile:connection.provider,baseUrl:connection.baseUrl,model:'b'});
    assert.equal(b.contextTokens,16000);assert.match(b.source,/모델 API/);
});
test('manual overrides survive metadata refresh and automatic reset restores new limits',()=>{
    const {api}=setup();api.save(c,{automatic:false,maxTokens:5000,quickMaxTokens:1700,contextTokens:32000});
    api.rememberModels({provider:c.profile,baseUrl:c.baseUrl},[{id:c.model,max_completion_tokens:10000,context_window:64000}]);
    assert.equal(api.describe(c).maxTokens,5000);assert.equal(api.describe(c).quickMaxTokens,1700);
    api.save(c,{...api.read(c),automatic:true});assert.equal(api.describe(c).maxTokens,10000);assert.equal(api.describe(c).contextTokens,64000);
});
test('actual body respects output, remaining context and account limits without losing messages',()=>{
    const {api}=setup();api.save(c,{automatic:false,maxTokens:6000,contextTokens:3000,accountOutputTokens:1000});
    const messages=[{role:'user',content:'prompt'}], body={messages,max_tokens:40000};
    api.budget(c,body,undefined,()=>2500);assert.equal(body.max_tokens,372);assert.equal(body.messages,messages);
    assert.throws(()=>api.budget(c,body,undefined,()=>3000),/컨텍스트/);
});
test('all preset clouds have HTTPS key links, local and direct presets have no invented key link',()=>{
    const {catalog}=setup();
    for (const id of ['exaone','orcarouter','openrouter','groq','together','mistral','xai','perplexity','cerebras','fireworks']) assert.match(catalog.providers[id][1],/^https:\/\//);
    assert.equal(catalog.providers.llamacpp,undefined);assert.equal(catalog.providers['openai-compatible'],undefined);
});
