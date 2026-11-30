import { useEffect, useMemo, useState } from 'react';
import MarkdownIt from 'markdown-it';
import { hasSnapshotShare, readSnapshotShare, readShareResponse } from '../documentLinks.js';
import { hasPasswordSnapshot, validatePasswordSnapshot, readPasswordSnapshot } from '../passwordShare.js';
import { FileText, LockKeyhole, Download } from 'lucide-react';
import { downloadSharedMarkdown } from '../shareDownload.js';

const md = new MarkdownIt({ html: false, linkify: true, typographer: true });

export default function ShareViewer({ shareId }) {
  const [password, setPassword] = useState('');
  const [document, setDocument] = useState(null);
  const [error, setError] = useState('');
  const [needsPassword, setNeedsPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const load = async (candidate = '') => {
    setLoading(true); setError(''); setDocument(null);
    try {
      if (hasPasswordSnapshot(window.location.hash)) {
        validatePasswordSnapshot(window.location.hash);
        setNeedsPassword(true);
        if (!candidate) return;
        setDocument(await readPasswordSnapshot(window.location.hash, candidate));
        setNeedsPassword(false); return;
      }
      if (hasSnapshotShare(window.location.hash)) {
        setDocument(readSnapshotShare(window.location.hash)); setNeedsPassword(false); return;
      }
      const headers = candidate ? { 'X-Share-Password': candidate } : {};
      const metaResponse = await fetch(`/api/webdav-shares/${encodeURIComponent(shareId)}`, { headers });
      const meta = await readShareResponse(metaResponse);
      if (!metaResponse.ok) { setNeedsPassword(metaResponse.status === 401); throw new Error(meta.error); }
      const contentResponse = await fetch(`/api/webdav-shares/${encodeURIComponent(shareId)}/content`, { headers });
      if (!contentResponse.ok) throw new Error((await readShareResponse(contentResponse)).error);
      setDocument({ ...meta, mode: meta.mode === 'openShare' ? 'innerShare' : meta.mode, content: await contentResponse.text() }); setNeedsPassword(false);
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [shareId]);
  const rendered = useMemo(() => md.render(document?.content || ''), [document]);
  if (document) return <main className="share-viewer"><header><FileText size={22}/><span>{document.name}</span><small>{document.mode}</small><button type="button" className="share-download" onClick={() => downloadSharedMarkdown(document)}><Download size={17}/>.md 다운로드</button></header><article className="share-markdown" dangerouslySetInnerHTML={{ __html: rendered }}/></main>;
  return <main className="share-gate"><form onSubmit={(e) => { e.preventDefault(); load(password); }}><LockKeyhole size={34}/><h1>공유 문서</h1>{loading ? <p>문서를 확인하는 중입니다…</p> : needsPassword ? <><p>파일 전용 비밀번호를 입력하세요.</p><input autoFocus required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="공유 비밀번호"/>{error && <p className="share-error" role="alert">{error}</p>}<button>문서 열기</button></> : <p className="share-error">{error}</p>}</form></main>;
}
