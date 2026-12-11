# YouTube 링크 아래 영상 표시 (WebDAV 이식)

- 변경 ID: `MDPRO-20261209-YOUTUBE-EMBED`; 기능 ID: `MEDIA-YOUTUBE-EMBED`.
- 확인일: 2026-12-09. 원본: `C:/CusorApps/MDPRO/MDproViewer`; 적용: `C:/CusorApps/WebDav-MD/webdav-md`.
- 원본 식별: `Docs/editor/YOUTUBE_EMBED.md` 개정 1.0 / `MDPRO-YOUTUBE-EMBED-01`, 소스 미커밋 상태를 읽어 비교. 상대 앱 런타임은 수정하지 않았다.
- 상태: WebDAV 구현·웹 빌드·실제 Chrome main/miniPV/A4/모바일 검증. 원본 Viewer 기존 구현 확인. Viewer frontend/native/설치 검증 미실행. 사용자 요청으로 이번 변경만 커밋·푸시한다.

## 요청과 동작

보기 페이지에서 YouTube 원문 링크 아래에 재생 가능한 iframe과 “재생되지 않으면 YouTube에서 보기”를 표시한다. miniPV도 동일하다. 일반 URL, Markdown 링크, 제목/목록/표를 지원한다. watch/youtu.be/shorts/live/embed, 모바일·뮤직 호스트, 시간 쿼리를 처리한다. 예시 `gl_ENoBPUiY`의 radio/list 쿼리는 플레이어에 전달하지 않는다. 자동 재생하지 않는다.

원문 Markdown·커서·undo·dirty·저장 경로를 바꾸지 않는다. 코드·수식·SVG·표지 안 링크는 건너뛴다. 기존 버튼·메뉴·단축키·AI Jena UI는 수정하지 않는다. 새 DB, 인증, API 키, 외부 라이브러리는 없다. 문서 재렌더/전환 시 플레이어와 재생 위치는 새로 생성한다.

## 실제 구현과 호출 순서

| 파일/함수 | 변경 및 WebDAV 적응 |
| --- | --- |
| `mdpro/js/render/youtube-embed.js` `parseUrl/parseTime/createCard/hydrate` | 원본의 독립 helper를 선택 이식. 정확한 호스트·HTTP(S)·인증정보/포트·11자리 ID 검사 후 고정 HTTPS iframe 주소 생성. 입력 속성 복사 금지. 문단별 중복 제거, WeakMap으로 A4 이동 후 재호출 중복 방지. iframe lazy/fullscreen/referrerPolicy와 외부 대체 링크. |
| `mdpro/css/youtube-embed.css` | 원본 독립 스타일 선택 이식. 반응형 16:9, 최소 높이200px, 다크 카드·44px 대체 링크. 카드 자체만 overflow 제한/print 숨김. 기존 UI의 숨김 규칙 추가 없음. |
| `mdpro/js/app.js` `runPostRenderHooks` | 최신 render token 검사 다음 `YouTubeEmbed.hydrate(viewer)`. 대상의 `viewer.__mathEditDocument`, 링크·이미지·수식·Mermaid 후처리와 A4 pagination 순서 보존. |
| `mdpro/js/UI_PV/minipv.js` `finalizeMini` | 최신 mini render 검사 및 HTML 삽입 다음 hydrate. 대상의 responsive table/HTML preview/link binding 보존. |
| `mdpro/js/a4-pages.js` `paginateView` | Viewer의 fragment 재귀 분할 코드를 복사하지 않음. WebDAV Range 기반 페이지 분할에서 카드 또는 카드를 포함한 블록을 caption 글자 기준으로 자르지 않고 다음 페이지로 이동. |
| `mdpro/js/app.js` `getViewerHtmlWithoutInteractiveControls/getRenderedHtmlForDocxExport/createPdfRenderedElement/copyViewFormattedToClipboard` | HTML 사본에서 생성 카드만 제거, 원래 링크 보존. 기존 print 사본의 `.no-print` 제거도 재사용. 수식 변환기·DOCX OMML은 변경하지 않음. |
| `mdpro/js/a4-presentation.js` `mount` | 인쇄용 PV 사본/편집용 HTML에서 카드 제거. 원본/복제 노드의 typography 인덱스 대응이 끝난 후 카드를 제거해야 한다. |
| `mdpro/index.html`, `mdpro/Apps/PWA/service-worker.js` | helper/CSS 로드·precache, app/miniPV/A4/presentation query와 PWA cache 갱신. 다른 작업의 캐시 항목 보존. |

핵심 호출: 최신 렌더 확인 → 기존 공통 Markdown/MathRender HTML → hydrate → 기존 후처리/A4 분할. 저장·서버·React 외곽 코드를 Viewer 전체 파일로 덮어쓰지 않았다.

## 검증과 증거

```powershell
node --test tests/youtubeEmbed.test.cjs tests/mathRenderContract.test.mjs tests/markdownMathPlaceholders.test.mjs tests/markdownBold.test.mjs tests/printPdfLayout.test.mjs tests/printMathFit.test.mjs tests/pdfMathPreservation.test.mjs tests/pdfMermaidExport.test.mjs tests/pdfImageResize.test.mjs
node tests/youtubeEmbed.browser.cjs
$env:YOUTUBE_LIVE='1'; node tests/youtubeEmbed.browser.cjs
node --check mdpro/js/app.js
node --check mdpro/js/UI_PV/minipv.js
node --check mdpro/js/a4-pages.js
node --check mdpro/js/a4-presentation.js
node --check mdpro/js/render/youtube-embed.js
node --check mdpro/AI_App/aiChat/ai-chat.js
git diff --check
npm run build
```

- 관련 자동 검사 43/43 통과. 문법 검사·diff check·웹 빌드 통과. 빌드에는 기존 500kB 이상 chunk와 plugin timing 경고가 있다.
- Chrome headless / Windows, 테스트마다 동적 `http://127.0.0.1:<port>/index.html`. Marked/MathJax는 대상 vendor 자산 사용. 테스트 의존성 Playwright는 `PLAYWRIGHT_MODULE` 또는 기존 Codex runtime 경로로 선택한다.
- [checks.json](../../../artifacts/youtube-embed-20261209/checks.json): 원문 동일, 링크 아래 798×449 iframe, 반복 hydrate 중복 없음, 7가지 URL/코드/위조호스트/목록/표, main/miniPV, A4 페이지 경계 전체 카드 보존, 390/320px, 링크 삭제 후 카드 제거, print media 숨김 및 print/PDF/DOCX HTML 사본에 원문 링크 보존/카드0 확인.
- 준비된 인쇄 창 DOM fixture에 실제 A4Presentation.mount를 호출하여 카드0/원문 링크 보존을 확인했다. 외부 PV의 창 준비 검증을 대체하지 않는다.
- 공통 계약의 8개 수식을 실제 main과 miniPV에서 MathJax로 렌더링하고 오류0 확인. [main](../../../artifacts/youtube-embed-20261209/math-main.png), [miniPV](../../../artifacts/youtube-embed-20261209/math-minipv.png).
- [live-player.json](../../../artifacts/youtube-embed-20261209/live-player.json), [실제 재생 화면](../../../artifacts/youtube-embed-20261209/live-player.png): 첫 sandbox 실행은 DNS 실패. 네트워크 제한 밖 Chrome 재실행에서 예시 영상의 제목/채널 로드 및 클릭 후 `currentTime > 1 && !paused`를 확인했다. DOM fixture 성공과 실제 재생 성공은 구분한다. 최종 checks.json은 live=true 실행이며 live-player.json에 실제 재생 결과를 별도 기록한다.
- 인쇄용 외부 PV는 `readyState=loading`, head의 공통 MathRender script까지만 준비되어 body가 없어 실제 수식 확인 미완료. [진단](../../../artifacts/youtube-embed-20261209/pv-diagnostic.json)의 `mathPV=false`를 통과로 해석하지 않는다. 이 항목은 원본 가이드에도 기록된 제한이나 대상에서도 별도로 시도해 재확인했다.
- 실제 OS 인쇄/PDF 생성 파일·Word·종이·실기기 터치/200%/fullscreen 왕복은 미검증. 이번 변경은 DOCX 수식 변환이나 인쇄/PDF 엔진 개편이 아니다.

## 계약과 남은 한계

`MDPRO-MATH-RENDER-CONTRACT` M-01~M-13의 기존 공통 파이프라인/수식 보호/원본/큐/출력/캐시를 유지하며 수식 내부 DOM을 hydrate 대상에서 제외한다. M-09 실제 main/miniPV는 확인했지만 외부 PV는 미완료이다. 모든 표면 완전 준수를 주장하지 않는다.

`MDPRO-PRINT-PDF-CONTRACT` C-01/C-02/C-05/P-01: 보기 위젯만 사본에서 제외하고 원문 링크를 보존한다. C-03/04/06/07/08, P-02~04, D-01~08의 기존 출력 경로와 알려진 과대 객체 clipping·이미지 실패 제한은 해결했다고 주장하지 않는다. 출력 파일 검증 미완료이므로 전체 판정은 부분 준수이다. 기존 계약 파일과 AGENTS 연결은 양쪽 앱에 이미 있다.

임베드 금지·비공개·삭제·지역/연령/네트워크 제한은 재생을 보장하지 않는다. 최소200px 미만 셀 및 페이지보다 큰 단일 목록/표/카드의 완전 배치는 추가 검증 필요. 페이지보다 큰 카드 포함 블록은 글자로 잘라 플레이어를 파손하지 않으며 기존 페이지 overflow 한계가 남는다.

## 상대 앱 대응과 Tauri

Viewer 원본 `js/render/youtube-embed.js`, `css/youtube-embed.css`, `js/app.js`, `js/UI_PV/minipv.js`, `js/a4-pages.js`를 실제 읽었다. main/miniPV 함수명은 유사하지만 WebDAV에는 독립 문서 링크 binding, __mathEditDocument, Range 기반 paginateView가 있다. Viewer의 전체 app/A4 파일을 복사하면 안 된다. Viewer 쪽 신규 helper는 기존 소스에 존재하며 이번에 상대 런타임·문서 사본을 자동 수정하지 않았다.

빌드 대기 ID `MDPRO-20261209-YOUTUBE-EMBED`. Viewer 웹 소스에는 원본 기능이 존재하지만 frontend 준비/native/설치 검증은 별도 대기다. 다음 요청된 빌드에서 대상 `Docs/mdpro-development/TAURI_BUILD.md`를 읽고 helper/CSS, app/miniPV/A4/index/PWA 자산·query·dist 해시와 WebView Referer/오류153·대체 링크·실제 재생/fullscreen을 확인한다. WebDAV presentation 사본 제거 적응은 Viewer에 동일하게 필요한지 먼저 비교한다. 이번 요청은 웹 기능과 커밋/푸시이며 Tauri 빌드·설치·운영 배포는 실행하지 않는다.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/MDPRO/MDproViewer에서 AGENTS.md, Docs/editor/YOUTUBE_EMBED.md,
C:/CusorApps/WebDav-MD/webdav-md/docs/mdpro-development/changes/2026-12-09-youtube-embed.md,
대상의 수식·인쇄 계약과 TAURI_BUILD_QUEUE.md를 읽어라. 기존 YouTube 기능과 WebDAV의
출력 사본 제거·A4 페이지 경계 처리를 함수 단위로 비교하고 필요한 차이만 적응하라.
app/A4 전체 파일을 덮어쓰지 말고 원문/저장/기존 UI를 보존하라. main/miniPV/A4/외부 PV,
8개 계약 수식, 390/320px, 중복/삭제, 출력 링크 보존 및 실제 YouTube 클릭 재생을 검증하라.
특히 PV body 준비 미완료와 페이지보다 큰 카드 포함 목록/표를 확인하고 미검증을 분리해 기록하라.
문서·목록·Tauri 대기를 갱신하라. Tauri 빌드는 별도 요청 시에만 TAURI_BUILD.md에 따라 수행하라.
```

## 커밋 및 원격 병합 기록

기능 커밋 8d01144. 원격 main과 기존 로컬 커밋이 분기되어 양쪽을 보존해 병합했다. 원래 작업 폴더의 런처 EXE 파일 잠금 때문에 C:/Users/User/.codex/worktrees/youtube-embed/webdav-md의 codex/youtube-embed에서 병합했다. 충돌은 README/TAURI_BUILD_QUEUE 두 목록의 새 항목뿐이며 모두 보존했다. 병합 결과에서도 관련 43검사와 웹 빌드가 통과했다. 원래 폴더의 미커밋 작업은 커밋에 포함하지 않고 보존했다. 그 폴더의 main은 기능 커밋에 남고, 통합 결과를 origin/main에 푸시한다.
