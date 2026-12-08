import mermaid from './vendor/mermaid/mermaid.esm.min.mjs';

const $ = id => document.getElementById(id);
const token = location.pathname.match(/^\/s\/([A-Za-z0-9_-]{32})$/)?.[1];
const endpoint = action => `/api/v1/public/${token}/${action}`;
let version = 0;
mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', htmlLabels: false, flowchart: { htmlLabels: false }, maxTextSize: 50000, suppressErrorRendering: true });

async function render(raw, current) {
  const parser = window.markdownit({ html: false, breaks: true, linkify: true });
  // Images need a separate attachment publication policy. Never leak requests to source NAS or trackers.
  parser.renderer.rules.image = (tokens, index) => `<span class="missing-image">[이미지 미포함: ${parser.utils.escapeHtml(tokens[index].content || '이미지')}]</span>`;
  const originalLink = parser.renderer.rules.link_open || ((tokens, index, options, env, self) => self.renderToken(tokens, index, options));
  parser.renderer.rules.link_open = (tokens, index, options, env, self) => {
    const t = tokens[index]; const href = t.attrGet('href') || '';
    if (href && !href.startsWith('#') && !/^https?:\/\//i.test(href) && !/^mailto:/i.test(href)) {
      t.attrSet('href', '#'); t.attrSet('title', '상대 파일 링크는 공유 사본에 포함되지 않았습니다.');
    }
    t.attrSet('rel', 'noopener noreferrer');
    if (/^https?:\/\//i.test(href)) t.attrSet('target', '_blank');
    return originalLink(tokens, index, options, env, self);
  };
  if (!window.MathRender || !window.DOMPurify) throw new Error('문서 표시 모듈을 불러오지 못했습니다.');
  const html = await window.MathRender.renderMarkdownSafe(text => parser.render(text), raw.replace(/^\uFEFF/, ''));
  if (current !== version) return;
  $('content').innerHTML = window.DOMPurify.sanitize(html);
  const diagrams = [...$('content').querySelectorAll('pre > code.language-mermaid')];
  for (let i = 0; i < diagrams.length; i++) {
    const code = diagrams[i];
    try {
      const result = await mermaid.render(`pwshare-diagram-${current}-${i}`, code.textContent);
      if (current !== version) return;
      const figure = document.createElement('figure'); figure.className = 'mermaid-diagram';
      figure.innerHTML = window.DOMPurify.sanitize(result.svg, { USE_PROFILES: { svg: true, svgFilters: true, html: true }, FORBID_TAGS: ['foreignObject'], FORBID_ATTR: ['style'] });
      code.parentElement.replaceWith(figure);
    } catch { code.parentElement.dataset.renderError = '도표를 표시하지 못해 코드를 표시합니다.'; }
  }
  try {
    await Promise.race([
      window.MathJax?.startup?.promise || Promise.reject(new Error('MathJax unavailable')),
      new Promise((_, reject) => setTimeout(() => reject(new Error('MathJax timeout')), 10000)),
    ]);
    if (current !== version) return;
    await window.MathRender.typesetElement($('content'), { retries: 0, silent: true });
  } catch { $('render-status').textContent = '수식 엔진을 불러오지 못해 수식 원문을 표시합니다.'; }
}

async function load() {
  const current = ++version;
  $('error').textContent = '';
  const response = await fetch(endpoint('document'), { credentials: 'same-origin', cache: 'no-store' });
  const value = await response.json();
  if (response.status === 401) {
    $('status').textContent = '파일 전용 비밀번호를 입력하세요.'; $('unlock').hidden = false; return;
  }
  if (!response.ok) throw new Error(value.error || '문서를 열지 못했습니다.');
  $('title').textContent = value.title;
  $('meta').textContent = `사본 생성: ${new Date(value.createdAt).toLocaleString()} · ${value.expiresAt ? `만료: ${new Date(value.expiresAt).toLocaleString()}` : '만료 없음'}`;
  $('download').href = endpoint('download');
  $('gate').hidden = true; $('document').hidden = false;
  try { await render(value.content, current); }
  catch { $('content').textContent = value.content; $('render-status').textContent = '서식 표시 오류로 원문을 표시합니다. 다운로드는 사용할 수 있습니다.'; }
}
$('unlock').addEventListener('submit', async event => {
  event.preventDefault(); $('open').disabled = true; $('error').textContent = '';
  try {
    const response = await fetch(endpoint('unlock'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ password: $('password').value }) });
    const value = await response.json();
    if (!response.ok) throw new Error(value.error || '문서를 열지 못했습니다.');
    $('password').value = ''; await load();
  } catch (error) { $('error').textContent = error.message; }
  finally { $('open').disabled = false; }
});
if (!token) $('status').textContent = '전달받은 공유 링크로 접속해 주세요.';
else load().catch(error => { $('status').textContent = ''; $('error').textContent = error.message; });
