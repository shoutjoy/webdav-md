const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
const script = fs.readFileSync('mdpro/js/mermaid/appearance-source.js','utf8');
const lexer = {}; vm.runInNewContext(fs.readFileSync('mdpro/vendor/marked/marked.umd.js','utf8'),lexer);
const code = 'xychart-beta\nline "A" [4.2,1.5,3]\n\n%% legend ["A"]';
function setup(content, sources = [code]) {
    const wrappers = sources.map(source => ({ getAttribute:() => source, querySelectorAll:() => [], __mdvMermaidAppearance:{ font:18 } }));
    const records = [], parsed = [], viewer = { contains:w=>wrappers.includes(w), querySelectorAll:()=>wrappers };
    const root = { marked:lexer.marked, MermaidAppearanceTypes:{ flow:()=>false, config:()=>({}), css:()=>'' },
        MermaidAppearanceEditor:{ read:()=>({ content,session:'one',documentKey:'one' }), replace:(before,start,end,next)=>{
            assert.equal(before.content,content);content=content.slice(0,start)+next+content.slice(end);
        } },
        InDbStorage:{ getDatabase:()=>({ objectStoreNames:{ contains:()=>true } }) },
        saveFeatureRecordToInDb:async(_,record)=>{records.push(record);return true;},
        MermaidTRT:{ validateSource:async source=>{parsed.push(source);return true;} }
    };
    vm.runInNewContext(script,{window:root,document:{getElementById:()=>viewer},crypto:{randomUUID:()=>'fixture'}});
    return { api:root.MermaidAppearanceSource,root,wrappers,records,parsed,content:()=>content };
}
const fence = '```mermaid\n'+code+'\n```';
test('actual Markdown lexer maps quoted, ordered and nested-list fences without rewriting data', async () => {
    const cases = [
        fence.split('\n').map(line=>'> '+line).join('\n'),
        '- 항목\n\n'+fence.split('\n').map(line=>'    '+line).join('\n'),
        '1. '+fence.split('\n').map((line,i)=>i?'   '+line:line).join('\n'),
        '- 항목\n\n'+fence.split('\n').map(line=>'    > '+line).join('\n'),
        fence.split('\n').map(line=>'> > '+line).join('\n')
    ];
    for (const container of cases) {
        const f=setup('before\n\n'+container+'\n\nafter');
        const [before]=f.api.blocks(f.content()); assert.ok(before,container);assert.equal(before.source,code);
        await f.api.apply(f.wrappers[0]);
        const [after]=f.api.blocks(f.content());assert.ok(after);
        assert.equal(f.api.baseSource(after.source),code);
        assert.match(after.source,/%% MDPRO appearance values .*"font":18/);
        assert.equal(f.parsed[0],after.source);
        assert.ok(f.content().startsWith('before\n\n'));assert.ok(f.content().endsWith('\n\nafter'));
        assert.equal(f.records[0].code,before.code);
    }
});
test('CRLF and old Mac CR retain exact source ranges through parser normalization', async () => {
    for (const newline of ['\r\n','\r']) {
        const original=fence.split('\n').map(line=>'> '+line).join(newline);
        const f=setup(original);const [block]=f.api.blocks(original);assert.ok(block);
        assert.equal(original.slice(block.start,block.end),block.code);
        await f.api.apply(f.wrappers[0]);
        assert.equal(f.api.baseSource(f.api.blocks(f.content())[0].source),code);
    }
});
test('duplicate quoted charts target the selected occurrence and keep older plain history IDs', async () => {
    const quoted=fence.split('\n').map(line=>'> '+line).join('\n');
    const f=setup(quoted+'\n\n'+fence,[code,code]);
    await f.api.apply(f.wrappers[1]);
    assert.ok(f.content().startsWith(quoted+'\n\n'));
    assert.equal(f.records[0].blockIndex,0);
    assert.equal(f.api.blocks(f.content())[0].index,-1);
});
test('literal code examples and future token projection mismatches fail closed', () => {
    const f=setup('````text\n'+fence+'\n````');assert.equal(f.api.blocks(f.content()).length,0);
    f.root.marked={lexer:()=>[{type:'code',raw:'not in the document',lang:'mermaid',text:code}]};
    assert.equal(f.api.blocks(fence).length,0);
});
test('task lists elsewhere and around CSS-fenced multi-series charts preserve the selected block', async () => {
    const multi='xychart-beta\nline "A" [4.2,1.5,3]\nline "B" [2.1,1.8,3.5]\nline "C" [3.8,1.2,2.5]\n\n\n%% legend ["A","B","C"]';
    const css='```css\n'+multi+'\n```';
    for(const chart of [css,'- [x] chart\n\n'+css.split('\n').map(l=>'    '+l).join('\n')]) {
        const prefix='- [ ] todo\n- [x] done\n\n'+fence+'\n\n';
        const f=setup(prefix+chart+'\n\nafter',[code,multi]);
        assert.equal(f.api.blocks(f.content()).length,2);
        await f.api.apply(f.wrappers[1]);
        assert.ok(f.content().startsWith(prefix));
        assert.equal(f.api.baseSource(f.api.blocks(f.content())[1].source),multi);
    }
});
test('View comment projection matches without discarding hidden source or choosing another chart', async () => {
    const raw=code.replace('\n\n%%','\n  <!-- bar "A" [8,9,10]\nbar "B" [3,4,5] -->\n%%');
    const strip=s=>s.replace(/<!--[\s\S]*?-->/g,c=>c.replace(/[^\r\n]/g,''));
    const f=setup('```mermaid\n'+raw+'\n```\n\n'+fence,[strip(raw),code]);
    f.root.stripMarkdownCommentsForView=strip;
    await f.api.apply(f.wrappers[0]);
    assert.equal(f.api.baseSource(f.api.blocks(f.content())[0].source),raw);
    assert.equal(f.api.blocks(f.content())[1].source,code);
    assert.ok(!f.parsed[0].includes('<!--'));
    assert.ok(f.records[0].code.includes('<!--'));
});
test('unrelated container token transformations do not discard valid chart locations', async () => {
    const prefix='- unrelated paragraph\n\n';
    const f=setup(prefix+fence);
    // A renderer/parser extension may transform paragraph tokens in a list.
    // Those offsets are immaterial to the fenced diagram outside that list.
    const parse=lexer.marked.lexer;
    f.root.marked={lexer:text=>{
        const tokens=parse(text);
        tokens[0].items[0].tokens[0].raw='renderer-specific paragraph token';
        return tokens;
    }};
    assert.equal(f.api.blocks(f.content()).length,1);
    await f.api.apply(f.wrappers[0]);
    assert.ok(f.content().startsWith(prefix));
    assert.equal(f.api.baseSource(f.api.blocks(f.content())[0].source),code);
});
test('mapping failures in a container that actually contains a diagram still reject writes', async () => {
    const f=setup('- item\n\n'+fence.split('\n').map(l=>'    '+l).join('\n'));
    const parse=lexer.marked.lexer;
    f.root.marked={lexer:text=>{
        const tokens=parse(text);
        tokens[0].items[0].tokens.find(t=>t.type==='code').raw='unmapped diagram';
        return tokens;
    }};
    await assert.rejects(f.api.apply(f.wrappers[0]),/원본 도표 위치/);
    assert.equal(f.records.length,0);
});
