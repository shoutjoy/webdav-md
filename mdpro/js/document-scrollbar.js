/* A pointer-captured document scrollbar, independent of native overlay scrollbars. */
(function () {
    'use strict';
    const host = document.getElementById('drop-zone');
    const containers = ['content-viewport', 'viewer-container'].map(id => document.getElementById(id));
    if (!host || containers.some(el => !el)) return;
    const rail = document.createElement('div');
    rail.id = 'document-scrollbar';
    rail.className = 'no-print';
    rail.hidden = true;
    const thumb = document.createElement('div');
    thumb.id = 'document-scrollbar-thumb';
    thumb.tabIndex = 0;
    thumb.setAttribute('role', 'scrollbar');
    thumb.setAttribute('aria-label', '문서 위아래 이동');
    thumb.setAttribute('aria-orientation', 'vertical');
    rail.append(thumb);
    host.append(rail);
    let active = null, drag = null, frame = 0;
    function getActive() {
        const container = containers.find(el => !el.classList.contains('hidden') && el.clientHeight > 0);
        if (!container) return null;
        if (container.scrollHeight > container.clientHeight + 1) return container;
        const input = container.querySelector('#viewer-edit-ta');
        return input && input.scrollHeight > input.clientHeight + 1 ? input : container;
    }
    function metrics() {
        const range = Math.max(0, active.scrollHeight - active.clientHeight);
        const height = rail.clientHeight;
        const size = Math.min(height, Math.max(40, height * active.clientHeight / active.scrollHeight));
        return { range, size, travel: Math.max(0, height - size) };
    }
    function update() {
        frame = 0;
        const next = getActive();
        if (drag && next !== active) endDrag();
        active = next;
        const visible = active && active.scrollHeight > active.clientHeight + 1;
        rail.hidden = !visible;
        [...containers, document.getElementById('viewer-edit-ta')].filter(Boolean).forEach(el => {
            const managed = Boolean(visible && el === active);
            if (el.classList.contains('document-scroll-managed') !== managed) el.classList.toggle('document-scroll-managed', managed);
        });
        if (!visible) return;
        const {range, size, travel} = metrics();
        thumb.style.height = size + 'px';
        thumb.style.transform = `translateY(${travel * active.scrollTop / range}px)`;
        thumb.setAttribute('aria-controls', active.id);
        thumb.setAttribute('aria-valuemin', '0');
        thumb.setAttribute('aria-valuemax', String(Math.round(range)));
        thumb.setAttribute('aria-valuenow', String(Math.round(active.scrollTop)));
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(update); }
    function endDrag() {
        if (drag && rail.hasPointerCapture(drag.id)) rail.releasePointerCapture(drag.id);
        drag = null;
        rail.classList.remove('is-dragging');
    }
    rail.addEventListener('pointerdown', event => {
        if (event.button !== 0 || drag) return;
        update();
        if (rail.hidden || !active) return;
        event.preventDefault();
        event.stopPropagation();
        const {range, size, travel} = metrics();
        if (!travel) return;
        // Track clicks center the thumb; thumb clicks preserve the grabbed point.
        if (event.target !== thumb) {
            active.scrollTop = Math.max(0, Math.min(range, (event.clientY - rail.getBoundingClientRect().top - size / 2) / travel * range));
        }
        drag = {id: event.pointerId, y: event.clientY, top: active.scrollTop};
        rail.setPointerCapture(event.pointerId);
        rail.classList.add('is-dragging');
        thumb.focus({preventScroll: true});
        schedule();
    });
    rail.addEventListener('pointermove', event => {
        if (!drag || event.pointerId !== drag.id) return;
        const {range, travel} = metrics();
        if (travel) active.scrollTop = Math.max(0, Math.min(range, drag.top + (event.clientY - drag.y) / travel * range));
        schedule();
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(name => rail.addEventListener(name, endDrag));
    window.addEventListener('blur', endDrag);
    rail.addEventListener('wheel', event => {
        if (!active || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
        const unit = event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? active.clientHeight : 1;
        event.preventDefault();
        active.scrollTop += event.deltaY * unit;
        schedule();
    }, {passive: false});
    thumb.addEventListener('keydown', event => {
        if (!active) return;
        const range = active.scrollHeight - active.clientHeight;
        const values = {ArrowUp: active.scrollTop - 40, ArrowDown: active.scrollTop + 40,
            PageUp: active.scrollTop - active.clientHeight, PageDown: active.scrollTop + active.clientHeight,
            Home: 0, End: range};
        if (!(event.key in values)) return;
        event.preventDefault();event.stopPropagation();
        active.scrollTop = Math.max(0, Math.min(range, values[event.key]));
        schedule();
    });
    containers.forEach(el => {
        el.addEventListener('scroll', schedule, {passive: true, capture: true});
        el.addEventListener('input', schedule);
    });
    const observer = new MutationObserver(schedule);
    containers.forEach(el => observer.observe(el, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style']}));
    const resize = new ResizeObserver(schedule);
    [host, rail, ...containers, document.getElementById('editor-doc-wrap'), document.getElementById('viewer')].filter(Boolean).forEach(el => resize.observe(el));
    window.addEventListener('resize', schedule, {passive: true});
    schedule();
}());
