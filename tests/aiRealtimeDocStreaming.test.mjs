import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../mdpro/js/app.js', import.meta.url), 'utf8');
const viewportHelper = source.slice(source.indexOf('function holdRealtimeViewViewport('), source.indexOf('// Serialize live view renders'));
const streaming = viewportHelper + source.slice(source.indexOf('function startRealtimeDocStream(options)'), source.indexOf('function getAIChatGeneratedImageDataUrl(image)'));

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

test('view mode serializes common renderer promises, coalesces tokens, and paints cancellation without switching mode', async () => {
  const frames = [], timers = [], painted = [], releases = [];
  let activeRenders = 0, peakRenders = 0, saves = 0;
  const viewport = {scrollTop: 600, scrollHeight: 900, clientHeight: 300};
  const editor = {value: 'Before', selectionStart: 6, selectionEnd: 6, dispatchEvent() {}};
  const context = vm.createContext({
    editorTextarea: editor, isEditMode: false, activeRealtimeDocStream: null,
    lastCapturedEditorSelection: null, importedEditorSelection: null, currentMarkdown: editor.value, lastEditCaretPos: 6,
    getTocDocumentKey: () => 'document-A', getActiveScrollTarget: () => viewport,
    pushReplaceUndoSnapshot() {}, requestAnimationFrame(fn) { frames.push(fn); },
    setTimeout(fn) { timers.push(fn); },
    renderMarkdown() {
      painted.push(context.currentMarkdown);
      activeRenders += 1; peakRenders = Math.max(peakRenders, activeRenders);
      return new Promise(resolve => releases.push(() => { activeRenders -= 1; resolve(); }));
    },
    Event, performAutoSave() { saves += 1; }, activeSidebarTab: '', renderTOC() {}
  });
  vm.runInContext(streaming, context);
  context.followRealtimeDocCaret = () => {};
  // Resolve one render, its two paint frames, and any coalescing delay. Never
  // resolve the next render until the test has inspected its visible input.
  async function finishRender() {
    assert.equal(releases.length, 1);
    releases.shift()();
    for (let turn = 0; turn < 12; turn += 1) {
      await Promise.resolve();
      if (frames.length) frames.shift()();
      else if (timers.length) timers.shift()();
    }
  }
  context.startRealtimeDocStream({target: 'document-end'});
  assert.deepEqual(painted, ['Before\n\n'], 'prefix takes the normal common render path');
  context.writeRealtimeDocStreamChunk('First');
  context.writeRealtimeDocStreamChunk(' token');
  assert.equal(frames.length, 1, 'token updates share one document frame');
  frames.shift()();
  assert.equal(painted.length, 1, 'slow render is never overlapped');
  await finishRender();
  assert.deepEqual(painted, ['Before\n\n', 'Before\n\nFirst token']);
  assert.ok(context.activeRealtimeDocStream, 'body is painted before generation finishes');
  assert.equal(viewport.scrollTop, 600, 'live view follows the document end');
  context.writeRealtimeDocStreamChunk(' last');
  context.cancelRealtimeDocStream();
  assert.equal(context.activeRealtimeDocStream, null);
  assert.equal(context.isEditMode, false);
  assert.equal(editor.value, 'Before\n\nFirst token last');
  assert.equal(saves, 1, 'cancel saves the already generated partial answer');
  assert.equal(painted.length, 2, 'pending final output waits for the active render');
  await finishRender();
  assert.equal(painted.at(-1), editor.value);
  await finishRender();
  assert.equal(activeRenders, 0);
  assert.equal(peakRenders, 1);
  assert.equal(timers.length, 0);
});

function guardedRuntime(editMode = true) {
  const frames = [], paints = [], notices = [];
  let saves = 0, inputEvents = 0;
  const editor = {value: 'Document A', selectionStart: 10, selectionEnd: 10, dispatchEvent() { inputEvents += 1; }};
  const context = vm.createContext({
    editorTextarea: editor, isEditMode: editMode, activeRealtimeDocStream: null,
    lastCapturedEditorSelection: null, importedEditorSelection: null, currentMarkdown: editor.value, lastEditCaretPos: 10,
    documentKey: 'A', getTocDocumentKey() { return context.documentKey; },
    pushReplaceUndoSnapshot() {}, requestAnimationFrame(fn) { frames.push(fn); }, Event,
    performAutoSave() { saves += 1; }, activeSidebarTab: '', renderTOC() {},
    showToast(message) { notices.push(message); }
  });
  vm.runInContext(streaming, context);
  context.followRealtimeDocCaret = () => {};
  context.scheduleRealtimeDocViewRender = () => { paints.push(context.currentMarkdown); };
  return {context, editor, frames, paints, notices, saves: () => saves, inputs: () => inputEvents};
}

test('a queued token cannot overwrite or save another document after switching files', () => {
  const runtime = guardedRuntime(), {context, editor, frames} = runtime;
  context.startRealtimeDocStream({target: 'document-end'});
  context.writeRealtimeDocStreamChunk(' late token');
  context.documentKey = 'B';
  editor.value = context.currentMarkdown = 'Document B must remain unchanged';
  const inputsBefore = runtime.inputs();
  frames.shift()();
  assert.equal(editor.value, 'Document B must remain unchanged');
  assert.equal(context.currentMarkdown, editor.value);
  assert.equal(context.activeRealtimeDocStream, null);
  context.finishRealtimeDocStream(' late final result');
  assert.equal(editor.value, 'Document B must remain unchanged');
  assert.equal(runtime.inputs(), inputsBefore);
  assert.equal(runtime.saves(), 0, 'wrong document never receives an automatic save');
  assert.equal(runtime.notices.length, 1);
});

test('file identity protects even another document with exactly the same source', () => {
  const runtime = guardedRuntime(), {context, editor} = runtime;
  context.startRealtimeDocStream({target: 'document-end'});
  const unchanged = editor.value;
  context.documentKey = 'B';
  const inputsBefore = runtime.inputs();
  context.finishRealtimeDocStream(' must not leak to B');
  assert.equal(editor.value, unchanged);
  assert.equal(context.currentMarkdown, unchanged);
  assert.equal(context.activeRealtimeDocStream, null);
  assert.equal(runtime.inputs(), inputsBefore);
  assert.equal(runtime.saves(), 0);
});

test('manual source edits stop final output without deleting edits or saving stale text', () => {
  const runtime = guardedRuntime(), {context, editor, frames} = runtime;
  context.startRealtimeDocStream({target: 'document-end'});
  context.writeRealtimeDocStreamChunk('AI partial'); frames.shift()();
  assert.equal(editor.value, 'Document A\n\nAI partial');
  editor.value = 'User revised the whole document';
  const inputsBefore = runtime.inputs();
  context.finishRealtimeDocStream('AI completed stale answer');
  assert.equal(editor.value, 'User revised the whole document');
  assert.equal(context.activeRealtimeDocStream, null);
  assert.equal(runtime.inputs(), inputsBefore);
  assert.equal(runtime.saves(), 0);
  assert.equal(runtime.notices.length, 1);
});

test('view mode detects changes in current Markdown rather than overwriting them from its stale textarea', () => {
  const runtime = guardedRuntime(false), {context, editor} = runtime;
  context.startRealtimeDocStream({target: 'document-end'});
  const textareaBefore = editor.value;
  context.currentMarkdown = 'User changed the viewed document';
  const inputsBefore = runtime.inputs();
  context.finishRealtimeDocStream('AI stale final answer');
  assert.equal(context.currentMarkdown, 'User changed the viewed document');
  assert.equal(editor.value, textareaBefore);
  assert.equal(context.activeRealtimeDocStream, null);
  assert.equal(runtime.inputs(), inputsBefore);
  assert.equal(runtime.saves(), 0);
});

for(const mode of ['reading','following','interrupted','changed-document'])test('viewport guard: '+mode,()=>{
  const listeners=new Map(),props=new Map([['scroll-behavior','smooth']]);let owner='A';
  const target={scrollTop:mode==='reading'?150:600,scrollLeft:17,scrollHeight:900,clientHeight:300,
    style:{getPropertyValue:k=>props.get(k)||'',getPropertyPriority:()=>'',setProperty:(k,v)=>props.set(k,v),removeProperty:k=>props.delete(k)},
    addEventListener:(k,fn)=>listeners.set(k,fn),removeEventListener:k=>listeners.delete(k)};
  const ctx=vm.createContext({isEditMode:false,getTocDocumentKey:()=>owner,getActiveScrollTarget:()=>target});vm.runInContext(viewportHelper,ctx);
  const release=ctx.holdRealtimeViewViewport(true);target.scrollHeight=1200;
  if(mode==='interrupted'){listeners.get('wheel')();target.scrollTop=120;}
  if(mode==='changed-document'){owner='B';target.scrollTop=75;}
  release();assert.equal(target.scrollTop,mode==='reading'?150:mode==='following'?900:mode==='interrupted'?120:75);
  assert.equal(target.scrollLeft,17);assert.equal(props.get('scroll-behavior'),'smooth');assert.equal(props.has('overflow-anchor'),false);assert.equal(listeners.size,0);
});
