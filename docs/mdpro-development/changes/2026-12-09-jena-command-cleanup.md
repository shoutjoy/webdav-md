# 2026-12-09 @jena 호출 문자열 잔여 수정

- ID: `MDPRO-20261209-JENA-COMMAND-CLEANUP`
- 원본: `C:\CusorApps\WebDav-MD\webdav-md` / 미커밋, 2026-12-09.
- 선행 구현: [@jena 백그라운드 작성·이미지 전사](2026-12-09-jena-mention-image-transcription.md).
- 대상: `C:\CusorApps\MDPRO\MDproViewer` / 읽기 비교만, 웹 이식·웹 검증·frontend·native·설치 검증 대기. 빌드·배포 요청 없음.

## 문제와 변경

사용자 화면에 @jena 실행 후 `@`와 불필요한 요청 관련 문구가 남았다. `at-command-menu.js/removeTriggerText`의 native `setRangeText`는 `codemirror-prototype.mjs/installTextareaCompatibility`가 정의한 value accessor를 거치지 않는다. 숨은 textarea 값만 지워지고 실제 CodeMirror 문서는 그대로였다. 초기 검증이 native textarea만 사용해 이 차이를 놓쳤다.

`removeTriggerText`는 CodeMirror가 있으면 정확한 호출 범위에 `view.dispatch({changes:{from:start,to:end,insert:''},selection:{anchor:start},userEvent:'input.at-command'})`를 사용한다. native mirror를 갱신한 후 기존 input 이벤트로 원문·저장 경로에 전달한다. 일반 textarea는 value setter를 통해 수정한다. `openFromTrigger`가 저장한 호출 문자열·문서 키를 재확인하고 변경된 파일/위치에서는 실행을 중단한다. 문서 전체의 @를 제거하는 정규식은 사용하지 않는다. 기존 이메일, 다른 @ 문자, 앞뒤 본문, 메뉴 명령과 키보드 동작을 보존한다.

`AIChat.writeInBackground` 중에만 `backgroundDocumentOnly`를 켜고 finally에서 원래 값으로 복원한다. 공급자 요청의 최종 systemInstruction에 완성 본문만 출력하고 @jena/요청문 반복·인사·작성 계획·완료 보고를 출력하지 말라는 규칙을 덧붙인다. generalAnswer 및 검색 모드에서도 공통 적용한다. 생성된 문장을 광범위한 정규식으로 삭제하지 않으므로 사용자의 정상 본문·제목·표·목록은 보존한다. 실제 모델의 지침 준수 품질은 별도 검증이 필요하다.

수정 파일: `mdpro/js/command/at-command-menu.js`, `mdpro/AI_App/aiChat/ai-chat.js`. index @메뉴 및 app.js AIChat 동적 로드 버전 `20261209-2`, PWA 캐시 `20261209-jena-background-2` 갱신. 기존 UI 컨트롤 삭제/숨김 없음. 수식 파서·MathJax·인쇄/PDF/DOCX 경로 변경 없음.

## 검증

- AI Jena UI 계약 29개 + 문서 스트림/선택 영역 9개, 총 38개 통과.
- `node --check` AIChat/at-command-menu 및 `git diff --check` 통과.
- `node tests/jenaBackground.browser.cjs`: PC/모바일 native textarea 경로 검증.
- `$env:JENA_TEST_COMPAT='1'; node tests/jenaBackground.browser.cjs`: 제품의 실제 installTextareaCompatibility를 브라우저에 로드하고 CodeMirror view API fixture와 연결. 기존 native 삭제 시 @가 남는 원인을 재현한 뒤 수정 경로 검증. 이 fixture는 실제 CodeMirror CDN 전체 엔진을 로드한 실기기 검증과 구분한다.
- 두 경로에서 `@jena 한국어로 본문 작성` 전체 입력 또는 메뉴 입력을 실행하면 원문은 `원래 본문\n\n작성된 본문`만 남는다. `보존 @ 문자 a@b.com`과 호출 뒤 문단은 그대로 보존되고 요청문은 모델 요청에만 전달된다. 새 본문 전용 지시가 실제 전송 요청에 포함되는지 검사했다. AI 응답은 모의 처리하며 실제 공급자의 문장 품질은 미검증.
- 브라우저 테스트 보존 사례 추가 중 열린 AI 패널의 포커스 때문에 fixture 메뉴 검색이 숨겨져 1회 timeout 발생. 패널을 닫고 편집기 포커스를 명시한 후 재검증했다.
- 호환 레이어 경로 증거: `artifacts/jena-command-cleanup-20261209/`; native 경로: `artifacts/jena-background-20261209/`.
- `npm run build` 종료 0. 기존 chunk 크기 경고 유지.

## 상대 앱과 Tauri

Viewer의 `js/command/at-command-menu.js/removeTriggerText`에도 native setRangeText 호출이 존재함을 읽기 확인했다. 실제 Viewer 편집기 호환 계층과 source getter/문서 키/AIChat 공급자 구조를 확인한 뒤 함수 단위로 적응해야 한다. 전체 파일 복사 금지. Viewer/원본 Evernote 소스는 수정하지 않았다.

대기 ID `MDPRO-20261209-JENA-COMMAND-CLEANUP`: 웹 이식, 실제 웹 검증, frontend 자산, native 빌드, 설치 앱 검증 모두 대기. 빌드 요청 시 Viewer의 `Docs/mdpro-development/TAURI_BUILD.md`를 먼저 따른다.

## 재실행 프롬프트

```text
C:\CusorApps\MDPRO\MDproViewer에서 AGENTS.md와 WebDAV의 docs/mdpro-development/changes/2026-12-09-jena-command-cleanup.md 및 선행 @jena 문서를 읽어줘. @ 명령 삭제를 native setRangeText 대신 실제 CodeMirror transaction/일반 textarea setter로 연결하고 호출 범위·문서 키를 검증해줘. @jena 완성 본문 전용 지시를 기존 AI 파이프라인에 적응하고 기존 문서의 정상 @/이메일/앞뒤 본문·제목·표·목록을 보존해줘. 전체 파일을 복사하지 말고 두 편집 경로의 재현·본문 저장/재열기를 검증해줘. 변경 문서·목록·Tauri 대기를 갱신하되 이번에는 빌드·배포·커밋하지 마.
```
