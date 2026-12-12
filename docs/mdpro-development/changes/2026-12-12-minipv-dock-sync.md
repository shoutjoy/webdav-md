# Dock miniPV 편집기 동기화 복구

- 변경 ID: `MDPRO-20261212-MINIPV-DOCK-SYNC`
- 원본/작업 대상: `C:/CusorApps/Webdav_md/webdav-md`, 2026-12-12 동기화 수정 커밋에 포함.
- 비교 대상: `C:/CusorApps/md-viewerVscode/md_viewer/js/UI_PV/minipv.js` 실제 읽기 비교. 상대 런타임/문서 미수정.
- 상태: WebDAV 구현·실제 Chrome 회귀·자동 검사·웹 빌드 완료. 사용자 요청에 따라 커밋·푸시하며 정확한 커밋은 Git 이력을 참조한다. 운영 배포·Viewer frontend/native/설치 검증 미실행.

## 원인과 완료 기준

ED가 켜져 있어도 스크롤 동기화 함수가 언제나 selectionStart/CodeMirror 선택 커서를 먼저 사용했다. 커서를 맨 위에 둔 채 장문 편집 viewport를 60%로 스크롤하면 miniPV는 0%에 고정됐다. Dock 생성/렌더 문제가 아니라 스크롤과 커서 이동을 구분하지 못하는 공통 miniPV 동기화 문제다. 기존 Dock 검사는 주로 레이아웃/수동 PV 이동을 검사했으며 이 경로를 놓쳤다.

ED ON은 편집기 스크롤을 따라가고, 실제 커서 이동/입력은 기존 소스 줄 동기화를 유지한다. ED OFF는 자동 위치 이동과 기존 live render 중단 설정을 유지한다. PV는 ED 상태와 무관한 명시적 일회 이동이고 ToC에서는 기존처럼 ED/PV가 비활성이다. Markdown·undo·저장·표/수식·Dock 레이아웃/폭 저장을 변경하지 않는다.

## 구현과 호출 순서

- `mdpro/js/UI_PV/minipv.js`: `miniPreviewSyncFollowsScroll`은 마지막 탐색 원인을 메모리에 보관한다. 영구 설정/저장 키를 추가하지 않는다.
- 실제 편집 스크롤 root의 capture scroll → `scheduleMiniPreviewScrollSync(0, 'scroll')`: 오래된 줄 대기/토큰을 해제하고 스크롤 기준으로 전환한다. ED OFF에서도 탐색 기준만 기억하고 위치는 움직이지 않는다.
- `syncMiniPreviewScrollToEditor`: 스크롤 기준이면 기존 `getMiniPreviewEditorScrollRoot`/`getMiniPreviewScrollRoot`의 실제 스크롤 가능 거리 비율을 사용한다. 커서 기준일 때만 기존 CodeMirror/textarea 줄 및 ToC 경로를 사용한다. 렌더 후/ResizeObserver/전체화면 왕복에도 마지막 기준이 보존된다.
- selectionchange: 선택 anchor/head 또는 selectionStart/End가 실제로 바뀐 경우만 커서 기준으로 전환한다. 같은 선택의 반복 이벤트가 스크롤 기준을 덮지 않는다. 실제 editor/CM 영역 input도 커서 기준을 요청한다.
- `applyMiniPreviewLineSync`: ED OFF 또는 스크롤 기준에서는 대기 줄/과거 활성 목차가 현재 위치를 덮지 않는다. `syncMiniPreviewToLine`에도 ED 상태 가드를 적용한다. ED ON의 명시적인 목차/줄 이동은 기존대로 커서 기준을 설정한다.
- ED/PV 버튼 문구·역할·기본값·localStorage 키 및 공통 렌더 snapshot/MathJax/Mermaid/토큰 처리는 보존한다. 자동 동기화는 스크롤 비율이므로 문장별 픽셀 정합을 보장하는 소스맵 방식은 아니다.
- `mdpro/index.html`: minipv.js `sync=20261212-1` 추가, 기존 Dock/YouTube query 보존. `mdpro/Apps/PWA/service-worker.js`: cache `20261212-webdav-save-minipv-sync-1`.

## 상대 앱 대응표와 재이식

| WebDAV | Viewer 실제 소스 | 차이 및 적용 상태 |
| --- | --- | --- |
| CodeMirror/viewport/textarea scroll root | getMiniPreviewEditorScrollHost | Viewer는 viewport가 실제 넘치는지 판정하며 단순 비율을 우선한다. 이번 커서 우선 재현 경로와 다름 |
| caret/ToC 줄 동기화와 scroll 의도 구분 | syncMiniPreviewScrollToEditor | Viewer의 비율 함수로 전체 교체하면 WebDAV 독자 줄 동기화가 사라지므로 함수 단위 수정 |
| miniPV ED OFF 시 render 중단 | Viewer ED toggle 기존 스크롤만 관리 | 기존 앱별 정책 유지. Viewer 이번 미수정 |

이번 수정은 WebDAV 공통 miniPV 경로에 적용하므로 우측 Dock 외 팝업/왼쪽 사이드바/전체화면 복귀에도 동일하다. HTML iframe 스크롤 root 선택 코드는 보존했으나 iframe 내부 실문서/CodeMirror 실제 활성 모드는 이번 Chrome 검사 대상이 아니다.

## 회귀와 증거

- `node tests/miniPreviewSync.browser.cjs`: 수정 전 동일 테스트가 실패(편집기 0.6000089, miniPV 0). `artifacts/minipv-sync-20261212/before.json` 참조.
- 수정 후 실제 Chrome 앱·로컬 vendor Marked(CDN URL만 대체)·80개 제목/장문: 편집기 0.6000089 → miniPV 0.6000123. 고정 커서/스크롤, 지연 렌더·Dock 폭 재계산, 실제 커서 이동 후 80% 스크롤, 중복 selectionchange, ED OFF의 스크롤/줄 이동/live input 차단, ON 재개/최신 내용 반영, ED ON/OFF 각각 PV 25% 이동과 반동 없음, ToC 버튼 제한, 팝업/사이드바/전체 왕복, 원문 불변·페이지 오류 0을 확인했다. after.json/스크린샷은 같은 폴더에 저장했다.
- `node --test tests/miniPreviewLayout.test.mjs tests/miniPreviewMermaid.test.mjs tests/markdownMathPlaceholders.test.mjs tests/markdownBold.test.mjs tests/docxMermaidExport.test.mjs`: 50/50 통과.
- `node --check mdpro/js/UI_PV/minipv.js`, `git diff --check`, `npm run build` 통과. 기존 Vite 500kB chunk 안내는 존재한다.
- 자동 수식/DOCX 회귀와 실제 MathJax/Word/인쇄 검증은 구분한다. 이번에는 스크롤만 변경했고 렌더·수식·출력 코어를 변경하지 않았다. 실제 NAS·휴대폰·A4 모드/CodeMirror·iframe·Word/PDF·설치 앱·운영 배포는 미검증이다.

## Tauri와 완료 상태

Viewer 원본 미수정이므로 이번 수정으로 Viewer/Tauri가 자동 갱신되는 것은 아니다. 추후 필요성을 판단해 함수 단위 이식 후 대상 웹 검증·frontend 준비·native 빌드·설치 검증을 별도로 진행한다. 자산 범위는 대상 minipv.js/index/PWA이며 Tauri/dist 포함은 빌드 요청 시 대상 `Docs/mdpro-development/TAURI_BUILD.md` 절차로 확인한다. 대기 목록 ID는 `MDPRO-20261212-MINIPV-DOCK-SYNC`.

## 재명령 프롬프트

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-12-minipv-dock-sync.md를 읽어줘. 현재 miniPV의 scroll root·커서/ToC 경로와 ED/PV 설정을 비교하고, 커서가 고정된 상태의 편집기 휠/스크롤이 Dock miniPV에 반영되는지 먼저 재현해줘. 필요한 경우만 마지막 탐색 원인을 유지하는 방식을 함수 단위로 적응하되 원본·undo·동기화 기본값·표/수식·독자 렌더 경로를 보존해줘. ED OFF/ON 재개·커서 이동 뒤 스크롤·PV 일회 이동·지연 렌더·전체/팝업/사이드바 왕복을 실제 브라우저로 검증하고 문서/목록/Tauri 대기 상태를 기록해줘. 별도 요청 없는 Tauri 빌드·배포·커밋/푸시는 실행하지 말아줘.
```

## 원격 main 통합

2026-12-12 커밋·푸시 요청에 따라 원격 main의 받아적기/글자수세기/Jena/YouTube 변경을 유지하는 별도 복제본에서 동기화 수정만 적용했다. 원래 작업 폴더의 다른 미커밋 수정은 보존한다. PWA 캐시는 통합 버전으로 갱신했다.

통합 복제본에서도 miniPV/수식/DOCX 자동 검사 50개와 실제 Chrome 동기화 회귀를 다시 통과했다. 최초 빌드는 복제본 의존성 부재로 실패했으며 기존 node_modules 연결 후 웹 빌드가 통과했다. 생성된 별도 TTS 자산은 이번 동기화 커밋에서 제외한다.

최종 푸시 직전 추가된 원격 WebDAV 저장 수정도 보존해 재적용하고 캐시를 함께 갱신했다.
