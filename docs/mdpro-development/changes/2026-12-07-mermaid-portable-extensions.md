# 2026-12-07 Mermaid 주석 기반 확장과 호환 출력

- 변경 ID: MDPRO-20261207-MERMAID-EXTENSIONS
- 원본: `C:/CusorApps/Webdav_md/webdav-md`, 대상: `C:/CusorApps/md-viewerVscode/md_viewer`
- 작성·확인: 2026-12-07, 미커밋 로컬 소스.
- 상태: WebDAV 구현 / Chrome main·PV 팝업·독립 ME 검증 / 웹 빌드 통과. Viewer 미이식, Tauri frontend/native/설치 및 배포 미실행.

## 요청과 완료 기준

사용자의 이름 있는 XY line 3개와 `legend [...]`, `%% legend [...]`를 모두 받는다. 구버전 Mermaid에 확장 명령을 넘겨 오류를 발생시키지 않는다. MDpro는 범례·데이터 툴팁·클릭/Enter/Space 계열 강조 전환을 제공한다. 외부 Mermaid에서는 기본 차트가 렌더링된다. 이름 있는 line은 공식 Mermaid 11.17+에 추가되었지만 앱은 11.14를 우선 사용하므로 하위 호환 변환이 필요하다. 참고: https://mermaid.js.org/syntax/xyChart

## 실제 구현과 사용법

`mdpro/js/mermaid/mermaid-extensions.js`의 `prepare()`가 XY 차트에서 계열 이름/범례를 분리하고 기본 line/bar 배열은 보존한다. 출력 예:

```mermaid
xychart-beta
    title "잠재 프로파일별 주요 변수 평균 비교"
    x-axis [P1, P2, P3]
    y-axis "평균 점수" 0 --> 5
    line [4.2, 1.5, 3.0]
    line [2.1, 1.8, 3.5]
    line [3.8, 1.2, 2.5]
%% mdpro-extension {"version":1,"feature":"xy-legend","labels":["변수 A","변수 B","변수 C"],"interactive":true}
```

MDpro는 위 버전 1 메타데이터 및 `%% legend ["변수 A", "변수 B", "변수 C"]` 단축형을 읽는다. 단축형과 함께 이름 없는 `line [...]`을 쓰면 직접 작성한 문서도 구버전 외부 뷰어와 호환된다. 원래 질문처럼 `line "변수 A" [...]`로 작성해도 MDpro에서는 처리하지만 다른 앱에 원문을 직접 붙이면 해당 앱 버전의 문법 지원에 따라 실패할 수 있다. **MDpro 코드 복사, ME 코드 복사·문서 삽입, Markdown 다운로드**는 자동으로 호환 형식을 만든다. 화면 원문·undo·내부 저장소/동기화 원문을 일괄 덮어쓰지 않는다. Mermaid 자체를 지원하지 않거나 xychart 이전 버전인 외부 앱까지 보장하지 않는다.

`portableMarkdown()`은 닫힌 Mermaid fence만 변환한다. 다른 언어 fence 안의 예제와 미완성 fence는 보존한다. `prepare()`는 멱등이며 숫자, 축, 제목을 변경하지 않는다. 기본 문법 오류를 임의로 삭제해서 성공으로 위장하지 않는다. 알 수 없는 버전/feature, 잘못된 JSON은 평범한 주석으로 남고 실행하지 않는다. 새 기능은 `%% mdpro-extension {"version":...,"feature":...}` 주석과 명시적인 처리기를 추가하는 원칙으로 확장한다. 임의 함수·HTML·이벤트 코드는 실행하지 않으며 라벨은 SVG textContent로 추가한다.

`enhance()`는 SVG 내부 범례를 추가하고 실제 텍스트 bbox로 viewBox를 늘린다. 계열은 `.line-plot-N`/`.bar-plot-N`의 전체 plot 순서를 사용하며 색을 실제 path/rect에서 읽는다. 키보드 사용 가능한 범례가 계열 opacity를 1/0.15로 전환하고 원본 숫자는 그대로 둔다. 숨김 상태는 세션 DOM에만 있고 원문에 저장하지 않는다. 툴팁에 계열 배열을 표시한다. SVG 내부이므로 PNG 공통 내보내기에 포함된다. 테마별 글자색을 차트에서 가져온다.

연결:

- `mermaid_render.js`: `preprocessMermaidSource`, `enhanceExistingMermaidWrappers`, 테마 재렌더, `copyMermaidSource`.
- `UI_PV/editpv.js`: PV 전처리와 렌더 완료 후 SVG 보강.
- `mermaid-editor/app.js`: 일반/수정/폴백 미리보기, 코드 복사와 두 삽입 동작.
- `app.js`: `downloadMarkdownFile`에서 사본만 호환 변환.
- main/ME HTML: 공통 모듈 선로딩, 변경 파일 쿼리 버전 갱신. PWA service worker 버전 및 핵심 자산 갱신. 신규 패키지 의존성 없음.

## 상대 앱 대응과 이식 순서

| 원본 | 대상 실제 대응 | 차이와 상태 |
| --- | --- | --- |
| `mdpro/js/mermaid/mermaid_render.js:preprocessMermaidSource` | `js/mermaid/mermaid_render.js:preprocessMermaidSource` | 대상 소스 읽기 확인. 기존 normalize/sankey/sanitizer만 있으며 이번 공통 확장 처리 없음. wrapper 구조·캐시 차이를 보존해 삽입 필요, 미이식 |
| `mdpro/js/UI_PV/editpv.js`, ME, `app.js` | 대상 대응 파일 확인 후 연결 | 전체 파일 복사 금지. Viewer 네이티브 저장 경로도 별도 조사 필요. 이번 대상 런타임 변경 없음 |
| 공통 신규 모듈과 HTML/PWA 버전 | 대상 script 초기화와 Tauri 정적 자산 | 모듈 로딩 후 각 renderer 연결, 대상 검증 후 패키징 |

## 검증

- `node --test tests/mermaidExtensions.test.mjs`: 6/6 통과. 원문/주석 범례 동일 출력, 멱등성, 미래·오류 메타데이터, 혼합 계열 순서, 표준 문법 보존, 한글/따옴표, fence 범위 보호.
- `node --test tests/mermaidAppearanceCustom2.test.cjs tests/pdfMermaidExport.test.mjs`: 6/6 통과.
- `node tests/mermaidExtensions.browser.cjs`: Chrome headless에서 실제 앱 main/PV 팝업/독립 ME, 범례 3개, 클릭/키보드, 테마 재렌더 후 이벤트 재연결, PNG 5600×4792 확인. 공통 확장 처리를 거치지 않고 원시 Mermaid에 portable 코드를 직접 전달해 기본 차트 렌더 성공 확인. CDN은 로컬 `check/pv-mermaid-proof/mermaid.min.js` fixture로 치환했으므로 실 CDN/배포 확인과 구별한다. PV 검증은 팝업 문서에 동일 로컬 Mermaid 스크립트를 직접 주입해 실제 PV 렌더 함수를 호출했다. 초기 PV CDN 로드 대기는 테스트 fixture 주입으로 대체했으며 운영 네트워크 검증은 아니다.
- `artifacts/mermaid-extensions-20261207/legend.png`: 실제 렌더 캡처. 검토 중 발견한 다크 테마 범례 글자색을 차트 text fill과 같게 보완.
- `npm run build`: 통과, 기존 대형 chunk 경고 있음.
- 최종 관련 자동 검사: 위 확장/기존 숫자 라벨 검사와 printPdfLayout·printMathFit·pdfMathPreservation·pdfMermaidExport·pdfImageResize 합계 27/27 통과.
- JS syntax와 `git diff --check`: 통과.
- 실제 Word/PDF 파일·종이 인쇄, 모바일, 실제 NAS, Viewer 설치 앱, 실 외부 서비스는 미검증. PNG 공통 경로와 PDF 연결 단위 검사 결과만으로 인쇄/PDF 계약 전체 준수라고 주장하지 않는다.

## Tauri 반영 계획

대기 ID: MDPRO-20261207-MERMAID-EXTENSIONS. 웹 이식 → 대상 웹 main/PV/ME 및 원시 Mermaid 호환 검사 → `Docs/mdpro-development/TAURI_BUILD.md`에 따른 frontend 준비 → Tauri/dist 신규 모듈·버전 확인 → 네이티브 빌드 → 설치 앱 검증 순서. 이번 요청에는 대상 앱 수정·빌드가 포함되지 않았다.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 작업해줘. AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-mermaid-portable-extensions.md를 읽고 주석 기반 Mermaid 확장을 대상 구조에 맞게 이식해줘. 전체 파일을 덮어쓰지 말고 main/PV/ME/복사·삽입·Markdown 출력 경로에 공통 prepare/enhance를 연결해줘. legend와 %% legend, 이름 있는 line/bar를 호환 주석으로 변환하고 미래·오류 메타데이터는 주석으로 무시해줘. 실제 범례 클릭/키보드, 테마·캐시, 원시 Mermaid 기본 차트, PNG를 검증하고 개발 목록·Tauri 대기 상태를 갱신해줘. Tauri 빌드·설치는 이번 명령에 포함하지 말고 미검증 항목을 보고해줘.
```
