# 2026-12-07 WebDAV 로컬 앱 접속 정보 저장·사용

- 변경 ID: MDPRO-20261207-LOCAL-LOGIN-STORE
- 원본: `C:\CusorApps\Webdav_md\webdav-md`, 대상: `C:\CusorApps\md-viewerVscode\md_viewer`
- 미커밋, 2026-12-07 작성. 상대 앱 문서 사본·런타임 변경·Tauri 빌드 없음.
- 상태: WebDAV 웹/실행 앱 구현, 웹 빌드, 두 이름의 EXE 빌드, 암호화·API·가짜 NAS 브라우저 검증 완료. 실제 사용자 비밀번호 입력·실제 NAS 자동 접속은 미실행.

## 요청과 이전 동작

사용자는 WebDAV 아이디와 비밀번호를 로컬 실행 앱에 보관하고 이후 접속에 사용하도록 요청했다. 기존 `App.jsx`는 `webdav-viewer-login` localStorage에 URL/아이디만 저장했고 비밀번호는 활성 탭의 `sessionStorage`에만 남겼다. 새 브라우저 세션에서는 비밀번호가 비어 필수 입력 안내가 나타났다.

이제 실행 앱의 **WebDAV 접속 정보 → 접속 정보 설정**에서 서버 주소·아이디·비밀번호를 한 번 저장한다. 자동 접속 옵션이 켜져 있으면 다음 WebDAV 웹 앱 시작 시 불러와 접속한다. 옵션을 끄면 마스킹된 비밀번호까지 채우고 **접속하기**를 기다린다. 설정 창에서 저장 정보를 삭제할 수 있다.

웹 로그인 화면의 **로컬 앱에 로그인 정보 저장**을 선택해 정상 접속한 경우에도 같은 로컬 파일에 저장한다. 저장을 해제하고 정상 접속하면 로컬 파일을 삭제한다. 인증 실패 시 기존 저장 정보를 덮어쓰지 않고 수정할 수 있게 로그인 화면을 유지한다. 기존 활성 탭의 세션 유지 동작은 보존한다.

## 실제 구현

### Windows 실행 앱

- `scripts/windows-launcher/LocalLogin.cs`: `LocalLoginStore.Validate/Load/Save/Delete`. URL/username/password/autoConnect를 JSON으로 직렬화한 후 `ProtectedData.Protect(..., DataProtectionScope.CurrentUser)`로 전체 암호화한다. 파일은 `%LOCALAPPDATA%\WebDAV-MDpro-Launcher\login.dpapi`. 임시 파일도 암호화된 바이트만 기록하고 원자적 교체한다. CurrentUser DPAPI는 같은 Windows 계정에서만 복호화하도록 하는 Windows 기능이다. [Microsoft 설명](https://learn.microsoft.com/en-us/dotnet/standard/security/how-to-use-data-protection)
- `EditLocalLogin()`: URL·아이디·마스킹 비밀번호, 자동 접속 체크박스, 저장·삭제 버튼. 실제 값은 채팅·설정 요약·실행 로그에 출력하지 않는다. URL에 내장된 자격 증명과 잘못된 scheme을 거부한다. 저장 후 서버가 실행 중이면 WebDAV 루트 페이지를 새로 연다.
- `Design.cs`: 기존 서버/시작 메뉴/우클릭/작업 표시줄/폴더 선택/로그를 유지한 채 접속 정보 카드 추가. 기존 높이 안에서 카드와 버튼 간격을 조정하고 작은 창 스크롤을 유지한다. `UpdateLoginSummary()`는 앱 활성화 시 최신 저장 여부를 다시 읽는다.
- `Launcher.cs`: GUI 초기화 전에 `--local-login-read/write/delete` 브리지 명령을 처리한다. 자격 증명은 리다이렉트된 stdin/stdout으로만 전달하며 argv/URL/log에 넣지 않는다. 브리지 실패는 내용을 노출하지 않고 종료 코드만 반환한다. 서버 자식 프로세스에 `WEBDAV_LAUNCHER_EXE` 경로를 전달한다.
- `build.ps1`: .NET Framework의 System.Security/System.Web.Extensions 및 LocalLogin.cs를 포함. `WebDAV-Launcher.exe`와 기존 이름 `WebDAV-MDpro-Launcher.exe` 모두 갱신한다.

### 웹 앱과 로컬 브리지

- `src/localLoginServer.js`: 개발 서버에서만 `/api/local-login` GET/POST/DELETE를 처리하고 C# EXE를 호출한다. Vite를 실행 앱에서 시작해 환경 변수가 전달됐을 때만 활성화한다. 일반 npm 개발 서버·정적 배포·preview 서버에는 저장 비밀번호를 제공하지 않는다.
- 실제 loopback 소켓 주소, 정확한 Host `127.0.0.1:5173`, 같은 Origin(있을 경우), Sec-Fetch-Site, 필수 사용자 정의 헤더 `X-WebDAV-Local-Login: 1`을 검증한다. cross-origin 폼/단순 요청·프리플라이트를 통한 읽기/변경을 거부하고 CORS를 열지 않는다. 응답은 `Cache-Control: no-store`. JSON 요청/응답 크기와 프로세스 시간 제한을 둔다. 오류 응답에 복호화 결과나 native 예외를 포함하지 않는다.
- `vite.config.js`: 별도 `launcher-local-login` 개발 middleware 등록. 기존 프록시·AI·문서 기능은 유지.
- `src/localLogin.js`: 127.0.0.1에서만 read API를 사용한다. 정적/일반 개발 서버 404는 기존 로그인으로 자연스럽게 복귀한다. 브라우저 POST body로 저장하며 URL에 비밀번호를 넣지 않는다.
- `src/App.jsx`: 부트스트랩에서 로컬 저장 정보를 우선 확인 → 폼 값 적용 → autoConnect에 따라 기존 `connectWithCredentials()` 호출 또는 수동 대기. 없으면 기존 활성 세션/URL·아이디 복원 유지. React StrictMode cleanup으로 취소된 비동기 부트스트랩은 로그인하지 않는다. 성공한 수동 로그인에서만 저장 체크박스 선택을 반영하며 저장 실패를 접속 실패로 위장하지 않는다.
- `src/components/LoginPage.jsx`: 로컬 저장 사용 여부 안내와 체크박스 문구를 추가한다. 기존 URL 접기·테마·아이디·비밀번호·저장 체크박스·접속 버튼·오류 표시를 모두 유지. username/current-password autocomplete와 label 연결 추가. 비밀번호의 input type=password 유지.
- 새로 장기 저장하는 비밀번호는 브라우저 localStorage·저장소 파일·소스·EXE 설정 평문에 포함하지 않는다. 기존 활성 탭 sessionStorage의 세션 동작은 이번 범위에서 바꾸지 않았다. NAS 로그인 정보와 별도의 AI API 키 vault는 서로 다른 기능이며 혼용하지 않는다.

## 상대 앱 대응과 Tauri

Viewer는 `Tauri/src-tauri/src/main.rs` 등의 Rust native 앱과 별도 `Tauri/package.json` 빌드 구조이며 이 원본의 .NET 실행 앱/루트 React LoginPage/Node Vite 브리지를 공유하지 않는다. 이번 상대 앱 credential 저장 명령 전체는 조사하지 않았으므로 대응 기능은 **대상 확인 필요**다. 파일을 통째로 복사하거나 평문 JSON을 이식하지 않는다. 필요하면 대상의 기존 자격 증명 저장 기능과 Windows 보호 범위를 먼저 확인한 다음 native command로 대체해야 한다.

영향받는 WebDAV 웹 파일은 App.jsx/LoginPage.jsx/localLogin.js, 개발 서버 파일은 localLoginServer.js/vite.config.js. main 문서/PV/miniPV/AI/수식/내보내기 파이프라인은 수정하지 않았다. 원본 웹 빌드 및 실행 도구 EXE 빌드는 완료했으나 Viewer 웹 이식/대상 웹 검증/frontend 준비/native Tauri 빌드/설치 앱 검증은 미실행이다. `TAURI_BUILD_QUEUE.md` 같은 ID 참조.

## 검증과 제한

- `node --test tests/localLogin.test.mjs tests/loginSession.test.mjs`: 9개 통과. API 저장/조회/삭제, no-store, 같은 origin 허용, 다른 Origin/Host/cross-site/헤더 없는 요청 차단, JSON 크기·형식 제한, 비활성 bridge, 배포 사이트 미호출, 저장 실패 표면화, 기존 세션 3개 회귀.
- EXE `--test-local-login`: 별도 무작위 테스트 파일에서 DPAPI 암호화·한글 비밀번호 왕복·설정 수정·삭제 통과. 실제 사용자 login.dpapi는 사용하지 않았다. 증거 `dist_exe/local-login-test.txt`.
- 실제 실행 EXE → Vite → C# read bridge HTTP 200/available=true 확인. 실제 저장 파일 없음 확인만 출력했으며 비밀 값을 출력하지 않았다.
- `node tests/localLogin.browser.cjs`: 격리 Chrome + 가짜 계정/가짜 NAS/가짜 local-login 응답으로 5개 통과. 마스킹/자동 접속 끔, 자동 인증 후 통합 WebDAV shell, 성공한 로그인 저장 POST 및 localStorage 비밀번호 부재, 저장 해제 DELETE, 401 수동 복구/저장 미변경. 실제 NAS/외부 네트워크는 route에서 차단했다.
- 브라우저 첫 검사는 가짜 비밀번호에 한글을 넣어 기존 WebDAV 라이브러리의 Basic 인증 Latin1 오류를 발견했다. 저장 계층 Unicode 왕복과 NAS 인증 인코딩은 구분하며, 이번 브라우저 테스트는 ASCII 가짜 비밀번호로 통과했다. 기존 WebDAV 비ASCII 인증 지원은 이번 수정 범위가 아니다.
- 실제 Windows UI에서 새 카드, 접속 정보 설정 창의 서버/아이디/마스킹 비밀번호/자동 접속/저장/삭제 버튼을 확인했다. 실제 사용자 정보는 입력/저장하지 않았다. 고DPI·다른 컴퓨터·실제 NAS 자동 접속은 미검증.
- 최종 실행 중 사용자가 저장한 정보가 있는 상태로 바뀐 것을 접속 정보 카드에서 확인했다. Windows 암호화 저장·자동 접속 켜짐이 표시되며 복호화한 비밀번호는 도구로 조회/출력하지 않았다. 이 상태는 앞의 가짜 검증 파일과 별개이며, 최종 암호화 self-test도 생산 저장 파일을 변경하지 않는다. 실제 NAS 인증 완료 여부는 별도 미검증으로 유지한다.
- `npm run build` 통과, 기존 500kB 이상 chunk 경고만 있음. `git diff --check` 통과. 본 작업과 무관한 기존 파일/이미지 변경은 보존. 커밋/배포 없음.

## 재명령용 프롬프트

### 커밋·푸시 요청 시 정리

사용자가 `dist_exe/WebDAV-Launcher.exe`를 사용하지 않는 파일이면 삭제하도록 요청했다. 빌드의 기본 출력·README 진입점·등록 검증 대상·native bridge에서 사용하는 주 실행 파일이므로 필요 파일로 판정해 유지한다. 이전 EXE 이름도 기존 바로가기 호환을 위해 유지한다. 로컬 테스트 출력·미리보기·임시 암호화 파일은 `.gitignore`로 제외하며 실제 사용자 저장소는 AppData에 그대로 보존한다. 다른 작업의 변경 파일은 이번 커밋에 포함하지 않는다.

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 AGENTS.md와
C:\CusorApps\Webdav_md\webdav-md\docs\mdpro-development\changes\2026-12-07-local-login-store.md를 읽어줘.
대상의 기존 로그인/자격 증명 보관/native command 구조를 먼저 확인하고 로컬 사용자 계정에 암호화한 WebDAV 접속 정보 저장·삭제·자동 사용을 필요한 범위에만 이식해줘.
평문 파일이나 URL/argv로 비밀번호를 넘기지 말고 대상의 기존 키 저장소와 세션/로그아웃 동작을 보존해줘.
자동 접속 on/off, 401 복구, 저장 해제, 외부 페이지 접근 차단과 Unicode 저장을 테스트하고 가짜 NAS 검증과 실제 NAS 검증을 구분해줘.
WebDAV의 전체 App.jsx나 실행 앱 파일을 덮어쓰지 말고 문서·목록·Tauri 상태도 갱신해줘. Tauri 빌드·설치·배포는 포함하지 않아.
```
