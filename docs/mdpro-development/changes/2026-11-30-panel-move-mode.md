# ENV MDPRO 창 이동 방식

- 변경 ID: MDPRO-20261130-PANEL-MOVE-MODE
- 작성·최종 확인: 2026-11-30, 미커밋.
- 원본: `C:\CusorApps\Webdav_md\webdav-md`
- 대상: `C:\CusorApps\md-viewerVscode\md_viewer`
- 상태: WebDAV 구현·Chrome 검증·웹 빌드 완료. Viewer 읽기 비교만 수행, 이식/frontend/native/설치·운영 배포 미실행.

## 요청과 완료 기준

ENV → 앱 세팅 → PWA 앱 바로 아래에 **MDPRO 창 이동** 카드를 추가했다. `즉시이동`(기본)과 `인식이동 (3초 이상 누르기)` 라디오를 제공한다. 기존 PWA, 앱 저장·열기 표시, 기능키 표시 등은 유지한다. 기존 2초 길게 누르기 동작을 이 설정으로 대체한다.

즉시이동은 제목 표시줄을 누르고 드래그하면 곧바로 이동한다. 인식이동은 3초 이상 유지한 다음 드래그한다. 3초 이전 8px 초과 이동은 제스처를 취소해 실수로 창이 움직이지 않게 한다. 클릭만으로 배치를 바꾸지 않는다. 크기 조절 손잡이는 항상 즉시 동작하고, 제목 표시줄 내 버튼·입력·링크·select는 이동 시작 대상에서 제외한다. 더블클릭 원위치·Escape 종료·포인터 취소·화면 밖 이동 제한은 유지한다.

기본 MDPRO와 추가 작업창에 공통 적용한다. WebDAV 탐색기 자체의 길게 누르기는 기존 2초를 유지한다. WD Dock 자체 이동은 기존대로 동작한다. 설정은 같은 origin의 localStorage `mdpro-panel-move-mode`에 `immediate`/`hold`로 저장한다. 미설정·알 수 없는 값·읽기 실패는 immediate로 해석한다. 새로고침 후 유지하며 열린 다른 iframe에도 storage 이벤트로 반영한다.

## 실제 구현

| 코드 | 변경 이유와 호출 순서 |
| --- | --- |
| `mdpro/js/app.js` / `organizeSettingsDashboard` | PWA 카드를 generalColumn에 옮긴 직후 이동 카드를 삽입한다. 기존 앱 저장·열기 카드는 그 아래로 유지한다. |
| `getPanelMoveMode`, `syncPanelMoveModeSettings`, `setPanelMoveMode` | 저장값 정규화 → 선택 UI 초기화 → onchange 저장·동일 문서 알림 → 다른 문서 storage 수신 시 선택 UI 동기화. 저장 오류는 toast로 알린다. |
| `src/usePanelWindows.js` / `down` | MDPRO인 경우 매 포인터 시작 시 저장값을 읽는다. handle 또는 immediate면 바로 active; MDPRO hold는 3000ms, 탐색기는 기존 2000ms로 대기한다. |
| `usePanelWindows` / `syncMoveMode` | storage 또는 동일 문서 `mdpro-panel-move-mode-change` 수신 시 진행 제스처를 종료하고 기존 제목 표시줄의 안내를 갱신한다. 리스너는 effect 해제 시 제거한다. |
| `src/index.css` | hold 진행 표시를 `var(--panel-hold-duration, 2s)`로 변경해 MDPRO 3초/탐색기 2초에 맞춘다. |
| `src/components/MdproEditor.jsx`, `src/useMdproWindows.jsx` | 기존 고정 2초 안내를 제거하고 ENV 이동 설정 안내로 변경한다. 기존 도구·클릭 이벤트 보존. |
| `mdpro/index.html` | app.js query에 `panelMoveSettings=20261130-1` 추가. |
| `mdpro/Apps/PWA/service-worker.js` | 캐시 버전 `20261130-panel-move-settings-1`로 갱신해 새 ENV UI 자산 반영. 실제 설치된 PWA 업데이트는 미검증. |

신규 의존성 없음. 수식·PV·인쇄·문서 저장 로직은 수정하지 않는다. 모드 변경은 진행 중인 드래그를 종료하고 다음 포인터 제스처부터 적용한다.

## 상대 앱 대응과 이식 순서

| WebDAV 실제 코드 | Viewer 실제 코드·차이 | 상태 |
| --- | --- | --- |
| `mdpro/js/app.js` / `organizeSettingsDashboard` | Viewer `js/app.js`에도 `organizeSettingsDashboard`, `pwaSettings`, `generalColumn`이 있다. Viewer는 PWA 다음 앱 저장·열기 카드 외에 `storageSourceDisplaySettings` 등 별도 항목이 있어 전체 파일 복사 금지. PWA 바로 다음에 카드만 삽입해야 한다. | 읽기 비교, 미이식 |
| React `src/usePanelWindows.js` | Viewer는 루트 HTML/JS 앱이며 WebDAV React 호스트·추가 iframe 창 관리자와 구조가 다르다. Viewer의 실제 최상위 창 이동과 Tauri 네이티브 drag region 대응을 확인해야 한다. | 대상 이동 구현 추가 확인 필요 |

먼저 Viewer의 창 이동 구현·네이티브 drag region을 조사하고 즉시/hold 제스처를 해당 이벤트 경로에 연결한다. 설정 카드·저장 키·동기화만 이름이 같다는 이유로 이식 완료로 판정하지 않는다.

## 검증

- `npm run build`: 통과. 기존 500KB 초과 번들 경고 유지.
- `node tests/panelMoveMode.browser.cjs`: Chrome 7흐름 통과. PWA 바로 아래 카드/기존 카드 유지·기본 즉시 드래그, 이른 이동 차단, **실제 타이머 2.5초 이동 없음/3.2초 후 이동**, hold에서도 즉시 크기 조절, 새로고침 지속, 추가 창 설정 상속·자식 ENV에서 부모 동기화·추가 창 즉시 드래그, 잘못된 저장값의 즉시 기본 동작.
- `node tests/mdproWindows.browser.cjs`: 기존 다중 창 8흐름 통과. 자동저장 회귀만 기존대로 테스트 타이머를 가속한다. 이동 시간 검사는 별도 스크립트에서 실제 시간 사용.
- `node --check mdpro/js/app.js`, `node --check mdpro/AI_App/aiChat/ai-chat.js`, `git diff --check`: 통과.
- UI 증거: `artifacts/panel-move-20261130/env-options.png`. 카드 위치·라디오 기본 선택 실제 화면 확인.
- 테스트 NAS·외부 리소스는 모의 응답. 실제 NAS 접속, 설치 PWA 업데이트, 실기기 모바일, Viewer·Tauri는 미검증.

## Tauri 반영 계획

대기 항목: MDPRO-20261130-PANEL-MOVE-MODE. Viewer UI/실제 drag handler 이식과 웹 검증이 선행이다. 웹 준비 후 대상 `Docs/mdpro-development/TAURI_BUILD.md`에 따라 frontend 자산, 네이티브 빌드, 설치 앱의 즉시/3초 창 이동을 각각 검증해야 한다. 이번 요청은 WebDAV 변경이며 Viewer 빌드 요청이 없다.

## 다른 앱에서 다시 실행할 명령

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 AGENTS.md와 C:\CusorApps\Webdav_md\webdav-md\docs\mdpro-development\changes\2026-11-30-panel-move-mode.md를 읽고 ENV 앱 세팅의 PWA 바로 아래에 MDPRO 창 이동 옵션을 구현해줘. 즉시이동을 기본으로, 인식이동은 3초 이상 눌러야 이동하게 해줘. Viewer의 실제 창 이동 및 Tauri drag region을 먼저 확인하고 기존 설정·버튼을 유지하며 전체 파일 복사 없이 구현해줘. 설정 저장·다중 창 동기화·2.5초 미이동/3.2초 이동·리사이즈와 취소를 검증하고 기술문서·목록·Tauri 대기를 갱신해줘. 이번 명령에는 Tauri 빌드·설치·배포를 포함하지 말고 미검증 상태를 구분해줘.
```
