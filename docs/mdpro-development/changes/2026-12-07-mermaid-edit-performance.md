# 2026-12-07 Mermaid 편집 렌더링 성능

- 변경 ID: `MDPRO-20261207-MERMAID-EDIT-PERFORMANCE`
- 원본: `C:/CusorApps/Webdav_md/webdav-md`
- 상대 앱: `C:/CusorApps/md-viewerVscode/md_viewer` (읽기 비교만, 문서 사본 없음)
- 작성·최종 확인: 2026-12-07
- 구현 식별: 아래 파일·함수의 이번 변경. 검증 당시 미커밋, 비교 기준 HEAD `aa3ccc098545feedeabb132eda599b4da1902dfe`. 사용자 요청으로 검증 후 이번 파일만 커밋·푸시한다.
- 상태: WebDAV 구현·실제 로컬 Chrome·웹 빌드 완료. Viewer 이식/대상 웹 검증/frontend 준비/native 빌드/설치 검증/운영 배포 미실행.

## 요청과 완료 기준

Mermaid 코드와 렌더 후 스타일을 편집할 때 급격히 느려지는 반복 처리를 줄인다. 기존 UI, 300ms 입력 debounce, 문법 자동 보정, 테마, 원문 적용·저장, 내보내기 기능은 유지한다. 원문/metadata 형식을 바꾸지 않는다.

## 실제 구현과 이유

### 문서 보기의 자기 유발 렌더 차단

`mdpro/js/mermaid/mermaid_render.js`의 `observeViewer`는 기존에 모든 childList mutation마다 80ms 후 `renderIn(viewer)`를 호출했다. 이 호출은 이미 존재하는 wrapper에도 Extensions/XY 후처리를 실행한다. 후처리가 SVG 레이어를 바꾸면 observer가 다시 실행되는 순환이 있었다.

이제 mutation target이 `.trt-mermaid-wrapper` 내부이면 자동 재탐색 대상으로 취급하지 않는다. 생성된 SVG, 코드보기, 스타일 입력 UI 변경이 전체 도표 후처리를 유발하지 않는다. wrapper 바깥의 새 Markdown 추가·교체와 혼합 mutation batch는 기존처럼 재탐색한다. 명시적 `renderIn`, 테마/스타일 변경 및 export 준비의 실행 경로는 유지한다. 원문을 wrapper DOM 안에 직접 삽입하는 비표준 호출자는 명시적 `renderIn`을 호출해야 한다.

```js
const hasSourceChange = records.some(function (record) {
    const element = record.target.nodeType === 1 ? record.target : record.target.parentElement;
    return !element?.closest('.trt-mermaid-wrapper');
});
if (hasSourceChange) run();
```

### ME 코드 편집 요청 병합

`mdpro/js/mermaid/mermaid-editor/app.js`의 기존 `render` 본체를 `renderLatestPreview`로 분리했다. `render`는 진행 중 Promise 하나와 최신 요청 여부 하나를 관리한다. 반복 호출은 이미 시작한 렌더가 끝난 다음 최신 editor 값으로 한 번 처리한다. 직접 실행은 남은 debounce 타이머를 취소해 불필요한 후속 실행을 줄인다.

- 문법 보정 후와 native 렌더 후, 실패/fallback 처리 시 원문·테마·새 요청을 확인한다. 오래된 결과/오류를 주 미리보기에 반영하지 않는다.
- 정상 native 렌더를 시작할 때 이전 SVG를 먼저 지우지 않는다. 새 결과가 준비될 때 교체해 DOM 공백과 깜빡임을 줄인다. 빈 입력·실제 오류는 기존 정책대로 처리한다.
- 기존 `mermaid.run` 오류 fallback과 자동 보정, 확장, Sankey 한글 복원, scale은 유지한다. fallback 자체의 DOM 작업 비용과 엔진 내부 동기 레이아웃 비용은 남는다.
- 수정 제안창의 별도 `renderRevisionPreview` 경로는 이번 요청 병합 범위에 포함하지 않았다.

`mdpro/index.html`, ME `index.html`에 `editPerf=20261207-1` 자산 쿼리를 추가하고 PWA `CACHE_VERSION`을 `20261207-mermaid-edit-performance-1`로 변경했다. 신규 의존성·사용자 설정 변경은 없다.

## 상대 앱 대응표와 이식 순서

| 원본 | 실제 대상 | 확인된 차이/선행 조건 | 상태 |
| --- | --- | --- | --- |
| `mdpro/js/mermaid/mermaid_render.js`: `observeViewer` | `js/mermaid/mermaid_render.js`: 같은 함수 | 대상도 모든 mutation에 run 호출. 대상 상단의 `renderMeasured` 등 독립 계측 코드는 보존 | 미이식 |
| `mdpro/js/mermaid/mermaid-editor/app.js`: `render`/`renderLatestPreview` | `js/mermaid/mermaid-editor/app.js`: `render` | 대상도 snapshot 후 repair, 렌더 전 SVG 비우기 존재. 주변 독립 코드와 테마/undo 확인 후 함수 단위 반영 | 미이식 |
| 두 index와 PWA 버전 | 대상 로더·캐시 | 대상 실제 자산 URL/캐시 정책에 맞춰 갱신. WebDAV 파일 전체 복사 금지 | 미이식 |

Viewer에도 wrapper 기반 observer 변경과 ME의 단일 진행 작업/최신 요청 처리를 각각 적용한다. 원본 경로에서 `mdpro/`만 일괄 제거하거나 파일을 덮어쓰지 않는다. 데이터 저장/브리지/MathJax/인쇄 경로를 이번 변경에 섞지 않는다.

## 회귀 예제와 검증

- `node --test tests/mermaidEditPerformance.test.cjs` 및 기존 Types/Custom/Custom2/Content/Source/XY/Extensions/StylePersistence/SourceLocation/ContainerSource/GrammarValidation 검사: 총 **62 통과**.
- 새 동작 검사 4개: 100회 요청 병합·이전 SVG 유지, debounce 전 타이핑/오래된 실패 배제, 테마 변경, observer 내부 변경 100건 무시/외부·혼합 batch 감지.
- `node tests/mermaidEditPerformance.browser.cjs`: 실제 headless Chrome, 임시 로컬 HTTP 서버. 메인 앱은 로컬 `check/pv-mermaid-proof/mermaid.min.js` fixture를 공급하고 ME는 자신의 11.14 CDN 로더를 사용한다. 운영 NAS/설치 앱의 체감 속도 측정은 아니다.
- 같은 브라우저 검사에서 변경 전 renderer를 route로 공급하면 무입력 **1.2초간 후처리 14회**, 수정 후 **0회**. 전후 수치는 특정 로컬 실행 표본으로 절대 속도 보증이 아니다.
- 스타일 창 열기·글자 18px 변경 후 후처리가 안정화됨. wrapper 밖에 새 flowchart를 추가하면 자동 감지·렌더됨.
- ME native render에 150ms 인위적 지연을 넣어 진행 중 100회 요청: **실제 렌더 2회, 동시 실행 최대 1, 최종 Last99**. 실제 input 이벤트 100회는 debounce 후 **1회**, 최종 Typed99.
- 증거: `artifacts/mermaid-edit-performance-20261207/{baseline.json,result.json,main.png,editor.png}`. baseline 실행: 비교 기준 renderer를 임시 파일에 저장하고 `MERMAID_PERF_BASELINE` 환경 변수로 경로 지정. 이후 변수를 제거해 수정 후 검사를 실행한다.
- 초기 브라우저 검사는 앱 onload 전에 내용이 교체되어 스타일 버튼 대기 timeout. harness를 기존 검사와 동일하게 onload 완료 대기로 수정한 후 재실행 통과했다.
- 두 변경 JS `node --check`, `git diff --check`, `npm run build`: 통과. 빌드의 기존 500KB chunk 경고는 남아 있다.
- 보존 검사: 기존 SVG/PNG/DN/맞춤/코드보기/스타일 UI를 제거하거나 숨기는 변경 없음. main/PV 공통 renderer를 수정했지만 이번 실제 브라우저 확인은 main/ME에 한정한다. 별도 PV/miniPV/출력/운영 NAS/실제 장문 대형 그래프의 입력 지연(ms)은 미검증.

## Tauri 반영 계획

대기 ID `MDPRO-20261207-MERMAID-EDIT-PERFORMANCE`. Viewer 웹 이식 후 위 자동/브라우저 회귀를 대상에서 재실행하고 자산 쿼리/캐시를 확인한다. `Docs/mdpro-development/TAURI_BUILD.md`에 따라 frontend 준비 시 renderer, ME app 및 로더가 `Tauri/dist`에 포함됐는지 확인한다. native 빌드·설치 검증에서는 무입력 CPU 반복, 타이핑·테마·스타일·새 도표 감지를 확인한다. 이번 요청은 WebDAV 최적화·커밋·푸시에 한정하며 Tauri 빌드는 실행하지 않는다.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 작업해줘. AGENTS.md와
C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-mermaid-edit-performance.md를 읽고,
Mermaid viewer observer의 내부 SVG/스타일 mutation 반복 렌더 차단과 ME 코드 편집의
단일 진행 작업·최신 요청 병합/오래된 원문·테마 결과 배제를 함수 단위로 이식해줘.
대상의 renderMeasured, 브리지, 저장, 기존 UI와 native fallback을 보존하고 전체 파일을 덮어쓰지 마.
새 Markdown 자동 감지, 스타일 변경 후 안정화, 100회 요청/입력, 테마와 stale 오류,
원문·스타일 저장, main/PV를 검증해줘. 캐시·이식 문서·목록·Tauri 대기 상태를 갱신해줘.
이번 명령에 Tauri 빌드·설치·배포는 포함하지 말고, 미검증 항목을 구분해서 보고해줘.
```
