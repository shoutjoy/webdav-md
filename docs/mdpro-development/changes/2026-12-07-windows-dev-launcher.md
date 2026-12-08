# 2026-12-07 Windows 개발 서버 BAT·EXE 실행 앱

> 현재 실행 기준 (사용자 정정 반영): 독립 MDpro가 아니라 **webdav-md 전체 앱**을 실행한다. 기본 EXE는 dist_exe/WebDAV-Launcher.exe, 브라우저 주소는 **http://127.0.0.1:5173/** 이다. 아래 초기 구현의 /mdpro/ 진입 기록은 잘못된 이전 상태이며 현재 동작이 아니다.

- 변경 ID: MDPRO-20261207-WINDOWS-DEV-LAUNCHER
- 원본: `C:\CusorApps\Webdav_md\webdav-md`, 대상: `C:\CusorApps\md-viewerVscode\md_viewer`
- 작성·검증: 2026-12-07, 미커밋. 상대 문서 사본·런타임 수정 없음.
- 상태: WebDAV 실행 앱 구현·Windows EXE 빌드·실제 서버/등록 검증 완료. 작업 표시줄 실제 고정 미실행. Viewer 이식/Tauri/frontend/native/설치/배포 미실행.

## 요청과 완료 기준

기존 `package.json`의 `dev: vite`를 실행하는 BAT와 Windows EXE를 `dist_exe`에 제공한다. EXE에서 서버 시작·중지, 시작 메뉴·우클릭 등록/해제, 작업 표시줄 고정 안내를 제공한다. 기존 웹 UI·기능·단축키·캐시는 변경하지 않는다.

## 실제 구현과 변경 이유

- `start-dev.bat`: 프로젝트 작업 디렉터리 지정, npm.cmd·Vite 의존성 확인, `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`. 고정 포트와 loopback 바인딩으로 URL을 예측할 수 있게 하고 다른 서버로 자동 이동하지 않는다.
- `dist_exe/start-dev.bat`: 상위 프로젝트의 BAT 호출, 오류 시 콘솔 유지. 외부 위치에서는 `WEBDAV_DEV_ROOT` 지정 가능.
- `scripts/windows-launcher/Launcher.cs`: .NET Framework WinForms. `FindRoot()`는 저장한 프로젝트 설정 → EXE 상위 폴더 순서로 확인한다. `Spawn()`은 기존 IPv4 포트 점유를 검사하고 BAT를 숨긴 cmd에서 실행한다. npm 로그를 UI에 표시한다.
- `StartOwned()`/`ServerJob`: `JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE`로 cmd/npm/Vite 수명 관리. 실행 앱 종료·충돌 시 소유 프로세스만 정리한다. 최초 taskkill 기반 검사에서 종료 대기가 실패해 Job Object로 대체했다. 기존 다른 앱의 IPv6 5173 서버는 보존했다.
- `Poll()`/`Healthy()`: Vite client HTTP 응답을 확인하고 준비 후 기본 브라우저에 `/mdpro/`를 연다. 60초 timeout·프로세스 종료는 로그와 상태에 표시한다. 이미 실행한 서버에는 추가 시작 대신 브라우저를 연다.
- `Shortcut()`: WScript.Shell COM으로 현재 사용자 Programs/WebDAV MDpro 아래 `.lnk` 생성, EXE `--start` 지정. 다른 위치에 등록된 바로가기는 덮어쓰지 않는다.
- `RegisterContextMenu()`: HKCU `Software\Classes` 아래 Directory/Background, Directory, DesktopBackground/Shell의 `WebDAVMDproDev` 키를 등록한다. 명령은 `"EXE 절대경로" --start`. Owner가 다른 키는 변경·삭제하지 않는다. 관리자 권한 요청 없이 현재 사용자에만 적용한다. 파일 열기 인수는 받지 않는다.
- 작업 표시줄 버튼: 실행 중 앱 아이콘 우클릭 → 고정 절차를 안내한다. Explorer의 비공식 pin verb나 taskbar policy 변경을 사용하지 않는다. [Microsoft API 문서](https://learn.microsoft.com/en-us/windows/apps/develop/windows-integration/pin-to-taskbar)의 Limited Access Feature 제약 때문에 일반 WinForms 앱에서 무조건 자동 고정할 수 있다고 표시하지 않는다.
- `scripts/windows-launcher/build.ps1`: OS에 있는 .NET Framework csc로 WinExe 컴파일. 패키지 다운로드·Tauri 빌드 없음. `dist_exe/WebDAV-MDpro-Launcher.exe` 출력.
- `verify-registration.ps1`: 실제 COM/registry 등록을 확인 후 finally에서 해제. 기존 등록이 있으면 중단한다. Windows PowerShell 5.1의 한글 경로 판독을 위해 UTF-8 BOM 사용.
- 사용법·필수 환경: `dist_exe/README.md`. Node.js/npm/프로젝트/node_modules는 외부 필수 조건이며 독립형 웹 앱 번들이 아니다.

## 상대 앱 대응표와 이식 순서

| 원본 | 대상 확인 | 차이와 조치 | 상태 |
| --- | --- | --- | --- |
| 루트 package.json `dev: vite` | Viewer 루트 package.json 없음 | 루트 BAT를 그대로 복사하면 실패 | 읽기 비교 완료 |
| WinForms BAT launcher | Viewer `Tauri/package.json`의 build, tauri 스크립트 | Viewer는 기존 Tauri 데스크톱 앱. dev script를 추정해 추가하지 말 것 | 미이식 |
| Windows 등록 UI | Viewer 기존 shell 등록 전체 구조는 미조사 | 대상 기존 설치·AUMID·등록을 보존하고 필요 시 별도 런처로 구현 | 대상 확인 필요 |

대상에 전체 파일을 덮어쓰지 않는다. 보기/PV/miniPV/AI/내보내기 소스는 영향 없음. 별도 npm dev 실행 도구이므로 Viewer 웹 소스에 이식할 자산이 없다.

## 검증 결과와 제한

- .NET Framework C# 컴파일 성공, 경고 없음.
- EXE `--self-test`: 프로젝트/BAT 확인 및 WinForms 초기화 성공 (`dist_exe/self-test.txt`).
- EXE `--smoke-server`: 실제 BAT → npm → Vite client 및 `/mdpro/` HTTP 200 → 소유 프로세스 종료 성공 (`dist_exe/smoke-test.txt`). 최초 taskkill 종료 실패는 구현 교체 후 재검증으로 해결.
- `verify-registration.ps1`: 시작 메뉴 `.lnk` target/arguments와 HKCU 우클릭 3개 command 검증·해제 성공 (`dist_exe/registration-test.txt`). 첫 검사에서 테스트 스크립트 한글 경로 인코딩 문제를 발견하고 BOM 적용 후 통과했다. 실제 Explorer 우클릭 메뉴 클릭은 미검증.
- computer-use 실제 EXE 화면: 서버 시작/중지/브라우저/폴더 선택, 등록·해제 4개 버튼, 작업 표시줄 안내와 로그 영역이 모두 잘림 없이 표시됨. 실제 작업 표시줄 고정 클릭, 브라우저 자동 열기 클릭, 다른 PC·Node 미설치 환경은 미검증.
- 기존 웹 UI 변경이 없어 전체 npm 웹 빌드·AI Jena UI 회귀 검사는 대상 아님. 최종 diff 공백 검사 실행 결과는 완료 기록 참조.
- 등록 검사는 임시로 생성 후 해제했으며 사용자 OS에 영구 등록을 남기지 않음. 기존 사용자 서버는 중지하지 않음.

## Tauri 반영 계획

`TAURI_BUILD_QUEUE.md`의 같은 ID 참조. 이번 EXE는 WebDAV 개발 서버 실행 도구이므로 Viewer Tauri 웹 이식/frontend 준비/native 빌드/설치 앱 검증 모두 해당 없음·미실행. Viewer의 “exe 빌드”를 수행한 것이 아니다.

## 후속 요청: 원래 앱 분위기로 디자인 개선

사용자가 기본 Windows 컨트롤의 외형을 지적해 같은 실행 앱을 재디자인했다. `mdpro/css/style.css`의 실제 `#f8fafc` 배경·`#1e293b` 본문·`#4f46e5` 포인트와 `#0f172a` 다크 팔레트를 읽고 반영했다. 웹 앱 자체는 수정하지 않았다.

- `Launcher.cs`를 partial class로 분리하고 `BuildDesign()`에서 화면을 구성한다. 서버·등록 이벤트와 기존 기능 9개(시작/중지/브라우저/폴더/시작 메뉴 등록·해제/우클릭 등록·해제/고정 안내)는 유지한다. Label 상태와 로그 업데이트도 기존 실행 경로를 사용한다.
- `Design.cs`: 짙은 사이드바, MDpro 브랜드, 밝은 슬레이트 배경, 인디고 시작 버튼, 둥근 서버 카드·등록 카드 3개·프로젝트 경로·다크 로그 패널. 폰트 크기·계층·여백·설명 문구를 정리했다. 벡터 문서 그림과 선 아이콘은 GDI+로 그리며 외부 이미지·다운로드 의존성 없음.
- `ModernButton`: hover/pressed/키보드 focus cue 및 실제 Button 접근성을 유지하는 사용자 그리기 버튼. `RoundedSurface`, `BrandMark`, `LineIcon`, `DocumentArt`로 표현 계층을 분리했다. 등록·해제 버튼은 숨기지 않고 카드 하단에 유지한다.
- 화면 초기 Anchor 기준 때문에 발생했던 장식·폴더 버튼 위치 오류와 투명 배경 버튼의 검은 모서리를 실제 화면 검사에서 확인하고 최종 레이아웃 후 배치/부모 카드 색상으로 보정했다.
- 작은 창은 우측 viewport 세로 스크롤로 접근하도록 구성. 최소 1040×650, 기본 client 1110×810. 작은 화면 실제 resize·다중 DPI 환경은 미검증이며 기본 크기 실제 화면은 확인했다.
- `RichTextBox`로 대기 중 불필요한 흰 스크롤바를 제거하고 UTF-8 프로세스 로그를 명시했다. `build.ps1`은 M 심볼의 `launcher.ico`를 생성하고 EXE 리소스에 포함한다.
- 최종 EXE 빌드 경고 없음. `--self-test`, `--smoke-server`, 실제 임시 시작 메뉴/HKCU 3개 등록·명령 검증·해제 통과. 새 디자인에서 실제 시작 버튼 → 서버 준비 → Chrome `MDproViewer` 자동 열기 → 중지 버튼 동작을 확인했다.
- 기본 화면의 모든 버튼·텍스트·카드가 잘림 없이 표시되는 것을 computer-use로 확인. 제공 미리보기: `dist_exe/preview.png`. 자동 고정·Explorer 메뉴 클릭·다른 PC는 여전히 미검증. 웹 빌드/Tauri/배포 미실행. `git diff --check` 통과.

추가 재명령: 위 대상 경로와 지침을 확인하고, 대상 앱의 실제 팔레트를 읽은 뒤 `Design.cs`의 카드/버튼 구조만 별도 런처에 적응해줘. 웹 UI 파일을 덮어쓰지 말고 모든 실행·등록/해제 기능과 키보드 접근성을 보존해줘. 다른 DPI·작은 화면과 실제 시작·중지를 검증하고 Tauri 빌드는 실행하지 마.

## 다른 앱에서 다시 실행할 명령

### 사용자 정정: WebDAV 전체 앱 실행

초기 구현은 개발 서버 자체는 올바른 프로젝트에서 실행했지만 브라우저를 `/mdpro/`에 열어 WebDAV 폴더 탐색/로그인/통합 편집이 빠진 독립 편집기만 표시했다. 사용자 요청에 따라 `Program.Url`을 루트 `/`로 변경했다. `src/App.jsx`에서 `LoginPage`, `FileExplorer`, `MdproEditor`가 통합되는 실제 소유 코드를 확인했다.

- `Launcher.cs`: 시작 버튼, 자동 실행 `--start`, 브라우저 열기가 공유하는 `Program.Url = http://127.0.0.1:5173/`. smoke 검사도 단순 HTML 여부 대신 React `id="root"`와 `/src/main.tsx`를 확인한다.
- `Design.cs`: 창 제목 `WebDAV · 작업 공간`, WebDAV 브랜드, `WebDAV 시작하기`, 폴더 트리·편집기를 함께 연다는 설명. 실행/중지/폴더 선택/시작 메뉴/우클릭 등록·해제/작업 표시줄 안내 유지.
- `build.ps1`: 기본 출력 `dist_exe/WebDAV-Launcher.exe`. 과거 이름 `WebDAV-MDpro-Launcher.exe`도 동일한 수정본으로 갱신해 기존 바로가기/작업 표시줄 대상을 보존한다. 두 EXE의 SHA256 동일 확인. W 아이콘으로 변경.
- 시작 메뉴 새 표시 이름 `WebDAV/ WebDAV 개발 서버.lnk`, 우클릭 표시 `WebDAV 실행`. 과거 시작 메뉴 바로가기는 같은 폴더의 이번 실행 앱을 가리키는 경우에만 등록·해제 시 정리한다. 내부 AUMID·mutex·설정 위치·레지스트리 키는 호환을 위해 유지한다. 다른 설치의 소유 항목은 보존한다. 기존 등록을 건드리지 않도록 검증 스크립트에 구형 바로가기 사전 검사도 추가했다.
- 검증: 컴파일 성공, self-test 0, 실제 root HTTP 200 + React 진입점 smoke 0, 시작 메뉴 및 HKCU 3곳 명령의 임시 등록·확인·해제 통과. EXE `--start`로 실제 Chrome URL `http://127.0.0.1:5173/`, 제목 `WebDAV Viewer`, `WebDAV 접속`/아이디/비밀번호/접속하기가 있는 메인 로그인 화면을 확인했다. NAS 로그인 후 폴더 목록은 이번 검사에서 인증을 수행하지 않아 미검증이다. 사용자 첨부 이미지를 새 실행 검증 증거로 사용하지 않는다.
- 현재 `dist_exe/preview.png`는 WebDAV로 수정한 실제 실행 앱 화면이다. 상대 Viewer 미수정, Tauri/웹 빌드/배포 미실행. 실행 도구만 수정해 메인 웹 앱 소스 변경 없음.

재명령: `C:\CusorApps\Webdav_md\webdav-md`에서 위 지침과 이 문서를 읽고 WebDAV 실행 앱을 수정해줘. 반드시 루트 React 앱을 열고, WebDAV 로그인→폴더 트리→문서 편집기로 이어지는 진입점을 보존해줘. `/mdpro/`를 기본 주소로 사용하지 말고, 두 EXE 이름의 호환 및 등록/해제·서버 수명 관리를 검증해줘. Viewer/Tauri 수정·빌드는 포함하지 않아.

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 작업해줘. AGENTS.md와
C:\CusorApps\Webdav_md\webdav-md\docs\mdpro-development\changes\2026-12-07-windows-dev-launcher.md를 읽고,
Viewer에 개발 서버 실행 도구가 필요한지 기존 Tauri 실행·설치 구조부터 확인해줘.
필요한 경우에만 실제 존재하는 개발 명령에 맞춰 별도 BAT·WinForms 실행 앱과 시작 메뉴/우클릭 등록·해제,
작업 표시줄 수동 고정 안내를 구현해줘. 루트 package.json이나 dev script가 있다고 추정하지 말고,
기존 사용자 서버·등록을 보존하고 소유 서버 종료와 한글 경로를 검증해줘.
문서·목록·Tauri 상태도 갱신해줘. Viewer 런타임의 Tauri 빌드·설치·배포는 이번 명령에 포함하지 않아.
```
