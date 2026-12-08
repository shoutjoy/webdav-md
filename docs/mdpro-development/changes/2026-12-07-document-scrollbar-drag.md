# 2026-12-07 문서 스크롤바 마우스 드래그

- 변경 ID: MDPRO-20261207-DOCUMENT-SCROLLBAR
- 원본: `C:\CusorApps\Webdav_md\webdav-md` / 대상: `C:\CusorApps\md-viewerVscode\md_viewer`
- 작성·확인: 2026-12-07, 미커밋. 다른 기존 수정은 보존.
- 상태: WebDAV 구현, 로컬 Chrome 검증 및 웹 빌드. Viewer 읽기 비교만, 웹 이식·frontend 준비·native 빌드·설치 앱·운영 배포 미실행.

## 요청과 완료 기준

오른쪽 문서 스크롤 손잡이를 잡아 위아래로 이동한다. 좁은 스크롤 영역 밖으로 커서를 옮겨도 버튼을 놓기 전까지 드래그를 유지한다. 문서 원문, 휠 이동, 맨위·맨아래 버튼, 편집·보기 전환, A4 문서를 보존한다. 짧은 문서는 손잡이를 숨긴다.

## 실제 구현

- 신규 `mdpro/js/document-scrollbar.js`: `#drop-zone`에 `#document-scrollbar`와 `#document-scrollbar-thumb` 생성. `getActive()`가 실제 표시 중인 `#content-viewport` 또는 `#viewer-container`를 선택하고, 필요한 경우 textarea 자체 스크롤을 사용한다.
- `metrics()`는 문서 스크롤 범위와 트랙 길이에서 손잡이 크기(최소 40px)와 이동 범위를 계산한다. `update()`는 원래 scrollTop에서 손잡이를 갱신하고 `aria-controls`/`aria-valuenow`/최댓값을 연결한다.
- pointerdown에서 시작 위치와 scrollTop을 기록하고 `rail.setPointerCapture(event.pointerId)`를 호출한다. pointermove는 `startTop + deltaY / travel * range`를 범위 내에서 적용한다. pointerup/cancel/lostcapture/창 blur에서 해제한다. 트랙 클릭은 클릭 위치로 이동한다.
- 키보드 ↑↓/PageUp/PageDown/Home/End, 트랙 위 wheel을 지원한다. ctrl/meta/alt/shift wheel은 가로 이동·확대 기본 동작을 위해 가로채지 않는다.
- scroll/input/MutationObserver/ResizeObserver를 requestAnimationFrame으로 합쳐 문서 길이·크기·보기 전환을 동기화한다. 관리용 class는 실제 변경할 때만 기록해 observer 반복을 피한다.
- 신규 `mdpro/css/document-scrollbar.css`: 폭 16px 트랙과 드래그 손잡이, light/dark/focus/grab 상태. 해당 스크롤러의 Chromium 세로 native scrollbar 폭만 0으로 하며 가로 스크롤 동작은 유지한다. 숨김은 범위가 없는 신규 rail 및 인쇄에만 적용한다. 기존 이동 버튼은 8px 안쪽으로 띄운다.
- 모바일에서는 기존 MobileUI의 하단 dock/zoom/safe-area 변수만큼 rail 아래쪽을 비워, 문서 끝에서도 손잡이가 하단 메뉴에 가리지 않도록 한다. rail 자체도 ResizeObserver로 관찰한다.
- `mdpro/index.html`에 독립 CSS/JS `?v=20261207-1` 연결. PWA 캐시 버전 갱신(최종 공존 값 `20261207-multi-source-scrollbar-2`), CORE_ASSETS에 신규 자산 등록. 외부 의존성 추가 없음. 렌더링/수식/저장/내보내기 파이프라인 변경 없음. 동시에 존재하는 Mermaid 수정·캐시 연결은 보존했다.

## 상대 앱 대응표와 이식 순서

| WebDAV | Viewer에서 읽기 확인한 대응 | 차이와 선행 조건 | 상태 |
| --- | --- | --- | --- |
| `mdpro/js/document-scrollbar.js`, `#content-viewport` | `css/style.css`의 `#content-viewport.viewer-edit-active` 및 textarea overflow 규칙 | Viewer도 바깥 viewport 스크롤 사용. 실제 모드 전환과 DOM 가시성을 확인해 getActive를 적용 | 미이식 |
| `mdpro/css/a4-pages.css`의 a4-active/long-document-active | `css/a4-pages.css`의 `#a4-page-editor`, a4-source-mode | Viewer는 별도의 A4 편집 스크롤러가 있어 그대로 복사하면 안 됨. 활성 A4 컨테이너 추가 필요 | 미이식 |
| 신규 CSS/JS, index/PWA 캐시 | 대상 index/웹 자산·Tauri 배포 자산 | 전체 파일 덮어쓰기 금지. Viewer의 빌드/브리지/캐시 유지 | 미이식 |

대상 런타임·문서 사본은 수정하지 않았다. WebDAV Chrome 결과를 Viewer 검증으로 대체하지 않는다.

## 회귀 예제와 검증

- `tests/documentScrollbar.browser.cjs`: 실제 로컬 Vite와 headless Chrome, 150개 문단, 1440×1000 및 390×900. 긴 문서/A4의 편집·보기, 모바일 폭의 긴 문서 편집·보기에서 손잡이 직접 클릭 후 트랙 밖 드래그로 scrollTop 증가·감소 확인. 키보드 Home/End, 트랙 위 휠, 데스크톱 기존 맨아래 클릭, 원문 불변, 드래그 해제, 짧은 문서 숨김 검사. 손잡이가 하단 메뉴 위에 있고 hit-test가 가능한지도 검사한다.
- 스크린샷: `artifacts/document-scrollbar-20261207/{edit,view,a4-edit,a4-view,mobile-edit,mobile-view}.png`. 모바일은 실제 터치 기기가 아닌 Chrome 좁은 화면에서 마우스로 검사했다. MobileUI는 원래 맨위/맨아래 버튼을 숨기므로 해당 클릭 검사는 데스크톱에서만 수행한다.
- 최초 native 위치 드래그 검사에서 edit/view의 scrollTop=0을 관찰했으나, headless native scrollbar 한계와 사용자 환경의 OS 원인을 분리 진단한 것은 아니다. native 상호작용 대신 직접 pointer capture를 제공해 동작을 보장한다.
- 초기 검사에서는 앱 초기화와 개발 서버 재로드에 의한 원문 초기화, 기존 smooth scroll 대기 및 모바일에서 원래 숨김인 버튼 클릭 때문에 실패했다. 앱 초기화 완료 대기, 테스트에서 serviceWorkers 차단 및 Vite HMR 비활성화(스크린샷/동시 파일 수정에 의한 재로드 방지), smooth 완료 대기, 모바일 기존 정책 반영 후 재검증했다. PWA 실제 업데이트/오프라인, Firefox, 실물 휴대폰은 미검증.
- 최종 `node tests/documentScrollbar.browser.cjs`: 종료 0, 6개 화면의 드래그·키보드·휠·원문 보존 및 짧은 문서 숨김 통과. 데스크톱 4개 화면에서 맨아래 실제 클릭 통과. 모든 화면에서 손잡이 hit-test와 하단 메뉴 위 표시 검사 통과. 최종 모바일 스크린샷도 육안 확인했다.
- `node --check mdpro/js/document-scrollbar.js`, `git diff --check`, `npm run build`: 모두 종료 0. 웹 빌드는 기존 번들 크기 경고만 존재.

## Tauri 반영 계획

`TAURI_BUILD_QUEUE.md`의 같은 ID 참조. Viewer 웹 이식 후 신규 JS/CSS 및 index 연결을 frontend 자산에 포함하고, 대상 `Docs/mdpro-development/TAURI_BUILD.md`에 따라 dist에 포함됐는지 확인한다. 설치 앱에서 실제 마우스 드래그·모드 전환·A4·가로 스크롤을 확인한다. 이번 요청은 WebDAV 수정이며 Tauri 빌드는 요청되지 않았다.

## 다른 앱에서 다시 실행할 명령

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 작업해줘. AGENTS.md와
C:\CusorApps\Webdav_md\webdav-md\docs\mdpro-development\changes\2026-12-07-document-scrollbar-drag.md를 읽고
문서 세로 스크롤바의 pointer capture 드래그를 이식해줘. Viewer의 별도 #a4-page-editor와
실제 활성 스크롤러를 먼저 확인하고 getActive를 맞춰줘. 전체 파일을 덮어쓰지 말고 긴 문서/A4의
편집·보기, 트랙 밖 드래그, 키보드·휠·기존 이동 버튼, 원문 보존, 짧은 문서 숨김과 가로 스크롤을
검증해줘. 이식 문서·목록·Tauri 대기 상태를 갱신하고 이번에는 Tauri 빌드는 하지 마.
```
