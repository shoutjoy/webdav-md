# 2026-12-07 표 내부 숫자 볼드 복구

- 변경 ID: MDPRO-20261207-TABLE-BOLD
- 원본: `C:/CusorApps/Webdav_md/webdav-md` (미커밋). 대상: `C:/CusorApps/md-viewerVscode/md_viewer`.
- 상태: WebDAV 구현·Chrome 메인/PV 검증·웹 빌드 완료. Viewer 읽기 비교만 완료, 웹 이식/웹 검증/frontend 준비/native 빌드/설치 검증 미실행. 배포 미실행.

## 요청과 원인

표 셀의 `**0.92**`, `**0.80**`, `**0.85**`, `**0.25**`가 별표 포함 일반 문자열로 표시됐다. `MathRender.protectStatisticalMarkers()`의 숫자 뒤 유의성 별표 보호 정규식이 소수의 닫는 볼드 별표까지 HTML 엔티티로 바꿨다. Smart Bold 전처리 및 공통 Markdown 렌더러 양쪽에서 발생했다.

## 구현과 처리 순서

- `mdpro/js/math_render/math_render.js`, `protectStatisticalMarkers()`: 짝지어진 이중/삼중 별표 강조를 임시 `MDPRO_STAT_BOLD` 토큰으로 보호 → 기존 셀 전용 별표/숫자 접미사/유의성 범례 보호 → 강조 원문 복원. 표 셀 경계 `|`와 줄바꿈을 넘어서 강조를 짝짓지 않는다. `.42** | .51**` 또는 `*** | 1***`는 기존 통계 표기로 보존한다.
- 핵심 짝 검사: `/(^|[^\\*])(\*{2,3})(?!\*)([^|\n]*?\S)\2(?!\*)/g`. 실제 구현은 위 함수와 회귀 테스트를 기준으로 한다.
- `MarkdownBold.preprocessBold()` 호출 전에 통계 보호가 실행되는 기존 순서와 `MathRender`의 수식·코드 보호 순서는 유지한다. 편집기/저장 원문은 변경하지 않는다. UI/도구/기본값/저장 구조 변경 없음.
- 공통 캐시 버전 `20261207-table-bold-1`: `mdpro/index.html`, `mdpro/js/UI_PV/editpv.js`, `mdpro/AI_App/aiChat/ai-chat-answer-view.html`, `mdpro/js/math_render/latex_render.js`, `mdpro/js/math_render/math_render_template.html` 및 공통 모듈 기본 URL을 동시 갱신. PWA service worker 캐시 버전도 갱신.
- 신규 의존성 없음. 기존 미커밋 app.js/Mermaid/AI Jena 변경은 이번 수정 범위가 아니다. index.html/service-worker.js의 기존 변경은 보존했다.

## 표면과 회귀 검증

- `tests/markdownMathPlaceholders.test.mjs`: 표 숫자/정수/음수/삼중 강조/한글/볼드 p 비교식, 코드와 통계 접미사 공존을 Smart Bold 적용 전후 및 sync/safe/AI 답변 진입점에서 검사.
- `node --test tests/markdownMathPlaceholders.test.mjs tests/markdownBold.test.mjs tests/mathRenderContract.test.mjs tests/docxMermaidExport.test.mjs`: 36/36 통과. 초기 신규 검사에서 삼중 강조의 HTML 태그 중첩 순서를 한 종류로 한정한 assertion이 실패했고, 두 정상 중첩을 허용하도록 검사 수정 후 통과.
- `node tests/tableBold.browser.cjs`: 실제 Chrome에서 프로덕션 앱과 생성된 PV 문서 렌더링 검증. 양쪽 표 6개 강조 모두 computed font-weight 800. 통계 별표·코드·bare R 접근 보존, 실제 번들 MathJax 수식 8개 오류 0, 원문 동일, pageerror 0. 테스트 작성 중 기대값/코드 선택자 오류를 수정 후 통과. CDN 주소는 로컬 번들로 공급했으므로 운영 CDN/사용자 NAS 접속 증거는 아니다.
- 증거: `artifacts/table-bold-20261207/main.png`, `pv.png`, `results.json`.
- 스크린샷 육안 확인: 표 숫자의 볼드와 통계 접미사 보존 확인. 격리 테스트에서 외부 요청을 차단하여 좌측 하단에 별도 앱 초기화 실패 알림이 보인다. 문서 렌더/PV 검사는 통과했지만 앱 전체의 서비스 초기화 성공을 의미하지 않는다.
- `npm run build`: 성공, 기존 청크 크기 경고 있음. 최종 구문 검사 및 `git diff --check` 통과.
- miniPV/별도 공유창/운영 배포/PWA 업데이트 실제 설치 경로는 미검증. 동일 공통 함수를 사용하며 독자 파서는 추가하지 않았다. 인쇄/PDF/DOCX 구현 변경 없음; 실제 인쇄/PDF/Word 검증 미실행.

## 상대 앱 대응과 Tauri

| WebDAV | Viewer 실제 대응 | 차이·적용 상태 |
| --- | --- | --- |
| `mdpro/js/math_render/math_render.js` `protectStatisticalMarkers` | `js/math_render/math_render.js` 동일 함수 | Viewer는 HTML 태그·코드·링크·URL의 `MDPRO_LITERAL` 보호가 추가되어 있다. 그 로직을 보존하고 강조 보호를 결합해야 한다. 미이식 |
| main/PV/AI/latex/template 캐시 | 대상 각 로드 위치 확인 필요 | WebDAV 경로에서 mdpro만 제거해 일괄 덮어쓰기 금지 |

대상에는 기존 통계 보호 정규식이 존재한다. 전체 파일 복사 없이 해당 함수에 한정해 이식하고 상대 앱의 수식 계약 M-01~M-13, 링크·HTML 보호와 초기화 차이를 보존한다. 이식 후 공통 자산과 캐시를 웹 검증하고 `Docs/mdpro-development/TAURI_BUILD.md`에 따라 빌드에 포함해야 한다. 이번 요청은 WebDAV 수정이므로 대상 런타임이나 Tauri는 수정·빌드하지 않았다. 대기 항목: MDPRO-20261207-TABLE-BOLD.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 작업해줘. AGENTS.md, Docs/mdpro-development/README.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-table-bold.md 및 수식 렌더링 계약을 읽어줘. MathRender.protectStatisticalMarkers에서 **0.92** 등의 닫는 별표를 유의성 접미사로 처리하지 않도록 짝지어진 강조를 먼저 보호해줘. 기존 HTML/URL/링크/코드 보호를 보존하고 전체 파일을 덮어쓰지 마. **0.92**, **0.80**, **0.85**, **0.25**, **1**, ***-2.3***와 .42**, ***, 1***, 코드, 수식 계약 사례를 메인/PV와 AI 진입점에서 검증해줘. 캐시 로드 위치와 개발 문서/목록/Tauri 대기 상태를 갱신해줘. 이번 명령에는 Tauri 빌드·배포는 포함하지 말고 실제 검증 범위를 구분해줘.
```
