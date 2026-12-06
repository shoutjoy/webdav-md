# 2026-12-07 AI Jena @mermaid 공통 기술 스킬 연결

- 변경 ID: MDPRO-20261207-JENA-MERMAID-MENTION
- 원본: `C:/CusorApps/Webdav_md/webdav-md`, 대상: `C:/CusorApps/md-viewerVscode/md_viewer`
- 작성·확인: 2026-12-07. 이번 추가 코드는 미커밋에서 검증 후 커밋·푸시 예정.
- 상태: WebDAV 구현/자동·Chrome 검증. Viewer 웹 이식/frontend/native/설치·배포 미실행.
- 선행 기능: [XY 복합·JENA ME 스킬](2026-12-07-mermaid-xy-combo-jena-skill.md), 현재 공통 기반은 `c47087a`에 포함됨.

## 요청과 사용법

AI Jena 입력창에서 `@mermaid 잠재 프로파일의 선·막대 복합 차트에 점과 막대 숫자를 표시해줘`처럼 입력하면 JENA ME가 실제로 읽는 동일한 `mdpro/js/mermaid/mermaid-editor/skills/xy-chart/SKILL.md`와 공통 Mermaid 생성 기술을 사용한다. 별도 모델을 선택하거나 ME 창으로 이동하지 않는다. 현재 공급자/모델·기존 사용자 메시지와 선택 문서는 보존한다. 코드 생성과 무관한 일반 요청에는 스킬을 붙이지 않는다.

명령은 대소문자를 구분하지 않고 문장/괄호 안에서도 인식한다. `@mermaid로` 같은 한국어 접속도 허용한다. `me@mermaid.com`, `@mermaidExtra`, `@mermaid-tool`, inline code 또는 fenced code 안의 문자열은 명령으로 취급하지 않는다. 답변 이어쓰기에도 원래 질문의 명령 여부를 사용한다. 이전 대화에만 명령이 있고 새 질문에는 없으면 새 요청에 자동 적용하지 않는다.

## 구현 코드와 이유

`mdpro/AI_App/aiChat/ai-chat.js`:

1. `hasMermaidSkillMention`은 코드 구간을 제외하고 독립 `@mermaid` 토큰을 검사한다. `isMermaidOutputRequest`도 명시적 명령을 인식해 기존 Mermaid 형식 규칙과 연결한다.
2. `sendMessage`의 `baseRequest.mermaidSkillRequested`와 이어쓰기 요청의 같은 필드는 각각 현재 입력과 원래 질문 `sourceUser.content`를 검사한다. 공급자별 텍스트 재작성에 의존하지 않는다.
3. `completeJenaRequest`를 async로 바꾸고 공통 공급자 bridge 호출 전에 `applyMermaidSkillRequest`를 await한다. FAST/일반/원래답변/실시간/검색 모드별 프롬프트 구성 뒤에 적용되어 분기에서 누락되지 않는다. 독립 이미지 보조 요청은 건드리지 않는다.
4. `applyMermaidSkillRequest`는 요청이 표시된 경우에만 `root.MermaidAIQuality.getSystemInstruction(false)`를 호출한다. 이 API가 실제 SKILL.md를 fetch하고 성공 캐시를 공유한다. 실패는 기존 오류 UI로 전달한다. 원문과 request 객체를 덮어쓰지 않고 새 객체를 반환한다.
5. 명령 요청에서는 `originalAnswer:false`, `preserveModelStyle:false`로 설정하여 원래답변 모드가 명시적으로 선택한 기술 지침을 제거하지 않게 한다. 이어쓰기에는 열린 코드 블록 상태와 끊긴 지점 다음부터 이어 쓴다는 규칙을 추가하여 전체 코드를 재시작하지 않게 한다.
6. 로딩 중 중지되면 generation revision을 확인해 공급자를 호출하지 않는다. 기존 UI 컨트롤·ID·배치·단축키는 유지한다.

`mdpro/js/app.js`의 optional AI chat script URL에 `mermaidSkill=20261207-1`을 추가했다. 기존 검사/캐시 참조를 보존하도록 기존 query 시작 순서를 유지했다. main HTML의 app 버전과 PWA CACHE_VERSION도 갱신했다. 공통 스킬 모듈/문서는 선행 CORE_ASSETS에 포함되어 있으며 새 중복 문서나 패키지 의존성은 추가하지 않았다.

## 검증 결과

- `node --test tests/aiJenaMermaidMention.test.mjs tests/aiJenaUiContract.test.mjs`: 34/34 통과. 명령 경계/코드·이메일 제외, 9개 텍스트 공급자에 공통 프롬프트 적용, 원래 request 보존, 일반/독립 요청 제외, 이어쓰기, 모듈/HTTP 오류 및 로딩 중 중지 검사. 기존 헤더·단축키·레이아웃 UI 계약도 통과.
- 첫 UI 계약 실행은 optional script URL의 고정 query 시작을 검사하는 2건이 실패했다. 신규 query를 기존 query 뒤에 붙여서 해결했고 34건 전체 재실행 통과했다. 기능 검사를 제거하거나 기준을 약화하지 않았다.
- `node tests/aiJenaMermaidMention.browser.cjs`: 실제 Chrome에서 main app과 AI Jena 창을 열어 입력창/전송 버튼으로 @mermaid 질문을 보냈다. 실제 SKILL.md를 fetch한 공통 지침과 숫자 옵션이 provider 요청에 포함됨을 확인했다. 그 다음 일반 질문과 inline code 명령 설명에는 스킬이 포함되지 않음도 확인했다. 공급자 응답만 stubbed였고 실제 외부 모델의 코드 품질은 미검증이다.
- `node --check mdpro/AI_App/aiChat/ai-chat.js`, app.js, `git diff --check` 통과.
- `npm run build`: 통과. 기존 대형 chunk 경고 있음. Viewer/설치 앱, 실제 외부 공급자, 운영 배포는 미검증·미실행.

## 상대 앱 차이와 Tauri 계획

대상 `AI_App/aiChat/ai-chat.js`를 읽기 비교했다. 이번 `@mermaid` 명령 연결은 확인되지 않았고 현재 WebDAV의 공통 getSystemInstruction 및 SKILL.md를 먼저 이식해야 한다. 선행 portable/XY chart 문서를 따라 대응 main/PV/ME 기능이 필요한지 따로 확인한다. 대상의 provider bridge와 standalone 초기화/캐시는 독립적이므로 전체 ai-chat.js/app.js/index.html을 덮어쓰지 않는다.

대기 ID: MDPRO-20261207-JENA-MERMAID-MENTION. Viewer 웹 이식·검증 → frontend 자산에 AI chat/AI quality/SKILL.md 포함 → `Docs/mdpro-development/TAURI_BUILD.md` 절차에 따른 native 빌드 → 설치 앱 명령/일반질문/이어쓰기 검증을 분리한다. 이번 사용자 요청에는 Viewer 이식·Tauri 빌드가 포함되지 않았다.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 작업해줘. AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-ai-jena-mermaid-mention.md 및 선행 XY 복합/JENA ME 스킬 문서를 읽고 AI Jena의 @mermaid 명령을 구현해줘. JENA ME의 실제 SKILL.md를 같은 공통 로더로 읽어 공급자 공통 요청에 붙이고, 일반·FAST·원래답변·실시간·이어쓰기에서 유지해줘. 코드·이메일 속 문자열과 일반 질문에는 적용하지 말고 중지·로딩 오류를 검증해줘. 전체 파일을 덮어쓰지 말고 대상 브리지와 캐시를 보존해줘. 문서/목록/Tauri 대기를 갱신하되 이번에는 Tauri 빌드·설치는 실행하지 말아줘.
```
