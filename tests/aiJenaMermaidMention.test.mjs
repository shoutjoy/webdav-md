import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const source = readFileSync(new URL('../mdpro/AI_App/aiChat/ai-chat.js', import.meta.url), 'utf8');
function setup(loader = async () => 'shared Mermaid SKILL.md') {
  let loads = 0;
  const context = { root: { MermaidAIQuality: { getSystemInstruction: async (...args) => { loads++; return loader(...args); } } }, generationStopRevision: 1,
    assertGenerationActive(revision) { if (revision !== context.generationStopRevision) throw Error('stopped'); } };
  const start = source.indexOf('  function hasMermaidSkillMention('), end = source.indexOf('  function isMermaidOutputRequest(', start);
  vm.runInNewContext(source.slice(start, end) + '\nthis.api = { hasMermaidSkillMention, applyMermaidSkillRequest };', context);
  return { context, api: context.api, loads: () => loads };
}
test('explicit command recognizes case and punctuation, excluding email, code and longer names', () => {
  const { api } = setup();
  for (const text of ['@mermaid', '@MERMAID 그래프', '설명 (@mermaid) 그려줘', '@mermaid로 그려줘']) assert.ok(api.hasMermaidSkillMention(text), text);
  for (const text of ['ordinary mermaid question', 'me@mermaid.com', '@mermaidExtra', '@mermaid-tool', '`@mermaid` 사용법', '```text\n@mermaid\n```', '~~~\n@mermaid\n~~~', '```\n@mermaid']) assert.equal(api.hasMermaidSkillMention(text), false, text);
});
test('all text providers receive the same skill and original request is preserved', async () => {
  const { api, loads } = setup();
  for (const provider of ['aistudio','openai','deepseek','lmstudio','ollama','lemonade','ollama-npu','litertlm','openai-compatible']) {
    const request = { provider, mermaidSkillRequested: true, originalAnswer: true, preserveModelStyle: true, systemInstruction: 'existing policy', messages: [{ role:'user', content:'@mermaid 점을 추가해줘' }] };
    const result = await api.applyMermaidSkillRequest(request);
    assert.equal(result.provider, provider); assert.equal(result.messages, request.messages);
    assert.match(result.systemInstruction, /existing policy[\s\S]*shared Mermaid SKILL.md/);
    assert.equal(result.originalAnswer, false); assert.equal(result.preserveModelStyle, false);
    assert.equal(request.systemInstruction, 'existing policy');
  }
  assert.equal(loads(), 9);
});
test('normal and independent requests do not fetch or change prompts', async () => {
  const { api, loads } = setup();
  for (const request of [{ systemInstruction:'ordinary' }, { mermaidSkillRequested:true, independent:true }]) assert.equal(await api.applyMermaidSkillRequest(request), request);
  assert.equal(loads(), 0);
});
test('continuation retains shared technology but explicitly resumes instead of restarting', async () => {
  const { api } = setup();
  const result = await api.applyMermaidSkillRequest({ mermaidSkillRequested:true, continuation:true });
  assert.match(result.systemInstruction, /shared Mermaid SKILL.md/); assert.match(result.systemInstruction, /끊긴 지점 다음부터만/);
});
test('skill failure and stopping while loading prevent provider execution', async () => {
  const missing = setup(); missing.context.root.MermaidAIQuality = null;
  await assert.rejects(missing.api.applyMermaidSkillRequest({ mermaidSkillRequested:true }), /공통 스킬 모듈/);
  const failing = setup(async () => { throw Error('HTTP 404'); });
  await assert.rejects(failing.api.applyMermaidSkillRequest({ mermaidSkillRequested:true }), /HTTP 404/);
  const stopped = setup(async () => { stopped.context.generationStopRevision++; return 'loaded'; });
  await assert.rejects(stopped.api.applyMermaidSkillRequest({ mermaidSkillRequested:true }), /stopped/);
});
