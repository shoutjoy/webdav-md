# YouTube 영상 접기·펼치기

- 변경 ID: `MDPRO-20261209-YOUTUBE-COLLAPSE`, 2026-12-09.
- 대상: `C:/CusorApps/WebDav-MD/webdav-md`. 선행 기능: [YouTube 임베드](2026-12-09-youtube-embed.md), 기능 커밋 `8d01144` / 원격 통합 `8f6abb3`.
- WebDAV 구현·Chrome main/miniPV/A4/모바일 검증·43회귀/웹 빌드 통과. MDproViewer 읽기 비교·미이식. Tauri frontend/native/설치 검증 미실행.

## 사용자 동작과 보존

플레이어 위에 기본 펼침 상태의 “영상 접기”를 표시한다. 누르면 영상 영역이 접히고 버튼은 “영상 펼치기”로 바뀐다. 원문 링크와 카드의 “YouTube에서 보기”는 항상 남는다. 마우스·터치·Enter/Space로 조작한다. 기존 재생 컨트롤·fullscreen·대체 링크·문서 편집/저장/undo는 유지한다.

접을 때 iframe src를 제거해 숨긴 영상의 소리가 계속 재생되지 않도록 한다. 다시 펼치면 검증된 원래 embed src로 새 플레이어를 만들므로 재생 위치는 URL의 시작 시점으로 돌아간다. 접힘 상태는 보기 표면(root)별·영상 URL/시작시간별 메모리에 유지해 지연 재렌더로 갑자기 펼쳐지지 않는다. 같은 표면의 동일 URL/시작시간은 다음 재렌더부터 같은 상태를 사용한다. 새로고침하면 기본 펼침이며 Markdown/DB/localStorage에 저장하지 않는다.

## 구현과 앱별 적응

- `mdpro/js/render/youtube-embed.js` `createCard(doc, video, states)`: 기존 카드 내부에 native details/summary를 추가한다. 원래 iframe과 대체 링크를 유지하며 toggle 이벤트가 iframe src 제거/복원을 수행한다. 분리된 옛 DOM 이벤트는 `isConnected`로 무시한다.
- 같은 파일 `hydrate`: WeakMap(root → Map(embed src → open))으로 재렌더 시 상태를 복원한다. 기존 링크 중복 방지 WeakMap과 독립이다. 원래 A4 카드 이동·카드 전체 출력 제거 경로를 그대로 쓴다.
- `mdpro/css/youtube-embed.css`: iframe 선택자를 내부 details 구조에 맞추고 summary 44px·포커스 윤곽·접기/펼치기 문구 전환을 추가한다. 새 display:none은 서로 배타적인 두 상태 라벨에만 적용한다. 영상 자체 숨김은 사용자가 요청한 native 접기 동작이다. 원문 링크와 대체 링크는 가리지 않는다.
- `mdpro/index.html`, `mdpro/Apps/PWA/service-worker.js`: helper/CSS query `20261209-2`, PWA cache `20261209-youtube-collapse-2`.
- `tests/youtubeEmbed.browser.cjs`: main 클릭·Enter·강제 재렌더, miniPV 클릭·Space, 390/320px 접기·재확장·원문/대체 링크·iframe src 제거/복원과 기존 A4/출력/수식 검증. 출력 증거를 별도 `artifacts/youtube-collapse-20261209/`에 저장해 기존 실제 재생 증거를 덮지 않는다.

상대 Viewer의 `js/render/youtube-embed.js`를 실제 읽어 기존 iframe+caption 구조 및 접기 미구현을 확인했다. 상대 helper/CSS와 WebDAV 후처리/A4 구조는 독립이므로 전체 app/A4 파일을 덮어쓰지 않는다. Viewer로 옮길 때 helper의 상태/카드 생성 부분과 CSS를 선택 적응하고, 상대 캐시·실제 A4 이동/재렌더에서 toggle 이벤트가 남는지 확인해야 한다.

## 검증

```powershell
node --check mdpro/js/render/youtube-embed.js
node --test tests/youtubeEmbed.test.cjs tests/mathRenderContract.test.mjs tests/markdownMathPlaceholders.test.mjs tests/markdownBold.test.mjs tests/printPdfLayout.test.mjs tests/printMathFit.test.mjs tests/pdfMathPreservation.test.mjs tests/pdfMermaidExport.test.mjs tests/pdfImageResize.test.mjs
node tests/youtubeEmbed.browser.cjs
$env:YOUTUBE_LIVE='1'; node tests/youtubeEmbed.browser.cjs
git diff --check
npm run build
```

43검사 통과. Chrome main/miniPV/390/320px·Enter/Space·iframe unload/reopen·강제 렌더 상태 유지·원문 보존·A4 페이지 경계·준비된 A4 print mount 사본·출력 링크 보존 확인. [checks.json](../../../artifacts/youtube-collapse-20261209/checks.json), [접힌 메인](../../../artifacts/youtube-collapse-20261209/collapsed-main.png), [모바일](../../../artifacts/youtube-collapse-20261209/collapsed-mobile-320.png) 참고. 최종 별도 작업트리의 live=true 실행에서 실제 영상 재생 후 접기·unload·재확장을 확인했고 live-player.json의 playback=true로 기록했다. 최신 원격 miniPV Dock 변경도 보존해 같은 실행에서 검사했다. 외부 서비스의 모든 영상 재생을 보장하지 않는다.

기존 MathRender 파이프라인·수식 DOM·출력 변환은 변경하지 않았다(M-01~M-13 유지). 실제 main/miniPV 8수식 오류0. 외부 인쇄용 PV는 기존과 같이 body 준비 미완료이며 mathPV=false로 남는다. 실제 Word/OS 인쇄/PDF 파일/종이/설치 앱/fullscreen 왕복은 미검증이다. 출력 계약 C/P/D 전체 준수나 기존 과대 객체/이미지 실패 문제 해결을 주장하지 않는다. 카드만 제거하고 링크를 남기는 기존 C-01/C-02/C-05/P-01 경로를 보존한다.

## Tauri 및 재명령 프롬프트

빌드 대기 ID `MDPRO-20261209-YOUTUBE-COLLAPSE`. Viewer에는 이 후속 기능 미이식이며 다음 요청된 Tauri 빌드 전 웹 이식/실제 WebView 접기·음성 중단·재생 재개/자산 query 검증이 필요하다. `Docs/mdpro-development/TAURI_BUILD.md`를 먼저 따른다. 이번에 Tauri/설치/배포를 수행하지 않았다.

```text
C:/CusorApps/MDPRO/MDproViewer에서 AGENTS.md, Docs/editor/YOUTUBE_EMBED.md와
C:/CusorApps/WebDav-MD/webdav-md/docs/mdpro-development/changes/2026-12-09-youtube-collapse.md를 읽어라.
기존 YouTube helper/CSS/출력 제거 구조를 비교하고 details/summary 영상 접기·펼치기,
접을 때 iframe unload, 다시 펼칠 때 원래 시작시간 복원, root별 재렌더 상태 유지 기능만 적응하라.
원문·저장·기존 컨트롤을 보존하고 main/miniPV/A4/320px/Enter/Space/실제 재생·음성 중단,
출력 링크 보존과 수식 회귀를 검증하라. 전체 파일 덮어쓰기를 하지 말고 문서·목록·Tauri 대기를 갱신하라.
Tauri 빌드는 별도 요청 시에만 대상 TAURI_BUILD.md를 따라 수행하라. 미검증을 구분해 보고하라.
```
