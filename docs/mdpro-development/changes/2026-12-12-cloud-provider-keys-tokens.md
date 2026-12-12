# 클라우드 공급자별 API Key 링크와 자동 토큰 설정

- 변경 ID: MDPRO-20261212-CLOUD-PROVIDER-KEYS-TOKENS
- 작성·확인: 2026-12-12 / 미커밋
- 원본: `C:/CusorApps/Webdav_md/webdav-md` / 대상: `C:/CusorApps/md-viewerVscode/md_viewer`
- 상태: WebDAV 구현·Chrome desktop/390px 확인·자동 검사·웹 빌드 완료. Viewer 읽기 비교만, 이식/frontend/native/설치·운영 배포 미실행.
- 선행: [Groq 공급자](2026-12-12-groq-provider-label.md), [모델 토큰·이어쓰기](2026-12-12-model-token-continuation.md). 같은 작업 트리에서 진행되던 토큰 모듈 변경은 사용자 답변 “이 대화에서 통합 진행”에 따라 보존·통합했다.

## 요청과 완료 기준

ENV API Provider에서 각 클라우드를 선택하면 해당 공급자의 키 발급·관리 콘솔과 모델 한도 링크가 나타난다. 기존 고정 OrcaRouter 링크가 Groq에서도 표시되던 문제를 제거한다. Model ID 아래에서 컨텍스트, MAX, FAST/즉시/추론 출력, 계정 출력 토큰/분의 의미와 값을 확인·저장하고 자동 설정을 다시 적용할 수 있다. 직접 설정·llama.cpp에는 임의의 외부 발급 링크를 제공하지 않는다.

## 실제 구현과 자동 규칙

- `mdpro/js/cloud-provider-catalog.js`: `providers`는 공급자별 키 콘솔/모델 문서, `refreshLinks`는 선택값으로 안전한 HTTPS anchor(textContent, target blank, noopener/noreferrer)를 만든다. 키 입력의 접힘 상태와 무관하게 선택 상자 바로 아래에 나타난다.
- `limits(context,metadata)`는 API의 max_completion_tokens/max_output_tokens/outputTokenLimit, context_window/context_length/max_context_length, OpenRouter top_provider 필드를 읽는다. 숫자 없는 모델에는 확인된 공급자·주소·정확한 모델 ID의 사양만 적용한다. Groq 공식 endpoint에서 Qwen3.8-27B(131072/16384), GPT OSS 120B·20B(131072/65536), Llama3.3-70B(131072/32768), Llama3.1-8B(131072/131072)를 등록했다. 다른 주소/호스팅에 이 수치를 전파하지 않는다.
- `mdpro/js/model-token-settings.js`: 기존 공통 모듈 확장. `rememberModels`가 모델 조회 결과 전체의 허용된 숫자 메타데이터만 저장하며 API Key는 저장하지 않는다. `describe` 우선순위는 API 메타데이터 → 확인된 공식 사양 → 미확인 권장값이다. 모르는 출력 기본값은 8192이며 실제 API 최대치라고 표시하지 않는다. 수동 입력은 확인된 한도 안에서 적용하되, 미확인 모델에 근거 없는 8192 상한을 강요하지 않는다.
- 자동 모드에서는 FAST/즉시/추론도 모델별 MAX를 사용할 수 있다. 직접 각 값을 수정하면 자동 체크를 해제하며 `API 설정 저장`으로 해당 provider/profile/baseUrl/model에만 저장한다. `모델별 자동 토큰 설정 적용` 버튼은 이 모델을 자동 모드로 되돌린다. 계정 출력 토큰/분은 별도로 유지한다.
- UI는 컨텍스트=입력+출력, MAX=추론 포함 출력 상한, 계정 분당 제한은 별개임을 설명한다. 미확인 컨텍스트를 임의의 공식 수치로 채우지 않는다.
- `refreshUI`가 렌더한 모델 식별값을 기록하고 `saveUI`에서 비교한다. Groq 전용 카드 등 코드로 모델을 바꿔 저장할 때 이전 모델의 토큰값을 잘못 저장하지 않게 했다.
- `mdpro/js/app.js`: 모델 목록 조회 후 `rememberModels`, ENV 프리셋·모델 선택·복원 후 preview 갱신. Jena는 공통 descriptor를 사용한다. 실제 요청의 `budget`은 MAX/계정 한도/추정 입력 후 남은 컨텍스트로 출력 상한을 줄이고 입력 초과 시 안내한다. 기존 취소·이어쓰기·OTPM 재시도/학습 경로는 보존한다. OpenAI/Gemini/DeepSeek의 기존 공통 설정 및 Gemini API 메타데이터 연결도 유지한다.
- `mdpro/index.html`: catalog를 토큰 모듈보다 먼저 로드. 고정 OrcaRouter 발급 anchor를 선택 공급자 안내로 교체. `model-token-settings.js`, app.js, lazy ai-chat.js 쿼리 및 PWA 캐시 버전 갱신. 신규 의존성 없음.
- `tests/exaoneProvider.test.mjs`, `tests/llamacppOpenAICompatible.test.cjs`: VM에 실제 의존 함수 fetchModelTokenChat/getMermaidCompatibleConnection을 포함해 실행하게 수정했다. 검증 기대값을 완화하지 않았다.

저장 키: `ss_ai_model_tokens_v1:` + JSON `[provider,profile,baseUrl,model]`. 사용자 수동값은 모델 목록을 다시 조회해도 유지되며 확인된 API 한도보다 커지지 않는다. 계정 잔여량·TPM을 모델 최대 출력량으로 오인하지 않는다. 실제 토큰 계산은 기존 추정기를 사용하므로 공급자 tokenizer와 차이가 있을 수 있다.

## API 발급 링크와 확인 근거

2026-12-12 공개 페이지/공식 문서 확인. 로그인 뒤 발급 동작 자체는 실행하지 않았다.

| 공급자 | 앱에 제공하는 링크 | 확인 상태 |
| --- | --- | --- |
| EXAONE | https://docs.exaone.ai/ko/docs/overview | 공식 API 플랫폼의 Get an API Key 진입 |
| OrcaRouter | https://www.orcarouter.ai/console/token | 기존 앱 링크 유지. 이번 웹 조회 도구 접근 실패로 도착 화면 미검증 |
| OpenRouter | https://openrouter.ai/settings/keys | 공식 콘솔 로그인 redirect 확인 |
| Groq | https://console.groq.com/keys | 공식 API Keys 페이지 확인 |
| Together AI | https://api.together.ai/settings/api-keys | 공식 quickstart 링크·로그인 redirect 확인 |
| Mistral AI | https://console.mistral.ai/api-keys | 공식 문서 direct link 확인, 콘솔 내용 접근 제한 |
| xAI | https://console.x.ai/ | 공식 콘솔 Manage API keys 확인 |
| Perplexity | https://console.perplexity.ai/ | 공식 문서 Get Your API Key 링크 확인 |
| Cerebras | https://cloud.cerebras.ai/ | 공식 Cloud/SDK 발급 안내 확인, 로그인 후 미검증 |
| Fireworks AI | https://app.fireworks.ai/settings/users/api-keys | 공식 quickstart 링크 확인 |

모델 한도 근거: [Groq 모델 표](https://console.groq.com/docs/models), [Qwen](https://console.groq.com/docs/model/qwen/qwen3.8-27b), [OpenRouter metadata](https://openrouter.ai/docs/api/api-reference/models/list-all-models-and-their-properties), [Mistral models API](https://docs.mistral.ai/api/endpoint/models).

## 상대 앱 대응표와 이식

| WebDAV | Viewer 실제 대응 | 차이·이식 상태 |
| --- | --- | --- |
| cloud-provider-catalog.js | `index.html` openai-compatible-api-key-anchor | Viewer에도 OrcaRouter anchor가 있고 별도 ID가 있다. 기존 ID를 유지해 동적으로 바꿀 것. 런타임 미수정. |
| model-token-settings.js | `js/model-token-settings.js` 없음 | 공통 모듈 신규 연결 필요. Viewer 자체 provider catalog와 external/active profile 키를 보존할 것. |
| Jena 호환 token descriptor | `AI_App/aiChat/ai-chat.js` 자체 compatible provider catalog | openai-compatible-env와 실제 profile 분리 구조에 맞춰 context를 만들 것. 파일 전체 복사 금지. |

## 검증 결과

- `node --test tests/cloudProviderCatalog.test.mjs tests/modelTokenSettings.test.mjs tests/aiJenaUiContract.test.mjs tests/exaoneProvider.test.mjs tests/aiCompatibleResidency.test.mjs tests/llamacppOpenAICompatible.test.cjs`: 63/63 통과. 출력 `artifacts/cloud-provider-20261212/tests.txt`.
- `node tests/cloudProviderCatalog.browser.cjs`: Chrome 격리 origin에서 10개 공급자 키 링크 매칭, 로컬/직접 설정 안내, Groq 공식 자동값, 수동값 ENV→Jena 동기화, API 메타데이터의 모든 모델 등록, 공급자/모델 전환 격리, 새로고침, 자동 복원 버튼, 390px 확인. pageerror 0. `result.json`, `env-cloud-tokens.png`, `env-cloud-mobile.png`.
- `node tests/modelTokenSettings.browser.cjs`: 합성 HTTP로 OTPM 413→출력 조정, 실제 Jena 이어쓰기 버튼, 기존 답변 문맥 보존, 수동 MAX/계정값 복원 통과. 실제 Groq 인증/요금/추론 증거는 아니다.
- `node tests/groqProvider.browser.cjs`: 기존 ENV 저장/공급자 이름/모의 연결/복원 통과.
- 변경 JS syntax 검사, `git diff --check`, `npm run build` 통과. 기존 bundle 크기 경고. 빌드 결과 새 모듈 포함.
- 별도 확대한 `tests/aiCompatibleContext.test.mjs`는 7개 실패: 현재 및 HEAD app.js에 존재하지 않는 과거 fitOpenAICompatibleContext/requestOpenAICompatibleChat 함수를 참조한다. 이 테스트 파일은 변경하지 않았으며 새 기능 통과 수에 포함하지 않았다. 해당 기존 검사 정비는 남아 있다.
- 실제 클라우드 계정 API/모든 공급자 실제 응답·키 발급·운영 배포·실제 휴대폰·Viewer/Tauri 미실행. 기존 visible control을 숨기거나 제거하는 CSS 없음. 사용자 DB 수정 없음.

## Tauri 반영 계획

대기 ID MDPRO-20261212-CLOUD-PROVIDER-KEYS-TOKENS. Viewer 웹에 provider catalog, token descriptor/UI, 실제 request budget과 캐시를 앱별로 이식한 뒤 웹 검증→frontend 준비→native 빌드→설치 앱 확인. 이번 요청에서는 이식·Tauri 빌드·설치·배포를 실행하지 않았다.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-12-cloud-provider-keys-tokens.md 및 선행 토큰/이어쓰기 문서를 읽고 클라우드 공급자별 API Key·모델 한도 링크와 모델별 자동 토큰 설정을 이식해줘. Viewer의 openai-compatible-env, provider별 저장키, 기존 anchor ID·전송·중지·이어쓰기를 먼저 확인하고 전체 파일 복사 없이 연결해줘. API metadata 우선/공식 exact model fallback/미확인 표시/수동값 유지/프로필 격리·복원/실제 body 출력 제한을 검증하고 문서·목록·Tauri 대기 상태를 기록해줘. Tauri 빌드·설치·배포는 실행하지 말고 실제 공급자 미검증을 구분해줘.
```
