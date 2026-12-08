# 2026-12-07 AI Jena 보기 모드 실시간 문서 쓰기

- 변경 ID: `MDPRO-20261207-JENA-VIEW-STREAM`
- 원본: `C:\CusorApps\Webdav_md\webdav-md` / 대상: `C:\CusorApps\md-viewerVscode\md_viewer`
- 작성·확인: 2026-12-07. 원본 소스 미커밋, 본 문서는 원본 저장소에만 작성.
- 상태: WebDAV 구현·웹 빌드·Chrome 모의 스트림 확인. Viewer 미이식, frontend/native/설치 검증 미실행.

## 요청과 완료 기준

먼저 `git pull` 실행: SSH의 제한 환경 실행 오류 후 권한 확장 재시도로 성공, `Already up to date.` 확인. 작업 전 저장소는 깨끗했다.

기존에는 실시간 문서 쓰기 시작 시 편집 모드로 강제 전환했다. 이제 보기 모드를 유지하면서 생성 중인 문서를 Markdown으로 표시한다. AI Jena의 기존 실시간 문서 쓰기 옵션과 삽입 위치 설정은 그대로 사용한다. 선택 대체·앞뒤 원문·백업·취소 시 부분 답변·완료 시 최종 답변을 보존한다. 자동 옵션 변경이나 UI 컨트롤 변경 없음.

## 실제 구현

- `mdpro/js/app.js`의 `startRealtimeDocStream`: `toggleMode('edit')` 강제 호출 제거. 원래 문서·선택 범위 계산은 유지.
- `applyRealtimeDocText`: 기존 textarea/CodeMirror 갱신과 input 이벤트를 유지하고 `scheduleRealtimeDocViewRender()` 호출 추가. 숨은 CodeMirror의 스크롤은 편집 모드에서만 수행.
- `scheduleRealtimeDocViewRender`: 보기 모드에서만 80ms 간격으로 청크들을 묶어 `await renderMarkdown({ force: true })` 실행. busy/pending 플래그로 중복 렌더 호출을 직렬화하고 처리 중 들어온 변경은 후속 렌더로 반영한다. 세션 종료 후에도 마지막 렌더는 실행한다. 편집 모드 복귀 시 예약된 보기 렌더는 건너뛴다.
- `renderMarkdown`의 기존 snapshot/token 검증 및 MathRender/MathJax 경로를 재사용한다. 수식 전처리·PV·인쇄·내보내기 파서는 변경하지 않았다. PV/miniPV는 기존 input 구독 경로를 유지한다.
- `mdpro/index.html`: app.js의 `jenaViewStream=20261207-1` 캐시 키 추가.
- `mdpro/Apps/PWA/service-worker.js`: 캐시 버전 `20261207-jena-view-stream-1`로 갱신.
- `tests/aiRealtimeDocStreaming.test.mjs`: 기존 fixture에 누락된 `importedEditorSelection` 추가. 보기 유지·완료 전 렌더·렌더 직렬화·취소 직전 청크 최종 반영 검사 추가.
- `tests/aiRealtimeDocView.browser.cjs`: 격리 Chrome/Vite에서 앱 초기화 완료 후 실제 AIChatBridge 스트림 API와 DOM 검사. 실제 공급자 호출 없음.

핵심 흐름:

```js
editorTextarea.dispatchEvent(new Event('input', { bubbles: true }));
scheduleRealtimeDocViewRender();
followRealtimeDocCaret(caret);
```

## 상대 앱 대응표와 이식 순서

| 원본 | 대상 실제 확인 | 차이·선행 작업 | 상태 |
| --- | --- | --- | --- |
| `mdpro/js/app.js`의 실시간 문서 API | `js/app.js`의 `window.AIChatBridge` | 대상에는 `startRealtimeDocStream`, `applyRealtimeDocText` 이름의 구현이 없음을 확인. 문서/선택·undo·저장 API에 맞춘 문서 스트림 브리지 선행 구현 필요 | 미이식 |
| `mdpro/AI_App/aiChat/ai-chat.js`의 실시간 문서 쓰기 | `AI_App/aiChat/ai-chat.js` | 대상에는 채팅 `streamingEnabled`와 `#ai-chat-streaming` 옵션 존재. 원본 `realtimeDocWrite` 이름의 문서 쓰기 구현은 찾지 못함. 채팅 스트림 표시와 문서 쓰기 옵션을 구분해야 함 | 미이식 |
| 원본 index/PWA 캐시 | 대상 index/PWA 및 Tauri 자산 | 대상 초기화와 캐시 구조 확인 후 개별 갱신. 전체 파일 복사 금지 | 대기 |

대상은 독립 구현이므로 경로에서 `mdpro/`만 제거한 패치나 전체 파일 덮어쓰기로 이식하지 않는다.

## 회귀 예제와 검증

- `node --test tests/aiRealtimeDocStreaming.test.mjs tests/aiRealtimeDocCaret.test.mjs tests/aiImportedSelection.test.mjs tests/aiJenaUiContract.test.mjs tests/markdownMathPlaceholders.test.mjs tests/markdownBold.test.mjs`: 55개 통과.
- `node --check mdpro/js/app.js`, `node --check mdpro/AI_App/aiChat/ai-chat.js`: 통과.
- `npm run build`: 통과. 기존 큰 chunk 안내 경고 존재.
- `node tests/aiRealtimeDocView.browser.cjs`: Chrome 모의 청크로 보기 유지, 생성 완료 전 제목·굵게 렌더, 중지 직전 청크 반영, 완료 시 최종 문자열 반영 통과. 제한 환경에서는 Chrome 디버깅 파일 생성 실패하여 권한 확장 실행. 초기 검사에서 초기화 전 실행 문제를 수정하여 최종 통과.
- `git diff --check`: 통과. UI 삭제·숨김·overflow 스타일 변경 없음.
- 실제 AI 공급자 응답·NAS 저장·배포·수식 전체 계약의 실제 main/PV 회귀는 이번에 검증하지 않았다. 파서는 그대로이며 공통 렌더러를 사용한다. 브라우저 모의 결과를 실제 모델 검증으로 간주하지 않는다.

## Tauri 반영 계획

대기 목록 ID `MDPRO-20261207-JENA-VIEW-STREAM`. Viewer 웹 이식 후 독립 문서 브리지/AI UI/index/PWA 자산을 frontend 빌드에 포함해야 한다. `Docs/mdpro-development/TAURI_BUILD.md`에 따라 빌드 전 검사 후 Tauri/dist 포함 여부와 설치 앱에서 생성 중 보기 모드 유지·중지·최종 반영을 확인한다. 이번에는 대상 런타임 수정, frontend 준비, native 빌드, 설치, 배포 모두 실행하지 않았다.

## 다른 앱에서 다시 실행할 명령

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 작업해줘. AGENTS.md, Docs/mdpro-development/README.md,
그리고 원본 C:\CusorApps\Webdav_md\webdav-md\docs\mdpro-development\changes\2026-12-07-jena-view-streaming.md 및 수식 렌더 계약을 읽어줘.
대상에는 원본과 같은 실시간 문서 쓰기 브리지가 없으므로 AIChatBridge와 채팅 스트리밍·문서 삽입 구조를 먼저 확인하고,
선택 대체/원문 백업/undo/저장/중지/이어쓰기를 보존하는 문서 스트림 기능을 대상 구조에 맞춰 구현해줘.
보기 모드를 강제로 편집 모드로 전환하지 말고, 청크 갱신을 묶어 기존 공통 Markdown 렌더러로 직렬 처리해줘.
생성 완료 전 보기 본문 갱신, 마지막 청크·최종 정리 문자열 반영, 편집 모드 동작, main/PV 수식 표시를 검증하고 기술문서와 대기 목록을 갱신해줘.
전체 파일 덮어쓰기는 하지 말고 기존 컨트롤을 보존해줘. Tauri 빌드·설치·배포는 별도 요청이 있을 때만 수행해줘.
```
