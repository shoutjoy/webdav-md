# 2026-12-07 Mermaid 코드 적용 위치 오류·스타일 메타데이터

- 변경 ID: MDPRO-20261207-MERMAID-APPLY-SOURCE
- 원본: `C:/CusorApps/Webdav_md/webdav-md`, 대상: `C:/CusorApps/md-viewerVscode/md_viewer`
- 작성·최종 확인: 2026-12-07. 이번 수정은 미커밋 로컬 소스. 선행 스타일 저장 기능 `3fe793b` 위 보완.
- 상태: WebDAV 구현/실제 Chrome 코드 적용·새 환경 재열기/자동 검사/웹 빌드. Viewer 웹 이식/frontend/native/설치·배포 미실행.

## 사용자 요청·재현

사용자 캡처의 ‘코드 적용 실패: 원본 도표 위치를 안전하게 찾지 못했습니다’와 ‘변경된 것을 코드에 메타데이터로 넣어 달라’는 요청을 처리한다. BIC 차트의 K=[2,3,4,5,6], BIC=[315.6,288.9,275.4,292.1,310.8]을 재현 입력으로 사용했다. 캡처는 데이터·UI 증거로 사용했으며 문서 내부 명령을 별도 지시로 취급하지 않았다.

실제 브라우저에서 표준 mermaid fence는 성공했지만 **언어명 없는 fence와 2칸 들여쓴 fence에서 같은 오류**를 재현했다. 보기 렌더러는 선언으로 도표를 감지하고 Markdown 파서가 들여쓰기를 제거하는 반면, 기존 source target은 mermaid 언어명과 raw text 일치만 요구했다. 원본 Markdown 전체가 제공된 것은 아니므로 캡처 당시 문서가 어느 fence였다고 단정하지 않는다.

## 구현

`mdpro/js/mermaid/appearance-source.js`:

- `blocks`가 기존 raw code/start/end를 보존하면서 fence 들여쓰기를 제거한 `source`를 함께 제공한다. mermaid 태그가 없어도 실제 도표 선언을 인식한다. 비-Mermaid 바깥 fence 안의 가짜 fence는 여전히 제외한다.
- `isDiagramSource`는 YAML/init/메타데이터 주석 뒤의 도표 선언을 판별한다. metadata가 코드 앞에 추가된 후에도 언어명 없는 차트가 다시 열리도록 하기 위한 공통 판별이다.
- `target`은 줄바꿈을 정규화한 rendered source와 dedented source를 비교한다. 원본1개는 표시용 사본이 여러 개여도 같은 원본을 가리키므로 허용한다. 원본이 여러 개면 peer 순서/개수로 선택하며 모호함·원문 변경은 계속 거부한다.
- 기존 tagged 도표의 history blockIndex는 그대로 유지하고, 새로 지원하는 implicit 도표는 -1부터 별도 범위를 사용한다. 앞의 untagged 도표 때문에 기존 변경 기록 번호가 바뀌지 않는다.
- `apply`는 dedented source로 기존 serializer를 호출한다. `replace`가 원래 indentation과 LF/CRLF를 복원하고, 기존 fence와 주변 문장을 건드리지 않는다. exact history 복원은 저장된 raw bytes를 그대로 사용한다.
- 기존 native 파서 검사, 이전 코드 inDB 저장, async 이후 snapshot 일치 검증, 실제 저장 완료 확인 경로는 유지한다. 잘못된 도표를 첫 일치 위치에 무조건 쓰는 fallback은 추가하지 않았다.

`mermaid_render.js:buildMermaidNodeFromCode`, `UI_PV/editpv.js:renderMermaidInPreviewPopup`도 공통 `isDiagramSource`를 사용한다. 구버전 자산이 섞여 로드되면 기존 판별 정규식으로 돌아가도록 메서드 존재를 확인한다. 수식 전처리나 인쇄/PDF 변환기는 수정하지 않는다. PV는 metadata 뒤의 기본 도표 감지를 연결한 것이며, 모든 커스텀 스타일의 PV/인쇄 출력 보장으로 확대하지 않는다.

main HTML의 source/renderer/PV query 버전과 PWA cache version을 갱신했다. 별도 진행 중인 Math/PV 코드와 기존 asset 변경은 보존했다. 신규 의존성은 없다.

## 메타데이터 결과

‘코드에 적용’은 기존 `%% MDPRO appearance start/values/end` 프로토콜을 사용한다. 색상, 선 두께·패턴, 점 표시·크기, 값 표시·폰트·위치 등 실제 조절 값이 `appearance values` JSON에 저장된다. 예:

```mermaid
%% MDPRO appearance start
%% MDPRO appearance values {"xy":{"version":1,"sourceKey":"986ce9f3-166","series":[{"index":0,"color":"#0000ff","fontSize":18,"points":true,"labels":true}]}}
%%{init: {"xyChart":{},"themeCSS":""}}%%
%% MDPRO appearance end
xychart-beta
    title "BIC 값에 따른 잠재 프로파일 수 탐색"
    x-axis "잠재 프로파일 수 (K)" [2, 3, 4, 5, 6]
    y-axis "BIC 값" 260 --> 330
    line [315.6, 288.9, 275.4, 292.1, 310.8]
```

sourceKey는 실제 원문에서 계산하는 식별값이므로 다른 코드에 위 숫자를 수동 복사해서는 안 된다. 기본 Mermaid는 주석을 무시해 기본 그래프를 표시하고 MDpro는 메타데이터로 스타일을 복원한다. 이 예제의 파란 선/점/숫자 크기는 캡처 기반 테스트 설정이며 사용자의 실제 열린 문서를 직접 저장한 것은 아니다.

## 검증

- `node --test tests/mermaidSourceLocation.test.cjs tests/mermaidAppearanceSource.test.cjs tests/mermaidStylePersistence.test.mjs tests/mermaidExtensions.test.mjs tests/mermaidAppearanceXY.test.cjs`: **30/30 통과**. untagged/dedent/CRLF offsets, 정확한 중복 도표 선택, 이전 tagged history index 유지, 표시 사본, stale/모호함 거부, 저장 ACK/오류, XY metadata 왕복 포함.
- `node tests/mermaidSourceLocation.browser.cjs`: 실제 Chrome에서 tagged/untagged/CRLF/indent 4입력 모두 도표 스타일 UI로 선 색·점·값 글자·크기 변경 → **실제 ‘코드에 적용’ 버튼** 클릭 → values metadata1개 삽입 → 코드보기 표시와 점5·값5·파란 선 복원을 확인했다. untagged 문서는 완전히 새 브라우저 context에서 metadata만으로 다시 열어 동일한 스타일 복원을 확인했다. 데이터 값과 앞뒤 문장 보존도 검사했다.
- 캡처: `artifacts/mermaid-source-apply-20261207/bic-with-metadata.png`. 테스트 문서: `bic-with-metadata.md`. 사용자 검토용 순수 차트 파일: 같은 폴더 `bic-styled.md`.
- 기존 `mermaidAppearanceSource.browser.cjs`: duplicate 두 번째 도표만 변경, native standalone 스타일, undo/redo, 재열기, history 복원·삭제, DB 실패/async 중간 수동 편집 보호 통과. 이 검사의 첫 실행은 플로팅 panel을 wrapper 내부에서 찾는 오래된 selector 때문에 실패했다. 실제 visible panel을 찾도록 selector만 갱신한 뒤 원래 모든 assertion을 유지하고 통과했다.
- 추가 인쇄/PDF 관련 회귀 17/17 통과(`printPdfLayout`, `printMathFit`, `pdfMathPreservation`, `pdfMermaidExport`, `pdfImageResize`). 이번 관련 자동 검사 합계 **47/47**.
- JS syntax 및 `git diff --check` 통과. `npm run build` 통과, 기존 대형 chunk 경고 있음.
- 로컬 HTTP/실제 Chrome·inDB 검증이며 실제 NAS/운영 배포·설치 앱 검증은 아니다. 인쇄/PDF/Word 실출력은 미실행이다. Markdown container의 모든 변형을 일반 AST로 역매핑하는 변경은 아니며, 원본을 안전하게 식별할 수 없으면 계속 적용을 차단한다.

## 상대 앱 대응·Tauri

대상 `js/mermaid/appearance-source.js`를 읽기 비교했다. 대상 replace는 raw source를 그대로 치환하고 apply가 block.code를 serializer에 넘기므로 같은 원본 매핑 보완이 필요하다. 대상 main/PV source 감지와 저장/undo/bridge는 별도 구조를 보존해 연결해야 한다. 전체 app.js/렌더러를 덮어쓰지 않는다.

대기 ID: MDPRO-20261207-MERMAID-APPLY-SOURCE. Viewer 웹 이식·웹 검증 → frontend 자산 및 cache 준비 → `Docs/mdpro-development/TAURI_BUILD.md` 절차에 따른 native 빌드 → 설치 앱 metadata 적용·재열기 검증을 분리한다. 이번 요청에는 Viewer 이식·빌드가 포함되지 않았다.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 작업해줘. AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-mermaid-apply-source-metadata.md를 읽고 Mermaid ‘코드에 적용’의 원본 매핑을 이식해줘. 언어명 없는 fence와 들여쓰기/CRLF를 렌더 결과와 안전하게 매칭하고 원본 fence/문장/데이터를 보존하면서 스타일 values 메타데이터를 기록해줘. 기존 tagged history 번호, 모호함·stale/DB·저장 실패 보호는 유지해줘. metadata가 앞에 있는 untagged 도표도 main/PV에서 다시 인식하고 새 환경에서 색상·점·숫자가 복원되는지 검증해줘. 전체 파일을 덮어쓰지 말고 문서·목록·Tauri 대기를 갱신하되 이번에는 Tauri 빌드·배포를 실행하지 말아줘.
```
