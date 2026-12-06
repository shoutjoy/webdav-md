# 2026-12-07 선그래프 점·수치 저장 실패: 목록/인용문 원본 매핑

- 변경 ID: MDPRO-20261207-LINE-METADATA-CONTAINER
- 원본: `C:/CusorApps/Webdav_md/webdav-md`, 대상: `C:/CusorApps/md-viewerVscode/md_viewer`
- 작성·확인: 2026-12-07. 미커밋 로컬 변경.
- 상태: WebDAV 구현·실제 Chrome 조절/적용/새 context 재열기·자동 검사·웹 빌드. Viewer 웹 이식/frontend/native/설치·운영 배포 미실행.
- 선행: [코드 적용 위치·메타데이터](2026-12-07-mermaid-apply-source-metadata.md).
- 최종 동작 명세: [Mermaid 스타일 코드 적용·저장·복원](../MERMAID_STYLE_SOURCE_APPLY.md). 아래 검증 수·관찰은 수정 단계별 기록이며 최신 결과와 제한은 해당 명세의 검증 표를 기준으로 읽는다.

## 요청·실제 재현

사용자 캡처는 이름 있는 line3개, 범례 주석 앞 여러 빈 줄, 점과 숫자가 표시된 미리보기, ‘원본 도표 위치를 안전하게 찾지 못했습니다’ 오류를 보여 준다. 후속 진단에서 localhost:5175의 열린 편집기 DOM을 읽어 BIC 도표와 이름 있는 line3개 도표가 함께 있으며, 후자에는 HTML 주석으로 숨긴 bar3개가 있음을 확인했다. 사용자 문서는 변경·저장·새로고침하지 않았다. 연결된 MDpro 읽기 API는 연결 실패였으며, 전체 실제 문서 저장 성공은 확인하지 않았다.

캡처의 값으로 재현했다: A=[4.2,1.5,3.0], B=[2.1,1.8,3.5], C=[3.8,1.2,2.5]. 일반 fence/빈 줄에 공백/탭은 기존 코드에서도 적용됐고, **blockquote와 4칸 들여쓴 list 안에서는 같은 오류가 재현**됐다. 이전 수정은 root fence의 태그/0~3칸 indent/CRLF를 처리했지만 nested Markdown 구문을 원본 위치에 매핑하지 못했다. 점·수치 생성보다는 그 표시 상태를 원문에 저장하는 단계의 실패다.

## 구현

`mdpro/js/mermaid/appearance-source.js`:

1. 기존 `blocks`의 단순 fence scanner를 `plainBlocks`로 유지하고, 실제 앱의 `marked.lexer`가 있으면 `parsedBlocks`를 사용한다. lexer 미탑재 환경은 기존 scanner로 동작한다.
2. `parsedBlocks`는 변경하지 않은 원문을 기준으로 normalized LF 문자→원래 offset 지도를 만들고, 실제 code/blockquote/list/list_item token tree를 순회한다. quote/list의 자식 text를 정확한 line suffix로 대응시켜 container prefix만 제거하고 데이터는 추측하지 않는다.
3. code token의 실제 fence 범위와 렌더러가 읽은 token.text를 연결한다. 시작/끝 raw offset, 원래 body prefix, raw code를 보관한다. nested quote, ordered list, list 안 quote도 같은 방식으로 처리한다.
4. replace는 body prefix와 원래 LF/CRLF/CR을 복원해 원래 영역만 교체한다. raw `>`/목록 prefix를 native Mermaid에 전달하지 않고, 교체 예정 Markdown을 다시 lex하여 정확한 logical source를 native parse한다. container가 유지되지 않거나 parser가 false이면 쓰지 않는다.
5. 기존 scanner로 매핑되던 blockIndex는 그대로 유지하고 새 container는 별도 음수 범위를 부여한다. 앞에 quote가 있다는 이유로 기존 plain tagged/implicit 기록 번호를 바꾸지 않는다.
6. token/raw 매핑이 달라지면 빈 후보로 끝내어 target이 명확한 오류를 낸다. 비슷한 숫자나 첫 번째 diagram을 임의로 골라 쓰지 않는다. 원문 변경/읽기 전용·중복 peer 검증, inDB 백업, async 후 snapshot 보호와 저장 ACK는 유지한다.

새 라이브러리나 문법은 추가하지 않았다. 화면에 이미 사용하는 Markdown lexer를 재사용한다. source 자산 query와 PWA cache version을 갱신했다. 열린 앱의 이전 script가 교체되려면 새 버전 로드가 필요하다.

## 표시 메타데이터

실제 XY controls에서 세 계열 각각 색, 점 표시, 값 글자 표시, 선 형태를 설정하고 ‘코드에 적용’으로 기존 `%% MDPRO appearance values`의 xy.series에 저장한다. 해당 index/color/dash/points/labels와 원본 sourceKey가 보존된다. 같은 데이터의 새 context에서 점9개·수치9개가 복원되는지 확인한다. 기본 원문 숫자·이름·범례 앞 빈 줄·주변 목록/인용문은 보존한다.

검토용 결과: `artifacts/mermaid-line-metadata-20261207/three-series-with-metadata.md` 및 같은 폴더 PNG. 이것은 캡처 입력을 재구성한 테스트 문서이며 사용자의 실제 열린 문서를 직접 수정한 것은 아니다.

## 검증

- `node --test tests/mermaidContainerSource.test.cjs tests/mermaidSourceLocation.test.cjs tests/mermaidAppearanceSource.test.cjs tests/mermaidStylePersistence.test.mjs tests/mermaidExtensions.test.mjs tests/mermaidAppearanceXY.test.cjs`: **34/34 통과**. 실제 lexer projection, nested/ordered 구문, CRLF/CR 정확한 범위, 동일 도표의 선택 occurrence, 기존 history 번호, 매핑 불일치 차단, 저장 ACK/오류, metadata 왕복을 포함한다.
- `node tests/mermaidLineMetadata.browser.cjs`: 실제 Chrome에서 plain/quote/list/list+quote/CSS 다중 도표/loose task/HTML 주석 다중 도표 7입력. 실제 계열 선택·색/점/숫자/선 형태 controls → Apply 버튼 → metadata1개와 series3개 → 코드보기 확인 → 완전히 새 브라우저 context에서 점9·값9·세 색 복원 통과. CDN은 기존 로컬 Mermaid11.14/marked fixture로 대체했으므로 운영 CDN 검증과 구별한다.
- 기존 `mermaidSourceLocation.browser.cjs`(tagged/untagged/CRLF/indent·새 context)와 `mermaidAppearanceSource.browser.cjs`(중복 선택/undo/기록 복원/DB 실패·수동 편집 보호)도 재실행 통과했다.
- JS 구문/diff 검사 및 `npm run build` 통과(기존 대형 chunk 경고). 실제 NAS 저장/운영 사이트/모바일 실기기/Viewer 설치·Tauri/Word·PDF 실출력은 미검증이다.
- 새로운 parser extension이 token.raw/text를 데이터 변환까지 바꾼 경우는 suffix projection을 거부한다. raw HTML 안의 임의 코드나 닫히지 않은 fence를 추정 수정하는 기능은 아니다.

## 상대 앱 대응과 Tauri

대상 `js/mermaid/appearance-source.js`의 기존 raw source/replace 구조는 앞선 기술문서에서 읽기 비교했으며 이번 lexer projection은 대상에 적용하지 않았다. 대상의 실제 marked 버전/API와 source token 변환, editor undo·파일 저장 브리지를 먼저 확인한다. 전체 파일을 덮어쓰지 않고 blocks/target/replace의 논리적 source와 원래 offset·prefix 경계를 이식한다.

대기 ID: MDPRO-20261207-LINE-METADATA-CONTAINER. 웹 이식/실제 새 환경 검증 후 frontend 포함→대상 `Docs/mdpro-development/TAURI_BUILD.md`의 native 빌드→설치 앱 재열기 검증을 분리한다. 이번 요청에는 대상 수정·빌드가 없다.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 작업해줘. AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-line-points-values-container.md 및 앞선 코드 적용/metadata 문서를 읽고, 실제 marked token tree로 목록·인용문 안 Mermaid의 원래 범위를 안전하게 찾아 스타일을 저장하도록 이식해줘. 숫자·이름·범례·주변 container를 보존하고 parser 검증은 prefix 제거 후 실제 code로 수행해줘. 기존 history 번호/중복·stale·DB 실패 보호를 유지하고 세 line의 점9/값9/색·선 형태가 새 환경에서 복원되는지 검증해줘. 문서/목록/Tauri 대기를 갱신하되 Tauri 빌드·설치·배포는 실행하지 말아줘.
```

## 후속 수정: 여러 항목·CSS fence·HTML 주석

- 실제 vendored Marked에서 체크박스 목록의 synthetic checkbox token은 item.text에 없는 raw를 가진다. loose task list는 첫 paragraph.raw에만 `[x] `가 남는다. 앞선 AST 매핑은 이 차이 때문에 문서 전체 후보를 빈 목록으로 만들었다. checkbox는 자식 offset을 차지하지 않도록 제외하고, loose task의 명시적 paragraph prefix만 복원하여 원래 범위에 projection한다.
- MDComment의 화면용 주석 숨김은 코드 fence 안의 HTML 주석도 제거한다. 따라서 실제 원문 token.text와 렌더 wrapper의 source가 다를 수 있다. target은 기존 stripMarkdownCommentsForView로 만든 동일한 화면 projection을 비교하고, serialize와 history에는 숨긴 bar를 포함한 원문을 보존한다. native 검증에도 화면용 source를 전달한다. 원문 snapshot/중복 occurrence/backup 보호는 유지한다.
- CSS fence 역시 declaration으로 인식하므로 태그를 강제로 바꾸지 않는다. 여러 도표가 있는 경우 선택된 원본 범위만 바꾸며 다른 도표·주변 체크박스 목록은 그대로 남긴다.
- 회귀: CSS fence와 checked/unchecked 및 loose task 목록, 다중 계열·여러 도표·숨긴 bar 원문 보존을 자동 검사에 추가했다. 버전은 appearance-source `20261207-multi-source-2`로 갱신했다.
- 이식 프롬프트 추가: 위 lexer projection 이식 시 Marked의 task/loose checkbox raw/text 차이를 검증하고, 대상 앱의 실제 화면 주석 숨김 함수와 같은 projection으로만 비교하되 숨긴 원본은 metadata 적용·backup에서 보존해줘. CSS fence와 다른 BIC 도표가 앞에 있는 문서의 세 계열 점9/값9 저장·재열기 회귀도 실행해줘.

후속 검증 결과: 36자동 검사, Chrome 7시나리오에서 실제 Apply→세 계열 metadata→점9/값9→새 context 복원 통과. 다른 도표/주변 목록/숨긴 bar 원문 불변 확인. 기존 source/history browser 회귀와 tagged/untagged/CRLF/indent 재열기 회귀 통과. 웹 빌드·JS 구문·diff 검사 통과(기존 chunk 크기 경고). 실제 사용자의 NAS 쓰기·운영 배포는 실행하지 않았다.

## 실제 전체 문서 비교로 확인한 재발 원인과 최종 수정

2026-12-07 후속 요청의 성공한 BIC/실패한 세 계열 도표를 실제 localhost:5175 브라우저 DOM에서 비교했다. `appearance-source.js?v=20261207-multi-source-2`가 로드됐고, 두 도표 모두 화면 source와 HTML 주석을 숨긴 원문이 문자 단위로 같았다. 따라서 이 시점의 실패를 캐시나 계열 수, 단순 HTML 주석 차이로 단정할 수 없었다. 실패 도표 직전에는 빈 `* ` 목록 줄이 있었다.

전체 21,320자 문서 사본을 독립 origin의 정적 검증 앱에서 사용했다. Vite는 소스/기록 파일이 변경될 때 창을 새로고침하므로, 사용자 원본에 쓰지 않는 별도 loopback 정적 서버로 비교했다. 수정 전 매핑 코드를 제공한 비교 서버에서는 실제 Apply가 같은 원본 위치 오류를 냈고 `Markdown token mapping changed` 진단을 관찰했다. 그 오류가 도표 없는 Markdown container의 자식 순회에서 전체 후보를 비우는 경로에 있음을 수정 전후 비교로 확인했다. 특정 문장/토큰의 상세 정체는 보존하지 않았으며 CDN Marked와 vendored fixture를 동일한 엔진으로 단정하지 않는다.

최종 코드는 `hasDiagram`으로 실제 도표 code token을 포함한 quote/list 및 해당 list item만 offset projection한다. 도표와 무관한 paragraph/목록 자식 변환은 다른 도표의 저장 후보를 버리지 않는다. 실제 도표가 포함된 container의 mapping 실패는 계속 전체 교체를 거부하므로, 위치 추정으로 다른 도표를 덮어쓰는 fallback을 추가하지 않았다. 자산 query/cache를 `20261207-scoped-source-3` 기준으로 갱신했다.

실제 전체 문서 사본의 실패했던 세 계열 도표에서 첫 계열의 점/값 글자를 켜고 Apply를 눌러 성공 알림과 metadata 총2개(BIC 기존1 + 대상 신규1)를 확인했다. 대상에는 `sourceKey:cfe8390a-238`, `series:[{index:0,points:true,labels:true}]`가 들어갔다. 메타데이터 추가 구간을 제외한 전체 문서를 원본과 비교하여 완전 일치했고, 숨긴 bar와 위쪽 BIC도 보존됐다. 정적 앱을 다시 열고 저장된 문자열을 재입력하여 점3개와 값 `[4.2,1.5,3.0]` 복원을 확인했다. 원본 NAS 파일에는 Apply/저장을 실행하지 않았다.

회귀 검사에 도표 없는 container의 변형된 자식 token을 무시하는 경우와 실제 도표 container의 잘못된 token에는 여전히 쓰기를 차단하는 경우를 추가했다(해당 두 검사는 lexer extension을 모의한다). 전체 문서 실브라우저 비교 증거와 모의 검사는 구분한다.

상대 앱 재명령 추가: 전체 문서에서 도표 없는 list/quote의 자식 token 변환이 발생해도 다른 Mermaid 원본 후보를 잃지 않도록 도표 포함 여부로 projection 범위를 제한해줘. 실제 도표 container의 모호성은 계속 차단하고, 성공한 단일 계열 도표와 실패한 여러 계열 도표가 함께 있는 실제 문서 사본으로 수정 전 실패/수정 후 적용·재열기·주변 전체 원문 불변을 비교해줘. 사용자 원본을 자동 저장하거나 Tauri를 빌드하지 말고 결과와 제한을 기록해줘.
