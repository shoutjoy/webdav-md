# innerShare 이름 변경·정적 호스팅 오류·문서 내부 링크

- 변경 ID: MDPRO-20261130-INNERSHARE
- 작성/확인: 2026-11-30, 미커밋. 원본 `C:\CusorApps\Webdav_md\webdav-md`.
- 대상 `C:\CusorApps\md-viewerVscode\md_viewer`, 대상 문서 사본 작성·런타임 수정·빌드·설치·배포 없음.
- 상태: WebDAV 구현/자동 검사/빌드/Chrome 모의 WebDAV 검증 완료. 실제 NAS 및 운영 사이트 검증 미실행.

## 요청과 원인

문서 간 링크가 필요하나 openShare 생성에서 HTML을 JSON으로 파싱하면서 `Unexpected token '<'` 오류가 발생했다. 이후 사용자가 이름을 innerShare로 변경하도록 요청했다. `/api/webdav-shares`는 Vite dev/preview middleware에만 구현되어 있고 GitHub Pages 정적 배포에는 없다. 기존의 무조건적인 `response.json()`을 제거했다. 캡처의 운영 URL은 주어지지 않아 실제 운영 응답은 확인하지 않았다.

## 구현과 원본 보존

- `src/documentLinks.js`: `readShareResponse`가 JSON 오류와 HTML SPA/404/405 응답을 구분한다. HTML 200/404/405만 서버 부재로 분류하여 인증 실패와 서비스 장애를 사본 생성으로 덮지 않는다.
- `src/App.jsx:createFileShare`: innerShare 생성은 기존 API를 우선 사용한다. API가 없을 때 WebDAV에 저장된 MD/Markdown/TXT를 읽어 URL fragment `#innerShare=v1.<base64url>`에 `{name, content}`만 담는다. 연결 계정/비밀번호와 공유 비밀번호는 사본에 넣지 않는다. API의 JSON 실패나 pwShare 실패에는 이 대체 방식을 적용하지 않는다.
- `snapshotShareUrl`/`readSnapshotShare`: UTF-8/한글/이모지 왕복, 손상/버전 검사, JSON 바이트 35,000 및 URL 48,000자 제한. 생성 시점 사본이므로 최신 수정과 상대 이미지/파일은 포함되지 않는다. 링크 전체에 문서가 포함되며 별도 회수 기능은 없다. 크기가 크면 내부 링크 또는 공유 서버를 안내한다. 비공개 인증 원본과 사본을 UI 설명에서 구분한다.
- `internalDocumentUrl`: 앱 base 경로를 유지하고 `?document=<remotePath>&server=<WebDAV URL>` 생성. 공유 ID/기존 hash 제거. 앱은 연결 성공 후 같은 서버인지 확인하고 `handleOpenFile`로 원본을 연다. 기존 열기·저장 확인·JENA_DATA 접근 제한을 사용한다. 원문을 자동 수정/삽입하지 않는다. 문서 링크 삽입 도구에 복사한 URL을 넣어 연결한다.
- `src/components/ShareDialog.jsx`: pwShare/innerShare/내부 링크 3개 모드. 기본 pwShare 유지. 파일/모드 변경 시 오래된 결과·오류 제거. 생성 중 모드 전환 방지. 사본 한계와 인증 조건 설명.
- `src/components/FileExplorer.jsx`: 공유 버튼 title에 새 이름/내부 링크 표시, 기존 도구 보존.
- `src/main.tsx:ApplicationRoute`: `innerShare`와 기존 `openShare` query/fragment 모두 수용. hashchange/popstate를 감시하여 같은 탭에서 사본 링크로 이동해도 뷰어로 전환한다.
- `src/components/ShareViewer.jsx`: HTML 오류 안내, 사본 렌더링, 서버 기반 원본 공유 유지. MarkdownIt `html:false` 유지. 기존 openShare 모드를 innerShare로 표시.
- `src/shareServer.js`: 신규 공개 모드 innerShare, 기존 openShare POST/저장 데이터 인증 호환. pwShare 인증 유지. NAS fetch/암호화 저장 구조는 기존 코드 유지.
- 의존성 추가 및 mdpro 렌더러/수식/인쇄/PWA 자산 수정 없음. 작업 시작 시 존재한 표 CSV/개발 문서/Mermaid 관련 변경을 보존했다.

## 검증

- `node --check src/documentLinks.js`, `node --check src/shareServer.js`: 통과.
- `node --test tests/documentLinks.test.mjs tests/linkModalPersistence.test.mjs`: 17개 통과. 한글 경로/base URL/사본 왕복/크기/손상/HTML 오류와 JSON 인증 응답/기존 링크 삽입·저장 왕복 포함.
- `npm run build`: 통과. 기존 큰 청크 경고 있음.
- `node tests/innerShare.browser.cjs`: Chrome headless에서 빌드된 React 앱의 실제 공유창 → HTML API 대체 → 한글 Markdown 사본 표시, 인증된 내부 링크 원본 선택, 기존 openShare URL/innerShare 표시, pwShare 비밀번호 gate, 손상 링크 안내 5흐름 통과. API/NAS는 Playwright 모의 응답이며 실제 NAS/계정/운영 공유 서버 검증은 아니다. localhost 5188 접근 시간 초과로 dist 파일을 route.fulfill로 제공했다. iframe 내부 전체 MDpro 렌더링을 검사했다는 의미가 아니다.
- 최초 구현 시 운영 사이트 반영, 실제 NAS, 실제 공유 API의 생성/재시작 영속성, 모바일 실기기 미검증. 당시 pwShare는 공유 API 서버가 필요했다. 이후 [pwShare 외부 주소·암호화 사본 후속 수정](2026-11-30-pwshare-public-links.md)으로 정적 공개 뷰어에서 암호화 사본을 여는 경로를 추가했다. 공개 배포는 여전히 별도 단계다.

## 상대 앱 대응과 Tauri

Viewer의 `js/Imagetool/link-image-modal.js`는 독립적인 문서 링크 삽입 도구이다. Viewer에는 이 작업의 React `App/ShareDialog/ShareViewer` 및 Vite 공유 API와 같은 대응 계층을 확인하지 못했다. 전체 파일 복사나 `mdpro/` 경로 제거로 이식하면 안 된다. Viewer의 로그인/파일 열기·네이티브 경로 브리지와 외부 URL 처리부터 별도 비교한다. 이 작업은 WebDAV 호스트 계층 수정이며 Viewer 자산 변경이 없어 이번 Tauri 재빌드 대상이 아니다. 선택 이식은 별도 요청 후 진행한다.

빌드 대기 목록 ID: MDPRO-20261130-INNERSHARE. 웹 이식/프런트엔드 준비/네이티브 빌드/설치 검증 모두 미실행.

## 재명령 프롬프트

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 AGENTS.md와
C:\CusorApps\Webdav_md\webdav-md\pwShare\2026-11-30-innershare-document-links.md를 읽어줘.
Viewer의 실제 문서 열기·링크 삽입·Tauri 외부 URL 처리 구조부터 비교하고,
인증된 원본 문서 내부 링크와 innerShare 명칭/기존 openShare 호환을 필요한 범위만 선택 이식해줘.
정적 서버에는 공유 API가 없다는 선행 조건과 생성 시점 사본/원본의 차이를 유지해줘.
전체 파일을 덮어쓰지 말고 한글 경로, 저장 후 링크 열기, 기존 외부 링크와 pwShare 인증을 검증해줘.
이식 문서/목록/Tauri 대기 상태를 갱신해줘. 이번 명령에는 네이티브 빌드와 배포를 포함하지 않아.
```
