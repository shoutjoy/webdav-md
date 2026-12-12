# 2026-12-12 글자수세기 이식

- 변경 ID: `MDPRO-20261212-CHARACTER-COUNT` / 기능 ID: `EDIT-CHARACTER-COUNT`
- 구현 저장소: `C:\CusorApps\WebDav-MD\webdav-md`, 앱 `mdpro/`.
- 기준/상대 저장소: `C:\CusorApps\MDPRO\MDproViewer`의 `Docs/skills/mdpro-character-count/SKILL.md` 개정1.1 및 references/IMPLEMENTATION.md, ACCEPTANCE.md, assets 세 파일.
- 구현 식별: 이 문서를 포함하는 `feat: add character count tool` 커밋. 상대 앱 코드·문서는 수정하지 않았다.
- 상태: WebDAV 구현·격리 Chrome 웹 검증·웹 빌드 완료. Viewer 기존 구현 읽기 비교, 신규 역이식·frontend/native/설치 빌드 미실행·미요청.

## 요청과 결과

WebDAV에 `글자수세기` 비모달 도구를 추가했다. `전체 / Dock / 닫기`, `선택 가져오기 / md저장 / inDB저장`, `원문 대체 / 아래줄에 넣기`를 유지한다. ENV 버튼 기본 숨김/이름 기본 표시, 버튼 숨김과 독립적인 `@글자수세기` 실행을 제공한다. 도구 안 수정은 명시 반영 전 원문에 영향을 주지 않는다.

## 실제 구현과 대응

| WebDAV 변경 | Viewer 기준과 대상별 적응 |
| --- | --- |
| `mdpro/js/editor/character-count.js` | `js/editor/character-count.js`의 계수·선택·초안/origin·창·저장 UI 재사용. 기준 JS 사본과 실제 Viewer JS SHA256 모두 `B17C5D0BCCE2B2E872D739C4C009FE85231F4E62E21EC2CF10D3BE0FC2A6FF8E` 확인. |
| `mdpro/css/character-count.css` | 기준 CSS 재사용. 440×380 팝업·8방향 핸들·실제 workspace Dock·테마·모바일·인쇄 제외. 기존 툴바/메뉴의 컨트롤 삭제 없음. |
| `mdpro/js/app.js`의 `CharacterCountEditor` | Viewer 내부 브리지를 함수 단위로 적응. Viewer `getJenaDocumentKey` 대신 `getCharacterCountDocumentKey`: `currentDocumentDisplayRequest` 세션+WebDAV host 경로/ID 또는 앱 저장소·TOC 키를 결합한다. 동일 이름 새 문서도 clear/display 세션으로 구분한다. |
| `CharacterCountEditor.replace` | 전체 원문·문서 키·범위·readOnly 검사. CM6 transaction은 기존 dispatch, textarea 편집은 기존 `pushReplaceUndoSnapshot`과 실제 native insertText/delete 후 canonical 값 확인, 보기의 숨은 textarea는 snapshot+원문 갱신. `input`→`currentMarkdown`→자동저장→보기/TOC 갱신. Viewer에만 있는 begin/commitEditorHistoryTransaction을 호출하지 않는다. |
| MD/inDB 저장 | Viewer `MdproFileSave` 대신 WebDAV 기존 `downloadBlobFile`을 `saveMarkdown` 브리지로 호출한다. 브라우저 다운로드 요청이며 OS 파일 쓰기 완료 보장은 아니다. inDB는 기존 `InDbStorage.getDatabase`와 MDPIndexedDbAdapter.createDocument를 사용하고 활성 SQLite 모드를 바꾸지 않는다. HTTP 환경에서 randomUUID 미제공 시 getRandomValues 128bit ID를 사용한다. |
| ENV | `FIRST_RUN_AI_SETTINGS_DEFAULTS`, `FEATURE_TOOL_NAME_BINDINGS`, restore/init/modal snapshot·setAiSettings 저장 큐에 두 키 연결. `applyCharacterCountVisibility`와 header wrapper 동기화. SQLite migration SAFE_SETTING_RULES에 두 키 features/global 등록. |
| `mdpro/js/command/at-command-menu.js` | 기존 trigger 제거/문서 변경 검증 경로에 immediate 명령 추가. 기존 명령 보존. |
| HTML/PWA | version query·도구 JS/CSS·명령 자산·캐시 `20261212-character-count-1` 갱신. 기존 Jena 작업의 자산 수정은 작업 트리에 보존하되 이번 커밋에서 제외. |

공통 계수는 계산용 CRLF/CR만 LF로 정규화하고 Intl.Segmenter grapheme을 센다. 저장·대체에는 trim/정규화를 하지 않는다. Segmenter 미지원에서는 코드포인트 fallback이므로 결합 문자·복합 이모지를 완전히 셀 수 없다.

`rememberedSource`와 수정 초안의 `origin`은 분리된다. 수정 후 다른 곳 선택은 반영 대상을 이동하지 않는다. 보기 선택은 원문에 유일하게 일치할 때만 연결한다. 전체 원문이 바뀌면 선택 밖 수정도 반영 차단한다. 아래줄 삽입은 선택 끝 줄 다음, 선택이 LF로 끝나면 이전 줄 기준이다.

## 검증 증거

2026-12-12, Windows Chrome headless, 실제 mdpro/index.html을 격리 origin `http://jena.test/index.html`로 제공. 브라우저 스크립트의 route는 실제 로컬 앱 자산을 제공하며 외부 서비스 요청은 차단한다. 운영 인증이나 사용자 문서는 사용하지 않았다. `PLAYWRIGHT_MODULE` 환경변수로 설치된 Playwright 경로를 지정할 수 있다.

- `node tests/character-count.browser.cjs`: PASS. 포함16/제외12 한영·분해 한글·복합 이모지, CRLF 포함6/제외3, ENV 두 키 실제 저장/reload, textarea 선택/follow/초안 분리, 배경 편집, popup→Dock→전체→Dock, 8방향 키보드 핸들, 실제 MD 다운로드 바이트, inDB 비활성 실패/재활성 신규 레코드 내용, 버튼 숨김 @명령 및 trigger 제거, 320/390/1440px 다크·라이트 경계, Escape.
- `node tests/character-count-apply.browser.cjs`: PASS. 중복 문구 첫 범위 고정, 공백 유지, Ctrl+Z 한 번 복구, 빈 대체 삭제/undo, 여러 줄/마지막 줄/선택 끝 LF 아래줄 삽입, 원문 변경·다른 세션·readOnly 차단, 실제 렌더 DOM 선택→보기 원문/렌더 갱신·보기 모드 보존·snapshot undo, 모호한 보기 선택 차단, 모바일 반영 버튼 경계.
- `node --test tests/featureToolNameSettings.test.mjs`: 4/4 PASS.
- `node --test tests/aiJenaUiContract.test.mjs`: 29/29 PASS. 기존 Jena 작업 보존 회귀 검사이며 이번 기능이 ai-chat.js를 수정하지 않았다.
- `node --check mdpro/js/app.js`, `node --check mdpro/js/editor/character-count.js`, `node --check mdpro/AI_App/aiChat/ai-chat.js`, `git diff --cached --check`: PASS. 작업 중 다른 세션의 dictation/Jena 변경이 추가되어 최종 공백 검사는 이번 기능의 staged diff로 분리했다.
- `npm run build`: PASS. 기존 번들 500kB 초과 및 plugin timing 경고 존재.
- 첫 inDB 검사는 HTTP randomUUID 미지원으로 실패하여 getRandomValues fallback 추가 후 재실행 통과. 첫 native undo 검사에서 도구 입력 history가 먼저 복구되는 문제를 확인해 편집기 native insertText/delete와 snapshot 경로로 적응 후 재검사 통과.

미검증: 실제 CM6 단일/다중 범위와 undo, OS 터치·가상 키보드·200% 확대·드래그 중 닫기, native 저장 취소, 강제 DB 오류, 실제 NAS·운영 배포·오프라인 PWA cache 갱신, Tauri 설치 앱. 자동 검사는 실제 이 범위의 검증을 대신하지 않는다.

## Tauri 영향과 다음 작업

큐 ID `MDPRO-20261212-CHARACTER-COUNT`. Viewer에 기준 기능은 이미 존재하므로 WebDAV app.js/index.html/DB 파일 전체를 복사하지 않는다. Viewer에는 getRandomValues HTTP fallback 등 필요한 차이만 검토하고 독립 history/saveBlob/native 저장 경로를 보존한다. Viewer 신규 웹 검증/frontend 준비/native 빌드/설치 검증은 미실행이다. 빌드가 요청되면 대상 `Docs/mdpro-development/TAURI_BUILD.md`를 먼저 따르고 생성 dist의 실제 JS/CSS·캐시 및 설치 앱 저장·undo·Dock을 검증한다.

## 다른 앱에서 다시 실행할 명령

```text
C:\CusorApps\MDPRO\MDproViewer에서 작업해줘. AGENTS.md와
C:\CusorApps\WebDav-MD\webdav-md\docs\mdpro-development\changes\2026-12-12-character-count.md,
Docs/skills/mdpro-character-count/SKILL.md 및 references/IMPLEMENTATION.md, ACCEPTANCE.md를 읽어줘.
이미 존재하는 글자수세기를 중복 생성하지 말고 WebDAV 적응 내용과 현재 구현을 함수 단위로 비교해줘.
HTTP randomUUID 미지원 시 getRandomValues ID fallback 필요성을 확인하고, 독립 문서 키/history/네이티브 saveBlob 경로를 보존해줘.
전체 app.js/index.html/DB 파일을 덮어쓰지 말고 Unicode·고정 origin·빈 대체·아래줄·undo·문서 보호·보기 선택·ENV/@·MD/inDB·Dock을 실제 앱에서 검증해줘.
문서와 목록·Tauri 대기를 갱신해줘. 이번 명령에는 native 빌드·설치·배포는 포함하지 않아.
```
