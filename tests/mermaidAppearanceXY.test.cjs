const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const context = { window: {} };
for (const file of ['appearance-custom.js', 'appearance-types.js', 'appearance-source.js', 'mermaid-extensions.js', 'appearance-xy.js']) vm.runInNewContext(fs.readFileSync('mdpro/js/mermaid/' + file, 'utf8'), context);
const { MermaidAppearanceXY: xy, MermaidAppearanceSource: source, MermaidAppearanceCustom: custom } = context.window;
const code = 'xychart-beta horizontal\n x-axis [A,B]\n bar "막대" [-3,0]\n line "추세" [2,6]';
const config = { version: 1, sourceKey: custom.sourceKey(code), series: [{ index: 1, color: '#123456', width: 3, dash: 'dotted', points: true, radius: 6, labels: true, textColor: '#112233', fontSize: 20, position: 'left', x: -5, y: 10 }] };
test('XY settings roundtrip independently without changing named series or numeric values', () => {
    const saved = source.serialize(code, { xy: config }, [], 0);
    assert.equal(source.baseSource(saved).trim(), code);
    assert.deepEqual(JSON.parse(JSON.stringify(source.readAppearance(saved).xy)), config);
    assert.equal(xy.parse(saved).series[1].name, '추세');
    assert.equal(xy.parse(saved).series[0].tokens.join(','), '-3,0');
    assert.equal(xy.parse(saved).horizontal, true);
    assert.equal(custom.sourceKey(saved), config.sourceKey);
    assert.equal(xy.parse('flowchart LR\n A --> B').series.length, 0);
});
test('reject malformed, duplicate, unbounded or executable plot settings', () => {
    for (const patch of [{ color: 'url(evil)' }, { color: {} }, { dash: '__proto__' }, { width: -1 }, { radius: Infinity }, { fontSize: 121 }, { x: NaN }, { position: 'evil' }, { points: 'yes' }, { bars: ['red'] }, { bars: Array(501).fill(null) }, { index: 100 }]) {
        const invalid = { ...config, series: [{ ...config.series[0], ...patch }] };
        assert.throws(() => xy.clean(invalid));
        if (!Object.values(patch).some(v => typeof v === 'number' && !Number.isFinite(v))) assert.equal(source.readAppearance('%% MDPRO appearance values ' + JSON.stringify({ xy: invalid })), null);
    }
    assert.throws(() => xy.clean({ ...config, series: [config.series[0], config.series[0]] }));
});

test('download/copy portable normalization retains matching style identity', () => {
    const saved = source.serialize(code, { xy: config }, [], 0);
    const portable = context.window.MermaidExtensions.prepare(saved).portable;
    assert.equal(source.readAppearance(portable).xy.sourceKey, custom.sourceKey(portable));
    assert.equal(context.window.MermaidExtensions.prepare(portable).portable, portable);
    const md = context.window.MermaidExtensions.portableMarkdown('```mermaid\n' + saved + '\n```');
    const reopened = source.blocks(md)[0].code;
    assert.equal(source.readAppearance(reopened).xy.sourceKey, custom.sourceKey(reopened));
    assert.equal(xy.parse(reopened).series[1].name, '추세');
    const changed = saved.replace('[-3,0]', '[-3,9]');
    const stale = context.window.MermaidExtensions.prepare(changed).portable;
    assert.notEqual(source.readAppearance(stale).xy.sourceKey, custom.sourceKey(stale));
});
test('markers bind exactly to native vertices; incompatible paths are never sampled or guessed', () => {
    const path = d => ({ getAttribute: () => d });
    assert.equal(JSON.stringify(xy.vertices(path('M1,2L3,4L5,6'), 3)), JSON.stringify([{x:1,y:2},{x:3,y:4},{x:5,y:6}]));
    for (const d of ['M1,2C3,4,5,6,7,8', 'M1,2L3,4', 'M1,InfinityL3,4']) assert.equal(xy.vertices(path(d), 3).length, 0);
});
