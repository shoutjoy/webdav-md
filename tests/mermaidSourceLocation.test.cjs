const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
const script = fs.readFileSync('mdpro/js/mermaid/appearance-source.js', 'utf8');
const code = 'flowchart LR\nA-->B';
function setup(content, sources) {
    const wrappers = sources.map(source => ({ getAttribute:() => source, querySelectorAll:() => [], __mdvMermaidAppearance:{ color:'#123456', stroke:3 } }));
    const viewer = { contains:w => wrappers.includes(w), querySelectorAll:() => wrappers };
    const snapshots = [], writes = [];
    const root = { MermaidAppearanceEditor:{ read:() => ({ content, session:'1', documentKey:'fixture' }), replace:(base,start,end,text) => {
        assert.equal(base.content, content); writes.push({ start,end,text }); content = content.slice(0,start) + text + content.slice(end);
    } }, InDbStorage:{ getDatabase:() => ({ objectStoreNames:{ contains:() => true } }) }, saveFeatureRecordToInDb:async (_,record) => { snapshots.push(record); return true; }, MermaidTRT:{ validateSource:async () => true } };
    vm.runInNewContext(script, { window:root, document:{ getElementById:() => viewer }, crypto:{ randomUUID:() => 'fixture' } });
    return { api:root.MermaidAppearanceSource, wrappers, writes, snapshots, content:() => content };
}
test('untagged and indented code fences use the same source text as the rendered diagram', () => {
    const { api } = setup('', []);
    const markdown = 'before\r\n  ~~~\r\n  flowchart LR\r\n  A-->B\r\n  ~~~\r\nafter';
    const [block] = api.blocks(markdown);
    assert.equal(block.source, 'flowchart LR\r\nA-->B\r\n');
    assert.equal(markdown.slice(block.start,block.end), block.code);
    assert.equal(block.indent, '  ');
});
test('saved metadata and handwritten frontmatter do not hide an untagged diagram on reopening', () => {
    const { api } = setup('', []);
    const source = '---\nconfig:\n theme: default\n---\n%% MDPRO appearance start\n%% MDPRO appearance values {}\n%% MDPRO appearance end\nxychart-beta\nline [1,2]';
    assert.equal(api.isDiagramSource(source), true);
    assert.equal(api.blocks('```\n' + source + '\n```').length, 1);
    assert.equal(api.isDiagramSource('a sentence\nflowchart LR\nA-->B'), false);
});
test('apply stores style metadata in an untagged fence while preserving surrounding text', async () => {
    const f = setup('before\n```\n' + code + '\n```\nafter', [code]);
    await f.api.apply(f.wrappers[0]);
    assert.equal(f.writes.length, 1); assert.match(f.content(), /%% MDPRO appearance values .*"stroke":3/);
    assert.ok(f.content().startsWith('before\n```\n')); assert.ok(f.content().endsWith('\n```\nafter'));
    assert.equal(f.snapshots[0].code, code + '\n');
});
test('indentation and CRLF are preserved and the exact duplicate chart is updated', async () => {
    const first = '```mermaid\r\n' + code.replace(/\n/g,'\r\n') + '\r\n```\r\n';
    const second = '  ```mermaid\r\n  flowchart LR\r\n  A-->B\r\n  ```\r\n';
    const f = setup(first + 'between\r\n' + second + 'after', [code,code]);
    await f.api.apply(f.wrappers[1]);
    assert.ok(f.content().startsWith(first + 'between\r\n'));
    assert.match(f.content(), /\r\n  %% MDPRO appearance values /);
    assert.equal(f.snapshots[0].code, '  flowchart LR\r\n  A-->B\r\n');
    assert.equal(f.snapshots[0].blockIndex, 1);
    assert.equal(f.writes[0].text.replace(/\r\n/g,'' ).includes('\n'), false);
});
test('one original remains unambiguous when the view contains presentation copies', async () => {
    const f = setup('```mermaid\n' + code + '\n```', [code,code]);
    await f.api.apply(f.wrappers[1]); assert.equal(f.writes.length, 1);
});
test('newly supported untagged diagrams do not renumber existing tagged-chart history', async () => {
    const other = 'flowchart LR\nC-->D';
    const f = setup('```\n' + other + '\n```\n```mermaid\n' + code + '\n```', [other,code]);
    await f.api.apply(f.wrappers[1]); assert.equal(f.snapshots[0].blockIndex, 0);
    assert.equal(f.api.blocks(f.content())[0].index, -1);
});
test('stale and ambiguous diagrams are rejected without touching the source', async () => {
    for (const [markdown,sources] of [['```mermaid\nflowchart LR\nA-->C\n```',[code]], ['```mermaid\n'+code+'\n```\n```mermaid\n'+code+'\n```',[code,code,code]]]) {
        const f = setup(markdown,sources);
        await assert.rejects(f.api.apply(f.wrappers[0]), /원본 도표 위치/);
        assert.equal(f.writes.length,0); assert.equal(f.snapshots.length,0);
    }
});
