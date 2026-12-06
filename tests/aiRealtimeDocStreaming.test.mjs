import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../mdpro/js/app.js', import.meta.url), 'utf8');
const streaming = source.slice(source.indexOf('function startRealtimeDocStream(options)'), source.indexOf('function getAIChatGeneratedImageDataUrl(image)'));

test('streamed answer updates the visible document before completion and retains surrounding text', () => {
  const frames = [];
  const painted = [];
  const editor = {
    value: 'BeforeAfter', selectionStart: 6, selectionEnd: 6,
    dispatchEvent(event) {
      if (event.type === 'input') painted.push(this.value);
    }
  };
  const context = vm.createContext({
    editorTextarea: editor, isEditMode: true, activeRealtimeDocStream: null,
    lastCapturedEditorSelection: null, importedEditorSelection: null, currentMarkdown: editor.value, lastEditCaretPos: 6,
    pushReplaceUndoSnapshot() {}, requestAnimationFrame(fn) { frames.push(fn); },
    Event, performAutoSave() {}, activeSidebarTab: '', renderTOC() {}
  });
  vm.runInContext(streaming, context);
  // Caret layout is covered separately; this harness only paints input events.
  context.followRealtimeDocCaret = () => {};
  context.startRealtimeDocStream({ target: 'cursor' });
  painted.length = 0;
  context.writeRealtimeDocStreamChunk('First');
  context.writeRealtimeDocStreamChunk(' token');
  assert.equal(frames.length, 1);
  frames.shift()();
  assert.deepEqual(painted, ['Before\n\nFirst tokenAfter']);
  assert.ok(context.activeRealtimeDocStream, 'answer is still being generated');
  context.writeRealtimeDocStreamChunk(' next');
  frames.shift()();
  assert.equal(painted.at(-1), 'Before\n\nFirst token nextAfter');
  context.finishRealtimeDocStream('First token next');
  assert.equal(editor.value, 'Before\n\nFirst token nextAfter');
  assert.equal(context.activeRealtimeDocStream, null);
  editor.selectionStart = editor.selectionEnd = 0;
  context.startRealtimeDocStream({ target: 'cursor', continuationText: 'First token next' });
  context.writeRealtimeDocStreamChunk(' continued');
  frames.shift()();
  assert.equal(editor.value, 'Before\n\nFirst token next continuedAfter');
  context.finishRealtimeDocStream(' continued');
  assert.equal(editor.value, 'Before\n\nFirst token next continuedAfter');
  assert.throws(() => context.startRealtimeDocStream({ continuationText: 'missing answer' }), /이전 답변/);
});

test('view mode paints coalesced chunks before completion and flushes cancellation without switching mode', async () => {
  const frames = [], timers = [], painted = [];
  let releaseRender;
  const editor = {
    value: 'Before', selectionStart: 6, selectionEnd: 6,
    dispatchEvent() {}
  };
  const context = vm.createContext({
    editorTextarea: editor, isEditMode: false, activeRealtimeDocStream: null,
    lastCapturedEditorSelection: null, currentMarkdown: editor.value, lastEditCaretPos: 6,
    pushReplaceUndoSnapshot() {}, requestAnimationFrame(fn) { frames.push(fn); },
    setTimeout(fn) { timers.push(fn); },
    renderMarkdown() {
      painted.push(context.currentMarkdown);
      return new Promise(resolve => { releaseRender = resolve; });
    },
    Event, performAutoSave() {}, activeSidebarTab: '', renderTOC() {}
  });
  vm.runInContext(streaming, context);
  context.followRealtimeDocCaret = () => {};
  context.startRealtimeDocStream({ target: 'document-end' });
  context.writeRealtimeDocStreamChunk('First');
  context.writeRealtimeDocStreamChunk(' token');
  frames.shift()();
  assert.equal(timers.length, 1);
  const rendering = timers.shift()();
  assert.deepEqual(painted, ['Before\n\nFirst token']);
  assert.ok(context.activeRealtimeDocStream);
  context.writeRealtimeDocStreamChunk(' last');
  context.cancelRealtimeDocStream();
  assert.equal(context.activeRealtimeDocStream, null);
  assert.equal(context.isEditMode, false);
  assert.equal(timers.length, 0, 'no overlapping Markdown render');
  releaseRender();
  await rendering;
  assert.equal(timers.length, 1, 'pending final content gets a trailing render');
  const finalRendering = timers.shift()();
  assert.equal(painted.at(-1), 'Before\n\nFirst token last');
  releaseRender();
  await finalRendering;
  assert.equal(editor.value, painted.at(-1));
});
