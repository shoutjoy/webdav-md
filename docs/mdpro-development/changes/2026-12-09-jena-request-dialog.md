# 2026-12-09 @jena 요청창 레이아웃 복구

- ID: `MDPRO-20261209-JENA-REQUEST-DIALOG`
- 원본: `C:\CusorApps\WebDav-MD\webdav-md`, 미커밋 / 확인일 2026-12-09.
- 대상: `C:\CusorApps\MDPRO\MDproViewer`, 독립 코드 미수정. `js/jena-background.js` 없음 확인, 선행 @jena 이식 필요.
- 상태: 원본 구현·브라우저 UI 검증·웹 빌드 완료. 상대 웹 이식/웹 검증/frontend/native/설치 앱 검증 대기. 배포 없음.

## 문제와 완료 기준

사용자가 제공한 화면에서 제목이 입력칸 아래로 내려가고 작성/닫기 버튼이 붙어 있었다. 기존 openComposer는 textarea를 label 안에 넣고 외부 jena-background.css에만 배치를 의존했다. 외부 CSS가 누락되면 native inline label/textarea/button 레이아웃이 드러날 수 있었다. 사용자의 실제 캐시·네트워크에서 CSS가 누락된 정확한 원인은 미확인이다.

제목·여러 줄 입력칸·버튼 행을 분리하고, 캐시/오프라인 상황에서 외부 CSS가 없어도 폼을 사용할 수 있게 한다. 기존 작성/닫기/Esc/중복 열기·백그라운드 실행 동작을 보존한다. AI Jena 헤더·Alt+4·문서 렌더러 변경 없음.

## 구현과 호출 순서

`mdpro/js/jena-background.js/openComposer`:

1. 기존 dialog가 있으면 같은 입력칸에 포커스, 중복 생성하지 않는다.
2. dialog 내부 style에 모든 폼 규칙을 `#jena-request-dialog` 범위로 설치한다. 외부 stylesheet 요청 완료 여부에 의존하지 않는다.
3. label에 `id=jena-request-title`, `htmlFor=jena-request-input`을 지정하고 dialog의 aria-labelledby를 연결한다.
4. textarea를 label 밖의 형제 노드로 배치하고, 작성/닫기 버튼은 별도 `.jena-request-actions` 행에 넣는다.
5. flex column/gap, 명시적 padding/font/line-height/색/버튼 크기 및 focus-visible을 적용한다. dialog는 viewport 너비-32px·높이-32px 안에 배치하고, 420px 이하 높이는 여백·입력 높이를 축소한다. 입력칸은 세로 resize와 여러 줄 입력을 유지한다.
6. 기존 submit → dialog.close → write(prompt), 닫기 버튼/Esc 및 close 이벤트 후 DOM 제거를 유지한다.

```js
label.htmlFor = 'jena-request-input';
input.id = 'jena-request-input';
actions.append(submit, cancel);
form.append(label, input, actions);
dialog.appendChild(form);
dialog.showModal();
```

`mdpro/css/jena-background.css`에서는 이동한 composer 규칙을 제거하고 기존 플로팅 버튼·빛남·reduced-motion 규칙을 유지했다. index/PWA의 JS와 CSS URL은 `20261209-3`, PWA 캐시는 `20261209-jena-background-3`으로 갱신했다. 신규 패키지 없음. 기존 컨트롤에 새 숨김/삭제 규칙 없음.

## 검증

- `node tests/jenaComposer.browser.cjs` 종료 0. 1440×1000, 390×844, 320×568, 640×360 × 외부 CSS 정상/404, 총 8조건.
- 각 조건에서 실제 앱의 요청창을 열고 title→input→buttons의 좌표 순서·겹침 없음·viewport 경계·elementFromPoint 클릭 가능성을 검증했다. 여러 줄 Enter가 자동 전송하지 않음, 작성 prompt 전달, 닫기·Esc, 중복 열기 방지 통과.
- PC·모바일 캡처를 직접 확인했다. 증거: `artifacts/jena-composer-20261209/`의 조건별 PNG와 `results.json`. desktop.png/mobile.png는 수정 전 기본 요청창 캡처다.
- `node --test tests/aiJenaUiContract.test.mjs`: 29/29 통과.
- `node --check mdpro/AI_App/aiChat/ai-chat.js`, `node --check mdpro/js/jena-background.js`, `git diff --check` 통과.
- `npm run build` 종료 0, 기존 500kB chunk 경고 유지.
- 브라우저 테스트는 요청창 동작을 위한 모의 AI API를 사용한다. 외부 CDN 요청 차단 fixture에서 기존 초기화 오류 toast가 표시되나 요청창 DOM·입력·전송 검사는 독립 검증했다. 실제 AI 생성 품질·사용자 운영 서버 캐시·모바일 실기기·NAS·설치 앱은 미검증.

## 상대 앱 대응과 Tauri 계획

| 원본 | 대상 대응/차이 | 상태 |
| --- | --- | --- |
| JenaBackground.openComposer | 대상 js/jena-background.js 없음 | 선행 @jena 백그라운드 기능 이식 후 dialog 함수만 선택 적응 |
| index/PWA URL | Viewer 자체 index·자산 및 Tauri frontend | 실제 배포 자산 구조 재확인 필요 |

Viewer 전체 파일을 덮어쓰지 않는다. 선행 문서 `2026-12-09-jena-mention-image-transcription.md`, `2026-12-09-jena-command-cleanup.md`의 API·문서 브리지를 먼저 적응한다. Tauri 대기 ID `MDPRO-20261209-JENA-REQUEST-DIALOG`: 웹 이식/검증/frontend 준비/native 빌드/설치 검증 모두 대기. Tauri 빌드 요청 없음. 향후 빌드 요청 시 대상 `Docs/mdpro-development/TAURI_BUILD.md`를 따른다.

## 다른 앱 재명령

```text
C:\CusorApps\MDPRO\MDproViewer에서 AGENTS.md와 WebDAV의 docs/mdpro-development/changes/2026-12-09-jena-request-dialog.md 및 선행 @jena 문서를 읽어줘. Viewer의 백그라운드 작성 API를 보존하며 @jena 요청창 제목/textarea/작성·닫기 버튼을 분리하고 dialog 범위 스타일을 자체 설치해줘. 외부 CSS 정상/누락, PC/모바일/짧은 화면에서 입력·전송·닫기·Esc·중복 열기와 viewport 경계를 검증해줘. 전체 파일을 복사하지 말고 개발 문서·목록·Tauri 대기를 갱신해줘. 이번에는 Tauri 빌드·배포·커밋하지 마.
```

## 후속: Ctrl+Enter 작성 단축키 (2026-12-09)

사용자 요청으로 `openComposer`의 요청 textarea에 Ctrl+Enter를 추가했다. `form.requestSubmit(submit)`을 호출하여 버튼 클릭과 같은 required 검사·공백 검사·submit/write 경로를 사용한다. 일반 Enter는 줄바꿈을 유지한다. IME 조합 중 Enter, 키 반복, 다른 modifier 조합은 전송하지 않는다. 작성 버튼 title에 `작성 (Ctrl+Enter)`, aria-keyshortcuts에 `Control+Enter`를 연결했다. 기존 버튼·닫기·Esc 및 ID를 보존했다.

index/PWA의 jena-background.js URL을 `20261209-4`, PWA 캐시를 `20261209-jena-background-4`로 갱신했다. CSS 버전은 변경하지 않았다. 같은 브라우저 8조건 검사에서 Ctrl+Enter 작성·빈 입력 차단·IME 조합 차단·키 반복 차단을 추가 검증했다. UI 계약 29개 및 문법/diff 검사·웹 빌드도 재실행했다. 실제 AI 생성은 모의 처리이며 기존 미검증 범위를 유지한다.

Viewer의 동일 helper는 아직 없어 상대 소스 미수정·웹/frontend/native/설치 앱 검증 대기를 유지한다. 위 재명령 시 이 textarea keydown → requestSubmit 연결과 접근성 속성도 포함하고, 일반 Enter/IME/빈 입력/중복 요청 방어를 함께 검증한다. 커밋·배포·Tauri 빌드하지 않는다.
