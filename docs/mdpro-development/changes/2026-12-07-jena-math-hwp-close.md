# 2026-12-07 Jena Math HWP LaTeX 이식·삽입 후 닫기

- 변경 ID: MDPRO-20261207-JENA-MATH-HWP-CLOSE
- 원본: `C:/CusorApps/md-viewerVscode/md_viewer`; 적용: `C:/CusorApps/Webdav_md/webdav-md`.
- 작성·확인: 2026-12-07. 소스 미커밋, 기존 다수 미커밋 변경을 보존하며 해당 기능만 추가.
- 상태: Viewer 원본 읽기 비교 완료, WebDAV 구현/Chrome 검증/웹 빌드 완료. Viewer 런타임 수정·문서 사본·Tauri frontend/native/설치·운영 배포 미실행.

## 요청과 완료 기준

인식된 수식에 LaTeX/HWP LaTeX 탭, 양 형식 복사, 편집 가능한 HWP 스크립트를 추가한다. 원문 LaTeX와 미리보기·문서 삽입은 LaTeX를 계속 사용한다. HWP 수정본은 원문이 바뀌기 전까지 보존한다. 한글 수식 편집기 스크립트 칸에 붙여넣는 용도이며 HWP 파일 자체를 복사하는 기능은 아니다.

기존 텍스트 가져오기 2개, 수식화 입력 가져오기, 미리보기/수식창·모드·분할, 문서 삽입/교체/이미지 삽입, Dock/전체화면/닫기를 유지한다. 문서 삽입 버튼 위에 **삽입 후 닫기** 체크박스를 추가했다. 기본 체크(이전 삽입 동작 유지), `localStorage.jenaMathCloseAfterInsert`에 저장한다. 해제 시 창을 유지하며 다음 삽입 위치를 이번 삽입 끝으로 갱신한다. 빈 수식/편집 모드 아님은 닫지 않는다. 교체와 이미지 삽입의 기존 동작은 이 옵션 적용 범위에 포함하지 않는다.

## 실제 구현

- `mdpro/js/jena-math-result.js`: Viewer의 독립 결과 모듈을 이식. `bind({getLatex, fallbackCopy})`, `update(latex)` API로 연결한다. 탭 키보드 이동, 원문 변경 시 변환 결과 무효화, revision으로 늦은 비동기 결과 차단, HWP 직접 수정본 보존, clipboard.writeText 및 기존 `fallbackCopyCodeBlockText` 사용. 변환은 추가 AI 요청 없이 동적 import한다.
- `mdpro/rHwp/tex-equation.mjs`: Viewer의 symbols/accents/styled/tableRows/convert/texToHwp 개선만 이식. bar/overline, cases/eqalign/matrix, binomial atop, 그리스·관계·화살표 기호, 글꼴·간격을 처리한다. 표현을 보존할 수 없는 overbrace/underbrace/글꼴·위치 등은 오류를 표시한다. WebDAV의 `protectEquations` 본문은 보존했다. 기존 HWP exporter도 같은 변환기를 사용하므로 실제 파일 생성 회귀를 실행했다. 기존 bundled KaTeX 0.16.9를 재사용하며 새 패키지/네이티브 엔진 설치 없음.
- `mdpro/js/app.js`: `bindImg2MathPopup`에서 결과 모듈과 체크박스 저장을 초기화. `renderImg2MathPreview`가 정리한 LaTeX를 `JenaMathResult.update`에 전달하여 OCR/직접입력/가져오기/수식창 수정/지우기 경로를 함께 연결. `insertImg2MathResult`는 다음 순서로 삽입한다:

```js
editorTextarea.value = raw.slice(0, start) + block + raw.slice(end);
currentMarkdown = editorTextarea.value;
const cursor = start + block.length;
img2MathSelection = { start: cursor, end: cursor };
resetImg2MathEditTarget();
if (document.getElementById('img2math-close-after-insert')?.checked !== false) closeImg2MathPopup();
```

- `mdpro/index.html`, `mdpro/css/style.css`: 기존 textarea ID를 유지하고 accessible tablist/tabpanel·복사·출처 고지·체크박스를 추가. 기존 한 줄 삽입 버튼은 유지하며 체크박스는 별도 행. HWP textarea만 추가 스타일 지정. 탭의 hidden 및 비활성 복사 opacity는 해당 상태에만 적용하며 기존 컨트롤을 숨기지 않는다.
- `mdpro/Apps/PWA/service-worker.js`: 캐시 버전 `20261207-math-hwp-1`, 결과 모듈·변환기 query/무query·기존 KaTeX를 core assets에 추가. index의 app/CSS query에 mathHwp=20261207-1 추가. 변환기 query `20261207-hwp-1`. 공통 MathRender 파서/MathJax/PV/DOCX/PDF 출력 코드 변경 없음(기존 미커밋 변경은 별도).

## 상대 앱 대응표와 이식 순서

| Viewer 원본 | WebDAV 대상 | 차이·상태 |
| --- | --- | --- |
| js/jena-math-result.js | mdpro/js/jena-math-result.js | API 재사용, import query만 WebDAV 버전 |
| rHwp/tex-equation.mjs | mdpro/rHwp/tex-equation.mjs | 변환 함수군 이식, 대상 protectEquations 보존 |
| index.html 결과 작업영역 | mdpro/index.html 결과 작업영역 | 대상의 가져오기/교체/수식창 기능 보존, 별도 체크박스 추가 |
| css/style.css 결과 스타일 | mdpro/css/style.css | 대상 floating/Dock/모바일 규칙 유지 |
| Viewer js/app.js 등 삽입 흐름 | mdpro/js/app.js | Viewer 전체 파일 복사 금지. WebDAV 커서 상태·자동 저장에 연결 |

역방향 적용 시 Viewer의 독립 jena-math-dock/결과 모듈과 실제 삽입 함수, 메뉴·브리지·설정 구조를 먼저 확인하고 체크박스와 성공 시 닫기 조건만 추가한다. 원본에서 이미 동작하는 HWP UI/변환기를 다시 덮어쓰지 않는다. REA skill의 완전한 소스 저장소 예외에 따라 일반 소스 도구로 조사했으며 REA 설치/바이너리 조사/설정 변경 없음. 정적 비교를 원본 실행 검증으로 간주하지 않는다.

## 회귀 예제와 검증

- `node tests/jenaMathHwp.browser.cjs` 통과: 실제 Chrome+bundled KaTeX/MathJax, 분수·제곱근·beta·bar/overline·aligned·pmatrix·cases·binomial·합계, 지연 import 중 지우기 경합, 원문/문서 보존, HWP 직접 수정본/클립보드·fallback, 키보드 탭, 미지원 overbrace 오류, 320/390px, 커서/반복 삽입, 체크 on/off·재열기·새로고침 저장·빈값 보호. 로컬 파일을 browser route로 제공, AI/NAS는 호출하지 않음.
- 증거: `artifacts/jena-math-hwp-20261207/{desktop.png,mobile.png,result.json}`. 수식 입력은 `x=-\frac{3}{4}+\sqrt{a_1^2+\beta}`, HWP에 `{3} over {4}`, sqrt, beta 포함. Markdown에는 HWP 편집본 대신 원문 LaTeX 삽입 확인.
- `node tests/jenaMathPreviewModes.browser.cjs`, `node tests/jenaMathEdit.browser.cjs` 통과: 수식창/수식 동기화/resize/모바일 버튼, hover 편집/중복 수식 교체/행렬/오래된 원문 보호.
- `node tests/hwp-math.browser.cjs` 통과: 11개 수식 HWP/HWPX 생성·native core 재열기·1페이지 SVG 렌더.
- `node tests/rMembersMath.browser.cjs` 통과: 메인/PV 각각 수식 8개·오류 0, 원문·R 코드·일반 문장 보존. 이전 `hwp-math-surfaces.browser.cjs`는 main 16개 표시 후 headless document.write popup의 body 없음으로 PV timeout. 수정하지 않고 production PV HTML을 navigation으로 제공하는 기존 rMembersMath 검사를 사용해 실제 PV 검증 완료. 설치/운영 popup 실행 검증과 구별한다.
- `node --test tests/markdownMathPlaceholders.test.mjs tests/markdownBold.test.mjs` 22개 통과, `node --test tests/hwp-core.test.mjs tests/hwp-export-job.test.mjs tests/mathRenderContract.test.mjs` 10개 통과.
- app.js/결과 모듈/변환기 `node --check`, `git diff --check` 통과. `npm run build` 통과(기존 500KB chunk 권고 경고).
- 실제 공급자 OCR 인식 품질, 설치 한컴 한글 붙여넣기, NAS/운영 배포·설치 PWA 갱신·Viewer 실행은 미검증. Hancom 전체 문법 지원을 주장하지 않는다.

## Tauri 반영 계획

MDPRO-20261207-JENA-MATH-HWP-CLOSE로 대기 목록 연결. Viewer는 HWP 기능이 이미 있으므로 추가 대상은 삽입 후 닫기 옵션과 검증이다. Viewer의 실제 코드·AGENTS·Docs/mdpro-development/TAURI_BUILD.md를 읽고 적용한 뒤에만 index/JS/CSS와 결과 모듈·변환기·KaTeX가 Tauri/dist에 포함됐는지 확인한다. 웹 이식/프런트엔드 준비/네이티브 빌드/설치 검증 모두 이번 작업에서는 실행하지 않았다.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 작업해줘. AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-jena-math-hwp-close.md를 읽고 기존 HWP 수식 변환·직접 수정·복사 기능을 보존하면서 Jena Math의 문서 커서 삽입 위에 삽입 후 닫기 체크박스를 넣어줘. 기본 체크·설정 저장, 해제 시 창 유지·다음 커서 갱신, 실패 시 미닫기를 해당 앱의 삽입 함수에 연결해줘. WebDAV app.js 전체 덮어쓰기 없이 Viewer의 jena-math-dock/결과 모듈·브리지와 교체/이미지 삽입 동작을 유지해줘. 분수·행렬·bar/overline·변환 실패·실제 클립보드·320/390px·반복 삽입·설정 복원과 main/PV 회귀를 검증하고 이식 문서/목록/Tauri 대기를 갱신해줘. Tauri 빌드·설치·배포는 이번 명령에 포함하지 말고 미검증 항목을 분리해서 보고해줘.
```
