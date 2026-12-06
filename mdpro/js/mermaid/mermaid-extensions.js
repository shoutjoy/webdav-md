(function (root) {
    'use strict';
    // Optional features live in ordinary comments, never in the base grammar.
    const metadata = /^\s*%%\s*mdpro-extension\s+(.+)$/i;
    function prepare(input) {
        const source = String(input || '');
        const body = source.replace(/^---\r?\n[\s\S]*?\r?\n---\s*/, '').replace(/^\s*%%[^\n]*(?:\n|$)/gm, '');
        if (!/^\s*xychart(?:-beta)?\b/i.test(body)) return { source, portable: source, series: [], legend: false };
        let names = [], explicit = false, interactive = true;
        const series = [], out = [];
        for (const line of source.split(/\r?\n/)) {
            const meta = line.match(metadata);
            if (meta) {
                // Unknown versions/keys remain inert comments for future consumers.
                try {
                    const value = JSON.parse(meta[1]);
                    if (value?.version === 1 && value.feature === 'xy-legend') {
                        if (Array.isArray(value.labels) && value.labels.every(n => typeof n === 'string')) {
                            names = value.labels; explicit = true; interactive = value.interactive !== false;
                            continue;
                        }
                    }
                } catch (_) { /* Malformed optional metadata cannot break the chart. */ }
                out.push(line); continue;
            }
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
        series.forEach((item, i) => { item.name = names[i] ?? item.name; });
        const legend = explicit || series.some(item => item.name);
        const base = out.join('\n');
        const portable = legend ? base + '\n%% mdpro-extension ' + JSON.stringify({ version: 1, feature: 'xy-legend', labels: series.map(s => s.name), interactive }) : base;
        return { source: portable, portable, series, legend, interactive };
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
        if (!svg || !config.legend || !config.series.length) return;
        let legend = svg.querySelector('[data-mdpro-legend]');
        if (legend?.__mdproBound) return;
        const doc = svg.ownerDocument, ns = 'http://www.w3.org/2000/svg';
        const create = (tag, attrs, text) => { const el = doc.createElementNS(ns, tag); for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v); if (text != null) el.textContent = text; return el; };
        if (!legend) {
            const box = svg.viewBox.baseVal;
            if (!box || !box.width || !box.height) return;
            legend = create('g', { 'data-mdpro-legend': '1', transform: 'translate(' + (box.x + 16) + ',' + (box.y + box.height + 20) + ')' });
            const textColor = svg.querySelector('text') ? root.getComputedStyle(svg.querySelector('text')).fill : '#172033';
            config.series.forEach((s, i) => {
                const row = create('g', { transform: 'translate(0,' + i * 25 + ')', 'data-mdpro-series': i });
                row.append(create('line', { x1: 0, x2: 24, y1: -4, y2: -4, 'stroke-width': 4 }));
                row.append(create('text', { x: 34, y: 0, 'font-size': 14, fill: textColor }, s.name || '계열 ' + (i + 1)));
                legend.append(row);
            });
            svg.append(legend);
            // Measure actual labels so long names are never clipped on export.
            const bounds = legend.getBBox(), height = box.height + config.series.length * 25 + 24;
            const width = Math.max(box.width, bounds.width + 32);
            svg.setAttribute('viewBox', [box.x, box.y, width, height].join(' '));
            svg.setAttribute('height', height); svg.style.maxWidth = width + 'px';
        }
        legend.__mdproBound = true;
        Array.from(legend.children).forEach((row, i) => {
            const s = config.series[i]; if (!s) return;
            // Mermaid indexes plots across both line and bar series.
            const plot = svg.querySelector('.' + s.kind + '-plot-' + i);
            const shape = plot?.querySelector('path,rect');
            const color = shape ? root.getComputedStyle(shape).getPropertyValue(s.kind === 'line' ? 'stroke' : 'fill') : '#64748b';
            row.querySelector('line').setAttribute('stroke', color);
            row.append(create('title', {}, (s.name || '계열 ' + (i + 1)) + ': ' + s.values));
            if (!config.interactive || !plot) return;
            row.setAttribute('role', 'button'); row.setAttribute('tabindex', '0'); row.setAttribute('aria-pressed', 'true');
            row.setAttribute('aria-label', (s.name || '계열 ' + (i + 1)) + ' 강조 켜기/끄기'); row.style.cursor = 'pointer';
            const toggle = () => { const active = row.getAttribute('aria-pressed') !== 'true'; row.setAttribute('aria-pressed', String(active)); plot.style.opacity = active ? '1' : '0.15'; row.style.opacity = active ? '1' : '0.5'; };
            row.addEventListener('click', toggle);
            row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
        });
    }
    root.MermaidExtensions = { prepare, portableMarkdown, enhance };
})(typeof window === 'undefined' ? globalThis : window);
