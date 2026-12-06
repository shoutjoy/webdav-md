const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const base = path.resolve(__dirname, '../mdpro/js/mermaid/mermaid-editor');
function setup() {
  const fetched = [];
  const root = { document:{ currentScript:{ src:'https://app.example/mermaid-editor/ai-quality.js' } }, fetch:async url => {
    fetched.push(url); const relative = new URL(url).pathname.split('/mermaid-editor/')[1];
    return { ok:true, text:async () => fs.readFileSync(path.join(base, relative), 'utf8') };
  } };
  const context = { window:root, URL };
  vm.runInNewContext(fs.readFileSync(path.join(base, '../mermaid-extensions.js'), 'utf8'), context);
  vm.runInNewContext(fs.readFileSync(path.join(base, 'ai-quality.js'), 'utf8'), context);
  return { api:root.MermaidAIQuality, fetched };
}
const parse = async source => { if (/INVALID|badSyntax/.test(source)) throw Error('Parse error line 3: INVALID'); return { diagramType:'test' }; };
const fenced = code => '```mermaid\n' + code + '\n```';
test('prompts contain pinned official native syntax and the app skill, selecting relevant types', async () => {
  const { api, fetched } = setup();
  const prompt = await api.getSystemInstruction(false, { prompt:'시퀀스 다이어그램을 그려줘' });
  assert.match(prompt, /OFFICIAL_MERMAID_GRAMMAR version=11.14.0/);
  assert.match(prompt, /sequenceDiagram/); assert.match(prompt, /JENA_ME_CHART_SKILL/);
  assert.ok(fetched.some(url => url.includes('/references/sequence.md')));
  assert.ok(!fetched.some(url => url.includes('/references/xychart.md')));
  await api.getSystemInstruction(true, { source:'xychart-beta\nline [1,2]' });
  assert.ok(fetched.some(url => url.includes('/references/xychart.md')));
  assert.equal(fetched.filter(url => url.includes('/references/general.md')).length, 1);
});
test('validation checks every block and rejects unclosed or nested text-only examples', async () => {
  const { api } = setup();
  assert.equal((await api.validateOutput(fenced('flowchart TD\nA-->B') + '\n' + fenced('flowchart TD\nINVALID'), parse)).valid, false);
  assert.equal((await api.validateOutput('```mermaid\nflowchart TD\nA-->B', parse)).valid, false);
  assert.equal((await api.validateOutput('````text\n' + fenced('flowchart TD\nA-->B') + '\n````', parse)).checked, 0);
});
test('invalid stream drafts are withheld; one parser-guided correction is checked before publication', async () => {
  const { api } = setup(), calls = [], events = [];
  const request = { systemInstruction:'official base', messages:[{ role:'user',content:'draw my data' }], onStreamEvent:event => events.push(event) };
  const result = await api.completeWithValidation(request, { parse, complete:async next => {
    calls.push(next); next.onStreamEvent({ type:'message.delta',content:'INVALID DRAFT' });
    return { text:fenced(calls.length === 1 ? 'flowchart TD\nINVALID' : 'flowchart TD\nA-->B') };
  } });
  assert.equal(calls.length, 2); assert.match(calls[1].systemInstruction, /OFFICIAL_MERMAID_GRAMMAR/);
  assert.match(calls[1].messages.at(-1).content, /Parse error line 3/);
  assert.equal(result.mermaidValidation.repaired, true);
  assert.deepEqual(events.filter(e => e.type === 'message.delta').map(e => e.content), [result.text]);
});
test('persistent errors stop after two attempts, retaining the rejected output for diagnostics', async () => {
  const { api } = setup(); let calls = 0, streamed = false;
  await assert.rejects(api.completeWithValidation({ onStreamEvent:() => { streamed = true; } }, { parse, complete:async () => { calls++; return { text:fenced('flowchart TD\nINVALID') }; } }), error => !!error.invalidOutput && /통과하지 못해 적용하지/.test(error.message));
  assert.equal(calls, 2); assert.equal(streamed, false);
});
test('correction cannot pass by changing chart type or XY data/customization', async () => {
  for (const replacement of ['flowchart TD\nA-->B', 'xychart-beta\nline [9,9]\n%% points true', 'xychart-beta\nline [1,2]']) {
    const { api } = setup(); let calls = 0;
    await assert.rejects(api.completeWithValidation({}, { parse, complete:async () => ({ text:fenced(++calls === 1 ? 'xychart-beta\nline [1,2]\n%% points true\nINVALID' : replacement) }) }), /변경했습니다/);
  }
});
test('continuation validates the combined prefix while returning only the requested tail', async () => {
  const { api } = setup();
  const result = await api.completeWithValidation({ mermaidValidationPrefix:'```mermaid\nflowchart TD\nA' }, { parse, complete:async () => ({ text:'-->B\n```' }) });
  assert.equal(result.text, '-->B\n```'); assert.equal(result.mermaidValidation.valid, true);
});
test('unreadable images and cancellation do not trigger a syntax-repair model call', async () => {
  const { api } = setup(); let calls = 0;
  await assert.rejects(api.completeWithValidation({}, { parse, complete:async () => { calls++; return { text:'IMAGE_UNREADABLE' }; } }), /읽지 못했습니다/);
  assert.equal(calls, 1);
  calls = 0;
  await assert.rejects(api.completeWithValidation({}, { parse, assertActive:() => { throw Error('stopped'); }, complete:async () => { calls++; } }), /stopped/);
  assert.equal(calls, 0);
});
