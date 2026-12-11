(function (root) {
    'use strict';
    const segmenter = root.Intl?.Segmenter ? new Intl.Segmenter('ko', { granularity: 'grapheme' }) : null;
    function count(value) {
        const valueText = String(value).replace(/\r\n?/g, '\n');
        let total = 0, withoutSpace = 0;
        for (const item of segmenter ? segmenter.segment(valueText) : Array.from(valueText)) {
            const char = typeof item === 'string' ? item : item.segment;
            total++; if (!/^\s+$/u.test(char)) withoutSpace++;
        }
        return { total, withoutSpace };
    }
    let panel, text, status, stats, priorFocus, popup, mode = 'popup', slot, timer;
    let dockWidth = 360, remembered = '', rememberedKey = '', follow = true, returnMode = 'popup';
    let rememberedSource, origin, applying = false;
    const documentKey = () => root.getCharacterCountDocumentKey?.() || '';
    function update() {
        const result = count(text.value);
        stats.textContent = `공백 포함 ${result.total.toLocaleString()}자 · 공백 제외 ${result.withoutSpace.toLocaleString()}자`;
    }
    function selection() {
        const editor = document.getElementById('viewer-edit-ta');
        const active = document.activeElement;
        const base = root.CharacterCountEditor?.read();
        if (!base) return null;
        function snapshot(value, start, end) { return { text: value, start, end, base }; }
        if (editor && (active === editor || active?.closest('.cm-editor'))) {
            const view = editor.__mdCm6View;
            if (view) {
                const ranges = view.state.selection.ranges.filter(r => r.from !== r.to);
                return snapshot(ranges.map(r => view.state.doc.sliceString(r.from, r.to)).join('\n'), ranges.length === 1 ? ranges[0].from : null, ranges.length === 1 ? ranges[0].to : null);
            }
            return snapshot(editor.value.slice(editor.selectionStart, editor.selectionEnd), editor.selectionStart, editor.selectionEnd);
        }
        const selected = root.getSelection();
        if (selected?.rangeCount && !selected.isCollapsed) {
            const node = selected.anchorNode?.parentElement;
            const end = selected.focusNode?.parentElement;
            if (node?.closest('#viewer, #content-viewport') && end?.closest('#viewer, #content-viewport')) {
                const value = selected.toString(), start = base.content.indexOf(value);
                const unique = start >= 0 && base.content.indexOf(value, start + 1) < 0;
                return snapshot(value, unique ? start : null, unique ? start + value.length : null);
            }
        }
        return null;
    }
    function capture() {
        if (applying) return;
        const selected = selection();
        if (!selected?.text) return;
        const changed = selected.text !== remembered || rememberedKey !== documentKey() || selected.start !== rememberedSource?.start || selected.base.content !== rememberedSource?.base.content;
        remembered = selected.text; rememberedKey = documentKey(); rememberedSource = selected;
        if (changed && panel?.open && follow) { origin = selected; text.value = selected.text; update(); status.textContent = '문서 선택을 실시간 반영 중'; }
    }
    function importSelection() {
        capture();
        if (!remembered || rememberedKey !== documentKey()) { status.textContent = '문서에서 텍스트를 먼저 선택해 주세요.'; return; }
        origin = rememberedSource; text.value = remembered; follow = true; update(); status.textContent = '선택을 가져왔습니다. 직접 수정하면 문서 선택 자동 반영을 멈춥니다.';
    }
    function applyEdit(kind) {
        try {
            if (!origin || !Number.isInteger(origin.start) || !Number.isInteger(origin.end)) throw new Error('원문 위치를 특정할 수 없습니다. 편집 모드에서 한 범위를 선택해 다시 가져오세요.');
            const source = origin.base.content;
            let start = origin.start, end = origin.end, insertion = text.value;
            if (kind === 'below') {
                // The end offset is exclusive; a selected trailing newline belongs to the preceding line.
                const last = end > start && source[end - 1] === '\n' ? end - 1 : end;
                const newline = source.indexOf('\n', last);
                if (newline < 0) { start = end = source.length; insertion = '\n' + insertion; }
                else { start = end = newline + 1; insertion += '\n'; }
            }
            applying = true;
            const base = root.CharacterCountEditor.replace(origin.base, start, end, insertion);
            origin = { ...origin, base, text: kind === 'replace' ? text.value : origin.text, end: kind === 'replace' ? origin.start + text.value.length : origin.end };
            follow = false;
            status.textContent = kind === 'replace' ? '원래 선택 위치를 대체했습니다. 문서에서 실행 취소할 수 있습니다.' : '선택이 끝나는 줄의 아래줄에 넣었습니다. 문서에서 실행 취소할 수 있습니다.';
        } catch (error) { status.textContent = '반영하지 못했습니다: ' + error.message; }
        finally { applying = false; }
    }
    function clamp() {
        if (!panel?.open || mode !== 'popup') return;
        const r = panel.getBoundingClientRect(), w = Math.min(r.width, innerWidth-16), h = Math.min(r.height, innerHeight-16);
        Object.assign(panel.style, {width:w+'px',height:h+'px',left:Math.max(8,Math.min(r.left,innerWidth-w-8))+'px',top:Math.max(8,Math.min(r.top,innerHeight-h-8))+'px'});
    }
    function dockLayout() {
        if (!slot) return;
        const available = slot.parentElement.clientWidth;
        slot.style.width = Math.min(dockWidth, Math.max(160, available * .55))+'px';
    }
    function setMode(next) {
        if (mode === 'popup') popup = panel.style.cssText;
        if (slot) { document.body.append(panel); slot.remove(); slot = null; }
        mode = next; panel.dataset.mode = next;
        panel.style.cssText = next === 'popup' ? popup || '' : '';
        if (next === 'dock') {
            slot = document.createElement('section'); slot.id = 'character-count-dock';
            const handle = document.createElement('span'); handle.className = 'character-count-splitter'; handle.tabIndex = 0;
            handle.setAttribute('role','separator'); handle.setAttribute('aria-label','글자수세기 Dock 폭 조절'); handle.setAttribute('aria-orientation','vertical');
            slot.append(handle, panel); document.getElementById('main-workspace').append(slot);
            bind(handle, 'dock'); dockLayout();
        }
        panel.querySelector('[data-full]').textContent = next === 'full' ? '복귀' : '전체';
        panel.querySelector('[data-full]').setAttribute('aria-pressed', String(next === 'full'));
        panel.querySelector('[data-dock]').textContent = next === 'dock' ? '팝업' : 'Dock';
        panel.querySelector('[data-dock]').setAttribute('aria-pressed', String(next === 'dock'));
        clamp(); root.dispatchEvent(new Event('resize'));
    }
    function bind(handle, edge) {
        function move(dx, dy, r) {
            if (edge === 'dock') { dockWidth = Math.max(160, r.width-dx); dockLayout(); return; }
            if (mode !== 'popup') return;
            let {left,top,width,height} = r;
            if (!edge) { left += dx; top += dy; }
            else {
                if (edge.includes('e')) width += dx;
                if (edge.includes('s')) height += dy;
                if (edge.includes('w')) { width -= dx; left += dx; }
                if (edge.includes('n')) { height -= dy; top += dy; }
            }
            if (width < Math.min(260,innerWidth-16) || height < Math.min(240,innerHeight-16)) return;
            Object.assign(panel.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'}); clamp();
        }
        handle.addEventListener('pointerdown', e => {
            if (e.button !== 0 || e.target.closest('button,input,textarea') || (edge !== 'dock' && mode !== 'popup')) return;
            e.preventDefault(); const r = (edge === 'dock' ? slot : panel).getBoundingClientRect(), x = e.clientX, y = e.clientY;
            handle.setPointerCapture(e.pointerId);
            const onmove = event => move(event.clientX-x,event.clientY-y,r);
            const end = () => {
                handle.removeEventListener('pointermove',onmove); handle.removeEventListener('pointerup',end); handle.removeEventListener('pointercancel',end); panel.removeEventListener('close',end);
                if (handle.hasPointerCapture(e.pointerId)) handle.releasePointerCapture(e.pointerId);
            };
            handle.addEventListener('pointermove',onmove); handle.addEventListener('pointerup',end); handle.addEventListener('pointercancel',end); panel.addEventListener('close',end);
        });
        handle.addEventListener('keydown', e => {
            if (e.target !== handle || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return;
            e.preventDefault(); move(e.key === 'ArrowRight' ? 10 : e.key === 'ArrowLeft' ? -10 : 0,e.key === 'ArrowDown' ? 10 : e.key === 'ArrowUp' ? -10 : 0,(edge === 'dock' ? slot : panel).getBoundingClientRect());
        });
    }
    async function save(kind, button) {
        button.disabled = true;
        const content = text.value, now = new Date();
        try {
            if (kind === 'md') {
                const ok = await root.CharacterCountEditor.saveMarkdown(content);
                status.textContent = ok ? 'MD 저장을 요청했습니다.' : 'MD 저장을 취소했습니다.';
            } else {
                // Use the existing adapter explicitly: keep the user's active SQLite mode intact.
                const adapter = new root.MDPIndexedDbAdapter({getDb: () => root.InDbStorage?.getDatabase() || null});
                await adapter.createDocument({id:'doc_'+(root.crypto.randomUUID ? root.crypto.randomUUID() : Array.from(root.crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')),title:'글자수세기 '+now.toLocaleString(),content,folderId:'root',createdAt:now,updatedAt:now});
                status.textContent = 'inDB에 새 문서로 저장했습니다. 열기 목록에서 확인할 수 있습니다.';
            }
        } catch (error) { status.textContent = '저장 실패: '+error.message; }
        finally { button.disabled = false; }
    }
    function ensure() {
        if (panel) return;
        panel = document.createElement('dialog'); panel.id = 'character-count-panel'; panel.className = 'no-print'; panel.dataset.mode = mode;
        panel.setAttribute('aria-modal','false'); panel.setAttribute('aria-labelledby','character-count-title');
        panel.innerHTML = `<header tabindex="0" title="드래그 또는 방향키로 이동"><strong id="character-count-title">글자수세기</strong><button data-full aria-pressed="false">전체</button><button data-dock aria-pressed="false">Dock</button><button data-close>닫기</button></header><div class="character-count-body"><output aria-live="polite"></output><div class="character-count-actions"><button data-import>선택 가져오기</button><button data-md>md저장</button><button data-indb>inDB저장</button></div><textarea aria-label="글자수세기 텍스트" placeholder="문서에서 선택을 가져오거나 여기에 입력하세요."></textarea><small>한글·영문·이모지: 보이는 글자 단위. 공백 포함에는 줄바꿈·탭도 포함됩니다.</small><p data-status role="status"></p></div>`;
        document.body.append(panel); text = panel.querySelector('textarea'); stats = panel.querySelector('output'); status = panel.querySelector('[data-status]');
        text.addEventListener('input', () => { follow = false; update(); status.textContent = '도구 안의 수정본 · 원문은 유지됩니다.'; });
        panel.querySelector('[data-import]').onclick = importSelection;
        const actions = document.createElement('div'); actions.className = 'character-count-actions';
        actions.innerHTML = '<button data-replace title="가져온 원래 선택 범위를 수정본으로 대체">원문 대체</button><button data-below title="가져온 선택이 끝나는 줄의 바로 아래에 수정본 삽입">아래줄에 넣기</button>';
        text.after(actions);
        actions.querySelector('[data-replace]').onclick = () => applyEdit('replace');
        actions.querySelector('[data-below]').onclick = () => applyEdit('below');
        for (const kind of ['md','indb']) { const b = panel.querySelector('[data-'+kind+']'); b.onclick = () => save(kind,b); }
        panel.querySelector('[data-close]').onclick = () => panel.close();
        panel.querySelector('[data-full]').onclick = () => { if (mode === 'full') setMode(returnMode); else { returnMode = mode; setMode('full'); } };
        panel.querySelector('[data-dock]').onclick = () => setMode(mode === 'dock' ? 'popup' : 'dock');
        panel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); panel.close(); } });
        panel.addEventListener('close', () => { clearInterval(timer); if (mode !== 'popup') setMode('popup'); priorFocus?.isConnected && priorFocus.focus({preventScroll:true}); });
        bind(panel.querySelector('header'),'');
        for (const edge of ['n','s','e','w','nw','ne','sw','se']) {
            const h = document.createElement('span'); h.className = 'character-count-edge'; h.dataset.edge = edge; h.tabIndex = 0; h.setAttribute('role','button'); h.setAttribute('aria-label','창 크기 조절 '+edge+' (방향키)'); panel.append(h); bind(h,edge);
        }
        root.addEventListener('resize', () => { clamp(); dockLayout(); });
        new ResizeObserver(dockLayout).observe(document.getElementById('main-workspace'));
        update();
    }
    function open() {
        capture(); ensure(); if (panel.open) return;
        priorFocus = document.activeElement; panel.show();
        if (!panel.style.width) Object.assign(panel.style,{left:'32px',top:'100px',width:'440px',height:'380px'});
        clamp(); if (remembered && rememberedKey === documentKey() && follow) importSelection();
        timer = setInterval(capture,150);
    }
    document.addEventListener('selectionchange',capture);
    document.addEventListener('select',capture,true);
    document.addEventListener('input',e => { if (!panel?.contains(e.target)) capture(); },true);
    root.CharacterCount = {open,count};
})(window);
