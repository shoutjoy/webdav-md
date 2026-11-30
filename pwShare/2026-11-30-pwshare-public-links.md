# pwShare 외부 주소·암호화 사본 공유

- 변경 ID: MDPRO-20261130-PWSHARE-PUBLIC
- 작성/확인일: 2026-11-30. 원본 `C:\CusorApps\Webdav_md\webdav-md`, 미커밋.
- 후속 작업: [innerShare·내부 링크](2026-11-30-innershare-document-links.md).
- 상태: 원본 구현·21회귀·Chrome 송/수신 및 기존 공유 5흐름·웹 빌드 완료. 공개 배포·운영 사이트·실제 NAS·휴대전화 미검증. Viewer 이식/frontend/네이티브 빌드/설치 모두 미실행.

## 요청과 원인

사용자 캡처에는 `http://localhost:5173/?pwShare=<id>`가 생성되어 메신저로 전달된다. 받는 사람의 localhost는 송신자의 PC가 아니므로 접근할 수 없다. ID 역시 송신자의 로컬 `/api/webdav-shares` 저장소에만 있으므로 호스트 문자열만 공개 사이트로 바꾸어도 조회되지 않는다. 최초 작업의 pwShare gate 검사는 서버 응답을 모의한 것이므로 실제 외부 공유를 증명하지 못했다.

완료 기준: 로컬에서 외부 공개 HTTPS 주소로 암호화 링크를 만들고, 송신자와 분리된 수신자가 NAS 로그인/송신자 서버 없이 비밀번호로 생성 시점 문서 사본을 연다. 기존 서버 기반 pwShare query URL, innerShare/openShare 및 내부 링크는 보존한다. 공개 페이지 배포는 별도 단계이며 미배포 상태에서 성공을 가장하지 않는다.

## 실제 구현과 호출 순서

1. `src/components/ShareDialog.jsx`: 기존 3개 모드/기본 pwShare/비밀번호/닫기/생성/복사 유지. pwShare에 `공유 페이지 주소` URL 입력 추가. 초기값은 `VITE_PUBLIC_SHARE_URL`, 공개 HTTPS에서 실행 중이면 현재 앱 경로, 그 외는 이 저장소 remote·Pages workflow에 대응하는 `https://shoutjoy.github.io/webdav-md/`. 주소·비밀번호 변경 시 오래된 결과 제거. 생성 중 두 입력 비활성화. 사본의 수정/상대 이미지 제한을 안내한다.
2. `src/App.jsx:createFileShare`: pwShare가 로컬/내부 주소에서 실행되거나 대상 공유 페이지가 다른 경우 로컬 API ID를 발급하지 않고 `createPortablePasswordShare` 실행. 원래 공개 서버와 같은 페이지이면 기존 API 방식을 우선 유지. API HTML 200/404/405 서버 부재일 때만 암호화 사본으로 대체. JSON 인증/서비스 오류는 보존.
3. `src/passwordShare.js:publicShareBase/isLocalShareLocation`: query/hash 제거, 공개 HTTPS 주소 요구, URL 내 계정과 localhost/loopback/일반 내부 IP 거부. 내부 호스트 DNS를 전부 판별하는 서비스가 아니며 이름의 실제 접근성은 공개 페이지 검사로 확인한다.
4. `ensurePasswordSharePage`: 대상 base의 `mdpro-share-capabilities.json`을 10초 제한, `credentials:omit`, `referrerPolicy:no-referrer`, `cache:no-store`로 읽어 `passwordSnapshotVersion:1` 확인. 구버전/HTML/404/접속 실패이면 업데이트·연결 안내를 출력하고 링크 생성 성공 표시를 하지 않는다. 다른 호스트일 경우 CORS 허용이 필요하다. 이 검사는 버전 표식을 확인하며 전체 운영 앱 흐름 검증을 대체하지 않는다.
5. `public/mdpro-share-capabilities.json`: Vite public 자산으로 배포 포함. 뷰어 JS와 함께 배포해야 한다. 별도 의존성/서버/클라우드 저장소 추가 없음.
6. WebDAV에 **저장된** MD/Markdown/TXT만 읽어 `{name,content}` whitelist로 암호화한다. 현재 편집 중 미저장 원문을 몰래 저장하거나 원본을 수정하지 않는다. 원문 UTF-8 35,000바이트/전체 URL 48,000자 제한. 큰 문서에는 외부 공유 서버를 안내한다.
7. `passwordSnapshotUrl`: Web Crypto PBKDF2-SHA256 310,000회, 무작위 salt 16바이트로 AES-GCM 256비트 비추출 키 도출. 매 생성 IV 12바이트, 버전 AAD `MDpro:pwShare:v1`, 기본 GCM 인증 태그 적용. `#pwShare=v1.<salt>.<iv>.<ciphertext+tag>` 구성. 파일명/본문 모두 암호화. NAS URL/계정/비밀번호/공유 비밀번호를 링크에 직렬화하지 않는다. fragment는 HTTP 요청에 전송되지 않는다. 공개 주소에는 암호문 링크만 전달한다.
8. `src/main.tsx:ApplicationRoute`: pwShare fragment 인식 및 기존 query 모드 유지. `ShareViewer`가 구조 검사 후 비밀번호 gate를 먼저 표시하고 `readPasswordSnapshot`으로 브라우저 안에서 복호화. 오입력/변조 오류를 gate 안에서 표시하여 다시 입력 가능. 새로고침하면 다시 잠긴다. 기존 MarkdownIt `html:false` 유지, 수식/인쇄 렌더러 수정 없음.

## 제품상 차이와 제한

- 공개 서버 API 기반 링크: 기존 동작 유지, 원격 원본을 서버가 조회한다.
- 암호화 사본: NAS/송신자 서버가 없어도 열 수 있지만 생성 이후 수정·상대 이미지/상대 파일을 포함하지 않으며 중앙 회수/만료 기능이 없다. 링크를 가진 사람은 비밀번호를 오프라인 추측할 수 있으므로 비밀번호 강도에 의존한다. 보안 감사를 완료했다는 의미는 아니다.
- 캡처의 기존 localhost 링크는 이미 만들어진 로컬 ID이므로 자동 변환할 수 없다. 최신 공개 뷰어 배포 후 링크를 새로 만들어 보내야 한다.
- 기존 innerShare 로컬 주소 처리 방식은 이 작업의 변경 대상이 아니다. 내부 링크는 기존 로그인 후 원본 열기 방식 유지.

## 검증 결과

- `node --test tests/passwordShare.test.mjs tests/documentLinks.test.mjs tests/linkModalPersistence.test.mjs`: 21개 통과. 최초 테스트의 base 경로 기대값에서 trailing slash를 잘못 제거해 1건 실패했으며 기대값 수정 후 전체 통과.
- 암호화 회귀: 한글·이모지 왕복, 동일 문서/비밀번호로 다른 salt/IV, 빈 비밀번호 거부, 오입력 및 암호문 변조 거부, 지원하지 않는 버전/잘린 링크/크기 제한, 공개 주소·버전 표식 검사.
- `node tests/passwordShare.browser.cjs`: 빌드된 실제 React 공유창에서 localhost → 공개 HTTPS base의 pwShare fragment 생성. 구버전 표식일 때 성공 표시 금지 확인. 생성 후 송신자 브라우저 context를 닫고, 세션/계정이 없는 별도 recipient context에서 오입력 차단 → 올바른 암호로 한글 문서 표시 → 새로고침 잠금 확인. 수신자 NAS/API 요청 0건. NAS와 공개 자산은 Playwright 모의 route로 공급했으며 실제 메신저/휴대전화/인터넷 공유 증거는 아니다.
- `node tests/innerShare.browser.cjs`: 기존 innerShare HTML 대체, 내부 원본 선택, openShare 호환, 서버 기반 pwShare gate, 손상 링크 안내 5흐름 통과.
- `npm run build`: 통과, 기존 큰 JS 청크 경고. `node --check src/passwordShare.js`, `git diff --check`: 통과.
- 운영 `mdpro-share-capabilities.json` 읽기 시도는 이 실행 환경에서 DNS `알려진 호스트가 없습니다`로 실패. 웹 열기 도구도 접근 실패. 운영 배포 상태는 확인되지 않았고 이번 변경을 배포하지 않았다. 기존 PWA는 network-first이며 이번에는 service worker 수정 없음.

## Viewer 차이와 Tauri 계획

대상 `C:\CusorApps\md-viewerVscode\md_viewer`의 `js/` 검색에서 `pwShare`/`webdav-shares` 대응 구현을 찾지 못했다. Viewer의 문서 링크 도구/네이티브 파일 열기와 WebDAV의 React 호스트/API는 다르므로 전체 파일을 복사하면 안 된다. 선택 이식 시 공개 웹 뷰어 호스팅, Tauri Web Crypto, clipboard/외부 URL 열기부터 확인한다. 대상 소스 수정·문서 사본·웹 이식·frontend 준비·네이티브 빌드·설치 검사 미실행. 이번 WebDAV 호스트/공개 자산 변경은 Viewer Tauri 재빌드 대상이 아니다. 빌드 대기 목록 ID는 MDPRO-20261130-PWSHARE-PUBLIC.

## 공개 사이트 반영 명령

```text
WebDAV 공유 수정만 구분해서 커밋·푸시하고 GitHub Pages 배포까지 진행해줘.
기존 표 CSV/Mermaid 등 다른 변경은 포함하지 말고, innerShare/내부 링크 선행 수정과
pwShare 암호화 모듈·버전 표식·테스트·개발 문서는 포함해줘.
공개 사이트에서 버전 표식과 로그인 없는 pwShare 비밀번호 열기를 확인해줘.
```

## 상대 앱 재명령 프롬프트

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 AGENTS.md와
C:\CusorApps\Webdav_md\webdav-md\pwShare\2026-11-30-pwshare-public-links.md를 읽어줘.
실제 문서 링크/네이티브 열기 구조와 공개 뷰어 호스팅 선행 조건을 조사한 뒤
필요한 pwShare 암호화 사본 기능만 선택 이식해줘. 계정이나 공유 비밀번호를 URL에 넣지 말고,
기존 링크·파일 열기를 보존하며 잘못된 비밀번호/변조/한글/별도 수신자·공개 base 경로를 검증해줘.
Viewer 이식 문서/목록/Tauri 대기 상태를 갱신해줘. 이번에는 Tauri 빌드·설치·외부 배포를 하지 않아.
```

## 후속: 공유 원문 다운로드

[내부 링크 현재 문서 이동·공유 MD 다운로드](2026-11-30-internal-navigation-share-download.md)에서 인증/복호화 후 `.md 다운로드` 버튼을 추가하고 실제 원문 다운로드를 검증했다. 공개 사이트 배포는 별도 단계다.
