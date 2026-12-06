# 2026-12-07 Mermaid 공식 문법 참조·생성 결과 파서 검증

- 변경 ID: MDPRO-20261207-MERMAID-OFFICIAL-GRAMMAR
- 원본 저장소: `C:/CusorApps/Webdav_md/webdav-md`, 대상: `C:/CusorApps/md-viewerVscode/md_viewer`
- 작성·최종 확인: 2026-12-07, 미커밋 로컬 소스. 기준 선행: `bd08492` (@mermaid), `c47087a` (ME 차트 스킬).
- 상태: WebDAV 구현/자동·실제 Chrome 검증/웹 빌드. Viewer 웹 이식/frontend/native/설치 및 배포 미실행.

## 요청과 조사 결론

AI Jena @mermaid와 JENA ME가 MDpro 규칙뿐 아니라 원래 Mermaid 문법을 참고해 작성·검증하도록 한다. 최신 온라인 문서를 무조건 붙이면 현재 우선 엔진 11.14.0에 없는 문법을 생성할 수 있으므로, 실제 앱 엔진의 공식 원문을 고정해서 배포한다.

확인된 이전 코드: `ai-quality.js:getSystemInstruction`은 자체 시스템 프롬프트와 XY SKILL.md만 로드했다. ME 일부 코드 수정은 raw Mermaid로 검사하여 MDpro 확장 전처리와 달랐고, AI Jena는 결과 전체를 공통 파서로 확인하기 전에 스트림을 전달했다. 또한 일반 Mermaid 규칙이 모든 다이어그램에 flowchart ID/subgraph 규칙을 권장했다. 이는 코드에서 확인한 오류 유발 가능성이고 실제 모든 공급자의 생성 오류 원인을 단정한 것은 아니다.

REA 스킬 지침에 따라 완전한 소스 저장소는 일반 소스 도구로 분석하고 실제 Chrome과 앱의 Mermaid 파서로 관찰했다. 바이너리/서버 설치나 REA 설정 변경은 하지 않았다.

## 공식 문서 자산·출처

- 디렉터리: `mdpro/js/mermaid/mermaid-editor/references/`.
- 공식 태그 `mermaid@11.14.0`, commit **2b9d054d622101a727b03c5d47a15f3bd98125fa**.
- `upstream/`: 공식 문법 원문 26개와 MIT LICENSE의 원래 바이트. `manifest.json`에 정확한 원문 URL·SHA-256·바이트 크기와 태그/커밋을 기록했다.
- `general.md`: 공식 원문에 기반한 MDpro 작성 공통 가이드 5,579자. 26종 언어별 요약은 각 2,098자 이하. 원문과 요약을 구분한다.
- 런타임은 문서 전체를 모델에 넣지 않고 공통 가이드와 입력/원본에 맞는 언어별 가이드 최대2종을 선택한다. 선택 정보가 없으면 공통 가이드를 제공한다. 예: XY/sequence/flowchart/class/state/ER/gantt/pie/mindmap/timeline/git/quadrant/sankey/block/packet/kanban/architecture/requirement/journey/C4/radar/treemap/treeview/venn/ishikawa/wardley.
- `.gitattributes`로 Windows 줄바꿈 자동 변환에 의한 해시 오염을 막는다. `node scripts/sync-mermaid-reference.mjs`는 오프라인 전체 해시 검사, `--fetch`는 고정된 공식 URL과 동일한 해시만 허용한다. 임의 최신 버전으로 갱신하지 않는다.
- 원문: [공식 11.14 소스](https://github.com/mermaid-js/mermaid/tree/2b9d054d622101a727b03c5d47a15f3bd98125fa/packages/mermaid/src/docs/syntax). [공식 API 사용법](https://mermaid.js.org/config/usage.html)의 parse 동작을 실제 엔진으로 연결한다. 현재 온라인 사이트 버전과 앱 엔진 버전은 구분한다.

## 구현과 호출 순서

`mdpro/js/mermaid/mermaid-editor/ai-quality.js`:

1. `referenceFile`은 같은 origin의 references 자산을 읽고 성공 Promise만 캐시한다. 경로는 단순 .md/.json 이름으로 제한하고, HTTP/빈 파일/잘못된 manifest 버전은 명확한 오류로 처리하며 다음 실행에서 재시도할 수 있다.
2. `referenceTypes`는 기존 source의 실제 선언을 우선하고, 없으면 입력의 언어명/한국어 차트 단서를 사용한다. YAML/init/주석과 flowchart/graph 등의 별칭을 처리한다. `grammarInstruction`이 11.14 manifest와 선택한 문서를 실제로 읽는다.
3. `getSystemInstruction(editing, context)`는 기존 생성·수정 정책 + `[OFFICIAL_MERMAID_GRAMMAR version=11.14.0]` + 실제 MDpro SKILL.md를 함께 붙인다. 원래 소스가 있으면 앱 전처리를 거치는 파서 진단도 `[SOURCE_SYNTAX_DIAGNOSTICS]`에 제공한다. 기본 문법 먼저, 확장은 지원하는 %% 주석으로만 적용하도록 지시한다.
4. `validateOutput`은 모든 Mermaid fence를 검사하고, raw Mermaid source도 받는다. 닫히지 않은 fence/빈 코드/20블록 초과/20만자 초과를 오류로 처리한다. text fence 안의 코드 예제를 Mermaid 결과로 오인하지 않는다. 기존 인용부호 정규화는 원래 코드가 실패하고 후보가 실제 파서를 통과할 때만 적용한다. 출력 문맥·다른 텍스트는 유지한다.
5. `completeWithValidation`은 생성 결과를 실제 파서로 검사한다. 실패 시 공식 문법과 실제 파서 오류를 넣어 **한 번만** 교정 요청한다(총 최대2회). 계속 실패하면 오류를 반환하고 정상 결과로 반영하지 않는다. 알려진 도표 종류/블록 수, 파악 가능한 XY 숫자/변수명/점/막대/숫자 표시 설정을 바꿔서 통과하는 교정을 거부한다.
6. 검증 전 message 스트림은 임시 보류한다. 진행/추론 이벤트는 유지하고, 통과한 Mermaid 결과만 최종 message.delta로 전달하므로 깨진 도표 초안이 문서에 실시간으로 쓰이지 않는다. 일반 채팅의 스트리밍 방식은 바꾸지 않는다.
7. 중지/AbortSignal을 각 await 경계에서 확인한다. IMAGE_UNREADABLE은 문법 수정으로 이미지를 추측하게 만들지 않고 즉시 오류를 알린다. 실패한 결과는 error.invalidOutput/mermaidErrors에 보존한다. 이어쓰기는 이전 답변+새 tail을 함께 검증하되 tail만 반환하며, 불완전한 tail이 기존 원문 전체를 교체하는 자동 교정은 실행하지 않는다.

연결 파일:

| 경로 | 연결 |
| --- | --- |
| `AI_App/aiChat/ai-chat.js` | @mermaid 및 일반 Mermaid 생성 요청 모두 공통 문법 로더/검증 적용. 원래 질문의 명령 여부는 이어쓰기에도 유지. 공급자 공통 completeJenaRequest에서 처리. 엔진 로드 실패는 모델 호출 전에 알림. 기존 모든 문법에 flowchart를 적용하던 규칙을 언어별 조건으로 한정 |
| `js/app.js:analyzeImageToMermaidForEditor` | ME 생성/수정 모두 공식 문법과 원문 context 제공, 엔진 준비 후 같은 completeWithValidation 사용 |
| `mermaid-editor/app.js` | 자동 인용부호 수정과 수정 결과 최종 parse도 preprocessMermaidSourceForRender를 거쳐 MDpro 확장과 실제 렌더 파이프라인 일치 |
| `skills/xy-chart/SKILL.md` | 공식 기본 문법을 먼저 읽고 확장을 적용하는 규칙, 문법 성공과 내용 정확성의 차이 추가 |
| main/ME HTML, PWA, optional script URL | 변경 JS/SKILL의 버전 갱신, manifest/general/언어별 26 문서 precache. 공식 원문은 프롬프트/선로딩에 통째로 넣지 않음 |

새 외부 패키지 의존성은 없다. 버전이 바뀐 문법 자료는 검증 후 명시적으로 갱신해야 하며 문서만 최신으로 바꿔 엔진 업그레이드처럼 취급하지 않는다.

## 검증

- 관련 자동 검사 **64/64 통과**: AI Jena UI 계약, 명령/공급자 공통 정책, 이어쓰기·실시간 기존 회귀, 기존 AI quality, 스킬/문법 로더, 문법 검사/유한 교정/중지/데이터 보존, 공식 자산 해시, XY 확장 회귀.
- `tests/mermaidReferenceGrammar.browser.cjs`: 실제 Chrome의 11.14 파서에서 **공식 기반 26종 문법 예제 모두 통과**. 문법 parse 증거이며 모든 도표의 시각/내용 정확성 증거는 아니다.
- `tests/mermaidGrammarPipeline.browser.cjs`: 실제 AI Jena 입력창 @mermaid 요청 → 잘못된 sequence 화살표 응답을 native 파서가 거부 → 실제 오류+공식 문법으로 단1회 재요청 → 수정된 코드만 전달. 첫 draft token이 대화 스트림에 노출되지 않음 확인. 일반 Mermaid 생성 요청(명령 없음)도 동일하게 적용되고 계속 실패하면 오류 UI로 끝남 확인. JENA ME 실제 편집 handler에서도 원본 진단+공식 문법+최종 parse 확인. **공급자 응답은 모의이며 실제 모델 생성 품질은 미검증**.
- 기존 `aiJenaMermaidMention.browser.cjs`, `mermaidXyCombo.browser.cjs` 통과: 일반/코드 문자열 요청 제외, 6계열/점9/숫자9/범례3, main/PV/ME, 테마·PNG, 실제 ME 생성/수정 스킬 전달 보존.
- `node scripts/sync-mermaid-reference.mjs`: upstream 27파일(문법26+LICENSE)과 guide26 해시 통과.
- JS 구문 검사, `git diff --check`, `npm run build` 통과. 기존 대형 chunk 경고 있음.
- 별도 작업의 XY 스타일 자산·소스/이전 PNG 수정은 보존했다. 이번 변경으로 상대 런타임을 수정하거나 빌드·배포하지 않았다.

한계: 파서 성공은 데이터 의미, 관계의 정확성, 이미지 OCR 품질, 모든 공급자의 추종 품질을 보장하지 않는다. 알려진 XY 데이터 보존을 자동 확인하지만 임의 Mermaid 모든 언어의 의미를 완전 비교하는 AST 검증기는 아니다. 재교정은 추가 모델 요청 1회까지 사용할 수 있다. 실제 공급자/운영 CDN·배포/모바일 실기기/Word·PDF/설치 앱은 미검증이다.

## 상대 앱 대응과 Tauri 대기

대상 `C:/CusorApps/md-viewerVscode/md_viewer/js/mermaid/mermaid-editor/ai-quality.js`를 읽기 비교했다. 이번 getSystemInstruction/공식 references/validateOutput/completeWithValidation 연결은 없으며 선행 MDpro 확장·ME 스킬 경로도 대상별 확인이 필요하다. 전체 app.js/ai-chat.js/index.html을 복사하지 말고 대상의 bridge·script 초기화·저장·렌더 전처리 차이를 보존해 이식한다.

대기 ID: MDPRO-20261207-MERMAID-OFFICIAL-GRAMMAR. Viewer 웹 이식·웹 검증 → frontend 준비(신규 references와 MIT 출처 포함) → `Docs/mdpro-development/TAURI_BUILD.md`에 따른 Tauri/dist 포함 확인 → native → 설치 앱 생성/수정/실패/중지 검증을 따로 기록한다. 이번 요청에는 Viewer 이식/Tauri 빌드가 포함되지 않았다.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 작업해줘. AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-mermaid-official-grammar-validation.md 및 선행 공식 자산 manifest, XY/ME 스킬, @mermaid 문서를 읽고 이식해줘. 실제 엔진 버전을 확인하고 공식 원문/라이선스/출처를 보존하면서 공통 문법+언어별 문법+MDpro 주석 확장을 생성/수정 양쪽 요청에 제공해줘. 앱 전처리를 거친 native parse로 모든 생성 블록을 검사하고 최대1회 파서 진단 교정, 실패 미반영, 검증 전 draft 보류, 중지/이미지 해독 불가/이어쓰기 보존을 연결해줘. 전체 파일 덮어쓰기나 대상 bridge 변경으로 기능을 없애지 말고 26예제/실제 입력·요청 파이프라인/XY 숫자·확장 보존을 검증해줘. 문서·목록·Tauri 대기를 갱신하되 이번에는 Tauri 빌드·설치·배포를 실행하지 말아줘.
```
