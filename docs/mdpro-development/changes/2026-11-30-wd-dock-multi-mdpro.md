# WD Dock 다중 MDPRO 작업창

- 변경 ID: MDPRO-20261130-MULTI-MDPRO
- 작성·확인: 2026-11-30, 미커밋.
- 원본: `C:\CusorApps\Webdav_md\webdav-md`
- 대상: `C:\CusorApps\md-viewerVscode\md_viewer` (읽기 비교만 수행).
- 상태: WebDAV 구현·웹 빌드·Chrome 모의 NAS 검증 완료. Viewer 미이식, frontend/native 빌드·설치·운영 배포 미실행.

## 요청과 동작

기존 한 개 MDPRO에 더해 WD Dock의 `＋ MDPRO 추가`를 누를 때마다 독립 작업창을 만든다. 고정 개수 제한은 두지 않는다. 실제 가용 개수는 브라우저 메모리의 영향을 받는다. Dock에는 `열린 MDPRO · N개`, 창 목록, 활성 상태와 미저장 `●`를 표시한다. 새 창은 `준비 중`이 끝나면 부모 탐색기에서 문서를 선택해 열 수 있다. 준비 중 선택은 안내하고 재선택하도록 한다.

각 창은 기존 앱과 MDPRO를 별도 same-origin iframe으로 실행한다. undo, 선택·편집 상태, 저장 대상·검증·백업, Jena 도구, 자동저장 타이머가 창별로 분리된다. 추가 창에도 자체 WD Dock·탐색기·기존 메뉴를 그대로 제공하되 중첩된 창 추가 UI는 제공하지 않는다. 창별 설정은 기존 저장소를 사용하므로 테마·도구 설정·inDB 등 영구 저장소까지 분리한 것은 아니다. 창 목록과 배치는 메모리에만 존재하며 새로고침 후 복원되지 않는다.

추가 창은 [ENV 이동 설정](2026-11-30-panel-move-mode.md)에 따라 기본 즉시 드래그(선택 시 3초 인식이동)로 이동하고 모서리·테두리로 크기를 조절한다. 제목 표시줄의 ×는 해당 창의 미저장 확인을 거친다. Dock에서 기본 창을 고르면 기본 편집기를 앞으로 올린다. 같은 경로를 부모 탐색기에서 다시 고르면 이미 열린 창을 활성화해 불필요한 중복 자동저장을 줄인다. 내부 문서 링크는 기존처럼 현재 창에서 이동하며 미저장 저장/Pass/취소를 유지한다. 각 추가 창의 자체 탐색기·내부 링크·다른 이름 저장까지 앱 전체 경로에 대한 중복 잠금을 제공하지는 않는다.

## 실제 구현과 순서

| 파일·함수 | 변경 이유와 처리 |
| --- | --- |
| `src/useMdproWindows.jsx` / `useMdproWindows` | 창 목록·활성화·iframe 참조·same-origin/source 확인·메시지 라우팅·종료/dirty 상태·새로고침 보호를 관리한다. 자식 URL은 BASE_URL을 사용하며 document/share query를 상속하지 않는다. 인증은 기존 동일 탭 sessionStorage 세션을 재사용하고 URL에 자격 증명을 넣지 않는다. |
| `src/App.jsx` / `handleOpenFile` | 내부 링크 snapshot 경로를 제외한 부모 파일 선택을 활성 추가 창으로 전달한다. 자식 App는 자신의 기존 열기/저장 코드를 그대로 사용한다. `IS_MDPRO_WINDOW`일 때 탐색기·최근 작업 자동 열기를 시작하지 않고, 사용자가 기존 버튼으로 열 수 있게 유지한다. |
| `src/App.jsx` / `confirmEditorClose` | debounced dirty 통지 전 닫는 경우도 실제 textarea와 savedContent를 동기 비교해 보호한다. 부모 연결 종료 시 추가 창 dirty도 확인한다. |
| `src/components/TopNav.jsx` | 기존 모든 제어를 유지하며 다중 창 추가 버튼·목록·활성 선택을 추가한다. |
| `src/index.css` | 추가 창·내부 App 높이와 활성 테두리. Dock z=150, 부모 모달 z=160으로 창 뒤에 기존 동작이 가려지지 않게 한다. |
| `mdpro/js/app.js` / startup | 비동기 DB/초기 문서 복원이 끝난 뒤 `__mdproAppInitialized`와 `mdpro-app-initialized` 이벤트를 게시한다. 기존 초기화 로직을 대체하지 않는다. |
| `mdpro/js/webdav-host-bridge.js` / ready | 초기화 전 문서 적용을 건너뛰고 완료 시 `mdpro-ready`를 보내 호스트의 최신 문서 재전송을 받는다. 초기화의 빈 내용 복원이 먼저 받은 WebDAV 문서를 지우는 경합을 막는다. |
| `src/components/MdproEditor.jsx` / attachWebdavBridge | bridge query를 `20261130-multi-window-ready-1`로 갱신한다. |

핵심 호출: 추가 → 자식 App 세션 재접속 → iframe 앱 초기화 → mdpro-ready → 자식 상태 ready → 부모 활성 창 파일 전달 → 자식 handleOpenFile → 기존 MDPRO bridge. 저장은 각 자식의 handleSaveFile이 NAS 이전 원문 백업과 read-back 검증을 실행한다. 신규 npm 의존성 없음.

## 상대 앱 대응·이식 순서

| WebDAV | 실제 Viewer 확인 | 차이·상태 |
| --- | --- | --- |
| React App/TopNav/useMdproWindows | `index.html`, `js/app.js` | Viewer는 루트 HTML/JS 단일 앱이며 WebDAV React 호스트와 sessionStorage 로그인 래퍼가 없다. 파일 전체 복사 금지. Viewer 고유 파일 선택·저장·Tauri 창 정책을 먼저 설계해야 한다. 미이식. |
| WebDAV NAS 저장 | `js/webDAV/storage/nas-webdav.js` | Viewer에는 자체 NAS 모듈이 있다. 이 모듈을 React createClient 흐름으로 덮어쓰면 안 된다. |
| MDPRO bridge 초기화 이벤트 | Viewer `js/app.js`의 자체 초기화 | 이름이 같은 앱 코드도 startup/네이티브 브리지가 달라 별도 통합 필요. WebDAV 전용 bridge 파일 대응 없음. |

상대 소스는 읽기만 수행했으며 상대 앱의 다중 창 동작이나 설치 결과를 검증하지 않았다.

## 검증 결과

- `npm run build`: 성공. 기존 크기 경고(500KB 초과 번들)는 남아 있다.
- `node tests/mdproWindows.browser.cjs`: Chrome 8흐름 성공. A/B 독립 편집, 내용 전환 보존, dirty 종료 취소, B만 저장·A 미수정, B 자동저장, 저장된 창 종료, 창 드래그·리사이즈, 총3개 창·390px Dock 제어.
- 자동저장 검사는 실제 App 타이머/저장 경로를 사용하되 1분 타이머만 테스트에서 50ms로 가속했다. 실제 경과 시간 검증과 구분한다.
- `node --test tests/documentLinks.test.mjs`: 8개 성공.
- `node tests/internalDocumentLinks.browser.cjs`: 3흐름 성공. 기존 문서 링크·미저장 취소·다른 서버 차단 회귀 유지.
- `node --check mdpro/js/app.js`, `node --check mdpro/js/webdav-host-bridge.js`, `node --check mdpro/AI_App/aiChat/ai-chat.js`, `git diff --check`: 성공.
- UI 증거: `artifacts/mdpro-windows-20261130/three-windows.png`.
- 테스트의 NAS/WebDAV 및 외부 리소스는 모의 응답. 실제 NAS·실기기 모바일·여러 AI 작업 동시 실행·코드/DOCX/미디어/압축 묶음 다중 편집은 미검증. 새로고침 후 작업창 복원은 구현 범위에 포함하지 않았다.
- 최초 검증에서 창이 탐색기 위에 생성되는 문제를 확인해 탐색기 오른쪽 기준 배치로 수정했다. 초기화 경합을 수정하고 회귀 검사를 재실행했다. 테스트 저장 서버의 PROPFIND 누락은 fixture를 보완해 통과했다.

## Tauri 반영 계획

빌드 대기 항목: MDPRO-20261130-MULTI-MDPRO. Viewer 구조에 맞춘 다중 문서 UI/저장 격리를 먼저 구현하고 웹 검증 후 frontend 자산을 준비한다. 그 뒤에만 대상 `Docs/mdpro-development/TAURI_BUILD.md` 절차에 따라 native 빌드·설치 앱에서 창별 저장/종료/메모리 확인을 수행한다. 이번 WebDAV 기능은 Tauri 빌드를 실행하지 않는다.

## 다른 앱에서 다시 실행할 명령

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 AGENTS.md와 C:\CusorApps\Webdav_md\webdav-md\docs\mdpro-development\changes\2026-11-30-wd-dock-multi-mdpro.md를 읽고 다중 MDPRO 작업창을 Viewer 구조에 맞춰 구현해줘. 루트 index.html/js/app.js, NAS 모듈과 Tauri 파일 저장·창 구조를 확인하고, WebDAV React 파일 전체 복사 없이 문서별 편집·저장·자동저장·미저장 종료 보호를 분리해줘. 기존 도구를 모두 보존하고 A/B 저장 격리, 3개 창, 이동·크기 조절, 내부 링크, 모바일 UI를 검증해줘. 이식 문서·기능 지도·Tauri 대기 목록을 갱신해줘. 이번 명령에는 Tauri 빌드·설치·배포를 포함하지 말고 미검증 항목을 보고해줘.
```
