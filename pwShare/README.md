# pwShare · NAS 외부 문서 공유

NAS에서 공유 웹페이지와 원문 사본을 제공한다. 수신자는 NAS 계정 없이 링크와 선택적인 공유 비밀번호로 문서를 읽고 `.md`를 내려받는다. 작성자 PC를 종료해도 NAS 서비스가 실행 중이면 공유가 유지되는 구조다.

## 문서 목록

| 문서 | 내용 |
| --- | --- |
| [NAS 기술 기획](NAS_EXTERNAL_SHARE_PLAN.md) | 제품 범위, 구조, API 초안, 단계별 확장 계획 |
| [독립 공유 서버 구현 기록](2026-11-30-nas-share-service.md) | 실제 코드·설계 차이·검증·상대 앱 이식 프롬프트 |
| [기존 innerShare·내부 링크](2026-11-30-innershare-document-links.md) | 기존 공유/문서 연결 동작 |
| [기존 pwShare 암호화 링크](2026-11-30-pwshare-public-links.md) | URL fragment 암호화 사본 |
| [내부 이동·원문 다운로드](2026-11-30-internal-navigation-share-download.md) | 인증 후 다운로드·문서 간 이동 |
| [공유 링크 복사 옵션](2026-11-30-share-copy-options.md) | 일반/Markdown 복사·이름·복사 후 닫기 |

## 이번에 사용할 수 있는 기능

- 독립 Node HTTP 서비스와 SQLite 저장. Vite 실행이나 GitHub Pages 없이 동작한다.
- 무작위 짧은 공유 URL, 비밀번호 또는 공개 링크, 1/7/30일 및 만료 없음.
- 인증된 발행·공유 목록·공유 중지. 기존 수신자 세션도 중지 후 접근 불가.
- 읽기 전용 반응형 뷰어, 공통 MathRender/MathJax 수식, Mermaid 도표, 표·코드.
- UTF-8 원문 바이트를 그대로 `.md`로 다운로드. BOM·CRLF 보존.
- MDpro 파일 공유창의 **NAS 외부 공유** 탭. 기존 세 가지 모드와 복사 옵션 유지.

현재 공유는 생성 시점 사본이다. 원본 자동 동기화·이미지 첨부/ZIP은 후속 범위다. 상대 이미지·외부 이미지는 자동 로드하지 않고 대체 안내를 표시한다. 상대 파일 링크는 비활성 링크로 표시하며 원문 다운로드에는 입력된 경로가 그대로 남는다. 인쇄/PDF 전용 기능은 추가하지 않았다.

## 로컬 실행

Node.js 24.12 이상 24.x가 필요하다. 별도 npm 의존성은 뷰어 자산을 준비할 때만 사용하고 서버 실행은 Node 내장 HTTP/crypto/SQLite만 사용한다. 검증 환경은 Node 24.12.0이며 SQLite 실험 API 경고가 표시된다.

저장소 루트에서 PowerShell로 실행한다.

```powershell
npm ci --prefix pwShare/service --ignore-scripts
npm run build --prefix pwShare/service

$env:PWSHARE_OWNER_KEY = node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
$env:PUBLIC_BASE_URL = 'http://127.0.0.1:8080'
$env:PWSHARE_DEV_HTTP = '1'
$env:ALLOWED_ORIGINS = 'http://localhost:5173,http://127.0.0.1:5173'
$env:PORT = '8080'

# 발행 키는 MDpro의 '발행 키' 입력에 사용한다. 공유 링크와 함께 전달하지 않는다.
$env:PWSHARE_OWNER_KEY
node pwShare/service/server.mjs
```

실행 후 `http://127.0.0.1:8080/healthz`가 `{"ok":true}`를 반환한다. 홈(`/`)은 링크 접속 안내 페이지다. 실제 문서는 발행한 `/s/<token>`에서 연다. 별도 터미널에서 기존 `npm run dev`를 실행하고 공유창 → NAS 외부 공유에서 서버 주소·발행 키를 입력한다.

로컬 HTTP는 loopback에서만 허용한다. 외부 수신자를 위한 설정은 HTTPS 주소가 필요하다. 다른 PC의 `127.0.0.1`은 작성자의 서버가 아니므로 로컬 테스트 링크를 외부에 전달하지 않는다.

발행 키는 브라우저 메모리에만 있으며 앱 재로딩 후 다시 입력한다. 공유 서버 주소만 localStorage에 보관한다. 키를 잊었다면 서버 환경의 키를 교체하고 재시작한다. 이미 발행된 수신자 링크는 별도 중지 전까지 유지된다.

## NAS 컨테이너 설치

컨테이너 지원 NAS를 전제로 한 실행 파일을 제공한다. 실제 NAS 모델/OS/CPU·설치 지원과 도메인은 아직 확인하지 않았다.

1. 저장소를 NAS 작업 디렉터리에 준비한다. `pwShare/`만 복사하면 공통 수식 자산 경로가 없으므로 빌드할 수 없다. Docker build context는 저장소 루트다.
2. `pwShare/.env.example`을 `pwShare/.env`로 복사한다. 다음 값을 직접 설정한다.
3. 저장소 루트에서 `docker compose -f pwShare/compose.yaml up -d --build`를 실행한다.
4. NAS의 HTTPS 역방향 프록시에서 공유 도메인을 `http://127.0.0.1:8080`으로 전달한다. 컨테이너형 프록시라면 앱과 같은 Docker 네트워크에서 `http://pwshare:8080`을 사용하도록 별도 연결한다. 프록시 컨테이너 안의 localhost는 NAS 호스트가 아니다.
5. 외부망에서 `/healthz` 및 실제 공유 링크 열람/다운로드를 검증한다.

| 환경 변수 | 예시/의미 |
| --- | --- |
| `PUBLIC_BASE_URL` | `https://share.example.com` — 경로·쿼리 없는 외부 HTTPS origin |
| `PWSHARE_OWNER_KEY` | 무작위 32바이트 이상으로 생성한 비밀 키. 최소 문자열 길이 32자 검사 |
| `ALLOWED_ORIGINS` | 작성자 앱의 정확한 origin을 쉼표로 나열. 예: `http://localhost:5173,https://editor.example.com` |
| `DATA_DIR` | 컨테이너는 `/data` 고정, 직접 실행은 `pwShare/service/data` 기본 |

`PUBLIC_BASE_URL`과 MDpro에 입력한 서버 주소가 같아야 한다. 서버가 잘못된 origin의 링크를 반환하면 클라이언트가 생성을 실패로 표시한다. HTTPS 인증서는 NAS 프록시에서 종료한다. 경로 기반 `/share/` 배포는 현재 지원하지 않으며 공유 전용 호스트 이름을 사용한다.

Compose는 NAS loopback 8080에만 포트를 노출한다. 서비스는 비특권 사용자, 읽기 전용 컨테이너 루트, 전용 영속 볼륨, 512 MiB 메모리 제한으로 실행하도록 구성했다. 포트 전달·공인 IP/CGNAT·DDNS·인증서 발급은 실제 NAS 환경에 맞춰야 한다. NAS 관리/WebDAV 포트를 이 공유 서비스 대신 외부에 노출하지 않는다.

Docker CLI는 있지만 이 작업 환경에서는 Docker 엔진 연결이 실패했다. Compose 구문 검사만 통과했으며 이미지 빌드·컨테이너 구동·NAS 설치가 검증됐다는 뜻은 아니다.

## 보안·운영 기준

공유 서버에는 WebDAV 자격정보를 업로드하지 않는다. 원문 사본은 서버가 읽을 수 있으므로 NAS 디스크/백업 접근 권한과 암호화를 별도로 적용한다. 전송은 HTTPS로 보호한다.

공유 암호는 Node 내장 scrypt(`N=2^17,r=8,p=1`, 개별 salt)로 저장한다. 외부 네이티브 Argon2 의존성을 추가하지 않으면서 [OWASP의 scrypt 대안 기준](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)을 적용했다. 서버 전체에서 KDF 한 건만 실행하고 동시 요청은 429로 재시도 안내한다. 수신자 세션은 30분 이내의 HttpOnly/SameSite=Strict 쿠키이며 운영 HTTPS에서는 Secure를 적용한다.

초기 제한은 문서당 5 MiB, 1,000개, 원문 합계 256 MiB, 비밀번호 8~256자다. 만료일은 API에서 최대 365일까지 허용한다. 만료·중지 후 24시간 유예를 지나면 시간별 정리 작업에서 해당 DB 레코드를 삭제한다. SQLite 파일의 물리 크기는 즉시 줄지 않을 수 있으며 보안 삭제를 보장하지 않는다.

현재 속도 제한은 소켓 IP와 공유 단위다. 전달된 X-Forwarded-For를 신뢰하지 않는다. 따라서 역방향 프록시 뒤의 사용자는 IP 제한을 공유한다. 초기 소규모 운영 기준은 일반 요청 600회/분, unlock IP 20회/분·공유 10회/분이다. 사용자 수가 늘면 신뢰할 프록시를 명시한 실제 IP 처리를 추가 설계해야 한다.

앱 로그는 토큰/암호/본문을 출력하지 않는다. NAS 프록시 로그도 `/s/<token>`, `/api/v1/public/<token>/...`에서 토큰을 마스킹하거나 해당 접근 로그를 제외해야 한다. 외부 분석 스크립트는 사용하지 않는다. 정적 자산은 로컬 vendor로 제공하며 사용자 이미지 자동 요청도 하지 않는다.

공유 중지는 서버의 이후 접근을 막는다. 이미 내려받은 원문이나 화면에 표시된 내용을 회수할 수는 없다.

### 백업·복원

- 현재 문서 바이트·메타데이터·세션이 하나의 SQLite DB에 저장돼 사본 발행은 단일 트랜잭션이다.
- NAS에서 컨테이너를 중지한 뒤 영속 볼륨 전체를 백업하는 방식을 기본으로 한다. 실행 중 `.sqlite` 파일 하나만 복사하지 않는다. 온라인 백업 기능은 이번 범위에서 제공하지 않는다.
- 복원은 서비스 중지 상태에서 빈 대상 볼륨에 DB를 복사한다. `.env`의 발행 키도 별도 안전하게 보관한다.
- **과거 백업 복원 후 서버를 공개하기 전에 모든 복원 링크를 중지한다.** 다음 명령은 복원한 `/data/shares.sqlite`의 공유를 비활성화하고 수신자 세션을 삭제한다. 새 문서는 소유자가 다시 발행한다.

```sh
docker compose -f pwShare/compose.yaml run --rm --no-deps pwshare node --input-type=module -e 'import { DatabaseSync } from "node:sqlite"; const db=new DatabaseSync("/data/shares.sqlite"); db.exec("BEGIN; UPDATE shares SET revoked_at=1; DELETE FROM sessions; COMMIT;"); db.close();'
```

백업/복원 명령의 실제 NAS 실행은 미검증이다. `revoked_at=1`인 복원 레코드는 다음 정리 작업에서 제거되며 새로 발행해야 한다.

## 검증 명령

저장소 루트에서 실행한다.

```powershell
node --test pwShare/service/test/service.test.mjs tests/nasShareClient.test.mjs tests/passwordShare.test.mjs tests/shareCopy.test.mjs tests/documentLinks.test.mjs tests/markdownMathPlaceholders.test.mjs
npm run build
node pwShare/service/test/browser.mjs
node tests/passwordShare.browser.cjs
node tests/innerShare.browser.cjs
node tests/shareCopy.browser.cjs
node tests/internalDocumentLinks.browser.cjs
git diff --check
```

브라우저 스크립트는 Chrome과 Playwright가 필요하다. `PLAYWRIGHT_MODULE` 환경 변수로 설치된 Playwright 경로를 지정할 수 있다. NAS 서비스 테스트는 임시 DB와 실제 로컬 HTTP 서버를 사용하지만 원본 WebDAV 응답은 fixture다. 실제 NAS·인터넷·물리 모바일 검증과 구분한다.
