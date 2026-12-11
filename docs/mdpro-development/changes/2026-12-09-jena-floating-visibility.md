# 2026-12-09 작성 상태 버튼 하단 노출·빛나는 그림자 보강

- ID: `MDPRO-20261209-JENA-FLOATING-VISIBILITY`
- 원본: `C:\CusorApps\WebDav-MD\webdav-md`, 미커밋, 2026-12-09.
- 대상: `C:\CusorApps\MDPRO\MDproViewer`, 기존 비교에서 JenaBackground helper 없음 확인. 상대 소스 미수정, 웹 이식/검증/frontend/native/설치 검증 대기.
- 선행: [플로팅 로딩·진행률·tok/s](2026-12-09-jena-floating-telemetry.md), @jena 요청창/호출 정리 문서.

## 요청과 변경 이유

사용자가 작성 중 화면에 하단 버튼이 보이지 않는다고 보고했다. 작성 중 `AI JENA 작성중입니다.` 버튼이 화면 하단에 표시되고 그림자 배경이 빛나야 한다. 기존 버튼은 외부 CSS에 고정 위치/애니메이션을 의존하고 z-index가 10020이었다. 일반 문서 레이어·상위 요소의 transform/overflow, CSS 누락에 대한 독립적인 노출 보장이 없었다. 사용자가 실행 중인 서버의 정확한 캐시·레이어 상태는 미검증이므로 특정 원인으로 단정하지 않는다.

## 구현

`mdpro/js/jena-background.js`:

- `ensureLauncherStyles`가 전용 style을 한 번 설치한다. `#jena-background-launcher` 범위에 fixed/inset/margin/크기/색/텍스트·진행바/글로우/reduced-motion을 자체 적용한다. 외부 stylesheet가 없어도 상태 버튼과 그림자가 표시된다.
- 기존 버튼을 `popover=manual`로 브라우저 top layer에 올린다. 지원 브라우저에서 showPopover는 보이지 않는 경우에만 실행한다. 미지원/실패 시 fixed/z-index 2147483646을 유지한다. top layer를 쓰므로 문서의 transform과 스크롤·clipping 영향을 받지 않는다. 최상위 dialog를 강제로 닫거나 다른 컨트롤을 옮기지 않는다.
- 화면 우측 하단, 기본 bottom 82px와 safe-area 여백을 확보한다. Dock의 일반 body 자식 max-width 제한은 새 상태 버튼에만 전용 max-width로 방어한다. 버튼의 기존 클릭·로딩 진행바·tok/s는 보존한다.
- busy 동안 청록색 이중 box-shadow를 1.6초 주기로 밝게 변화시킨다. reduced-motion에서는 움직임 없이 정적인 빛을 유지한다. idle이면 is-working을 제거하여 빛남을 종료한다.
- 버튼 DOM이 분리되었으면 같은 버튼을 body에 재연결한다. 기존 문서의 버튼/메뉴를 숨기거나 삭제하지 않는다.

`mdpro/js/app.js`:

- OPTIONAL_SCRIPT_SOURCES에 jenaBackground를 등록하고 ensureAiChatLoaded에서 helper가 없으면 lazy 재시도한다. 기존 core가 이미 로드된 경우도 helper 확인 후 반환한다. helper 실패가 다른 AI 공급자/core 열기를 막지는 않는다.

`AI_App/aiChat/ai-chat.js`:

- `setRunning(true)`에서 즉시 report({running:true})를 보내 @jena뿐 아니라 일반 채팅·이어쓰기·이미지 작업도 시작 시점부터 버튼을 띄운다. 이후 기존 telemetry가 로딩·tok/s를 갱신하고 setRunning(false)/jobs 종료가 상태를 정리한다. Alt+4 자동 확장 규칙·헤더 7개를 바꾸지 않는다.

```js
launcher.setAttribute('popover', 'manual');
if (!launcher.hidden && typeof launcher.showPopover === 'function' && !launcher.matches(':popover-open')) {
  try { launcher.showPopover(); } catch (_) { /* fixed fallback */ }
}
```

캐시: helper/AIChat/app 쿼리 `20261209-6`, PWA `20261209-jena-background-6`. 신규 패키지 없음. 수식/인쇄/PDF/DOCX 파이프라인 변경 없음.

## 검증

- `$env:JENA_FLOATING_FALLBACK='1'; node tests/jenaBackground.browser.cjs` 종료 0. 실제 앱 Chrome 1440×1000/390×844에서 외부 launcher CSS 404 및 최초 helper JS 404를 주고 lazy 재로딩을 검증했다.
- body transform:translateZ(0), 높이 2000px, 실제 window scroll 700px 상황에서도 버튼이 viewport 안에 있고 elementFromPoint로 클릭 가능한지, :popover-open과 box-shadow/animation을 확인했다. reduced-motion의 animation:none + 정적 그림자도 통과했다.
- 버튼 클릭 후 필수 헤더 7개, model Load 예상 진행률, 로딩→생성 속도, 완료/본문 보존·이미지 FMA/전사 회귀를 함께 확인했다. AI는 모의 스트림이므로 실제 로컬 모델 실행을 의미하지 않는다.
- `artifacts/jena-floating-visible-20261209/desktop-missing-css-scroll-glow.png`, `mobile-missing-css-scroll-glow.png` 및 results.json. 최종 모바일 캡처를 직접 확인했다.
- `node --test tests/aiJenaUiContract.test.mjs tests/jenaTelemetry.test.mjs`: 35/35 통과.
- `node --check` AIChat/app/helper, `git diff --check` 및 `npm run build` 종료 0. 기존 chunk 크기 경고 유지.
- 실제 사용자 운영 서버 캐시/모바일 실기기/설치 앱·실제 모델 실행은 미검증. 확인된 것은 실제 브라우저 DOM·화면 노출과 모의 작업 흐름이다.

## 상대 앱과 Tauri

Viewer에는 선행 helper를 먼저 이식해야 한다. Viewer의 독립 AIChat.setRunning·자산 로더·UI top-layer 정책을 비교하여 함수 단위로 적응하고 전체 파일을 복사하지 않는다. WebDAV의 lazy load URL을 그대로 native 경로로 사용하지 않는다. 대상 앱의 popup/Dock/fullscreen/Alt+4 필수 컨트롤과 입력 포커스를 검증한다.

대기 ID `MDPRO-20261209-JENA-FLOATING-VISIBILITY`: 웹 이식·실제 웹 검증·frontend 준비·native 빌드·설치 검증 대기. Tauri 빌드 요청 없음, 배포/커밋하지 않았다. 추후 빌드 시 대상 `Docs/mdpro-development/TAURI_BUILD.md`를 따른다.

## 다른 앱 재명령

```text
C:\CusorApps\MDPRO\MDproViewer에서 AGENTS.md와 WebDAV의 docs/mdpro-development/changes/2026-12-09-jena-floating-visibility.md 및 선행 @jena 문서를 읽어줘. 작성 중 하단 상태 버튼과 빛나는 그림자가 CSS 누락/문서 스크롤/transform/레이어에도 표시되도록 자체 scoped 스타일·지원 시 manual popover·fixed fallback을 적응해줘. 기존 버튼 클릭/로딩 진행률/tok/s와 AI Jena 헤더·Alt+4를 보존하고 실제 PC/모바일 viewport·클릭 위치·reduced-motion·완료 후 빛남 종료를 검증해줘. 전체 파일을 덮어쓰지 말고 문서·목록·Tauri 대기를 갱신해줘. 이번에는 커밋·배포·Tauri 빌드하지 마.
```
