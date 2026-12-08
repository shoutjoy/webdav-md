# 2026-12-07 실행 앱 시스템 트레이 백그라운드 옵션

- 변경 ID: MDPRO-20261207-LAUNCHER-SYSTEM-TRAY
- 원본: `C:\CusorApps\Webdav_md\webdav-md`; 상대: `C:\CusorApps\md-viewerVscode\md_viewer`. 상대 문서 사본·런타임 변경 없음.
- 작성·최종 검증: 2026-12-07. 소스는 커밋 전 이 경로와 함수명으로 식별하며 완료 후 별도 커밋한다.
- 상태: WebDAV WinForms 구현·두 EXE 빌드·12개 자동 검사·실제 Vite smoke 완료. 실제 Explorer 트레이 클릭은 도구 시간 초과로 미검증. Viewer 웹 이식/frontend 준비/native Tauri 빌드/설치 검증·운영 배포 미실행.

## 요청과 완료 기준

기존에는 런처 창을 닫으면 소유 개발 서버도 종료했다. 시작 버튼 아래 `창을 닫아도 시스템 트레이에서 백그라운드 실행` 체크박스를 추가했다. 기본값은 켜짐이다. 켜져 있으면 X/Alt+F4는 창만 숨기고 소유 서버를 유지한다. 해제하면 기존처럼 닫을 때 서버와 앱을 종료한다. Windows 전원 종료 후 계속 실행하거나 부팅 시 자동 실행하는 기능은 아니다.

트레이 메뉴는 작업 공간 열기 / 브라우저 열기 / 서버 중지 / 완전 종료다. 더블 클릭도 창을 복원한다. 완전 종료는 체크 상태와 관계없이 소유 서버를 정리한다. 서버가 없는 상태에서도 창을 닫아 트레이에 둘 수 있다. 모든 기존 실행·등록·해제·폴더 선택·접속 정보 컨트롤은 유지했다.

## 실제 구현과 이유

- `scripts/windows-launcher/Tray.cs`: `InitializeTray()`에서 `%LOCALAPPDATA%\WebDAV-MDpro-Launcher\background-enabled.txt`를 읽는다. 정확히 `false`일 때만 해제하며 파일 없음·잘못된 값·읽기 실패는 켜짐이다. 체크 변경은 즉시 저장하며 쓰기 실패 시 UI를 이전 상태로 복구하고 안내한다. 인증 저장소·프로젝트 경로 파일과 분리한다.
- `HandleClosing()`은 `CloseReason.UserClosing && !explicitExit && backgroundToggle.Checked`만 가로챈다. NotifyIcon 표시를 먼저 시도한 뒤 `e.Cancel = true`, 작업 표시줄 숨김과 `Hide()`를 실행한다. 실패 시 창을 복원한다. OS 종료·Application.Exit는 기존 `StopServer()` 경로를 사용한다.
- `RestoreWindow()`는 창·작업 표시줄을 복원하고 최소화 상태를 해제한다. `ExitFromTray()`는 명시 종료 플래그로 X의 숨김 처리를 우회한다. 취소되면 플래그를 되돌린다. `Dispose()`에서 NotifyIcon과 메뉴를 정리한다.
- `Launcher.cs`: 생성자를 설정 경로 주입 가능하게 분리해 자동 검사가 실제 사용자 설정을 변경하지 않도록 했다. 기존 서버 Job Object의 소유 프로세스 관리와 강제 종료 시 정리는 그대로다.
- `ActivateExisting()`/`WndProc()`: 기존 mutex를 유지하고 등록된 Windows 메시지로 숨긴 기존 창을 다시 연다. 기존 `--start` 재실행은 기존 창에서 서버 시작 경로도 호출한다. 쉘 등록·바로가기 이름과 EXE 호환 유지.
- `Design.cs`: hero 카드 높이를 42px 늘려 기존 버튼 아래에 체크박스를 추가했다. content 최소 높이를 852px로 늘려 로그·기존 컨트롤에 세로 스크롤로 접근할 수 있게 했다. 기본 로그 안내를 새 종료 동작으로 수정했다. 웹 UI·보기/PV/miniPV/AI/내보내기에는 변경 없음.
- `build.ps1`: Tray.cs를 컴파일 목록에 추가했다. `dist_exe/WebDAV-Launcher.exe`와 호환용 `WebDAV-MDpro-Launcher.exe`를 같은 빌드로 갱신했다. 새 외부 의존성 없음.
- `TrayChecks.cs`/`verify-tray.ps1`: 임시 경로 설정·WinForms 폼·별도 자식 프로세스 Job Object로 동작 검사. 테스트 파일은 제품 EXE에 포함하지 않는다. 검증 출력과 화면은 Git 제외 `.tmp/tray-check-*`에 생성한다.
- `dist_exe/README.md`: 옵션·설정 위치·트레이 메뉴·완전 종료 사용법 갱신.

## 상대 앱 대응표와 이식 순서

| 원본 | 실제 대상 확인 | 차이와 선행 조건 | 상태 |
| --- | --- | --- | --- |
| WinForms Tray.cs / FormClosing / NotifyIcon | `Tauri/src-tauri/src/main.rs`의 `tauri::Builder::default().on_window_event()` | 현재 hook은 DragDrop 처리이며 확인한 src에서 tray/CloseRequested 대응을 찾지 못했다. Tauri tray icon 기능·window close prevention·종료 자원 정리를 Rust 구조에 맞춰 추가해야 한다. | 읽기 비교, 미이식 |
| WinForms background-enabled.txt | Viewer의 설정 저장 구조는 이번에 조사하지 않음 | 대상 기존 preferences와 기본값·마이그레이션부터 확인. Windows 파일 경로를 그대로 강제하지 않는다. | 대상 확인 필요 |
| cmd/npm/Vite ServerJob | Viewer Tauri 자체 앱 런타임 | Viewer에는 별도 Vite 개발 서버를 제품 수명으로 붙이지 않는다. 기존 MCP·파일 export·drag/drop hook을 보존한다. | 미수정 |

전체 C# 파일을 Viewer로 복사하지 않는다. 기존 [Windows 실행 앱 문서](2026-12-07-windows-dev-launcher.md)를 선행 자료로 읽는다.

## 회귀 예제와 검증

- 최종 `build.ps1` 성공, .NET Framework 컴파일 경고 없음. 두 EXE를 같은 최종 빌드로 갱신했다.
- `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/windows-launcher/verify-tray.ps1`: 종료 코드 0, 12개 PASS. 기본 켜짐, 카드 내 체크박스 표시, X 후 폼 생존·비표시·작업 표시줄 숨김·NotifyIcon.Visible·소유 자식 프로세스 생존, 메뉴 복원, false 저장, 해제 후 폼/서버 Job 정리, false 재로딩, true 저장, 트레이 완전 종료, true 재로딩, WindowsShutDown 비차단, 잘못된 값의 기본값 복구.
- 최종 실제 Windows 세션 검사 증거: `.tmp/tray-check-2c30684c325f43e285f4d5ac1386fbaf/`; sandbox에서 별도 실행한 동일 12개도 통과했다. DrawToBitmap 렌더에서 체크박스와 기존 컨트롤을 확인했다. 이 이미지가 Explorer 알림 영역 클릭 검증을 의미하지 않는다.
- 초기 테스트용 cmd/ping 자식이 즉시 종료해 생존 검사가 실패했다. 자체 테스트 EXE `--child`로 교체 후 재실행해 통과했다. 제품 서버 동작 실패로 분류하지 않는다.
- 실제 `WebDAV-Launcher.exe --smoke-server`: BAT→npm→Vite, 루트 HTTP 200의 React root/main.tsx 확인, 소유 서버 종료 성공. `dist_exe/smoke-test.txt`. 기존 다른 주소의 서버는 종료하지 않았다.
- 구형 EXE가 사용 중이어서 첫 빌드의 호환 파일 복사가 실패했다. 기존 런처를 정상 닫아 해소한 후 두 EXE 재빌드·검증 완료. 후속 검사에서 만든 숨긴 프로세스만 정리했다.
- 실제 desktop computer-use의 `sky.launch_app` 두 시도는 unknown/expired node_repl continuation으로 시간 초과했다. 최종 앱의 실바탕화면 실행·트레이 아이콘 클릭·재실행 IPC·더블 클릭·멀티 DPI·Explorer 재시작은 미검증이다. 최종 검사 종료 시 실행 중인 WebDAV 런처 없음. 사용자는 갱신 EXE를 직접 다시 열 수 있다.
- 웹 런타임을 변경하지 않아 npm 웹 빌드/AI Jena 검사는 대상 아님. git diff --check 통과. 계정 데이터·임시 화면·기존 다른 작업의 artifacts는 커밋 범위에서 제외한다.

## Tauri 반영 계획

`TAURI_BUILD_QUEUE.md`의 MDPRO-20261207-LAUNCHER-SYSTEM-TRAY 참조. 이번 EXE는 WebDAV WinForms 실행 도구다. Viewer로 웹 자산을 복사할 항목이 없으며 대상에 구현하려면 별도 Rust/native 작업이 필요하다. Viewer frontend/native/설치 앱 빌드와 배포는 요청 범위 밖으로 미실행이다.

## 다른 앱에서 다시 실행할 명령

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 AGENTS.md와
C:\CusorApps\Webdav_md\webdav-md\docs\mdpro-development\changes\2026-12-07-launcher-system-tray.md를 읽어줘.
기존 Tauri Builder/window event/설정 저장/자원 종료 구조부터 확인하고,
기본 켜짐의 창 닫기→시스템 트레이 유지 옵션, 설정 보존, 복원·명시 종료 메뉴를 대상 구조에 맞춰 구현해줘.
WinForms 파일 전체를 복사하지 말고 기존 DragDrop/MCP/export와 기존 설정을 보존해줘.
켜짐/꺼짐/재실행 복원/명시 종료/OS 종료를 검사하고 실제 트레이 클릭과 자동 검사를 구분해 기록해줘.
문서·목록·Tauri 대기 상태를 갱신해줘. Tauri 빌드·설치·배포는 이 명령에 포함하지 않아.
```
