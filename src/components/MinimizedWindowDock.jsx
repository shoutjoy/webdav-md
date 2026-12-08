import { useEffect, useRef, useState } from 'react';

export default function MinimizedWindowDock({ items, onRestore, label, storageKey, defaultPlacement = 'bottom' }) {
  const [layout, setLayout] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (['bottom', 'left', 'right'].includes(saved?.placement)) return {
        placement: saved.placement,
        position: Number.isFinite(saved.position?.x) && Number.isFinite(saved.position?.y) ? saved.position : null,
      };
    } catch { /* Default position. */ }
    return { placement: defaultPlacement, position: null };
  });
  const dock = useRef(null);
  const drag = useRef(null);
  const clamp = (x, y, width, height) => ({ x: Math.max(8, Math.min(x, window.innerWidth - width - 8)), y: Math.max(8, Math.min(y, window.innerHeight - height - 8)) });
  useEffect(() => { try { localStorage.setItem(storageKey, JSON.stringify(layout)); } catch { /* Keep session layout. */ } }, [layout, storageKey]);
  useEffect(() => {
    const fit = () => {
      const rect = dock.current?.getBoundingClientRect();
      if (rect && layout.position) {
        const next = clamp(layout.position.x, layout.position.y, rect.width, rect.height);
        if (next.x !== layout.position.x || next.y !== layout.position.y) setLayout(value => ({ ...value, position: next }));
      }
    };
    fit(); window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [layout, items.length]);
  if (!items.length) return null;
  return <aside ref={dock} className={`minimized-window-dock is-${layout.placement}`} aria-label={label}
    style={layout.position ? { left: layout.position.x, top: layout.position.y, right: 'auto', bottom: 'auto' } : undefined}>
    <div className="minimized-dock-tools">
      <button type="button" className="minimized-dock-grip" aria-label={`${label} 이동`} title="드래그하여 보관함 이동"
        onPointerDown={event => {
          if (event.button !== 0) return;
          const rect = dock.current.getBoundingClientRect();
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          if (drag.current?.id !== event.pointerId) return;
          const rect = dock.current.getBoundingClientRect();
          setLayout(value => ({ ...value, position: clamp(drag.current.left + event.clientX - drag.current.x, drag.current.top + event.clientY - drag.current.y, rect.width, rect.height) }));
        }}
        onPointerUp={event => { drag.current = null; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }}
        onPointerCancel={() => { drag.current = null; }}>⠿</button>
      <select aria-label={`${label} 배치`} value={layout.placement} onChange={event => setLayout({ placement: event.target.value, position: null })}>
        <option value="bottom">하단 가로</option><option value="left">왼쪽 상단 세로</option><option value="right">오른쪽 세로</option>
      </select>
    </div>
    <div className="minimized-dock-items">{items.map(item => <button type="button" key={item.id} className="minimized-window-item" title={item.path || item.name} aria-label={`${item.name} 복원`} onClick={() => onRestore(item.id)}><strong>{item.kind || 'MDPRO'}</strong><span>{item.dirty ? '● ' : ''}{item.name}</span></button>)}</div>
  </aside>;
}
