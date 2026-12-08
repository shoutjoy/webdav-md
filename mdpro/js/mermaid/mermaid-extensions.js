(function (root) {
    'use strict';
    // Optional features live in ordinary comments, never in the base grammar.
    const metadata = /^\s*%%\s*mdpro-extension\s+(.+)$/i;
    const number = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
    const nativeBarLabels = '%%{init: {"xyChart":{"showDataLabel":true,"showDataLabelOutsideBar":true}}}%%';
    function pointOptions(value) {
        if (value === false) return false;
        if (value === true) return { radius: 4 };
        if (value && typeof value === 'object' && !Array.isArray(value) &&
            Object.keys(value).every(key => key === 'radius') &&
            typeof value.radius === 'number' && Number.isFinite(value.radius) && value.radius >= 1 && value.radius <= 12) return { radius: value.radius };
        return undefined;
    }
    function prepare(input) {
        const source = String(input || '');
        const body = source.replace(/^---\r?\n[\s\S]*?\r?\n---\s*/, '').replace(/^\s*%%[^\n]*(?:\n|$)/gm, '');
        if (!/^\s*xychart(?:-beta)?\b/i.test(body)) return { source, portable: source, series: [], legend: false };
        let names = [], explicit = false, interactive = true, points = false, bars = 'overlay', barLabels = false;
        const series = [], out = [];
        for (const line of source.split(/\r?\n/)) {
            const meta = line.match(metadata);
            if (meta) {
                // Unknown versions/keys remain inert comments for future consumers.
                try {
                    const value = JSON.parse(meta[1]);
                    if (value?.version === 1 && value.feature === 'xy-points') {
                        const clean = pointOptions(value.options);
                        if (clean !== undefined) { points = clean; continue; }
                    }
                    if (value?.version === 1 && value.feature === 'xy-bars' && ['grouped', 'overlay'].includes(value.mode)) {
                        bars = value.mode; continue;
                    }
                    if (value?.version === 1 && value.feature === 'xy-bar-labels' && typeof value.enabled === 'boolean') {
                        barLabels = value.enabled; continue;
                    }
                    if (value?.version === 1 && value.feature === 'xy-legend') {
                        if (Array.isArray(value.labels) && value.labels.every(n => typeof n === 'string')) {
                            names = value.labels; explicit = true; interactive = value.interactive !== false;
                            continue;
                        }
                    }
                } catch (_) { /* Malformed optional metadata cannot break the chart. */ }
                out.push(line); continue;
            }
            const pointComment = line.match(/^\s*%%\s*points\s+(.+?)\s*$/i);
            if (pointComment) {
                try { const clean = pointOptions(JSON.parse(pointComment[1])); if (clean !== undefined) { points = clean; continue; } } catch (_) { /* Inert comment. */ }
            }
            const barComment = line.match(/^\s*%%\s*bars\s+(grouped|overlay)\s*$/i);
            if (barComment) { bars = barComment[1].toLowerCase(); continue; }
            const labelsComment = line.match(/^\s*%%\s*bar-labels\s+(true|false)\s*$/i);
            if (labelsComment) { barLabels = labelsComment[1].toLowerCase() === 'true'; continue; }
            const legend = line.match(/^\s*(?:%%\s*)?legend\s+(\[.*\])\s*;?\s*$/i);
            if (legend) {
                try {
                    const value = JSON.parse(legend[1]);
                    if (Array.isArray(value) && value.every(n => typeof n === 'string')) { names = value; explicit = true; }
                } catch (_) { /* Ignore malformed optional legend, retain base data. */ }
                // Preserve the invalid directive as a harmless comment for review.
                if (!explicit) out.push('%% ' + line.trim().replace(/^%%\s*/, ''));
                continue;
            }
            const plot = line.match(/^(\s*)(line|bar)\s+(?:"((?:\\.|[^"\\])*)"\s+)?(\[[^\n]*\])\s*(;?\s*(?:%%.*)?)$/i);
            if (plot) {
                let name = '';
                if (plot[3] !== undefined) { try { name = JSON.parse('"' + plot[3] + '"'); } catch (_) { name = plot[3]; } }
                series.push({ kind: plot[2].toLowerCase(), name, values: plot[4] });
                out.push(plot[1] + plot[2] + ' ' + plot[4] + plot[5]);
            } else out.push(line);
        }
        const counts = { line: 0, bar: 0 };
        series.forEach(item => counts[item.kind]++);
        const perKind = { line: 0, bar: 0 };
        series.forEach((item, i) => {
            // A three-label legend can describe three lines AND three matching bars.
            const index = names.length < series.length && names.length === counts.line && names.length === counts.bar ? perKind[item.kind] : i;
            item.name = names[index] ?? item.name;
            perKind[item.kind]++;
            const tokens = item.values.slice(1, -1).split(',').map(v => v.trim());
            if (tokens.length <= 500 && tokens.every(v => number.test(v) && Number.isFinite(Number(v)))) item.tokens = tokens;
        });
        const legend = explicit || series.some(item => item.name);
        const base = (barLabels ? out.filter(line => line !== nativeBarLabels) : out).join('\n');
        const features = [];
        if (legend) features.push({ version: 1, feature: 'xy-legend', labels: series.map(s => s.name), interactive });
        if (points) features.push({ version: 1, feature: 'xy-points', options: points });
        if (bars === 'grouped') features.push({ version: 1, feature: 'xy-bars', mode: bars });
        if (barLabels) features.push({ version: 1, feature: 'xy-bar-labels', enabled: true });
        const normalized = base + features.map(value => '\n%% mdpro-extension ' + JSON.stringify(value)).join('');
        const portable = root.MermaidAppearanceSource?.rebasePortable?.(source, normalized) ?? normalized;
        const renderSource = barLabels ? portable.replace(/^([ \t]*xychart(?:-beta)?\b)/im, nativeBarLabels + '\n$1') : portable;
        return { source: renderSource, portable, series, legend, interactive, points, bars, barLabels,
            horizontal: /^\s*xychart(?:-beta)?[^\n]*\bhorizontal\b/im.test(body) };
    }

    function portableMarkdown(markdown) {
        // Work only inside explicitly tagged, closed Mermaid fences, including lists.
        const lines = String(markdown || '').split(/(?<=\n)/);
        for (let i = 0; i < lines.length; i++) {
            const start = lines[i].match(/^(\s*)(`{3,}|~{3,})mermaid\s*\r?\n$/i);
            if (!start) {
                const other = lines[i].match(/^\s*(`{3,}|~{3,})/);
                if (other) { const end = new RegExp('^\\s*' + other[1][0] + '{' + other[1].length + ',}\\s*$'); while (++i < lines.length && !end.test(lines[i].trimEnd())) {} }
                continue;
            }
            const end = new RegExp('^\\s*' + start[2][0] + '{' + start[2].length + ',}\\s*$');
            let j = i + 1; while (j < lines.length && !end.test(lines[j].trimEnd())) j++;
            if (j === lines.length) break;
            const raw = lines.slice(i + 1, j).join('');
            const indent = start[1];
            const code = raw.split(/\r?\n/).map(line => line.startsWith(indent) ? line.slice(indent.length) : line).join('\n');
            const portable = prepare(code.replace(/\n$/, '')).portable;
            if (portable !== code.replace(/\n$/, '')) lines.splice(i + 1, j - i - 1, portable.split('\n').map(line => indent + line).join('\n') + '\n');
            else { i = j; continue; }
            i += 2;
        }
        return lines.join('');
    }

    function enhance(container, input) {
        const config = prepare(input), svg = container.querySelector('svg');
        if (!svg || !config.series.length) return;
        const doc = svg.ownerDocument, ns = 'http://www.w3.org/2000/svg';
        const create = (tag, attrs, text) => { const el = doc.createElementNS(ns, tag); for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v); if (text != null) el.textContent = text; return el; };
        const plots = config.series.map((s, i) => svg.querySelector('.' + s.kind + '-plot-' + i));
        if (!svg.hasAttribute('data-mdpro-xy-enhanced')) {
            svg.setAttribute('data-mdpro-xy-enhanced', '1');
            const bars = config.series.map((s, i) => ({ ...s, plot: plots[i] })).filter(s => s.kind === 'bar' && s.plot);
            for (const [barIndex, s] of bars.entries()) {
                const rects = Array.from(s.plot.querySelectorAll('rect'));
                if (config.bars === 'grouped' && bars.length > 1) {
                    for (const rect of rects) {
                        const axis = config.horizontal ? 'y' : 'x', size = config.horizontal ? 'height' : 'width';
                        const start = Number(rect.getAttribute(axis)), slot = Number(rect.getAttribute(size)) / bars.length;
                        rect.setAttribute(axis, start + slot * (barIndex + 0.05));
                        rect.setAttribute(size, slot * 0.9);
                    }
                }
                // Native 11.14 labels use the first plot's values on every bar.
                // Keep native opt-in/config, but bind labels to this bar's own data.
                const labels = Array.from(s.plot.querySelectorAll('text'));
                const visible = rects.map((rect, i) => ({ rect, i })).filter(({ rect }) => Number(rect.getAttribute('width')) > 0 && Number(rect.getAttribute('height')) > 0);
                if (s.tokens && labels.length === visible.length) labels.forEach((label, i) => {
                    const { rect, i: dataIndex } = visible[i];
                    label.textContent = s.tokens[dataIndex];
                    if (config.bars === 'grouped') {
                        const axis = config.horizontal ? 'y' : 'x', size = config.horizontal ? 'height' : 'width';
                        label.setAttribute(axis, Number(rect.getAttribute(axis)) + Number(rect.getAttribute(size)) / 2);
                        label.setAttribute('font-size', Math.min(14, Number(rect.getAttribute(config.horizontal ? 'height' : 'width')) / Math.max(1, s.tokens[dataIndex].length) * 1.5) + 'px');
                    }
                });
                if (config.barLabels && s.tokens) rects.forEach((rect, i) => {
                    if (!s.tokens[i] || visible.some(item => item.rect === rect)) return;
                    const b = rect.getBBox(), textColor = svg.querySelector('text');
                    s.plot.append(create('text', {
                        x: config.horizontal ? b.x + b.width + 10 : b.x + b.width / 2,
                        y: config.horizontal ? b.y + b.height / 2 : b.y - 10,
                        'text-anchor': config.horizontal ? 'start' : 'middle', 'font-size': 12,
                        fill: textColor ? root.getComputedStyle(textColor).fill : '#172033'
                    }, s.tokens[i]));
                });
            }
            // Paint lines above bars even when source code lists lines first.
            if (bars.length) config.series.forEach((s, i) => { if (s.kind === 'line' && plots[i]) plots[i].parentNode.append(plots[i]); });
            if (config.points) config.series.forEach((s, i) => {
                const plot = plots[i], path = plot?.querySelector('path');
                if (s.kind !== 'line' || !path || !s.tokens) return;
                const d = (path.getAttribute('d') || '').replace(/Z$/i, '');
                // The native linear XY renderer uses M/L vertices. Do not guess
                // sample positions from length when a future renderer changes it.
                if (!/^[ML\d.eE,+\-\s]+$/.test(d)) return;
                const coords = d.match(/[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/gi)?.map(Number) || [];
                if (coords.length !== s.tokens.length * 2 || !coords.every(Number.isFinite)) return;
                const layer = create('g', { 'data-mdpro-points': i });
                const color = root.getComputedStyle(path).stroke;
                s.tokens.forEach((value, index) => {
                    const circle = create('circle', { cx: coords[index * 2], cy: coords[index * 2 + 1], r: config.points.radius, fill: color, stroke: color, 'data-point-index': index });
                    circle.append(create('title', {}, (s.name || '계열 ' + (i + 1)) + ' · ' + (index + 1) + ': ' + value)); layer.append(circle);
                });
                plot.append(layer);
            });
            const b = svg.getBBox(), v = svg.viewBox.baseVal;
            const x = Math.min(v.x, b.x - 8), y = Math.min(v.y, b.y - 8);
            const width = Math.max(v.x + v.width, b.x + b.width + 8) - x, height = Math.max(v.y + v.height, b.y + b.height + 8) - y;
            svg.setAttribute('viewBox', [x, y, width, height].join(' '));
        }
        if (!config.legend) return;
        let legend = svg.querySelector('[data-mdpro-legend]');
        if (legend?.__mdproBound) return;
        const groups = [];
        config.series.forEach((s, i) => {
            const group = s.name ? groups.find(g => g.name === s.name) : null;
            if (group) group.indices.push(i);
            else groups.push({ name: s.name || '계열 ' + (i + 1), indices: [i] });
        });
        if (!legend) {
            const box = svg.viewBox.baseVal;
            if (!box || !box.width || !box.height) return;
            legend = create('g', { 'data-mdpro-legend': '1', transform: 'translate(' + (box.x + 16) + ',' + (box.y + box.height + 20) + ')' });
            const textColor = svg.querySelector('text') ? root.getComputedStyle(svg.querySelector('text')).fill : '#172033';
            groups.forEach((s, i) => {
                const row = create('g', { transform: 'translate(0,' + i * 25 + ')', 'data-mdpro-series': s.indices[0] });
                row.append(create('line', { x1: 0, x2: 24, y1: -4, y2: -4, 'stroke-width': 4 }));
                row.append(create('text', { x: 34, y: 0, 'font-size': 14, fill: textColor }, s.name));
                legend.append(row);
            });
            svg.append(legend);
            // Measure actual labels so long names are never clipped on export.
            const bounds = legend.getBBox(), height = box.height + groups.length * 25 + 24;
            const width = Math.max(box.width, bounds.width + 32);
            svg.setAttribute('viewBox', [box.x, box.y, width, height].join(' '));
            svg.setAttribute('height', height); svg.style.maxWidth = width + 'px';
        }
        legend.__mdproBound = true;
        Array.from(legend.children).forEach((row, i) => {
            const group = groups[i]; if (!group) return;
            const representative = group.indices.find(index => config.series[index].kind === 'line') ?? group.indices[0];
            const s = config.series[representative], shape = plots[representative]?.querySelector('path,rect');
            const color = shape ? root.getComputedStyle(shape).getPropertyValue(s.kind === 'line' ? 'stroke' : 'fill') : '#64748b';
            const targets = group.indices.map(index => plots[index]).filter(Boolean);
            // Matching names represent the same variable across plot types.
            if (targets.length > 1) targets.forEach(plot => plot.querySelectorAll('path,rect,circle').forEach(el => {
                el.setAttribute('stroke', color); if (el.tagName.toLowerCase() !== 'path') el.setAttribute('fill', color);
            }));
            row.querySelector('line').setAttribute('stroke', color);
            row.append(create('title', {}, group.indices.map(index => config.series[index].kind + ' ' + group.name + ': ' + config.series[index].values).join('\n')));
            if (!config.interactive || !targets.length) return;
            row.setAttribute('role', 'button'); row.setAttribute('tabindex', '0'); row.setAttribute('aria-pressed', 'true');
            row.setAttribute('aria-label', group.name + ' 강조 켜기/끄기'); row.style.cursor = 'pointer';
            const toggle = () => { const active = row.getAttribute('aria-pressed') !== 'true'; row.setAttribute('aria-pressed', String(active)); targets.forEach(plot => { plot.style.opacity = active ? '1' : '0.15'; }); row.style.opacity = active ? '1' : '0.5'; };
            row.addEventListener('click', toggle);
            row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
        });
    }
    root.MermaidExtensions = { prepare, portableMarkdown, enhance };
})(typeof window === 'undefined' ? globalThis : window);
