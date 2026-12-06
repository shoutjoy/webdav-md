# WebDAV 개발 서버 실행 앱

`WebDAV-Launcher.exe`를 더블 클릭하고 **WebDAV 시작하기**를 누르세요.
`npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`를 실행하고 준비가 끝나면
`http://127.0.0.1:5173/`를 기본 브라우저에서 엽니다. WebDAV 로그인 후 폴더 트리와 문서 편집기를 함께 사용하는 메인 앱입니다.

- **시작 메뉴 등록 / 해제**: 현재 사용자 시작 메뉴 → 모든 앱 → WebDAV에 바로가기를 추가하거나 제거합니다. 바로가기는 서버 시작까지 실행합니다.
- **마우스 오른쪽 메뉴 등록 / 해제**: 폴더, 폴더 빈 공간, 바탕 화면에 `WebDAV 실행`을 추가하거나 제거합니다. Windows 11에서는 **더 많은 옵션 표시**에 나타날 수 있습니다. 선택한 파일을 여는 연결 프로그램 기능은 아닙니다.
- **작업 표시줄 등록 안내**: 실행 앱이 열린 상태에서 작업 표시줄의 앱 아이콘 우클릭 → **작업 표시줄에 고정**을 직접 선택하세요. 해제도 같은 메뉴에서 합니다. 고정된 아이콘은 실행 앱을 엽니다. Windows의 직접 고정 API는 별도 제한이 있어 자동 고정을 사용하지 않습니다.
- **창을 닫아도 시스템 트레이에서 백그라운드 실행**: 시작 버튼 아래 체크박스이며 기본값은 켜짐입니다. 켜져 있으면 닫기(X)를 눌러도 서버가 유지되고 알림 영역의 WebDAV 아이콘으로 숨겨집니다. 트레이 아이콘 더블 클릭 또는 **작업 공간 열기**로 창을 다시 엽니다. EXE를 다시 실행해도 기존 창을 엽니다. 체크 상태는 `%LOCALAPPDATA%\WebDAV-MDpro-Launcher\background-enabled.txt`에 저장됩니다. Windows 종료 후 자동 시작 기능은 아닙니다.
- **완전 종료**: 트레이 아이콘 우클릭 → **완전 종료**를 선택하면 이 실행 앱에서 시작한 서버와 앱을 함께 종료합니다. 백그라운드 실행을 해제하면 닫기(X)도 완전 종료합니다.
- **서버 중지**: 창 또는 트레이 메뉴에서 이 실행 앱이 시작한 서버 프로세스만 종료합니다. 기존 서버가 포트를 사용 중이면 별도로 종료한 뒤 시작하세요.
- **접속 정보 설정**: WebDAV 서버 주소·아이디·비밀번호를 한 번 입력하고 저장하세요. 비밀번호는 현재 Windows 사용자 계정으로 암호화해 로컬에 저장합니다. 자동 접속이 켜져 있으면 이후 웹 앱 시작 시 이 정보를 사용해 접속하고, 꺼져 있으면 입력만 채워 줍니다. 설정 창에서 삭제할 수 있습니다. 웹 로그인 화면에서 저장을 선택해 정상 접속해도 같은 저장소에 기록됩니다.
- **프로젝트 폴더 선택**: `package.json`과 루트 `start-dev.bat`가 있는 `webdav-md` 폴더를 선택합니다. 설정은 `%LOCALAPPDATA%\WebDAV-MDpro-Launcher\project-path.txt`에 저장됩니다.

기본 배치는 `webdav-md/dist_exe/`입니다. EXE를 이동하면 시작 메뉴·우클릭 등록을 기존 위치에서 해제하고 새 위치에서 다시 등록하세요. 등록 버튼을 누르기 전에는 OS에 등록하지 않습니다.

필수 환경: Windows, .NET Framework 4.x, PATH에 등록된 Node.js/npm, 프로젝트 소스와 설치된 npm 의존성. EXE는 Node.js나 웹 소스를 포함한 독립형 배포 앱이 아닙니다. 의존성이 없으면 프로젝트 폴더에서 `npm install`을 먼저 실행하세요.

BAT만 사용하려면 이 폴더의 `start-dev.bat`를 실행하세요. 콘솔에서 Ctrl+C로 종료합니다. BAT 직접 실행은 EXE의 폴더 선택 설정을 읽지 않습니다.

개발자 재빌드:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/windows-launcher/build.ps1
```

로컬 검증 기록: `self-test.txt`, `smoke-test.txt`, `registration-test.txt`, `local-login-test.txt`는 검사 실행 시 생성되며 Git에서 제외됩니다. 등록 검사는 임시 등록 후 해제하며 기존 등록이 있으면 중단합니다. 실제 작업 표시줄 고정은 사용자 선택이 필요하며 미실행입니다.

Microsoft 참고: [Pin your app to the taskbar](https://learn.microsoft.com/en-us/windows/apps/develop/windows-integration/pin-to-taskbar)

화면은 WebDAV의 슬레이트·인디고 색상을 사용한 카드 디자인입니다. 등록/해제는 각 카드 아래에서, 프로젝트 선택은 **폴더 변경**에서 실행합니다. 계정 정보가 표시될 수 있는 로컬 미리보기는 Git에 포함하지 않습니다.

이전 파일명 WebDAV-MDpro-Launcher.exe도 같은 WebDAV 메인 화면을 열도록 갱신했습니다. 기존 작업 표시줄 고정이 있다면 그대로 사용할 수 있습니다. 내부 설정/레지스트리 키 이름은 기존 등록 호환을 위해 유지합니다.
