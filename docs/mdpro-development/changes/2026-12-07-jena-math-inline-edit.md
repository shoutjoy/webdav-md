# 2026-12-07 문서 수식 편집·교체·수식화 텍스트 가져오기

- ID: MDPRO-20261207-JENA-MATH-INLINE-EDIT
- 원본: C:/CusorApps/Webdav_md/webdav-md / 대상: C:/CusorApps/md-viewerVscode/md_viewer
- 작성·검증: 2026-12-07, 미커밋. 원본 구현 완료, Viewer 읽기 비교만 수행·미이식. Tauri frontend/native/설치·배포 미실행.

## 요청과 완료 기준

문서 보기의 수식에 hover하면 수식 끝 오른쪽에 편집 버튼을 표시한다. 편집은 원본 LaTeX를 Jena Math 3번에 넣는다. 문서 커서 위치에 삽입 옆에 교체하기를 배치해 가져온 원래 수식만 교체한다. 3번의 선택 텍스트 가져오기 왼쪽에 수식화text가져오기를 추가해 1번 텍스트를 그대로 복사한다. AI 호출은 실행하지 않는다. 기존 1번 선택 가져오기, 3번 선택 가져오기, 이미지 인식/삽입, 전체화면/Dock/별도 수식창을 유지한다.

## 구현 코드와 이유

- `mdpro/js/math_render/math_render.js`: 기존 protectMathSegments 코드/HTML/R 보호 스캐너에서 sourceSegments(start,end,raw,normalized,slot)를 함께 제공한다. 새로운 파서를 만들거나 저장 원문을 수정하지 않는다. `annotateMath` 옵션을 지정한 렌더에만 안전하게 escape한 `span.mdpro-math-source[data-math-source]`를 추가한다. 기본 API/AI 출력은 기존 HTML을 유지한다. renderMarkdown/Sync/Safe의 옵션을 공통 경로로 전달한다.
- `mdpro/js/app.js`의 renderMarkdownSnapshotToHtml이 annotateMath를 요청한다. renderMarkdown의 최신 완료 hook에서 원문 snapshot을 viewer.__mathEditDocument로 연결한다. MathJax 재조판 때 내부 TeX item이 MathML로 바뀌는 경우에도 wrapper의 원본 TeX는 유지된다.
- bindDocumentMathEditing: 문서 #viewer 이벤트 위임. 고정 편집 버튼은 body에 no-print로 생성하며 문서/공유/출력 DOM 안에 삽입하지 않는다. hover/focus에서 수식 오른쪽에 표시, 이동·스크롤 좌표 보정, pointerout 지연 해제, 수식 Enter로 편집. assistive MathML 내부 컨테이너는 제외한다.
- 편집 시 wrapper의 TeX 및 같은 TeX의 문서 내 순번을 원문 scanner 범위와 매핑한다. 중복 수식의 두 번째만 수정할 수 있다. 렌더 snapshot과 현재 원문이 다르면 편집을 거절한다. 확인된 범위만 img2MathEditTarget에 보관하고 교체하기를 활성화한다.
- replaceImg2MathResult: 원문 전체 snapshot 및 대상 범위를 재확인한다. 변경 시 원문을 보존하고 재가져오기 안내. 성공 시 원래 달러/괄호 구분자와 inline/display 종류를 유지해 해당 범위만 교체한다. CM6가 있으면 동일 범위를 dispatch해 undo를 유지하고 textarea/input/currentMarkdown/재렌더/자동저장을 연결한다. 창 닫기·일반 재열기는 대상을 초기화한다.
- importImg2MathSourceText: source-text.value → result.value, 기존 직렬 renderImg2MathPreview 호출.
- `mdpro/index.html`, `mdpro/css/style.css`: 3번 가져오기 2개, 삽입/교체/이미지 3개를 줄바꿈 가능한 배치로 추가. 교체 버튼은 문서 수식을 편집으로 가져온 때 활성화. openImg2MathPopup은 보기에서도 열 수 있다.
- 공통 수식 loader 버전: `20261207-math-edit-1`을 index, UI_PV/editpv, latex_render, math_render_template, AI 답변창, DEFAULT_SCRIPT_URL에 함께 적용. 앱/CSS는 Jena Math 버전 2 및 mathEdit 버전으로 갱신.

## 상대 앱 대응표

| WebDAV | Viewer 대응 | 차이/이식 상태 |
| --- | --- | --- |
| js/app.js importSelectedTextIntoImg2Math | js/app.js 동명 함수 | Viewer 기존 가져오기는 result로 직접 입력. 1번/3번 동작을 별도로 유지해야 함. 읽기 확인·미이식 |
| renderImg2MathPreview / openImg2MathPopup / insertImg2MathResult | js/app.js 동명 함수 | Viewer 독립 구현. 선행 Jena Math 창 기능 이식 상태를 확인 후 편집 target/교체 연결. 미이식 |
| math_render metadata / app 렌더 snapshot | 대상 js/math_render/math_render.js 및 렌더 진입점 | 대상 공통 수식 계약·렌더 snapshot·CM/저장 브리지에 맞춰 별도 적용 필요. 이번 상대 파일 수정 없음 |

전체 app/index 파일을 복사하면 안 된다. 선행 문서: 2026-12-07-jena-math-window.md 및 MATH_RENDER_RULES.md. PV는 공통 렌더 회귀 대상이며 이번 편집 버튼은 메인 문서에만 연결한다. 자동 추정된 legacy 괄호 수식처럼 원문 명시 구분자가 없는 식은 안전한 범위를 확인할 수 없어 편집 실패 안내를 표시한다.

## 검증과 한계

- `node tests/jenaMathEdit.browser.cjs`: 실제 격리 Chrome/로컬 MathJax PASS. 보기에서 hover→3번 가져오기, 같은 inline 수식 2개 중 두 번째만 교체, 행렬 가져오기, 왼쪽 분수 텍스트 전달, block 교체, 문서 변경 후 교체 차단. 증거 `artifacts/jena-math-edit-20261207/{hover,editing}.png`.
- `node tests/tableBold.browser.cjs`: 메인/PV 수식 8개·오류0·원문 보존·R 코드·표 굵게 회귀 PASS. 렌더 원문과 PV 결과 일치.
- `node tests/jenaMathWindow.browser.cjs`: 기존 큰 수식창/Escape/전체화면/Dock/390px 컨트롤 회귀 PASS.
- `node --test tests/markdownMathPlaceholders.test.mjs tests/markdownBold.test.mjs tests/aiJenaUiContract.test.mjs`: 51개 PASS. 신규 source range 검사는 코드 fence/inline code/HTML literal/comment/R member 제외, 달러/괄호/이중 괄호의 원문 offset 보존 및 annotateMath wrapper를 검증한다.
- app.js/math_render.js/UI_PV/editpv.js/ai-chat.js syntax, git diff --check, npm run build 통과. 기존 큰 chunk 경고 존재.
- 외부 통신은 차단한 fixture다. 실제 NAS/AI 공급자·실제 저장/CM6 undo·Word/PDF 출력·설치 앱은 미검증. fixture의 기존 앱 초기화 toast 및 opaque code token 표시는 전체 운영 앱 검증 증거가 아니다. 파싱 계약의 기존 테스트는 최종 모두 통과했다.
- 검사 중 전체 기본 API에 wrapper를 넣으면 기존 HTML 경계 검사 2건이 실패해 annotateMath를 명시 옵션으로 제한했다. 최종 기본 API 회귀는 통과했다. MathJax 내부 item에 의존한 초기 매핑도 재조판 시 MathML로 바뀌어 실패했으며, 최종은 wrapper에 보존한 TeX로 매핑한다.

## Tauri 대기

MDPRO-20261207-JENA-MATH-INLINE-EDIT: Viewer에 웹 이식 후 상대 index/css/app/math_render 및 모든 캐시 loader를 확인한다. 웹 검증 → frontend 준비 → Tauri/dist 파일 확인 → native 빌드 → 설치 앱 hover/교체/저장 회귀가 필요하다. 이번은 대상 이식/빌드 요청이 없어 미실행.

## 재명령 프롬프트

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-jena-math-inline-edit.md, 선행 jena-math-window 문서 및 수식 계약을 읽어줘. 문서 수식 hover 끝 편집→Jena Math 3번 가져오기, 원래 위치 교체하기, 왼쪽 수식화할 텍스트를 3번으로 가져오는 버튼을 대상 구조에 맞게 이식해줘. 기존 Viewer 가져오기 차이, CM/원문/저장 경로를 보존하고 전체 파일을 덮어쓰지 마. 중복 수식의 두 번째만 수정, inline/block/행렬/달러·괄호 구분자, 코드 제외, 변경된 문서 교체 거절, 메인/PV 수식 및 Dock/별도창을 실제 브라우저로 검증해줘. 문서/목록/Tauri 대기를 갱신하고 Tauri 빌드와 배포는 실행하지 마.
```
