# 2026-12-08 배포 사이트 열기·저장 계정 일회용 전달

- 변경 ID: MDPRO-20261208-PUBLISHED-SITE-LOGIN
- 원본: `C:\CusorApps\Webdav_md\webdav-md`, 대상: `C:\CusorApps\md-viewerVscode\md_viewer`
- 작성일: 2026-12-08. 소스·두 EXE 변경. 상대 앱 런타임/문서 사본·Tauri 빌드 없음.
- 상태: 원본 구현·단위/가짜 NAS 브라우저/트레이/실제 Vite 검사 통과. 실제 배포·라이브 검증 상태는 아래 완료 기록 참조.

## 요청과 화면 동작

로컬 실행 앱에서 `https://shoutjoy.github.io/webdav-md/`를 여는 **배포 사이트 열기 ↗** 버튼을 추가한다. 버튼을 누르면 기존 DPAPI 저장 계정을 배포 사이트에 한 번 전달하고 WebDAV에 접속한다. 계정이 없으면 안내 후 일반 배포 페이지를 연다. 로컬 시작/브라우저/중지·트레이 체크박스·시작 메뉴·우클릭·작업 표시줄·계정 설정·폴더 선택·로그를 모두 유지한다.

Chrome/Edge의 HTTPS 페이지→loopback 접근은 브라우저 권한 정책을 따른다. 이미 허용됐으면 자동 전달·접속한다. 처음이거나 권한 상태를 알 수 없으면 사이트에 **로컬 앱 저장 계정으로 접속** 버튼을 표시하고, 클릭 후 브라우저 권한 요청을 받는다. 권한이 차단되면 사이트 설정에서 허용하도록 안내한다. 권한을 우회하거나 OS/브라우저 보안 설정을 자동 변경하지 않는다. [Chrome 안내](https://developer.chrome.com/docs/modern-web-guidance/guides/security/local-network-access)

## 구현과 호출 순서

1. `scripts/windows-launcher/Design.cs` hero의 기존 시작/브라우저/중지 아래에 배포 사이트 버튼을 추가하고 같은 줄 오른쪽에 기존 트레이 옵션을 배치한다. 컨트롤 삭제/숨김 없음.
2. `PublishedSite.cs`의 `OpenPublishedSite()`는 저장 여부를 확인한다. 계정이 있으면 로컬 Vite를 먼저 시작하거나 이미 준비된 소유 서버를 사용한다. `Launcher.cs`의 `publishedWhenReady`로 준비 완료 후 일반 로컬 탭 대신 배포 탭을 연다. 서버 중지는 대기 상태를 해제한다.
3. Native `LaunchPublishedWithLogin()`이 로컬 `/api/published-login-ticket`에 비밀번호 없는 POST를 보낸다. 응답 목적지가 정확한 HTTPS 배포 URL + 64자리 hex 전달권인지 검사하고 기본 브라우저로 연다. 자격 증명을 URL/명령 인수/로그에 넣지 않는다. URL fragment에는 2분 유효·일회용 전달권만 있다.
4. `src/publishedLoginServer.js` middleware: 실행 앱이 활성화한 개발 서버에서만 동작한다. 정확한 loopback 소켓/Host와 로컬 Origin/사용자 정의 헤더를 검증한 요청만 티켓을 생성한다. C# read bridge로 DPAPI 계정을 읽고 메모리 안에 최대 16개·2분 유효 snapshot을 보관한다. 파일/브라우저 저장소에 전달권이나 snapshot을 저장하지 않는다. 버튼의 명시적 접속 요청은 로컬 자동 접속 설정을 변경하지 않고 이번 전달 결과만 autoConnect=true로 만든다.
5. `src/publishedLogin.js`는 정확한 배포 origin/path의 `#webdav-launch=...`만 인식하고 즉시 history.replaceState로 fragment를 지운다. 브라우저 권한 상태가 granted면 요청하고, 그 외에는 사용자의 사이트 버튼 클릭을 기다린다. `targetAddressSpace: loopback`, no-store, omit credentials, no-referrer를 사용한다. StrictMode 두 mount는 같은 promise를 공유해 재사용 오류를 막는다.
6. `/api/published-login`은 `https://shoutjoy.github.io` Origin + POST + `X-WebDAV-Handoff` 전달권에만 snapshot을 반환한다. 티켓을 응답 전 동기적으로 삭제해 동시 재사용도 차단한다. 만료/재사용은 410, 다른 origin/잘못된 헤더는 거부한다. CORS는 이 read-only 일회용 endpoint에만 적용하고 기존 `/api/local-login`의 same-origin 제한·저장/삭제 보안은 유지한다. 공개 페이지는 일반 로컬 저장 API에 접근할 수 없다.
7. `src/localLogin.js`가 배포 도메인에서 위 reader를 사용하고, `App.jsx`/`LoginPage.jsx`는 전달 정보를 기존 WebDAV 접속 함수에 연결한다. 일반 사이트 방문(전달권 없음)은 로컬 접근이나 권한 요청을 하지 않는다. 만료·서버 종료·차단은 기존 수동 접속 UI와 오류 안내를 유지한다.
8. `build.ps1`/`verify-tray.ps1`에 새 C# partial 파일 포함. 기본/호환 EXE 모두 갱신한다. 배포 대상 UI는 기존 GitHub Pages main workflow를 통해 반영하며 workflow 파일은 수정하지 않는다.

## 상대 앱 차이와 Tauri 영향

이전 [로컬 저장 문서](2026-12-07-local-login-store.md)의 대응표 참조. Viewer의 별도 Rust/Tauri 런타임은 원본의 .NET Launcher/루트 React LoginPage/Vite를 공유하지 않는다. 이 기능의 대상 native command·계정 보관·배포 URL은 이번에 추가 조사하지 않았으므로 대상 확인 필요다. 전체 파일을 덮어쓰지 말고 기존 credential store와 브리지를 확인한 후 적응해야 한다.

WebDAV 실행 도구 EXE와 배포 웹 앱을 변경한다. MDpro 문서 main/PV/miniPV/AI/수식/내보내기 코드는 바꾸지 않는다. Viewer 웹 이식/대상 웹 검증/frontend 준비/native Tauri 빌드/설치 앱 검증은 미실행. 빌드 대기 목록에 같은 ID로 기록한다.

## 검증

- `node --test tests/publishedLogin.test.mjs tests/localLogin.test.mjs tests/loginSession.test.mjs`: 16개 통과. 티켓 URL에 자격 증명 없음, exact origin, TTL·재사용·동시 소비, CORS preflight, 일반 로컬 저장 API 회귀, 권한 gesture, StrictMode 공유, 일반 방문 무접근 검증.
- `node tests/publishedLogin.browser.cjs`: 실제 HTTPS 배포 origin으로 격리 Chrome을 구동하되 웹 asset/로컬 endpoint/NAS 응답은 가짜 데이터로 대체. prompt/granted/expired/normal 4흐름 통과. 암호 입력·자동 WebDAV shell·fragment 제거·localStorage 미저장·만료 후 수동 UI 확인. 실제 사용자 비밀번호·NAS는 쓰지 않았다.
- `npm run build`: 통과. 기존 큰 chunk 경고만 있음.
- .NET Framework EXE 2개 빌드 성공. `verify-tray.ps1` 12개 통과: 옵션 표시, X 숨김·서버 유지, 복원·설정 저장·완전 종료·OS 종료 보존. 실제 Vite smoke도 통과.
- `git diff --check` 통과. 실제 권한 팝업/실계정 NAS/운영 배포 확인은 아래 완료 기록과 구분한다. 브라우저 권한 최초 허용은 사용자 조작이 필요할 수 있다.

## 완료 기록

- 구현 커밋: `d5948e6` (로컬). 새 EXE에서 배포 사이트 버튼과 기존 백그라운드 옵션의 표시를 실제 Windows 창에서 확인했다.
- 공개 반영: `git push origin main`은 자동 승인 검토에서 거부되었다. 사유는 현재 기능 요청에 기본 브랜치·코드/EXE 공개 게시에 대한 명시적 승인이 없다는 것이며, 사용자에게 푸시·배포 승인을 요청한 상태다. 우회 실행하지 않았다. 원격 배포·실제 브라우저 권한 요청·실계정 자동 NAS 접속은 아직 확인하지 않았다.
- 로컬 구현·두 EXE·자동 검사·가짜 NAS 브라우저 검사는 완료했고 저장된 실제 계정 파일은 변경하지 않았다.

## 다른 앱에서 다시 실행할 명령

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 AGENTS.md와
C:\CusorApps\Webdav_md\webdav-md\docs\mdpro-development\changes\2026-12-08-published-site-login.md를 읽어줘.
대상의 기존 계정 저장/native bridge/실제 배포 URL부터 확인하고 명시적으로 버튼을 눌렀을 때만 배포 사이트에 계정을 전달하도록 적응해줘.
비밀번호를 URL/명령 인수/평문 파일에 넣지 말고 exact origin·짧은 수명·일회용·동시 재사용 차단을 유지해줘.
최초 브라우저 loopback 권한은 사용자의 클릭으로 요청하고 일반 방문에서는 로컬 계정을 읽지 마.
기존 트레이·등록·로그인·문서 기능을 보존하고 가짜 NAS와 실제 검증을 구분해 기록해줘. Viewer Tauri 빌드/설치/배포는 포함하지 않아.
```
