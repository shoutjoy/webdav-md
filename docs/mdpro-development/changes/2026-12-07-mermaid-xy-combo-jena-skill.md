# 2026-12-07 XY 복합 차트·점·막대 숫자·JENA ME 스킬

- 변경 ID: MDPRO-20261207-XY-COMBO-SKILL
- 원본: `C:/CusorApps/Webdav_md/webdav-md`, 대상: `C:/CusorApps/md-viewerVscode/md_viewer`
- 작성·최종 확인: 2026-12-07. 미커밋 로컬 소스. 앞선 호환 확장 커밋 `48a3933` 이후 기능 추가.
- 상태: WebDAV 구현·웹/Chrome 검증, Viewer 웹 이식/frontend 준비/native 빌드/설치 미실행, 배포 미실행.

## 요청과 기본·확장 기능 분류

사용자의 세 line과 세 bar, 세 변수명 범례를 보존하며 선 위 점, 막대 위 숫자와 복합 차트 코드 생성을 지원한다. REA 스킬의 source-first 지침에 따라 완전한 저장소 코드 및 브라우저 렌더를 조사했고 불필요한 REA 서버 설치/설정은 수행하지 않았다. 독립 읽기 조사로 공식 문법과 로컬 엔진 동작을 교차 확인했다.

| 기능 | Mermaid 기본 | MDpro 처리 |
| --- | --- | --- |
| 여러 line/bar와 복합 차트 | XY grammar 지원 | 숫자와 순서 보존, 화면에서는 선을 막대보다 위에 그림 |
| 막대 값 숫자 | 11.14+ `xyChart.showDataLabel` | 기본 엔진 사용, 잘못된 계열 값 연결 보완 |
| 막대 바깥 숫자 | 기본 `showDataLabelOutsideBar` | 기본 엔진 사용 |
| 이름 있는 계열/자동 범례 | 11.17+ | 앱 우선 엔진 11.14에는 이름을 제거하고 주석 메타데이터 보존 |
| 선의 각 점 텍스트 | 11.16+ | 현재 엔진에서 새 inline 문법을 생성하지 않음 |
| 선의 원형 점 | 조사한 11.14 렌더러/현재 스키마에는 옵션 없음 | `%% points true`, 또는 `%% points {"radius":5}` |
| 나란한 그룹 막대 | 기본 엔진은 같은 카테고리 위치에 겹침 | `%% bars grouped` |
| 클릭/키보드 범례 | MDpro 확장 | 동일 이름의 line/bar를 묶어 색상·강조 전환 |

근거: [공식 XY 문법](https://mermaid.js.org/syntax/xyChart), [공식 설정 스키마](https://mermaid.js.org/config/schema-docs/config-defs-xychart-config.html), [선 렌더러](https://github.com/mermaid-js/mermaid/blob/develop/packages/mermaid/src/diagrams/xychart/chartBuilder/components/plot/linePlot.ts). 최신 문서의 기능을 앱의 11.14 지원으로 오인하지 않는다. 로컬 fixture에는 `version:"11.14.0"` 식별자가 있다.

## 사용 코드와 기본 동작

기존 코드 아래에 다음 주석을 추가한다. 이름이 있는 line/bar도 MDpro에서 그대로 받을 수 있고, 복사·삽입·Markdown 다운로드 때 숫자 배열과 안전한 주석으로 변환한다.

```mermaid
xychart-beta
    title "잠재 프로파일별 주요 변수 평균 비교"
    x-axis [P1, P2, P3]
    y-axis "평균 점수" 0 --> 5
    bar [4.2, 1.5, 3.0]
    bar [2.1, 1.8, 3.5]
    bar [3.8, 1.2, 2.5]
    line [4.2, 1.5, 3.0]
    line [2.1, 1.8, 3.5]
    line [3.8, 1.2, 2.5]
%% legend ["변수 A", "변수 B", "변수 C"]
%% points true
%% bar-labels true
%% bars grouped
```

점/숫자/그룹 기능은 명시한 경우에만 활성화된다. 외부 Mermaid에서는 확장 주석을 무시하고 기본 차트를 그린다. 나란한 막대 대신 기본 겹침 배치가 될 수 있고 외부 앱 자체가 xychart를 지원해야 한다. 숫자 표시의 기본 Mermaid 설정도 그대로 지원한다. 예: Mermaid YAML front matter의 `config: {xyChart: {showDataLabel: true, showDataLabelOutsideBar: true}}`.

다만 11.14의 기본 다중 bar 숫자가 첫 번째 plot의 값을 쓰는 오류를 실제 렌더로 확인했다. 그래서 JENA의 호환 기본 출력에는 `%% bar-labels true`를 권장한다. MDpro는 이 옵션을 렌더링할 때만 native init 설정으로 연결하고 계열 값을 교정한다. 외부에 전달하는 `portable`에는 init을 넣지 않아 잘못된 구버전 숫자 대신 기본 차트만 표시된다. 사용자가 직접 작성한 native YAML은 보존하므로 외부 11.14에서의 잘못된 숫자까지 수정할 수는 없다.

## 구현 파일·처리 순서

1. `mdpro/js/mermaid/mermaid-extensions.js:prepare`: 주석 aliases/버전1 metadata를 분리한다. `xy-points`의 radius 1~12, `xy-bars`의 grouped/overlay, `xy-bar-labels` boolean만 허용한다. 잘못된/미래 설정은 무해한 주석으로 보존한다. 숫자는 유한한 최대500개인 계열에 한해 보강에 사용하고 잘못된 기본 문법을 삭제하지 않는다.
2. `prepare`의 `portable`은 기본 line/bar와 확장 주석만 유지한다. `source`는 숫자 옵션이 켜졌을 때만 `%%{init: {"xyChart":{"showDataLabel":true,"showDataLabelOutsideBar":true}}}%%`를 차트 선언 바로 앞에 추가한다. generated init 중복을 제거하므로 렌더 소스와 portable 소스 왕복이 안정적이다.
3. line3/bar3과 이름3이면 각 kind의 동일 순서에 이름을 배분한다. 저장한 labels6에서도 동일 이름을 범례 하나에 묶는다. 모호한 서로 다른 개수의 계열은 무조건 순환 매칭하지 않는다.
4. `enhance`: native plot index와 자체 bar 토큰을 연결하여 숫자 오류를 교정한다. native 숫자 생성 옵션은 그대로 사용한다. 0 크기 bar의 누락 숫자는 명시적 옵션에서 추가한다. grouped는 native 카테고리 폭 안에서 rect를 분할하고 숫자 중심을 재배치한다. 숫자 글자는 좁은 막대 폭에 맞춘다.
5. 원형 점은 native 선 path의 실제 M/L 좌표를 사용한다. 단일 점의 terminal Z도 처리한다. 지원하지 않는 곡선 path는 임의로 샘플링하지 않는다. 점은 plot 자식이므로 범례 강조와 함께 변한다. native 도형/축 숫자를 바꾸지 않으며 source에 SVG를 쓰지 않는다.
6. line을 bar 위 paint 순서로 이동하고 같은 변수 색상을 맞춘다. 범례 click/Enter/Space는 대응 line/bar와 점/숫자를 함께 조절한다. SVG 내부에 그려 공통 PNG 내보내기에 포함하고 bbox로 경계를 확장한다. 동일 SVG 중복 적용 방지와 테마·캐시 재바인딩을 유지한다.
7. `appearance-custom2.js:parse`는 먼저 공통 prepare를 거쳐 이름 있는 bar도 기존 선택 숫자 도구가 읽도록 연결한다. 기존 숫자 도구의 세부 폰트/자리수/선택 기능은 보존한다.
8. `mermaid-editor/app.js:EXAMPLE_LIBRARY['xychart-combo']`와 HTML 예제 선택에 **XY 복합 · 점·막대 숫자**를 추가했다. 기존 예제/도구/단축키는 제거하지 않았다.

## JENA ME 실제 스킬 로딩

- 스킬: `mdpro/js/mermaid/mermaid-editor/skills/xy-chart/SKILL.md`.
- `ai-quality.js:getSystemInstruction(editing)`은 초기 currentScript의 URL로 문서 경로를 잡고 같은 origin의 실제 SKILL.md를 fetch한다. 생성용 기존 type 판정 정책과 수정용 원본 보존 정책에 문서 본문을 붙인다. 성공 Promise를 공유하고 실패 시 캐시를 풀어 재시도한다. 로드 실패를 숨기고 문서를 참고했다고 주장하지 않는다.
- `app.js:analyzeImageToMermaidForEditor`가 생성·수정 모두 이 메서드를 await해 공통 AIChatBridge에 전달한다. 공급자별 프롬프트를 따로 복제하지 않는다.
- 스킬은 기본/확장/버전 표, 원본 숫자 보존, comment-only 선택 기능, 잘못된 API 금지, 복합 예제를 포함한다. 기존 모델의 기본 출력 형식도 유지한다.
- main/ME HTML의 확장·AI 품질 모듈·app 쿼리 버전을 갱신했다. PWA CORE_ASSETS에 실제 스킬과 공통 모듈을 추가했다. 같은 작업공간의 별도 XY 스타일 작업에서 갱신된 PWA/HTML/렌더러 변경은 보존했다. 신규 패키지 의존성 없음.

## 검증 증거·범위

- `tests/mermaidExtensions.test.mjs`: 8개. 기존 호환·멱등·미래 주석 검사와 6계열/3변수 매칭, render↔portable 분리, 점 옵션 범위 검사.
- `tests/mermaidChartSkill.test.cjs`: 4개. 실제 문서 내용의 생성·수정 프롬프트 전달, 단일 fetch/캐시, HTTP/네트워크/빈 문서 오류 및 재시도.
- 최종 자동 검사: 확장8 + 스킬로더4 + 기존 AI quality4 + custom2 4 + PDF/인쇄17 = **37/37 통과**. 실행: `node --test tests/mermaidExtensions.test.mjs tests/mermaidChartSkill.test.cjs tests/mermaid-ai-quality.test.cjs tests/mermaidAppearanceCustom2.test.cjs tests/printPdfLayout.test.mjs tests/printMathFit.test.mjs tests/pdfMathPreservation.test.mjs tests/pdfMermaidExport.test.mjs tests/pdfImageResize.test.mjs`.
- `node tests/mermaidXyCombo.browser.cjs`: Chrome headless에서 실제 main/PV/ME 렌더, 원문과 동일한 6계열, 범례3, 원형점9, 숫자9의 각 계열 값, 그룹 막대 분리, 이름 있는 bar의 기존 custom2 parse, 중복 적용 방지, 범례 클릭/키보드, 테마 변경, 원시 Mermaid에 portable 전달해 기본 차트 생성, PNG 5728×4920을 확인했다.
- 동일 브라우저 검사에서 JENA ME 실제 생성·수정 핸들러에 AIChatBridge 응답만 모의로 주입해 두 요청 모두 fetch한 스킬이 전달됨을 확인했다. 실제 공급자의 생성 품질·연결은 미검증이다.
- ME 신규 템플릿, 가로 차트, zero bar 숫자와 단일점 선도 확인했다. CDN은 로컬 11.14 fixture로 대체했고 PV는 popup 문서에 fixture를 직접 주입했다. 운영 CDN/배포 검증은 아니다.
- `artifacts/mermaid-xy-combo-20261207/combo.png`: 실제 복합 차트 캡처, 화면 직접 검토.
- `node tests/mermaidExtensions.browser.cjs`: 기존 단순 범례·키보드·원시 fallback·테마·PNG·PV·ME 회귀 통과.
- JS 구문 검사와 diff 검사 통과. `npm run build` 통과, 기존 대형 chunk/플러그인 시간 경고 있음.
- 실제 Word/PDF 파일·종이 출력, 모바일 실기기, 실제 NAS, 외부 호스팅 뷰어 및 Viewer 설치 앱은 미검증. PNG 경로 검증을 인쇄/PDF 계약 전체 준수로 확대 해석하지 않는다.
- native 11.14의 음수 bar 기준선/배치까지 새 차트 엔진으로 대체하지 않았다. 숫자/점의 원본 데이터는 보존하지만 음수 bar는 native geometry의 제약이 남는다. 일반적인 새 inline 점별 텍스트 기능도 이번 구현 범위가 아니다.

## 상대 앱 대응표와 이식 계획

| WebDAV | 실제 Viewer 조사 | 차이/상태 |
| --- | --- | --- |
| `mdpro/js/mermaid/mermaid-extensions.js` | `js/mermaid/mermaid-extensions.js` 없음 | 앞선 portable 확장을 포함해 신규 모듈과 렌더 연결 필요, 미이식 |
| `mermaid_render.js` 전처리·테마·enhance 경로 | 대상 `js/mermaid/mermaid_render.js:preprocessMermaidSource` 읽기 확인 | 대상은 normalize/sankey/sanitizer만 호출. wrapper/브리지 차이 보존하고 main/PV/ME를 각각 연결해야 함 |
| ME skill/ai-quality + app 요청 handler | 대응 파일별 초기화·브리지 확인 필요 | 문서 파일만 복사해서 완료라 하지 말고 생성·수정의 실제 전달을 검사해야 함 |
| HTML/PWA 캐시와 ME 템플릿 | 대상 정적 asset/캐시/Tauri 구성을 확인 필요 | 전체 app.js/index 덮어쓰기 금지. 별도 스타일 기능을 이번 이식에 몰래 포함하지 않음 |

Tauri 대기 ID는 MDPRO-20261207-XY-COMBO-SKILL. Viewer 웹 이식과 웹 검증 후 `Docs/mdpro-development/TAURI_BUILD.md`에 따라 frontend → Tauri/dist에 신규 JS/SKILL.md 포함 확인 → native → 설치 앱 main/PV/ME 검증을 별개로 기록한다. 이번 요청에는 상대 앱 수정/빌드가 포함되지 않았다.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 작업해줘. AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-mermaid-xy-combo-jena-skill.md, 선행 2026-12-07-mermaid-portable-extensions.md를 읽고 XY 복합/점/막대 숫자/그룹 막대/공유 범례와 JENA ME 실제 스킬 로딩을 대상 구조에 맞게 이식해줘. 전체 파일을 덮어쓰지 말고 main/PV/ME와 복사/삽입/다운로드의 prepare·enhance 연결을 확인해줘. 기본 Mermaid 기능과 11.14 숫자 오류 보완을 구분하고 숫자 배열을 변경하지 말아줘. 6계열/범례3/점9/올바른 막대 숫자9, 가로/0/단일점, native fallback/PNG/테마 및 실제 생성·수정 프롬프트의 SKILL.md 전달을 검증해줘. 문서·목록·Tauri 대기를 갱신하고 이번에는 Tauri 빌드·설치는 실행하지 말아줘.
```
