export default function WindowControls({ label = 'MDPRO', fullscreen, onMinimize, onToggleFullscreen, onClose }) {
  return <span className="panel-window-controls" onPointerDown={event => event.stopPropagation()} onDoubleClick={event => event.stopPropagation()}>
    <button type="button" onClick={onMinimize} title="최소화" aria-label={`${label} 최소화`}>−</button>
    <button type="button" onClick={onToggleFullscreen} title={fullscreen ? '이전 크기로 복원' : '전체화면'} aria-label={`${label} ${fullscreen ? '전체화면 복원' : '전체화면'}`}>{fullscreen ? '❐' : '□'}</button>
    <button type="button" onClick={onClose} title="닫기" aria-label={`${label} 창 닫기`}>×</button>
  </span>;
}
