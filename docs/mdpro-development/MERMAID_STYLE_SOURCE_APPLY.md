# Mermaid 도표 스타일의 코드 적용·저장·복원 동작

작성일: 2026-12-07 · 대상: WebDAV MDpro · 기준 자산: `appearance-source.js?v=20261207-scoped-source-3`

이 문서는 선그래프의 색·두께·점·수치를 조절한 뒤 **코드에 적용**하는 기능을 설명한다. 구현 변경 이력은 [원본 위치 매핑 수정 기록](changes/2026-12-07-line-points-values-container.md), 전체 렌더링 구조는 [Mermaid 통합 기술문서](../MERMAID_RENDERING_TECHNICAL_GUIDE.md)를 참고한다. 이번 작성은 문서 작업이며 런타임 변경·상대 앱 이식·빌드·배포를 수행하지 않는다.

## 1. 사용자가 보는 세 단계

| 단계 | 실제 동작 | 저장 상태 |
| --- | --- | --- |
| 도표 스타일 조절 | 선택 계열의 색·선 두께·선 형태·점·값 글자를 SVG에 미리 적용 | 미리보기 상태이며 원문 반영과 구분 |
| 코드에 적용 | 선택한 도표의 원본 코드에 appearance 메타데이터를 기록 | 편집기 문서가 변경되고 변경 전 코드가 inDB에 백업됨 |
| 문서 저장 확인 | 연결된 WebDAV·로컬 파일·내부 저장소에 현재 문서 저장을 요청하고 결과 확인 | 저장 위치가 없는 새 문서는 별도 저장/내보내기 필요 |

‘코드에 적용’은 파일 저장까지 시도하지만, 저장 위치가 없는 문서에서도 원문 반영은 가능하다. 성공 알림은 `saved:true`와 `saved:false`를 구분한다. inDB의 변경 전 코드 백업만으로 NAS 파일 저장이 완료됐다고 판단하면 안 된다.

계열 선택은 조절할 대상을 바꾸는 기능이다. A를 조절한 뒤 B를 선택해 조절하면 각각의 설정을 유지하고, 명시적으로 설정한 계열들을 하나의 `xy.series` 배열로 저장한다.

## 2. 코드별 책임

| 파일 | 책임 |
| --- | --- |
| [appearance-xy.js](../../mdpro/js/mermaid/appearance-xy.js) | 계열별 입력 UI, 설정 검증, 점·수치·색상 SVG 반영 |
| [appearance-source.js](../../mdpro/js/mermaid/appearance-source.js) | 원본 범위 계산, 대상 선택, 메타데이터 직렬화, 백업·교체·기록 복원 |
| [appearance-custom.js](../../mdpro/js/mermaid/appearance-custom.js) | 원본 식별용 `sourceKey` 계산 |
| [mermaid_render.js](../../mdpro/js/mermaid/mermaid_render.js) | 도표 wrapper 생성, 원본 속성 보관, 저장된 스타일 읽기·재적용, 코드보기 |
| [mermaid-extensions.js](../../mdpro/js/mermaid/mermaid-extensions.js) | 이름 있는 계열·범례 등의 MDpro 확장 처리와 portable 변환 |
| [app.js](../../mdpro/js/app.js) | `MermaidAppearanceEditor.read/replace/persist`, 편집기 동기화·undo·실제 저장 연결 |
| [md-comment.js](../../mdpro/js/md-comment.js) | 원문은 유지하고 화면에서는 HTML 주석을 숨기는 공통 처리 |

## 3. 원문과 화면용 코드를 분리하는 이유

원본 Markdown에는 fence, 들여쓰기, `>` 인용문 표시, 목록, HTML 주석 등이 있다. 화면에 들어가는 논리적인 Mermaid 코드에는 그 일부가 제거된다.

| 값 | 용도 |
| --- | --- |
| `block.code` | 원래 문서의 정확한 body 문자열. 변경 전 백업·기록 복원에 사용 |
| `block.start/end` | 편집기 원문에서 교체할 문자 범위. fence 자체는 교체 대상 밖 |
| `block.source` | Markdown lexer가 추출한 논리 코드. 목록/인용문 prefix 제거 후의 원본 내용 |
| `renderedSource(block.source)` | 화면과 비교할 코드. 기존 주석 숨김 함수와 개행 정규화 적용 |
| `data-mermaid-original-source` | 렌더 wrapper가 보관하는 전처리 전 코드. 문서 전체 원문과 동일하다는 뜻은 아니며, 화면 준비 단계에서 HTML 주석이 이미 숨겨졌을 수 있음 |
| `data-mermaid-source` | 실제 Mermaid 렌더를 위해 확장 등을 전처리한 코드 |

예를 들어 `<!-- bar ... -->`로 숨긴 막대 코드는 화면 코드에는 없지만 `block.source`에는 남는다. 대상 비교에는 화면과 같은 projection을 사용하고, 직렬화·백업에는 원본을 사용해야 숨긴 코드가 사라지지 않는다.

## 4. 정확한 원본 위치 계산

`blocks()`는 앱에 로드된 `marked.lexer`가 있으면 `parsedBlocks()`를 사용한다. lexer가 없는 환경에서만 기존 `plainBlocks()`를 사용하며, lexer 분석 실패 때 첫 번째 fence를 추측해 고르는 fallback은 없다.

1. LF로 정규화한 문자열을 만들되 각 문자가 원문 LF/CRLF/CR의 어느 위치였는지 offset 지도를 유지한다.
2. 실제 code token에서 fence의 시작/끝과 body 범위를 계산한다. `mermaid` 태그 외에도 Mermaid 선언으로 인식되는 untagged·`css` fence를 찾는다.
3. `hasDiagram()`으로 도표 code token이 포함된 list/blockquote와 해당 list item만 자식 projection을 수행한다. 도표 없는 목록의 자식 변환을 분석할 필요는 없다.
4. 목록·인용문 자식 문자열을 원래 각 줄의 정확한 suffix에 대응시켜 prefix와 raw offset을 보관한다. 데이터 문자를 추측하여 수정하지 않는다.
5. Marked의 checkbox token은 자식 text에 이미 제거된 경우 별도 offset을 차지하지 않는다. loose task list의 첫 paragraph.raw에만 남는 checkbox prefix도 처리한다.
6. 기존 scanner로 식별되던 history index는 유지하고 새 container 도표는 별도 음수 번호를 부여한다.

도표가 실제로 포함된 container에서 raw/text의 대응이 깨지면 후보 계산을 거부한다. 도표 없는 container를 건너뛰는 것과, 위치가 불명확한 도표를 강제로 저장하는 것은 구분한다.

### 선택한 도표를 고르는 규칙

`target(wrapper)`는 현재 `#viewer` 안의 도표인지 확인하고 편집기의 최신 snapshot을 읽는다. 원문 후보의 화면용 source와 선택 wrapper의 source를 비교한다.

- 원본 후보가 하나이면 표시용 복제본이 여러 개 있어도 그 원본을 사용한다.
- 같은 원본 후보가 여러 개이면 같은 source를 가진 화면 peer 수와 순서를 대조하여 선택 occurrence를 찾는다.
- 후보가 없거나 여러 원본의 대응이 모호하면 적용을 거부한다.

도표 제목이나 배열 숫자 일부만으로 대상을 고르지 않는다. BIC 도표와 여러 계열 도표가 한 문서에 있어도 각 원본 범위가 분리된다.

## 5. 코드에 적용의 처리 순서

```mermaid
flowchart TD
    A["편집기 최신 snapshot 읽기"] --> B["선택 도표 원본 범위 식별"]
    B --> C["기존 managed metadata 교체·원문 보존"]
    C --> D["원래 prefix와 개행으로 교체 예정 문서 구성"]
    D --> E["재분석·논리 Mermaid 구문 검증"]
    E --> F["변경 전 raw 코드 inDB 백업"]
    F --> G["문서 key·session·전체 내용·읽기 전용 재확인"]
    G --> H["선택 범위만 교체·undo·재렌더"]
    H --> I["연결된 저장소 persist 결과 확인"]
```

`serialize()`는 기존 managed block을 정리하여 metadata가 중복 쌓이지 않게 한다. XY 도표에서는 보통 metadata와 init이 선언 앞에 들어간다. 사용자가 작성한 기존 설정과 도표 데이터는 보존하며, 손상된 managed marker·허용되지 않은 설정은 오류로 처리한다.

교체 예정 문서를 다시 분석한 뒤 동일한 시작 위치의 논리 코드를 검증하므로 목록의 `>`/indent를 Mermaid 문법으로 잘못 검증하지 않는다. 비동기 파서·백업 작업 중 사용자가 문서를 수정하거나 다른 파일로 전환하면 snapshot 검사에서 교체를 차단한다.

원문이 이미 같은 상태이면 불필요한 교체·백업은 생략해도 `persist()`는 다시 실행한다. 따라서 원문 적용 후 파일 저장만 실패한 경우 재시도가 가능하다.

## 6. 메타데이터와 재열기

실제 전체 문서 사본에서 관찰한 저장 형태는 다음과 같다. 아래 값은 해당 사본의 원본에 묶인 기록이며 다른 코드에 그대로 복사할 예제는 아니다.

```text
%% MDPRO appearance start
%% MDPRO appearance values {"xy":{"version":1,"sourceKey":"cfe8390a-238","series":[{"index":0,"points":true,"labels":true}]}}
%%{init: {"xyChart":{},"themeCSS":""}}%%
%% MDPRO appearance end
```

| 필드 | 의미 |
| --- | --- |
| `version` | XY 메타데이터 schema 버전 |
| `sourceKey` | managed block을 제외한 코드의 식별값. 현재 구현은 문자열 hash와 길이를 사용하며 보안 서명은 아님 |
| `series[].index` | 도표에 작성된 전체 plot 순서의 0부터 시작하는 번호. line/bar 혼합도 이 순서를 따름 |
| `color`, `width`, `dash` | 계열 색상, 두께, 선 형태 |
| `points`, `radius` | 선 데이터 점 표시와 크기 |
| `labels`, `textColor`, `fontSize`, `position`, `x`, `y` | 값 글자 표시와 모양·위치 |

다시 열면 renderer가 `readAppearance()`로 설정을 읽고 native Mermaid SVG를 만든 뒤 `MermaidAppearanceXY.apply()`를 실행한다. sourceKey가 현재 코드와 맞는 계열 설정만 반영한다. 선의 점은 native path의 실제 M/L 좌표와 데이터 개수가 정확히 맞을 때 생성한다. 임의 간격으로 선을 샘플링하지 않으며 호환되지 않는 path에서는 점·수치를 추정하지 않는다.

각 표시 layer는 `[data-mdpro-xy-style-layer]`에 들어간다. 같은 layer를 제거한 뒤 다시 생성하므로 재렌더할 때 점과 숫자가 누적되지 않는다. 데이터 값 문자열은 원래 계열의 token을 사용한다.

MDpro appearance 주석은 다른 Mermaid 환경에서 무시될 수 있다. 그러나 이름 있는 `line "변수 A" [...]`까지 주석만으로 표준 문법이 되는 것은 아니다. 외부 호환에는 `MermaidExtensions`의 기본 문법 변환이 별도로 필요하다. 현재 문서 단위 `portableMarkdown()`은 명시적으로 `mermaid` 태그가 붙은 닫힌 fence를 처리하므로, 앱에서 `css` fence를 인식하는 기능과 외부 내보내기 지원 범위를 동일하게 단정하지 않는다.

## 7. 이번 저장 실패의 원인과 확인 범위

최신 자산을 로드한 실제 문서에서 성공했던 BIC 코드와 실패한 세 계열 코드의 화면 projection은 원문과 문자 단위로 일치했다. 그럼에도 기존 매핑 코드는 도표 없는 Markdown container의 자식 token 대응 오류 때문에 모든 도표 후보를 빈 목록으로 만들었다. 결과적으로 `target()`이 ‘원본 도표 위치를 안전하게 찾지 못했습니다’를 표시했다.

`hasDiagram()`으로 projection 범위를 제한하여 이 경로를 수정했다. 이는 계열 개수의 제한이나 그래프 수치 생성 실패를 고친 것이 아니라, 선택 도표를 원문에 연결하는 단계의 수정이다. 특정 실패 token의 상세 문장은 보존하지 않았으므로 그 문장이나 빈 `*` 줄 자체를 단독 원인으로 단정하지 않는다.

| 검증 | 관찰 결과와 제한 |
| --- | --- |
| 실제 전체 문서 사본 21,320자 | 수정 전 코드에서는 동일 오류, 수정 후 실제 Apply 성공. 기존 BIC와 대상 metadata 각각1개 확인 |
| 실제 사본 원문 비교 | 추가된 managed metadata 부분을 제외하면 전체 문자열 일치. 숨긴 bar·주변 문장·기존 BIC 보존 |
| 실제 사본 재열기 | 설정한 첫 계열의 점3개와 `4.2`, `1.5`, `3.0` 복원. 저장 문자열을 별도 정적 앱에 다시 입력한 검증 |
| Chrome 자동 7시나리오 | plain/quote/list/list+quote/CSS 다중 도표/loose task/숨긴 bar 다중 도표. 세 계열 metadata와 점9·값9를 새 context에서 확인 |
| 자동 검사 38개 | container·중복·개행·메타데이터·저장 ACK·실패 보호 등. lexer extension 차이 두 경우는 모의 검사 |
| 코드 검사·웹 빌드 | 구문·diff 검사와 웹 빌드 통과. 기존 chunk 크기 경고 있음 |
| 미실행 | 실제 사용자 NAS 파일 쓰기, 운영 배포, Viewer 이식·Tauri 빌드·설치 앱 검증 |

실제 앱의 CDN Marked와 테스트용 vendored Marked가 같은 바이트라고 가정하지 않았다. 실문서 비교는 별도의 자동 새로고침 없는 loopback 정적 서버에서 수행했다. Vite 개발 서버는 소스 변경 때 페이지를 새로고침할 수 있으므로 미저장 조절값을 검증용 사본 밖에 두지 않는다.

## 8. 유지보수·상대 앱 이식

재발 시 현재 로드된 자산 버전, 편집기 source와 wrapper source의 최초 불일치, 도표 후보 수, 실제 도표를 포함한 container의 raw/text 대응, 저장 ACK를 순서대로 확인한다. 다시 열라는 오류 문구만으로 캐시 문제를 확정하지 않는다. 단일 도표 예제와 함께 성공·실패 도표가 공존하는 전체 문서 사본을 검증한다.

Viewer에는 웹 원본 매핑과 저장 브리지를 각각 이식해야 한다. 대상의 Markdown lexer·주석 전처리·editor undo·native 파일 저장 API를 확인하고 함수 단위로 적용한다. WebDAV host ACK를 그대로 native 저장 성공으로 대체하지 않는다. 기존 차이·이식 대기는 [변경 문서](changes/2026-12-07-line-points-values-container.md)와 [Tauri 대기 목록](TAURI_BUILD_QUEUE.md)을 따른다.

다른 앱에 다시 명령할 프롬프트:

```text
AGENTS.md와 MERMAID_STYLE_SOURCE_APPLY.md 및 연결된 변경 기록을 읽고 Mermaid 스타일 코드 적용 기능을 이식해줘. 도표가 포함된 list/quote/item만 원본 offset에 projection하고, 실제 도표의 mapping 실패는 계속 차단해줘. 화면용 HTML 주석 숨김 source로 비교하되 숨긴 원문과 기존 metadata·개행·주변 도표는 보존해줘. sourceKey·계열 순서·inDB 백업·undo·비동기 snapshot 보호와 대상 앱 고유의 저장 완료 확인을 연결해줘. BIC와 세 계열 도표가 공존하는 전체 문서 사본에서 수정 전후 Apply·재열기·주변 원문 불변을 검증하고 결과를 기록해줘. Tauri 빌드·설치·배포는 별도 요청 전에는 실행하지 말아줘.
```
