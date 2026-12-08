# 2026-12-09 모바일 WebDAV 보관함 제거

- 변경 ID: MDPRO-20261209-MOBILE-WEBDAV-DOCK
- 원본: `C:/CusorApps/Webdav_md/webdav-md` / 비교 대상: `C:/CusorApps/md-viewerVscode/md_viewer`
- 작성·확인: 2026-12-09. 증거: `src/App.jsx`의 WebDAV 보관함 호출부.
- 상태: WebDAV 구현·웹 빌드·Chrome 검증 완료. Viewer 수정/이식/대상 웹 검증/frontend 준비/native Tauri 빌드/설치 검증 미실행. 운영 배포·실제 휴대폰 미검증.

## 요청과 완료 기준

첨부 화면의 떠다니는 WebDAV 탐색기 보관함(이동 손잡이, 배치 선택, 복원 카드)을 모바일에서 제거한다. 기존 모바일 경계와 동일한 767px 이하에서 표시하지 않고 768px 이상에서는 기존 기능을 유지한다. 상단 WD Dock의 탐색기 열기/접기, MDPRO 최소화 보관함, 문서 보기/편집 및 저장 기능은 보존한다.

## 실제 구현

`src/App.jsx`의 `!IS_MDPRO_WINDOW` 분기에서 WebDAV용 `MinimizedWindowDock`만 `<div className="hidden md:contents">`로 감싼다. Tailwind 기본 `md` 경계(48rem) 아래에서는 부모를 숨기므로 내부 컨트롤도 화면과 키보드 탐색에서 제외된다. 데스크톱에서는 `display: contents`로 기존 fixed 위치와 복원 동작을 유지한다. MDPRO용 보관함은 이 wrapper 밖에 둔다.

공유 컴포넌트, `onRestore`, `webdav-minimized-dock-v1` 저장 배치/좌표, `webdav-explorer-open` 상태는 수정하지 않는다. 신규 의존성·MDpro iframe 자산·서비스워커 캐시 변경 없음. 웹 빌드 결과 React/CSS 번들이 갱신된다.

## 상대 앱 대응표와 이식 순서

| 원본 | 대상 확인 | 차이와 이식 상태 |
| --- | --- | --- |
| `src/App.jsx` WebDAV 보관함 호출부 | Viewer의 `index.html` 및 Dock 파일 검색, JSX/JS의 `MinimizedWindowDock`·WebDAV 보관함 키 검색 | 같은 React WebDAV 보관함은 발견하지 못함. Viewer는 독립 앱이며 이 UI는 부모 WebDAV 셸에 속함. 직접 이식 대상 없음, 런타임 미수정. |

전체 파일 복사 금지. Viewer에서 유사한 창이 문제라면 실제 해당 창과 모바일 경계를 먼저 식별한다. WebDAV 탐색기 자체나 공용 MDPRO 보관함 전체를 제거하지 않는다.

## 회귀 예제와 검증

- `npm run build`: 종료 0. 기존 대용량 chunk 경고 있음.
- `node --test tests/mdproPanelReconnect.test.mjs tests/webdavMiniPreviewButton.test.mjs`: 5/5 통과.
- `git diff --check`: 통과. 2026-12-09 pull 후 관련 자동 검사 5/5와 웹 빌드를 다시 실행해 통과.
- 실제 Chrome headless에서 빌드된 `dist`를 `http://localhost:5173`에 Playwright route로 제공, 가짜 WebDAV 세션/응답으로 검증. 사용자 NAS/자격증명 사용 없음.
- 저장된 우측 배치와 사용자 좌표를 둔 상태에서 390→767→768→1440→390px 전환: 보관함 숨김/숨김/표시/표시/숨김 통과.
- 모바일 WD Dock → 탐색기 열기/접기 클릭으로 탐색기 표시 통과.
- 첫 연속 시나리오의 데스크톱 복원 단계는 복원 버튼 대기 timeout: 모바일 탐색기 열림 상태의 영향을 받음. 별도 1440px 페이지에서 닫힘 상태를 초기화하고 보관함 복원 클릭 → 탐색기 표시·보관함 제거 통과. 최초 실패를 제품 회귀 증거로 판정하지 않음.
- 실제 휴대폰/PWA 업데이트/운영 배포는 미검증. 수식·인쇄·AI Jena 코드는 변경하지 않음.

## Tauri 반영 계획

`TAURI_BUILD_QUEUE.md`의 동일 ID 참조. WebDAV 셸 전용 수정이므로 Viewer 네이티브 빌드에 포함할 변경 자산 없음. 대상 웹 이식/웹 검증/frontend 준비/native 빌드/설치 앱 검증 모두 미실행이며 이번 요청에 Tauri 빌드는 포함되지 않는다.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 AGENTS.md와
C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-09-mobile-webdav-dock.md를 읽어줘.
모바일에서 같은 떠다니는 WebDAV 탐색기 보관함이 실제로 존재하는지 먼저 확인하고,
존재하면 해당 보관함만 모바일에서 숨겨줘. 다른 창 보관함과 탐색기 열기 경로는 보존하고
390/767/768/1440px 및 데스크톱 복원을 검증해줘. 전체 파일 덮어쓰기는 하지 말고,
기술문서·목록·Tauri 상태를 기록해줘. Tauri 빌드와 배포는 하지 마.
```
