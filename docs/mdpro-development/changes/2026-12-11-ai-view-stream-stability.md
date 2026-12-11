# 2026-12-11 보기 모드 AI 작성 중 화면 흔들림 방지

- ID: `MDPRO-20261211-AI-VIEW-STREAM-STABILITY`
- 원본: `C:\CusorApps\WebDav-MD\webdav-md`, 이번 수정 미커밋. 확인일 2026-12-11.
- 대상: `C:\CusorApps\MDPRO\MDproViewer`, 읽기 비교만. 상대 웹 이식/실제 웹 검증/frontend/native/설치 앱 검증 대기.
- 상태: WebDAV 구현·자동/브라우저 검증·웹 빌드. 커밋·배포·Tauri 빌드 요청 없음.

## 요청과 원인

보기 모드에서 AI 본문이 생성될 때 문서 위치가 위아래로 흔들렸다. 기존 scheduleRealtimeDocViewRender는 삽입점이 문서 끝이면 매 렌더 완료 후 scrollTop을 끝으로 강제 이동했다. 읽고 있는 위치와 사용자 스크롤 의도를 반영하지 않았다. 또한 공통 Markdown/MathJax 렌더 중 long-sheet 자동 높이 맞춤이 같은 viewer의 min-height를 다시 줄이며, 스크롤 범위가 일시 축소되었다.

실제 브라우저에서 끝 따라가기 위치가 4018→4010→4018처럼 8px 역행하는 것을 재현했다. 초기 fixture의 모드 전환 후 지연 위치 복원은 스트리밍 자체와 구분하여 모드 전환 렌더/6개 프레임이 완료된 뒤 측정했다. 사용자 읽기 위치가 850px일 때 무조건 문서 끝으로 끌려가는 문제도 방지한다.

## 구현

### app.js

- `holdRealtimeViewViewport(followEnd)` 추가. 렌더 직전 scrollTop/scrollLeft·문서 키·스타일을 저장한다. 문서 끝 48px 이내를 보고 있을 때만 끝 따라가기를 허용한다. 위쪽을 읽는 중이면 기존 위치를 복원한다.
- 렌더 동안 해당 scroll target에 `overflow-anchor:none`, `scroll-behavior:auto`를 임시 적용하여 브라우저 앵커 이동과 smooth scroll 경합을 막는다. 기존 inline 값과 priority는 종료 시 복원한다.
- viewer의 현재 CSS 높이를 임시 min-height로 예약하고 `__mdRealtimeViewHeightLock`을 걸어 렌더 도중 높이가 줄어 scrollTop이 clamp되는 것을 막는다. 수식 공통 렌더 완료와 2개 paint frame 후 예약 높이를 해제하고 최종 스크롤 위치를 한 번 정한다.
- 렌더 중 wheel/touchstart/pointerdown/keydown이 있으면 사용자가 선택한 위치를 건드리지 않는다. 그 사이 다른 문서로 바뀌면 이전 위치를 새 문서에 적용하지 않는다. 임시 이벤트·스타일·height lock은 finally로 해제한다.
- `scheduleRealtimeDocViewRender`는 기존 직렬화/80ms 병합/공통 renderMarkdown을 유지하고 각 렌더를 위 guard로 감싼다.
- `applyRealtimeDocText`는 보기 모드에서 숨은 편집 textarea를 끝으로 스크롤하지 않는다. 편집 모드의 커서 따라가기와 선택/원문 변경 방어는 보존한다.

```js
const releaseViewport = holdRealtimeViewViewport(aiChatDocumentViewFollowEnd);
try {
  await renderMarkdown();
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
} finally { releaseViewport(); }
```

### a4-pages.js

`fitLongViewerToContent` 및 `fitLongDocumentToContent`는 보기 렌더 높이 lock 중 해당 viewer를 다시 측정·축소하지 않는다. lock이 해제되면 원래 높이 맞춤이 재개된다. 전자는 원래 orientation이 있으면 return하는 연속 문서 helper이며, 페이지 분할/용지/표·수식 내보내기 로직을 변경하지 않는다. 기존 A4·long-sheet 설정/컨트롤/resize 핸들은 삭제·숨김 없이 보존한다.

캐시: index의 app 쿼리 `stableLiveView=20261211-1`, a4-pages.js `20261211-stable-live-view-1`, PWA `20261211-stable-live-view-1`. 공통 MathRender/MathJax 파서·전처리·PV·인쇄/PDF/DOCX 경로는 변경하지 않는다. 새 라이브러리 없음.

## 검증

- `node --test tests/aiRealtimeDocStreaming.test.mjs tests/aiImportedSelection.test.mjs tests/a4Pages.test.mjs tests/aiJenaUiContract.test.mjs`: 70/70 통과. 위치 고정·끝 따라가기·수동 스크롤·문서 전환·스타일/이벤트 정리·높이 맞춤 재개를 검증한다. 기존 헤더 7개·Alt+4 UI 계약 29개 포함.
- `node tests/aiRealtimeViewStable.browser.cjs`: 실제 앱 Chrome desktop1440/mobile390 × 읽기 위치 유지/끝 따라가기/생성 중 수동 스크롤, 총 6조건. 65문단·실제 공통 수식7개가 있는 문서에 16번 본문을 추가하고 매 animation frame에서 scrollTop/문서 높이/읽는 문단 좌표를 수집했다.
- 읽기 위치 및 기준 문단 이동 1px 이하, 끝 따라가기 역행 1px 이하, 사용자가 스크롤한 후 500px 위치 유지, 본문 끝/수식 개수·임시 스타일 복원 확인. 증거 `artifacts/jena-view-stable-20261211/`의 PNG/results.json.
- `.tmp/jenaViewMath.browser.cjs`는 기존 rMembersMath.browser.cjs의 동일 회귀 문서와 브라우저 경로를 사용하고 결과 경로만 별도 지정했다. 실제 MathJax main/PV 각 8개, 통계 별표/이중 이스케이프/정렬/분수·R 달러/굵게/일반 괄호/원문 보존 통과. 결과 `artifacts/jena-view-stable-20261211/math/`. 기존 추적 증거 파일을 덮어쓰지 않았다.
- `node --check` app/a4-pages/AIChat, `git diff --check`, `npm run build` 통과. 기존 bundle chunk 크기 경고 유지.
- 처음에는 scroll guard만 적용하여 높이 자동 맞춤의 8px 역행이 남아 브라우저 검사가 실패했다. height lock을 두 helper에 연결한 뒤 재검증했다. 성공한 syntax/build만으로 화면 검증을 대체하지 않았다.
- 실제 공급자 생성은 모의 청크로 대체했다. 실기기/사용자 운영 서버·Tauri 설치 앱·실제 프린터/PDF·Word 출력은 미검증이며 전체 출력 계약 준수를 주장하지 않는다. 늦게 로드되는 새 이미지나 사용자 레이아웃 변경의 정상 재배치는 별도이다.

## 상대 앱 대응과 이식 순서

| WebDAV | Viewer 실제 확인 | 적응/대기 |
| --- | --- | --- |
| scheduleRealtimeDocViewRender(caret) | app.js의 scheduleAIChatDocumentViewRender(session) | Viewer는 session.end로 끝 여부를 판정한다. 독립 함수와 세션 구조를 유지하며 viewport guard 연결 필요 |
| holdRealtimeViewViewport | 같은 helper 미확인, 기존 getActiveScrollTarget 경로 | 실제 scroll owner·문서 키·스타일 복원 함수와 이벤트 cleanup을 적응 |
| a4-pages.js long-sheet 높이 맞춤 | 대응 파일에서 동일 helper 이름 미발견 | Viewer 고유 자동 높이/ResizeObserver 경로를 재조사하여 렌더 중 재측정 guard만 적용 |

대상 소스는 읽기 비교만 했고 수정하지 않았다. 전체 app/a4-pages 파일을 복사하지 않는다. M-01~M-13과 C/P/D 계약을 유지하고 대상의 실제 main/PV 수식·보기/편집 전환·사용자 스크롤을 따로 검증한다.

## Tauri 계획

대기 ID `MDPRO-20261211-AI-VIEW-STREAM-STABILITY`. Viewer 웹 이식·웹 검증·frontend 자산 준비·native 빌드·설치 앱 검증 대기. 이식 후 대상 loader/cache와 Tauri frontend에 새 코드가 포함됐는지 확인한다. 빌드 요청이 없으므로 실행하지 않았다. 향후 요청 시 대상 `Docs/mdpro-development/TAURI_BUILD.md` 절차를 따른다.

## 재명령 프롬프트

```text
C:\CusorApps\MDPRO\MDproViewer에서 AGENTS.md와 WebDAV의 docs/mdpro-development/changes/2026-12-11-ai-view-stream-stability.md, 수식/인쇄 계약을 읽어줘. Viewer의 scheduleAIChatDocumentViewRender(session), scroll owner와 자동 높이 맞춤을 비교하여 보기 모드 AI 작성 중 흔들림을 방지해줘. 끝을 보고 있을 때만 따라가고 위쪽 읽기·수동 스크롤은 유지하며, 렌더 동안 높이 축소/브라우저 앵커/smooth scroll 경합을 막고 finally로 원래 스타일·이벤트를 복원해줘. 공통 Markdown/MathJax·PV·기존 UI 컨트롤과 편집 모드 동작을 유지하고 전체 파일을 덮어쓰지 마. PC/모바일 프레임별 위치와 실제 main/PV 수식을 검증하고 개발 문서·목록·Tauri 대기를 갱신해줘. 이번에는 커밋·배포·Tauri 빌드하지 마.
```
