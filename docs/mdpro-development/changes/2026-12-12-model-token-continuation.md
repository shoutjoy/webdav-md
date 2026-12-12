# 2026-12-12 모델별 토큰 설정과 클라우드 이어쓰기

- 변경 ID: MDPRO-20261212-MODEL-TOKEN-CONTINUATION
- 원본: `C:/CusorApps/Webdav_md/webdav-md`, 대상: `C:/CusorApps/md-viewerVscode/md_viewer`
- 작성/확인: 2026-12-12, 미커밋. 기존 미커밋 Groq 공급자 표시/설정 작업과 함께 있는 작업 트리이며 기존 변경을 보존했다.
- 상태: WebDAV 구현·웹 빌드·Chrome 합성 공급자 검증 완료. Viewer 읽기 비교만, 이식/frontend/native/설치/배포 미실행.

## 요청과 결과

OpenAI 호환 ENV의 Model ID 아래에 MAX 출력, 컨텍스트, FAST/즉시/추론 출력, 계정 출력 토큰/분 입력과 모델별 자동 설정을 추가했다. 공급자/주소/모델별로 저장하므로 같은 모델 이름의 다른 호스팅과 다른 모델이 설정을 공유하지 않는다. 자동 설정은 모델 API 메타데이터/정확한 공급자 모델 사양을 사용하며, 미확인 모델은 기본값임을 표시하고 직접 변경할 수 있다. MAX는 전체 출력 상한이다. 자동 모드에서 각 응답 모드도 MAX까지 사용할 수 있으며 수동 모드에서는 별도 값을 MAX 이내로 사용한다.

Groq Qwen3.8-27B 공식 사양은 컨텍스트 131072/출력 16384이다. 이는 첨부 오류의 조직별 OTPM 1000과 다른 제한이다. 공식 근거: https://console.groq.com/docs/model/qwen/qwen3.8-27b 및 https://console.groq.com/docs/rate-limits (2026-12-12 확인). 이 모델 수치를 다른 공급자나 주소에 적용하지 않는다.

## 구현 코드와 이유

- `mdpro/js/model-token-settings.js`: `context/read/save/describe`가 `ss_ai_model_tokens_v1:` + JSON `[provider,profile,baseUrl,model]` 키로 독립 저장한다. `rememberModels`는 인증정보를 제외한 토큰 메타데이터만 캐시한다. `mount/refreshUI/saveUI`가 ENV 입력과 자동 설정을 연결한다. 알 수 없는 모델의 수동 MAX를 근거 없는 8192 상한으로 막지 않는다.
- `budget`는 요청 출력, 모델 상한, 사용자 상한, 학습한 OTPM 및 추정 입력을 제외한 컨텍스트 여유 중 최소값을 사용한다. 원래 질문/기존 답변/이어쓰기 메시지를 잘라 수정하지 않으며, 고정 입력 초과는 명확히 실패한다. 토큰 추정은 실제 공급자 토크나이저의 정확한 계산과 다르다.
- `fetchChat`는 응답을 읽기 전 최대 2회 한도 오류를 처리한다. 명시적인 `output tokens per minute (OTPM): Limit`만 출력 상한으로 학습하고 request-too-large이면 축소하여 재시도한다. 429의 명시적인 retry-after/try-again 대기(최대 60초)는 AbortSignal로 취소 가능하다. 인증/결제/일일 한도나 일반 TPM을 출력 상한으로 오인하지 않는다. 재시도는 같은 공급자/모델/문맥을 보존한다. 수정한 출력 한도는 결과 통계와 스트림 이벤트에도 반영한다.
- `mdpro/js/app.js`: `fetchModelTokenChat`로 JSON/SSE 공통 오류 처리를 연결하고 기존 EXAONE backoff와 로컬 Lemonade 경로를 유지한다. OpenAI 호환 실제 요청 직전에 `budget`을 적용한다. Gemini는 API 모델 한도와 요청 출력 중 최소값, OpenAI/DeepSeek는 요청별 출력 값을 실제 요청에 전달한다. `getAIModelTokenMetadata`는 Gemini 캐시와 호환 모델 API 정보를 제공한다.
- `mdpro/AI_App/aiChat/ai-chat.js`: `compatibleTokenSpec/configuredModeOutputLimit/syncFastLimitControls/saveFastLimitControls`에서 클라우드 설정을 별도 저장하며 로컬 LocalAI 설정을 덮어쓰지 않는다. `applyModelTokenProfile`은 클라우드에 로컬 모델 크기별 추정 프로필을 쓰지 않는다. 이어쓰기의 기존 `configuredModeOutputLimit('quick',false)`를 `activeModeOutputLimit()`로 바꿔 현재 선택한 설정을 사용한다. `transport.retry`는 대기/토큰 조정을 표시하고 중지 버튼을 유지한다.
- `mdpro/js/groq-settings.js`: Groq 전용 카드에서 공유 ENV 저장을 사용할 때 해당 모델 토큰 UI를 먼저 갱신한다.
- `mdpro/index.html`, `app.js` 지연 로드 URL 및 `mdpro/Apps/PWA/service-worker.js`: 새 모듈 로딩/캐시 버전 연결. 공급자 링크/정확한 Groq 사양 카탈로그는 `cloud-provider-catalog.js`를 사용한다.

## 상대 앱과 차이 및 이식 순서

| WebDAV | Viewer 실제 대응 | 차이 / 상태 |
| --- | --- | --- |
| `mdpro/AI_App/aiChat/ai-chat.js` | `AI_App/aiChat/ai-chat.js` | Viewer에는 `openAICompatibleGenerationSettings` 및 독립 `openai-compatible-env` 공급자 상태/설정이 있다. WebDAV state/storage 접근을 그대로 복사하면 안 된다. 읽기 비교만, 미이식 |
| `mdpro/js/app.js` | `js/app.js` 및 native bridge | Viewer 요청 소유자와 native streaming을 먼저 확인하고 요청별 budget과 취소를 연결해야 한다. 전체 파일 덮어쓰기 금지 |
| 신규 model-token 모듈/ENV 입력 | Viewer ENV/AI 설정 | Viewer 기존 공급자별 저장 키 마이그레이션과 실제 주소/모델 키 매핑 필요. 신규 모듈 이름 일치만으로 반영 판정 금지 |

먼저 Viewer AGENTS/회귀 가이드와 이 문서를 읽고 기존 설정/이어쓰기 경로를 조사한다. 그 후 모델별 저장 및 메타데이터, ENV/Jena 동기화, 실제 요청 출력, HTTP 오류/취소를 함수 단위로 이식한다. 기존 native streaming/cancel 및 LocalAI/EXAONE 설정을 유지한다.

## 검증

- 수정 전 관련 4개 테스트 파일: UI/중단 이어쓰기/Ollama 설정 통과, `aiCompatibleContext.test.mjs` 7개 실패(`fitOpenAICompatibleContext`, `budgetOpenAICompatibleChat` 등 기존 없는 함수).
- 신규/직접 관련 45개 자동검사 통과: modelTokenSettings, aiJenaUiContract, aiJenaResume, aiOllamaGenerationSettings. 신규 7개는 프로필 독립/모델 cap/수동 큰 값/메타데이터 캐시/OTPM 축소/인증·일반TPM 무재시도/중지 대기를 확인한다.
- 확대 검사 70개 중 67통과/3실패. `tests/aiRealtimeDocWrite.test.mjs`의 sentence button/selection replacement/collapsed records 정규식 계약 실패. 이 파일은 수정 전 검사에 미포함이므로 기존 여부 미확정이며 통과로 처리하지 않는다. 상세 `artifacts/model-tokens-20261212/regression.txt`.
- `node tests/modelTokenSettings.browser.cjs`: 실제 앱 Chrome, 합성 인증키/HTTP 응답. ENV 저장/재열기, Jena MAX 표시/변경, 6000→OTPM1000 재요청, 기존 답변 문맥 보존, 실제 이어쓰기 버튼, JSON 초기 답변 + SSE 이어쓰기, 새로고침 후 MAX5000/계정1000 복원 통과. 화면 `artifacts/model-tokens-20261212/jena-continuation.png`.
- `node --check` 관련 JS, `git diff --check`, `npm run build` 통과. Vite 기존 큰 chunk 안내 존재.
- 스킬의 `tools/regression/check.cjs`는 이 WebDAV 저장소에 없어 전후 runner/기능 catalog 등록 미실행. 저장소 자체 검사로 대체하되 전체 회귀 통과로 주장하지 않는다.
- 실제 사용자 API Key/클라우드 추론, 계정별 실제 quota, NAS 저장, 설치 앱, 휴대폰, 장문 실제 토크나이저는 미검증. 합성 오류 통과가 실제 유료 호출 성공을 뜻하지 않는다.

## Tauri

MDPRO-20261212-MODEL-TOKEN-CONTINUATION 항목으로 대기 목록에 등록한다. Viewer 웹 이식 후 ENV/Jena 동기화·이어쓰기·SSE 중지·기존 프로필 복원 검증이 선행되어야 한다. 이번 작업은 Viewer/Tauri 빌드 및 설치/배포 요청이 아니므로 실행하지 않았다.

## 재명령 프롬프트

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 작업해줘. AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-12-model-token-continuation.md를 읽고, OpenAI 호환 공급자·주소·모델별 토큰 설정, API 최대 출력 자동/수동 설정, Jena MAX와 FAST/즉시/추론 동기화, 클라우드별 실제 요청 출력 반영, 이어쓰기 토큰 설정과 OTPM 축소/429 취소 가능한 대기를 대상 독립 공급자 상태와 native streaming 구조에 맞춰 이식해줘. 전체 파일 복사 없이 원래 문맥/모델/기존 로컬 설정을 보존하고 ENV 저장·재열기, 동일 이름의 다른 주소, MAX 변경, 413/429/401, 중지, JSON/SSE 이어쓰기를 검증해줘. 개발 문서·목록·Tauri 대기 상태를 갱신해줘. 이번에는 Tauri 빌드·설치·배포를 하지 말고 미검증을 구분해 보고해줘.
```


## 클라우드 링크·자동값 통합 후속 확인

[공급자별 키 링크·자동 토큰 문서](2026-12-12-cloud-provider-keys-tokens.md)에 통합했다. EXAONE/llama.cpp VM에 실제 의존 함수 로드를 보완한 후 관련 63개 검사가 통과했다. 과거 context 검사 7개는 현재/HEAD에 없는 함수를 참조하여 실패 상태로 별도 기록했다.

## 커밋·푸시 병합 검증 (2026-12-12)

기능 커밋 `552cfc9` 이후 원격 `9985473`을 병합했다. WebDAV 저장/miniPV 동일 변경의 원격 재적용 기록·최신 증거, 받아적기/글자수세기, YouTube 접기, Jena 로딩 관찰·실시간 화면 안정화 코드를 보존했다. README/대기 목록은 양쪽 ID를 중복 없이 합치고 app/index의 지연 로드 URL·CORE_ASSETS를 모두 유지했으며 PWA 캐시를 `20261212-cloud-tokens-merged-1`로 갱신했다. EXAONE/telemetry VM 검사에는 새 fetchModelTokenChat와 기존 watchLemonadeModelLoad를 모두 주입했다. Jena 첫 기기 기본값은 이미 저장한 공급자/모델을 덮어쓰지 않게 제한했다. 브라우저 fixture는 대화 저장소 준비가 끝난 후 공급자를 저장하도록 명확히 했다.

병합 코드의 관련 자동검사 89/89 통과 (`artifacts/model-tokens-20261212/merged-tests.txt`), 실제 앱 합성 JSON/SSE 이어쓰기와 cloudProviderCatalog 브라우저 검사 통과, 웹 빌드·JS 구문·공백 검사 통과. 실제 클라우드 계정 추론·배포·Viewer/Tauri 미실행 상태는 그대로다. 별도 실행 파일 삭제는 커밋에서 제외했다. 전체 과거 검사 통과를 주장하지 않는다.
