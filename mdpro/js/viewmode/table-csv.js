(function () {
    'use strict';

    // Read the rendered table without inserting controls into the document.
    // A merged cell occupies its full grid area; only its top-left retains text.
    function tableCsv(table) {
        const grid = [];
        Array.from(table.rows).forEach((row, rowIndex) => {
            const values = grid[rowIndex] || (grid[rowIndex] = []);
            let column = 0;
            Array.from(row.cells).forEach(cell => {
                while (values[column] !== undefined) column += 1;
                const remaining = row.parentElement.rows.length - row.sectionRowIndex;
                const span = cell.rowSpan === 0 ? remaining : Math.min(cell.rowSpan, remaining);
                for (let y = 0; y < span; y += 1) {
                    const target = grid[rowIndex + y] || (grid[rowIndex + y] = []);
                    for (let x = 0; x < cell.colSpan; x += 1) target[column + x] = '';
                }
                values[column] = (cell.innerText || cell.textContent || '').replace(/\r\n?/g, '\n').trim();
                column += cell.colSpan;
            });
        });
        const width = grid.reduce((max, row) => Math.max(max, row.length), 0);
        return '\uFEFF' + grid.map(row => Array.from({ length: width }, (_, column) =>
            '"' + (row[column] || '').replace(/"/g, '""').replace(/\n/g, '\r\n') + '"'
        ).join(',')).join('\r\n') + '\r\n';
    }

    function setup() {
        const viewer = document.getElementById('viewer');
        if (!viewer || document.querySelector('.md-table-csv-actions')) return;
        const controls = document.createElement('div');
        controls.className = 'md-table-csv-actions no-print';
        controls.hidden = true;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'md-table-csv';
        button.textContent = 'CSV 저장';
        button.setAttribute('aria-label', '표를 CSV 파일로 저장');
        button.setAttribute('aria-live', 'polite');
        controls.appendChild(button);
        document.body.appendChild(controls);
        let activeTable = null;
        let busy = false;
        let resetTimer;
        const isViewMode = () => document.body.classList.contains('viewer-view-mode');

        function hide() {
            if (busy) return;
            controls.hidden = true;
            activeTable = null;
        }

        function show(table) {
            if (busy || !isViewMode()) return;
            const rect = table.getBoundingClientRect();
            const bounds = viewer.getBoundingClientRect();
            const viewport = viewer.closest('#viewer-container');
            const clip = viewport ? viewport.getBoundingClientRect() : bounds;
            const visibleTop = Math.max(rect.top, bounds.top, clip.top, 0);
            const right = Math.min(rect.right, bounds.right, clip.right, window.innerWidth) - 5;
            if (activeTable !== table) {
                clearTimeout(resetTimer);
                button.textContent = 'CSV 저장';
            }
            activeTable = table;
            // Set an initial visible position before measuring toolbar dimensions.
            controls.style.top = visibleTop + 'px';
            controls.style.left = Math.max(0, right - 80) + 'px';
            controls.hidden = false;
            const top = Math.min(visibleTop + 5, clip.bottom - controls.offsetHeight - 5, window.innerHeight - controls.offsetHeight - 5);
            if (Math.min(rect.bottom, clip.bottom, window.innerHeight) <= visibleTop || top < Math.max(clip.top, 0) || right < controls.offsetWidth) return hide();
            controls.style.top = top + 'px';
            controls.style.left = Math.max(0, right - controls.offsetWidth) + 'px';
        }

        function track(event) {
            if (controls.contains(event.target)) return;
            const table = event.target.closest && event.target.closest('table');
            if (table && viewer.contains(table)) show(table);
            else if (!controls.contains(document.activeElement)) hide();
        }

        document.addEventListener('pointerover', track);
        document.addEventListener('pointermove', event => { if (controls.hidden) track(event); });
        document.addEventListener('focusin', track);
        document.addEventListener('pointerout', event => { if (event.pointerType !== 'touch' && !event.relatedTarget) hide(); });
        window.addEventListener('scroll', event => {
            // Background editor/PV scroll synchronization must not dismiss a
            // toolbar in the main viewer when that table has not moved.
            if (activeTable && (event.target === document || event.target === window ||
                (event.target.contains && event.target.contains(activeTable)))) hide();
        }, true);
        window.addEventListener('resize', hide);
        window.addEventListener('blur', hide);
        document.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); });
        new MutationObserver(() => { if (activeTable && !viewer.contains(activeTable)) hide(); })
            .observe(viewer, { childList: true, subtree: true });
        new MutationObserver(() => { if (!isViewMode()) hide(); })
            .observe(document.body, { attributes: true, attributeFilter: ['class'] });

        button.addEventListener('pointerdown', event => event.preventDefault());
        button.addEventListener('click', async event => {
            event.preventDefault();
            event.stopPropagation();
            if (busy || !isViewMode() || !activeTable || !viewer.contains(activeTable)) return;
            busy = true;
            button.disabled = true;
            try {
                const name = String(typeof currentFileName !== 'undefined' ? currentFileName : 'document.md')
                    .replace(/\.[^.]+$/, '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_') || 'document';
                const index = Array.from(viewer.querySelectorAll('table')).indexOf(activeTable) + 1;
                const blob = new Blob([tableCsv(activeTable)], { type: 'text/csv;charset=utf-8' });
                // WebDAV uses a browser download, independent of document/NAS save state.
                const result = await window.downloadBlobFile(blob, name + '-table-' + index + '.csv');
                button.textContent = result === false ? '저장 취소' : '저장 요청됨';
            } catch (_) {
                button.textContent = '저장 실패';
            } finally {
                busy = false;
                button.disabled = false;
                clearTimeout(resetTimer);
                resetTimer = setTimeout(() => { button.textContent = 'CSV 저장'; }, 1800);
                if (!isViewMode() || !activeTable || !viewer.contains(activeTable) ||
                    (!activeTable.matches(':hover') && !controls.matches(':hover') && !controls.contains(document.activeElement))) hide();
            }
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, { once: true });
    else setup();
})();
