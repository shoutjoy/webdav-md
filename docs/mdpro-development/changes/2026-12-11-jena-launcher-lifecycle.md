# 2026-12-11 Jena 플로팅 중복·완료 후 잔류 제거

- ID: `MDPRO-20261211-JENA-LAUNCHER-LIFECYCLE`
- 원본: `C:\CusorApps\WebDav-MD\webdav-md`, 이번 수정 미커밋 / 2026-12-11.
- 대상: `C:\CusorApps\MDPRO\MDproViewer`, 소스 읽기 비교만. 웹 이식/실제 웹 검증/frontend/native/설치 앱 검증 대기.
- 선행: [플로팅 노출/그림자](2026-12-09-jena-floating-visibility.md), [모델 로딩/tok/s](2026-12-09-jena-floating-telemetry.md).

## 요청과 동작

상단의 기존 이동 가능한 플로팅과 하단 작업 상태 버튼이 중복 표시되고 @jena 작성 후에도 하단 버튼이 남았다. 기존 상단/이동 플로팅은 ENV 설정 `ss_ai_chat_enabled`가 1일 때만 표시한다. 하단 작업 버튼이 활성화된 동안에는 기존 플로팅을 일시 억제하여 하나만 표시한다. 작업이 끝나면 하단 버튼을 숨기고 popover도 닫는다. 설정이 켜져 있으면 기존 플로팅을 저장된 위치에 다시 표시하고, 설정이 꺼져 있으면 둘 다 표시하지 않는다.

헤더 메뉴 Jena(`btn-ai-jena-menu`)는 별도 설정 `ss_ai_chat_menu_enabled`의 기존 동작을 유지한다. 사용자의 기존 플로팅 위치/표시 설정을 초기화하지 않는다. 이전 버그로 저장된 값과 사용자가 직접 설정한 값을 임의로 추측하여 바꾸지 않는다.

## 원인과 코드 변경

1. `mdpro/js/jena-background.js` 버튼 클릭이 `AIChat.openDock()`을 호출했고, 해당 API의 setEnabled(true)가 표시 설정까지 저장했다. 이제 설정을 저장하지 않는 openFromMenu 경로로 창을 연다.
2. `AI_App/aiChat/ai-chat.js`의 openDock/toggleDock도 state.enabled를 일시 허용하고 창만 연다. 단순히 창을 여는 것과 ENV에서 이동 플로팅을 켜는 것을 분리했다. setEnabled는 기존 설정 UI용으로 유지한다.
3. `syncLauncherVisibility()`를 추가하여 저장 설정과 `JenaBackground.isBusy()`로 실제 launcher 표시를 정한다. busy 동안 기존 launcher에 display:none을 적용하는 것은 이번 사용자의 명시적인 중복 제거 요청이다. 다른 헤더·Alt+4 컨트롤은 변경하지 않는다.
4. JenaBackground의 dataset.used 기반 영구 idle 표시를 제거했다. `launcher.hidden = !busy`, idle 시 hidePopover로 top-layer 엔트리도 정리한다. 성공·실패·중지 모두 기존 write try/finally 및 telemetry 종료를 통해 같은 정리를 사용한다.
5. root helper가 isBusy를 공개하고 sync 때 core launcher와 lazy placeholder의 표시도 동기화한다. 모델 로딩·진행바·tok/s·작업 중 그림자는 유지한다.
6. core createUI가 `ai-jena-core-ready`를 알리고, app.js의 lazy 엔트리가 placeholder를 제거하며 기존 resize/layout listener도 cleanup한다. lazy launcher와 실제 launcher가 함께 남는 경로를 막는다.

```js
// 실제 UI 설정만 이동 플로팅의 지속 표시를 결정한다.
var configured = storageGet(ENABLED_KEY, '0') === '1';
launcher.style.setProperty('display', configured && !backgroundBusy ? 'inline-flex' : 'none', 'important');
// 작업용 버튼은 작업이 있을 때만 표시한다.
if (!busy && launcher.matches(':popover-open')) launcher.hidePopover();
launcher.hidden = !busy;
```

캐시: helper/AIChat `20261211-2`, index app `jenaLaunchers=20261211-2`, PWA `20261211-jena-launcher-lifecycle-1`. 보기 안정화·수식/인쇄/PDF/Word 코드 변경 없음. 신규 패키지 없음.

## 검증

- `node tests/jenaBackground.browser.cjs` 및 `$env:JENA_CONFIGURED_LAUNCHER='1'; node tests/jenaBackground.browser.cjs` 모두 종료 0. PC1440/mobile390 × 플로팅 설정 off/on, 실제 앱 DOM과 모의 AI 스트림으로 검증했다.
- 작업 중 기존 이동 플로팅은 숨겨짐, lazy placeholder는 core로 교체됨, 하단 클릭/openDock/toggleDock이 저장 설정을 바꾸지 않음, 정상 완료/강제 오류/중지 후 하단 hidden 및 popover 종료 확인.
- off일 때 종료 후 기존 플로팅도 없음, on일 때 기존 플로팅 재표시 확인. 하단 클릭으로 열린 Jena의 필수 헤더 7개, 기존 모델 Load/진행률·속도·문서/이미지 FMA·전사 회귀도 유지했다.
- 증거: `artifacts/jena-launcher-lifecycle-20261211/default/`, `configured/`. 종료 화면 PNG를 직접 확인했다. 결과 본문·이미지 전사는 모의 응답이므로 실제 AI 성능을 뜻하지 않는다.
- 중지 fixture가 최초에는 실제 bridge.abort 계약을 구현하지 않아 대기했다. 해당 테스트 실행을 중단하고 mock의 abort를 보류 중인 completion reject에 연결한 후 재실행해 통과했다. 제품의 provider abort 경로를 별도로 바꾸지는 않았다.
- `node --test tests/aiJenaUiContract.test.mjs tests/jenaTelemetry.test.mjs`: 35/35 통과. AIChat/helper/app syntax 및 git diff --check 통과. `npm run build` 종료 0, 기존 chunk 크기 경고 유지.
- 실제 공급자 실행/운영 서버 캐시/모바일 실기기/Viewer 설치 앱은 미검증. 이번 기능 커밋·배포·Tauri 빌드 없음.

## 상대 앱 대응과 Tauri

Viewer `AI_App/aiChat/ai-chat.js`의 setEnabled/openFromMenu/openDock, `js/app.js`의 ai-chat-lazy-launcher를 읽기 확인했다. Viewer openDock은 아직 setEnabled(true)를 사용하며 helper `js/jena-background.js`는 없다. 선행 @jena 기능을 이식한 뒤 Viewer의 독립 설정/레이아웃/저장/클릭 동작을 유지하며 lifecycle만 함수 단위로 적응한다. 전체 파일 복사 금지.

대기 ID `MDPRO-20261211-JENA-LAUNCHER-LIFECYCLE`: 상대 웹 이식·웹 검증·frontend 준비·native 빌드·설치 앱 검증 대기. 요청 시 대상 `Docs/mdpro-development/TAURI_BUILD.md`를 먼저 따른다.

## 재명령 프롬프트

```text
C:\CusorApps\MDPRO\MDproViewer에서 AGENTS.md와 WebDAV의 docs/mdpro-development/changes/2026-12-11-jena-launcher-lifecycle.md 및 선행 @jena 문서를 읽어줘. 이동 가능한 Jena 플로팅은 ENV 설정으로만 지속 표시하고, 하단 작업 버튼이 표시되는 동안 중복되지 않게 해줘. @jena 완료/오류/중지 후 하단 버튼과 popover를 정리하고 창 열기/openDock/toggleDock은 표시 설정을 자동 변경하지 않도록 적응해줘. lazy placeholder도 실제 core와 중복되지 않게 cleanup하고 헤더 7개/Alt+4/진행률/tok/s·기존 저장 위치를 보존해줘. 설정 on/off × PC/모바일 및 종료 경로를 검증하고 문서/목록/Tauri 대기를 갱신해줘. 전체 파일 복사·커밋·배포·Tauri 빌드하지 마.
```
