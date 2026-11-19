# Jena 보기 실시간 작성·FLM 첫 본문 이식

- 변경 ID: MDPRO-20261120-JENA-LIVE-FLM-PORT
- 작성/확인: 2026-11-20. 이번 소스와 함께 커밋, 식별자는 Git 이력 참조.
- 원본: C:/CusorApps/MDPRO/MDproViewer의 Docs/mdpro-development/changes/2026-11-20-jena-live-view.md (개정 1.1), 2026-11-20-flm-first-token.md 및 실제 js/app.js, AI_App/aiChat/ai-chat.js 읽기 비교.
- 대상: C:/CusorApps/WebDav-MD/webdav-md. Viewer 원본 수정 없음.

## 구현과 앱별 적응

Viewer begin/update/finishAIChatDocumentWrite 대신 WebDAV의 startRealtimeDocStream → writeRealtimeDocStreamChunk → applyRealtimeDocText → finishRealtimeDocStream/cancelRealtimeDocStream 경로에 적용했다. 시작 시 강제 edit 전환을 제거했다. 기존 CodeMirror dispatch, textarea, currentMarkdown, input/change, undo, 원문 백업, 자동저장, PV/miniPV 알림 경로는 보존했다. 모드별로 편집 caret 추적 또는 scheduleRealtimeDocViewRender를 호출한다. 숨은 CodeMirror의 scrollIntoView는 편집 모드에서만 호출한다.

mdpro/js/app.js의 새 보기 큐는 공통 renderMarkdown을 직렬 호출하고 진행 중 추가 수신은 최신 원문으로 후속 처리한다. 갱신 사이 80ms 대기, finally 플래그 복구, 실패 경고를 유지한다. 렌더 뒤 두 animation frame으로 레이아웃 반영을 기다리고 getActiveScrollTarget()의 실제 viewer-container를 문서 끝으로 이동한다. 중간 삽입은 강제 하단 이동하지 않는다. Chrome에서 처음 발견한 하단 10px 오차는 이 대기로 해소했다.

FLM: WebDAV ai-chat.js에는 shouldPlanGemmaAnswer/completePlannedGemmaAnswer 선행 계획 요청이 없다. 불필요한 계획 계층을 새로 가져오지 않았다. completeTaskVision의 기존 disableThinking/quick 조건과 AIChatBridge.complete의 enableThinking=false 조건에 FLM 전용 think=false, reasoning_effort='none'을 추가했다. 일반 Lemonade와 명시 추론 조건, 선택 모델, 요청 한도, 인증/취소/본문 스트림은 보존한다. 신규 저장 키·의존성·워밍업 없음.

전체 파일 복사 없이 함수 단위 적응. mdpro/index.html 부모 query는 jenaLiveView=20261120-1, jenaFollow=20261120-2, flmFirstToken=20261120-1; lazy chat query는 flmFirstToken=20261120-1. PWA 캐시 20261120-jena-view-follow-2.

## 계약과 검증

M-01~M-13 기존 공통 MathRender/렌더 토큰/원문 보존 경로 재사용. 수식 전처리·인쇄·PDF·DOCX 출력 변경 없음. UI 배치/ID/컨트롤 삭제나 신규 숨김 CSS 없음. AI Jena 필수 컨트롤 계약 유지.

- node --check mdpro/js/app.js 및 mdpro/AI_App/aiChat/ai-chat.js 통과.
- node --test tests/aiJenaUiContract.test.mjs tests/aiJenaResume.test.mjs tests/mathRenderContract.test.mjs: 33/33 통과.
- tests/aiJenaLiveView.test.mjs: 직렬 갱신·후속 갱신·끝/중간 추적 정책·모드 유지·FLM 조건 2/2 통과.
- tests/aiJenaLiveView.browser.cjs: 실제 Chrome, Vite iframe, 합성 본문 전달. 완료 전 표시/최종본/보기 유지/40·65문단 스크롤 통과. 각각 높이1795/2835, viewport777, scrollTop1018/2058로 하단 차이0px.
- 초기 sandbox Chrome은 DevToolsActivePort 부재로 실패; 격리 Chrome 재실행 성공. 원본 Viewer의 API 실측을 WebDAV 실측으로 주장하지 않는다.
- npm run build 통과(기존 chunk 크기 경고). git diff --check 통과.
- 실제 FLM 공급자 TTFT, 콜드 로드/긴 문맥, 메인/PV 필수 수식 전체 실제 표시, Word, 모바일, 모드 전환·선택 대체·중지의 전체 브라우저 조합은 이번 미검증. 빌드/정적 검사는 이 증거를 대신하지 않는다.

## Tauri 반영

Viewer는 원본 기능 구현 확인. WebDAV 적응은 CodeMirror/원문백업 차이를 위한 것이며 그대로 역복사하지 않는다. Viewer의 js/app.js, AI_App/aiChat/ai-chat.js, index.html, Apps/PWA/service-worker.js frontend/native/NSIS/설치 앱 포함 여부는 대기. 이번 요청은 현재 WebDAV 적용·커밋·푸시이며 Tauri 빌드 요청 없음. TAURI_BUILD_QUEUE.md에 이 ID 연결. Tauri/dist 미수정.

## 복사 가능한 다음 명령

```text
C:/CusorApps/MDPRO/MDproViewer에서 AGENTS.md와 Docs/mdpro-development/changes/2026-11-20-jena-live-view.md, 2026-11-20-flm-first-token.md 및 WebDAV docs/mdpro-development/changes/2026-11-20-jena-live-view-flm-port.md를 읽어줘. 기존 Viewer 직렬 보기 렌더와 실제 보기 스크롤을 유지하고 렌더 후 레이아웃 변화로 하단 오차가 생기는지 40/65문단으로 확인해줘. 필요한 경우 함수 단위로 레이아웃 대기를 적용하고 기존 선택/중지/모드 전환/수식 메인·PV를 검증해줘. WebDAV CodeMirror/저장 코드를 전체 파일로 복사하지 마. 문서·목록·Tauri 대기를 갱신하고, 별도 요청 전 네이티브 빌드는 하지 마. 미검증을 구분해줘.
```
