(function () {
    'use strict';
    const embedded = new URLSearchParams(location.search).get('webdav') === '1';
    if (!embedded) return;
    let savedDocumentText = '';
    let lastReportedDocumentText = '';
    const styleSaves = new Map();
    let boundDocument = window.__webdavHostDocument?.path ? { ...window.__webdavHostDocument } : null;
    let pendingOpenDocument = null;
    let explicitlyDetached = false;
    let appliedHostPath = '';
    // Keep the host binding independent of mutable app globals and DB startup.
    window.getWebDavHostDocument = function () {
        if (explicitlyDetached) return null;
        if (!boundDocument && window.__webdavHostDocument?.path) boundDocument = { ...window.__webdavHostDocument };
        if (boundDocument) window.__webdavHostDocument = { ...boundDocument };
        return boundDocument ? { ...boundDocument } : null;
    };
    window.detachWebDavHostDocument = function () {
        explicitlyDetached = true;
        boundDocument = null;
        appliedHostPath = '';
        pendingOpenDocument = null;
        window.__webdavHostDocument = null;
    };
    function requestWebDavSave(closeAfterSave) {
        const host = window.getWebDavHostDocument();
        if (!host?.path) return Promise.reject(Error('원본 WebDAV 파일 연결을 확인하지 못했습니다. 문서 내용을 보존한 채 WebDAV 목록에서 원본을 다시 열어 주세요.'));
        if (pendingOpenDocument) return Promise.reject(Error('WebDAV 문서를 여는 중입니다. 문서가 표시된 뒤 다시 저장하세요.'));
        const requestId = 'mermaid-style-' + crypto.randomUUID(), content = currentDocumentText();
        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => { styleSaves.delete(requestId); reject(Error('WebDAV 저장 확인 시간이 초과되었습니다. 문서를 다시 저장하세요.')); }, 30000);
            styleSaves.set(requestId, { resolve, reject, timer, path: host.path, content });
            window.parent.postMessage({ type: closeAfterSave ? 'webdav-save-document-and-close' : 'webdav-save-document', requestId, path: host.path, fileName: host.fileName, content }, location.origin);
        });
    }
    window.persistMermaidStylesToWebDav = () => requestWebDavSave(false);
    window.saveCurrentDocumentToWebDav = async function (options) {
        try {
            await requestWebDavSave(options?.closeAfterSave === true);
            return true;
        } catch (error) {
            if (typeof window.showToast === 'function') window.showToast(error.message || String(error), 'error');
            return false;
        }
    };
    window.saveCurrentDocumentToWebDavAs = () => saveToWebDav(true);
    document.addEventListener('keydown', function (event) {
        if (!(event.ctrlKey || event.metaKey) || event.altKey || event.key?.toLowerCase() !== 's' || !window.getWebDavHostDocument()?.path) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (event.shiftKey) window.saveCurrentDocumentToWebDavAs();
        else if (typeof window.saveToDB === 'function') window.saveToDB();
        else window.saveCurrentDocumentToWebDav();
    }, true);


    // This synchronous hook also serves the shared main/PV/miniPV link handler.
    window.openWebdavDocumentLink = function (href) {
        let link, app;
        try { link = new URL(href, location.href); app = new URL(window.parent.location.href); } catch (_) { return false; }
        const page = path => path.replace(/\/index\.html$/, '/').replace(/\/$/, '');
        const path = link.searchParams.get('document');
        if (link.origin !== app.origin || page(link.pathname) !== page(app.pathname) || !path || !path.startsWith('/') || path.endsWith('/')) return false;
        window.parent.postMessage({
            type: 'webdav-open-document-link', href: link.href,
            path: window.__webdavHostDocument?.path || '', content: currentDocumentText()
        }, location.origin);
        return true;
    };
    window.addEventListener('click', function (event) {
        const anchor = event.target?.closest?.('a[href]');
        if (!anchor || event.button !== 0) return;
        if (!window.openWebdavDocumentLink(anchor.href)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
    }, true);

    function currentDocumentText() {
        const editor = document.getElementById('viewer-edit-ta');
        return editor && typeof editor.value === 'string' ? editor.value : '';
    }

    function saveToWebDav(saveAs, closeAfterSave) {
        const hostDocument = window.getWebDavHostDocument();
        if (!saveAs) return window.saveCurrentDocumentToWebDav({ closeAfterSave: closeAfterSave === true });
        window.parent.postMessage({
            type: saveAs ? 'webdav-save-document-as' : (closeAfterSave ? 'webdav-save-document-and-close' : 'webdav-save-document'),
            path: hostDocument?.path || '',
            fileName: hostDocument?.fileName || 'document.md',
            content: currentDocumentText()
        }, location.origin);
        return true;
    }

    function openTocPopup() {
        window.parent.postMessage({
            type: 'mdpro-open-toc-popup',
            content: currentDocumentText()
        }, location.origin);
    }

    function scrollToLine(lineIndex) {
        if (typeof window.scrollToLine === 'function') {
            window.scrollToLine(lineIndex);
            return;
        }
        const editor = document.getElementById('viewer-edit-ta');
        if (!editor || !editor.value) return;
        const lines = editor.value.split('\n');
        const safeLine = Math.max(0, Math.min(Number(lineIndex) || 0, Math.max(lines.length - 1, 0)));
        const target = lines.slice(0, safeLine).join('\n');
        const position = target.length + (safeLine > 0 ? 1 : 0);
        editor.focus();
        editor.selectionStart = editor.selectionEnd = position;
        const rect = editor.getBoundingClientRect();
        const lineHeight = parseFloat(getComputedStyle(editor).lineHeight) || 20;
        const offsetLine = safeLine > 0 ? Math.min(safeLine, lines.length - 1) : 0;
        editor.scrollTop = (offsetLine * lineHeight) - rect.height / 4;
    }

    function reportDocumentChange(force) {
        if (!window.getWebDavHostDocument() || pendingOpenDocument) return;
        const content = currentDocumentText();
        if (!force && content === lastReportedDocumentText) return;
        lastReportedDocumentText = content;
        window.parent.postMessage({
            type: 'webdav-document-changed',
            path: window.__webdavHostDocument.path,
            content,
            dirty: content !== savedDocumentText
        }, location.origin);
    }

    function publishTheme() {
        window.parent.postMessage({
            type: 'mdpro-theme-changed',
            theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light'
        }, location.origin);
    }

    function installUi() {
        // Remove the legacy control if an older cached bridge inserted it before
        // this version loaded. WebDAV stays available from the host floating UI.
        document.getElementById('mdpro-webdav-sidebar-button')?.remove();

        const exportButton = document.getElementById('header-export-file-button');
        if (exportButton && !document.getElementById('header-webdav-save-button')) {
            const wrap = document.createElement('div');
            wrap.id = 'webdav-save-dropdown-wrap';
            wrap.className = 'relative flex shrink-0';
            const button = document.createElement('button');
            button.id = 'header-webdav-save-button';
            button.type = 'button';
            button.className = 'p-1.5 sm:p-2 hover:bg-white/15 rounded-l-md transition-colors text-white flex items-center gap-1 shrink-0';
            button.title = '현재 문서를 WebDAV 원본 위치에 저장';
            button.innerHTML = '<i data-lucide="cloud-upload" class="w-[18px] h-[18px] sm:w-5 sm:h-5"></i><span class="header-file-action-label text-sm font-bold">WDsave</span>';
            button.addEventListener('click', function () {
                if (typeof window.saveCurrentDocumentToWebDav === 'function') {
                    window.saveCurrentDocumentToWebDav();
                } else {
                    saveToWebDav(false);
                }
            });
            const toggle = document.createElement('button');
            toggle.type = 'button';
            toggle.className = 'px-1 sm:px-1.5 hover:bg-white/15 text-white rounded-r-md transition-colors flex items-center';
            toggle.title = 'WebDAV 저장 메뉴';
            toggle.setAttribute('aria-label', 'WebDAV 저장 메뉴');
            toggle.setAttribute('aria-expanded', 'false');
            toggle.innerHTML = '<i data-lucide="chevron-down" class="w-3.5 h-3.5"></i>';
            const menu = document.createElement('div');
            menu.id = 'webdav-save-dropdown-menu';
            menu.className = 'hidden absolute z-[90] right-0 top-[calc(100%+6px)] min-w-40 p-1.5 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shadow-xl';
            menu.innerHTML = '<button type="button" data-action="save-as" class="w-full px-3 py-2 rounded flex items-center gap-2 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"><i data-lucide="cloud-upload" class="w-4 h-4"></i><span>WDSaveAs · 새 WebDAV 파일로 저장</span></button><div class="my-1 border-t border-slate-200 dark:border-slate-700"></div><button type="button" data-action="save-close" class="w-full px-3 py-2 rounded flex items-center gap-2 text-left text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"><i data-lucide="save" class="w-4 h-4"></i><span>저장 후 닫기</span></button>';
            const autosaveRow = document.createElement('div');
            autosaveRow.className = 'mt-1 border-t border-slate-200 dark:border-slate-700 px-3 pt-2 pb-1 flex items-center gap-2 whitespace-nowrap text-xs text-slate-700 dark:text-slate-200';
            autosaveRow.innerHTML = '<label for="webdav-autosave-enabled" class="flex items-center gap-2 cursor-pointer">자동저장 <input id="webdav-autosave-enabled" type="checkbox" checked aria-label="WebDAV 자동저장"></label><input id="webdav-autosave-minutes" type="number" value="10" min="1" max="1440" step="1" aria-label="자동저장 간격 (분)" title="자동저장 간격: 1~1440분 (기본 10분)" class="w-12 px-1 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950 text-center"><span>분</span>';
            menu.appendChild(autosaveRow);
            const autosaveEnabled = autosaveRow.querySelector('#webdav-autosave-enabled');
            const autosaveMinutes = autosaveRow.querySelector('#webdav-autosave-minutes');
            function changeAutosaveSettings() {
                const raw = Number(autosaveMinutes.value);
                const minutes = Number.isFinite(raw) && raw >= 1 ? Math.min(1440, Math.floor(raw)) : 10;
                autosaveMinutes.value = String(minutes);
                window.parent.postMessage({ type: 'webdav-autosave-settings-change', enabled: autosaveEnabled.checked, minutes: minutes }, location.origin);
            }
            autosaveEnabled.addEventListener('change', changeAutosaveSettings);
            autosaveMinutes.addEventListener('change', changeAutosaveSettings);
            window.parent.postMessage({ type: 'webdav-autosave-settings-request' }, location.origin);
            toggle.addEventListener('click', function (event) {
                event.stopPropagation();
                const opening = menu.classList.contains('hidden');
                menu.classList.toggle('hidden', !opening);
                toggle.setAttribute('aria-expanded', String(opening));
            });
            menu.querySelector('[data-action="save-as"]').addEventListener('click', function () {
                menu.classList.add('hidden');
                toggle.setAttribute('aria-expanded', 'false');
                if (typeof window.saveCurrentDocumentToWebDavAs === 'function') window.saveCurrentDocumentToWebDavAs();
                else saveToWebDav(true);
            });
            menu.querySelector('[data-action="save-close"]').addEventListener('click', function () {
                menu.classList.add('hidden');
                toggle.setAttribute('aria-expanded', 'false');
                window.saveCurrentDocumentToWebDav({ closeAfterSave: true });
            });
            document.addEventListener('click', function (event) {
                if (!wrap.contains(event.target)) {
                    menu.classList.add('hidden');
                    toggle.setAttribute('aria-expanded', 'false');
                }
            });
            wrap.append(button, toggle, menu);
            exportButton.insertAdjacentElement('afterend', wrap);
            if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons();
        }
        const explorerBar = document.querySelector('#sidebar .webdav-explorer-bar, .webdav-explorer-bar');
        if (explorerBar && !document.getElementById('mdpro-toc-popup-button')) {
            const button = document.createElement('button');
            button.id = 'mdpro-toc-popup-button';
            button.type = 'button';
            button.className = 'px-2 py-1 rounded-md text-xs font-bold border border-transparent hover:bg-white/15 transition-colors bg-white/8 text-white';
            button.textContent = '목차';
            button.title = '문서 목차 열기';
            button.addEventListener('click', openTocPopup);
            explorerBar.appendChild(button);
        }
    }

    function applyEmbeddedDefaultLayout() {
        const sidebar = document.getElementById('sidebar');
        if (sidebar && getComputedStyle(sidebar).display !== 'none' && typeof window.toggleSidebarVisibility === 'function') {
            window.toggleSidebarVisibility();
        }
        const editButton = document.querySelector('[onclick*="toggleMode"][onclick*="edit"]');
        const hostDocument = window.getWebDavHostDocument();
        const rendersAsHtml = !!(hostDocument
            && typeof window.getRenderableHtmlDocument === 'function'
            && window.getRenderableHtmlDocument(currentDocumentText(), hostDocument.fileName) !== null);
        if (!rendersAsHtml && editButton && editButton.getAttribute('aria-pressed') === 'false') editButton.click();
    }

    async function openImageInsertFromFma(image) {
        const src = String(image && image.src || '');
        if (!src) return;
        const response = await fetch(src);
        if (!response.ok) throw new Error('FMA 이미지를 읽지 못했습니다.');
        const blob = await response.blob();
        const dataUrl = await new Promise(function (resolve, reject) {
            const reader = new FileReader();
            reader.onload = function () { resolve(String(reader.result || '')); };
            reader.onerror = function () { reject(reader.error || new Error('이미지 변환 실패')); };
            reader.readAsDataURL(blob);
        });
        try {
            if (typeof isEditMode !== 'undefined' && !isEditMode && typeof toggleMode === 'function') {
                toggleMode('edit');
            }
        } catch (_) {}
        if (typeof window.openImageInsertModal !== 'function' || typeof window.applyImageInsertDataUrl !== 'function') {
            throw new Error('왼쪽 문서의 IMG 기능이 아직 준비되지 않았습니다.');
        }
        window.openImageInsertModal();
        if (typeof window.applyImageInsertDataUrl === 'function') {
            window.applyImageInsertDataUrl(dataUrl, String(image.name || 'fma-image.png'));
        }
        if (typeof window.setImageInsertStatus === 'function') {
            window.setImageInsertStatus('FMA 이미지가 IMG로 전달되었습니다. 저장 방식을 선택한 뒤 문서에 삽입하세요.', false);
        }
    }

    window.addEventListener('message', function (event) {
        const data = event.data;
        if (event.source !== window.parent || event.origin !== location.origin) return;
        if (data?.type === 'webdav-document-save-result' && styleSaves.has(data.requestId)) {
            const pending = styleSaves.get(data.requestId);
            if (data.path !== pending.path) return;
            clearTimeout(pending.timer); styleSaves.delete(data.requestId);
            if (data.ok === true && data.content === pending.content) pending.resolve({ saved: true, storage: 'WebDAV' });
            else pending.reject(Error(data.error || 'WebDAV 문서를 저장하지 못했습니다.'));
            return;
        }
        if (data?.type === 'webdav-autosave-settings') {
            const enabled = document.getElementById('webdav-autosave-enabled');
            const minutes = document.getElementById('webdav-autosave-minutes');
            if (enabled) enabled.checked = data.enabled === true;
            if (minutes) minutes.value = String(data.minutes || 10);
            return;
        }
        if (data?.type === 'webdav-open-image-insert') {
            openImageInsertFromFma(data.image).catch(function (error) {
                if (typeof window.showToast === 'function') window.showToast(error.message || String(error), 'error');
            });
            return;
        }
        if (data?.type === 'webdav-scroll-to-line') {
            scrollToLine(data.lineIndex);
            return;
        }
        if (data?.type === 'webdav-toggle-mini-preview') {
            if (typeof window.toggleMiniPreview === 'function') window.toggleMiniPreview();
            return;
        }
        if (data?.type === 'webdav-document-closed') {
            if (data.path !== window.getWebDavHostDocument()?.path) return;
            window.detachWebDavHostDocument();
            savedDocumentText = lastReportedDocumentText = '';
            if (typeof window.createNewFile === 'function') {
                Promise.resolve(window.createNewFile({ skipSavePrompt: true })).catch(function (error) {
                    if (typeof window.showToast === 'function') window.showToast(error.message || String(error), 'error');
                });
            }
            return;
        }
        if (data?.type === 'webdav-document-saved') {
            if (!window.__webdavHostDocument || String(data.path || '') !== window.__webdavHostDocument.path) return;
            savedDocumentText = typeof data.content === 'string' ? data.content : currentDocumentText();
            lastReportedDocumentText = savedDocumentText;
            reportDocumentChange(true);
            return;
        }
        if (data?.type !== 'webdav-open-document') return;
        if (data.preserveCurrentEdits === true && appliedHostPath === String(data.path || '') && !pendingOpenDocument) return;
        explicitlyDetached = false;
        boundDocument = { path: String(data.path || ''), fileName: String(data.fileName || 'document.md') };
        window.__webdavHostDocument = { ...boundDocument };
        if (!window.__mdproEditorReady && !window.__mdproAppInitialized) {
            // Retain the latest host message even if storage startup is delayed.
            pendingOpenDocument = data;
            return;
        }
        pendingOpenDocument = null;
        if (appliedHostPath === boundDocument.path && currentDocumentText() === String(data.content ?? '')) return;
        savedDocumentText = String(data.content ?? '');
        lastReportedDocumentText = savedDocumentText;
        if (data.binaryContent && /\.docx$/i.test(window.__webdavHostDocument.fileName) && typeof window.openDocxInEditor === 'function') {
            const file = new File([data.binaryContent], window.__webdavHostDocument.fileName, {
                type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
            });
            window.openDocxInEditor(file, {
                skipSavePrompt: true,
                source: 'webdav-dmerge',
                successMessage: 'DMerge 묶음의 DOCX 문서를 열었습니다.'
            });
            return;
        }
        if (typeof window.loadFromExternalContent === 'function') {
            const requestedContent = String(data.content ?? '');
            const requestedPath = window.__webdavHostDocument.path;
            const appliedContent = window.loadFromExternalContent(requestedContent, window.__webdavHostDocument.fileName, { notebookLmSeparators: false });
            appliedHostPath = requestedPath;
            setTimeout(function () {
                if (!window.__webdavHostDocument || window.__webdavHostDocument.path !== requestedPath) return;
                savedDocumentText = currentDocumentText();
                lastReportedDocumentText = savedDocumentText;
                reportDocumentChange(true);
                window.parent.postMessage({
                    type: 'webdav-document-opened',
                    path: requestedPath,
                    applied: String(appliedContent ?? currentDocumentText()) === requestedContent
                        && currentDocumentText() === requestedContent
                }, location.origin);
            }, 0);
            if (typeof window.showToast === 'function') window.showToast('WebDAV 문서를 MDPRO로 열었습니다.');
        }
    });
    window.addEventListener('DOMContentLoaded', installUi, { once: true });
    window.addEventListener('DOMContentLoaded', publishTheme, { once: true });
    new MutationObserver(publishTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    setTimeout(installUi, 800);
    setTimeout(applyEmbeddedDefaultLayout, 850);
    setTimeout(publishTheme, 100);
    document.addEventListener('input', function (event) {
        if (event.target && event.target.id === 'viewer-edit-ta') reportDocumentChange(false);
    }, true);
    setInterval(function () { reportDocumentChange(false); }, 300);
    function announceReady() {
        window.parent.postMessage({ type: 'mdpro-ready' }, location.origin);
    }
    function applyPendingHostDocument() {
        const pending = pendingOpenDocument;
        if (pending) window.dispatchEvent(new MessageEvent('message', { data: pending, source: window.parent, origin: location.origin }));
        announceReady();
    }
    window.addEventListener('mdpro-editor-ready', applyPendingHostDocument, { once: true });
    window.addEventListener('mdpro-app-initialized', applyPendingHostDocument, { once: true });
    // The bridge may be injected after DOMContentLoaded, or before async DB init.
    if (document.readyState === 'complete' || document.readyState === 'interactive') installUi();
    window.parent.postMessage({ type: 'mdpro-bridge-ready' }, location.origin);
    if (window.__mdproEditorReady || window.__mdproAppInitialized) announceReady();
})();
