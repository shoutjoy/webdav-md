# 2026-12-12 Helium 환경의 WebDAV 원본 저장 경로 보존

- 변경 ID: MDPRO-20261212-HELIUM-WEBDAV-SAVE
- 원본: `C:/CusorApps/Webdav_md/webdav-md`, 최초 커밋 `4897d7b`, 원격 최신 기반으로 재적용. 상대: `C:/CusorApps/md-viewerVscode/md_viewer` (읽기 비교만).
- 상태: WebDAV 소스 구현·웹 빌드·Chrome 합성 브라우저 검증 완료. Arch Linux/Helium 실기기, 실제 NAS, 운영 배포, 상대 웹 적용·frontend/native 빌드·설치 앱 검증 미실행.

## 요청과 완료 기준

Arch Linux Helium에서 저장을 누르면 계속 새 WebDAV 파일 저장으로 이동한다는 제보. 기존 문서는 열린 WebDAV 원본 경로에 저장하고, WDSaveAs를 선택하거나 경로가 없는 새 문서일 때만 새 저장 위치를 요청한다. 메뉴·자동저장 기본 10분·내보내기·inDB 저장 기능을 보존한다.

소스 관찰: `#header-save-file-button`은 `saveToDB()`를 호출하지만 기존 `saveToDB`에는 WebDAV 경로 분기가 없었다. Ctrl+S는 `saveCurrentFile()`의 내보내기로 연결되어 있었다. 브리지 버튼은 `saveCurrentDocumentToWebDav`를 찾아 호출하지만 해당 함수는 정의되어 있지 않아 별도 fallback으로 작동했다. 이 불일치는 확인된 결함이다. 사용자의 Helium에서 새 파일 창이 반복된 정확한 런타임 경로와 설치 버전/캐시는 미확인이다. Helium 고유의 API 결함이라고 판정하지 않는다. 완전한 소스 분석이므로 사용자가 지정한 REA 스킬에 따라 REA 설정·바이너리 분석은 실행하지 않았다.

## 실제 구현

| 파일·함수 | 변경과 이유 |
| --- | --- |
| `mdpro/js/app.js` / `saveToDB(options)` | `__webdavHostDocument.path`와 브리지 함수가 있으면 에디터 원문을 동기화하고 원본 WebDAV 저장을 우선. Local/inDB 사이드바 선택과 로컬 파일 picker 지원 여부로 대상이 바뀌지 않는다. WebDAV 바인딩이 없으면 기존 저장 분기를 보존한다. |
| `mdpro/js/app.js` / Ctrl/Meta+S 핸들러 | WebDAV 문서의 저장은 `saveToDB`, Shift 조합은 명시적 WebDAV Save As. 나머지 문서의 기존 단축키 동작 유지. |
| `mdpro/js/webdav-host-bridge.js` | 기존 Mermaid 저장 ACK 처리를 `requestWebDavSave(closeAfterSave)`로 공유. `saveCurrentDocumentToWebDav(options)`와 `saveCurrentDocumentToWebDavAs()` 공개. 요청 ID·경로·원문에 맞는 성공 응답 이후 true, 거부/실패/30초 timeout은 false. 새 저장창 열기는 저장 완료로 간주하지 않는다. 저장 후 닫기도 동일 요청·부모 성공 처리 사용. 빈 경로 객체도 새 문서로 처리. |
| `src/components/MdproEditor.jsx` | 주입 브리지 URL 버전 `20261212-webdav-save-1`. 부모의 현재 경로 검사·실제 `onSave`·성공 후 닫기 계약 유지. |
| `mdpro/index.html`, `mdpro/Apps/PWA/service-worker.js` | app.js query 및 PWA cache 버전 갱신. 기존 miniPV 변경을 보존한 추가 수정. |

추가 의존성 없음. UI 컨트롤 제거/숨김 없음. 서버 저장 구현, DB 키/스키마, 자동저장 타이머는 변경하지 않았다. 작업 시작 시 miniPV·문서·PWA/index 변경 및 런처 EXE 삭제가 이미 있었고 보존했다.

## 상대 앱 대응표와 이식 순서

| 원본 | 상대 실제 대응 | 차이·상태 |
| --- | --- | --- |
| `mdpro/js/app.js` / `saveToDB` | `C:/CusorApps/md-viewerVscode/md_viewer/js/app.js` / `saveToDB()` | 상대는 Local/GitHub/inDB 저장 선택 구현이며 WebDAV 호스트 브리지와 다른 독립 앱. 이번 WebDAV 우선 분기를 그대로 복사하지 않는다. 원본 코드 읽기 비교, 상대 미수정. |
| WebDAV 부모 React iframe·호스트 ACK | 상대 대응 호스트 미확인 | WebDAV 바인딩·성공 응답이 실제 존재하는 표면에만 적응 가능. 전체 app.js 덮어쓰기 금지. |

## 회귀 예제와 검증

- 수정 전: `node --test tests/webdavNewDocumentSave.test.mjs tests/webdavAutosave.test.mjs tests/mermaidStylePersistence.test.mjs` — 11 통과. 당시 일반 헤더 저장 연결을 검증하는 브라우저 검사는 없었다.
- 수정 후: 위 3파일 및 `tests/webdavMoveEngine.test.mjs`, `tests/webdavBackup.test.mjs`, `tests/webdavCrud.test.mjs`, `tests/webdavCrudHttp.test.mjs` — 44 통과. 실제 SDK HTTP CRUD는 로컬 모의 서버 대상이며 실제 NAS 검증이 아니다.
- `node tests/webdavSaveRouting.browser.cjs` — 통과. 실제 MDpro 페이지를 Chrome iframe에서 실행하고 로컬 picker API 없음/있음의 두 조건에서 원본 `/한글/원본.md`로 일반 버튼·WDsave·Ctrl+S 저장, Local 사이드바 선택 무관, 실패 false, 저장 후 닫기 요청, 명시적 Save As 분리 확인. 부모는 모의 ACK/메모리 저장이므로 실제 NAS/부모 React 전체 UI 검증은 아니다.
- 증거: `artifacts/webdav-save-20261212/result.json`, `picker-false.png`, `picker-true.png`.
- 브라우저 콘솔에는 외부 CDN DNS 실패와 기존 SQLite worker 초기화 오류가 있었다. 이번 저장 시나리오는 통과했지만 SQLite 전체 기능 통과로 해석하지 않는다. 첫 브라우저 검사 서버의 WASM MIME 누락으로 초기화 timeout 발생, 검사 서버 MIME을 수정한 뒤 통과.
- `node --check mdpro/js/app.js`, `node --check mdpro/js/webdav-host-bridge.js`, `git diff --check` 통과. `npm run build` 통과, 기존 대형 청크 안내 존재.
- 참조한 회귀 guard의 `tools/regression/check.cjs`, `Docs/quality/*`, catalog는 이 WebDAV 저장소에 없어 공통 CLI 전후 검사는 실행하지 못했다. 위 소유 모듈 검사로 한정하며 전체 앱 회귀 통과를 주장하지 않는다. inDB 실제 새 저장/재열기, 실제 Helium·Linux·NAS·모바일은 미검증.

## Tauri 반영 계획

`TAURI_BUILD_QUEUE.md`에 이 ID 등록. WebDAV 호스트 전용 변경이며 상대 Viewer에 곧바로 반영할 자산은 없다. 상대 앱에서 동일 호스트 기능이 확인되면 먼저 웹 적응과 검사를 수행한 뒤 frontend 준비/native 빌드/설치 검증을 각각 기록한다. 이번 요청에 Tauri 빌드·설치·배포는 포함되지 않았다.

## 다시 실행할 명령

```text
C:/CusorApps/Webdav_md/webdav-md에서 AGENTS.md와
docs/mdpro-development/changes/2026-12-12-helium-webdav-save.md를 읽고,
Arch Linux Helium에서 기존 WebDAV 문서를 편집한 뒤 일반 저장·WDsave·Ctrl+S가
같은 NAS 경로를 갱신하는지, WDSaveAs만 새 이름 저장인지 실제 확인해줘.
저장 후 닫기는 성공 시만 닫히는지 확인하고 새 문서·inDB·내보내기를 회귀 검사해줘.
필요한 경우 최소 수정하고 증거·목록·Tauri 대기 상태를 갱신해줘.
상대 Viewer는 독립 저장 구조를 먼저 비교하고 전체 파일을 덮어쓰지 마.
운영 배포·Tauri 빌드는 이번 검증 명령에 포함하지 마. 미검증 항목을 구분해줘.
```

## 커밋·푸시 통합 검증

2026-12-12 사용자 요청으로 별도 작업 폴더 `C:/Users/USER/.codex/worktrees/helium-save-push/webdav-md`에서 원격 `880c7df` 기반 재적용. 문서 목록은 양쪽 항목을 보존하고 index.html은 원격 스크립트·쿼리를 유지한 채 webdavSave만 추가, PWA는 원격 CORE_ASSETS를 유지하고 cache 버전만 `20261212-webdav-save-merged-1`로 갱신했다. 자동 병합된 app.js와 부모 브리지 변경을 검토했다. 통합 코드에서 동일 44개 검사·두 picker 조건 브라우저 검사·웹 빌드·구문/공백 검사를 다시 통과했다. 증거 JSON/이미지를 통합 코드 결과로 갱신했다. 원래 작업 폴더의 miniPV/Groq/런처 삭제 등 미커밋 작업은 변경하지 않았다. Arch/Helium 실기기·실제 NAS·운영 배포·Viewer/Tauri 미검증 상태는 동일하다.
