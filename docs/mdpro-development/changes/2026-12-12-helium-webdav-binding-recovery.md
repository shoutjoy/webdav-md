# 2026-12-12 Helium 저장 후 닫기·원본 연결 복구

- ID: MDPRO-20261212-HELIUM-BINDING-RECOVERY
- 원본: `C:/CusorApps/Webdav_md/webdav-md`; 실제 분리 작업 폴더: `C:/Users/USER/.codex/worktrees/helium-save-recovery/webdav-md`.
- 기준: 원격 `0c690fd`, 구현 시점 미커밋. 기존 작업 폴더의 다른 병합/수정은 건드리지 않았다.
- 상대: `C:/CusorApps/md-viewerVscode/md_viewer`, 읽기 비교만. 웹 이식/frontend/native/설치/Tauri 미실행.
- 이전 수정: [원본 저장 연결](2026-12-12-helium-webdav-save.md). 이전의 모의 부모 검사 통과는 Helium 실기기 해결 증거가 아니며 사용자가 미해결을 보고했다.

## 요청과 관찰·추론의 구분

사용자는 `https://shoutjoy.github.io/webdav-md/`에서 `document`와 `server` 쿼리로 WebDAV 원본을 연 후에도 Arch Linux Helium의 저장·저장 후 닫기가 새 이름 저장이 된다고 보고했다. 실제 사용자 문서/NAS에는 쓰지 않았다.

공개 배포 파일을 HTTPS로 읽어 이전 저장 helper 및 `webdavSave=20261212-1`가 제공되는 것을 확인했다. 단순히 이전 커밋이 배포되지 않았다고 가정하지 않았다. REA 시나리오 도구는 actions 항목의 실제 구조가 unknown으로 노출되어 빈 actions 호출이 validation 실패했고 실행 증거는 생성하지 않았다. 설정 변경 없이 소스와 기존 Playwright 검사로 진행했다.

확인된 소스 결함:

1. `saveCurrentDocumentToWebDav()`는 `window.__webdavHostDocument`가 없으면 무조건 `saveToWebDav(true)`를 호출했다. closeAfterSave 의도도 여기서 소실되었다.
2. 브리지는 초기화 전 `webdav-open-document` 메시지를 버렸으며 전체 DB 초기화 후의 ready 왕복에 의존했다.
3. 부모는 성공 후 선택 항목만 닫았고 iframe에 닫기 확인을 보내지 않아 이전 경로가 남았다.
4. 오래 걸린 저장의 완료 콜백은 다른 문서로 전환한 후에도 새 문서를 닫을 수 있었다.

실제 React App + MDpro iframe + WebDAV SDK 검사에서 공개 전역값을 지우는 조건을 의도적으로 주입하면 이전 코드의 저장 후 닫기가 Save As 창 1개를 여는 것을 재현했다(예상 0, 실제 1로 assertion 실패). 이는 유실 조건의 재현이며 Helium에서 해당 전역값이 사라지는 정확한 원인을 직접 관측한 것은 아니다. 여기서는 Arch OS나 Helium 실행 파일을 사용할 수 없어 실기기 계기는 미확정이다.

## 구현·보존 조건

| 파일·함수 | 변경 이유·호출 순서 |
| --- | --- |
| `mdpro/js/webdav-host-bridge.js` / `getWebDavHostDocument`, `detachWebDavHostDocument` | 호스트에서 받은 경로·파일명을 브리지의 독립 snapshot으로 보존. 공개 전역값 유실 시 원본 경로 복구. 반환값도 사본으로 제공. 명시적 새 문서/Local/inDB 전환과 닫기에서는 snapshot까지 해제해 이전 파일에 쓰지 않는다. |
| `requestWebDavSave`, `saveCurrentDocumentToWebDav`, `saveToWebDav` | 정상 저장·저장 후 닫기를 자동 Save As로 전환하지 않는다. 경로 미확인/열기 미완료는 false·안내, 원문 유지. 명시적 WDSaveAs 함수만 새 저장 요청. 기존 요청 ID·경로·원문 ACK와 실패/timeout 처리 유지. |
| 브리지 open 메시지·초기화 이벤트 | 초기 메시지는 버리지 않고 최신 1개를 보관. 초기화 완료 시 적용하며 적용 전 쓰기는 차단. `mdpro-bridge-ready`를 즉시 보내 React 부모가 문서를 일찍 전달하게 한다. DOM 로드 이후 주입 시 UI를 즉시 설치하며 기존 예약 설치도 유지. |
| `mdpro/js/app.js` / Ctrl+S, `saveToDB`, `setCurrentDocumentInfo`, `closeCurrentDocumentAfterSave` | 독립 binding getter 사용. 명시적 문서 전환에 detach 연결(`webdav-dmerge` 원본 열기는 제외). 일반 Local/inDB/내보내기 저장 선택을 보존한다. |
| `src/components/MdproEditor.jsx` | bridge-ready/기존 ready 수신 시 현재 문서 전송. 저장 성공 후에도 현재 경로가 같을 때만 닫으며 `webdav-document-closed` 확인을 iframe으로 전달. iframe은 경로 일치 확인 후 detach·빈 새 문서 전환. |
| `mdpro/index.html`, `mdpro/Apps/PWA/service-worker.js`, 부모 script URL | app query `webdavSave=20261212-2`, bridge `20261212-webdav-binding-2`, PWA cache `20261212-webdav-binding-2`. 기존 CORE_ASSETS와 다른 기능 query 보존. |

UI 버튼/메뉴/자동저장 기본 10분/DB 키·스키마/백업 저장 엔진을 제거하거나 변경하지 않았다. 원본 경로가 없는 문서의 새 WebDAV 저장은 명시적 WDSaveAs로 가능하다. 경로 없는 일반 저장·저장 후 닫기의 자동 새 이름 저장은 이번 요청에 따라 제거했다.

## 검증

- `tests/webdavNewDocumentSave.test.mjs`: 함수 문자열 조각 검사 대신 전체 브리지 실행. 명시적 새 저장, 유실 snapshot 복구, 일반/닫기의 암묵적 Save As 금지, 명시적 detach, 초기화 전 최신 문서, 오래된 close의 경로 보호.
- `tests/mermaidStylePersistence.test.mjs`: 저장 ACK·실패·문서 전환 유지, 오래된 저장 후 새 문서를 닫지 않는 검사 추가.
- 위 2파일과 `webdavAutosave`, `webdavMoveEngine`, `webdavBackup`, `webdavCrud`, `webdavCrudHttp` 자동 검사 48개 통과.
- `node tests/heliumFullApp.browser.cjs`: 모의 부모가 아닌 실제 App/React 및 실제 MDpro iframe·SDK·문서 링크를 사용. 모든 WebDAV 통신은 `fixture.invalid` 합성 응답으로 가로채고 실제 사용자 NAS에는 접근하지 않는다. Linux UA와 local picker 없음은 시뮬레이션이며 호스트는 Windows Chrome이다.
- 전체 앱 정상 시작/의도적 지연 시작 두 조건: 초기 문서 대기 중 쓰기 차단, 전역 경로 유실 후 일반 버튼 원본 PUT·재읽기 확인, 423 실패 시 닫히지 않음, 성공 후 닫힘·iframe detach, 닫기 반복 시 Save As 없음. 증거 `artifacts/helium-save-recovery-20261212/result.json`, `closed-delayed-false.png`, `closed-delayed-true.png`.
- 기존 `node tests/webdavSaveRouting.browser.cjs`: picker 있음/없음 두 조건 및 명시적 Save As 유지 검사 통과. 이 기존 검사는 모의 부모이며 전체 앱 검사와 구분한다.
- `node --check` app/bridge, `git diff --check`, 웹 빌드 통과. 빌드의 기존 큰 chunk 안내 존재.
- 전체 앱 검사에는 기존 React 중복 key `closed` 콘솔 경고가 있다. 기존 소형 브라우저 검사에는 SQLite worker 초기화 오류/404가 있어 SQLite 전체 회귀 통과로 간주하지 않는다. 공통 guard CLI/catalog가 이 저장소에 없어 개별 소유 모듈 검사를 사용했다.
- 실제 Arch Linux Helium·사용자 NAS 저장·실제 사용자 세션의 캐시 상태는 미검증이다. Linux UA 통과를 Helium 실기기 통과로 표현하지 않는다.

## 상대 앱·Tauri 계획

상대 `js/app.js`의 `setCurrentDocumentInfo`/`saveToDB`는 별도 Local/GitHub/DB 구조다. WebDAV 호스트 snapshot·메시지와 React 부모가 동일하게 있는지 먼저 확인한 뒤 함수 단위로 적응해야 한다. 파일 전체 복사 금지. 이번에는 상대 코드·frontend 준비/native 빌드·설치 검증을 수행하지 않았고 빌드 대기 목록에 이 상태를 기록한다.

## 재명령 프롬프트

```text
C:/CusorApps/Webdav_md/webdav-md에서 AGENTS.md와
 docs/mdpro-development/changes/2026-12-12-helium-webdav-binding-recovery.md를 읽고,
Arch Linux Helium의 https://shoutjoy.github.io/webdav-md/에서 WebDAV 원본을 열어
일반 저장·WDsave·저장 후 닫기가 같은 원본을 갱신하는지 확인해줘.
지연 초기화·기존 PWA 캐시·파일 API 부재·저장 실패·문서 전환·닫기 반복을 검사하고,
원본 연결이 확인되지 않으면 원문 보존과 명시적 오류를 유지해줘.
WDSaveAs는 직접 선택할 때만 새 파일 저장이어야 해.
위 전체 앱/자동 검사와 문서·목록·Tauri 상태를 갱신하고 실제 기기 미검증을 구분해줘.
상대 앱 런타임/Tauri 빌드는 별도 요청 없이는 실행하지 마.
```

## 최종 빌드·배포 준비 확인

자동 검사 48개 통과. 개발 Vite 전체 앱 검사뿐 아니라 `VITE_BASE_PATH=/webdav-md/ npm run build`로 GitHub Pages와 같은 접두 경로를 만든 뒤 `BUILT_APP=1 node tests/heliumFullApp.browser.cjs`로 실제 배포 산출물의 정상/지연 시작 두 조건을 다시 검증했다. 두 조건에서 원본 저장과 실패 시 유지, 성공 후 빈 문서·연결 해제, 닫기 반복 시 새 이름 창 없음 통과. 최종 증거 JSON은 production=true다. 수정 전 재현 조건과 assertion 실패는 `before-reproduction.json`에 기록했다. 배포 산출물 실행은 실제 Arch/Helium 검증과 구분한다. 사용자 선행 지시에 따라 커밋·푸시하며 공개 배포의 브리지/캐시 버전도 확인한다.
