import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../mdpro/js/mermaid/mermaid-extensions.js';
const api = globalThis.MermaidExtensions;
const code = 'xychart-beta\n title "잠재 프로파일별 주요 변수 평균 비교"\n x-axis [P1, P2, P3]\n y-axis "평균 점수" 0 --> 5\n line "변수 A" [4.2, 1.5, 3.0]\n line "변수 B" [2.1, 1.8, 3.5]\n line "변수 C" [3.8, 1.2, 2.5]\n';
test('raw and commented legends become identical portable base syntax', () => {
    const a = api.prepare(code + 'legend ["변수 A", "변수 B", "변수 C"]');
    const b = api.prepare(code + '%% legend ["변수 A", "변수 B", "변수 C"]');
    assert.equal(a.portable, b.portable);
    assert.match(a.source, /line \[4.2, 1.5, 3.0\]/);
    assert.doesNotMatch(a.source, /line "|^legend /m);
    assert.equal(a.series[2].name, '변수 C');
    assert.equal(api.prepare(a.portable).portable, a.portable);
});
test('optional metadata errors and future features remain harmless comments', () => {
    const base = 'xychart-beta\nline [1,2]';
    for (const comment of ['%% mdpro-extension {bad}', '%% mdpro-extension {"version":99,"feature":"new"}', '%% legend [bad]']) {
        const p = api.prepare(base + '\n' + comment);
        assert.match(p.source, /line \[1,2\]/); assert.equal(p.legend, false);
        assert.ok(p.source.includes(comment));
    }
});
test('names without legend and mixed bars preserve plot order and data', () => {
    const p = api.prepare('xychart-beta\nbar "A" [1,2]\nline "B" [3,4]');
    assert.deepEqual(p.series.map(s => [s.kind, s.name]), [['bar','A'],['line','B']]);
    assert.equal(api.prepare(p.portable).portable, p.portable);
});
test('standard diagrams, native comments and invalid base grammar are untouched', () => {
    for (const input of ['flowchart TD\nlegend[keep] --> B', 'xychart-beta\nline [1,2]\n%% normal', 'xychart-beta\nline [bad]', 'sequenceDiagram\nA->>B: legend [x]']) assert.equal(api.prepare(input).source, input);
});
test('metadata round trip handles quoted Korean labels without executable markup', () => {
    const p = api.prepare('xychart-beta\nline "변수 \\"A\\"" [1,2]');
    assert.equal(api.prepare(p.portable).series[0].name, '변수 "A"');
});
test('Markdown conversion changes only closed Mermaid fences and is idempotent', () => {
    const input = '# keep\n````text\n```mermaid\n' + code + '```\n````\n\n```mermaid\n' + code + '```\n\n~~~mermaid\n' + code + '~~~\n';
    const out = api.portableMarkdown(input);
    assert.ok(out.startsWith('# keep\n````text\n```mermaid\n' + code));
    assert.equal((out.match(/mdpro-extension/g)||[]).length, 2);
    assert.equal(api.portableMarkdown(out), out);
    assert.equal(api.portableMarkdown('```mermaid\n' + code), '```mermaid\n' + code);
});
test('six plots with three legend labels retain line/bar pairing through portable roundtrip', () => {
    const mixed = code + 'bar "변수 A" [4.2,1.5,3]\nbar "변수 B" [2.1,1.8,3.5]\nbar "변수 C" [3.8,1.2,2.5]\n%% legend ["변수 A","변수 B","변수 C"]\n%% points true\n%% bar-labels true\n%% bars grouped';
    const p = api.prepare(mixed);
    assert.deepEqual(p.series.map(s => s.name), ['변수 A','변수 B','변수 C','변수 A','변수 B','변수 C']);
    assert.deepEqual(p.points, { radius: 4 }); assert.equal(p.bars, 'grouped');
    assert.equal(p.barLabels, true); assert.match(p.source, /showDataLabelOutsideBar/);
    assert.doesNotMatch(p.portable, /showDataLabel/);
    assert.equal(api.prepare(p.portable).portable, p.portable);
    assert.equal(api.prepare(p.source).portable, p.portable);
});
test('optional point settings are bounded and unknown options stay comments', () => {
    const base = 'xychart-beta\nline [0,-2,1e2]';
    assert.deepEqual(api.prepare(base + '\n%% points {"radius":6}').points, { radius: 6 });
    for (const option of ['{"radius":0}', '{"radius":99}', '{"radius":"4"}', '{"radius":4,"onclick":"bad"}']) {
        const p = api.prepare(base + '\n%% points ' + option);
        assert.equal(p.points, false); assert.ok(p.portable.includes(option));
    }
    assert.equal(api.prepare(base + '\n%% points true\n%% points false').points, false);
});
