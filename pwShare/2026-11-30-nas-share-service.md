# NAS 외부 공유 서버와 MDpro 연동

- 변경 ID: `MDPRO-20261130-NAS-SHARE-SERVICE`
- 작성·확인일: 2026-11-30. 원본 `C:\CusorApps\Webdav_md\webdav-md`. 시작 시 미커밋이며 진행 중 HEAD `8684dfc`에 주요 구현이 포함된 것을 확인했다. 이후 보완·이 문서는 미커밋이며 이번 대화에서 commit/push를 실행하지 않았다.
- 요청: 공유 관련 문서를 저장소의 `pwShare/`로 정리하고 NAS 공유 개발 진행.
- 상태: 독립 서버·수신자 뷰어·MDpro 연동 구현, 로컬 API/Chrome 검증. NAS/외부망 배포·Docker 이미지 실행·Viewer 이식·Tauri 빌드 미실행.
- 선행 기획: [NAS_EXTERNAL_SHARE_PLAN.md](NAS_EXTERNAL_SHARE_PLAN.md). 설치/운영: [README.md](README.md).

## 사용자 동작과 변경 이유

기존 pwShare는 로컬에서 URL fragment 암호화 사본을 만들거나 Vite middleware를 사용했다. NAS 주소를 입력하는 것만으로 별도 서버에 발행되지 않았다. 이번에는 공유창에 `NAS 외부 공유`를 추가하고 저장된 문서 바이트를 독립 서버에 업로드해 `/s/<token>` 링크를 반환한다.

받는 사람은 NAS 로그인 없이 공유 암호로 문서를 열고 원문 `.md`를 내려받는다. 암호 사용은 기본 체크, 만료는 기본 7일이다. 작성자에게는 목록·중지 버튼을 제공한다. 기존 pwShare·innerShare·내부 링크와 일반/Markdown 복사·이름·복사 후 닫기는 보존한다.

공유 대상과 현재 편집 문서가 같고 미저장 상태이면 `미저장 변경을 제외하고 NAS에 저장된 원문을 공유합니다.`를 체크해야 발행한다. 원본 저장 실패를 성공으로 취급하지 않으며 미저장 버퍼를 자동 공개하지 않는다.

## 실제 구현

| 코드 | 주요 함수·동작 |
| --- | --- |
| `pwShare/service/server.mjs` | `createShareService`: 독립 HTTP/SQLite 서버. `owner`, `active`, `authorize`로 발행/만료/중지/수신자 세션 검사 |
| 위 파일 `passwordKey`, `rate` | salt+scrypt, 1건 KDF admission, 한도 있는 rate bucket, unlock IP/공유 제한 |
| 위 파일 발행 POST | UTF-8·확장자·크기·만료 검증 → 필요 시 KDF → 용량 재확인 → 원문 BLOB/메타 단일 INSERT → 무작위 24바이트 URL |
| 위 파일 다운로드 | 문서와 동일한 권한 검사 후 저장 바이트·Content-Disposition filename* 반환. URL/제목만으로 원문 접근 불가 |
| `pwShare/service/static/viewer.js` | `load`, `render`: 비밀번호 gate, 원문 읽기, 공통 MathRender → MarkdownIt → DOMPurify → Mermaid → MathJax. 렌더 버전 검사와 제한된 엔진 대기 |
| `static/math-setup.js` | 자체 제공 SVG MathJax, 자동 typeset 중지, 코드/R 멤버 제외, TeX 패키지 제한 |
| `static/index.html`, `style.css` | 모바일 공유 화면, 생성/만료 시각·사본 안내·다운로드. 인쇄/PDF 기능 추가 없음 |
| `pwShare/service/build.mjs` | pinned npm 의존성의 브라우저 자산과 기존 공통 수식/MathJax 자산·라이선스를 vendor로 준비 |
| `src/nasShareClient.js` | URL 정규화, capability, 발행·목록·중지. 업로드 body에 WebDAV 정보 없음. 외부 origin으로 유도하는 응답 URL 거부 |
| `src/App.jsx:createFileShare` | NAS 분기에서 저장 원문 binary 읽기·미저장 확인·클라이언트 호출. 기존 공유 경로 유지 |
| `src/components/ShareDialog.jsx` | NAS 서버 주소·메모리 전용 키·암호·만료·목록·중지. 기존 제어 보존, 작은 화면에서 scroll 가능 |
| `pwShare/Dockerfile`, `compose.yaml` | 정적 자산 빌드 단계 + Node 내장 모듈만 쓰는 실행 단계. 전용 영속 볼륨·내부 포트·healthcheck |

의존성은 서비스의 별도 `package.json`/`package-lock.json`에서 `markdown-it 15.0.0`, `DOMPurify 3.5.0`, `Mermaid 12.4.0`으로 고정했다. 루트 dependency/lock은 바꾸지 않았다. 생성 vendor·실제 DB·운영 `.env`는 Git 제외. Docker context에서도 `.env`, 원본 계정 저장소, 런타임 DB와 node_modules를 제외한다.

서버는 고정된 `PUBLIC_BASE_URL`만 URL 생성에 사용한다. 요청 Host나 forwarded 헤더로 링크를 만들지 않는다. 발행 키가 없거나 HTTPS 조건이 잘못되면 시작 단계에서 실패한다. CORS 허용 목록은 인증의 대체 수단이 아니다.

### 기획에서 구체화된 차이

- 사본을 파일+SQLite로 이원 저장하는 대신 문서 BLOB까지 SQLite 한 행에 저장했다. 단일 문서 5 MiB/총 256 MiB의 소규모 범위에서 파일 이동과 DB commit 사이 불일치를 없앤다. 대규모 첨부는 후속 object 저장 계층으로 분리한다.
- Argon2 네이티브 추가 의존성 대신 Node 내장 scrypt `N=131072,r=8,p=1`을 사용한다. 검증 시 최대 메모리 192 MiB·한 건 동시 실행. 이는 [OWASP scrypt 대안 기준](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)에 맞춘 선택이다.
- 초기에 단일 관리자 발행 키를 사용한다. 키는 번들·URL·브라우저 영구 저장에 넣지 않는다. 서버 주소만 로컬 저장한다. 다중 사용자/OIDC는 후속이다.
- 원문 업데이트/revision 교체, 첨부 ZIP, 원본 연동, idempotency key는 이번 구현에서 제외했다. revision은 1이며 재발행하면 새 URL을 만든다.
- 온라인 백업 UI는 제공하지 않는다. 정지 백업/복원 후 전체 링크 중지 절차를 운영 문서에 명시했다.

### 공유 복사 알림 레이어 보정

회귀 검사에서 기존 다중 창 CSS의 `.webdav-shell > .fixed.inset-0 { z-index:160; }` 때문에 공유창이 toast z-140보다 위에 올라가는 것을 확인했다. `src/App.jsx`의 toast만 z-180으로 조정했다. 창 CSS나 기존 제어는 제거하지 않았다. 기존 공유 복사 회귀를 재실행한다.

### 수식·도표와 원문 보존

공유 보기에도 `docs/MATH_RENDER_RULES.md` M-01~M-13에 따른 기존 공통 `MathRender`를 복사 없이 빌드 시 동일 원본에서 가져온다. 공통 파일 자체는 변경하지 않았다. BOM은 렌더링용 문자열 맨 앞에서만 제거하고, 저장·다운로드 바이트는 유지한다. 코드·R 멤버 달러·일반 괄호를 보호한다.

MathJax는 원본 공유 DOM에서 실행하고 렌더 버전 및 준비 대기 제한을 둔다. 엔진 실패 시 본문을 비우지 않는다. DOCX/인쇄/PDF 경로는 이번에 변경하지 않았다. 공통 수식 소스가 바뀌면 NAS 이미지의 vendor 자산도 다시 빌드해야 한다. 캐시는 no-store다.

Mermaid 12에서는 diagram별 htmlLabels보다 최상위 htmlLabels가 우선함을 실제 검사로 확인해 최상위도 false로 설정했다. strict 모드와 정화를 적용하고 foreignObject를 제거한다. 지원되지 않거나 위험한 도표는 원문 코드를 남긴다. 사용자 이미지 요청은 전부 대체 텍스트로 바꾸고 상대 파일 링크는 비활성화한다.

## 문서 정리

이전 `docs/mdpro-development/NAS_EXTERNAL_SHARE_PLAN.md`와 공유 변경 문서 4개를 이 폴더로 이동했다. 기존 개발 목록·Tauri 목록과 문서 간 상대 링크·재명령 절대 경로를 갱신했다. 공유 문서의 원본 위치는 이제 `pwShare/`이며 개발 기록 인덱스는 해당 문서로 연결한다. 문서 정리를 이유로 상대 앱 소스나 배포를 실행하지 않았다.

## 검증 기록

- API/클라이언트/기존 링크·수식 회귀: `node --test pwShare/service/test/service.test.mjs tests/nasShareClient.test.mjs tests/passwordShare.test.mjs tests/shareCopy.test.mjs tests/documentLinks.test.mjs tests/markdownMathPlaceholders.test.mjs` — 38개 통과.
- API는 임시 SQLite와 실제 로컬 HTTP로 검사했다. 권한 없는 발행, 잘못된 origin, 미인증 제목/원문/다운로드 차단, 암호 오입력, 한글 filename*, BOM/CRLF/이모지 원문 바이트 일치, 세션/문서 재시작 보존, 만료·중지·재시작 유지, 제한·경로 탈출·설정 검사를 포함한다.
- `node pwShare/service/test/browser.mjs` — 실제 빌드 React 공유창 → 독립 HTTP API 발행 → 작성자 context 종료 → 별도 수신자 context의 비밀번호 gate/오입력/성공/다운로드 → 목록·중지 → 기존 수신자 차단까지 통과. WebDAV 응답만 fixture이고 공유 API는 모의하지 않았다.
- 같은 Chrome 검사에서 390px 가로 overflow 없음, 통계 별표/일반·이중 이스케이프·분수·합계·정렬 등 8개 이상 MathJax 실제 조판, Mermaid 시작→완료 SVG/한글 레이블, 표·R 코드·멤버 보존, script/img 실행 차단, 외부 요청 0건을 확인했다.
- 테스트 중 발견한 BOM으로 첫 Markdown 제목이 일반 문장이 되는 문제와 Mermaid의 HTML 레이블 제거 문제를 수정했다. 브라우저 테스트 harness의 WASM MIME 누락도 보완했다. 서버 파일 손상/네트워크 실패가 원문 전체 삭제로 이어지지 않도록 fallback을 유지한다.
- 실제 모바일 캡처: `.tmp/pwshare-browser/recipient-mobile.png` (Git 제외). 브라우저 캡처이며 실제 휴대폰 검증은 아니다.
- `npm run build --prefix pwShare/service` — 자체 제공 자산 준비 통과. `npm run build` — WebDAV 빌드 통과, 기존 큰 청크 경고 존재.
- 기존 `passwordShare.browser.cjs`, `innerShare.browser.cjs` 통과. `shareCopy.browser.cjs`에서 발견한 위 toast 레이어 문제를 보정한 뒤 4흐름 모두 통과했다. `internalDocumentLinks.browser.cjs`의 실제 편집기 문서 이동·미저장 보호·다른 서버 차단 3흐름도 통과했다.
- Docker Compose config 검사 통과. Docker 엔진 연결은 실패하여 Docker 이미지 빌드/컨테이너 실행은 미검증. NAS/외부 HTTPS/프록시/공인망/물리 모바일/실측 성능/백업 복원 미검증.

## 상대 앱 대응과 Tauri 상태

| WebDAV 원본 | Viewer 조사 범위/차이 | 상태 |
| --- | --- | --- |
| React ShareDialog/App + NAS HTTP client | `C:\CusorApps\md-viewerVscode\md_viewer\js`의 비축소 JS에서 pwShare/webdav-shares/NAS 외부 공유 검색 일치 없음 | 대응 UI 확인 필요·미이식 |
| WebDAV binary 원문 읽기 | Viewer는 로컬 파일/네이티브 권한 경로에서 원문 바이트 취득 필요 | 선행 어댑터 필요 |
| 서버/공유 뷰어 | NAS 공통 서버로 배치 가능. Tauri 내부 웹 자산과 별도 배포 단위 | Viewer 빌드에 서버를 자동 포함하지 않음 |

상대 앱 전체 기능 부재를 증명한 조사는 아니다. Viewer 소스/문서·웹 이식·frontend 준비·네이티브 빌드·설치 앱 검증 미실행. 이번 WebDAV 호스트와 독립 서비스 변경으로 Viewer Tauri를 재빌드하지 않는다. 빌드 대기 ID는 `MDPRO-20261130-NAS-SHARE-SERVICE`다.

## 재명령 프롬프트

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 AGENTS.md와
C:\CusorApps\Webdav_md\webdav-md\pwShare\README.md 및
C:\CusorApps\Webdav_md\webdav-md\pwShare\2026-11-30-nas-share-service.md를 읽어줘.
실제 공유창과 로컬 원문 byte 읽기·네이티브 비밀 저장·외부 URL/clipboard 구조를 조사한 뒤
NAS 공유 공급자만 선택 이식해줘. 서버 프로토콜 v1은 재사용하고 WebDAV App 전체를 복사하지 마.
발행 키를 번들/URL/localStorage에 넣지 말고, 미저장 문서 선택·사본 기준을 명확히 해줘.
비밀번호·만료·공유 중지·독립 수신자 다운로드 바이트 일치와 기존 공유 기능을 검증해줘.
공유 기술문서는 pwShare 폴더에 기록하고 개발 목록/Tauri 대기 상태를 갱신해줘.
이번 명령에는 NAS 공개 배포나 Tauri 빌드를 포함하지 않아.
```
