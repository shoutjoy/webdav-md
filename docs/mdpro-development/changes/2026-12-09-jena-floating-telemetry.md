# 2026-12-09 Jena 플로팅 버튼 모델 로딩·진행바·tok/s

- 변경 ID: `MDPRO-20261209-JENA-FLOATING-TELEMETRY`
- 원본: `C:\CusorApps\WebDav-MD\webdav-md`, 이번 변경 미커밋 / 2026-12-09.
- 대상: `C:\CusorApps\MDPRO\MDproViewer`, 소스 읽기 비교만. 상대 웹 이식/웹 검증/frontend/native/설치 앱 검증 대기.
- 선행: @jena 백그라운드·호출 정리·요청창 변경 문서. 커밋·배포·Tauri 빌드 요청 없음.

## 요청과 표시 계약

하단 `#jena-background-launcher`에 Lemonade 모델 로딩 중 메시지·모델명·진행바, 작성 중 초당 토큰을 표시한다. 클릭하여 Jena를 여는 기존 동작은 보존하며 자동으로 패널을 열지 않는다. 기존 헤더 7개 및 Alt+4 컨트롤은 변경하지 않는다.

- 로딩: `Lemonade 모델 로딩 중`과 모델/단계. 서버 스트림에 실제 0~1 진행률이 있으면 이를 표시한다. health에서 로딩만 확인되고 정확한 %가 없으면 native progress의 value를 제거하여 대기형 진행바와 `진행률 확인 중`을 표시한다.
- 공통 UI의 수동 모델 Load는 기존 시간 기반 수치를 재사용하되 `% (예상)`을 명시한다. 100%로 성공을 가장하지 않는다.
- 작성: `AI JENA 작성중입니다.` 및 `25.5 tok/s`. 첫 토큰 전에는 `첫 토큰 대기`. 서버 속도가 없으면 기존 토큰 추정과 실제 경과 시간 계산을 재사용하여 `≈ 12.3 tok/s`로 구분한다. 추정은 언어별 실제 tokenizer 계측이 아니며 기존 추론+응답 합계 기준이다.
- 로딩→작성 전환 시 진행바를 숨긴다. 작업 종료/실패/중지 시 진행바와 이전 속도를 정리하고 버튼은 기존 idle 상태를 유지한다.

## 구현과 호출 연결

`mdpro/js/jena-background.js`의 `sync`는 button을 매번 교체하지 않고 label/detail/native progress 자식을 갱신한다. `report(snapshot)`을 공개하고 `jobs`와 telemetry의 running/loading을 합쳐 busy/glow를 판단한다. 퍼센트·예상 여부·속도/추정 여부를 표시한다. 기존 write/ready/begin/클릭/요청창은 보존한다. `mdpro/css/jena-background.css`는 새 하위 요소의 줄바꿈·진행바 스타일만 추가한다. hidden 규칙은 신규 detail/progress에만 적용하며 기존 컨트롤은 숨기지 않는다.

`AI_App/aiChat/ai-chat.js`:

1. `updateLiveStreamDom`의 기존 300ms/스트림 갱신에 `report`를 연결한다. 별도 UI polling timer를 만들지 않는다.
2. `handleStreamEvent`는 model_load.start/progress/end 상태를 보관하고 prompt/reasoning/message/error로 넘어가면 로딩 상태를 해제한다.
3. `loadSelectedLocalModel/renderProgress`는 Lemonade/FLM의 수동 Load 상태와 기존 예상 진행률을 전달한다. 다른 공급자의 모델 목록 조회를 Lemonade 적재로 표시하지 않는다.
4. `setRunning(false)`는 수동 로드 중이 아니면 상태를 초기화한다. 구버전 helper 캐시와 공존할 때 report 함수 존재 여부를 검사한다.
5. chat.end의 출력 토큰이 없으면 exact 통계로 오인하지 않고 기존 추정 표시를 유지한다.

```js
JenaBackground.report({
  running: true, loading: false,
  model: 'text-model', tps: 25.5, tpsEstimated: false
});
// 불명확한 로딩 %는 progress를 생략한다.
JenaBackground.report({loading:true,model:'text-model',stage:'선택 모델 메모리 적재 대기'});
```

`mdpro/js/app.js`:

- `watchLemonadeModelLoad(connection,model,signal,emit)`를 추가했다. Lemonade 추론 요청과 병렬로 read-only health를 조회한다. health의 all_models_loaded/model_loaded에서 선택 모델이 미적재/로딩 상태임을 확인하면 model_load.start를 보낸다. 적재 완료 시 model_load.end를 보낸다. warm 모델이면 1회 조회 후 끝난다. cold 상태에서만 1초 간격으로 다음 조회를 예약한다. 각 health 요청은 최대 3초다.
- `streamOpenAICompatibleChat`는 첫 추론/본문 토큰 또는 성공/실패/abort의 finally에서 observer를 정리한다. 이 관찰은 추론을 await로 지연시키거나 모델을 강제 load/download하지 않는다. health 미지원/오류/조회 실패는 추론 오류로 전파하지 않으며 실제 로딩을 확인하지 못하면 기존 첫 토큰 대기를 유지한다.
- `streamNPUChat`의 Lemonade FLM 경로도 같은 observer를 연결하고 기존 requestLocalAITextStream 전송을 유지한다. FLM health는 기존 requestLocalAIJson 로컬 브리지가 있으면 재사용한다. LiteRT-LM 등 다른 공급자에는 Lemonade 관찰을 붙이지 않는다.
- Lemonade usage의 tokens_per_second/decoding_speed_tps를 기존 chat.end.result.stats.tokens_per_second로 연결한다. 실제 서버 수치를 UI에서 읽을 수 있게 한다. FLM usage의 동일 속도 필드도 NPU chat.end 통계로 전달한다. 원래 스트림 파서/UTF8·JSON/빈 응답 재시도·EXAONE 분리를 보존한다.

캐시: AIChat 동적 URL `jenaBackground=20261209-5`, index app URL `jenaTelemetry=20261209-5`, helper/CSS `20261209-5`, PWA `20261209-jena-background-5`. 새 패키지 없음. 수식/인쇄/PDF/DOCX 렌더링 변경 없음.

## 검증

- `node --test tests/jenaTelemetry.test.mjs tests/aiNpuStreaming.test.mjs tests/lemonadeEmptyResponse.test.mjs tests/exaoneProvider.test.mjs tests/localModelLoad.test.mjs tests/aiJenaUiContract.test.mjs`: 59개 중 58통과, 실제 로컬 모델 선택 검사 1개는 LEMONADE_LIVE 미설정으로 skip, 실패 없음. UI 계약 29개 포함.
- 추가 telemetry 검사는 cold→loaded, warm/미지원 health, 취소 후 늦은 결과 차단/타이머 제거, 실제 서버 통계 전달, health 실패와 추론 성공 분리를 검증한다. 기존 추론 파서 VM harness는 새 observer 의존성과 read-only health를 분리하도록 갱신했다.
- `node tests/jenaBackground.browser.cjs`: 실제 앱 Chrome desktop 1440/mobile 390 + 모의 공급자 스트림. 자동 로딩의 대기형/실제 퍼센트 진행바, 수동 Load의 예상 표시, 추정 속도→서버 `25.5 tok/s`, 작성→idle 정리, 본문 보존, 클릭 열기·7헤더 컨트롤·기존 이미지 전사/FMA 회귀 통과.
- 버튼/속도 표시 viewport 경계 및 스크린샷 확인. 증거 `artifacts/jena-telemetry-20261209/`, results.json. 초기 외부 CDN 차단 fixture의 toast가 모바일 속도 일부를 가려 toast가 끝난 뒤 재검증/재촬영했다. 운영 앱의 toast 정책을 변경하지 않았다. 기존 @ 명령 보존 fixture에서 메뉴의 지연 포커스와 fill이 경합한 1회 실패는 실제 메뉴 포커스를 기다린 뒤 재실행하여 통과했다.
- `node --check` AIChat/app/helper, `git diff --check`, `npm run build` 통과. 기존 chunk 경고 유지.
- 실제 사용자 PC의 GPU/NPU cold load, 실제 서버 속도 수치의 정확성·변화, 모바일 실기기, NAS 저장, Viewer 설치 앱은 미검증. 모의 수치 40%/25.5tok/s를 실측으로 보고하지 않는다. health는 로딩 바이트 %를 제공하지 않으므로 실제 observer는 대기형 표시다.

## 상대 앱 대응과 Tauri

| WebDAV | Viewer 읽기 확인 | 차이/대기 |
| --- | --- | --- |
| AIChat.updateLiveStreamDom/handleStreamEvent | 같은 함수 존재 | 기존 통계/FLM 공급자 표현과 popup UI를 유지하며 report 연결 적응 |
| app.streamOpenAICompatibleChat/loadLemonadeRuntimeModel | 두 함수 존재, 위치/분리 다름 | Viewer local transport·health URL·abort 경로에 observer를 선택 연결 |
| JenaBackground.report/신규 CSS | 선행 helper 미이식 | @jena 버튼 먼저 이식, 전체 파일 복사 금지 |

대기 ID `MDPRO-20261209-JENA-FLOATING-TELEMETRY`: 웹 이식·실제 웹 검증·frontend 자산·native 빌드·설치 앱 검증 모두 대기. Viewer 소스는 수정하지 않았다. 빌드 요청 시 대상 `Docs/mdpro-development/TAURI_BUILD.md`를 먼저 따른다.

## 다른 앱에서 다시 실행할 명령

```text
C:\CusorApps\MDPRO\MDproViewer에서 AGENTS.md와 WebDAV의 docs/mdpro-development/changes/2026-12-09-jena-floating-telemetry.md 및 선행 @jena 문서를 읽어줘. 하단 Jena 플로팅 버튼에 Lemonade 모델 적재 상태/진행바와 생성 tok/s를 연결해줘. 기존 통계와 스트림을 재사용하고, 정확한 %가 없으면 대기형으로, 시간 기반 진행률과 토큰 추정은 예상/≈로 구분해줘. Viewer health/FLM/공급자·abort 구조를 확인한 뒤 read-only 관찰을 적응하고 추론 요청을 강제 load로 변경하지 마. 기존 버튼/헤더/Alt+4/이미지 전사를 보존하고 PC·모바일, warm/cold/미지원 health/취소/실패/완료를 검증해줘. 전체 파일 복사 없이 문서·목록·Tauri 대기를 갱신해줘. 이번에는 커밋·배포·Tauri 빌드하지 마.
```
