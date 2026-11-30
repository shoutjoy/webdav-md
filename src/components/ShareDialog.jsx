import { useEffect, useState } from 'react';
import { Copy, LockKeyhole, Share2, X } from 'lucide-react';
import { isLocalShareLocation } from '../passwordShare.js';
import { formatShareCopy } from '../shareCopy.js';
import { listNasShares, revokeNasShare } from '../nasShareClient.js';

export default function ShareDialog({ file, defaultPassword, busy, onCreate, onCopy, onClose, hasUnsavedChanges = false }) {
  const [sharePageUrl, setSharePageUrl] = useState(() => import.meta.env.VITE_PUBLIC_SHARE_URL || (window.location.protocol === 'https:' && !isLocalShareLocation(window.location.href) ? window.location.href.split(/[?#]/)[0] : 'https://shoutjoy.github.io/webdav-md/'));
  const [mode, setMode] = useState('pwShare');
  const [sharePassword, setSharePassword] = useState(defaultPassword || '');
  const [resultUrl, setResultUrl] = useState('');
  const [error, setError] = useState('');
  const [copyFormat, setCopyFormat] = useState('url');
  const [linkName, setLinkName] = useState(file?.name || '');
  const [closeAfterCopy, setCloseAfterCopy] = useState(true);
  const [copying, setCopying] = useState(false);
  const [nasBase, setNasBase] = useState(() => localStorage.getItem('mdpro-nas-share-url') || import.meta.env.VITE_NAS_SHARE_URL || '');
  const [nasKey, setNasKey] = useState('');
  const [nasPasswordEnabled, setNasPasswordEnabled] = useState(true);
  const [nasDays, setNasDays] = useState('7');
  const [nasUseSaved, setNasUseSaved] = useState(false);
  const [nasShares, setNasShares] = useState(null);
  const [managing, setManaging] = useState(false);
  useEffect(() => { setSharePassword(defaultPassword || ''); setResultUrl(''); setError(''); }, [defaultPassword, file]);
  useEffect(() => { setLinkName(file?.name || ''); }, [file]);
  useEffect(() => { setNasUseSaved(false); }, [file, hasUnsavedChanges]);
  if (!file) return null;
  const working = busy || copying || managing;
  const copyText = formatShareCopy(resultUrl, copyFormat, linkName.trim() || file.name);
  const submit = async (event) => {
    event.preventDefault(); setError('');
    try { setResultUrl(await onCreate({ mode, sharePassword, sharePageUrl, nasBase, nasKey, nasDays, nasPasswordEnabled, nasUseSaved })); } catch (err) { setError(err.message); }
  };
  const manage = async (id) => {
    setManaging(true); setError('');
    try {
      if (id) { await revokeNasShare(nasBase, nasKey, id); setResultUrl(''); }
      setNasShares((await listNasShares(nasBase, nasKey)).shares);
    } catch (err) { setError(err.message); }
    finally { setManaging(false); }
  };
  const copy = async () => {
    if (working || !resultUrl) return;
    setCopying(true); setError('');
    try {
      await onCopy(copyText, copyFormat);
      if (closeAfterCopy) onClose();
    } catch (error) { setError(error.message || '링크를 복사하지 못했습니다. 다시 시도해 주세요.'); }
    finally { setCopying(false); }
  };
  return <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-labelledby="share-dialog-title">
    <form onSubmit={submit} className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
      <div className="mb-4 flex items-center gap-2"><Share2 className="text-indigo-500" size={20}/><h2 id="share-dialog-title" className="min-w-0 flex-1 truncate font-bold">{file.name} 공유</h2><button type="button" onClick={onClose} disabled={working} aria-label="닫기"><X size={20}/></button></div>
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        {['pwShare', 'innerShare', 'internal', 'nas'].map((value) => <button key={value} type="button" disabled={working} onClick={() => { setMode(value); setResultUrl(''); setError(''); }} className={`rounded-lg px-3 py-2 text-sm font-semibold ${mode === value ? 'bg-white text-indigo-700 shadow dark:bg-slate-700 dark:text-indigo-200' : 'text-slate-500'}`}>{value === 'internal' ? '내부 링크' : value === 'nas' ? 'NAS 외부 공유' : value}</button>)}
      </div>
      <p className="mt-2 text-xs text-slate-500">{mode === 'nas' ? 'NAS에 저장된 문서 사본을 발행합니다. 받는 사람은 NAS 로그인 없이 열람하고 .md를 내려받습니다. 원본 수정·상대 이미지·상대 파일은 포함되지 않습니다.' : mode === 'pwShare' ? '받는 사람이 비밀번호를 입력해야 열립니다. 로컬 실행 또는 공유 서버가 없는 환경에서는 저장된 문서의 암호화 사본 링크를 만듭니다. 사본은 이후 수정·상대 이미지가 반영되지 않습니다.' : mode === 'internal' ? '같은 WebDAV 서버에 로그인한 뒤 원본 문서를 엽니다. 문서 간 연결에 사용하세요.' : '링크가 있는 사람은 비밀번호 없이 볼 수 있습니다. 공유 서버가 없으면 저장된 문서 내용을 링크에 담은 사본을 만듭니다. 사본은 수정이 반영되지 않으며 상대 이미지·파일 링크는 포함되지 않습니다.'}</p>
      {mode === 'pwShare' && <label className="mt-4 block text-sm font-medium">파일 공유 비밀번호<input autoFocus type="password" required disabled={working} value={sharePassword} onChange={(e) => { setSharePassword(e.target.value); setResultUrl(''); }} className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-600"/></label>}
      {mode === 'pwShare' && <label className="mt-3 block text-sm font-medium">공유 페이지 주소<input type="url" required disabled={working} value={sharePageUrl} onChange={(e) => { setSharePageUrl(e.target.value); setResultUrl(''); }} className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-slate-600"/><span className="mt-1 block text-xs text-slate-500">받는 사람이 접속할 수 있는 최신 앱 주소를 사용하세요. localhost는 외부 공유에 사용할 수 없습니다.</span></label>}
      {mode === 'nas' && <fieldset disabled={working} className="mt-4 space-y-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700">
        <legend className="px-1 text-sm font-medium">NAS 공유 서버</legend>
        <label className="block text-sm">서버 주소<input type="url" required placeholder="https://share.example.com" value={nasBase} onChange={e => { setNasBase(e.target.value); setNasShares(null); setResultUrl(''); try { localStorage.setItem('mdpro-nas-share-url', e.target.value); } catch { /* Address persistence is optional. */ } }} className="mt-1 w-full rounded-lg border bg-transparent p-2"/></label>
        <label className="block text-sm">발행 키<input type="password" required minLength={32} autoComplete="off" value={nasKey} onChange={e => { setNasKey(e.target.value); setNasShares(null); setResultUrl(''); }} className="mt-1 w-full rounded-lg border bg-transparent p-2"/></label>
        <p className="text-xs text-slate-500">발행 키는 이 앱이 열려 있는 동안만 보관합니다. 공유받는 사람에게 전달하지 마세요.</p>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={nasPasswordEnabled} onChange={e => { setNasPasswordEnabled(e.target.checked); setResultUrl(''); }}/>공유 비밀번호 사용</label>
        {nasPasswordEnabled && <label className="block text-sm">NAS 공유 비밀번호<input type="password" required minLength={8} maxLength={256} value={sharePassword} onChange={e => { setSharePassword(e.target.value); setResultUrl(''); }} className="mt-1 w-full rounded-lg border bg-transparent p-2"/></label>}
        <label className="block text-sm">만료 기간<select value={nasDays} onChange={e => { setNasDays(e.target.value); setResultUrl(''); }} className="ml-2 rounded border bg-transparent p-2"><option value="1">1일</option><option value="7">7일</option><option value="30">30일</option><option value="none">만료 없음</option></select></label>
        {hasUnsavedChanges && <label className="flex items-start gap-2 text-sm text-amber-700 dark:text-amber-300"><input type="checkbox" required checked={nasUseSaved} onChange={e => setNasUseSaved(e.target.checked)}/>미저장 변경을 제외하고 NAS에 저장된 원문을 공유합니다.</label>}
        <button type="button" onClick={() => manage()} className="rounded-lg border px-3 py-2 text-sm">{managing ? '확인 중…' : '내 공유 목록 새로고침'}</button>
        {nasShares && <div className="max-h-48 overflow-auto text-sm">{nasShares.length ? nasShares.map(item => <div key={item.id} className="flex items-center gap-2 border-t py-2"><div className="min-w-0 flex-1"><p className="truncate">{item.title}</p><small>{item.revokedAt !== null ? '공유 중지됨' : item.expiresAt && item.expiresAt <= Date.now() ? '만료됨' : '공유 중'} · {item.expiresAt ? new Date(item.expiresAt).toLocaleDateString() : '만료 없음'}</small></div>{item.revokedAt === null && <button type="button" onClick={() => manage(item.id)} className="shrink-0 rounded border px-2 py-1">공유 중지</button>}</div>) : <p>아직 발행한 공유가 없습니다.</p>}</div>}
      </fieldset>}
      <fieldset className="mt-4 rounded-lg border border-slate-200 p-3 dark:border-slate-700" disabled={working}>
        <legend className="px-1 text-sm font-medium">복사 형식</legend>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="radio" name="share-copy-format" checked={copyFormat === 'url'} onChange={() => setCopyFormat('url')}/>일반 링크</label>
          <label className="flex items-center gap-2"><input type="radio" name="share-copy-format" checked={copyFormat === 'markdown'} onChange={() => setCopyFormat('markdown')}/>Markdown</label>
        </div>
        {copyFormat === 'markdown' && <label className="mt-3 block text-sm">링크 이름<input value={linkName} onChange={event => setLinkName(event.target.value)} placeholder={file.name} className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 dark:border-slate-600"/></label>}
      </fieldset>
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">{error}</p>}
      {resultUrl ? <div className="mt-4">
        <label className="text-xs font-semibold text-emerald-600">공유 링크 생성 완료</label>
        <input aria-label="복사할 링크" readOnly value={copyText} className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs dark:border-slate-600 dark:bg-slate-800"/>
        <div className="mt-2 flex flex-wrap items-center justify-end gap-3">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={closeAfterCopy} disabled={working} onChange={event => setCloseAfterCopy(event.target.checked)}/>복사 후 닫기</label>
          <button type="button" disabled={working} onClick={copy} className="flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50" title="링크 복사"><Copy size={17}/>{copying ? '복사 중…' : '복사'}</button>
        </div>
      </div> : <button disabled={working || (mode === 'pwShare' && !sharePassword.trim())} className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 font-semibold text-white disabled:opacity-50"><LockKeyhole size={17}/>{busy ? '생성 중…' : `${mode === 'internal' ? '내부' : mode === 'nas' ? 'NAS 외부 공유' : mode} 링크 만들기`}</button>}
    </form>
  </div>;
}
