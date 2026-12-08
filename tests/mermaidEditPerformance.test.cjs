const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('mdpro/js/mermaid/mermaid-editor/app.js', 'utf8');
const renderSource = source.slice(source.indexOf('let activePreviewRender ='), source.indexOf('\nfunction isErrorSvg'));
const tick = () => new Promise(resolve => setImmediate(resolve));
function harness() {
  const calls = [], pending = [];
  const context = {
    editor: { value: 'flowchart LR\nA-->B' }, previewDarkMode: false,
    renderTimer: null, renderSeq: 0, clearTimeout,
    MermaidAIQuality: { repairSyntax: async code => ({ code, changed: false }) },
    preprocessMermaidSourceForRender: source => ({ source }),
    renderDiv: { innerHTML: '<svg>previous</svg>', textContent: '', querySelector: () => null },
    errorDiv: { style: {}, textContent: '' }, window: {},
    removeMermaidErrorArtifacts() {}, applyMermaidPreviewTheme() {},
    isErrorSvg: () => false, restoreSankeyAliasLabels() {}, polishRenderedMermaidSvg() {}, applyPreviewScale() {},
    showError(message) { context.errorDiv.textContent = message; },
    mermaid: { render(id, code) { calls.push(code); return new Promise((resolve, reject) => pending.push({ resolve, reject })); }, run() { throw Error('unexpected fallback'); } }
  };
  vm.createContext(context); vm.runInContext(renderSource, context);
  return { context, calls, pending };
}
test('editing burst keeps one active render plus latest source, retaining previous preview', async () => {
  const { context: c, calls, pending } = harness();
  const first = c.render(); await tick();
  assert.equal(c.renderDiv.innerHTML, '<svg>previous</svg>');
  for (let i = 0; i < 100; i++) { c.editor.value = 'flowchart LR\nA-->B' + i; c.render(); }
  assert.equal(calls.length, 1);
  pending.shift().resolve({ svg: '<svg>stale</svg>' }); await tick();
  assert.equal(c.renderDiv.innerHTML, '<svg>previous</svg>');
  assert.equal(calls.length, 2); assert.equal(calls[1], c.editor.value);
  pending.shift().resolve({ svg: '<svg>latest</svg>' }); await first;
  assert.equal(c.renderDiv.innerHTML, '<svg>latest</svg>');
});
test('typing before debounce fires discards old SVG and stale failures without fallback', async () => {
  const { context: c, pending } = harness();
  const first = c.render(); await tick();
  c.editor.value = 'new code'; pending.shift().reject(Error('old syntax error')); await first;
  assert.equal(c.errorDiv.textContent, '');
  assert.equal(c.renderDiv.innerHTML, '<svg>previous</svg>');
  const next = c.render(); await tick(); pending.shift().resolve({ svg: '<svg>new</svg>' }); await next;
  assert.equal(c.renderDiv.innerHTML, '<svg>new</svg>');
});
test('theme changes discard an in-flight SVG', async () => {
  const { context: c, pending } = harness();
  const first = c.render(); await tick(); c.previewDarkMode = true;
  pending.shift().resolve({ svg: '<svg>wrong theme</svg>' }); await first;
  assert.equal(c.renderDiv.innerHTML, '<svg>previous</svg>');
});
test('observer ignores SVG/style mutations but detects new Markdown and mixed batches', () => {
  const script = fs.readFileSync('mdpro/js/mermaid/mermaid_render.js', 'utf8');
  const observeSource = script.slice(script.indexOf('    function observeViewer()'), script.indexOf('\n    function init()'));
  let callback, scheduled = 0;
  const c = { document: { getElementById: () => ({}) }, debounce: () => () => scheduled++,
    MutationObserver: class { constructor(fn) { callback = fn; } observe() {} } };
  vm.runInNewContext(observeSource + '\nobserveViewer();', c);
  const record = inside => ({ target: { nodeType: 1, closest: () => inside ? {} : null } });
  assert.equal(scheduled, 1);
  for (let i = 0; i < 100; i++) callback([record(true)]);
  assert.equal(scheduled, 1);
  callback([record(false)]); assert.equal(scheduled, 2);
  callback([record(true), record(false)]); assert.equal(scheduled, 3);
});
