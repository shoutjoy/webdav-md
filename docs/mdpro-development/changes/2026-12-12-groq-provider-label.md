# Groq ENV 설정과 AI Jena 공급자 이름

- 변경 ID: MDPRO-20261212-GROQ-PROVIDER-LABEL
- 작성·확인: 2026-12-12 / 미커밋
- 원본: `C:/CusorApps/Webdav_md/webdav-md`, 대상: `C:/CusorApps/md-viewerVscode/md_viewer`
- 상태: WebDAV 구현·Chrome 검증·웹 빌드 완료. Viewer 읽기 비교만, 이식/frontend/native/설치 검증 미실행. 배포·커밋·푸시 미실행.

## 요청과 완료 기준

ENV에 Groq 전용 항목을 제공하고 OpenAI 호환 프리셋에서 저장한 공급자가 Jena 공급자 목록·헤더·상태에 표시되어야 한다. Groq는 `Groq / OpenAI 호환`으로 표시한다. 공식 이름은 Groq이며 요청의 Grop 표기는 Groq로 처리했다. 기존 공급자·모델·헤더 컨트롤과 저장 키를 보존한다.

## 실제 구현

- `mdpro/js/groq-settings.js`: 독립 ENV 폼 모듈. `loadGroqSettingsUI`는 프로필 키 우선, 기존 선택이 Groq일 때만 legacy 값 fallback, 마지막으로 기본값을 쓴다. `saveGroqSettings`는 기존 `applyOpenAICompatibleProviderPreset` → 공통 폼 값 설정 → `saveOpenAICompatibleSettings` → 선택적 `testOpenAICompatibleConnection`을 호출한다. 별도 SDK·전송 구현을 만들지 않았다.
- `mdpro/index.html`: Groq 카드에 URL, 접힌 비밀번호 입력, 발급 링크, 모델, 저장/실제 연결 테스트 버튼, aria-live 상태 추가. 기존 ENV 재배치 함수에 카드를 등록했다.
- `mdpro/js/app.js`: Groq 기본 모델 `qwen/qwen3.8-27b`, URL `https://api.groq.com/openai/v1`, 프로필별 복원 추가. 기존 OrcaRouter migration은 외부 공급자 선택을 덮어쓰지 않도록 범위를 좁혔다. Groq 저장 후 폼을 공유 프로필과 동기화한다.
- 전용 Groq 저장은 무료 모델 필터를 해제한다. Groq 모델에 무료 표식이 없어 기존 필터로 목록이 비는 것을 방지한다. 비용/무료 여부를 추론하지 않는다. OpenAI 호환 폼 자체의 필터 조작은 유지한다.
- `mdpro/AI_App/aiChat/ai-chat.js`: `providerDisplayName`이 저장된 profile과 ENV option 이름을 읽는다. `updateProviderUI`의 호환 option, `updateHeaderModel`, 모델 새로고침 상태 문구가 공통 이름을 쓴다. EXAONE/llama.cpp 전용 이름은 보존했다.
- 저장은 기존 `ss_openai_compatible_{base_url,api_key,model_id}_groq` 및 공통 선택 키를 재사용한다. 저장 시 Jena에서 사용하는 호환 공급자가 Groq로 바뀐다. 설정 변경은 저장 후 반영한다.
- 신규 의존성 없음. app.js와 lazy ai-chat.js URL에 `groq=20261212-1`, 새 모듈에 날짜 캐시 버전을 추가했다. 기존 URL 파라미터 순서는 유지했다.

공식 모델 참조: https://console.groq.com/docs/model/qwen/qwen3.8-27b (2026-12-12 확인).

## 상대 앱 대응표와 이식 순서

| WebDAV | Viewer 실제 대응 | 차이·상태 |
| --- | --- | --- |
| `mdpro/AI_App/aiChat/ai-chat.js` providerDisplayName/updateProviderUI | `AI_App/aiChat/ai-chat.js` OPENAI_COMPATIBLE_PROVIDERS/syncOpenAICompatibleProviderOptionLabel | Viewer는 Groq 포함 자체 catalog와 `openai-compatible-env` option, external/active provider 키가 있다. WebDAV에는 해당 구조가 없으므로 전체 파일 복사 금지. Viewer 런타임 미수정. |
| `mdpro/js/groq-settings.js`, index, app | `js/`, `index.html`, 기존 ENV 저장/초기화 경로 | 대상 공통 저장 함수·초기화 순서에 맞춰 카드만 적응할 것. 대상 연결·복원 검증은 미실행. |

## 회귀 예제와 검증

- `node tests/groqProvider.browser.cjs`: 실제 Chrome headless/격리 origin/합성 키로 통과. ENV 저장, Groq Jena option·헤더, 연결 테스트(HTTP 응답만 mock), OpenRouter→OrcaRouter→Groq 이름 전환, migration revision이 없는 새로고침 후 Groq·모델 복원 확인. pageerror 0.
- `artifacts/groq-provider-20261212/result.json`, `jena-groq.png`: 결과·실제 화면. 스크린샷의 연결됨은 합성 설정/모의 요청 증거이며 실제 Groq 인증 증거가 아니다.
- `node --test tests/aiJenaUiContract.test.mjs tests/exaoneProvider.test.mjs tests/llamacppOpenAICompatible.test.cjs`: 전후 모두 46개 중 45 통과/1 실패. 남은 실패는 기존 llama.cpp HTTP 테스트 VM의 `getMermaidCompatibleConnection is not defined`. UI 계약 29개 및 EXAONE 9개 통과. `regression-tests.txt` 참조.
- 변경한 JS 3개 `node --check`, `git diff --check` 통과. 최종 diff에 컨트롤 제거·숨김 CSS 추가 없음.
- `npm run build` 통과. 기존 bundle 크기 경고 존재. `dist/mdpro/js/groq-settings.js` 포함 확인.
- 실제 Groq 키/추론·모델 목록 조회·NAS·운영 배포·실제 휴대폰·Viewer/Tauri 미검증. 사용자 문서/DB/다른 기존 변경은 수정하지 않았다.

## Tauri 반영 계획

대기 목록 ID MDPRO-20261212-GROQ-PROVIDER-LABEL. Viewer 구조에 기능 단위 이식 후 대상 웹 검증, frontend 준비, native 빌드, 설치 앱 검증을 각각 수행한다. 이번 요청에 Tauri 빌드는 포함되지 않는다. 이후 빌드 요청 시 대상 TAURI_BUILD.md를 읽고 ENV 저장/재실행/Jena label·API 응답을 검증한다.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 작업해줘. AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-12-groq-provider-label.md를 읽고 ENV Groq 전용 카드와 Jena 공급자 이름 동기화를 이식해줘. 기존 OPENAI_COMPATIBLE_PROVIDERS, openai-compatible-env, external/active profile 키와 저장/초기화 경로를 먼저 확인해줘. 전체 파일을 복사하지 말고 기존 공통 전송을 재사용해줘. Groq/OpenRouter/OrcaRouter 전환, 키 분리, 새로고침 복원, 기존 헤더 컨트롤을 검증하고 문서·목록·Tauri 대기 상태를 갱신해줘. Tauri 빌드·설치·배포는 실행하지 말고 실제 API 미검증을 구분해줘.
```
