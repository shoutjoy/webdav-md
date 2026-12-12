(function (root) {
    'use strict';
    let panel, text, interim, status, startButton, stopButton, language, insertButton, punctuation;
    let recognition = null, wanted = false, restartTimer, stopTimer, failures = 0;
    let owner, previousFocus, popupRect, fullscreen = false;
    let historyList, historyStatus, historyToggle, historyPanel, historyLimit = 50, historyRequest = 0;
    let historyQueue = Promise.resolve(), lastHistoryTime = 0;
    const key = () => root.getDictationDocumentKey();
    const join = (a, b) => a && b ? a + (/\s$/.test(a) || /^\s/.test(b) ? '' : ' ') + b : a || b;
    const RESTART_DELAY = 1500;
    function punctuate(value) {
        if (!punctuation.checked) return value;
        // Preserve existing marks, decimals and line breaks; infer Korean sentence endings.
        let result = String(value).replace(/(습니까|입니까|나요|까요)(?=\s|$)(?!\s*[.!?。！？…,:;])/g, '$1?')
            .replace(/(습니다|입니다|겁니다|거예요|이에요|예요|해요|돼요|세요|지요|네요|군요|어요|아요|한다|된다|있다|없다|이다|했다|겠다)(?=\s|$)(?!\s*[.!?。！？…,:;])/g, '$1.');
        if (result.trim() && !/[.!?。！？…,:;]["'”’」』)\]]*\s*$/.test(result)) {
            result = result.replace(/(["'”’」』)\]]*\s*)$/, '.$1');
        }
        return result;
    }
    function resumeAfterBreak() {
        const Engine = root.SpeechRecognition || root.webkitSpeechRecognition;
        if (!Engine || !root.isSecureContext) { wanted = false; controls(); return; }
        wanted = true; failures = 0;
        message('줄 바꿈 · 1.5초 후 받아쓰기를 다시 시작합니다.'); controls();
        restartTimer = setTimeout(() => listen(Engine), RESTART_DELAY);
    }
    function newline(event) {
        if (event.isComposing || event.keyCode === 229 || event.repeat) return;
        event.preventDefault(); event.stopPropagation();
        const listening = wanted || !!recognition;
        // Enter confirms the visible interim phrase and retires the old engine,
        // so a late final cannot erase the line break or duplicate that phrase.
        const partial = interim.textContent;
        detach();
        if (listening) {
            if (partial) text.value = join(text.value, punctuate(partial));
            text.setSelectionRange(text.value.length, text.value.length);
        }
        text.setRangeText('\n', text.selectionStart, text.selectionEnd, 'end');
        interim.textContent = ''; text.scrollTop = text.scrollHeight;
        resumeAfterBreak();
    }
    function message(value) { status.textContent = value; }
    async function historyDatabase() {
        if (!root.isInDbStorageEnabled()) throw new Error('설정에서 inDB 사용을 켜 주세요.');
        return root.ensureMainDatabaseReady();
    }
    async function refreshHistory() {
        const requestId = ++historyRequest;
        historyStatus.textContent = '히스토리 불러오는 중…';
        try {
            const database = await historyDatabase();
            const rows = await new Promise((resolve, reject) => {
                const tx = database.transaction('dictation_history', 'readonly');
                const request = tx.objectStore('dictation_history').index('by_createdAt').openCursor(null, 'prev');
                const result = [];
                request.onsuccess = () => {
                    const cursor = request.result;
                    if (!cursor || result.length > historyLimit) return resolve(result);
                    result.push(cursor.value); cursor.continue();
                };
                request.onerror = () => reject(request.error);
                tx.onabort = () => reject(tx.error || new Error('히스토리 읽기가 취소되었습니다.'));
            });
            if (requestId !== historyRequest || !panel.open || historyPanel.hidden) return;
            historyList.replaceChildren();
            historyStatus.textContent = rows.length ? '최근 기록부터 표시합니다. 항목을 누르면 내용을 펼칩니다.' : '저장된 받아쓰기 히스토리가 없습니다.';
            for (const record of rows.slice(0, historyLimit)) {
                const item = document.createElement('details');
                item.className = 'dictation-history-item';
                const summary = document.createElement('summary');
                summary.textContent = new Date(record.createdAt).toLocaleString('ko-KR') + ' · ' + (record.document?.name || 'Untitled');
                const metadata = document.createElement('p');
                metadata.textContent = ['문서: ' + (record.document?.name || 'Untitled'), '저장소: ' + (record.document?.storageMode || '미확인'), record.document?.id && '문서 ID: ' + record.document.id, record.document?.path && '경로: ' + record.document.path].filter(Boolean).join('\n');
                const content = document.createElement('pre');
                content.textContent = record.content || '';
                item.append(summary, metadata, content); historyList.append(item);
            }
            if (rows.length > historyLimit) {
                const more = document.createElement('button'); more.type = 'button'; more.textContent = '더 보기';
                more.onclick = () => { historyLimit += 50; refreshHistory(); }; historyList.append(more);
            }
        } catch (error) {
            if (requestId === historyRequest && panel.open) historyStatus.textContent = '히스토리: ' + (error.message || String(error));
        }
    }
    function saveInsertionHistory(content, documentInfo, position) {
        lastHistoryTime = Math.max(Date.now(), lastHistoryTime + 1);
        const record = {
            id: 'dictation-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2)), createdAt: lastHistoryTime,
            document: documentInfo, content, insertion: {from:position, to:position+content.length},
            language: language.value, autoPunctuation: punctuation.checked
        };
        historyQueue = historyQueue.then(async () => {
            await historyDatabase();
            if (!await root.saveFeatureRecordToInDb('dictation_history', record)) throw new Error('inDB에 기록하지 못했습니다.');
            if (panel.open) {
                historyStatus.textContent = '삽입 내용을 inDB 히스토리에 저장했습니다.';
                if (!historyPanel.hidden) await refreshHistory();
            }
        }).catch(error => {
            historyStatus.textContent = '문서에는 삽입됨 · 히스토리 저장 실패: ' + (error.message || String(error));
        });
    }
    function controls() {
        const busy = wanted || !!recognition;
        startButton.disabled = busy;
        stopButton.disabled = !busy;
        language.disabled = busy;
        text.readOnly = busy;
        insertButton.disabled = busy || !text.value.trim();
        panel.setAttribute('aria-busy', String(busy));
    }
    function detach() {
        clearTimeout(restartTimer); clearTimeout(stopTimer);
        const old = recognition;
        recognition = null;
        if (old) { old.onstart = old.onresult = old.onerror = old.onend = null; try { old.abort(); } catch (_) {} }
    }
    function stop() {
        wanted = false; clearTimeout(restartTimer);
        if (recognition) {
            message('마지막 문장을 마무리하는 중…');
            try { recognition.stop(); } catch (_) { detach(); }
            // Some engines omit end after a device failure. Never leave controls locked.
            stopTimer = setTimeout(() => { detach(); controls(); message('중지됨 · 확정된 문장을 검토해 주세요.'); }, 2500);
        } else message('중지됨 · 확정된 문장을 검토해 주세요.');
        controls();
    }
    function start() {
        const Engine = root.SpeechRecognition || root.webkitSpeechRecognition;
        if (!Engine) { message('이 환경은 음성 인식을 지원하지 않습니다. Chrome 또는 Edge에서 열어 주세요.'); return; }
        if (!root.isSecureContext) { message('마이크 사용에는 HTTPS 또는 localhost 접속이 필요합니다.'); return; }
        if (recognition || wanted) return;
        wanted = true; failures = 0; interim.textContent = ''; controls(); listen(Engine);
    }
    function listen(Engine) {
        if (!wanted || !panel.open) return;
        let engine;
        try { engine = new Engine(); } catch (error) { wanted = false; controls(); message('음성 인식을 시작하지 못했습니다: ' + error.message); return; }
        recognition = engine;
        engine.lang = language.value; engine.continuous = true; engine.interimResults = true; engine.maxAlternatives = 1;
        const base = text.value;
        const finalized = new Map();
        let received = false, failed = false;
        message('마이크 연결 중… 권한 요청을 허용해 주세요.');
        engine.onstart = () => { if (recognition === engine && wanted) message('● 듣는 중 · 박스 밖에서 문서를 계속 편집할 수 있습니다.'); };
        engine.onresult = event => {
            if (recognition !== engine || !panel.open) return;
            let finalText = '', partial = '';
            // Results are cumulative per engine session. Rebuild to avoid duplicate finals.
            for (let i = 0; i < event.results.length; i++) {
                const result = event.results[i];
                if (result.isFinal) {
                    const raw = result[0].transcript;
                    if (finalized.get(i)?.raw !== raw) finalized.set(i, {raw, value:punctuate(raw)});
                    finalText = join(finalText, finalized.get(i).value);
                }
                else partial = join(partial, result[0].transcript);
            }
            text.value = join(base, finalText);
            text.setSelectionRange(text.value.length, text.value.length);
            interim.textContent = partial;
            text.scrollTop = text.scrollHeight;
            received = true; failures = 0; controls();
        };
        engine.onerror = event => {
            if (recognition !== engine) return;
            if (event.error === 'no-speech' && wanted) { message('음성 대기 중…'); return; }
            failed = true; wanted = false;
            const errors = {
                'not-allowed': '마이크 권한이 거부되었습니다. 브라우저 사이트 설정에서 마이크를 허용한 뒤 시작해 주세요.',
                'service-not-allowed': '브라우저 음성 인식 서비스가 허용되지 않습니다.',
                'audio-capture': '마이크를 찾을 수 없습니다. 장치 연결과 사용 권한을 확인해 주세요.',
                network: '음성 인식 서비스에 연결하지 못했습니다. 네트워크를 확인한 뒤 다시 시작해 주세요.',
                'language-not-supported': '선택한 언어를 지원하지 않습니다.'
            };
            message(errors[event.error] || '음성 인식이 중단되었습니다: ' + event.error);
            detach(); controls();
        };
        engine.onend = () => {
            if (recognition !== engine) return;
            recognition = null; clearTimeout(stopTimer);
            if (!wanted) { if (!failed) message('중지됨 · 확정된 문장을 검토해 주세요.'); controls(); return; }
            if (!received) failures++;
            if (failures >= 3) { wanted = false; message('음성이 감지되지 않아 중지했습니다. 시작 버튼으로 다시 시도하세요.'); controls(); return; }
            interim.textContent = ''; message('음성 인식 다시 연결 중…');
            restartTimer = setTimeout(() => listen(Engine), RESTART_DELAY);
            controls();
        };
        try { engine.start(); } catch (error) { wanted = false; detach(); controls(); message('음성 인식을 시작하지 못했습니다: ' + error.message); }
    }
    function insert() {
        const editor = document.getElementById('viewer-edit-ta');
        if (recognition || wanted || !text.value.trim()) return;
        if (!root.canInsertDictation() || !editor || editor.readOnly || editor.disabled || owner !== key()) { message('문서가 바뀌었거나 편집할 수 없습니다. 받아쓴 내용은 복사해서 사용할 수 있습니다.'); return; }
        const documentInfo = root.getDictationDocumentInfo();
        const content = text.value;
        const view = editor.__mdCm6View;
        if (view) {
            const position = view.state.selection.main.to;
            view.dispatch({changes:{from:position,to:position,insert:text.value},selection:{anchor:position+text.value.length},userEvent:'input.dictation'});
            editor.value = view.state.doc.toString();
            editor.dispatchEvent(new Event('input',{bubbles:true}));
            view.focus();
            message('현재 커서에 삽입했습니다. 문서에서 실행 취소할 수 있습니다.');
            saveInsertionHistory(content, documentInfo, position);
            return;
        }
        // Insert, never replace a background selection. Resolve the latest cursor at apply time.
        const position = editor.selectionEnd;
        editor.setSelectionRange(position, position);
        const before = editor.value;
        root.insertLiteralAtCursor(text.value);
        if (editor.value !== before) {
            message('현재 커서에 삽입했습니다. 문서에서 실행 취소할 수 있습니다.');
            saveInsertionHistory(content, documentInfo, position);
        }
        else message('편집 모드에서 커서를 놓고 다시 삽입해 주세요.');
    }
    function clamp() {
        if (!panel?.open) return;
        const r = panel.getBoundingClientRect(), width = Math.min(r.width, innerWidth - 16), height = Math.min(r.height, innerHeight - 16);
        Object.assign(panel.style, {width:width+'px', height:height+'px', left:Math.max(8, Math.min(r.left, innerWidth-width-8))+'px', top:Math.max(8, Math.min(r.top, innerHeight-height-8))+'px'});
    }
    function bindWindow(handle, edge) {
        handle.addEventListener('pointerdown', event => {
            if (event.button !== 0 || fullscreen || event.target.closest('button,select,textarea')) return;
            event.preventDefault();
            const rect = panel.getBoundingClientRect(), x = event.clientX, y = event.clientY;
            handle.setPointerCapture(event.pointerId);
            const move = e => {
                const dx = e.clientX-x, dy = e.clientY-y;
                let {left, top, width, height} = rect;
                if (!edge) { left += dx; top += dy; }
                else {
                    if (edge.includes('e')) width += dx;
                    if (edge.includes('s')) height += dy;
                    if (edge.includes('w')) { width -= dx; left += dx; }
                    if (edge.includes('n')) { height -= dy; top += dy; }
                    if (width < Math.min(300, innerWidth-16) || height < Math.min(280, innerHeight-16)) return;
                }
                Object.assign(panel.style, {left:left+'px', top:top+'px', width:width+'px', height:height+'px'}); clamp();
            };
            const end = () => {
                handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', end); handle.removeEventListener('pointercancel', end); panel.removeEventListener('close', end);
                if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId);
            };
            handle.addEventListener('pointermove', move); handle.addEventListener('pointerup', end); handle.addEventListener('pointercancel', end); panel.addEventListener('close', end);
        });
        handle.addEventListener('keydown', event => {
            if (event.target !== handle || !/^Arrow/.test(event.key) || fullscreen) return;
            event.preventDefault(); const r = panel.getBoundingClientRect();
            const dx = event.key === 'ArrowRight' ? 10 : event.key === 'ArrowLeft' ? -10 : 0;
            const dy = event.key === 'ArrowDown' ? 10 : event.key === 'ArrowUp' ? -10 : 0;
            if (!edge) Object.assign(panel.style, {left:r.left+dx+'px', top:r.top+dy+'px'});
            else Object.assign(panel.style, {width:Math.max(Math.min(300,innerWidth-16),r.width+dx)+'px', height:Math.max(Math.min(280,innerHeight-16),r.height+dy)+'px'});
            clamp();
        });
    }
    function ensure() {
        if (panel) return;
        panel = document.createElement('dialog'); panel.id='dictation-panel'; panel.className='no-print'; panel.setAttribute('aria-modal','false'); panel.setAttribute('aria-labelledby','dictation-title');
        panel.innerHTML = `<header tabindex="0" title="드래그 또는 방향키로 이동"><strong id="dictation-title">🎙 받아적기 <small>STT</small></strong><button type="button" data-full aria-label="전체화면 전환">⛶</button><button type="button" data-close aria-label="받아적기 닫기">✕</button></header>
          <div class="dictation-body"><div class="dictation-toolbar"><select aria-label="인식 언어"><option value="ko-KR">한국어</option><option value="en-US">English</option><option value="ja-JP">日本語</option></select><button type="button" data-start>● 시작</button><button type="button" data-stop>■ 중지</button></div>
          <p data-status role="status" aria-live="polite"></p><textarea aria-label="확정된 받아쓰기" placeholder="말씀하신 내용이 여기에 실시간으로 나타납니다. 중지 후 수정할 수 있습니다."></textarea><div data-interim aria-label="인식 중인 문장" aria-live="polite"></div>
          <footer><button type="button" data-copy>복사</button><button type="button" data-insert>현재 커서에 삽입</button></footer>
          <label class="dictation-punctuation"><input type="checkbox" data-punctuation checked>문장부호 자동 삽입 <small>(마침표·물음표)</small></label>
          <div class="dictation-history"><button type="button" data-history aria-expanded="false" aria-controls="dictation-history-panel">히스토리</button><p data-history-status role="status" aria-live="polite"></p><section id="dictation-history-panel" aria-label="받아쓰기 삽입 히스토리" hidden><div data-history-list></div></section></div>
          <small>Enter: 줄 바꿈 후 1.5초 뒤 다시 듣기 · 음성이 브라우저의 인식 서비스로 전송될 수 있습니다.</small></div>`;
        document.body.append(panel);
        text=panel.querySelector('textarea'); interim=panel.querySelector('[data-interim]'); status=panel.querySelector('[data-status]'); language=panel.querySelector('select'); startButton=panel.querySelector('[data-start]'); stopButton=panel.querySelector('[data-stop]'); insertButton=panel.querySelector('[data-insert]');
        punctuation=panel.querySelector('[data-punctuation]');
        historyList=panel.querySelector('[data-history-list]'); historyStatus=panel.querySelector('[data-history-status]');
        historyPanel=panel.querySelector('#dictation-history-panel'); historyToggle=panel.querySelector('[data-history]');
        historyToggle.onclick = () => {
            historyPanel.hidden = !historyPanel.hidden; historyToggle.setAttribute('aria-expanded', String(!historyPanel.hidden));
            if (!historyPanel.hidden) { historyLimit = 50; refreshHistory(); } else historyRequest++;
        };
        startButton.onclick=start; stopButton.onclick=stop; insertButton.onclick=insert;
        text.addEventListener('input', controls);
        text.addEventListener('keydown', event => { if (event.key === 'Enter') newline(event); });
        text.addEventListener('beforeinput', event => {
            if (!event.isComposing && /^(insertLineBreak|insertParagraph)$/.test(event.inputType)) newline(event);
        });
        panel.querySelector('[data-close]').onclick=() => panel.close();
        panel.querySelector('[data-copy]').onclick=async () => { try { await navigator.clipboard.writeText(text.value); message('확정된 내용을 복사했습니다.'); } catch (_) { text.focus(); text.select(); message('복사 권한이 없습니다. 선택한 내용을 Ctrl+C로 복사해 주세요.'); } };
        panel.querySelector('[data-full]').onclick=() => {
            if (!fullscreen) { popupRect=panel.style.cssText; Object.assign(panel.style,{left:'8px',top:'8px',width:innerWidth-16+'px',height:innerHeight-16+'px'}); }
            else panel.style.cssText=popupRect;
            fullscreen=!fullscreen; panel.classList.toggle('is-fullscreen', fullscreen); clamp();
        };
        panel.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); panel.close(); } });
        panel.addEventListener('close', () => { wanted=false; detach(); controls(); message('중지됨 · 받아쓴 내용은 이 탭에서 유지됩니다.'); if (previousFocus?.isConnected) previousFocus.focus({preventScroll:true}); });
        bindWindow(panel.querySelector('header'), '');
        for (const edge of ['n','s','e','w','nw','ne','sw','se']) {
            const h=document.createElement('span'); h.className='dictation-edge'; h.dataset.edge=edge; h.tabIndex=0; h.setAttribute('role','button'); h.setAttribute('aria-label','창 크기 조절 '+edge+' (방향키)'); panel.append(h); bindWindow(h,edge);
        }
        root.addEventListener('resize', () => { if (fullscreen) Object.assign(panel.style,{width:innerWidth-16+'px',height:innerHeight-16+'px'}); clamp(); });
        root.addEventListener('pagehide', () => { wanted=false; detach(); });
    }
    function open(context) {
        ensure();
        if (panel.open) return;
        previousFocus=document.getElementById('viewer-edit-ta') || document.activeElement;
        owner=key(); panel.show();
        if (!panel.style.width) {
            const anchor=context?.anchor;
            Object.assign(panel.style, {width:'460px',height:'420px',left:(anchor?.left || 40)+'px',top:((anchor?.top || 40)+(anchor?.lineHeight || 24))+'px'});
        }
        clamp(); controls(); start();
    }
    root.Dictation = { open, stop };
})(window);
