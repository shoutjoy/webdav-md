(function () {
    'use strict';

    // Read the rendered table without inserting controls into the document.
    // A merged cell occupies its full grid area; only its top-left retains text.
    function tableGrid(table) {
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
        return grid.map(row => Array.from({ length: width }, (_, column) => row[column] || ''));
    }

    function tableCsv(table) {
        return '\uFEFF' + tableGrid(table).map(row => row.map(value =>
            '"' + value.replace(/"/g, '""').replace(/\n/g, '\r\n') + '"'
        ).join(',')).join('\r\n') + '\r\n';
    }

    async function copyTable(table) {
        const clone = table.cloneNode(true);
        clone.querySelectorAll('script,button,.no-print').forEach(node => node.remove());
        [clone, ...clone.querySelectorAll('*')].forEach(node => {
            node.removeAttribute('id');
            node.removeAttribute('contenteditable');
            Array.from(node.attributes).forEach(attr => { if (/^on/i.test(attr.name)) node.removeAttribute(attr.name); });
        });
        clone.style.cssText = 'border-collapse:collapse;color:#000;background:#fff';
        clone.querySelectorAll('th,td').forEach(cell => {
            cell.style.border = '1px solid #808080';
            cell.style.padding = '4px 8px';
        });
        const html = clone.outerHTML;
        const text = tableGrid(table).map(row => row.map(value => /[\t\n"]/.test(value)
            ? '"' + value.replace(/"/g, '""') + '"' : value).join('\t')).join('\r\n');
        try {
            if (navigator.clipboard && window.ClipboardItem && navigator.clipboard.write) {
                await navigator.clipboard.write([new ClipboardItem({
                    'text/html': new Blob([html], { type: 'text/html' }),
                    'text/plain': new Blob([text], { type: 'text/plain' })
                })]);
                return;
            }
        } catch (_) { /* Older browsers and HTTP pages use the copy event. */ }
        const selection = window.getSelection();
        const ranges = selection ? Array.from({ length: selection.rangeCount }, (_, i) => selection.getRangeAt(i).cloneRange()) : [];
        const focused = document.activeElement;
        const sandbox = document.createElement('div');
        sandbox.contentEditable = 'true';
        sandbox.style.cssText = 'position:fixed;left:-99999px;top:0';
        sandbox.innerHTML = html;
        let supplied = false;
        const onCopy = event => {
            if (!event.clipboardData) return;
            event.clipboardData.setData('text/html', html);
            event.clipboardData.setData('text/plain', text);
            event.preventDefault();
            supplied = true;
        };
        try {
            document.body.appendChild(sandbox);
            sandbox.focus({ preventScroll: true });
            const range = document.createRange();
            range.selectNodeContents(sandbox);
            if (selection) { selection.removeAllRanges(); selection.addRange(range); }
            document.addEventListener('copy', onCopy);
            if (!document.execCommand('copy') || !supplied) throw new Error('Clipboard unavailable');
        } finally {
            document.removeEventListener('copy', onCopy);
            sandbox.remove();
            if (focused && focused.focus) focused.focus({ preventScroll: true });
            if (selection) { selection.removeAllRanges(); ranges.forEach(range => selection.addRange(range)); }
        }
    }

    function setup() {
        const viewer = document.getElementById('viewer');
        if (!viewer || document.querySelector('.md-table-csv-actions')) return;
        const controls = document.createElement('div');
        controls.className = 'md-table-csv-actions no-print';
        controls.hidden = true;
        const copyButton = document.createElement('button');
        copyButton.type = 'button';
        copyButton.className = 'md-table-copy';
        copyButton.textContent = '복사';
        copyButton.setAttribute('aria-label', '표 복사');
        copyButton.setAttribute('aria-live', 'polite');
        controls.appendChild(copyButton);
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

        function tableRoot(table) {
            if (!table || !table.isConnected) return null;
            const mini = table.closest('#mini-preview-content');
            const panel = mini && mini.closest('#mini-preview-panel');
            if (panel && !panel.classList.contains('hidden')) return mini;
            return isViewMode() && viewer.contains(table) ? viewer : null;
        }

        function hide() {
            if (busy) return;
            controls.hidden = true;
            activeTable = null;
        }

        function show(table) {
            if (busy || !tableRoot(table)) return;
            const rect = table.getBoundingClientRect();
            const root = tableRoot(table);
            controls.style.maxWidth = Math.max(0, root.clientWidth - 10) + 'px';
            controls.style.flexWrap = 'wrap';
            controls.style.zIndex = root === viewer ? '45' : '90';
            const bounds = root.getBoundingClientRect();
            const viewport = root === viewer ? viewer.closest('#viewer-container') : root;
            const clip = viewport ? viewport.getBoundingClientRect() : bounds;
            const visibleTop = Math.max(rect.top, bounds.top, clip.top, 0);
            const right = Math.min(rect.right, bounds.right, clip.right, window.innerWidth) - 5;
            if (activeTable !== table) {
                clearTimeout(resetTimer);
                button.textContent = 'CSV 저장';
                copyButton.textContent = '복사';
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
            if (table && tableRoot(table)) show(table);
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
        // Popup and sidebar hosts are outside the document split.
        new MutationObserver(() => { if (activeTable && !tableRoot(activeTable)) hide(); })
            .observe(document.body, { childList: true, attributes: true, subtree: true, attributeFilter: ['class'] });

        button.addEventListener('pointerdown', event => event.preventDefault());
        copyButton.addEventListener('pointerdown', event => event.preventDefault());
        copyButton.addEventListener('click', async event => {
            event.preventDefault();
            event.stopPropagation();
            if (busy || !tableRoot(activeTable)) return;
            busy = true;
            button.disabled = copyButton.disabled = true;
            clearTimeout(resetTimer);
            try {
                await copyTable(activeTable);
                copyButton.textContent = '복사됨';
            } catch (_) {
                copyButton.textContent = '복사 실패';
            } finally {
                busy = false;
                button.disabled = copyButton.disabled = false;
                resetTimer = setTimeout(() => { copyButton.textContent = '복사'; }, 1800);
                if (!tableRoot(activeTable)) hide();
            }
        });
        button.addEventListener('click', async event => {
            event.preventDefault();
            event.stopPropagation();
            if (busy || !tableRoot(activeTable)) return;
            busy = true;
            button.disabled = copyButton.disabled = true;
            try {
                const name = String(typeof currentFileName !== 'undefined' ? currentFileName : 'document.md')
                    .replace(/\.[^.]+$/, '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_') || 'document';
                const index = Array.from(tableRoot(activeTable).querySelectorAll('table')).indexOf(activeTable) + 1;
                const blob = new Blob([tableCsv(activeTable)], { type: 'text/csv;charset=utf-8' });
                // WebDAV uses a browser download, independent of document/NAS save state.
                const result = await window.downloadBlobFile(blob, name + '-table-' + index + '.csv');
                button.textContent = result === false ? '저장 취소' : '저장 요청됨';
            } catch (_) {
                button.textContent = '저장 실패';
            } finally {
                busy = false;
                button.disabled = copyButton.disabled = false;
                clearTimeout(resetTimer);
                resetTimer = setTimeout(() => { button.textContent = 'CSV 저장'; }, 1800);
                if (!tableRoot(activeTable) ||
                    (!activeTable.matches(':hover') && !controls.matches(':hover') && !controls.contains(document.activeElement))) hide();
            }
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, { once: true });
    else setup();
})();
