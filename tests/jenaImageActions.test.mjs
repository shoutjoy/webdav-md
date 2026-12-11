import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const code = readFileSync(new URL('../mdpro/js/jena-image-actions.js', import.meta.url), 'utf8');
function load(extra = {}) {
  const context = vm.createContext({console, ...extra});
  vm.runInContext(code, context);
  return context.JenaImageActions;
}
const raw = '![sample](image.png)';
const record = {start: 7, end: 7 + raw.length, raw, src: 'image.png'};
test('mixed prose and Markdown tables are recorded without executing returned HTML', () => {
  const api = load();
  const source = 'Before\n' + raw + '\nAfter';
  const output = api.insertTranscript(source, record, '```md\n본문\n\n| A | B |\n| --- | --- |\n| 1 | <br>2 |\n<script>alert(1)</script>\n```');
  assert.match(output, /본문\n\n\| A \| B \|/);
  assert.match(output, /\| 1 \| <br>2 \|/);
  assert.match(output, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.ok(output.endsWith('\n\nAfter'));
  assert.throws(() => api.insertTranscript(source.replace('sample', 'changed'), record, 'text'), /원문 위치/);
  assert.throws(() => api.cleanTranscript('  '), /비어/);
});
test('HTML wrappers, linked images and table rows stay whole before transcript insertion', () => {
  const api = load();
  for (const source of ['<p>' + raw + '</p>\nAfter', '[' + raw + '](https://example.com)\nAfter']) {
    const start = source.indexOf(raw), ref = {start, end: start + raw.length, raw};
    const result = api.insertTranscript(source, ref, 'text');
    assert.ok(result.indexOf('**이미지 전사**') > result.indexOf('</p>') || !source.includes('</p>'));
    assert.ok(result.includes(source.split('\n')[0] + '\n\n**이미지 전사**'));
  }
  const source = '| A | B |\n| --- | --- |\n| ' + raw + ' | 1 |\n| 2 | 3 |\nAfter';
  const start = source.indexOf(raw);
  const result = api.insertTranscript(source, {start, end: start + raw.length, raw}, 'text');
  assert.ok(result.indexOf('**이미지 전사**') > result.indexOf('| 2 | 3 |'));
});
function runtime() {
  let source = 'Before\n' + raw + '\nAfter', key = 'note1', updates = [], done = 0, requests = [];
  let resolveTask;
  const image = {isConnected: true, src: 'data:image/png;base64,YQ==', alt: 'sample'};
  const api = load({
    document: {querySelector: () => null},
    getCurrentMarkdownSnapshot: () => source, getTocDocumentKey: () => key,
    resolveDocxExportImage: async () => ({blob: {type: 'image/png', size: 1}}),
    FileReader: class {readAsDataURL() {this.result = image.src; this.onload();}},
    JenaBackground: {ready: async () => {}, connection: async () => ({provider: 'aistudio', model: 'gemini-3.5-flash-lite'}), begin: () => () => {done++;}},
    AIChat: {completeTask: request => {requests.push(request); return new Promise(resolve => {resolveTask = resolve;});}},
    updateContent: value => updates.push(value), performAutoSave: async () => {},
  });
  return {api, image, updates, requests, get done() {return done;}, changeKey() {key = 'note2';}, resolve(text) {resolveTask({text});}};
}
test('actual task uses image input, preserves table output and guards note identity', async () => {
  const state = runtime();
  const pending = state.api.transcribe(state.image, record);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(state.requests[0].attachments[0].kind, 'image');
  assert.equal(state.requests[0].model, 'gemini-3.5-flash-lite');
  state.changeKey(); state.resolve('text');
  await assert.rejects(pending, /文書|문서가 변경/);
  assert.equal(state.updates.length, 0);
  assert.equal(state.done, 1);
  const success = runtime();
  const operation = success.api.transcribe(success.image, record);
  await new Promise(resolve => setImmediate(resolve));
  success.resolve('| A |\n| --- |\n| 1 |');
  await operation;
  assert.equal(success.updates.length, 1);
  assert.match(success.updates[0], /\| A \|\n\| --- \|\n\| 1 \|/);
});
test('FMA delegates original image bytes and reports asynchronous app failures', async () => {
  const blob = {type: 'image/avif', size: 64};
  let received;
  const api = load({
    resolveDocxExportImage: async () => ({blob}),
    File: class {constructor(parts, name, options) {this.parts = parts; this.name = name; this.type = options.type;}},
    InternalImageApp: {openFiles: async files => {received = files[0]; throw Error('app failed');}},
  });
  await assert.rejects(api.fma({alt: 'original.avif'}, {src: 'internal://id'}), /app failed/);
  assert.equal(received.parts[0], blob);
  assert.equal(received.type, 'image/avif');
});
test('empty OCR response never replaces source and releases busy state', async () => {
  const state = runtime();
  const operation = state.api.transcribe(state.image, record);
  await new Promise(resolve => setImmediate(resolve));
  state.resolve('');
  await assert.rejects(operation, /비어/);
  assert.equal(state.updates.length, 0);
  assert.equal(state.done, 1);
});
