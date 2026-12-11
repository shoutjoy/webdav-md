# 2026-12-12 받아적기 STT UI·기능 이식

- 변경 ID: MDPRO-20261212-DICTATION
- 작성·확인: 2026-12-12. 후속 사용자 요청에 따라 아래 검증 후 커밋·푸시 대상.
- 원본: C:/CusorApps/MDPRO/MDproViewer, Docs/skills/mdpro-dictation/SKILL.md 및 integration/acceptance, assets 개정1.4.
- 대상: C:/CusorApps/WebDav-MD/webdav-md/mdpro. 상대 저장소는 읽기 비교만 하고 수정하지 않음.
- 상태: WebDAV 구현·격리 Chrome 웹 검증·웹 빌드 완료. Viewer frontend 준비/native/설치 빌드 미요청·미실행. 실제 마이크/외부 STT 미검증.

## 요청과 UI 계약

기존 앱에 없던 받아적기를 추가했다. ENV → 기능 표시·사용 도구에서 받아쓰기 버튼과 이름을 독립 설정한다. 기본 버튼 OFF/이름 ON이며 저장·재시작 후 복원한다. 상단 마이크 또는 @에서 받아적기/받아쓰기/음성/STT/dictation/speech를 검색해 같은 창을 연다. 버튼 숨김과 명령 실행·진행 중 인식은 독립이다.

비모달 dialog.show(), 460×420, 8px 화면 여백, 헤더 이동, 8방향 resize/방향키, 앱 내부 전체화면, 다크/라이트를 유지했다. 순서는 언어·시작/중지 → 상태 → 확정 textarea → interim → 복사/현재 커서 삽입 → 문장부호 → 히스토리 → 안내다. 복사/삽입을 히스토리 아래로 옮기지 않았다. 기존 도구/ID/이벤트를 제거하지 않았다. 새 CSS의 overflow는 전용 창과 기록 내부 스크롤에만 적용하며 fullscreen resize 핸들/인쇄 제외 외 기존 UI 숨김 변경 없음.

## 실제 구현

- `mdpro/js/editor/dictation.js`, `mdpro/css/dictation.css`: 스킬 자산을 신규 도구로 가져왔다. continuous/interimResults, ko-KR/en-US/ja-JP, 누적 final 재구성·부호 캐시, 오류 원인 안내, 자연종료 재연결/무음 3회 중단, stop 마지막 final 대기/2500ms 보완, close/pagehide abort를 유지한다. Enter의 interim 보존·구 엔진 해제·줄바꿈·1500ms 재개, 조합/반복 Enter 제외를 유지한다. 가짜 인식 결과는 제품에 넣지 않았다.
- 원본 key()의 `getJenaDocumentKey()`를 이 앱의 `getDictationDocumentKey()`로 적응. insert()는 `canInsertDictation()`도 검사하여 보기 모드/CM6 readOnly/textarea 잠금을 막는다.
- `mdpro/js/app.js`: getDictationDocumentKey는 기존 getCharacterCountDocumentKey의 문서 인스턴스/host WebDAV 경로를 재사용한다. getDictationDocumentInfo는 새 값 객체로 id/name/path/storageMode/key를 캡처한다. ENV defaults/name bindings/snapshot/loadAiSettingsToUI/initAiVisibility/applyDictationVisibility 및 헤더 wrap 조건을 추가했다.
- 삽입: native textarea는 최신 selectionEnd에 접고 기존 insertLiteralAtCursor → undo/input/dirty/autosave 경로를 사용한다. CM6는 selection.main.to에 transaction 후 input을 동기화한다. 선택 원문은 삭제하지 않는다. 문서 키 불일치에는 초안을 유지하고 실패 기록을 만들지 않는다. 삽입 후 문서정보·실제 내용·위치 사본을 직렬 큐로 저장한다.
- `mdpro/js/inDB/inDB.js`: DB10→11, dictation_history keyPath=id 및 by_createdAt 인덱스만 추가. 기존 store 보존. 공통 기능 저장 허용 목록/상태 순서·라벨/전체 백업 경로에 연결했다. saveFeatureRecordToInDb의 tx abort도 실패 처리, versionchange 연결 닫기·blocked 안내·공통 readiness Promise 추가. inDB OFF에서 자동 활성화하지 않는다.
- `mdpro/js/command/at-command-menu.js`: immediate 명령과 기본 추천 ID 추가. 기존 명령 제거/문서 검사 경로를 재사용한다.
- `mdpro/js/storage/indexeddb-migration.js`: 설정 boolean 두 키만 안전 분류, 히스토리 본문을 설정에 넣지 않는다.
- `mdpro/index.html`, `mdpro/Apps/PWA/service-worker.js`: CSS/JS 로드, 상단 버튼·ENV 행, app/DB/@ 캐시 query와 신규 자산·캐시 버전 추가. 기존 기능 query 보존.
- `tests/aiJenaUiContract.test.mjs`: DB 스키마 기대값 10→11 갱신. 기존 AI UI 구현은 이번에 수정하지 않았다.

## 상대 앱 대응표와 차이

| WebDAV | Viewer 실제 대응 | 상태/적응 |
| --- | --- | --- |
| mdpro/js/editor/dictation.js | js/editor/dictation.js | 원본 존재. 호스트 key/편집 가능 검사만 대상 적응 |
| mdpro/css/dictation.css | css/dictation.css | 스킬 자산과 원본 SHA256 동일 확인 |
| app.js의 Dictation 어댑터 | js/app.js getJenaDocumentKey/getDictationDocumentInfo | Viewer 문서 변수와 WebDAV host 경로 구분 |
| js/inDB/inDB.js DB11 | js/inDB/inDB.js DB11 | Viewer 선행 구현 존재, WebDAV 기존 DB10에서 비파괴 업그레이드 |
| ENV/@/index/PWA | Viewer 별도 feature-tool-settings.js/@/index/PWA | WebDAV는 feature-tool-settings.js 없이 app.js의 기존 설정 구조 사용 |

원본 JS SHA256: 83988A30D909ED560CDA00E230AF754D4FA266AC3069F1A4F3A36101A5F37715.
원본 CSS SHA256: 7DB4E24A6A23881B41AF7BFD9EF4A7045853332D7CDA9773BC54D7EF1267A45C.
Viewer 런타임과 패키지 자산 해시가 같음을 읽기 확인했다. 대상 CSS는 줄바꿈만 정규화했다. app.js/DB/index 전체를 원본으로 덮어쓰지 않았다. Markdown/수식/PV/인쇄·출력 파이프라인은 변경하지 않았다.

## 검증 증거

`node tests/dictation.browser.cjs` 통과: 격리 Chrome + 합성 문서 + 모의 SpeechRecognition, 실제 IndexedDB를 사용했다. ENV 버튼/이름 저장·reload, nonmodal, interim/final/중복 final, Enter interim 보존·재시작, 선택 끝 삽입, 같은 내용 2회 서로 다른 ID, HTML 문자열 안전 표시, 문서 전환 차단, 숨겨도 @ 실행·trigger 제거, 320/390/1440px 양 테마·버튼 내부 스크롤 접근, 전체화면 왕복·초안 보존·Escape, 실제 reload 후 기록 보존을 확인했다. DB10 합성 문서/대화 레코드를 만든 뒤 DB11로 열어 기존 내용이 유지됨을 검증했다. inDB OFF에서도 문서 삽입은 유지되고 기록 실패를 표시함을 확인했다.

`node --test tests/aiJenaUiContract.test.mjs`: 29/29 통과. 최초 실행은 고정 DB10 기대값 1건 실패했으며 스키마11에 맞춰 갱신 후 통과.
`node --check` dictation.js/app.js/inDB.js/at-command-menu.js/AI_App/aiChat/ai-chat.js 및 PWA 문법 검사, `git diff --check` 수행. `npm run build` 통과(기존 bundle 크기 경고).

미검증: 실제 마이크·브라우저 외부 STT·실서비스 권한/오류 품질, 실제 CM6 UI·undo 왕복, 53개 페이지네이션, DB 강제 abort/blocked 다중 탭, 모든 타이머/문장부호 경계, 포인터 8방향 실조작·터치/가상 키보드·200% 확대·다중 도구 창 계층, 실제 NAS 자동저장, Viewer 웹 동등성/설치 WebView. 모의 STT 성공을 음성 서비스 성공으로 해석하지 않는다.

## Tauri 반영 계획

빌드 큐 ID MDPRO-20261212-DICTATION. Viewer에 원본 기능이 이미 있지만 이번 대상 어댑터의 역이식 필요성은 별도로 비교한다. WebView SpeechRecognition/secure context/마이크 권한과 실제 설치 DB 업그레이드 확인이 필요하다. Viewer의 Docs/mdpro-development/TAURI_BUILD.md를 따라 웹 검증→frontend 자산 준비→native 빌드→설치 앱 검증을 구분한다. Tauri 빌드·설치·배포는 미요청·미실행(WebDAV 웹 build만 검증). 후속 사용자 요청에 따라 받아적기 변경만 커밋·푸시하며 기존 별도 Jena 변경은 제외한다.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/MDPRO/MDproViewer에서 AGENTS.md, Docs/skills/mdpro-dictation/SKILL.md와 integration/acceptance,
C:/CusorApps/WebDav-MD/webdav-md/docs/mdpro-development/changes/2026-12-12-dictation.md를 읽어줘.
기존 받아적기의 UI·문장부호·Enter 1500ms 재개·버튼 표시와 @ 독립·문서 키/읽기전용 차단·성공 삽입별 inDB 히스토리를 비교해 필요한 차이만 반영해줘.
WebDAV app.js/DB 전체 파일로 덮어쓰지 말고 Viewer의 getJenaDocumentKey/feature-tool-settings/편집 transaction을 보존해줘.
격리 프로필로 기존 DB 보존·반복 삽입·reload·inDB OFF·실제 CM6 undo를 검증하고 모의 음성과 실제 마이크 결과를 구분해줘.
변경 문서·목록·Tauri 대기를 갱신해줘. Tauri 빌드/설치/배포/커밋은 이번 명령에 포함하지 않아.
```

## 후속 커밋 전 재검증

사용자의 검증 후 커밋·푸시 요청으로 Chrome 받아적기 회귀와 29개 AI Jena 계약 검사, 문법·diff 검사, 웹 빌드를 재실행해 통과했다. 기존 Jena 변경을 제외한 Git 인덱스의 공유 파일 사본으로 Chrome 회귀를 추가 실행해 통과했다. 커밋 대상 13개 파일의 100MB 제한·금지 파일명·대표 비밀정보 패턴을 검사했고 발견 없음. `.tmp/`, `node_modules/`, `dist/`는 기존 gitignore로 제외됨을 확인했다. 실제 마이크/외부 STT 및 앞서 명시한 미검증 범위는 유지한다.
