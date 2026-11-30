# MDPRO 창 제어와 이동 가능한 최소화 보관함

- 변경 ID: MDPRO-20261130-WINDOW-CHROME
- 작성·확인: 2026-11-30, 미커밋.
- 원본: `C:\CusorApps\Webdav_md\webdav-md`
- 대상: `C:\CusorApps\md-viewerVscode\md_viewer` (읽기 비교, 미수정).
- 상태: WebDAV 구현·웹 빌드·Chrome 모의 API 검증. Viewer 이식/frontend/native/설치·운영 배포 미실행.

## 요청과 동작

CPU부터 RAM 정리까지는 기본 접힘으로 변경한다. 제목 표시줄의 `‹`를 누르면 시스템 사용량 그룹이 토글 왼쪽에 펼쳐지고 `›`로 접힌다. CPU·RAM·NPU·GPU·RAM 정리와 결과 안내는 그대로 제공한다.

MDPRO 우측 상단에 `−` 최소화, `□` 전체화면/복원, `×` 닫기를 제공한다. 기본 MDPRO·추가 창·코드 편집기에 연결한다. 추가 창의 내부 제목 표시줄 제어도 부모 창으로 전달한다. 전체화면은 브라우저 창 안의 작업공간 전체화면이며 OS/브라우저 Fullscreen API는 사용하지 않는다. 전환 전 위치·크기를 inline style에 유지하고 CSS class로 확대한다. 복원 버튼 또는 Escape로 이전 크기로 돌아간다. iframe 편집기 안의 Escape도 부모까지 전달한다. 전체화면인 다른 창을 두고 창을 복원/추가하면 기존 전체화면을 해제해 선택 창이 가려지지 않게 한다.

최소화는 해당 편집기를 DOM에서 제거하지 않는다. iframe·문서·undo·미저장 내용·기존 자동저장 경로가 유지되며 하단 가로 보관함에 복원 버튼을 누적한다. 보관함의 배치 선택에서 **하단 가로 / 왼쪽 상단 세로 / 오른쪽 세로**를 선택한다. `⠿` 손잡이를 즉시 드래그해 컨테이너 자체를 이동한다. 반투명 배경과 blur를 적용한다. 위치·배치는 localStorage에 저장하고 화면 크기 변경 시 화면 안으로 제한한다. 항목은 문서 제목과 dirty `●`를 표시한다. 아이템은 축소된 전체 편집기 캡처가 아닌 제목 복원 버튼이다.

WebDAV 제목 표시줄의 새 ×는 연결을 끊지 않고 탐색기를 숨겨 **오른쪽 세로 WebDAV 보관함**으로 넣는다. 기존 한 줄 띠로 접기와 목록 펼치기는 유지한다. 닫혀도 탐색기 React 인스턴스·펼친 폴더·선택 상태는 유지된다. 보관함에서 클릭하면 기존 탐색기를 복원한다. WebDAV 보관함도 좌우 세로/하단 가로 선택·드래그를 지원한다. 상위 앱의 WebDAV 보관함을 제공하며 추가 iframe의 자체 탐색기는 기존 WD Dock으로 다시 열 수 있다.

기본 MDPRO ×는 미저장 확인 후 문서를 비우고 기본 패널을 닫는다. WD Dock의 기본 MDPRO 목록으로 다시 열 수 있다. 추가 창 ×는 해당 자식 App의 미저장 확인 후 iframe을 제거한다. 기존 문서 내부 닫기·FMA 닫기·편집기 저장 기능은 보존한다. WD Dock의 최초 기본 위치는 새 우측 창 버튼을 가리지 않도록 상단 중앙이며 사용자 저장 위치는 유지한다.

## 구현 코드와 순서

| 파일·함수 | 구현·이유 |
| --- | --- |
| `src/components/SystemUsage.jsx` | `expanded=false` 초기값. 원래 통계·cleanup 기능을 조건부 그룹으로 묶어 토글 왼쪽에 렌더한다. 측정 API·RAM 회수 구현은 유지한다. |
| `src/components/WindowControls.jsx` | 재사용 가능한 최소화/전체화면/닫기 버튼. pointerdown과 doubleclick 버블링을 막아 창 이동/원위치와 충돌하지 않게 한다. |
| `src/components/MinimizedWindowDock.jsx` | items 기반 복원 목록, placement/position 상태, pointer capture 드래그, resize clamp, localStorage 저장·오류/손상 위치 fallback. |
| `src/useMdproWindows.jsx` | 기본 창 open/minimized/closed와 fullscreen, 추가 창별 minimized/fullscreen 관리. activate/routeFile이 최소화 창을 복원한다. child command 메시지는 origin과 실제 iframe source를 확인한다. presentation 메시지로 내부 전체화면 아이콘을 동기화한다. |
| `src/components/MdproEditor.jsx` | 기본 패널 상태 class와 WindowControls 연결. iframe keydown Escape를 App에 전달한다. 기존 MDPRO frame key는 그대로 유지한다. |
| `src/components/CodeEditPage.jsx` | 기존 코드 도구를 유지하고 상태 class·SystemUsage·WindowControls를 추가한다. 코드 편집기 UI의 새 창 제어는 실제 코드 문서로 별도 실사용 검증 필요. |
| `src/App.jsx` | 두 보관함 렌더, WebDAV 닫기/복원 연결, 기존 조건부 unmount 대신 display:none으로 탐색기 인스턴스 유지. 문서 닫기 시 dirty와 선택 ref를 정리한다. |
| `src/components/FileExplorer.jsx` | 펼친/접힌 탐색기에 보관함 닫기 버튼 추가. 기존 compact 버튼 유지. |
| `src/usePanelWindows.js` | 새 전체화면 상태에서는 이동·크기 조절을 시작하지 않는다. 최소화된 패널은 resize 측정에서 제외해 숨겨진 0×0 크기가 저장되지 않게 한다. 복원 후 resize 이벤트로 화면 안에 다시 맞춘다. |
| `src/components/TopNav.jsx` | 목록의 최소화/닫힘 표시, 처음 배치만 상단 중앙. 기존 사용자 저장 위치는 보존한다. |
| `src/index.css` | 최소화 display:none, fullscreen class, 반투명 dock/방향별 flex 누적·모바일 제한. Dock z145, WD Dock z150, 기존 모달 z160 유지. |

저장 키: `mdpro-minimized-dock-v1`, `webdav-minimized-dock-v1`에 placement와 position만 저장한다. 문서·창 목록을 영구 복원하는 기능은 추가하지 않았다. 최소화 상태는 탭 세션 메모리이며 탭 자체를 닫거나 새로고침하면 복원 목록이 사라진다. 미저장 종료 보호는 기존 main/child beforeunload와 confirm을 유지한다. 최소화해도 자동저장·iframe 자원을 중지하지 않으며 실제 타이머 실행은 브라우저 스케줄링의 영향을 받는다. 신규 npm 의존성 없음.

## 상대 앱 차이·이식 순서

| WebDAV | Viewer 실제 소스 | 차이·상태 |
| --- | --- | --- |
| React `SystemUsage.jsx` | `index.html`의 `#system-usage`와 `js/system-usage.js` | Viewer는 `get_system_usage` Tauri invoke 및 localhost API fallback이 있다. 기존 수집 경로를 덮어쓰지 말고 표시 토글만 이식해야 한다. 읽기 비교·미수정. |
| React `useMdproWindows`·iframe 작업창 | Viewer 루트 HTML/JS 앱 | WebDAV React 부모/자식 메시지·창 state를 그대로 복사할 수 없다. Viewer의 실제 창·네이티브 최소화/전체화면/종료 API와 문서별 저장 수명 확인이 선행이다. 대상 창 제어 상세 구현 확인 필요. |
| WebDAV 파일 트리 | Viewer `js/webDAV/storage/nas-webdav.js` | Viewer NAS 모듈과 탐색기 인스턴스가 별개다. 연결 종료와 UI 숨김을 분리하고 기존 인증·저장 계약을 보존해야 한다. 미이식. |

## 검증·증거

- `npm run build`: 통과. 기존 대형 번들 경고 유지. 일부 실행에서 build plugin 시간 경고도 관찰했으며 빌드는 성공했다.
- `node tests/windowChrome.browser.cjs`: Chrome 9흐름. 기본 접힘/왼쪽 펼침·RAM 정리 버튼 접근, 기본 iframe 유지 최소화/복원, 전체화면 크기 복원·내부 Escape, 추가 창 fullscreen·중첩 Escape, 다중 최소화 가로/세로·보관함 드래그·미저장 내용 유지, 추가 창 dirty 닫기 취소/확인, WebDAV 보관함 닫기·배치·재접속 없이 복원, 기본 창 dirty 닫기·재열기 빈 내용, 390px 화면 내 보관함 복원.
- 테스트는 NAS와 시스템 사용량/메모리 정리 API를 모의 응답한다. 실제 프로세스 메모리 회수와 실제 NAS 접속은 실행하지 않았다.
- `tests/mdproWindows.browser.cjs`: 기존 다중 창 8흐름 통과.
- `tests/panelMoveMode.browser.cjs`: 기존 ENV 이동 설정 7흐름 통과. 최초 병렬 회귀에서 reload 직후 iframe이 아직 about:blank인 테스트 대기 경합이 발견되어, 테스트가 실제 `__mdproAppInitialized` 완료를 기다리도록 보완한 후 단독 재실행했다.
- `node --check src/usePanelWindows.js`, `node --check mdpro/AI_App/aiChat/ai-chat.js`, `git diff --check`: 통과.
- 증거: `artifacts/window-chrome-20261130/minimized-bottom.png`. 브라우저 실기기 모바일·코드/DOCX/미디어/FMA 동시 최소화·실제 Jena 실행 중 최소화·운영 배포·Viewer·Tauri는 미검증.

## Tauri 반영 계획

대기 ID MDPRO-20261130-WINDOW-CHROME. Viewer의 실제 창 수명·네이티브 API·문서 저장 분리를 먼저 검토하고 웹 이식·웹 검증을 완료한다. 빌드 요청을 받은 뒤 대상 `Docs/mdpro-development/TAURI_BUILD.md` 순서로 frontend 준비/네이티브 빌드/설치 앱 검증을 각각 기록한다. 이번 WebDAV 요청에는 상대 빌드·설치가 포함되지 않는다.

## 다른 앱에서 다시 실행할 명령

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 AGENTS.md와 C:\CusorApps\Webdav_md\webdav-md\docs\mdpro-development\changes\2026-11-30-window-chrome-minimized-docks.md를 읽고 CPU~RAM정리 기본 접힘/왼쪽 펼침, 우측 상단 최소화·전체화면·닫기, 이동 가능한 반투명 최소화 보관함을 Viewer 구조에 맞춰 구현해줘. 하단 가로/왼쪽 상단 세로/오른쪽 세로 배치와 WebDAV UI 닫기·복원을 지원해줘. 기존 Tauri 사용률 invoke·파일 저장·미저장 보호·모든 도구를 유지하고 전체 파일 복사 없이 실제 창 제어 경로를 확인해 연결해줘. 최소화/복원 문서·undo 유지, fullscreen 복원/Escape, 보관함 누적·이동·모바일 범위, WebDAV 재인증 없는 복원을 검증하고 기술문서·목록·Tauri 대기를 갱신해줘. Tauri 빌드·설치·배포는 이번 명령에 포함하지 말고 미검증 상태를 구분해줘.
```
