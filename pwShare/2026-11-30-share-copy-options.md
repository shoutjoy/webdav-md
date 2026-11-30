# 공유 링크 복사 완료·복사 후 닫기·Markdown 이름

- 변경 ID: MDPRO-20261130-SHARE-COPY-OPTIONS
- 작성/확인: 2026-11-30. 원본 `C:\CusorApps\Webdav_md\webdav-md`, 미커밋.
- 대상: `C:\CusorApps\md-viewerVscode\md_viewer`. 상대 문서 사본/런타임 이식/frontend/네이티브 빌드/설치 미실행.
- 상태: WebDAV 구현·27회귀·Chrome 공유 복사 및 기존 공유/내부 링크 4스크립트·웹 빌드 통과. 운영 배포/실제 NAS/OS 클립보드·모바일 실기기 미검증.

## 요청과 이전 원인

내부 링크 복사 후 완료 메시지를 표시하고, 복사 버튼 옆에 기본 체크된 `복사 후 닫기`를 추가한다. 일반 URL 및 `[링크 이름](../docs/mdpro-development/changes/URL)` Markdown 복사를 선택하며 이름은 문서명을 기본값으로 편집할 수 있게 한다.

기존 생성 경로는 URL을 자동 복사했지만 결과의 복사 버튼은 `navigator.clipboard.writeText`만 호출했다. 따라서 결과 버튼 재복사에는 완료 안내가 없었고, 앱 toast z-50은 공유창 z-120 아래라 표시돼도 가려졌다.

## 구현과 사용자 흐름

1. `src/components/ShareDialog.jsx`에 일반 링크/Markdown radio, 링크 이름 입력, 복사 후 닫기 checkbox, 복사 중 상태를 추가했다. 기본은 일반 링크, 닫기 체크 true. 같은 앱 세션에서는 사용자가 선택한 형식과 닫기 상태를 유지하고, 다른 파일을 열면 링크 이름을 새 파일명으로 재설정한다. 브라우저 재시작 간 영구 저장 기능은 추가하지 않았다. 빈 이름은 파일명으로 대체한다.
2. 형식과 이름은 생성 전후 모두 편집 가능하다. 결과 입력란은 실제 복사할 문자열을 미리 보여준다. URL 형식은 URL 그대로, Markdown은 `[문서명.md](../docs/mdpro-development/changes/URL)`이다. 원본 문서에 자동 삽입하거나 저장하지 않는다.
3. 링크 만들기는 생성만 수행한다. 사용자가 형식/이름 확인 후 명시적인 복사 버튼을 누르면 `onCopy`가 실행된다. pwShare/innerShare/내부 링크 모두 동일한 복사 옵션을 제공한다. 예전 생성 시 자동 복사를 제거하여 사용자가 선택한 형식과 다른 URL이 먼저 복사되거나 닫기 옵션이 생성 단계에서 적용되지 않게 했다. 서버 ID/API/암호화/내부 링크 URL 규약은 그대로 유지한다.
4. `src/shareCopy.js:formatShareCopy`는 Markdown 이름의 역슬래시·괄호·강조/코드/HTML/entity 기호를 이스케이프하고 줄바꿈을 공백으로 바꾼다. URL의 괄호/역슬래시/공백/꺾쇠는 percent encoding으로 링크 구문을 보존한다. 문서명에 `_`/`[]`가 있어도 문자 그대로 렌더링된다.
5. `src/App.jsx`의 ShareDialog onCopy는 공통 `copyToClipboard` 결과를 확인하고 실패 시 오류를 던진다. 기존 textarea fallback의 `document.execCommand('copy')` 반환값 false를 성공으로 보던 문제도 바로잡았다. 성공하면 `링크가 복사되었습니다.` 또는 `Markdown 링크가 복사되었습니다.` toast를 표시한다.
6. 앱 toast는 role=status/aria-live=polite, z-140으로 공유창보다 위에 표시하고 pointer-events-none으로 버튼 클릭을 막지 않게 했다. 체크되어 있으면 성공 후 onClose, 미체크면 창 유지. 실패하면 창을 닫지 않고 role=alert 안내를 표시한다. 작업 중 모드/입력/복사/닫기는 중복 동작을 막기 위해 일시적으로 비활성화된다.
7. 공유창에는 max-height/세로 scroll을 추가했다. 기존 3모드/공유 비밀번호/공유 페이지 주소/닫기/생성/결과/복사 기능을 보존하고 모바일에서도 추가 컨트롤이 접근 가능하다. 별도 의존성, mdpro 내부 렌더러·수식·인쇄·캐시 규약 변경 없음.

## 검증

- `node --test tests/shareCopy.test.mjs tests/documentLinks.test.mjs tests/passwordShare.test.mjs tests/linkModalPersistence.test.mjs`: 27개 통과. URL 보존/실제 MarkdownIt 재파싱/이름 특수문자/URL 괄호/줄바꿈 및 기존 링크·암호화 회귀 포함.
- `node tests/shareCopy.browser.cjs`: 빌드된 실제 React 공유창에서 URL 복사 성공 후 toast 및 기본 자동 닫기, 생성 단계 clipboard 무변경, Markdown 기본/변경 이름 복사, 미체크 창 유지와 toast 레이어, clipboard 오류 시 미닫기, fallback 성공 후 닫기, 다른 파일 이름 재설정, 390px 접근/가로 overflow 없음 통과.
- 이 브라우저 검사는 NAS 및 navigator.clipboard/execCommand를 통제한 fixture로 실행했다. 실제 OS 클립보드를 덮어쓰거나 실제 NAS에 접속한 검증은 아니다. 초기 테스트의 버튼명 부분일치/파일 정렬 가정 오류는 정확한 selector로 수정 후 통과했다.
- `node tests/innerShare.browser.cjs`, `node tests/passwordShare.browser.cjs`, `node tests/internalDocumentLinks.browser.cjs`: 모두 통과. 링크 생성, 비밀번호 보호/다운로드, 기존 openShare, 실제 MDpro 내부 링크 이동·미저장 보호 보존.
- `npm run build`: 통과. 기존 큰 JS 청크 경고 있음. `node --check src/shareCopy.js`, `git diff --check`: 통과.
- 실제 설치 앱/실제 모바일/운영 사이트 배포 미실행. 작업 시작 시 기존 수정된 TopNav/useMdproWindows 및 표 CSV/기타 자산을 보존했다.

## 상대 앱 차이와 Tauri 계획

Viewer의 `js/Imagetool/link-image-modal.js`는 독립적인 문서 링크 삽입 모달이며 WebDAV React ShareDialog와 다른 기능이다. 해당 파일 검색 범위에서 동일한 공유 복사/clipboard callback 구현을 확인하지 못했다. Viewer에 적용하려면 실제 공유창과 네이티브 clipboard/toast API부터 확인하고 형식화 helper만 선택 이식한다. 전체 파일 덮어쓰기 금지. 대상 수정·이식·빌드를 실행하지 않았다.

빌드 대기 ID: MDPRO-20261130-SHARE-COPY-OPTIONS. WebDAV 호스트 UI만 바뀌어 이번 Viewer Tauri 빌드 대상이 아니다. Viewer 적용 시 웹 이식/frontend 준비/네이티브 빌드/설치 검증을 따로 기록한다.

## 재명령 프롬프트

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 AGENTS.md와
C:\CusorApps\Webdav_md\webdav-md\pwShare\2026-11-30-share-copy-options.md를 읽어줘.
실제 공유창·clipboard·toast 위치를 확인한 뒤 복사 완료 메시지, 기본 체크된 복사 후 닫기,
일반 URL/Markdown 복사, 문서명 기본 링크 이름을 대상 구조에 맞춰 선택 이식해줘.
복사 실패 때 창 유지, 이름/URL 특수문자, 다른 문서 이름 재설정, 모바일 버튼 접근을 검증해줘.
전체 파일 덮어쓰기 없이 문서/목록/Tauri 상태를 갱신하고 이번에는 Tauri 빌드나 배포를 하지 않아.
```
