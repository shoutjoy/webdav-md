# 2026-12-12 Helium WebDAV 문서 열기와 내부 저장소 초기화 분리

- ID: MDPRO-20261212-HELIUM-DOCUMENT-OPEN
- 원본: `C:/CusorApps/Webdav_md/webdav-md`, 작업 폴더 `C:/Users/USER/.codex/worktrees/helium-save-recovery/webdav-md`, 기준 커밋 `bedc73c`.
- 상태: 소스 구현·49자동·실제 React/iframe/SDK의 합성 NAS 브라우저 검사·웹 빌드 완료. 실제 Arch Linux Helium/NAS 미검증. 사용자 선행 요청에 따라 커밋·푸시와 공개 배포 버전 확인 진행.
- 상대: `C:/CusorApps/md-viewerVscode/md_viewer`, 독립 초기화/저장 구조. 상대 런타임·웹 이식/frontend/native/Tauri/설치 미실행.

## 요청과 재현

Arch Linux Helium에서 WebDAV 문서를 열지 못한다는 후속 제보. 앞선 저장 수정은 초기 메시지를 보존했지만 전체 앱 초기화가 완료될 때까지 적용을 대기했다. `window.onload`는 miniPV 준비와 `initDB()` 및 저장소/설정 복구를 기다린 뒤에야 `__mdproAppInitialized`를 설정했다. 브라우저 DB가 거부되거나 응답하지 않으면 WebDAV 원본을 읽었어도 에디터에 표시되지 않는다.

실제 App/React·MDpro iframe·WebDAV SDK를 사용하는 검사에서 DB 초기화를 합성 대기로 만들고 수정 전 `bedc73c`의 app/bridge 소스를 제공했다. `storageEntered=true`, `editorReady=false`, `appReady=false`, 바인딩 경로 존재, 에디터 원문은 빈 문자열인 상태로 문서 열기가 timeout 되었다. 증거 `artifacts/helium-document-open-20261212/before.json`. 이 재현은 브라우저 DB 대기 조건에 대한 증거이며 Helium 사용자 세션의 정확한 설정/실패 로그를 직접 관측했다는 뜻은 아니다.

## 구현과 이유

| 파일·함수 | 변경 |
| --- | --- |
| `mdpro/js/app.js` / `window.onload` | 핵심 UI와 편집 모드를 설정한 뒤 `__mdproEditorReady=true`/`mdpro-editor-ready`를 먼저 통지한다. miniPV 준비와 내부 DB 초기화는 이후 기존 순서대로 진행한다. WebDAV 문서 열기는 내부 DB 완료를 기다리지 않는다. |
| 같은 startup 복구 구간 | 현재 WebDAV 원본이 연결되어 있으면 로컬/Electron/URL/자동 복구의 초기 문서 적용과 늦은 persisted-state 초기화를 건너뛴다. DB가 뒤늦게 준비되어도 이미 열린 원격 문서와 편집 내용 보존. WebDAV 바인딩이 없는 독립 앱의 기존 복구 절차는 그대로 유지한다. |
| startup catch | 일부 초기화 실패에도 열린 WebDAV 문서를 계속 사용할 수 있음을 안내. 독립 앱의 기존 오류 안내는 유지. |
| `mdpro/js/webdav-host-bridge.js` / open 처리·ready 이벤트 | 전체 초기화 또는 핵심 에디터 준비 중 먼저 도달한 시점에 최신 대기 문서를 적용한다. 적용된 경로를 기록해 같은 문서·같은 원문의 불필요한 재적용을 피한다. 명시적 detach 시 적용 경로도 초기화. |
| `MdproEditor.jsx` / ready 재전송 | ready 왕복의 재전송에만 `preserveCurrentEdits:true`를 붙인다. 브리지는 이미 적용한 같은 원본에 대해 이 재전송을 무시한다. 늦은 DB 완료 직후 부모의 오래된 props가 원격 편집 내용을 덮어쓰던 경합을 방지한다. 실제 다른 문서 선택/새 로드는 기존대로 적용한다. |
| 브리지 keydown | 내부 DB 오류로 뒤쪽 앱 단축키 등록이 중단되어도 연결된 WebDAV 문서의 Ctrl/Meta+S·Shift+S가 작동하도록 capture 핸들러를 설치한다. 이벤트는 한 번만 처리하며 Local/inDB 문서는 가로채지 않는다. |
| index·부모 브리지 URL·PWA | `webdavSave=20261212-3`, bridge/cache `20261212-webdav-open-3`. 기존 다른 쿼리·CORE_ASSETS 유지. |

DB 초기화를 우회해 성공한 척하지 않으며 기존 DB 자료/스키마/내부 저장/모드 선택을 삭제하지 않는다. 원격 열기만 핵심 에디터 준비에 연결한다. 실제 NAS 저장은 기존 부모의 검증된 원본 저장 경로를 사용한다. 새 이름 저장 자동 전환 금지와 닫기 ACK를 유지한다. 수식·표·Mermaid 파서를 교체하지 않고 기존 loadFromExternalContent/render 경로를 재사용한다.

## 검사와 한계

- `tests/heliumDocumentOpen.browser.cjs`: 실제 App, iframe 및 SDK. 문서 링크로 합성 서버를 열며 모든 NAS 통신은 `fixture.invalid`로 가로챈다. 서비스 워커는 통제된 실패 주입이 우회되지 않도록 차단한다. Linux UA/파일 picker 부재 시뮬레이션이며 실행 호스트는 Windows Chrome이다.
- DB가 계속 대기/거부/늦게 완료되는 3조건에서 DB 완료 전 문서 표시·기본 저장·Ctrl+S·원본 쓰기 검증·실패 시 유지·성공 후 닫기 통과. 늦은 DB 완료 전 편집이 이후에도 보존됨을 확인. `BUILT_APP=1`로 `/webdav-md/` 경로의 실제 빌드 산출물에서도 통과.
- 증거: `artifacts/helium-document-open-20261212/result.json`, `opened-storage-*.png`, `closed-storage-*.png` (production=true).
- `tests/heliumFullApp.browser.cjs`: 기존 정상/지연 시작, 연결 유실 복구·실패/성공 후 닫기 검사도 배포 산출물에서 통과.
- `tests/webdavNewDocumentSave.test.mjs`에 핵심 준비만 완료된 상태의 대기 문서 적용/편집 보존/원본 저장 검사를 추가했다. 이 파일과 mermaidStylePersistence, webdavAutosave, webdavMoveEngine, webdavBackup, webdavCrud, webdavCrudHttp: 49개 통과.
- `tests/startupSettings.test.mjs`: 1통과/2실패. 수정 전 HEAD 소스에서도 같은 `applyFeatureToolNameVisibility is not defined` 오류 2건을 재확인했다. `startup-settings-baseline.txt`에 기록. 테스트 기대값을 완화하거나 이번 작업에 무관한 설정 코드를 수정하지 않았다.
- app/bridge/새 검사 구문 및 `git diff --check`, `VITE_BASE_PATH=/webdav-md/ npm run build` 통과. 기존 큰 bundle 안내와 React 중복 key 콘솔 경고 존재. DB 거부는 검사에서 의도적으로 발생시켰다.
- 원래 저장소의 다른 작업과 병합 상태는 변경하지 않았다. 별도 worktree에서 나온 이전 검사 이미지와 TTS 빌드 부산물은 이번 커밋에서 제외한다.
- 실제 Arch/Helium 및 사용자 NAS·기존 DB 프로필/브라우저 확장 프로그램·PWA 캐시 상태는 미검증. 이 시뮬레이션 통과를 실제 Helium 확인으로 표현하지 않는다. 공통 guard CLI/catalog는 이 저장소에 없어 개별 소유 모듈 검사로 한정한다.

## 상대 앱과 Tauri

상대 Viewer의 `js/app.js`에는 별도 DB startup/saveToDB 흐름이 있다. 원본 WebDAV React 호스트와 동일하다고 볼 수 없어 자동 이식하지 않는다. 핵심 에디터 준비와 부가 저장소 준비의 분리 원칙만 해당 앱의 구조에 맞게 적응하고 실제 standalone/Tauri 초기 문서·DB 복구를 별도 검증해야 한다. 전체 파일 복사 금지. 대기 목록에 웹 이식/대상 웹 검증/frontend/native/설치 모두 미실행으로 기록한다.

## 재명령 프롬프트

```text
C:/CusorApps/Webdav_md/webdav-md에서 AGENTS.md와
 docs/mdpro-development/changes/2026-12-12-helium-document-open.md를 읽고,
실제 Arch Linux Helium의 https://shoutjoy.github.io/webdav-md/에서
기존 WebDAV 원본 문서가 열리는지 검증해줘.
내부 DB 거부/대기 중에도 열기·편집·원본 저장·닫기가 가능해야 하고,
늦은 DB 초기화나 ready 재전송이 편집 내용을 덮어쓰면 안 돼.
heliumDocumentOpen.browser.cjs와 기존 저장 회귀 검사를 실행하고
실제 기기/실제 NAS 미검증은 구분해서 문서·목록·Tauri 상태를 갱신해줘.
상대 앱 런타임 및 Tauri 빌드는 별도 요청 없이는 실행하지 마.
```
