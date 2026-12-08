# 내부 링크 현재 문서 이동·공유 웹페이지 MD 다운로드

- 변경 ID: MDPRO-20261130-INTERNAL-NAV-DOWNLOAD
- 작성/확인일: 2026-11-30. 원본 `C:\CusorApps\Webdav_md\webdav-md`, 미커밋.
- 선행: [innerShare·내부 링크](2026-11-30-innershare-document-links.md), [pwShare 공개 링크](2026-11-30-pwshare-public-links.md).
- 상태: 원본 구현·회귀 24개·Chrome 3개 스크립트·웹 빌드 통과. 공개 사이트 배포/실제 NAS/휴대전화 미실행. Viewer 이식·frontend/네이티브 빌드·설치 미실행.

## 요청과 수락 기준

문서에 삽입한 내부 링크를 누르면 새 창/페이지 로드와 재로그인 없이 현재 WebDAV 연결로 대상 문서를 연다. 미저장 내용의 저장/Pass/취소 확인을 유지한다. 외부 문서를 웹페이지로 공유하고 비밀번호로 보호하는 기능이 있는지 점검하며, 공유 웹페이지에서 원본 `.md`를 다운로드하게 한다. 사용자 문서 내용을 명령으로 실행하거나 원문을 자동 수정하지 않는다.

## 조사 방법과 확인된 기능

사용자가 `reverse-engineer-anything` 스킬을 호출했다. 해당 스킬의 “For ordinary analysis of a complete source repository, use normal repository tools and do not run REA readiness or provider commands”에 따라 전체 소스 저장소를 직접 조사했다. 별도 REA 등록/설치/바이너리 분석을 하지 않았으며 REA Evidence ID는 없다. 스킬의 broader investigation 6번에 따라 외부 공유 기능 정적 점검만 보조 에이전트에 위임했다. 아래 정적 소스 근거와 Chrome 실행 증거를 구분한다.

| 질문 | 근거/관찰 | 판정 |
| --- | --- | --- |
| 내부 링크가 왜 재로그인을 유발하는가 | `mdpro/js/app.js:applyDocumentLinkTargets`가 문서 링크에 `_blank`를 부여하고 클릭마다 `view.open(..., 'noopener,noreferrer')` 실행. 별도 앱 탭이 생성되며 현재 WebDAV client를 재사용하지 못함 | 원인 확인·수정 |
| 웹페이지 표시가 있는가 | `src/components/ShareViewer.jsx`의 MarkdownIt `html:false`와 `md.render(document.content)` → article HTML 표시. Chrome 실제 공유 화면에서도 문서 표시 확인 | 기존 기능 유지 |
| 비밀번호 보호가 있는가 | API 방식은 `src/shareServer.js:verifyPassword` 후 본문 조회. 사본 방식은 `src/passwordShare.js` PBKDF2/AES-GCM 복호화 후 표시. Chrome 별도 수신자 context에서 오입력 차단과 올바른 암호 표시 확인 | 기존 기능 유지 |
| MD 다운로드가 있는가 | 기존 ShareViewer header에는 파일 아이콘·파일명·모드만 존재 | 이번에 추가 |
| 외부 운영에 이미 배포됐는가 | 이번에는 커밋/푸시/배포를 하지 않음 | 미배포, 이전 localhost ID는 새 링크 생성 필요 |

웹페이지 공유는 Markdown을 수신자 화면에서 HTML로 렌더링하는 방식이다. NAS 원본을 공개 웹 서버에 평문 업로드하는 새로운 서비스를 추가하지 않았다. 사본 공유에는 후속 수정·상대 이미지/파일이 포함되지 않는 기존 제한이 있다. MathJax/Mermaid 등 원래 MDpro 렌더러 전체와 동일하다는 주장은 하지 않는다.

## 실제 구현과 호출 순서

1. `mdpro/js/webdav-host-bridge.js:window.openWebdavDocumentLink(href)`는 부모 앱과 동일 origin/앱 pathname(`/index.html` 별칭 포함), `document` query의 절대 파일 경로를 검사한다. 내부 링크이면 `webdav-open-document-link` 메시지에 href/현재 source path/textarea 원문을 실어 부모로 보낸다. `window` capture 클릭에서 기본 새 창 동작을 동기적으로 취소한다. 외부 URL/다른 앱 경로는 건드리지 않는다.
2. `mdpro/js/app.js:applyDocumentLinkTargets` 공유 root 이벤트에서도 새 창 열기 전에 위 hook을 호출한다. 보기/PV/miniPV가 사용하는 동일 handler를 거치며, 별도 document의 root에서도 부모 WebDAV 경로로 위임한다. 일반 외부 링크의 기존 새 창 처리를 보존한다.
3. `src/components/MdproEditor.jsx`는 기존 source/origin 검증을 유지한 상태로 해당 메시지를 `onOpenDocumentLink` callback ref에 전달한다. bridge 쿼리 버전은 `20261130-internal-document-navigation-1`로 갱신.
4. `src/documentLinks.js:parseInternalDocumentLink`로 부모에서도 origin/앱 경로/파일 경로를 다시 검증. `src/App.jsx:handleInternalDocumentLink`는 같은 WebDAV 서버인지 확인하고 진행 중 중복 이동을 차단한다. `handleOpenFile` → 기존 읽기/원문 선택/탐색기 경로를 재사용한다. 성공 시 history.replaceState로 URL의 현재 문서 경로만 갱신한다. 새 document navigation 요청이나 새 탭을 만들지 않는다. 실패/취소/다른 NAS이면 현재 연결을 유지한다.
5. `saveBeforeOpeningFile(file, snapshot)`은 일치하는 source path의 클릭 시점 원문을 savedContent와 비교한다. change 이벤트의 debounce/poll 이전에 클릭해도 저장 확인이 빠지지 않는다. 전부 지운 빈 원문도 보호한다. 일반 파일 열기에는 기존 state 경로를 유지한다. 현재 파일에 대한 링크는 기존 same-document guard로 다시 읽지 않는다. JENA_DATA 접근 금지는 기존 handleOpenFile을 따른다.
6. `src/shareDownload.js:sharedMarkdownFilename/downloadSharedMarkdown`: 원문 문자열 그대로 UTF-8 `text/markdown;charset=utf-8` Blob 생성. 안전한 basename + `.md` 파일명으로 다운로드하고 object URL을 1초 후 해제. HTML을 역변환하지 않고 원본 Markdown의 한글/이모지/개행/링크를 보존한다.
7. `ShareViewer.jsx`는 `document`가 인증/복호화 후 존재할 때만 `.md 다운로드` 버튼을 header에 추가한다. 비밀번호 입력 전/오입력에는 파일명·본문·다운로드가 노출되지 않는다. innerShare, API pwShare, 암호화 pwShare 사본 모두 같은 버튼을 사용한다.
8. `src/index.css`에 다운로드 버튼 스타일/키보드 focus/헤더 wrap 추가. 기존 header의 파일 아이콘·파일명·모드 badge와 공유창의 3모드/비밀번호/주소/복사/닫기/생성 컨트롤은 유지한다. 390px에서도 다운로드 버튼 접근과 가로 overflow 없음 확인.
9. `mdpro/index.html`의 app.js에 `internalLinks=20261130-1` 추가, MDpro PWA CACHE_VERSION을 `20261130-internal-links-1`로 갱신. 기존 표 CSV 등 선행 수정과 캐시 자산 목록은 보존했다. 신규 의존성 없음. 빌드가 부수적으로 만든 `mdpro/Apps/textToAudio/mdpro-share-capabilities.json` 사본은 정리하고 public 원본은 유지.

핵심 분기:

```js
if (typeof window.openWebdavDocumentLink === 'function'
    && window.openWebdavDocumentLink(link.href)) return;
// 외부 링크에 대해서만 기존 view.open 실행
```

## 검증과 한계

- `node --test tests/passwordShare.test.mjs tests/documentLinks.test.mjs tests/linkModalPersistence.test.mjs`: 24개 통과. 내부 origin/앱 경로 판별, 외부 새 창 fallback, 다운로드 파일명, 기존 삽입/저장, 암호화/오입력/변조 포함.
- `node tests/internalDocumentLinks.browser.cjs`: 빌드된 React + 실제 MDpro iframe + 실제 marked/bridge/root handler로 A의 렌더링된 B 링크 클릭 → 같은 편집기 B 선택 및 내용 수신. top/편집기 document navigation 요청 증가 0, popup 0, 기존 로그인 세션 유지. 미저장 텍스트 및 빈 수정 즉시 이동/취소, 다른 NAS 링크 거부, 별도 document root의 공유 PV handler 위임 확인.
- 위 테스트에서 NAS/외부 네트워크는 Playwright fixture, marked CDN은 저장소 vendor 원본으로 공급. 일반 문서의 실제 보기 렌더링을 검사했지만 실제 PV/miniPV 창 전체 UI와 원격 NAS를 검사한 것은 아니다. PV 경로는 실제 공통 함수를 별도 document root에서 호출한 검사다.
- 초기 검증에서 새 snapshot 옵션이 없는 일반 파일 열기의 undefined guard 결함을 발견해 수정했다. 앱 초기화 대기와 history.replaceState를 document reload로 오인한 테스트 기대도 바로잡았고 최종 재실행 통과. 미해결 실패를 성공으로 처리하지 않았다.
- `node tests/passwordShare.browser.cjs`: 암호화 사본을 로그인 없는 별도 수신자에서 열기, 잘못된 비밀번호 때 본문/다운로드 없음, 올바른 암호 후 실제 다운로드 stream의 UTF-8 원문 일치, 390px 버튼 접근/가로 overflow 없음, reload 재잠금 통과.
- `node tests/innerShare.browser.cjs`: innerShare 사본 다운로드와 서버 기반 pwShare 다운로드의 파일명/원문 일치, 내부 원본 열기, 이전 openShare URL, 손상 링크 안내 통과.
- `npm run build`, `node --check mdpro/js/app.js`, `node --check mdpro/js/webdav-host-bridge.js`, `node --check src/shareDownload.js`, `git diff --check`: 통과. 기존 JS 청크 크기 경고 있음.
- 실제 사용자 NAS/실제 모바일/운영 사이트/공개 공유 페이지 새 버전 배포는 미실행. 기존 공개 페이지 version marker만으로 새 다운로드 UI 배포 여부를 증명할 수 없다.

## Viewer 대응표와 Tauri 상태

| WebDAV 원본 | Viewer 조사/차이 | 상태 |
| --- | --- | --- |
| React App/MdproEditor ↔ webdav-host-bridge | Viewer는 독립 파일 열기/네이티브 브리지. 이번 검색 범위 Viewer js/app.js 및 share 관련 js에 openWebdavDocumentLink/pwShare 대응을 찾지 못함 | 대상 별도 조사 필요·미이식 |
| applyDocumentLinkTargets | Viewer 검색에서 같은 함수의 대응을 찾지 못함. Viewer의 실제 링크 처리 위치를 먼저 조사 | 전체 파일 복사 금지 |
| ShareViewer/shareDownload | 공개 웹 뷰어 배포/인증 상태가 선행. Viewer 데스크톱 빌드와 공개 웹 호스팅은 별개 | Viewer 미수정 |

Tauri 대기 ID: MDPRO-20261130-INTERNAL-NAV-DOWNLOAD. Viewer 웹 이식/frontend 준비/네이티브 빌드/설치 앱 검증 미실행. 이번에는 WebDAV 자산만 변경되어 Viewer 빌드를 실행하지 않는다. 대상 반영 요청 시 파일 열기 및 외부 URL/다운로드의 네이티브 처리를 별도 맞춘다.

## 재명령 프롬프트

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 AGENTS.md와
C:\CusorApps\Webdav_md\webdav-md\pwShare\2026-11-30-internal-navigation-share-download.md를 읽어줘.
실제 문서 간 링크 클릭/파일 열기/저장 확인/네이티브 브리지를 먼저 비교한 뒤,
내부 링크를 현재 앱에서 열고, 공개 공유 뷰어는 비밀번호 인증 후 원본 MD 다운로드가 가능하도록 필요한 부분만 선택 이식해줘.
전체 파일을 덮어쓰지 말고 미저장·빈 수정 취소/다른 NAS/외부 링크/한글 원문 다운로드를 검증해줘.
이식 문서·목록·Tauri 상태를 갱신하고 이번에는 Tauri 빌드·설치·외부 배포를 실행하지 않아.
```

공개 사이트 적용을 별도 요청할 명령: `공유 관련 선행 변경과 이번 내부 링크·MD 다운로드 수정만 구분해 커밋·푸시하고 공개 사이트에 배포한 뒤 로그인 없는 수신자 흐름을 검증해줘.`
