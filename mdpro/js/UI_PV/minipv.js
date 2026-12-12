const MINI_PREVIEW_KEY = 'md_viewer_minipv_enabled';
const MINI_PREVIEW_LAYOUT_KEY = 'md_viewer_minipv_layout';
const MINI_PREVIEW_EDITOR_SYNC_KEY = 'md_viewer_minipv_editor_sync_enabled';
const MINI_PREVIEW_HTML = ''
    + '<div id="mini-preview-panel" class="hidden fixed top-2 right-2 w-[340px] max-w-[42vw] h-[68%] bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-md shadow-2xl overflow-hidden no-print z-[70]">'
    + '<div id="mini-preview-header" class="flex items-center justify-between px-2 py-1 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 cursor-move touch-none select-none">'
    + '<span class="text-xs font-bold text-slate-700 dark:text-slate-200">miniPV</span>'
    + '<div id="mini-preview-actions" class="flex items-center gap-1">'
    + '<button type="button" id="btn-mini-preview-zoom-out" onclick="miniPreviewAdjustZoom(-0.1)" class="text-[11px] px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">-</button>'
    + '<span id="mini-preview-zoom-label" class="text-[11px] px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900">100%</span>'
    + '<button type="button" id="btn-mini-preview-zoom-in" onclick="miniPreviewAdjustZoom(0.1)" class="text-[11px] px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">+</button>'
    + '<button type="button" id="btn-mini-preview-view-mode" onclick="toggleMiniPreviewViewMode()" aria-pressed="false" title="ToC 보기" class="text-[10px] px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300">ToC</button>'
    + '<button type="button" id="btn-mini-preview-sync-editor" onclick="toggleMiniPreviewEditorSync()" aria-pressed="true" title="ED → PV 연속 동기화: ON" class="text-[11px] px-1.5 py-0.5 rounded border border-indigo-500 bg-indigo-600 text-white dark:bg-indigo-500 dark:text-white hover:bg-indigo-700 dark:hover:bg-indigo-600">ED</button>'
    + '<button type="button" id="btn-mini-preview-sync-pv" onclick="syncEditorScrollToMiniPreview()" title="PV → ED: miniPV 현재 위치로 에디터 이동" class="text-[11px] px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 active:bg-indigo-100 dark:active:bg-indigo-900">PV</button>'
    + '<button type="button" id="btn-mini-preview-fullscreen" data-compact-label="⛶" onclick="toggleMiniPreviewFullscreen()" class="text-[11px] px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">전체</button>'
    + '<button type="button" id="btn-mini-preview-close" data-compact-label="×" onclick="toggleMiniPreview()" class="text-[11px] px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">닫기</button>'
    + '</div></div>'
    + '<div id="mini-preview-content" class="markdown-body mini-preview-content h-[calc(100%-34px)] overflow-auto p-3 text-[13px] leading-6 bg-white dark:bg-slate-900"></div>'
    + '<div class="mini-preview-resize-handle mini-preview-resize-n" data-resize-direction="n" title="위쪽에서 높이 조절"></div>'
    + '<div class="mini-preview-resize-handle mini-preview-resize-e" data-resize-direction="e" title="오른쪽에서 너비 조절"></div>'
    + '<div class="mini-preview-resize-handle mini-preview-resize-s" data-resize-direction="s" title="아래쪽에서 높이 조절"></div>'
    + '<div class="mini-preview-resize-handle mini-preview-resize-w" data-resize-direction="w" title="왼쪽에서 너비 조절"></div>'
    + '<div class="mini-preview-resize-handle mini-preview-resize-ne" data-resize-direction="ne" title="오른쪽 위에서 크기 조절"></div>'
    + '<div class="mini-preview-resize-handle mini-preview-resize-se" data-resize-direction="se" title="오른쪽 아래에서 크기 조절"></div>'
    + '<div class="mini-preview-resize-handle mini-preview-resize-sw" data-resize-direction="sw" title="왼쪽 아래에서 크기 조절"></div>'
    + '<div class="mini-preview-resize-handle mini-preview-resize-nw" data-resize-direction="nw" title="왼쪽 위에서 크기 조절"></div>'
    + '</div>';

let miniPreviewRightDock = null;
let miniPreviewReturnToDock = false;
let miniPreviewDockWidth = 480;
try { const width = Number(localStorage.getItem('md_viewer_minipv_dock_width')); if (Number.isFinite(width) && width >= 140) miniPreviewDockWidth = width; } catch (_) {}

let miniPreviewPanel = null;
let miniPreviewContent = null;
let miniPreviewHeader = null;
let miniPreviewResizeHandles = [];
let miniPreviewEnabled = false;
let miniPreviewDragBound = false;
let miniPreviewDragging = false;
let miniPreviewResizing = false;
let miniPreviewFullscreen = false;
let miniPreviewZoom = 1;
let miniPreviewViewMode = 'preview';
let miniPreviewEditorSyncEnabled = getMiniPreviewEditorSyncEnabledFromLocal();
let miniPreviewSyncTimer = null;
// Keep the latest navigation intent through delayed renders and Dock resizes.
let miniPreviewSyncFollowsScroll = false;
let miniPreviewLastSelectionKey = null;
let miniPreviewDragOffsetX = 0;
let miniPreviewDragOffsetY = 0;
let miniPreviewStartX = 0;
let miniPreviewStartY = 0;
let miniPreviewStartW = 0;
let miniPreviewStartH = 0;
let miniPreviewStartLeft = 0;
let miniPreviewStartTop = 0;
let miniPreviewResizeMode = '';
let miniPreviewLayoutBeforeFullscreen = null;
let miniPreviewRenderToken = 0;
let miniPreviewActivePointerId = null;
let miniPreviewPendingLineSync = null;
let miniPreviewLineSyncToken = 0;
let miniPreviewLineSyncUntil = 0;
let miniPreviewDockedToSidebar = false;
let miniPreviewSidebarPreviousTab = 'files';
let miniPreviewWasEnabledBeforeDock = false;

window.MiniPreviewUI = window.MiniPreviewUI || {};
window.MiniPreviewUI.ready = loadMiniPreviewHtml();

function bindMiniPreviewElements() {
    miniPreviewPanel = document.getElementById('mini-preview-panel');
    // The editor viewport scrolls for long documents. Keeping the floating
    // panel inside it makes the header and bottom resize handles scroll behind
    // the toolbars. Mount it at the document level and position it against the
    // editor's visible rectangle instead.
    if (miniPreviewPanel && !miniPreviewDockedToSidebar && !miniPreviewRightDock && miniPreviewPanel.parentElement !== document.body) {
        document.body.appendChild(miniPreviewPanel);
    }
    miniPreviewContent = document.getElementById('mini-preview-content');
    miniPreviewHeader = document.getElementById('mini-preview-header');
    miniPreviewResizeHandles = Array.from(document.querySelectorAll('#mini-preview-panel .mini-preview-resize-handle'));
    if (miniPreviewHeader) {
        miniPreviewHeader.style.touchAction = 'none';
        miniPreviewHeader.style.userSelect = 'none';
        miniPreviewHeader.style.webkitUserSelect = 'none';
    }
    if (miniPreviewPanel) {
        if (!document.getElementById('btn-mini-preview-dock')) {
            const button = document.createElement('button');
            button.id = 'btn-mini-preview-dock'; button.type = 'button'; button.textContent = 'Dock';
            button.className = document.getElementById('btn-mini-preview-fullscreen').className;
            button.setAttribute('aria-pressed', 'false'); button.title = '문서 오른쪽에 miniPV 분할';
            button.onclick = function () { toggleMiniPreviewRightDock(); };
            document.getElementById('mini-preview-actions').insertBefore(button, document.getElementById('btn-mini-preview-fullscreen'));
        }
        updateMiniPreviewFullscreenUi();
        updateMiniPreviewSyncUi();
        updateMiniPreviewViewModeUi();
    }
}

function ensureMiniPreviewHtml() {
    const host = document.getElementById('mini-preview-host') || document.getElementById('content-viewport');
    if (!host || document.getElementById('mini-preview-panel')) {
        bindMiniPreviewElements();
        return;
    }
    host.insertAdjacentHTML('beforeend', MINI_PREVIEW_HTML);
    bindMiniPreviewElements();
}

function loadMiniPreviewHtml() {
    return fetch('./js/UI_PV/minipv.html?v=20260911-free-vertical-3', { cache: 'no-cache' })
        .then(function (res) {
            if (!res.ok) throw new Error('Failed to load miniPV HTML.');
            return res.text();
        })
        .then(function (html) {
            const host = document.getElementById('mini-preview-host') || document.getElementById('content-viewport');
            if (!host || document.getElementById('mini-preview-panel')) {
                bindMiniPreviewElements();
                return;
            }
            host.insertAdjacentHTML('beforeend', html);
            bindMiniPreviewElements();
        })
        .catch(function () {
            ensureMiniPreviewHtml();
        });
}

function getMiniPreviewEnabledFromLocal() {
    try {
        return localStorage.getItem(MINI_PREVIEW_KEY) === '1';
    } catch (_) {
        return false;
    }
}

function setMiniPreviewEnabledToLocal(enabled) {
    try {
        localStorage.setItem(MINI_PREVIEW_KEY, enabled ? '1' : '0');
    } catch (_) {}
}

function getMiniPreviewEditorSyncEnabledFromLocal() {
    try {
        const stored = localStorage.getItem(MINI_PREVIEW_EDITOR_SYNC_KEY);
        return stored === null ? true : stored === '1';
    } catch (_) {
        return true;
    }
}

function setMiniPreviewEditorSyncEnabledToLocal(enabled) {
    try {
        localStorage.setItem(MINI_PREVIEW_EDITOR_SYNC_KEY, enabled ? '1' : '0');
    } catch (_) {}
}

function getMiniPreviewLayoutFromLocal() {
    try {
        const raw = localStorage.getItem(MINI_PREVIEW_LAYOUT_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return null;
        return {
            left: Number(parsed.left),
            top: Number(parsed.top),
            width: Number(parsed.width),
            height: Number(parsed.height)
        };
    } catch (_) {
        return null;
    }
}

function setMiniPreviewLayoutToLocal(layout) {
    try {
        localStorage.setItem(MINI_PREVIEW_LAYOUT_KEY, JSON.stringify(layout || {}));
    } catch (_) {}
}

function getMiniPreviewContainerRect() {
    const container = editorContainer || document.getElementById('content-viewport');
    if (!container) return null;
    const rect = container.getBoundingClientRect();
    // Horizontal placement follows the editor so a docked AI JENA is avoided,
    // but vertical placement may use the complete MDPRO frame, including the
    // status/footer area below the document viewport.
    const viewportBottom = Math.max(rect.bottom, Number(window.innerHeight) || rect.bottom);
    return {
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: viewportBottom,
        width: rect.width,
        height: Math.max(1, viewportBottom - rect.top)
    };
}

function getMiniPreviewAvoidRects(containerRect) {
    const panel = document.getElementById('ai-chat-panel');
    if (!panel || panel === miniPreviewPanel || panel.getAttribute('aria-hidden') === 'true') return [];
    const style = typeof window.getComputedStyle === 'function' ? window.getComputedStyle(panel) : null;
    if (style && (style.display === 'none' || style.visibility === 'hidden')) return [];
    const rect = panel.getBoundingClientRect();
    if (!rect || rect.width < 2 || rect.height < 2) return [];
    const intersects = rect.right > containerRect.left && rect.left < containerRect.right
        && rect.bottom > containerRect.top && rect.top < containerRect.bottom;
    return intersects ? [rect] : [];
}

function clampMiniPreviewLayoutToContainer(layoutInput, rect) {
    const layout = layoutInput || {};
    if (!rect) return { left: 8, top: 8, width: 340, height: 380 };
    const minW = 180;
    const minH = 96;
    const visibleEdge = 48;
    // Permit intentionally oversized panels. Keeping only the header or a
    // useful edge visible gives the user substantially more vertical travel
    // while still leaving a way to drag the panel back into view.
    const maxW = Math.max(minW, Math.floor(rect.width * 1.5));
    const maxH = Math.max(minH, Math.floor(rect.height * 2));
    const width = Math.max(minW, Math.min(Number(layout.width) || 340, maxW));
    const height = Math.max(minH, Math.min(Number(layout.height) || Math.floor(rect.height * 0.68), maxH));
    const minLeft = Math.min(8, Math.floor(visibleEdge - width));
    const maxLeft = Math.max(8, Math.floor(rect.width - visibleEdge));
    const minTop = 8;
    const maxTop = Math.max(8, Math.floor(rect.height - visibleEdge));
    const left = Math.max(minLeft, Math.min(Number(layout.left), maxLeft));
    const top = Math.max(minTop, Math.min(Number(layout.top), maxTop));
    return {
        left: Number.isFinite(left) ? left : Math.max(minLeft, Math.floor(rect.width - width - 8)),
        top: Number.isFinite(top) ? top : 8,
        width: width,
        height: height
    };
}

function miniPreviewOverlapArea(layout, avoidRect, containerRect) {
    const left = containerRect.left + layout.left;
    const top = containerRect.top + layout.top;
    const right = left + layout.width;
    const bottom = top + layout.height;
    const overlapW = Math.max(0, Math.min(right, avoidRect.right) - Math.max(left, avoidRect.left));
    const overlapH = Math.max(0, Math.min(bottom, avoidRect.bottom) - Math.max(top, avoidRect.top));
    return overlapW * overlapH;
}

function avoidMiniPreviewObstructions(layout, containerRect) {
    const avoidRects = getMiniPreviewAvoidRects(containerRect);
    if (!avoidRects.length) return layout;
    const gap = 12;
    let current = layout;
    avoidRects.forEach(function (avoidRect) {
        if (!miniPreviewOverlapArea(current, avoidRect, containerRect)) return;
        const relativeLeft = avoidRect.left - containerRect.left;
        const relativeTop = avoidRect.top - containerRect.top;
        const candidates = [
            { ...current, left: relativeLeft - current.width - gap },
            { ...current, left: avoidRect.right - containerRect.left + gap },
            { ...current, top: relativeTop - current.height - gap },
            { ...current, top: avoidRect.bottom - containerRect.top + gap }
        ].map(function (candidate) {
            return clampMiniPreviewLayoutToContainer(candidate, containerRect);
        });
        candidates.push(current);
        candidates.sort(function (a, b) {
            const areaA = miniPreviewOverlapArea(a, avoidRect, containerRect);
            const areaB = miniPreviewOverlapArea(b, avoidRect, containerRect);
            if (areaA !== areaB) return areaA - areaB;
            const distanceA = Math.abs(a.left - current.left) + Math.abs(a.top - current.top);
            const distanceB = Math.abs(b.left - current.left) + Math.abs(b.top - current.top);
            return distanceA - distanceB;
        });
        current = candidates[0];
    });
    return current;
}

function clampMiniPreviewLayout(layoutInput) {
    const rect = getMiniPreviewContainerRect();
    const clamped = clampMiniPreviewLayoutToContainer(layoutInput, rect);
    return rect ? avoidMiniPreviewObstructions(clamped, rect) : clamped;
}

function clampMiniPreviewLayoutForOpening(layoutInput) {
    const rect = getMiniPreviewContainerRect();
    const layout = clampMiniPreviewLayout(layoutInput);
    if (!rect) return layout;
    const viewportWidth = Math.max(1, Number(window.innerWidth) || rect.right || rect.width);
    const viewportHeight = Math.max(1, Number(window.innerHeight) || rect.bottom || rect.height);
    const margin = 8;
    const minLeft = Math.max(margin, margin - rect.left);
    const minTop = Math.max(margin, margin - rect.top);
    const visibleRight = Math.min(rect.width - margin, viewportWidth - rect.left - margin);
    const visibleBottom = Math.min(rect.height - margin, viewportHeight - rect.top - margin);
    const availableWidth = Math.max(1, visibleRight - minLeft);
    const availableHeight = Math.max(1, visibleBottom - minTop);
    const width = Math.min(layout.width, availableWidth);
    const height = Math.min(layout.height, availableHeight);
    return {
        left: Math.max(minLeft, Math.min(layout.left, visibleRight - width)),
        top: Math.max(minTop, Math.min(layout.top, visibleBottom - height)),
        width: width,
        height: height
    };
}

function applyMiniPreviewLayout(layoutInput, keepFullyVisible) {
    if (!miniPreviewPanel) bindMiniPreviewElements();
    if (!miniPreviewPanel || miniPreviewDockedToSidebar) return;
    if (miniPreviewRightDock) { layoutMiniPreviewRightDock(); return; }
    if (miniPreviewFullscreen) {
        const rect = getMiniPreviewContainerRect();
        if (rect) {
            const width = Math.max(320, Math.min(Math.floor(rect.width * 0.9), Math.floor(rect.width - 16)));
            const height = Math.max(220, Math.min(Math.floor(rect.height * 0.94), Math.floor(rect.height - 16)));
            const left = Math.max(8, Math.floor((rect.width - width) / 2));
            const top = Math.max(8, Math.floor((rect.height - height) / 2));
            miniPreviewPanel.style.position = 'fixed';
            miniPreviewPanel.style.left = rect.left + left + 'px';
            miniPreviewPanel.style.top = rect.top + top + 'px';
            miniPreviewPanel.style.width = width + 'px';
            miniPreviewPanel.style.height = height + 'px';
        } else {
            miniPreviewPanel.style.left = '8px';
            miniPreviewPanel.style.top = '8px';
            miniPreviewPanel.style.width = 'calc(100% - 16px)';
            miniPreviewPanel.style.height = 'calc(100% - 16px)';
        }
        miniPreviewPanel.style.right = 'auto';
        miniPreviewPanel.style.maxWidth = 'none';
        return;
    }
    const requestedLayout = layoutInput || getMiniPreviewLayoutFromLocal() || {};
    const layout = keepFullyVisible
        ? clampMiniPreviewLayoutForOpening(requestedLayout)
        : clampMiniPreviewLayout(requestedLayout);
    const rect = getMiniPreviewContainerRect();
    miniPreviewPanel.style.position = 'fixed';
    miniPreviewPanel.style.left = ((rect ? rect.left : 0) + layout.left) + 'px';
    miniPreviewPanel.style.top = ((rect ? rect.top : 0) + layout.top) + 'px';
    miniPreviewPanel.style.width = layout.width + 'px';
    miniPreviewPanel.style.height = layout.height + 'px';
    miniPreviewPanel.style.right = 'auto';
    miniPreviewPanel.style.maxWidth = '';
    setMiniPreviewLayoutToLocal(layout);
}

function updateMiniPreviewButton() {
    const btn = document.getElementById('btn-mini-pv');
    if (!btn) return;
    const on = !!miniPreviewEnabled;
    btn.classList.toggle('border-indigo-500', on);
    btn.classList.toggle('text-indigo-600', on);
    btn.classList.toggle('dark:text-indigo-300', on);
    const sidebarBtn = document.getElementById('mdpro-sidebar-minipv-button');
    if (sidebarBtn) {
        sidebarBtn.setAttribute('aria-pressed', miniPreviewDockedToSidebar ? 'true' : 'false');
        sidebarBtn.title = miniPreviewDockedToSidebar ? '사이드바 miniPV 닫기' : '왼쪽 사이드바에서 miniPV 열기';
        sidebarBtn.classList.toggle('bg-indigo-600', miniPreviewDockedToSidebar);
        sidebarBtn.classList.toggle('text-white', miniPreviewDockedToSidebar);
        sidebarBtn.classList.toggle('dark:bg-indigo-500', miniPreviewDockedToSidebar);
    }
}

function applyMiniPreviewZoom() {
    if (!miniPreviewContent) bindMiniPreviewElements();
    if (!miniPreviewContent) return;
    const z = Math.max(0.5, Math.min(2.5, Number(miniPreviewZoom) || 1));
    miniPreviewZoom = z;
    miniPreviewContent.style.zoom = String(z);
    const zoomLabel = document.getElementById('mini-preview-zoom-label');
    if (zoomLabel) zoomLabel.textContent = Math.round(z * 100) + '%';
    scheduleMiniPreviewScrollSync(0);
}

function getMiniPreviewSyncContext() {
    if (typeof currentMarkdown !== 'undefined') {
        return {
            markdown: getMiniPreviewSourceMarkdown(),
            editor: editorTextarea,
            viewer: null,
            isEditMode: !!isEditMode
        };
    }
    return null;
}

// While the main editor is open, its textarea is the source of truth.  The
// currentMarkdown cache is also used by view mode and can briefly lag behind
// edits made by editor integrations, IME input, or programmatic insertions.
function getMiniPreviewSourceMarkdown() {
    try {
        const cmView = editorTextarea && editorTextarea.__mdCm6View;
        if (isEditMode && cmView && cmView.state && cmView.state.doc) {
            return String(cmView.state.doc.toString() || '');
        }
    } catch (_) {}
    try {
        if (isEditMode && editorTextarea && typeof editorTextarea.value === 'string') {
            return String(editorTextarea.value || '');
        }
    } catch (_) {}
    try {
        const textarea = document.getElementById('viewer-edit-ta');
        if (isEditMode && textarea && typeof textarea.value === 'string') {
            return String(textarea.value || '');
        }
    } catch (_) {}
    return String(typeof currentMarkdown !== 'undefined' ? currentMarkdown ?? '' : '');
}

function applyMiniPreviewLineSync() {
    if (!miniPreviewEditorSyncEnabled || miniPreviewSyncFollowsScroll) return;
    const activeTocLine = getActiveTocSyncLine();
    if (activeTocLine !== null) miniPreviewPendingLineSync = activeTocLine;
    if (!Number.isFinite(miniPreviewPendingLineSync) && miniPreviewPendingLineSync !== 0) return;
    if (activeTocLine === null && Date.now() > miniPreviewLineSyncUntil) {
        miniPreviewPendingLineSync = null;
        return;
    }
    syncMiniPreviewToLine(miniPreviewPendingLineSync, getMiniPreviewSyncContext(), { keepPending: true });
}

function miniPreviewAdjustZoom(delta) {
    miniPreviewZoom = (Number(miniPreviewZoom) || 1) + Number(delta || 0);
    applyMiniPreviewZoom();
}

function updateMiniPreviewViewModeUi() {
    const button = document.getElementById('btn-mini-preview-view-mode');
    const editorSyncButton = document.getElementById('btn-mini-preview-sync-editor');
    const pvSyncButton = document.getElementById('btn-mini-preview-sync-pv');
    const tocMode = miniPreviewViewMode === 'toc';
    if (button) {
        button.textContent = tocMode ? '본문' : 'ToC';
        button.title = tocMode ? '내용 렌더링 미리보기로 전환' : 'ToC 보기로 전환';
        button.setAttribute('aria-pressed', tocMode ? 'true' : 'false');
        button.classList.toggle('is-active', tocMode);
    }
    [editorSyncButton, pvSyncButton].forEach(function (syncButton) {
        if (!syncButton) return;
        syncButton.disabled = tocMode;
        syncButton.setAttribute('aria-disabled', tocMode ? 'true' : 'false');
    });
    if (editorSyncButton && tocMode) editorSyncButton.title = '목차 보기에서는 스크롤 동기화를 사용하지 않습니다.';
    if (pvSyncButton && tocMode) pvSyncButton.title = '목차 보기에서는 스크롤 동기화를 사용하지 않습니다.';
    if (!tocMode) updateMiniPreviewSyncUi();
}

function toggleMiniPreviewViewMode(forceMode) {
    const requested = forceMode === 'toc' || forceMode === 'preview' ? forceMode : '';
    miniPreviewViewMode = requested || (miniPreviewViewMode === 'toc' ? 'preview' : 'toc');
    updateMiniPreviewViewModeUi();
    renderMiniPreviewContent();
}

function updateMiniPreviewSyncUi() {
    const btn = document.getElementById('btn-mini-preview-sync-editor');
    if (!btn) return;
    const on = !!miniPreviewEditorSyncEnabled;
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.title = on ? 'ED → PV 연속 동기화: ON' : 'ED → PV 연속 동기화: OFF';
    btn.classList.toggle('border-indigo-500', on);
    btn.classList.toggle('bg-indigo-600', on);
    btn.classList.toggle('text-white', on);
    btn.classList.toggle('dark:bg-indigo-500', on);
    btn.classList.toggle('dark:text-white', on);
    btn.classList.toggle('text-slate-600', !on);
    btn.classList.toggle('dark:text-slate-300', !on);
}

function clamp01(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return 0;
    return Math.max(0, Math.min(1, num));
}

function getMiniPreviewLineCount(markdownText) {
    return String(markdownText || '').split('\n').length;
}

function isMiniPreviewEditorSyncEnabled() {
    return !!miniPreviewEditorSyncEnabled;
}

function getMiniPreviewEditorCaretLine(ctx) {
    const context = ctx || getMiniPreviewSyncContext();
    const markdownText = context && typeof context.markdown === 'string'
        ? context.markdown
        : getMiniPreviewSourceMarkdown();
    let offset = null;
    const editor = context && context.editor ? context.editor : editorTextarea;
    try {
        const cmView = editor && editor.__mdCm6View;
        const mainSelection = cmView && cmView.state && cmView.state.selection && cmView.state.selection.main;
        if (mainSelection && Number.isFinite(Number(mainSelection.head))) {
            offset = Number(mainSelection.head);
        } else if (editor && Number.isFinite(Number(editor.selectionStart))) {
            offset = Number(editor.selectionStart);
        }
    } catch (_) {}
    if (!Number.isFinite(offset)) return null;
    const safeOffset = Math.max(0, Math.min(String(markdownText || '').length, offset));
    return String(markdownText || '').slice(0, safeOffset).split('\n').length - 1;
}

function getMiniPreviewScrollRoot() {
    if (!miniPreviewContent) return null;
    const frame = miniPreviewContent.querySelector('iframe');
    if (frame && frame.contentDocument) {
        const doc = frame.contentDocument;
        return doc.scrollingElement || doc.documentElement || doc.body;
    }
    return miniPreviewContent;
}

function getMiniPreviewEditorScrollRoot() {
    if (!editorTextarea) return null;
    const viewport = document.getElementById('content-viewport');
    const viewportOwnsScroll = viewport && (
        viewport.classList.contains('a4-active')
        || viewport.classList.contains('long-document-active')
    );
    if (viewportOwnsScroll) return viewport;
    const cmView = editorTextarea.__mdCm6View;
    if (cmView && cmView.dom && cmView.dom.isConnected && cmView.scrollDOM) {
        return cmView.scrollDOM;
    }
    return editorTextarea;
}

function getMiniPreviewHeaderNodes() {
    if (!miniPreviewContent) return [];
    const frame = miniPreviewContent.querySelector('iframe');
    if (frame && frame.contentDocument && typeof frame.contentDocument.querySelectorAll === 'function') {
        try {
            return Array.from(frame.contentDocument.querySelectorAll('h1, h2, h3, h4, h5, h6'));
        } catch (_) { return []; }
    }
    return Array.from(miniPreviewContent.querySelectorAll('h1, h2, h3, h4, h5, h6'));
}

function findMiniPreviewHeaderNode(targetIdx, tocItems, headers) {
    const targetItem = targetIdx >= 0 && targetIdx < tocItems.length ? tocItems[targetIdx] : null;
    if (!targetItem) return null;

    const targetText = String(targetItem.text || '').trim();
    const sameNameIndex = tocItems.slice(0, targetIdx + 1).filter(function (item) {
        return item.level === targetItem.level && String(item.text || '').trim() === targetText;
    }).length - 1;
    const matched = headers.filter(function (header) {
        const level = Number(String(header.tagName || '').replace(/^H/i, ''));
        return level === targetItem.level && String(header.textContent || '').trim() === targetText;
    });
    return matched[sameNameIndex] || headers[targetIdx] || null;
}

function setMiniPreviewScrollRootTop(scrollTop, behavior) {
    const root = getMiniPreviewScrollRoot();
    if (!root) return;
    const top = Math.max(0, Math.round(Number(scrollTop) || 0));
    if (typeof root.scrollTo === 'function') {
        root.scrollTo({ top: top, behavior: behavior === 'smooth' ? 'smooth' : 'auto' });
    } else {
        root.scrollTop = top;
    }
}

function getActiveTocSyncLine() {
    const syncApi = window.MDProTocSync;
    if (!syncApi || typeof syncApi.getActiveLine !== 'function') return null;
    const lineIndex = syncApi.getActiveLine();
    return Number.isFinite(lineIndex) ? Math.max(0, Math.floor(lineIndex)) : null;
}

function scrollMiniPreviewHeaderToReadingOffset(header, behavior) {
    const root = getMiniPreviewScrollRoot();
    if (!root || !header || typeof header.getBoundingClientRect !== 'function') return false;
    const headerRect = header.getBoundingClientRect();
    const isMainContentRoot = root === miniPreviewContent;
    const rootTop = isMainContentRoot && typeof root.getBoundingClientRect === 'function'
        ? root.getBoundingClientRect().top
        : 0;
    const headerTop = root.scrollTop + headerRect.top - rootTop;
    const styleSource = isMainContentRoot ? miniPreviewContent : (header.ownerDocument && header.ownerDocument.body);
    const styleWindow = styleSource && styleSource.ownerDocument ? styleSource.ownerDocument.defaultView : window;
    const lineHeight = styleSource && styleWindow ? parseFloat(styleWindow.getComputedStyle(styleSource).lineHeight) : 0;
    const readingOffset = (Number.isFinite(lineHeight) && lineHeight > 0 ? lineHeight : 24) * 6.5;
    setMiniPreviewScrollRootTop(headerTop - readingOffset, behavior);
    return true;
}

function syncMiniPreviewToLine(lineIndex, ctx, options) {
    const opts = options || {};
    if (miniPreviewViewMode !== 'preview') return;
    if (!miniPreviewEnabled || !isEditMode || !miniPreviewEditorSyncEnabled) return;
    if (!miniPreviewContent || !miniPreviewPanel || miniPreviewPanel.classList.contains('hidden')) return;

    const requestToken = ++miniPreviewLineSyncToken;
    const markdownText = ctx && typeof ctx.markdown === 'string' ? ctx.markdown : String(currentMarkdown ?? '');
    const safeLineIndex = Math.max(0, Math.min(Number(lineIndex) || 0, Math.max(0, getMiniPreviewLineCount(markdownText) - 1)));
    miniPreviewSyncFollowsScroll = false;
    if (!opts.keepPending) {
        miniPreviewPendingLineSync = safeLineIndex;
        miniPreviewLineSyncUntil = Date.now() + 1200;
    }
    const headers = getMiniPreviewHeaderNodes();
    const tocItems = window.SidebarLeft && typeof window.SidebarLeft.parseTocItemsFromMarkdown === 'function'
        ? window.SidebarLeft.parseTocItemsFromMarkdown(markdownText)
        : [];
    const targetIdx = tocItems.findIndex(function (item) { return Number(item.lineIndex) === safeLineIndex; });
    const matchedHeader = findMiniPreviewHeaderNode(targetIdx, tocItems, headers);
    const scrollBehavior = ctx && ctx.behavior === 'smooth' ? 'smooth' : 'auto';
    if (matchedHeader && scrollMiniPreviewHeaderToReadingOffset(matchedHeader, scrollBehavior)) {
        if (requestToken !== miniPreviewLineSyncToken) return;
        return;
    }

    const lineCount = Math.max(1, getMiniPreviewLineCount(markdownText) - 1);
    const ratio = clamp01(safeLineIndex / lineCount);
    const root = getMiniPreviewScrollRoot();
    if (!root) return;
    if (requestToken !== miniPreviewLineSyncToken) return;
    const maxScroll = Math.max(0, root.scrollHeight - root.clientHeight);
    setMiniPreviewScrollRootTop(maxScroll * ratio);
}

function syncMiniPreviewScrollToEditor() {
    if (miniPreviewViewMode !== 'preview') return;
    if (!miniPreviewEditorSyncEnabled || !miniPreviewEnabled || !isEditMode) return;
    const syncContext = getMiniPreviewSyncContext();
    const caretLine = getMiniPreviewEditorCaretLine(syncContext);
    if (!miniPreviewSyncFollowsScroll && Number.isFinite(caretLine)) {
        syncMiniPreviewToLine(caretLine, syncContext, { keepPending: false });
        return;
    }
    const activeTocLine = getActiveTocSyncLine();
    if (!miniPreviewSyncFollowsScroll && activeTocLine !== null) {
        miniPreviewPendingLineSync = activeTocLine;
        applyMiniPreviewLineSync();
        return;
    }
    const editorRoot = getMiniPreviewEditorScrollRoot();
    if (!editorRoot) return;
    if (!miniPreviewContent || !miniPreviewPanel || miniPreviewPanel.classList.contains('hidden')) return;

    const miniRoot = getMiniPreviewScrollRoot();
    if (!miniRoot) return;

    const editorMax = Math.max(0, editorRoot.scrollHeight - editorRoot.clientHeight);
    const miniMax = Math.max(0, miniRoot.scrollHeight - miniRoot.clientHeight);
    const ratio = editorMax > 0 ? editorRoot.scrollTop / editorMax : 0;
    setMiniPreviewScrollRootTop(miniMax * clamp01(ratio));
}

function scheduleMiniPreviewScrollSync(delayMs, origin) {
    if (miniPreviewViewMode !== 'preview') return;
    if (origin === 'scroll') {
        miniPreviewSyncFollowsScroll = true;
        miniPreviewPendingLineSync = null;
        miniPreviewLineSyncUntil = 0;
        miniPreviewLineSyncToken += 1;
    } else if (origin === 'caret') {
        miniPreviewSyncFollowsScroll = false;
    }
    if (!miniPreviewEditorSyncEnabled) return;
    if (miniPreviewSyncTimer !== null) {
        clearTimeout(miniPreviewSyncTimer);
        miniPreviewSyncTimer = null;
    }
    const delay = Math.max(0, Number(delayMs) || 0);
    if (delay > 0) {
        miniPreviewSyncTimer = setTimeout(function () {
            miniPreviewSyncTimer = null;
            syncMiniPreviewScrollToEditor();
        }, delay);
        return;
    }
    syncMiniPreviewScrollToEditor();
}

function toggleMiniPreviewEditorSync(force) {
    miniPreviewEditorSyncEnabled = typeof force === 'boolean' ? !!force : !miniPreviewEditorSyncEnabled;
    setMiniPreviewEditorSyncEnabledToLocal(miniPreviewEditorSyncEnabled);
    updateMiniPreviewSyncUi();
    if (miniPreviewEditorSyncEnabled) {
        renderMiniPreviewContent();
        return;
    }
    miniPreviewRenderToken += 1;
    miniPreviewLineSyncToken += 1;
    miniPreviewPendingLineSync = null;
    miniPreviewLineSyncUntil = 0;
    if (miniPreviewSyncTimer !== null) {
        clearTimeout(miniPreviewSyncTimer);
        miniPreviewSyncTimer = null;
    }
    try {
        if (typeof renderCoordinator !== 'undefined' && renderCoordinator && typeof renderCoordinator.cancel === 'function') {
            renderCoordinator.cancel('mini-preview');
        }
    } catch (_) {}
}

function syncEditorScrollToMiniPreview() {
    if (miniPreviewViewMode !== 'preview') return;
    if (!miniPreviewEnabled || !isEditMode) return;
    const editorRoot = getMiniPreviewEditorScrollRoot();
    if (!editorRoot) return;
    if (!miniPreviewContent || !miniPreviewPanel || miniPreviewPanel.classList.contains('hidden')) return;

    const miniRoot = getMiniPreviewScrollRoot();
    if (!miniRoot) return;

    const miniMax = Math.max(0, miniRoot.scrollHeight - miniRoot.clientHeight);
    const editorMax = Math.max(0, editorRoot.scrollHeight - editorRoot.clientHeight);
    const ratio = miniMax > 0 ? miniRoot.scrollTop / miniMax : 0;
    const targetTop = Math.round(editorMax * Math.max(0, Math.min(1, ratio)));
    if (typeof editorRoot.scrollTo === 'function') editorRoot.scrollTo({ top: targetTop, behavior: 'auto' });
    else editorRoot.scrollTop = targetTop;
}

function layoutMiniPreviewRightDock() {
    if (!miniPreviewRightDock) return;
    const area = document.getElementById('drop-zone');
    const maximum = Math.max(140, (area.clientWidth - parseFloat(getComputedStyle(area).paddingLeft || 0) - parseFloat(getComputedStyle(area).paddingRight || 0)) * .55);
    const width = Math.min(maximum, Math.max(140, miniPreviewDockWidth));
    miniPreviewRightDock.style.width = width + 'px';
    const handle = miniPreviewRightDock.firstElementChild;
    handle.setAttribute('aria-valuenow', Math.round(width));
    handle.setAttribute('aria-valuemin', '140');
    handle.setAttribute('aria-valuemax', Math.round(maximum));
    if (typeof scheduleEditorAutoHeight === 'function') scheduleEditorAutoHeight();
    scheduleMiniPreviewScrollSync(60);
}

function undockMiniPreviewRight() {
    if (!miniPreviewRightDock) return;
    miniPreviewRightDock.stopResize();
    document.body.appendChild(miniPreviewPanel);
    miniPreviewPanel.classList.remove('mini-preview-right-docked');
    miniPreviewRightDock.remove(); miniPreviewRightDock = null;
    document.getElementById('drop-zone').classList.remove('mini-preview-split');
    const button = document.getElementById('btn-mini-preview-dock');
    button.textContent = 'Dock'; button.setAttribute('aria-pressed', 'false');
    applyMiniPreviewLayout(getMiniPreviewLayoutFromLocal() || {});
    scheduleMiniPreviewScrollSync(60);
    window.dispatchEvent(new Event('resize'));
}

function toggleMiniPreviewRightDock(force) {
    const next = typeof force === 'boolean' ? force : !miniPreviewRightDock;
    if (!next) { undockMiniPreviewRight(); return; }
    if (miniPreviewRightDock || !miniPreviewEnabled || !isEditMode) return;
    if (miniPreviewDockedToSidebar) undockMiniPreviewFromSidebar({restorePrevious:false, keepEnabled:true});
    if (miniPreviewFullscreen) { miniPreviewReturnToDock = false; toggleMiniPreviewFullscreen(false); }
    const area = document.getElementById('drop-zone');
    const slot = document.createElement('section');
    slot.id = 'mini-preview-right-dock'; slot.className = 'no-print';
    slot.setAttribute('aria-label', 'miniPV 우측 분할');
    const handle = document.createElement('div');
    handle.className = 'mini-preview-dock-splitter'; handle.tabIndex = 0;
    handle.setAttribute('role', 'separator'); handle.setAttribute('aria-orientation', 'vertical');
    handle.setAttribute('aria-label', 'miniPV Dock 너비 조절');
    let drag = null;
    const save = function () { try { localStorage.setItem('md_viewer_minipv_dock_width', String(miniPreviewDockWidth)); } catch (_) {} };
    slot.stopResize = function () {
        const old = drag; drag = null;
        if (old && handle.hasPointerCapture(old.id)) handle.releasePointerCapture(old.id);
        save();
    };
    handle.onpointerdown = function (e) {
        if (e.button !== 0) return;
        e.preventDefault(); drag = {id:e.pointerId, x:e.clientX, width:slot.clientWidth};
        handle.setPointerCapture(e.pointerId);
    };
    handle.onpointermove = function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        miniPreviewDockWidth = Math.max(140, drag.width + drag.x - e.clientX); layoutMiniPreviewRightDock();
    };
    handle.onpointerup = handle.onpointercancel = handle.onlostpointercapture = slot.stopResize;
    handle.onkeydown = function (e) {
        if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
        e.preventDefault(); miniPreviewDockWidth = Math.max(140, slot.clientWidth + (e.key === 'ArrowLeft' ? 20 : -20));
        layoutMiniPreviewRightDock(); save();
    };
    miniPreviewRightDock = slot;
    slot.append(handle, miniPreviewPanel); area.appendChild(slot);
    area.classList.add('mini-preview-split'); miniPreviewPanel.classList.add('mini-preview-right-docked');
    const button = document.getElementById('btn-mini-preview-dock');
    button.textContent = '팝업'; button.setAttribute('aria-pressed', 'true');
    layoutMiniPreviewRightDock(); window.dispatchEvent(new Event('resize'));
}
window.addEventListener('resize', layoutMiniPreviewRightDock);
// Track document width changes caused by other Dock tools and sidebar toggles.
document.addEventListener('DOMContentLoaded', function () {
    const area = document.getElementById('drop-zone');
    if (area && typeof ResizeObserver === 'function') new ResizeObserver(layoutMiniPreviewRightDock).observe(area);
}, {once:true});

function updateMiniPreviewFullscreenUi() {
    if (!miniPreviewPanel) bindMiniPreviewElements();
    const btn = document.getElementById('btn-mini-preview-fullscreen');
    const closeBtn = document.getElementById('btn-mini-preview-close');
    if (btn) btn.textContent = miniPreviewFullscreen ? '축소' : '전체';
    if (closeBtn) closeBtn.textContent = '닫기';
    miniPreviewResizeHandles.forEach(function (handle) {
        handle.style.display = miniPreviewFullscreen ? 'none' : '';
    });
    if (miniPreviewHeader) miniPreviewHeader.classList.toggle('cursor-move', !miniPreviewFullscreen);
}

function toggleMiniPreviewFullscreen(force) {
    if (!miniPreviewPanel) bindMiniPreviewElements();
    if (!miniPreviewPanel || !miniPreviewEnabled) return;
    if (miniPreviewDockedToSidebar) undockMiniPreviewFromSidebar({ restorePrevious: false, keepEnabled: true });
    const next = (typeof force === 'boolean') ? !!force : !miniPreviewFullscreen;
    if (next === miniPreviewFullscreen) return;
    if (next && miniPreviewRightDock) { undockMiniPreviewRight(); miniPreviewReturnToDock = true; }
    if (next) {
        miniPreviewLayoutBeforeFullscreen = clampMiniPreviewLayout(getMiniPreviewLayoutFromLocal() || {});
        miniPreviewFullscreen = true;
        applyMiniPreviewLayout(null);
        updateMiniPreviewFullscreenUi();
        return;
    }
    miniPreviewFullscreen = false;
    applyMiniPreviewLayout(miniPreviewLayoutBeforeFullscreen || getMiniPreviewLayoutFromLocal() || {});
    miniPreviewLayoutBeforeFullscreen = null;
    if (miniPreviewReturnToDock) { miniPreviewReturnToDock = false; toggleMiniPreviewRightDock(true); }
    updateMiniPreviewFullscreenUi();
}

function prepareMiniPreviewResponsiveTables(root) {
    if (!root || typeof root.querySelectorAll !== 'function') return;
    root.querySelectorAll('table').forEach(function (table) {
        const headerRow = table.tHead && table.tHead.rows && table.tHead.rows[0];
        const headers = headerRow
            ? Array.prototype.map.call(headerRow.cells, function (cell) {
                return String(cell.textContent || '').trim();
            })
            : [];
        table.classList.toggle('mini-preview-responsive-table', headers.length > 0);
        Array.prototype.forEach.call(table.tBodies || [], function (body) {
            Array.prototype.forEach.call(body.rows || [], function (row) {
                let columnIndex = 0;
                Array.prototype.forEach.call(row.cells || [], function (cell) {
                    const label = headers[columnIndex] || ('열 ' + (columnIndex + 1));
                    cell.setAttribute('data-mini-table-label', label);
                    columnIndex += Math.max(1, Number(cell.colSpan) || 1);
                });
            });
        });
    });
}

function renderMiniPreviewToc(markdownText) {
    if (!miniPreviewContent) return;
    miniPreviewRenderToken += 1;
    revokeObjectUrls(previewInternalImageObjectUrls);
    if (typeof setHtmlDocumentMode === 'function') setHtmlDocumentMode(miniPreviewContent, false);
    miniPreviewContent.classList.add('mini-preview-toc-mode');
    miniPreviewContent.replaceChildren();

    const items = window.SidebarLeft && typeof window.SidebarLeft.parseTocItemsFromMarkdown === 'function'
        ? window.SidebarLeft.parseTocItemsFromMarkdown(String(markdownText || ''))
        : [];
    const nav = document.createElement('nav');
    nav.className = 'mini-preview-toc';
    nav.setAttribute('aria-label', '문서 목차');

    const heading = document.createElement('div');
    heading.className = 'mini-preview-toc-heading';
    heading.textContent = '문서 목차' + (items.length ? ' · ' + items.length : '');
    nav.appendChild(heading);

    if (!items.length) {
        const empty = document.createElement('p');
        empty.className = 'mini-preview-toc-empty';
        empty.textContent = '제목이 없습니다. Markdown 제목(# 제목)을 추가하면 여기에 표시됩니다.';
        nav.appendChild(empty);
        miniPreviewContent.appendChild(nav);
        applyMiniPreviewZoom();
        return;
    }

    items.forEach(function (item) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'mini-preview-toc-item mini-preview-toc-level-' + Math.max(1, Math.min(6, Number(item.level) || 1));
        button.style.setProperty('--mini-toc-indent', Math.max(0, (Number(item.level) - 1) * 14) + 'px');
        button.textContent = String(item.text || '');
        button.title = String(item.text || '');
        button.addEventListener('click', function () {
            if (typeof window.scrollToLine === 'function') window.scrollToLine(item.lineIndex);
        });
        nav.appendChild(button);
    });
    miniPreviewContent.appendChild(nav);
    applyMiniPreviewZoom();
}

function renderMiniPreviewContent() {
    if (!miniPreviewContent) bindMiniPreviewElements();
    if (!miniPreviewContent) return;
    if (!miniPreviewEnabled || !isEditMode) {
        miniPreviewRenderToken += 1;
        revokeObjectUrls(previewInternalImageObjectUrls);
        if (typeof setHtmlDocumentMode === 'function') setHtmlDocumentMode(miniPreviewContent, false);
        miniPreviewContent.classList.remove('mini-preview-toc-mode');
        miniPreviewContent.innerHTML = '';
        return;
    }
    if (miniPreviewViewMode === 'toc') {
        renderMiniPreviewToc(getMiniPreviewSourceMarkdown());
        return;
    }
    miniPreviewContent.classList.remove('mini-preview-toc-mode');
    const token = ++miniPreviewRenderToken;
    const raw = getMiniPreviewSourceMarkdown();
    const snapshot = prepareMarkdownRenderSnapshot(raw);
    const renderRaw = snapshot.renderSource;
    const isCurrentMiniRender = function () {
        return token === miniPreviewRenderToken
            && miniPreviewEnabled
            && isEditMode
            && !!miniPreviewContent
            && isMarkdownRenderSnapshotCurrent(snapshot);
    };
    revokeObjectUrls(previewInternalImageObjectUrls);
    const htmlDocument = (typeof getRenderableHtmlDocument === 'function')
        ? getRenderableHtmlDocument(renderRaw)
        : null;
    if (htmlDocument !== null && typeof renderHtmlDocumentFrame === 'function') {
        renderHtmlDocumentFrame(miniPreviewContent, htmlDocument, {
            title: (typeof currentFileName !== 'undefined' && currentFileName) || 'HTML preview'
        });
        applyMiniPreviewZoom();
        scheduleMiniPreviewScrollSync(80);
        return;
    }

    function finalizeMini(html) {
        if (!isCurrentMiniRender()) return false;
        if (typeof setHtmlDocumentMode === 'function') setHtmlDocumentMode(miniPreviewContent, false);
        miniPreviewContent.innerHTML = String(html || '');
        try { if (window.YouTubeEmbed) window.YouTubeEmbed.hydrate(miniPreviewContent); } catch (_) {}
        prepareMiniPreviewResponsiveTables(miniPreviewContent);
        try {
            if (typeof hydrateEmbeddedHtmlPreviews === 'function') {
                hydrateEmbeddedHtmlPreviews(miniPreviewContent);
            }
        } catch (_) {}
        try {
            if (typeof applyMarkdownImageSizeHints === 'function') {
                applyMarkdownImageSizeHints(miniPreviewContent);
            }
        } catch (_) {}
        try {
            if (typeof applyDocumentLinkTargets === 'function') {
                applyDocumentLinkTargets(miniPreviewContent);
            }
            if (snapshot.features.hasDoiLinks && typeof applyDoiLinkTargets === 'function') {
                applyDoiLinkTargets(miniPreviewContent);
            }
        } catch (_) {}
        applyMiniPreviewZoom();
        try {
            if (snapshot.features.hasInternalImages) {
                hydrateInternalImagesInElement(miniPreviewContent, registerPreviewInternalObjectUrl);
            }
        } catch (_) {}
        try {
            // The shared renderer also recognizes untagged diagram declarations.
            // The snapshot flag only detects explicitly tagged Mermaid fences.
            if (window.MermaidTRT && typeof window.MermaidTRT.renderIn === 'function') {
                window.MermaidTRT.renderIn(miniPreviewContent)
                    .then(function () {
                        if (!isCurrentMiniRender()) return;
                        scheduleMiniPreviewScrollSync(0);
                        applyMiniPreviewLineSync();
                    })
                    .catch(function () {});
            }
        } catch (_) {}
        scheduleMiniPreviewScrollSync(0);
        applyMiniPreviewLineSync();
        return true;
    }

    renderMarkdownSnapshotToHtml(snapshot).then(async function (html) {
        if (!finalizeMini(html || '')) return;
        try {
            if (snapshot.features.hasMath && MathRender && typeof MathRender.typesetElement === 'function') {
                if (typeof window.ensureMdMathEngineLoaded === 'function') await window.ensureMdMathEngineLoaded();
                if (!isCurrentMiniRender()) return;
                await MathRender.typesetElement(miniPreviewContent, {
                    silent: true,
                    retries: 20,
                    delay: 80
                });
                scheduleMiniPreviewScrollSync(0);
                applyMiniPreviewLineSync();
            }
        } catch (_) {}
    }).catch(function () {
        if (!isCurrentMiniRender()) return;
        if (typeof setHtmlDocumentMode === 'function') setHtmlDocumentMode(miniPreviewContent, false);
        miniPreviewContent.innerHTML = '<p>' + renderRaw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>') + '</p>';
        scheduleMiniPreviewScrollSync(0);
        applyMiniPreviewLineSync();
    });
}

function bindMiniPreviewInteractions() {
    if (miniPreviewDragBound) return;
    miniPreviewDragBound = true;
    if (!miniPreviewPanel) bindMiniPreviewElements();
    if (!miniPreviewPanel) return;

    if (miniPreviewHeader) {
        miniPreviewHeader.addEventListener('pointerdown', function (e) {
            if (miniPreviewFullscreen || miniPreviewDockedToSidebar || miniPreviewRightDock) return;
            const target = e.target;
            if (target && (target.closest('button') || target.closest('a') || target.closest('input'))) return;
            miniPreviewActivePointerId = e.pointerId;
            startMiniPreviewDrag(e.clientX, e.clientY);
            try { miniPreviewHeader.setPointerCapture(e.pointerId); } catch (_) {}
            e.preventDefault();
        });
        miniPreviewHeader.addEventListener('contextmenu', function (e) {
            if (miniPreviewDragging) e.preventDefault();
        });
    }

    miniPreviewResizeHandles.forEach(function (handle) {
        handle.addEventListener('pointerdown', function (e) {
            if (miniPreviewFullscreen || miniPreviewDockedToSidebar || miniPreviewRightDock) return;
            const layout = clampMiniPreviewLayout(getMiniPreviewLayoutFromLocal() || {});
            miniPreviewActivePointerId = e.pointerId;
            miniPreviewResizing = true;
            miniPreviewStartX = e.clientX;
            miniPreviewStartY = e.clientY;
            miniPreviewStartW = layout.width;
            miniPreviewStartH = layout.height;
            miniPreviewStartLeft = layout.left;
            miniPreviewStartTop = layout.top;
            miniPreviewResizeMode = String(handle.dataset.resizeDirection || 'se');
            try { handle.setPointerCapture(e.pointerId); } catch (_) {}
            e.preventDefault();
            e.stopPropagation();
        });
    });

    document.addEventListener('scroll', function (event) {
        if (event.target !== getMiniPreviewEditorScrollRoot()) return;
        scheduleMiniPreviewScrollSync(0, 'scroll');
    }, { passive: true, capture: true });

    document.addEventListener('selectionchange', function () {
        const editor = editorTextarea;
        const cmView = editor && editor.__mdCm6View;
        const editorHasFocus = !!(cmView && cmView.hasFocus)
            || document.activeElement === editor;
        if (!editorHasFocus) return;
        const selection = cmView && cmView.state && cmView.state.selection && cmView.state.selection.main;
        const key = selection ? selection.anchor + ':' + selection.head : editor.selectionStart + ':' + editor.selectionEnd;
        if (key === miniPreviewLastSelectionKey) return;
        miniPreviewLastSelectionKey = key;
        scheduleMiniPreviewScrollSync(0, 'caret');
    });

    document.addEventListener('input', function (event) {
        const cmView = editorTextarea && editorTextarea.__mdCm6View;
        if (event.target === editorTextarea || (cmView && cmView.dom && cmView.dom.contains(event.target))) {
            scheduleMiniPreviewScrollSync(0, 'caret');
        }
    });

    if (miniPreviewContent) {
        miniPreviewContent.addEventListener('load', function () {
            scheduleMiniPreviewScrollSync(0);
        }, true);
    }

    document.addEventListener('pointermove', function (e) {
        if (!miniPreviewEnabled || !miniPreviewPanel || miniPreviewPanel.classList.contains('hidden')) return;
        if (miniPreviewActivePointerId !== null && e.pointerId !== miniPreviewActivePointerId) return;
        if (miniPreviewDragging) {
            moveMiniPreviewDrag(e.clientX, e.clientY);
            e.preventDefault();
            return;
        }

        const hostRect = getMiniPreviewContainerRect();
        if (!hostRect) return;
        if (miniPreviewResizing) {
            const dx = e.clientX - miniPreviewStartX;
            const dy = e.clientY - miniPreviewStartY;
            const mode = miniPreviewResizeMode;
            const rightEdge = miniPreviewStartLeft + miniPreviewStartW;
            const bottomEdge = miniPreviewStartTop + miniPreviewStartH;
            let left = miniPreviewStartLeft;
            let top = miniPreviewStartTop;
            let width = miniPreviewStartW;
            let height = miniPreviewStartH;
            if (mode.includes('e')) width = miniPreviewStartW + dx;
            if (mode.includes('s')) height = miniPreviewStartH + dy;
            if (mode.includes('w')) {
                left = miniPreviewStartLeft + dx;
                width = miniPreviewStartW - dx;
                if (width < 180) {
                    width = 180;
                    left = rightEdge - width;
                }
            }
            if (mode.includes('n')) {
                top = miniPreviewStartTop + dy;
                height = miniPreviewStartH - dy;
                if (height < 96) {
                    height = 96;
                    top = bottomEdge - height;
                }
            }
            const next = clampMiniPreviewLayout({
                left: left,
                top: top,
                width: width,
                height: height
            });
            applyMiniPreviewLayout(next);
            e.preventDefault();
        }
    });

    function stopMiniPreviewPointer(e) {
        if (e && miniPreviewActivePointerId !== null && e.pointerId !== miniPreviewActivePointerId) return;
        if (miniPreviewHeader && e && miniPreviewDragging) {
            try { miniPreviewHeader.releasePointerCapture(e.pointerId); } catch (_) {}
        }
        if (e && miniPreviewResizing) miniPreviewResizeHandles.forEach(function (handle) {
            try { handle.releasePointerCapture(e.pointerId); } catch (_) {}
        });
        miniPreviewDragging = false;
        miniPreviewResizing = false;
        miniPreviewResizeMode = '';
        miniPreviewActivePointerId = null;
    }

    document.addEventListener('pointerup', stopMiniPreviewPointer);
    document.addEventListener('pointercancel', stopMiniPreviewPointer);

    window.addEventListener('resize', function () {
        if (miniPreviewEnabled && !miniPreviewDockedToSidebar) applyMiniPreviewLayout(miniPreviewLayoutBeforeFullscreen || getMiniPreviewLayoutFromLocal() || {});
    });
    window.addEventListener('ai-jena-layout-change', function () {
        if (!miniPreviewEnabled || miniPreviewFullscreen || miniPreviewDockedToSidebar) return;
        applyMiniPreviewLayout(getMiniPreviewLayoutFromLocal() || {});
        // AI JENA animates between layouts, so clamp once more after its final
        // rectangle settles.
        window.setTimeout(function () {
            if (miniPreviewEnabled && !miniPreviewFullscreen) {
                applyMiniPreviewLayout(getMiniPreviewLayoutFromLocal() || {});
            }
        }, 180);
    });
}

function startMiniPreviewDrag(clientX, clientY) {
    if (!miniPreviewPanel) bindMiniPreviewElements();
    if (!miniPreviewPanel || miniPreviewDockedToSidebar) return;
    if (miniPreviewRightDock) { layoutMiniPreviewRightDock(); return; }
    const panelRect = miniPreviewPanel.getBoundingClientRect();
    const hostRect = getMiniPreviewContainerRect();
    if (!hostRect) return;
    miniPreviewDragging = true;
    miniPreviewDragOffsetX = clientX - panelRect.left;
    miniPreviewDragOffsetY = clientY - panelRect.top;
}

function moveMiniPreviewDrag(clientX, clientY) {
    const hostRect = getMiniPreviewContainerRect();
    if (!hostRect) return;
    const cur = clampMiniPreviewLayout(getMiniPreviewLayoutFromLocal() || {});
    const next = clampMiniPreviewLayout({
        left: clientX - hostRect.left - miniPreviewDragOffsetX,
        top: clientY - hostRect.top - miniPreviewDragOffsetY,
        width: cur.width,
        height: cur.height
    });
    applyMiniPreviewLayout(next);
}

function applyMiniPreviewVisibility() {
    if (!miniPreviewPanel) bindMiniPreviewElements();
    if (!miniPreviewPanel) {
        updateMiniPreviewButton();
        return;
    }
    const show = !!(miniPreviewEnabled && isEditMode);
    if (!show) { miniPreviewReturnToDock = false; if (miniPreviewRightDock) undockMiniPreviewRight(); }
    miniPreviewPanel.classList.toggle('hidden', !show);
    if (show) {
        bindMiniPreviewInteractions();
        if (!miniPreviewDockedToSidebar) {
            applyMiniPreviewLayout(miniPreviewLayoutBeforeFullscreen || getMiniPreviewLayoutFromLocal() || {}, true);
        }
        updateMiniPreviewFullscreenUi();
        updateMiniPreviewSyncUi();
        applyMiniPreviewZoom();
        renderMiniPreviewContent();
        applyMiniPreviewLineSync();
    } else {
        updateMiniPreviewFullscreenUi();
        updateMiniPreviewSyncUi();
        applyMiniPreviewZoom();
    }
    updateMiniPreviewButton();
}

function toggleMiniPreview() {
    if (!miniPreviewPanel) ensureMiniPreviewHtml();
    if (miniPreviewDockedToSidebar) {
        undockMiniPreviewFromSidebar({ restorePrevious: false, keepEnabled: false });
        return;
    }
    miniPreviewEnabled = !miniPreviewEnabled;
    setMiniPreviewEnabledToLocal(miniPreviewEnabled);
    applyMiniPreviewVisibility();
    if (miniPreviewEnabled) {
        mainRenderDirty = true;
        renderMiniPreviewContent();
        applyMiniPreviewLineSync();
    }
}

function installMiniPreviewSidebarDockStyles() {
    if (document.getElementById('mini-preview-sidebar-dock-styles')) return;
    const style = document.createElement('style');
    style.id = 'mini-preview-sidebar-dock-styles';
    style.textContent = [
        '#sidebar-mini-preview-host:not(.hidden){display:flex}',
        '#mini-preview-panel.mini-preview-sidebar-docked{position:relative!important;inset:auto!important;left:auto!important;top:auto!important;right:auto!important;width:100%!important;height:100%!important;max-width:none!important;min-width:0!important;min-height:0!important;border-width:0!important;border-radius:0!important;box-shadow:none!important;z-index:auto!important}',
        '#mini-preview-panel.mini-preview-sidebar-docked #mini-preview-header{cursor:default}',
        '#mini-preview-panel.mini-preview-sidebar-docked #mini-preview-content{height:calc(100% - 34px)}',
        '#mini-preview-panel.mini-preview-sidebar-docked .mini-preview-resize-handle{display:none!important}',
        '#mdpro-sidebar-minipv-button[aria-pressed="true"]{border-color:#6366f1;color:#fff}'
    ].join('');
    document.head.appendChild(style);
}

function setMiniPreviewSidebarContentHidden(hidden) {
    ['db-list', 'toc-list', 'search-container', 'storage-source-tabs', 'storage-sync-status'].forEach(function (id) {
        const element = document.getElementById(id);
        if (!element) return;
        if (hidden) {
            element.dataset.miniPreviewWasHidden = element.classList.contains('hidden') ? '1' : '0';
            element.classList.add('hidden');
        } else {
            element.classList.toggle('hidden', element.dataset.miniPreviewWasHidden === '1');
            delete element.dataset.miniPreviewWasHidden;
        }
    });
}

function undockMiniPreviewFromSidebar(options) {
    if (!miniPreviewDockedToSidebar) return false;
    const settings = options || {};
    const host = document.getElementById('sidebar-mini-preview-host');
    miniPreviewDockedToSidebar = false;
    if (host) host.classList.add('hidden');
    if (miniPreviewPanel) {
        miniPreviewPanel.classList.remove('mini-preview-sidebar-docked');
        document.body.appendChild(miniPreviewPanel);
    }
    setMiniPreviewSidebarContentHidden(false);
    if (settings.restorePrevious !== false && typeof window.switchSidebarTab === 'function') {
        window.switchSidebarTab(miniPreviewSidebarPreviousTab);
    }
    miniPreviewEnabled = settings.keepEnabled === true || (settings.restorePrevious !== false && miniPreviewWasEnabledBeforeDock);
    setMiniPreviewEnabledToLocal(miniPreviewEnabled);
    applyMiniPreviewVisibility();
    updateMiniPreviewButton();
    return true;
}

function toggleMiniPreviewSidebarDock() {
    if (miniPreviewDockedToSidebar) {
        undockMiniPreviewFromSidebar();
        return;
    }
    ensureMiniPreviewHtml();
    const host = document.getElementById('sidebar-mini-preview-host');
    if (!host || !miniPreviewPanel) return;
    miniPreviewReturnToDock = false;
    if (miniPreviewRightDock) undockMiniPreviewRight();
    installMiniPreviewSidebarDockStyles();
    miniPreviewWasEnabledBeforeDock = miniPreviewEnabled;
    miniPreviewSidebarPreviousTab = document.getElementById('toc-list')?.classList.contains('hidden') ? 'files' : 'toc';
    miniPreviewDockedToSidebar = true;
    miniPreviewFullscreen = false;
    miniPreviewEnabled = true;
    setMiniPreviewEnabledToLocal(true);
    setMiniPreviewSidebarContentHidden(true);
    host.classList.remove('hidden');
    miniPreviewPanel.classList.add('mini-preview-sidebar-docked');
    host.appendChild(miniPreviewPanel);
    applyMiniPreviewVisibility();
    updateMiniPreviewButton();
}

window.toggleMiniPreviewRightDock = toggleMiniPreviewRightDock;
window.toggleMiniPreview = toggleMiniPreview;
window.toggleMiniPreviewSidebarDock = toggleMiniPreviewSidebarDock;
window.toggleMiniPreviewFullscreen = toggleMiniPreviewFullscreen;
window.miniPreviewAdjustZoom = miniPreviewAdjustZoom;
window.toggleMiniPreviewViewMode = toggleMiniPreviewViewMode;
window.toggleMiniPreviewEditorSync = toggleMiniPreviewEditorSync;
window.syncEditorScrollToMiniPreview = syncEditorScrollToMiniPreview;
window.MiniPreviewUI.ensure = ensureMiniPreviewHtml;
window.MiniPreviewUI.scrollToLine = syncMiniPreviewToLine;
window.MiniPreviewUI.isEditorSyncEnabled = isMiniPreviewEditorSyncEnabled;
window.MiniPreviewUI.getEditorCaretLine = getMiniPreviewEditorCaretLine;
window.MiniPreviewUI.undockSidebar = undockMiniPreviewFromSidebar;
