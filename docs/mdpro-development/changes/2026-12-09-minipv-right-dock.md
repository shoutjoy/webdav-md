# miniPV 우측 분할 Dock·표 도구 이식

- 변경 ID: `MDPRO-20261209-MINIPV-RIGHT-DOCK`
- 기준: `C:/CusorApps/md-viewerVscode/md_viewer/Docs/editor/MINI_PV.md` 개정 1.3, 2026-12-09 현재 실제 JS/CSS 읽기 비교.
- 구현 대상: `C:/CusorApps/Webdav_md/webdav-md`, 이번 miniPV 커밋에 포함. Viewer 런타임/문서는 수정하지 않았다.
- 상태: WebDAV 구현·웹 빌드 완료. Viewer frontend/native/설치 앱·운영 배포는 미실행. 사용자 요청에 따라 miniPV 변경과 검증 증거를 커밋·푸시하며 정확한 커밋은 Git 이력을 참조한다.

## 요청과 완료 기준

편집 메뉴 miniPV의 기존 줌 ±/배율, ToC, ED, PV, 전체, 닫기를 유지하고 전체 앞에 Dock을 추가한다. Dock은 본문 우측 공간을 분할하며 팝업은 기존 좌표·크기로 복귀한다. 경계 드래그와 ←/→ 20px 조절, 전체→축소의 Dock 복귀, 왼쪽 사이드바 왕복, 닫기/보기 모드의 공간 해제를 제공한다. Dock 모드는 저장하지 않고 희망 폭만 `md_viewer_minipv_dock_width`로 저장한다(기본 480px, 실패 무시). 좁아진 화면의 실제 표시 폭으로 희망 폭을 덮지 않는다.

miniPV 팝업/우측 Dock/전체/왼쪽 사이드바에서 기존 HTML·TSV 표 복사와 CSV 다운로드를 재사용한다. 테마별 표 머리글 배경/글자색, 라이트 하단 버튼 검정 테두리·글자/아이콘과 포커스를 이식한다. 원본·undo·dirty·저장/NAS 경로를 바꾸지 않는다.

## 실제 구현과 순서

1. `mdpro/js/UI_PV/minipv.js`: `bindMiniPreviewElements`가 fetch/fallback 공통 DOM에 `btn-mini-preview-dock`을 한 번 삽입한다. `toggleMiniPreviewRightDock`는 기존 패널을 새 section으로 이동하고 분할 클래스를 붙인다. 별도 렌더 DOM을 생성하지 않는다.
2. `layoutMiniPreviewRightDock`: 다른 도구의 drop-zone padding을 뺀 실제 공간의 최대 55%로 제한하고 최소 140px 및 separator ARIA 범위를 갱신한다. `scheduleEditorAutoHeight`와 기존 스크롤 동기화를 호출한다. window resize/ResizeObserver로 화면·사이드바 폭 변화에 대응한다.
3. `undockMiniPreviewRight`: 포인터 캡처를 정리하고 WebDAV 소유 팝업 호스트인 body로 복귀시킨다. Viewer의 mini-preview-host 복귀를 그대로 복사하면 편집 viewport 스크롤에 패널이 끌려가므로 사용하지 않는다. `toggleMiniPreviewFullscreen`은 Dock 복귀 플래그로 전체 왕복을 처리한다. `applyMiniPreviewVisibility`/`toggleMiniPreviewSidebarDock`는 우측 슬롯을 해제한다.
4. `mdpro/css/style.css`: flex 분할·헤더 줄바꿈·내용 내부 스크롤·8방향 팝업 핸들의 Dock 한정 숨김. WebDAV 일반 편집기의 inline 56rem 고정 폭이 본문 왼쪽을 자르는 것을 실제 Chrome에서 확인해, Dock 중 `content-viewport:not(.a4-active) #editor-doc-wrap`만 100%로 재배치한다. A4와 기존 폭 설정/팝업의 다방향 리사이즈를 보존한다.
5. `mdpro/js/viewmode/table-csv.js`: 기존 단일 body 도구막대에 `tableRoot`를 추가해 main viewer 또는 표시 중 miniPV를 판정한다. 도구 위치·최대 폭/줄바꿈·z-index를 해당 영역에 맞추고 body의 클래스/자식 변화에서 닫힘·재렌더된 표를 무효화한다. 기존 merged grid/HTML·TSV/클립보드 fallback/downloadBlobFile은 재사용한다.
6. `mdpro/index.html`의 CSS/minipv/table-csv query `20261209-1`, PWA cache `20261209-youtube-minipv-right-dock-1` 갱신. 새 의존성 없음.

## 상대 앱 차이와 이식 상태

| Viewer 원본 | WebDAV 실제 대응 | 처리 |
| --- | --- | --- |
| minipv.js 우측 Dock·mini-preview-host | mdpro/js/UI_PV/minipv.js body 팝업 | 함수 단위 적응 이식 |
| 비율 중심 ED 동기화 | getMiniPreviewEditorScrollRoot/SyncContext·커서/ToC line sync·CodeMirror·iframe root | WebDAV 기존 함수 보존. 단순 비율 방식으로 교체하지 않음 |
| table-copy.js | js/viewmode/table-csv.js | 대상 소유 표 엔진 확장, 전체 파일 복사 없음 |
| 일반 문서 flex 폭 | WebDAV 고정 편집 폭 및 다른 Dock padding | 실제 가용 폭 계산·일반 편집기 재배치 |
| CSS/index/Apps/PWA | mdpro 이하 자산·루트 worker import | 대상 소유 캐시 유지 후 버전 갱신 |

Viewer 원본에서 이미 구현된 기능이며 이번에는 해당 앱을 다시 수정하지 않았다. ED OFF는 WebDAV의 기존 live render 중단 동작도 보존한다. HTML iframe 내부 표 도구 추가는 이번 범위 밖이며 iframe 스크롤 root 기존 코드는 유지한다.

## 검증과 제한

- `node --test tests/miniPreviewLayout.test.mjs tests/miniPreviewMermaid.test.mjs tests/markdownMathPlaceholders.test.mjs tests/markdownBold.test.mjs tests/docxMermaidExport.test.mjs`: 50/50 통과.
- `tests/miniPreviewDock.browser.cjs`: 실제 Chrome 앱 초기화·70개 제목 장문으로 좌우 분할/본문 재배치·키보드/포인터 폭·팝업 폭 복원·전체/사이드바 왕복·표 HTML/TSV 클립보드·CSV 실제 다운로드·ToC·ED OFF·PV→문서 25% 이동·실제 input 반영/복원·보기/닫기 슬롯 해제·320/390px 버튼 영역 확인. `artifacts/minipv-dock-20261209/`에 checks.json·desktop/dark 스크린샷·CSV 저장. 페이지 오류 0.
- `node tests/tableCsv.browser.cjs`: 기존 메인 표 클립보드/fallback·병합·CSV·모바일/다크/터치·실패/취소·인쇄 도구 숨김 회귀 통과.
- JS 구문 검사·`git diff --check`·`npm run build` 통과. Vite의 기존 500kB chunk 안내 존재.
- CDN Marked만 로컬 vendor UMD로 치환한 브라우저 검사이며 앱 런타임 코드는 실제 대상 코드다. 실제 NAS·휴대폰·설치 앱·배포 검증은 수행하지 않았다.
- 수식 파서·MathJax·공통 snapshot 렌더/토큰은 수정하지 않았다(M-01~13 기존 경로). 수식 자동 회귀와 실제 MathJax 화면 검증은 구분하며 이번에는 후자를 수행하지 않았다.
- 출력 코어 변경 없음. 우측 슬롯과 표 도구는 no-print이며 C/P/D 전체 준수를 새로 판정하지 않는다. 실제 Word/PDF/OS/종이 출력 미검증. 팝업의 기존 Escape/포커스 복귀·실제 터치/200% 조작도 추가 검증 필요.

## Tauri 반영 계획

이번 대상은 WebDAV 웹 자산이다. Viewer 원본은 이미 Dock/표 복사를 포함하지만 이번 작업은 Viewer frontend 준비·native/NSIS 빌드·설치 앱 검증을 실행하지 않았다. Viewer 빌드 요청 시 해당 저장소 `Docs/mdpro-development/TAURI_BUILD.md`와 대기 목록을 먼저 확인하고 실제 js/UI_PV/minipv.js, CSS, 표 복사 모듈, index/PWA 자산 포함을 별도로 검사한다. 대기 ID `MDPRO-20261209-MINIPV-RIGHT-DOCK`.

## 재명령 프롬프트

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 AGENTS.md, Docs/editor/MINI_PV.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-09-minipv-right-dock.md를 읽어줘. 현재 miniPV 우측 Dock/표 복사 원본과 WebDAV의 body 호스트·고정 편집 폭·CodeMirror/커서/ToC/iframe root 차이를 함수 단위로 비교하고 필요한 수정만 적용해줘. 전체 파일을 덮지 말고 70개 제목 장문 input, Dock 폭 키보드/드래그·전체/사이드바/팝업 왕복, ED OFF/PV 이동, 표 클립보드/CSV, 좁은 화면/테마와 원본 보존을 검증하고 문서/목록/Tauri 대기 상태를 갱신해줘. 별도 요청 없는 native 빌드·설치·배포·푸시는 실행하지 말고 미검증 상태를 구분해줘.
```

## 커밋·푸시 통합 확인

원격 main의 YouTube embed 및 Jena live view 변경 위에 이번 커밋을 재적용했다. 목록은 양쪽 항목을 모두 유지하고 minipv.js의 YouTube query와 Dock query를 함께 보존했으며, PWA cache를 통합 버전으로 갱신했다. 기존 EXE 삭제 변경은 커밋에서 제외하고 그대로 보존한다.

통합 후 miniPV/수식/DOCX/YouTube/Jena live view 자동 검사 55/55, Chrome miniPV Dock 회귀, 웹 빌드, diff 공백 검사를 다시 통과했다. Chrome 증거 파일도 통합 코드 기준으로 갱신했다.
