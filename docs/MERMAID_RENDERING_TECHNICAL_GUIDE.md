# Mermaid 렌더링·편집·메타데이터 통합 기술명세

문서 ID: `MDPRO-MERMAID-RENDERING-TECH-01`  
개정: 1.0 / 작성·소스 확인: 2026-12-07  
원본 저장소: `C:/CusorApps/Webdav_md/webdav-md`  
상대 앱: `C:/CusorApps/md-viewerVscode/md_viewer`

## 1. 목적·범위·읽는 방법

2026-11-25부터 2026-12-07까지 진행한 Mermaid 렌더 후 편집, XY 차트 확장, 메타데이터 저장·복원, 공식 문법 기반 AI 생성 검증, 코드 적용 오류 수정을 하나의 최종 구조로 정리한다. 이전 이미지 내보내기 변경도 연결한다. 모든 과거 Mermaid 작업을 전수 감사한 문서는 아니다.

이번 작업은 **현재 소스와 기존 변경 기록을 확인한 문서 작성**이다. 런타임 수정, 새 기능 이식, 웹/Tauri 빌드, 설치, 운영 배포 및 실제 공급자 호출은 실행하지 않았다. 아래 테스트 결과는 개별 변경 당시의 증거이며 이번 문서 작성에서 전체 검사를 재실행한 결과가 아니다.

읽기 기준 HEAD는 `9501253`이다. 읽기 당시 작업 트리에 별도 수식·이미지 작업이 진행 중이므로 HEAD가 모든 디스크 파일의 동일성을 보증하지 않는다. 구현 식별에는 아래 파일·함수명과 개별 변경 문서를 함께 사용한다.

| 독자·목적 | 우선 읽을 부분 |
| --- | --- |
| 동작과 사용 코드 이해 | 2·3·5·6절 |
| 스타일 조절/저장 오류 수정 | 4·6·7·11절 |
| AI Jena/JENA ME 생성 오류 수정 | 8절 |
| SVG/PNG/DOCX/PDF 연결 | 9절과 별도 이미지 변환 가이드 |
| MDproViewer 이식 | 10·12절과 개별 변경 문서의 재명령 프롬프트 |

기존 문서는 보존한다. [2026-11-25 렌더 후 편집 통합 이식 명세](mdpro-development/MERMAID_POST_RENDER_EDITOR_PORTING.md)는 당시 편집 도구의 상세 계약이고, 이 문서는 그 이후 XY·AI·저장·원본 위치 수정을 포함한다. 이미지 출력의 세부 규칙은 [이미지 변환 기술 가이드](MERMAID_IMAGE_EXPORT_TECHNICAL_GUIDE.md), 수식/인쇄는 [수식 계약](MATH_RENDER_RULES.md)과 [인쇄·PDF 계약](PRINT_PDF_RULES.md)을 따른다.

## 2. 주요 변경사항과 이전/이후 동작

| 영역 | 이전 문제·제약 | 현재 구현·변경 이유 | 상세 기록 |
| --- | --- | --- | --- |
| 렌더 후 스타일 편집 | 원문 편집 없이 조절하기 어려움 | 글자·연결선·도형·배치 조절, 같은 패널의 플로팅/Dock/부착, 명시적 원문 적용 | [보기 스타일](mdpro-development/changes/2026-11-25-mermaid-view-appearance-port.md) |
| 도표별 조절 | flowchart 선택자와 config에 치우침 | Quadrant/XY/Mindmap/Kanban/Journey/Sequence 등 유형별 config와 SVG 후처리 분리 | [유형별 조절](mdpro-development/changes/2026-11-25-mermaid-diagram-type-controls.md) |
| 커스텀 도구·내용 | 선택 속성이나 메모를 직접 추가하기 어려움 | 다중 선택, 사용자 도구 생성, 값 라벨·메모 레이어; 초기 자동 선택 제거 | [커스텀 명세](mdpro-development/MERMAID_POST_RENDER_EDITOR_PORTING.md) |
| 구버전 문법과 확장 | named line/legend를 엔진에 그대로 전달하면 오류 | 기본 문법과 %% 확장 메타데이터 분리, 외부에서는 기본 차트 유지 | [호환 확장](mdpro-development/changes/2026-12-07-mermaid-portable-extensions.md) |
| 복합 XY 차트 | 같은 카테고리에 막대가 겹치고 선이 가려짐 | 선택적 그룹 막대, 선을 위에 그림, 같은 변수의 선/막대 범례·강조 연결 | [복합 차트](mdpro-development/changes/2026-12-07-mermaid-xy-combo-jena-skill.md) |
| 선의 점·숫자 | 원형 점 옵션 부재, native 다중 막대 숫자 오류 | 실제 native 좌표로 점 생성, 각 막대의 자기 데이터로 숫자 연결 보완 | [복합 차트](mdpro-development/changes/2026-12-07-mermaid-xy-combo-jena-skill.md) |
| XY 개별 스타일 | 도형 전체 조절만으로는 계열 표현이 제한됨 | 계열/개별 막대색, 선 패턴·두께, 점·값 글자·위치 metadata | [XY 스타일](mdpro-development/changes/2026-12-07-xy-plot-style.md) |
| 즉시 조작·결과 알림 | 값 이동 중 포커스 상실·완료/실패 구분 부족 | x/y 입력 중 즉시 SVG 반영, 계열 초기화, 비모달 결과 알림 | [즉시 이동·알림](mdpro-development/changes/2026-12-07-xy-live-offset-action-feedback.md) |
| 코드 확인 | 렌더 결과와 실제 저장 코드를 비교하기 어려움 | 도구막대 코드보기/접기, 원문 텍스트 표시, 코드 패널의 재렌더 방지 | [코드보기](mdpro-development/changes/2026-12-07-mermaid-code-view.md) |
| 다른 환경 재열기 | portable 변환 후 sourceKey 불일치로 스타일 무시 | 동등한 변환만 식별값 재연결, 문서 저장 ACK 대기·실패 재시도 | [스타일 지속성](mdpro-development/changes/2026-12-07-mermaid-style-persistence.md) |
| 원본 위치 찾기 | 보기에는 보이지만 코드 적용은 원본을 찾지 못함 | untagged/indent/CRLF 대응, 원문 범위 보존, metadata 후 재인식 | [코드 적용 수정](mdpro-development/changes/2026-12-07-mermaid-apply-source-metadata.md) |
| AI 생성·검증 | 자체 규칙만 참고하거나 잘못된 초안을 반영 | 공식 11.14 문법+MDpro 규칙 제공, 실제 parse, 최대1회 교정, 실패 미반영 | [공식 문법 검증](mdpro-development/changes/2026-12-07-mermaid-official-grammar-validation.md) |
| AI Jena 명령 | JENA ME 기술을 일반 채팅에서 활용하기 어려움 | @mermaid 및 일반 Mermaid 생성 요청이 공통 문서/검증 경로 사용 | [명령 연결](mdpro-development/changes/2026-12-07-ai-jena-mermaid-mention.md) |
| 이미지 다운로드 | 화면 배율·HTML 라벨·출력 경로 차이 | SVG/PNG 공통 변환, DN 직접 다운로드, ME와 이미지 삽입 연계 | [이미지 다운로드](mdpro-development/changes/2026-11-08-mermaid-image-download.md) |

이 표의 ‘현재 구현’은 해당 코드가 존재한다는 뜻이다. 모든 뷰어·출력·설치 환경에서 같은 기능이 검증됐다는 뜻은 아니다. 10절의 적용 범위를 함께 확인한다.

## 3. 엔진·렌더 큐·원문 보존

### 3.1 엔진과 버전 기준

`mermaid_render.js`는 jsDelivr/unpkg의 **11.14.0**을 우선 로드하고, 실패 시 두 CDN의 `@11` 경로를 사용한다. 따라서 공식 참조 자료의 기준은 11.14.0이지만 fallback까지 동일한 패치 버전으로 고정됐다고 단정하면 안 된다. 새 문법은 실제 로드 엔진에서도 검사해야 한다.

공식 문법 스냅샷은 태그 `mermaid@11.14.0`, 커밋 `2b9d054d622101a727b03c5d47a15f3bd98125fa`에 고정했다. 최신 온라인 문서가 이 엔진에서 실행 가능한 문법과 항상 같은 것은 아니다.

### 3.2 주 렌더 순서

```mermaid
flowchart TD
    MD["Markdown 코드 블록"] --> Detect["태그 또는 실제 도표 선언 판별"]
    Detect --> Keep["원문과 렌더 소스를 각각 보관"]
    Keep --> Prep["MDpro 확장·라벨·Sankey 전처리"]
    Prep --> Queue["직렬 렌더 큐와 글꼴 준비"]
    Queue --> Native["Mermaid native SVG 생성 또는 기본 캐시 재사용"]
    Native --> Ext["호환 범례·점·숫자·그룹 처리"]
    Ext --> Style["전체·커스텀·XY 스타일 복원"]
    Style --> UI["보기·코드보기·내보내기"]
```

실제 진입점은 [mermaid_render.js](../mdpro/js/mermaid/mermaid_render.js)의 `MermaidTRT.renderIn`, 내부 `renderMermaidIn`, `buildMermaidNodeFromCode`다. 위 도식은 논리적 단계이며 캐시/테마/초기 렌더에 따라 후처리 함수가 반복 호출될 수 있다. 멱등성과 레이어 중복 방지가 필요하다.

- `enqueueMermaidWork`는 전역 Mermaid 설정 변경과 렌더를 직렬화한다. 도표별 테마/config가 다른 작업에 섞이지 않도록 한다.
- 동일 root의 요청은 `pendingMermaidRenders`로 앞선 렌더를 기다린다. export 준비도 진행 중 렌더와 경합하지 않게 한다.
- source+theme 기반 SVG 캐시는 최대40개다. 사용자 appearance가 있는 재렌더는 기본 원문 캐시에 스타일을 혼합하지 않는다.
- 캐시 재사용 시 SVG ID와 참조를 새 prefix로 바꾸어 같은 도표가 여러 개 있을 때 충돌을 줄인다.
- 테마 변경 실패 시 이전 SVG·appearance·테마를 복구한다. source에 저장하지 않은 조절 상태는 편집 원문과 분리한다.
- Sankey 한글 alias/복원과 Mermaid 라벨 sanitizer는 공통 전처리를 유지한다. XY만 개선하면서 다른 언어 전처리를 제거하면 안 된다.

### 3.3 원문·렌더 소스·미리보기 상태

| 위치 | 의미 | 사용 시 주의 |
| --- | --- | --- |
| `data-mermaid-original-source` | 코드 블록에서 읽은 원래 Mermaid 코드 | 코드보기, 원본 위치 매핑, 스타일 복원 기준 |
| `data-mermaid-source` | 전처리된 렌더 소스 | alias/native init 등 렌더용 변환이 포함될 수 있음 |
| `wrapper.__mdvMermaidAppearance` | 현재 도표의 조절 상태 | 아직 코드에 적용하지 않은 값일 수 있음 |
| 편집기 Markdown | 실제 편집·저장 대상 원문 | 명시적 적용/ME 교체/사용자 편집 없이 덮어쓰지 않음 |
| 저장 metadata | 코드 안의 표시 설정 | 데이터/원문 식별이 맞을 때만 복원 |

렌더 소스나 SVG를 원본 Markdown과 동일하게 취급하면 안 된다. 원문 식별은 화면의 SVG 순번만으로 결정하지 않는다.

## 4. 렌더 후 편집 도구와 모듈 경계

| 모듈 | 책임 |
| --- | --- |
| [appearance-panel.js](../mdpro/js/mermaid/appearance-panel.js) | 비모달 플로팅·Dock·도표 부착, 창 위치/크기, 같은 입력 DOM 유지 |
| [appearance-types.js](../mdpro/js/mermaid/appearance-types.js) | 도표 종류 판별, 유형별 native config/CSS/SVG 후처리 |
| [appearance-custom.js](../mdpro/js/mermaid/appearance-custom.js) | SVG 대상 선택·다중 선택, 사용자 도구·개별 규칙, sourceKey |
| [appearance-custom2.js](../mdpro/js/mermaid/appearance-custom2.js) | 선택한 막대 값·숫자 서식과 추가 내용 설정 연결 |
| [appearance-content.js](../mdpro/js/mermaid/appearance-content.js) | 사용자 추가 텍스트/메모 등의 SVG 레이어 |
| [appearance-xy.js](../mdpro/js/mermaid/appearance-xy.js) | line/bar 계열·개별 막대색·점·값 글자·위치와 스타일 |
| [appearance-source.js](../mdpro/js/mermaid/appearance-source.js) | metadata 직렬화·원본 매핑·변경 전 백업·명시 적용·기록 복원 |
| [mermaid-extensions.js](../mdpro/js/mermaid/mermaid-extensions.js) | 기본 문법과 호환 확장 분리, portable 코드, 공통 XY 보강 |

고정형 도구막대에는 줌·맞춤·스타일·SVG/PNG/DN·개별 테마·코드보기가 있다. 인터랙티브 모드의 기존 이동/복사/크기 조절은 별도 계약으로 보존한다. 스타일 패널은 처음 열 때 플로팅이며, 명시적으로 선택하기 전 SVG 개체를 자동 선택하지 않는다.

공통 스타일은 글자/선/화살표/도형/배치, 유형별 설정은 해당 차트의 실제 구조에 적용한다. 예를 들어 Journey 눈과 얼굴을 일반 점 크기 조절 대상으로 취급하지 않고 GitGraph의 commit 점만 대상으로 구분한다. 범위·색상·폰트 검증의 실제 기준은 각 모듈의 `ranges`/`clean` 함수다. UI 숫자 표시만 바꾸고 저장 검증과 다른 범위를 허용하면 안 된다.

XY의 개별 `points` 설정은 전체 `%% points`보다 우선한다. 개별 `labels`가 지정되면 해당 계열의 native 값 텍스트와 조정 레이어를 구분해 표시한다. 커스터마이즈2와 XY 값 글자는 별도 도구이므로 동시에 켜면 숫자가 중복될 수 있다. 추가 메모를 넣는 기능과 native 노드/연결을 새로 만드는 기능도 구분한다.

## 5. 기본 Mermaid와 MDpro 확장

### 5.1 기능 분류

| 기능 | 기본 Mermaid | 앱 기준 처리 |
| --- | --- | --- |
| 여러 line/bar 및 복합 XY | 지원 | 원본 배열을 유지하고 필요한 SVG 보강만 적용 |
| 막대 값 표시·막대 밖 값 | 11.14+ showDataLabel/showDataLabelOutsideBar | native 설정 사용; 11.14 다중 계열 숫자 연결 오류 보완 |
| named series/자동 범례 | 11.17+ | 11.14 기준 이름을 주석으로 옮김 |
| line 점별 텍스트 | 11.16+ | 현재 기준 엔진에 새 inline 문법을 그대로 생성하지 않음 |
| 선의 원형 점 | 조사한 11.14 renderer/스키마에 옵션 없음 | MDpro %% points 또는 XY metadata |
| 나란한 그룹 막대 | 기본은 같은 카테고리 위치에 겹침 | MDpro %% bars grouped |
| 범례의 클릭/키보드 강조 | MDpro 확장 | 같은 이름의 선/막대/점/숫자를 함께 강조·흐리게 표시 |
| 전체/개별 SVG 편집 | 일부 native style/config + 앱 전용 상태 | 표준 문법과 MDpro metadata를 함께 사용 |

외부 앱이 XY 문법 자체를 지원해야 기본 차트라도 표시된다. ‘주석 기반 호환’이 Mermaid 미지원 앱에 렌더 기능을 설치해 주는 것은 아니다.

### 5.2 실행 가능한 복합 차트 예제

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

같은 순서의 line3/bar3에 이름3이면 같은 변수로 짝지어 범례3개를 만든다. 서로 다른 계열 수에 이름을 무조건 순환 적용하지 않는다. native geometry를 기준으로 그룹 폭을 나누고, 선을 막대 위에 그려 가려지는 문제를 줄인다. 숫자나 카테고리 값은 바꾸지 않는다.

### 5.3 prepare와 portable의 차이

`MermaidExtensions.prepare(source)`의 `portable`은 기본 문법과 `%% mdpro-extension` 주석이다. `source`는 앱이 렌더할 소스로, 예를 들어 bar-labels 옵션을 native init으로 연결하는 설정을 추가할 수 있다. 두 값을 구분하지 않으면 렌더 전용 설정이 외부 파일로 섞이거나 중복될 수 있다.

| 별칭 주석 | 정규화 metadata feature | 역할 |
| --- | --- | --- |
| `%% legend [...]` | `xy-legend` | labels/interactive, 이름과 강조 연결 |
| `%% points true` 또는 `%% points {"radius":5}` | `xy-points` | native M/L 좌표에 원형 점 |
| `%% bars grouped` | `xy-bars` | grouped/overlay 배치 |
| `%% bar-labels true` | `xy-bar-labels` | 앱 안에서 native 값 표시를 켜고 계열 연결 교정 |

현재 버전1만 인식한다. 알 수 없는 버전/feature나 잘못된 선택적 metadata는 실행하지 않고 일반 주석으로 보존한다. 기본 문법의 오류 줄을 무작정 지워 정상처럼 보이게 만들지는 않는다.

11.14 native 다중 막대 숫자가 첫 plot의 값을 사용하는 문제를 로컬 엔진에서 확인했다. 호환 출력에서는 bar-labels를 주석으로 남겨 외부 구버전에는 기본 차트를 제공한다. 사용자가 직접 넣은 native YAML 설정은 보존하므로 외부 엔진의 숫자 오류까지 수정하지는 못한다.

## 6. 스타일 메타데이터·원문 식별·저장

### 6.1 서로 다른 두 종류의 metadata

- `%% mdpro-extension {...}`: 원형 점/범례/그룹 막대 같은 **호환 기능** 선언.
- `%% MDPRO appearance values {...}`: 전체 글자/선/도형, xy/custom/custom2 등 **편집한 표시 상태** 저장.

둘을 동일한 데이터 형식으로 합치지 않는다. 서로 다른 모듈이 읽고, appearance의 sourceKey는 원래 데이터와 연결된 설정인지 검사하는 식별값이다. 암호학적 서명이나 권한 검사 값은 아니다.

아래 예제는 새 브라우저 환경에서 점5·값5·파란 선을 복원한 BIC 샘플이다. 원본 데이터가 달라지면 sourceKey를 수동 재사용하지 말고 앱에서 다시 적용해야 한다.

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

주요 appearance 필드는 공통 글자/선/도형 값과 `xy`, `custom`, `custom2`다. xy에는 version/sourceKey/series가 있고 각 계열에는 index, color/border/width/dash, points/radius, labels/textColor/fontSize/position/x/y, 개별 bars 색상 등이 들어갈 수 있다. 검증되지 않은 속성·실행 코드는 저장하지 않는다. JSON의 `%`를 안전하게 이스케이프하여 Mermaid 주석 경계를 깨지 않게 한다.

### 6.2 코드에 적용의 실제 순서

상세 동작·데이터 흐름·오류 진단·실문서 검증 범위는 [스타일 코드 적용·저장·복원 기술문서](mdpro-development/MERMAID_STYLE_SOURCE_APPLY.md)를 참고한다.

```mermaid
flowchart TD
    Preview["미리보기 조절 상태"] --> Locate["정확한 원본 블록 식별"]
    Locate --> Serialize["표준 코드와 appearance metadata 생성"]
    Serialize --> Parse["공통 전처리 후 native parse"]
    Parse --> Backup["변경 전 raw 코드 inDB 저장"]
    Backup --> Guard["문서 key·session·내용·읽기 전용 재확인"]
    Guard --> Replace["원래 범위만 교체·undo 연결"]
    Replace --> Persist["문서 저장 완료 확인 또는 저장 필요 알림"]
```

스타일 변경, 코드 반영, 디스크/NAS 저장은 세 단계다. 화면만 조절한 상태는 원문 저장으로 간주하지 않는다. inDB 이전 코드 백업도 문서 파일 저장 성공을 뜻하지 않는다.

`MermaidAppearanceEditor.persist()`는 WebDAV host ACK, 연결된 로컬 파일 저장, 연결된 inDB/SQLite 저장 완료를 각각 기다린다. 저장 위치가 없는 새 문서는 saved:false로 안내한다. 원문은 적용됐지만 파일 저장에 실패하면 그 상태를 명확히 알리고 같은 코드로 저장을 재시도할 수 있게 한다.

WebDAV bridge/React host는 requestId·문서 경로·정확한 내용과 origin/source를 확인한다. 열린 문서가 바뀌거나 onSave가 false/예외이면 성공으로 처리하지 않는다. 이 호스트 계약은 Viewer의 native 저장 API와 다르다.

### 6.3 원본 위치 오류 수정

`appearance-source.js:blocks`는 raw code와 start/end를 유지하고, Markdown fence 들여쓰기를 제거한 source를 별도로 만든다. 렌더러와 같은 선언 판별을 사용해 언어명 없는 fence도 찾는다. target은 줄바꿈을 정규화하여 비교하고, replace는 기존 들여쓰기·LF/CRLF·fence·주변 문장을 보존한다.

같은 source가 원문1개이면 표시용 사본이 여럿이어도 그 원본을 선택할 수 있다. 원문도 여러 개이면 peer 순서/개수를 확인한다. 모호하거나 stale이면 계속 적용을 거부한다. 기존 tagged history 번호는 유지하고 implicit 도표는 음수 번호를 사용해 기존 기록을 밀어내지 않는다.

메타데이터가 원문 앞에 붙은 untagged 도표를 main/PV가 다시 인식하도록 `isDiagramSource`를 공유한다. 후속 [목록·인용문 매핑 수정](mdpro-development/changes/2026-12-07-line-points-values-container.md)은 실제 marked token tree와 원래 offset/prefix를 연결해 nested container의 점·수치 metadata 적용을 지원한다. 실제 도표를 포함하는 list/quote/item만 projection하여, 무관한 본문 token 변환이 전체 도표 후보를 없애지 않게 한다. 도표 container의 token/raw projection이 일치하지 않으면 추정 교체하지 않는다. 기존 history 번호를 보존하고 새 container에는 별도 음수 번호를 사용한다. Marked의 task checkbox/loose paragraph raw 차이를 처리하고, HTML 주석이 숨겨진 화면 source와 비교할 때 기존 주석 숨김 함수를 재사용한다. 원문 token은 따로 보존해 숨긴 코드가 저장 중 사라지지 않게 한다. CSS 등 다른 fence 태그도 declaration으로 도표를 인식한다.

### 6.4 portable 변환과 스타일 복원

named line을 숫자 배열+주석으로 바꾸면 의미가 같아도 문자열 hash는 달라진다. `rebasePortable`은 현재 sourceKey와 정확히 맞는 xy/custom/custom2만 변환 후의 key로 재연결한다. 이미 데이터가 달라져 stale인 설정은 되살리지 않는다. 반복 변환도 안정적이어야 한다.

## 7. 코드보기·변경 기록·복원

- 코드보기는 `data-mermaid-original-source`를 textContent로 보여 주며 렌더 소스·SVG를 원문으로 오인하지 않는다.
- 코드 패널 안의 pre/code를 다시 Mermaid로 감지하지 않도록 guard가 있다. 없으면 도표가 중첩 생성될 수 있다.
- ‘초기화’는 조절 상태를 되돌리는 작업이며 원문의 저장 metadata 제거는 명시 적용과 구분한다.
- 변경 전 코드는 `mermaid_refs`의 `mermaid_style_snapshot`으로 저장한다. documentKey/blockIndex와 코드 lineage로 관련 기록만 보여 준다.
- 복원 시 현재 코드도 백업한다. 조회·삭제 실패는 별도 상태로 보이며, 사용자가 입력한 중간 수동 편집을 이전 async 작업이 덮어쓰지 않게 한다.
- 스타일 패널은 플로팅으로 DOM 위치가 바뀐다. 자동 검사는 wrapper 내부만 찾지 말고 실제 열린 panel과 해당 도표의 연결을 기준으로 조작해야 한다.

## 8. AI Jena·JENA ME의 공식 문법 기반 작성·검증

### 8.1 참조 자료와 요청 구성

[ai-quality.js](../mdpro/js/mermaid/mermaid-editor/ai-quality.js)의 `getSystemInstruction(editing, context)`는 생성/수정 정책에 다음 자료를 붙인다.

1. [공식 자료 manifest](../mdpro/js/mermaid/mermaid-editor/references/manifest.json)의 11.14.0 버전 확인.
2. 공통 grammar guide와 원래 source/현재 요청에 맞는 유형별 guide 최대2개.
3. 실제 [MDpro XY 스킬](../mdpro/js/mermaid/mermaid-editor/skills/xy-chart/SKILL.md).
4. 기존 source가 있으면 같은 앱 전처리를 거친 native parser 진단.

공식 원문26개와 MIT LICENSE는 references/upstream에 있으며 각 URL/SHA-256/크기를 기록했다. 모델에 원문 전체를 매번 넣지 않고 원문 기반의 작은 가이드를 선택한다. 읽기 실패를 숨기고 문서를 참고했다고 주장하지 않는다. 성공 Promise를 공유하고 실패 캐시는 재시도할 수 있다.

AI Jena의 @mermaid와 일반 Mermaid 작성 요청, JENA ME의 생성·수정은 이 공통 기술을 사용한다. @mermaid는 코드·이메일 속 문자열과 구분한다. 다이어그램 종류를 먼저 정하고 flowchart 라벨/노드 문법을 다른 언어에 강제하지 않는다.

### 8.2 생성 결과의 수락 기준

`completeWithValidation`은 결과의 모든 Mermaid 블록을 `validateOutput`으로 검사한다. `MermaidTRT.validateSource`가 실제 확장/라벨 전처리 뒤의 코드를 native parse한다. ME 로컬 최종 검사도 같은 전처리 원칙을 따른다.

- 닫히지 않은 fence, 빈 결과, 여러 블록 중 한 개의 실패를 정상으로 넘기지 않는다.
- 20블록/20만자 한계와 중지/AbortSignal을 검사한다.
- 문법 실패 시 실제 parser 오류와 공식 문법으로 최대1회 교정한다. 총 호출은 최대2회이며 추가 요청 비용이 발생할 수 있다.
- 알려진 도표 종류·블록 수, 파악 가능한 XY 값/변수명/확장 상태를 바꿔서 통과하는 교정은 거부한다.
- IMAGE_UNREADABLE은 문법 오류로 바꿔 이미지를 추측하게 하지 않는다.
- 교정 전 draft message는 보류하고 통과한 결과만 전달한다. Mermaid 생성에서는 일반 문장 스트리밍과 다른 수락 단계를 둔다.
- 이어쓰기는 이전 답변+새 tail을 함께 확인하고 tail만 반환한다. 기존 prefix를 교체해야 하는 자동 전체 교정은 하지 않는다.

native parse 통과는 문법 증거다. 데이터의 의미, 모든 언어의 관계, 이미지 OCR, 실제 공급자가 의도를 충실히 구현했는지까지 증명하지는 않는다.

## 9. SVG/PNG·이미지 삽입·DOCX/PDF

공통 진입점은 `MermaidTRT.exportWrapperImage`다. export clone에서 viewBox·크기·라벨을 준비하며 화면 확대/스크롤로 잘린 viewport를 캡처하지 않는다. 원본 Markdown/편집 DOM을 export 편의로 바꾸지 않는다.

| 사용자 기능 | 연결 |
| --- | --- |
| SVG/PNG | 이미지 삽입 창으로 전달하는 기존 경로 |
| DN | 공통 PNG를 PC에 직접 다운로드 |
| 이미지 삽입 toPC | 원본/변환 형식을 선택해 다운로드 |
| ME 저장/삽입 | 최신 렌더와 글꼴 준비 후 공유 image-export serializer |
| DOCX | 공통 고해상도 PNG와 원래 Mermaid 코드 정보 |
| PDF | 완성 도표를 이미지 객체로 변환해 비율·페이지 배치 유지 |

PNG 배율의 현재 식은 `min(max(8, devicePixelRatio), 8192/max(width,height))`다. 따라서 보통 8배를 목표로 하되 최장 변 8192px 제한에 걸리면 배율이 줄어든다. ‘모든 도표가 항상 정확히8배’라고 표현하면 안 된다.

foreignObject 라벨은 실제 렌더 위치·글꼴·색을 고려해 PNG용 native SVG text 사본으로 변환한다. 화면 SVG의 표시 레이어를 이미지에 보존하는 것과 MD 파일에서 외부 renderer가 앱 확장을 실행하는 것은 다르다. 이미지에는 점/숫자가 보여도 범례의 이벤트는 정적 이미지에서 동작하지 않는다.

이미지 기반 PDF는 검색/텍스트 선택 가능한 벡터 PDF로 보장하지 않는다. 출력의 내용 보존·완전한 경계·실패 처리에 대해서는 인쇄/PDF 계약을 따른다. 기존 PDF 과대 객체 clipping fallback 등 미해결 항목을 기술 표준으로 복사하지 않는다.

## 10. 적용 표면·검증 상태·현재 한계

| 표면 | 연결/관찰 | 확대해서 주장하면 안 되는 범위 |
| --- | --- | --- |
| main 보기 | 공통 renderer·확장·appearance·XY·원문 적용 | 모든 실제 사용자 문서/모든 container 자동 매핑 |
| 코드보기 | 원문 metadata 확인, 중첩 렌더 guard | 렌더 소스와 원문이 항상 같은 문자열이라는 주장 |
| JENA ME | 공통 문법·교정, preview/수정/삽입 | 실제 모든 모델의 생성 정확도 |
| PV popup | 선언 감지·기본 전처리·범례 등 확장 경로 | main의 모든 XY 전용 metadata 편집/복원이 완전히 동일하다는 주장 |
| miniPV/독립 preview | 공통 renderer 사용 여부에 따라 영향 | 전체 창 조작/도구/저장 경로 전수 검증 |
| SVG/PNG | 공통 export와 실제 브라우저 생성 증거 있음 | 모든 폰트/초대형 도표/외부 환경·OS 출력 |
| DOCX/PDF/인쇄 | 공통 이미지 연결·관련 단위 검사 | 최신 전 기능이 Word/PDF/종이에서 모두 시각 검증됐다는 주장 |
| WebDAV 저장 | 동일 내용 ACK·실패 보호 | 실제 NAS/운영망 전체 확인 |
| Viewer/Tauri | 개별 문서의 읽기 비교·미이식 기록 | 파일명이 같다는 이유로 최신 기능 이식/설치 완료 판정 |

추가 주의점:

- 선 좌표는 native M/L vertex를 사용한다. 곡선 등 다른 path에서 점 위치를 임의 샘플링하지 않는다.
- native 11.14 음수 막대의 기준선/배치 제약까지 새 chart engine으로 대체한 구현은 아니다.
- 앱별 스타일 metadata는 원래 데이터와 일치해야 한다. sourceKey를 바꿔 stale 설정을 강제로 적용하면 안 된다.
- 기존 개별 기록에 GitGraph 실회귀 미실행 등 유형별 공백이 있다. 전체 parser 예제26개 성공과 모든 도표 스타일의 시각 검증을 합치지 않는다.
- 최신 [수식 이미지 작업 기록](mdpro-development/changes/2026-12-07-math-image-insert.md)은 기존 `imageInsertDownload.browser.cjs`가 Mermaid 다운로드 버튼 표시 대기에서 timeout했다고 기록한다. 예전 DN 검증 성공과 별도로 이 회귀 실패를 남기며, 현재 전체 다운로드 회귀가 녹색이라고 표시하지 않는다. 이 통합 문서 작성에서 재진단하지 않았다.

## 11. 검증·장애 진단 절차

이번 문서 작성에서는 로컬 링크38개를 확인하고, 문서에 포함된 Mermaid 예제4개를 실제 Chrome의 로컬 11.14 파서와 공통 확장 전처리로 검사해 모두 통과했다. 아래 기록은 각 구현 작업의 과거 증거이며 앱 전체 회귀/빌드를 이번에 다시 실행한 것은 아니다.

### 11.1 기존 증거 지도

| 작업 | 당시 기록된 증거 | 문서 |
| --- | --- | --- |
| 공식 문법·생성 수락 | 관련 자동64개, native 예제26종, 실제 Chrome 요청/오류 교정; 공급자 응답은 모의 | [공식 문법 검증](mdpro-development/changes/2026-12-07-mermaid-official-grammar-validation.md) |
| XY 복합·스킬 | 자동37개, main/PV/ME, 범례3/점9/숫자9와 PNG | [복합 차트](mdpro-development/changes/2026-12-07-mermaid-xy-combo-jena-skill.md) |
| 저장·새 환경 | 자동35개, inDB 저장·MD 다운로드·새 context 재열기, NAS ACK는 모의 | [지속성](mdpro-development/changes/2026-12-07-mermaid-style-persistence.md) |
| 원본 위치·metadata | 핵심30+출력17=47개, 실제 Apply 버튼4입력, 새 context 재열기, history/실패 보호 | [코드 적용](mdpro-development/changes/2026-12-07-mermaid-apply-source-metadata.md) |
| 렌더 후 일반 편집 | 중복 원본 선택·원문 보존·기록 복원·커스텀 도구 등의 세부 사례 | [기존 통합 명세](mdpro-development/MERMAID_POST_RENDER_EDITOR_PORTING.md) |

테스트 집합이 겹치므로 위 숫자를 합산해 전체 고유 검사 수로 발표하지 않는다. 새 변경에서는 필요한 집합을 다시 실행하고 날짜·환경·실행 여부를 갱신한다.

### 11.2 핵심 자동 검사 명령

```powershell
node --test tests/mermaidSourceLocation.test.cjs tests/mermaidAppearanceSource.test.cjs tests/mermaidStylePersistence.test.mjs tests/mermaidExtensions.test.mjs tests/mermaidAppearanceXY.test.cjs
node --test tests/mermaidGrammarValidation.test.cjs tests/mermaidReferenceAssets.test.mjs tests/mermaidChartSkill.test.cjs tests/mermaid-ai-quality.test.cjs tests/aiJenaMermaidMention.test.mjs
node scripts/sync-mermaid-reference.mjs
node --check mdpro/js/mermaid/mermaid_render.js
node --check mdpro/js/mermaid/appearance-source.js
git diff --check
```

실제 연결/화면/저장에 맞춰 다음 브라우저 검사를 선택한다. 일부 검사는 Chrome·로컬 Mermaid fixture·PLAYWRIGHT_MODULE 환경 설정이 필요하다.

```powershell
node tests/mermaidSourceLocation.browser.cjs
node tests/mermaidAppearanceSource.browser.cjs
node tests/mermaidAppearanceXY.browser.cjs
node tests/mermaidXyCombo.browser.cjs
node tests/mermaidGrammarPipeline.browser.cjs
node tests/mermaidReferenceGrammar.browser.cjs
```

인쇄/PDF 변경은 해당 계약의 추가 단위·실파일 검사를, 실제 UI/자산 변경은 웹 빌드·캐시 및 제공 자산 확인을 수행한다. 문서만 수정하는 이번 작업에 런타임 회귀/빌드가 필수인 것으로 해석하지 않는다.

### 11.3 증상별 확인점

| 증상 | 우선 확인 |
| --- | --- |
| 코드 적용 원본 위치 오류 | fence 태그/indent/CRLF, source vs original-source, 중복 수, 문서 session 변경, stale 여부 |
| 적용됐지만 재열기 스타일 소실 | appearance values 존재, sourceKey, portable rebase, 문서 저장 ACK와 실제 저장 위치 |
| 점/숫자가 안 보임 | native 기능과 MDpro 옵션 구분, series index, sourceKey, M/L path·숫자 개수 |
| 숫자 중복/서로 다른 값 | native 11.14 연결 보완 여부, custom2와 XY labels 동시 활성화 |
| 코드보기 후 도표 중첩 | code-panel 내부 pre/code 재인식 guard |
| AI가 계속 다른 언어로 작성 | 요청/기존 source의 type routing, 공식 guide/스킬 실제 fetch, parser 진단·검증 경로 |
| 성공 알림인데 파일 미저장 | 편집 반영/백업/파일 저장의 세 단계와 host ACK payload |
| PNG 라벨 잘림·다운로드 실패 | 최신 SVG bbox·글꼴·foreignObject 변환·8192 제한·실제 버튼 노출·실패 기록 |

## 12. MDproViewer 이식·재명령 프롬프트

WebDAV 앱은 mdpro/ 하위, Viewer는 js/css/AI_App 등의 루트 경로다. 경로에서 mdpro/만 지우거나 전체 파일을 복사하는 방식은 금지한다. WebDAV의 iframe bridge/React onSave ACK는 Viewer 저장 API에 그대로 넣지 않는다.

권장 이식 순서는 다음과 같다.

1. 대상 AGENTS·렌더/수식/인쇄 계약·현재 소스를 확인하고 보존할 독립 기능을 적는다.
2. 원본/렌더 source 보존, 직렬 큐·캐시·글꼴 준비와 유형별 후처리부터 연결한다.
3. extensions와 appearance/source/XY를 의존 순서에 맞춰 연결하고 native/앱 기능을 구분한다.
4. target/read/replace/history/실제 저장 완료 확인을 대상 편집기·저장소에 맞춰 구현한다.
5. AI 공식 references/라이선스/스킬/생성 및 수정 수락을 공통 경로에 연결한다.
6. main/PV/ME/복사/다운로드/이미지 출력 각각을 검사한다. 원본 앱 증거를 대상 검증으로 대신하지 않는다.
7. 대상 개발 기록과 [Tauri 대기 목록](mdpro-development/TAURI_BUILD_QUEUE.md)을 갱신한다. Tauri는 웹 이식→frontend 포함→native→설치 앱 검사로 분리하며 명시 요청 시 [빌드 절차](mdpro-development/TAURI_BUILD.md)를 따른다.

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 작업해줘. AGENTS.md와
C:/CusorApps/Webdav_md/webdav-md/docs/MERMAID_RENDERING_TECHNICAL_GUIDE.md,
관련 개별 변경 문서 및 대상의 수식/인쇄 계약을 읽어줘.
전체 파일 덮어쓰기 없이 현재 대상 기능을 보존하면서 적용할 기능을 대응표로 확인한 뒤
Mermaid 렌더/XY 확장/appearance metadata/안전한 코드 적용·저장/AI 공식 문법 검증을
대상 구조에 맞춰 이식해줘. 기본 문법과 앱 확장, main/PV/ME와 출력 표면을 구분하고,
중복 도표·untagged/indent/CRLF·sourceKey·새 환경 재열기·저장 실패·중지·코드 교정 회귀를 검증해줘.
문서·목록·Tauri 대기 상태를 갱신하고 미검증/실패 항목도 남겨줘.
이번 명령에는 Tauri 빌드·설치·운영 배포를 포함하지 말아줘.
```

## 13. 문서 유지 관리

새 Mermaid 기능을 수정할 때는 구현 파일·호출 순서·native/확장 구분·원문/저장 영향·적용 표면·검증 증거를 개별 변경 문서에 남기고, 이 문서의 관련 절과 개발 목록을 갱신한다. 과거 성공/실패를 현재 실행 결과로 덮어쓰지 않는다. 문서만 정리하는 변경은 새 기능 변경 문서를 재귀적으로 생성하거나 자동 이식/빌드/커밋/배포할 이유가 아니다.
