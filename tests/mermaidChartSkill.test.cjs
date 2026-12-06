const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const file = path.resolve(__dirname, '../mdpro/js/mermaid/mermaid-editor/ai-quality.js');
const doc = fs.readFileSync(path.resolve(path.dirname(file), 'skills/xy-chart/SKILL.md'), 'utf8');
function load(fetch) {
  const root = { document: { currentScript: { src: 'https://app.example/mdpro/js/mermaid/mermaid-editor/ai-quality.js?v=test' } }, fetch: async (url, options) => {
    if (url.includes('/references/')) { const name = new URL(url).pathname.split('/').pop(); return { ok:true, text:async () => fs.readFileSync(path.resolve(path.dirname(file), 'references', name), 'utf8') }; }
    return fetch(url, options);
  } };
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), { window: root, URL });
  return root;
}
test('generation and revision load the actual skill document once and keep existing base policies', async () => {
  const calls = [];
  const root = load(async (...args) => { calls.push(args); return { ok: true, text: async () => doc }; });
  // currentScript disappears before asynchronous model requests.
  root.document.currentScript = null;
  const [generation, revision] = await Promise.all([root.MermaidAIQuality.getSystemInstruction(false), root.MermaidAIQuality.getSystemInstruction(true)]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], 'https://app.example/mdpro/js/mermaid/mermaid-editor/skills/xy-chart/SKILL.md?v=20261207-grammar-1');
  assert.equal(calls[0][1].credentials, 'same-origin');
  assert.ok(generation.startsWith(root.MermaidAIQuality.systemInstruction));
  assert.match(revision, /^You edit existing Mermaid code/);
  assert.match(revision, /Preserve the diagram type, node IDs/);
  assert.ok(!revision.includes('FIRST silently identify'));
  for (const prompt of [generation, revision]) {
    assert.ok(prompt.includes(doc));
    assert.match(prompt, /showDataLabelOutsideBar/);
    assert.match(prompt, /%% points true/);
    assert.match(prompt, /%% bars grouped/);
  }
  await root.MermaidAIQuality.getSystemInstruction(false);
  assert.equal(calls.length, 1);
});
test('missing HTTP skill fails clearly and the next request can retry', async () => {
  let calls = 0;
  const root = load(async () => ++calls === 1 ? { ok: false, status: 404 } : { ok: true, text: async () => doc });
  await assert.rejects(root.MermaidAIQuality.getSystemInstruction(false), /차트 생성 규칙.*HTTP 404/);
  assert.ok((await root.MermaidAIQuality.getSystemInstruction(true)).includes(doc));
  assert.equal(calls, 2);
});
test('network and empty document failures clear the cache rather than silently dropping rules', async () => {
  let calls = 0;
  const root = load(async () => { calls++; if (calls === 1) throw Error('network down'); return { ok: true, text: async () => calls === 2 ? '  ' : doc }; });
  await assert.rejects(root.MermaidAIQuality.getSystemInstruction(false), /network down/);
  await assert.rejects(root.MermaidAIQuality.getSystemInstruction(false), /비어 있습니다/);
  assert.ok((await root.MermaidAIQuality.getSystemInstruction(false)).includes(doc));
  assert.equal(calls, 3);
});
test('no captured browser script URL rejects with an actionable failure', async () => {
  const root = load(async () => { throw Error('must not fetch'); });
  // A different root with no currentScript simulates a broken loading integration.
  const broken = { document: { currentScript: null }, fetch: root.fetch };
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), { window: broken, URL });
  await assert.rejects(broken.MermaidAIQuality.getSystemInstruction(false), /로드 경로/);
});
