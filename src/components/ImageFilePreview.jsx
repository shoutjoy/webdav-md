import { useEffect, useRef, useState } from 'react';
import MarkdownIt from 'markdown-it';

const markdown = new MarkdownIt({ html: false, linkify: false, breaks: true });

export default function ImageFilePreview({ selectedFile, binaryContent, frameRef, onSaveImageTranscript }) {
  const [previewUrl, setPreviewUrl] = useState('');
  const [actionsOpen, setActionsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState('');
  const current = useRef(null);
  const mounted = useRef(true);
  const lock = useRef(false);
  current.current = { path: selectedFile.remotePath, binaryContent, onSaveImageTranscript };

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    const blob = imageBlob(binaryContent, selectedFile.name);
    const url = URL.createObjectURL(blob);
    setPreviewUrl(url);
    setActionsOpen(false);
    return () => URL.revokeObjectURL(url);
  }, [binaryContent, selectedFile.name, selectedFile.remotePath]);

  const valid = (owner) => mounted.current && owner.path === current.current.path && owner.binaryContent === current.current.binaryContent;
  const capture = () => ({ path: selectedFile.remotePath, name: selectedFile.name, binaryContent });
  const report = (value) => { if (mounted.current) setStatus(value); };

  const saveResult = async (record) => {
    if (!valid(record)) throw new Error('이미지가 변경되어 자동 저장하지 않았습니다. 전사 결과를 다운로드하여 보관하세요.');
    const save = current.current.onSaveImageTranscript;
    if (typeof save !== 'function') throw new Error('기록 저장 연결이 없습니다. 전사 결과를 다운로드하여 보관하세요.');
    const saved = await save({ path: record.path, name: record.name, markdown: record.markdown });
    if (saved === false) throw new Error('전사 기록을 저장하지 못했습니다. 다시 저장하거나 다운로드하세요.');
    const savedPath = typeof saved === 'string' ? saved : saved?.path;
    report(`전사 기록 저장 완료${savedPath ? ': ' + savedPath : ''}`);
  };

  const openFma = async () => {
    try {
      const app = frameRef.current?.contentWindow?.InternalImageApp;
      if (!app?.openFiles) throw new Error('FMA 앱이 준비되지 않았습니다. 잠시 후 다시 눌러 주세요.');
      const blob = imageBlob(binaryContent, selectedFile.name);
      await app.openFiles([new File([blob], selectedFile.name, { type: blob.type })], selectedFile.name);
    } catch (error) { report(error.message); }
  };

  const transcribe = async () => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    const owner = capture();
    report('이미지의 글과 표를 전사하고 있습니다…');
    try {
      const app = frameRef.current?.contentWindow;
      if (!app?.JenaImageActions) throw new Error('Jena 이미지 전사기가 준비되지 않았습니다. 잠시 후 다시 눌러 주세요.');
      const text = await app.JenaImageActions.transcribeBlob(imageBlob(owner.binaryContent, owner.name), owner.name);
      const record = { ...owner, markdown: app.JenaImageActions.cleanTranscript(text) };
      if (!mounted.current) return;
      // Keep the completed text available even if the selected image changed.
      setResult(record);
      await saveResult(record);
    } catch (error) { report(error.message); }
    finally { lock.current = false; if (mounted.current) setBusy(false); }
  };

  const download = () => {
    if (!result) return;
    const url = URL.createObjectURL(new Blob([result.markdown], { type: 'text/markdown;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${result.name}.transcription.md`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const html = result ? markdown.render(result.markdown).replace(/&lt;br\s*\/?&gt;/gi, '<br>') : '';
  return <section aria-label="이미지 파일 미리보기와 전사" style={{ flexShrink: 0, padding: '8px 12px', borderBottom: '1px solid #66818c', maxHeight: '45vh', overflow: 'auto' }}>
    <button type="button" onClick={() => setActionsOpen((open) => !open)} aria-expanded={actionsOpen} aria-label="이미지 FMA 및 전사 도구" style={{ display: 'block', maxWidth: '100%', padding: 4, cursor: 'pointer' }}>
      {previewUrl && <img src={previewUrl} alt={selectedFile.name} style={{ display: 'block', maxHeight: 160, maxWidth: '100%', objectFit: 'contain' }} />}
      <span>이미지 도구 · {selectedFile.name}</span>
    </button>
    {actionsOpen && <div role="group" aria-label="선택 이미지 도구" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
      <button type="button" onClick={openFma}>FMA</button>
      <button type="button" disabled={busy} onClick={transcribe}>{busy ? '전사 중…' : '전사'}</button>
    </div>}
    <p role="status" aria-live="polite" style={{ margin: '6px 0' }}>{status}</p>
    {result && <div>
      <strong>이미지 전사 · {result.name}</strong>
      {!valid(result) && <p>선택 이미지가 변경되었습니다. 아래 결과는 {result.path}의 전사 기록입니다.</p>}
      <div className="markdown-preview" style={{ overflow: 'auto', maxHeight: 240 }} dangerouslySetInnerHTML={{ __html: html }} />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button type="button" disabled={busy || !valid(result)} onClick={() => saveResult(result).catch((error) => report(error.message))}>전사 기록 다시 저장</button>
        <button type="button" onClick={download}>전사 기록 다운로드</button>
      </div>
    </div>}
  </section>;
}

function imageBlob(content, name) {
  const extension = String(name || '').toLowerCase().split('.').at(-1);
  const type = { avif: 'image/avif', bmp: 'image/bmp', gif: 'image/gif', jpeg: 'image/jpeg', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', webp: 'image/webp' }[extension] || 'application/octet-stream';
  return content instanceof Blob && content.type ? content : new Blob([content], { type });
}
