# 2026-12-07 AI Jena 사용 시 Share 좌측 상단 배치

- 변경 ID: MDPRO-20261207-SHARE-JENA-POSITION
- 원본: C:\CusorApps\Webdav_md\webdav-md / 대상: C:\CusorApps\md-viewerVscode\md_viewer
- 작성·확인: 2026-12-07, 미커밋. 이 문서는 원본 저장소에만 작성.
- 상태: WebDAV 구현·Chrome 격리 화면 검증·웹 빌드 완료. Viewer 수정·웹 검증·frontend 준비·native 빌드·설치 검증·배포 미실행.

## 요청과 완료 기준

Share 버튼으로 메뉴를 열 때 AI Jena 패널이 열려 있으면 좌측 상단(left 16px, top 100px)에 표시한다. AI 생성 중 여부 대신 패널 표시 상태를 사용한다. 닫혀 있거나 AIChat API가 없으면 기존 우측 배치를 유지한다. 매번 열 때 상태를 다시 판단한다. 공유 대상 버튼, Close, 복사 및 마우스/터치 이동 동작과 저장 설정은 보존한다. 메뉴가 이미 열린 뒤 Jena를 열고 닫는 동작에 대한 자동 재배치는 이번 범위에 포함하지 않는다.

## 실제 구현

`mdpro/ShareSites/Share/share.js`의 기존 공개 함수 `moveShareLinksModalToRightSide()`를 유지하고 내부 위치 분기를 추가했다. `renderShareLinksMenu()`가 메뉴 표시 후 requestAnimationFrame에서 너비를 최적화한 다음 호출한다.

```js
const jenaOpen = !!(window.AIChat && typeof window.AIChat.isOpen === 'function' && window.AIChat.isOpen());
panel.style.left = (jenaOpen ? 16 : Math.max(8, window.innerWidth - Math.min(panel.offsetWidth || 270, 280) - rightMargin)) + 'px';
```

기존 transform 해제와 top 100px은 그대로 둔다. 새 의존성이나 영구 설정은 없다. `mdpro/index.html`의 share.js 버전과 `mdpro/Apps/PWA/service-worker.js`의 CACHE_VERSION을 `20261207-jena-share-position-1`로 갱신했다. 기존 table-copy 캐시 변경과 다른 미커밋 작업을 보존한다. AI Jena 자체 코드·컨트롤과 문서 렌더링 경로는 수정하지 않았다.

## 상대 앱 대응표와 이식 순서

| WebDAV | Viewer 실제 대응 | 차이와 처리 | 상태 |
| --- | --- | --- | --- |
| mdpro/ShareSites/Share/share.js / moveShareLinksModalToRightSide | ShareSites/Share/share.js / 같은 함수 | Viewer는 이미 sidebar 오른쪽 또는 left 16px에 배치하고 viewport로 제한한다. shareModalMoved와 ai-jena-layout-change/resize 처리도 있으므로 전체 파일 복사 금지. 해당 앱의 AIChat API와 드래그 보존 정책을 확인해 조건만 선택 반영한다. | 읽기 비교, 미수정 |
| mdpro/index.html / Apps/PWA/service-worker.js | 대상 자체 로딩·캐시 경로 | 대상의 실제 버전 정책에 맞춰 갱신 | 미적용 |

## 회귀 예제와 검증

- node --check mdpro/ShareSites/Share/share.js 및 mdpro/AI_App/aiChat/ai-chat.js: 통과.
- node --test tests/aiJenaUiContract.test.mjs: 29/29 통과.
- git diff --check: 통과.
- npm run build: 통과. 기존 크기 경고(500kB 초과 청크)는 남아 있음.
- Playwright/설치 Chrome headless, 1000×800 격리 DOM에 실제 share.js 로드, 실제 toggleShareLinksMenu/closeShareLinksModal 실행: AIChat 없음 → 닫힘 → 열림 → 닫힘 → 열림 5회 모두 통과. 열린 경우 x=16/y=100, 다른 경우 기존 우측 계산값/y=100. 공유 대상 버튼 존재 확인. AIChat.isOpen은 모의 상태값을 사용했다.
- 실제 전체 앱·사용자 실행 창·실제 AI 추론·마우스/터치 드래그·운영 PWA 갱신은 미검증. 자동 검사 결과를 해당 검증으로 대신하지 않는다.
- 최종 diff에서 기존 컨트롤 제거나 새 숨김/클리핑 CSS는 없음.

## Tauri 반영 계획

빌드 대기 목록의 같은 ID로 연결한다. Viewer의 기존 좌측 배치와 중복 적용 필요성을 먼저 판단한다. 이식할 경우 대상 share.js와 캐시를 변경하고 웹 동작을 검증한 후 사용자 빌드 요청 시 대상 Docs/mdpro-development/TAURI_BUILD.md에 따라 frontend/native/설치 앱을 각각 검증한다. 이번에는 요청이 없어 실행하지 않는다.

## 다른 앱에서 다시 실행할 명령

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 AGENTS.md와 C:\CusorApps\Webdav_md\webdav-md\docs\mdpro-development\changes\2026-12-07-share-jena-position.md를 읽어줘. ShareSites/Share/share.js의 기존 sidebar 기반 좌측 배치 및 shareModalMoved 보존 정책과 AIChat.isOpen API를 확인하고, AI Jena가 열린 상태에서 Share를 누르면 좌측 상단에 나타나도록 필요한 조건만 선택 반영해줘. 전체 파일을 덮어쓰지 말고 Jena 없음/닫힘/열림과 재열기, 공유 대상/Close/드래그를 검증해줘. 이미 요구사항을 만족하면 중복 변경하지 말고 근거를 기록해줘. 이식 문서·목록·Tauri 대기 상태를 갱신하되 Tauri 빌드·설치·배포는 실행하지 말아줘.
```
