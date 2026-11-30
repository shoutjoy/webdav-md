import { useEffect, useRef, useState } from 'react';
import PanelResizeHandles from './components/PanelResizeHandles.jsx';
import WindowControls from './components/WindowControls.jsx';
import SystemUsage from './components/SystemUsage.jsx';

export const IS_MDPRO_WINDOW = window.parent !== window && new URLSearchParams(location.search).get('mdproWindow') === '1';
const origin = window.location.origin;

// Each window runs its own App and MDPRO bridge: undo, saves, AI and timers
// never reuse another document's mutable state.
export default function useMdproWindows({ connected, selectedFile, dirty, openFile, confirmClose, closeDocument }) {
  const [windows, setWindows] = useState([]);
  const [active, setActive] = useState('main');
  const [editorReady, setEditorReady] = useState(false);
  const [mainState, setMainState] = useState('open');
  const [mainFullscreen, setMainFullscreen] = useState(false);
  const [parentFullscreen, setParentFullscreen] = useState(false);
  const frames = useRef(new Map());
  const latest = useRef({});
  latest.current = { connected, selectedFile, dirty, openFile, confirmClose, closeDocument, windows, active };
  const send = (id, data) => frames.current.get(id)?.contentWindow?.postMessage(data, origin);
  const activate = (id) => {
    if (id === 'main') setMainState('open');
    else setMainFullscreen(false);
    setWindows(items => items.map(item => item.id === id ? { ...item, minimized: false } : { ...item, fullscreen: false }));
    setActive(id);
  };
  const minimize = id => {
    if (id === 'main') { setMainState('minimized'); setMainFullscreen(false); }
    else setWindows(items => items.map(item => item.id === id ? { ...item, minimized: true, fullscreen: false } : item));
  };
  const fullscreen = id => {
    if (id === 'main') { setMainState('open'); setMainFullscreen(value => !value); }
    else setWindows(items => items.map(item => item.id === id ? { ...item, fullscreen: !item.fullscreen, minimized: false } : item));
  };
  const closeMain = () => {
    if (!latest.current.confirmClose()) return;
    latest.current.closeDocument({ skipConfirm: true });
    document.querySelector('.mdpro-frame')?.contentWindow?.postMessage({ type: 'webdav-open-document', content: '', fileName: 'document.md', path: '' }, origin);
    setMainState('closed'); setMainFullscreen(false);
  };
  const requestParent = action => window.parent.postMessage({ type: 'mdpro-window-command', action }, origin);
  useEffect(() => {
    const receive = (event) => {
      if (event.origin !== origin) return;
      const data = event.data || {};
      if (IS_MDPRO_WINDOW) {
        if (event.source === document.querySelector('.mdpro-frame')?.contentWindow && data.type === 'mdpro-ready') {
          setEditorReady(true);
          return;
        }
        if (event.source !== window.parent) return;
        if (data.type === 'mdpro-window-presentation') setParentFullscreen(Boolean(data.fullscreen));
        if (data.type === 'mdpro-window-open' && latest.current.connected) latest.current.openFile(data.file);
        if (data.type === 'mdpro-window-close' && latest.current.confirmClose()) {
          window.parent.postMessage({ type: 'mdpro-window-closed' }, origin);
        }
        return;
      }
      const id = [...frames.current].find(([, frame]) => frame?.contentWindow === event.source)?.[0];
      if (!id) return;
      if (data.type === 'mdpro-window-command') {
        if (data.action === 'minimize') setWindows(items => items.map(item => item.id === id ? { ...item, minimized: true, fullscreen: false } : item));
        if (data.action === 'fullscreen') setWindows(items => items.map(item => item.id === id ? { ...item, fullscreen: !item.fullscreen, minimized: false } : item));
        if (data.action === 'close') event.source.postMessage({ type: 'mdpro-window-close' }, origin);
        if (data.action === 'escape') setWindows(items => items.map(item => item.id === id ? { ...item, fullscreen: false } : item));
      }
      if (data.type === 'mdpro-window-state') setWindows(items => items.map(item => item.id === id ? { ...item, name: data.name, path: data.path, dirty: data.dirty, ready: data.ready } : item));
      if (data.type === 'mdpro-window-active') setActive(id);
      if (data.type === 'mdpro-window-closed') {
        frames.current.delete(id);
        setWindows(items => items.filter(item => item.id !== id));
        setActive(value => value === id ? 'main' : value);
      }
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, []);
  useEffect(() => {
    if (IS_MDPRO_WINDOW) return;
    windows.forEach(item => send(item.id, { type: 'mdpro-window-presentation', fullscreen: !!item.fullscreen }));
  }, [windows]);
  const minimizedKey = windows.map(item => `${item.id}:${!!item.minimized}`).join(',');
  useEffect(() => {
    const frame = requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    return () => cancelAnimationFrame(frame);
  }, [mainState, minimizedKey]);
  useEffect(() => {
    const escape = event => {
      if (event.key !== 'Escape') return;
      if (IS_MDPRO_WINDOW) requestParent('escape');
      setMainFullscreen(false);
      setWindows(items => items.map(item => item.fullscreen ? { ...item, fullscreen: false } : item));
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, []);
  useEffect(() => {
    if (!IS_MDPRO_WINDOW) return;
    window.parent.postMessage({ type: 'mdpro-window-state', ready: connected && editorReady, name: selectedFile?.name || '새 문서', path: selectedFile?.remotePath || '', dirty }, origin);
  }, [connected, selectedFile, dirty, editorReady]);
  useEffect(() => {
    if (!IS_MDPRO_WINDOW) return;
    const activateParent = () => window.parent.postMessage({ type: 'mdpro-window-active' }, origin);
    window.addEventListener('pointerdown', activateParent, true);
    window.addEventListener('blur', activateParent);
    return () => { window.removeEventListener('pointerdown', activateParent, true); window.removeEventListener('blur', activateParent); };
  }, []);
  useEffect(() => {
    if (IS_MDPRO_WINDOW || !windows.some(item => item.dirty)) return;
    const protect = event => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', protect);
    return () => window.removeEventListener('beforeunload', protect);
  }, [windows]);
  useEffect(() => {
    if (IS_MDPRO_WINDOW) return;
    const mainPanel = document.querySelector('.webdav-app-layout > .mdpro-stage');
    if (mainPanel) mainPanel.style.zIndex = active === 'main' && windows.length ? '93' : '';
    const focusMain = () => {
      if (document.activeElement?.matches('.mdpro-frame')) setActive('main');
    };
    const clickMain = event => {
      if (event.target.closest('.webdav-app-layout > .mdpro-stage')) setActive('main');
    };
    window.addEventListener('blur', focusMain);
    document.addEventListener('pointerdown', clickMain, true);
    return () => { window.removeEventListener('blur', focusMain); document.removeEventListener('pointerdown', clickMain, true); };
  }, [active, connected, windows.length]);
  const add = () => {
    const id = crypto.randomUUID();
    const explorerRight = document.querySelector('.webdav-explorer-panel')?.getBoundingClientRect().right || 0;
    const left = Math.min(Math.max(16, explorerRight + 12), window.innerWidth / 2);
    setMainFullscreen(false);
    setWindows(items => [...items.map(item => ({ ...item, fullscreen: false })), { id, name: '새 문서', ready: false, dirty: false, left, width: Math.min(1050, window.innerWidth - left - 16) }]);
    setActive(id);
  };
  const routeFile = (file) => {
    if (IS_MDPRO_WINDOW) return false;
    const existing = windows.find(item => item.path === file.remotePath);
    if (existing) { activate(existing.id); return true; }
    if (active === 'main') { setMainState('open'); return false; }
    const target = windows.find(item => item.id === active);
    if (!target?.ready) return 'loading';
    // Opening the same remote file twice risks conflicting autosaves.
    if (selectedFile?.remotePath === file.remotePath) { activate('main'); return true; }
    activate(active);
    send(active, { type: 'mdpro-window-open', file });
    return true;
  };
  const childUrl = new URL(import.meta.env.BASE_URL, origin);
  childUrl.searchParams.set('mdproWindow', '1');
  return {
    active, activate, add, routeFile,
    mainChrome: {
      state: mainState, fullscreen: IS_MDPRO_WINDOW ? parentFullscreen : mainFullscreen,
      onMinimize: () => IS_MDPRO_WINDOW ? requestParent('minimize') : minimize('main'),
      onToggleFullscreen: () => IS_MDPRO_WINDOW ? requestParent('fullscreen') : fullscreen('main'),
      onClose: () => IS_MDPRO_WINDOW ? requestParent('close') : closeMain(),
    },
    minimized: [...(mainState === 'minimized' ? [{ id: 'main', name: selectedFile?.name || '기본 MDPRO', dirty }] : []), ...windows.filter(item => item.minimized)],
    confirmAll: () => !windows.some(item => item.dirty) || window.confirm('추가 MDPRO 창에 저장하지 않은 변경사항이 있습니다. 모두 닫으시겠습니까?'),
    items: [{ id: 'main', name: selectedFile?.name || '기본 MDPRO', dirty, minimized: mainState === 'minimized', closed: mainState === 'closed' }, ...windows],
    panels: !IS_MDPRO_WINDOW && connected && windows.map((item, index) => <section
      key={item.id} data-mdpro-window={item.id}
      className={`mdpro-stage mdpro-extra-window is-floating-panel ${active === item.id ? 'is-active-window' : ''} ${item.minimized ? 'is-window-minimized' : ''} ${item.fullscreen ? 'is-window-fullscreen' : ''}`}
      style={{ left: `${item.left}px`, top: `${70 + (index % 5) * 26}px`, width: `${item.width}px`, height: 'min(760px, 80dvh)', zIndex: active === item.id ? 94 : 91 }}
      onPointerDownCapture={() => activate(item.id)}>
      <PanelResizeHandles edges={['top', 'bottom', 'left', 'right', 'bottom-right']} />
      <div className="mdpro-stage-bar" title="드래그하여 MDPRO 창 이동 · ENV에서 이동 방식 설정"><strong>MDPRO {index + 2}</strong><span className="mdpro-stage-path">{item.dirty ? '● ' : ''}{item.path || item.name}</span><SystemUsage /><button type="button" onClick={() => activate(item.id)} aria-label={`MDPRO ${index + 2} 활성화`}>활성화</button><WindowControls label={`MDPRO ${index + 2}`} fullscreen={item.fullscreen} onMinimize={() => minimize(item.id)} onToggleFullscreen={() => fullscreen(item.id)} onClose={() => send(item.id, { type: 'mdpro-window-close' })} /></div>
      <iframe ref={frame => { if (frame) frames.current.set(item.id, frame); else frames.current.delete(item.id); }} src={childUrl.href} title={`MDPRO ${index + 2} 독립 작업창`} className="mdpro-window-frame" />
    </section>),
  };
}
