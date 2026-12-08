/* Source-backed XY plot styling. Data and native Mermaid grammar stay intact. */
(function (root) {
    'use strict';
    const NS = 'http://www.w3.org/2000/svg';
    const ranges = { width: [0, 30], radius: [1, 20], fontSize: [4, 120], x: [-1000, 1000], y: [-1000, 1000] };
    const dashes = { solid: '', dashed: '10 6', dotted: '2 5', dashdot: '10 5 2 5' };
    function parse(source) {
        const base = root.MermaidAppearanceSource.baseSource(String(source || ''));
        const data = root.MermaidExtensions?.prepare(base);
        return data || { series: [] };
    }
    function clean(value) {
        if (!value || value.version !== 1 || !/^[a-f\d]+-\d+$/.test(value.sourceKey) || !Array.isArray(value.series) || value.series.length > 100) throw Error('XY 설정 형식 오류');
        const seen = new Set();
        const series = value.series.map(s => {
            if (!s || !Number.isInteger(s.index) || s.index < 0 || s.index > 99 || seen.has(s.index)) throw Error('XY 계열 오류');
            seen.add(s.index);
            const out = { index: s.index };
            for (const key of ['color', 'border', 'textColor']) if (s[key] != null) {
                if (typeof s[key] !== 'string' || !/^#[a-f\d]{6}$/i.test(s[key])) throw Error('XY 색상 오류');
                out[key] = s[key];
            }
            for (const [key, [min, max]] of Object.entries(ranges)) if (s[key] != null) {
                if (typeof s[key] !== 'number' || !Number.isFinite(s[key]) || s[key] < min || s[key] > max) throw Error('XY 범위 오류: ' + key);
                out[key] = s[key];
            }
            if (s.dash != null) { if (!Object.hasOwn(dashes, s.dash)) throw Error('XY 선 형태 오류'); out.dash = s.dash; }
            if (s.position != null) { if (!['above', 'below', 'center', 'left', 'right'].includes(s.position)) throw Error('XY 글자 위치 오류'); out.position = s.position; }
            for (const key of ['points', 'labels']) if (s[key] != null) { if (typeof s[key] !== 'boolean') throw Error('XY 표시 오류'); out[key] = s[key]; }
            if (s.bars != null) {
                if (!Array.isArray(s.bars) || s.bars.length > 500) throw Error('XY 막대 색상 오류');
                out.bars = s.bars.map(c => { if (c !== null && (typeof c !== 'string' || !/^#[a-f\d]{6}$/i.test(c))) throw Error('XY 막대 색상 오류'); return c; });
            }
            return out;
        });
        return { version: 1, sourceKey: value.sourceKey, series };
    }
    function vertices(path, count) {
        const d = path?.getAttribute('d') || '';
        if (!/^[ML\d.eE,+\-\s]+$/.test(d)) return [];
        const coords = d.match(/[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/gi)?.map(Number) || [];
        return coords.length === count * 2 && coords.every(Number.isFinite) ? Array.from({ length: count }, (_, i) => ({ x: coords[2 * i], y: coords[2 * i + 1] })) : [];
    }
    function apply(svg, source, value) {
        if (!svg || !value) return;
        const config = clean(value);
        if (config.sourceKey !== root.MermaidAppearanceCustom.sourceKey(source)) return;
        const data = parse(source);
        const make = (tag, attrs) => { const el = svg.ownerDocument.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); return el; };
        const style = (el, key, val) => { if (val != null) el.style.setProperty(key, String(val), 'important'); };
        svg.querySelectorAll('[data-mdpro-xy-style-layer]').forEach(el => el.remove());
        for (const s of config.series) {
            const entry = data.series[s.index];
            const plot = entry && svg.querySelector('.' + entry.kind + '-plot-' + s.index);
            if (!plot || !entry.tokens) continue;
            const bar = entry.kind === 'bar', path = plot.querySelector('path');
            const rects = [...plot.querySelectorAll('rect')];
            if (bar) rects.forEach((r, i) => { style(r, 'fill', s.bars?.[i] || s.color); style(r, 'stroke', s.border); style(r, 'stroke-width', s.width); });
            else if (path) { style(path, 'stroke', s.color); style(path, 'stroke-width', s.width); style(path, 'stroke-dasharray', s.dash == null ? null : dashes[s.dash] || 'none'); }
            const color = s.color || root.getComputedStyle(bar ? rects[0] || plot : path || plot)[bar ? 'fill' : 'stroke'];
            const legend = svg.querySelector('[data-mdpro-series="' + s.index + '"] line');
            if (legend) { style(legend, 'stroke', color); style(legend, 'stroke-width', s.width); style(legend, 'stroke-dasharray', s.dash == null ? null : dashes[s.dash] || 'none'); }
            // A series option overrides the portable all-series point extension.
            if (!bar && s.points != null) plot.querySelectorAll('[data-mdpro-points]').forEach(el => el.remove());
            const points = bar ? rects.map(r => { const b = r.getBBox(); return { x: b.x + b.width / 2, y: b.y, b }; }) : vertices(path, entry.tokens.length);
            const layer = make('g', { 'data-mdpro-xy-style-layer': s.index });
            layer.style.pointerEvents = 'none';
            if (!bar && s.points) points.forEach(p => layer.append(make('circle', { cx: p.x, cy: p.y, r: s.radius ?? 4, fill: color, stroke: color, 'data-mdpro-xy-point': '1' })));
            else if (!bar && s.points == null) plot.querySelectorAll('[data-mdpro-points] circle').forEach(el => { style(el, 'fill', color); style(el, 'stroke', color); if (s.radius != null) el.setAttribute('r', s.radius); });
            if (s.labels != null) plot.querySelectorAll('text:not([data-mdpro-xy-label])').forEach(el => { style(el, 'display', 'none'); });
            if (s.labels) points.forEach((p, i) => {
                const size = s.fontSize ?? 14, position = s.position || (bar && data.horizontal ? 'right' : 'above');
                let x = p.x, y = p.y, anchor = 'middle';
                if (bar) {
                    x = p.b.x + p.b.width / 2; y = p.b.y + p.b.height / 2;
                    if (position === 'above') y = p.b.y;
                    if (position === 'below') y = p.b.y + p.b.height;
                    if (position === 'left') x = p.b.x;
                    if (position === 'right') x = p.b.x + p.b.width;
                }
                if (position === 'above') y -= size / 2 + 6;
                if (position === 'below') y += size / 2 + 6;
                if (position === 'left') { x -= 8; anchor = 'end'; }
                if (position === 'right') { x += 8; anchor = 'start'; }
                const label = make('text', { x: x + (s.x ?? 0), y: y + (s.y ?? 0), 'text-anchor': anchor, 'dominant-baseline': 'central', 'data-mdpro-xy-label': i });
                const nativeText = svg.querySelector('text:not([data-mdpro-xy-label])');
                style(label, 'fill', s.textColor || (nativeText ? root.getComputedStyle(nativeText).fill : '#172033')); style(label, 'font-size', size + 'px');
                label.textContent = entry.tokens[i]; layer.append(label);
            });
            // Native value text can also be styled without adding new labels.
            if (s.labels == null) plot.querySelectorAll('text').forEach(el => { style(el, 'fill', s.textColor); style(el, 'font-size', s.fontSize == null ? null : s.fontSize + 'px'); });
            plot.append(layer);
        }
        const b = svg.getBBox(), v = svg.viewBox.baseVal;
        if (v?.width && v?.height) {
            const x = Math.min(v.x, b.x - 8), y = Math.min(v.y, b.y - 8);
            svg.setAttribute('viewBox', [x, y, Math.max(v.x + v.width, b.x + b.width + 8) - x, Math.max(v.y + v.height, b.y + b.height + 8) - y].join(' '));
        }
    }
    function attach(wrapper, before, change) {
        if (!parse(wrapper.dataset.mermaidOriginalSource).series.length) return;
        const box = document.createElement('fieldset'); box.className = 'trt-mermaid-category trt-mermaid-xy';
        const legend = document.createElement('legend'); legend.textContent = 'XY 막대·선그래프'; box.append(legend); before.before(box);
        const select = document.createElement('select'); select.setAttribute('aria-label', '꾸밀 그래프 계열'); select.title = '막대 또는 선 계열을 선택하세요.'; box.append(select);
        const fields = document.createElement('div'); fields.style.cssText = 'display:grid;gap:8px;grid-column:1/-1;min-width:0'; box.append(fields);
        const status = document.createElement('p'); status.setAttribute('role', 'status'); box.append(status);
        function current() {
            const sourceKey = root.MermaidAppearanceCustom.sourceKey(wrapper.dataset.mermaidOriginalSource), old = wrapper.__mdvMermaidAppearance?.xy;
            return old?.sourceKey === sourceKey ? clean(old) : { version: 1, sourceKey, series: [] };
        }
        async function commit(patch) {
            try {
                const config = current(), index = Number(select.value), old = config.series.find(s => s.index === index);
                config.series = config.series.filter(s => s.index !== index);
                if (patch) config.series.push({ ...old, index, ...patch });
                await change({ xy: config.series.length ? clean(config) : null });
            } catch (error) { status.textContent = error.message; }
        }
        function refresh() {
            const barsOpen = fields.querySelector('details')?.open || false;
            const selected = select.value, data = parse(wrapper.dataset.mermaidOriginalSource);
            select.replaceChildren(); data.series.forEach((s, i) => select.add(new Option((s.kind === 'bar' ? '막대 ' : '선 ') + (i + 1) + (s.name ? ' · ' + s.name : ''), String(i))));
            if ([...select.options].some(o => o.value === selected)) select.value = selected;
            const index = Number(select.value), entry = data.series[index], s = current().series.find(s => s.index === index) || {};
            fields.replaceChildren(); if (!entry) return;
            const shape = wrapper.querySelector('.' + entry.kind + '-plot-' + index + (entry.kind === 'bar' ? ' rect' : ' path'));
            const computed = shape && root.getComputedStyle(shape);
            const hex = (color, fallback) => {
                const rgb = String(color || '').match(/^rgba?\(\s*(\d+)[, ]+\s*(\d+)[, ]+\s*(\d+)/);
                return rgb ? '#' + rgb.slice(1).map(v => Number(v).toString(16).padStart(2, '0')).join('') : fallback;
            };
            const defaultColor = hex(computed?.[entry.kind === 'bar' ? 'fill' : 'stroke'], '#64748b');
            function field(key, title, type, fallback, options) {
                const label = document.createElement('label'); label.textContent = title;
                label.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px';
                const input = document.createElement(options ? 'select' : 'input'); input.setAttribute('aria-label', title); input.title = title;
                if (options) options.forEach(([v, t]) => input.add(new Option(t, v))); else input.type = type;
                if (type === 'checkbox') input.checked = s[key] ?? fallback; else input.value = s[key] ?? fallback;
                if (type === 'number') { input.min = ranges[key][0]; input.max = ranges[key][1]; input.step = 'any'; input.style.width = '80px'; }
                input.onchange = () => { if (type === 'number' && (input.value === '' || !input.checkValidity())) { refresh(); return; } return commit({ [key]: type === 'checkbox' ? input.checked : type === 'number' ? Number(input.value) : input.value }); };
                if (key === 'x' || key === 'y') input.oninput = () => {
                    if (input.value === '' || !input.checkValidity()) return;
                    // Move while typing/spinning, without replacing the focused input.
                    const config = current(), item = config.series.find(s => s.index === index);
                    if (item) item[key] = Number(input.value);
                    else config.series.push({ index, [key]: Number(input.value) });
                    wrapper.__mdvMermaidAppearance = { ...wrapper.__mdvMermaidAppearance, xy: clean(config) };
                    apply(wrapper.querySelector('svg'), wrapper.dataset.mermaidOriginalSource, config);
                };
                if (key === 'x' || key === 'y') input.onchange = () => {
                    if (input.value === '' || !input.checkValidity()) { refresh(); return; }
                    input.oninput();
                };
                label.append(input); fields.append(label);
            }
            field('color', entry.kind === 'bar' ? '막대 색' : '선 색', 'color', defaultColor);
            field('width', entry.kind === 'bar' ? '막대 테두리 두께' : '선 두께', 'number', parseFloat(computed?.strokeWidth) || 0);
            if (entry.kind === 'bar') {
                field('border', '막대 테두리 색', 'color', hex(computed?.stroke, '#64748b'));
                const details = document.createElement('details'), summary = document.createElement('summary'); details.open = barsOpen; summary.textContent = '막대별 색'; details.append(summary); fields.append(details);
                (entry.tokens || []).forEach((value, i) => {
                    const label = document.createElement('label'); label.textContent = (i + 1) + ' · ' + value; label.style.cssText = 'display:flex;justify-content:space-between;gap:8px';
                    const input = document.createElement('input'); input.type = 'color'; input.value = s.bars?.[i] || s.color || defaultColor; input.setAttribute('aria-label', '막대 ' + (i + 1) + ' 색'); input.title = '이 막대만 색을 변경합니다.';
                    input.onchange = () => { const bars = Array.from({ length: entry.tokens.length }, (_, n) => s.bars?.[n] || null); bars[i] = input.value; return commit({ bars }); }; label.append(input); details.append(label);
                });
                const clear = document.createElement('button'); clear.type = 'button'; clear.textContent = '막대별 색 초기화'; clear.onclick = () => commit({ bars: [] }); details.append(clear);
            } else {
                field('dash', '선 형태', 'text', 'solid', [['solid', '실선'], ['dashed', '파선'], ['dotted', '점선'], ['dashdot', '일점쇄선']]);
                field('points', '데이터 점 표시', 'checkbox', Boolean(data.points)); field('radius', '데이터 점 크기', 'number', data.points?.radius || 4);
            }
            field('labels', '값 글자 표시', 'checkbox', false); field('textColor', '값 글자색', 'color', '#172033'); field('fontSize', '값 글자 크기', 'number', 14);
            field('position', '값 글자 위치', 'text', entry.kind === 'bar' && data.horizontal ? 'right' : 'above', [['above', '위'], ['below', '아래'], ['center', '가운데'], ['left', '왼쪽'], ['right', '오른쪽']]);
            field('x', '값 글자 가로 이동', 'number', 0); field('y', '값 글자 세로 이동', 'number', 0);
            const reset = document.createElement('button'); reset.type = 'button'; reset.textContent = '선택 계열 초기화'; reset.className = 'trt-mermaid-btn trt-mermaid-xy-reset'; reset.style.cssText = 'width:auto;min-height:36px;padding:8px 14px;justify-self:start;white-space:nowrap;gap:6px'; reset.onclick = () => commit(null); fields.append(reset);
            status.textContent = '미리보기 조절 후 ‘코드에 적용’으로 저장합니다. 원래 데이터는 유지됩니다.';
        }
        select.onchange = refresh; refresh(); return { refresh };
    }
    root.MermaidAppearanceXY = { parse, clean, vertices, apply, attach };
})(window);
