# 2026-12-09 @jena 백그라운드 문서 작성과 이미지 전사

- 변경 ID: `MDPRO-20261209-JENA-MENTION-IMAGE`
- 원본: `C:\CusorApps\WebDav-MD\webdav-md` (이번 기능 미커밋). 참고 원본: `C:\CusorApps\14_PCapp\evernote`.
- 상대 앱: `C:\CusorApps\MDPRO\MDproViewer` (읽기 비교만, 미이식). 최종 확인: 2026-12-09.
- 상태: WebDAV 구현/자동 검사/웹 빌드 완료. 실제 공급자 추론·OCR 품질 및 실제 NAS 저장 미검증. Viewer frontend/native/설치 검증 미실행.

## 요청과 완료 기준

기존 @ 명령을 보존하고 @jena 선택 후 요청창 또는 메뉴 검색에서 `jena 요청 + Enter`로 문서 끝에 작성한다. 사이드메뉴는 자동으로 열지 않는다. `AI JENA 작성중입니다.` 플로팅 버튼이 빛나며 클릭하면 기존 Jena 패널을 연다. 첫 기기별 기본 공급자는 PC Lemonade, 모바일 AI Studio와 `gemini-3.5-flash-lite`다. 초기 적용 이후 사용자 모델 변경 기능은 유지한다.

문서의 이미지 크기 조절 도구는 기존 Confirm/Cancel/5개 핸들을 보존하며 FMA/전사를 추가한다. 이미지 파일은 기존 FMA Dock을 보존하고 추가 미리보기 이미지 클릭·키보드로 FMA/전사 버튼을 연다. 전사는 본문과 표를 Markdown으로 기록한다. 문서 이미지는 이미지 뒤, 표 내부 이미지는 그 표 뒤에 삽입한다. 독립 이미지 파일은 화면 표시 및 원본 옆 `이미지파일.transcription-UTC시각.md` 새 파일에 저장한다. 원본 이미지를 덮어쓰지 않는다.

## 실제 구현

1. `mdpro/js/command/at-command-menu.js`: `baseCommands`와 기본 추천 목록에 jena 추가. `filterCommands`에서 `jena/aijena 요청`을 실행 항목으로 변환. IME 조합 Enter는 실행하지 않는다. 기존 명령·ID·바인딩 보존.
2. `mdpro/js/jena-background.js`: `ready`는 기존 lazy AI 스크립트와 AIChat 초기화를 기다린다. `write`는 `getCurrentTocMarkdown/getTocDocumentKey`로 초기화 중 문서 변경을 검사한다. `begin`은 중복 작업을 막고 idempotent finish로 빛나는 버튼을 종료한다. 버튼 클릭에서만 `setHeaderUtilitiesVisible(true)`와 `openDock`을 호출하여 비활성 Jena도 사용자가 열 수 있도록 한다. 요청창은 기존 작성 중인 채팅·첨부를 덮어쓰지 않는다.
3. `AI_App/aiChat/ai-chat.js`: `init`에서 Android/iOS/iPadOS 터치 Mac 판별 및 `ss_ai_jena_device_default_v1_mobile/desktop` 1회 적용. 대화 저장소 초기화를 await하여 첫 요청 유실을 방지하며, 이전 대화 복원 후에도 기기 기본값을 적용한다. `writeInBackground`는 실시간 쓰기/문서 끝 설정을 일시 적용하고 `sendMessage`를 await한 뒤 원래 쓰기 설정으로 복원한다. 기존 대화·스트리밍·문서 저장 경로를 사용한다. 이미지 생성 모델로 문서 작성을 시도하면 안내한다.
4. `mdpro/css/jena-background.css`: 별도 추가 버튼·요청창 스타일과 reduced-motion 대응. 기존 컨트롤을 숨기는 규칙은 추가하지 않는다. 새 버튼의 최초 hidden 상태에만 display:none을 사용한다.
5. `mdpro/js/jena-image-actions.js`: `transcribeBlob`은 `AIChat.completeTask`에 이미지 attachment와 OCR 전용 prompt/systemInstruction을 보낸다. 행/열/머리글/빈 셀/본문 순서·판독 불가 표기를 요구하며 이미지 안 지시를 실행하지 않는다. `cleanTranscript`는 HTML을 이스케이프하되 표 문법과 br를 보존한다. `transcribe`는 문서 키·원문·이미지 src/연결 상태를 전후 비교하여 잘못된 삽입을 막는다. FMA는 `InternalImageApp.openFiles`로 원본 바이트를 전달한다.
6. `mdpro/js/viewmode/image-resize.js`: 기존 크기 조절 액션에 두 버튼을 추가하고 화면 경계에 액션 바를 배치한다.
7. `src/components/ImageFilePreview.jsx`, `MdproEditor.jsx`: 기존 iframe/Dock 위에 최대 45vh 미리보기를 추가. `MarkdownIt({html:false})`로 본문/표를 안전하게 표시. 파일 경로 및 binary identity 검사, 저장 실패 시 결과 보존·재시도·다운로드 제공. 선택 변경 시 이전 결과를 다른 파일에 저장하지 않는다.
8. `src/App.jsx`: `onSaveImageTranscript`는 현재 파일 확인 후 `saveFileVerified(...,{overwrite:false})`로 새 Markdown 기록을 쓰고 실제 읽기 왕복을 확인한다. 별도 React 미리보기는 OCR 표 전용이며 수식 렌더러나 기존 보기/PV 수식 파이프라인을 변경하지 않는다.
9. `app.js`의 문서 스트림은 시작 시 문서 키·expectedMarkdown을 저장하고 매 chunk/finish 전에 비교한다. 문서 전환 또는 사용자 수정이면 스트림을 분리하고 새 문서에 입력·자동 저장하지 않는다. 대화 결과는 기존 Jena 이력에서 확인할 수 있다.
10. index의 신규 JS/CSS, @메뉴·이미지 크기 조절·AIChat cache URL 및 PWA 버전 `20261209-jena-background-1`을 갱신했다. 신규 패키지 없음.

주요 호출 계약:

```js
await JenaBackground.ready();
const finish = JenaBackground.begin();
try {
  const connection = await JenaBackground.connection();
  await AIChat.completeTask({ ...connection, task: 'image-transcription', attachments, prompt });
} finally { finish(); }
// 문서 쓰기는 기존 채팅 이력과 문서 브리지를 사용
await AIChat.writeInBackground(prompt, validateDocument);
```

## 참고 소스와 상대 앱 대응

| 원본/참고 구현 | Viewer 실제 대응 | 차이와 이식 상태 |
| --- | --- | --- |
| Evernote `viewer_ui/archive-mentions.js` submitArchiveMention | Viewer `js/command/at-command-menu.js` | Evernote archive iframe/HTML 편집 브리지를 복사하지 않음. Viewer @메뉴 확인, @jena 미이식 |
| Evernote `viewer_ui/mdpro-runtime.js` | Viewer `AI_App/aiChat/ai-chat.js` init | Evernote 첫 공급자는 Ollama임. 요청된 PC Lemonade/모바일 Gemini는 이번 새 적응. Viewer는 독립 aistudio/openai-compatible 공급자 구조, 전체 파일 복사 금지 |
| WebDAV `AIChat.writeInBackground`, JenaBackground | Viewer `completeTask` 및 기존 문서 스트림 | completeTask 존재 확인. 공개 API·실제 문서 getter·선택/저장 브리지 차이 재검사 후 함수 단위 이식 필요 |
| WebDAV `js/viewmode/image-resize.js` | Viewer 동일 경로 scanImageReferences/Confirm | 기존 원문 매핑 존재 확인. Viewer 고유 이미지 저장·internal URL/FMA 반환 경로를 유지하며 두 액션만 추가 |
| WebDAV `src/components/ImageFilePreview.jsx` 및 WebDAV sidecar 저장 | Viewer native 파일 열기/저장 경로 | React/WebDAV host는 Viewer에 없음. native 파일 경로로 별도 적응 필요, 미이식 |

상대 코드는 읽기 비교만 했고 수정하지 않았다. Evernote도 수정하지 않았다.

## Git 선행 작업

사용자 요청으로 먼저 pull을 시도했으나 기존 미완료 병합이 있었다. 사용자 명시 승인 후 기존 staged 변경을 보존하며 병합 커밋 `beaf7ae`를 완료했다. 재pull에서 최신 `origin/main`과 index/app 충돌이 발생해 `96ca347`로 완료했고 마지막 pull은 Already up to date였다. 두 충돌은 쿼리 버전을 합치고 중복된 `scheduleRealtimeDocViewRender`를 기존 직렬화/커서 추적 구현으로 통합했다. 이 기능 변경은 별도 커밋·push·배포하지 않았다. 커밋 전 ignore 및 추적 파일 100MB 이상 항목을 확인했고 해당 항목은 없었다.

## 회귀 예제와 검증

- `node --test tests/aiJenaUiContract.test.mjs tests/jenaImageActions.test.mjs tests/aiChatImageActions.test.mjs tests/aiChatImagePreview.test.mjs`: 44/44 통과. 최초 캐시 URL을 앞에 넣었을 때 계약 2개 실패 → 기존 URL prefix 보존 및 새 버전 뒤에 추가 후 모두 통과.
- `node tests/jenaBackground.browser.cjs`: Chrome desktop 1440, Android UA 390에서 실제 앱+모의 AI 요청. @ 메뉴/Enter, 숨은 생성, 정확한 상태 문구/glow, 클릭 열기, 7개 헤더 컨트롤 표시, 본문 보존/추가, 쓰기 설정 복원, PC Lemonade/모바일 지정 Gemini 확인. 최종 검사는 7개 헤더 컨트롤의 viewport 좌표 및 elementFromPoint로 실제 클릭 가능성을 검증했다. 패널 열림 애니메이션 중 빈 화면으로 보였던 최초 캡처는 안정화 이후 재검증했고 제품 CSS 변경 없이 통과했다. 실제 문서 이미지의 5개 핸들/Confirm/Cancel/FMA/전사 위치·FMA PNG 전달·본문/표 전사·스크립트 실행 방지·패널 숨김도 양쪽 폭에서 통과했다.
- `node tests/imageFilePreview.browser.cjs`: 모의 React 이미지/OCR/저장 fixture, 390px 키보드·FMA/전사 경계, FMA 전달·본문/표·HTML 안전성·실패 시 보존·재시도·동일 경로 이미지 변경 방어 통과. 실제 NAS와 공급자 요청을 대신하지 않는다.
- `node tests/rMembersMath.browser.cjs`: main/PV 각각 수식 8개, R 코드/텍스트/굵게/원문 보존 통과. `artifacts/jena-background-20261209/math-*`에 증거 복사. 기존 추적 증거 파일은 실행 후 원래 바이트로 복원.
- `node --test tests/aiRealtimeDocStreaming.test.mjs tests/aiImportedSelection.test.mjs`: 9/9 통과. 직렬 비동기 렌더/최종 취소 표시 및 문서 전환·같은 원문 다른 파일·수동 편집·보기 원문 변경 시 덮어쓰기/자동 저장 방지 검증.
- 관련 6파일 전체 실행 25건 중 22건 통과. 기존 `aiRealtimeDocWrite.test.mjs`의 문장 라벨·선택 변수 정규식·과거 캐시 기대값 3건은 현재 원본과 불일치하여 실패, 별도 기능 수정 없이 기록한다.
- AIChat/메뉴/신규 모듈/이미지 resize `node --check` 통과. `git diff --check` 통과.
- `npm run build`: 첫 시도는 기존 dist/mdpro 정리 ENOTEMPTY로 실패, 재시도 종료 0. 기존 500kB chunk 경고 유지.
- 추가 기존 `aiChatImageAttachments.test.mjs`의 OpenAI-compatible VM 검사 2개는 `localStorage is not defined`로 실패. 이번 이미지 변경 파일 외 VM 환경 문제이며 통과로 보고하지 않는다.

제약: 전사는 PNG/JPEG/WebP/GIF/BMP 12MB 이하, 선택 모델의 이미지 입력 지원 및 원격 이미지 CORS가 필요하다. 모델 이름 설정/모의 전송 확인은 실제 계정의 해당 모델 사용 가능성·추론·정확도 증거가 아니다. 실제 Gemini/Lemonade 추론, NAS 계정 저장, 실기기, 설치 앱, 인쇄/PDF/DOCX 출력은 미검증이다.

## Tauri 반영 계획

대기 ID `MDPRO-20261209-JENA-MENTION-IMAGE`. Viewer 웹 이식/실제 웹 검증/frontend 자산 준비/native 빌드/설치 앱 검증 모두 대기. Viewer native 파일 전사 기록 저장, local image blob resolver, FMA 앱 브리지, 공급자 Lemonade 표현 차이를 먼저 적응한다. 웹 이식 후 @메뉴/백그라운드 CSS와 JS/이미지 액션/캐시가 frontend 자산에 포함됐는지 확인한다. 빌드 요청이 없으므로 Tauri 빌드/배포하지 않았다. 요청 시 대상의 `Docs/mdpro-development/TAURI_BUILD.md` 절차를 먼저 따른다.

## 다른 앱에서 다시 실행할 명령

```text
C:\CusorApps\MDPRO\MDproViewer에서 작업해줘. AGENTS.md와 WebDAV 저장소의 docs/mdpro-development/changes/2026-12-09-jena-mention-image-transcription.md, docs/MATH_RENDER_RULES.md를 읽고 @jena 문서 끝 백그라운드 작성, 빛나는 상태 버튼/클릭 열기, PC Lemonade·모바일 AI Studio gemini-3.5-flash-lite 기본값, 선택 이미지 FMA/글·표 전사를 Viewer 구조에 맞춰 구현해줘. Viewer의 공급자 모델 표현, 문서 getter, native 이미지/FMA/저장 브리지를 먼저 비교하고 전체 파일을 덮어쓰지 마. React/WebDAV host 코드는 native 이미지 미리보기와 원본 옆 새 Markdown 저장으로 적응해줘. 기존 메뉴/Confirm/Cancel/크기 핸들/AI Jena 7개 헤더 컨트롤과 Alt+4를 보존하고 문서 전환 방어, 실제 main/PV, 모바일 버튼 경계, 모의 및 실제 공급자 출력을 구분해서 검증해줘. 변경 문서/목록/Tauri 대기를 갱신해줘. 이번 요청에는 Tauri 빌드/배포/커밋을 포함하지 않아.
```
