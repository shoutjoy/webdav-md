# Mermaid 렌더 후 편집 도구 통합 기술명세 · MDproViewer 이식

문서 ID: **MDPRO-MERMAID-POST-RENDER-PORT-01** · 개정 1.0 · 소스 확인 2026-11-25

원본 저장소: `C:/CusorApps/Webdav_md/webdav-md`  
대상 저장소: `C:/CusorApps/md-viewerVscode/md_viewer`  
원본 기준 커밋: `a9199e72d209d0d2996225669da65a11c3d41559` (`Fix automatic Mermaid object selection`)

이 문서는 **현재 WebDAV 구현을 MDproViewer에 선택 이식하기 위한 통합 실행서**다. 날짜별 변경 기록을 읽는 순서 대신, 최종 기능·UI·데이터·호출 순서·대상 차이·수락 검사를 한곳에 정리했다. 이번 작업은 문서 작성과 양쪽 소스 읽기 비교만 수행했다. MDproViewer 코드 적용·빌드·설치·배포·새 런타임 테스트는 실행하지 않았다. 이하 기존 검증 결과는 원본의 저장된 증거와 개발 기록이며 대상의 검증 성공을 뜻하지 않는다.

권장 대상 문서 위치: `Docs/porting/MERMAID_POST_RENDER_EDITOR_PORTING.md`. 이 파일과 필요한 원본 모듈을 함께 참조해 작업한다. 문서만 복사하고 이식 완료로 표시하지 않는다.

## 1. 기능 범위와 편집의 세 가지 층

| 층 | 사용자 목적 | 실제 변경 대상 | 지속성 |
| --- | --- | --- | --- |
| 전체 도표 스타일 | 글자·선·도형·유형별 배치 조절 | 기존 렌더 큐로 재렌더, 유형별 SVG 후처리 | 명시 `코드에 적용` 후 표준 코드 일부+MDpro metadata |
| 사용자 생성 커스텀 도구 | 미리 만들어 놓지 않은 조절 도구를 대상 개체에 연결 | 사용자가 지정한 SVG 개체/그룹의 특정 속성 | 생성 도구 정의와 개별 규칙을 metadata에 저장 |
| 텍스트·내용 추가/ME | 제목·설명·메모 추가 또는 실제 노드/연결 추가 | 직접 추가는 SVG 내용 레이어, 구조 변경은 Jena ME 코드 수정 | 내용 레이어는 metadata, ME 결과는 명시 교체한 Mermaid 코드 |

커스텀 도구는 XY 차트 전용 기능이 아니다. 예를 들어 막대 하나의 색, 여러 도형의 테두리, 선택한 글자의 크기처럼 **대상·속성·이름·범위·증감을 사용자가 정해 하단에 새 조절 카드를 만드는 기능**이다. XY 막대 전체 선택과 XY 숫자 표시는 그중 특정 구조를 편하게 처리하는 보조 기능이다.

직접 텍스트/메모 추가는 Mermaid 표준 노드를 만드는 기능과 다르다. 새 단계·관계·데이터를 실제 Mermaid 문법으로 추가하려면 ME에서 코드를 수정하고 검토 후 교체한다. 새로운 AI 공급자/인증/자동 호출은 추가하지 않는다.

## 2. 최종 UI 계약

### 2.1 진입점·기본 상태

고정형 보기 도표의 기존 도구막대는 다음 순서와 기능을 유지한다.

```text
−  배율  +  ✎  맞춤  SVG  PNG  DN  개별 도표 테마
              │
              └─ 도표 스타일: 기본 플로팅, 비모달
                 [도표에 붙이기] [Dock] [닫기]
                 유형별 조절(해당 유형인 경우)
                 글자 / 연결선·화살표 / 도형 / 배치
                 적용과 기록
                 ▸ 커스텀 도구 만들기              ← 기본 접힘
                 ▸ 커스터마이즈 2 · 텍스트·내용 추가 ← 기본 접힘
```

- 도표 최초 렌더와 새로고침 시 **선택 개체 0개, 선택 외곽 표시 0개**다. 첫 SVG 요소를 자동 선택하지 않는다. 스타일 패널이 닫혀 있어도 동일하다.
- ✎를 누르면 스타일 창이 기본 플로팅으로 열린다. 문서 스크롤·편집을 막는 모달 배경을 만들지 않는다.
- 부착한 뒤 닫고 다시 ✎를 눌러도 플로팅으로 열린다. 같은 패널 안에서 사용자가 펼친 영역·입력은 닫기/재열기로 초기화하지 않는다. 새 패널 생성 시 두 커스텀 영역은 다시 기본 접힘이다.
- `도구 펼치기/도구 접기`는 같은 입력 DOM을 접고 펼친다. 생성 도구/내용/이벤트를 재생성하거나 삭제하지 않는다.
- 저장된 수정 스타일·생성 도구·내용은 복원해도 **일시적인 선택 강조는 자동 복원하지 않는다**.
- 인터랙티브 모드의 기존 이동/복사/테마/크기 조절을 제거하지 않는다. 이번 스타일 패널의 주 진입점은 고정형 도표다.

### 2.2 공통 컨트롤과 범위

| 카테고리 | 컨트롤 | 값/범위 |
| --- | --- | --- |
| 글자 | 크기, B, 폰트, 색 | 4~200px; 400/700; 안전 폰트 목록; hex 색 |
| 연결선·화살표 | 두께, 길이, 화살촉 배율, 색 | 0~100px; 0.1~30배; 0.1~10배; hex 색 |
| 도형 | 테두리 두께/색, 배경/알파 | 0~100px; hex 색; 0~1 |
| 배치 | 박스 너비, 원본/TD/LR | 0.1~10배; 방향은 flowchart/graph |
| 적용과 기록 | 초기화, 코드에 적용, 변경 기록 | 미리보기 초기화 / 원본 명시 적용 / 백업 복원·선택 삭제 |

−/+ 사이 값은 직접 편집 가능한 숫자 입력이다. 기본 증감 단위를 유지하고 Shift+클릭은 10배 증감한다. 범위/빈 값/비유한 숫자를 검사한다. 숫자 입력의 `step=any`는 직접 소수 입력을 허용하기 위한 것이며 버튼 증감 단위와 별개다. UI와 저장 검증은 `MermaidAppearanceSource.ranges`를 공유한다. 알파는 1보다 커지지 않는다.

폰트 목록: Malgun Gothic, Noto Sans KR, Nanum Gothic, Arial, Georgia, Consolas, sans-serif, serif, monospace. 폰트 설치 기능이 아니며 없는 글꼴은 브라우저가 대체한다.

### 2.3 유형별 조절

| 유형 | 추가 UI | Mermaid 설정/실제 처리 |
| --- | --- | --- |
| Quadrant | 점 크기·차트 너비/높이 | pointRadius, chartWidth/chartHeight, 실제 data-point circle |
| XY | 차트 너비/높이 | xyChart.width/height |
| Mindmap | 배치 간격·기존 박스 너비 | mindmap.padding/maxNodeWidth |
| Kanban | 열 배치 배율·기존 박스 너비 | sectionWidth = 200 × width × layoutSpacing |
| Journey | 점 크기·배치 간격·기존 박스 너비 | actor 점만 반지름 변경, taskMargin/width. 얼굴 눈은 변경하지 않음 |
| Sequence | 배치 간격·기존 박스 너비 | actorMargin/messageMargin/width |
| Timeline | 도표 여백 | timeline.padding |
| GitGraph | 점 크기 | circle.commit; 이 유형의 실제 회귀는 별도 필요 |
| Pie/ER/Class 등 | 공통 글자·도형·선 스타일 | SVG/HTML 라벨과 도형/선 분류 후 명시 속성만 적용 |

점 0.5~100px, 차트 너비/높이 0.2~10배, 유형별 간격 0.1~20배. 연결선 길이는 flowchart rankSpacing=50×edgeLength이며 실제 경로 길이가 정확히 그 배수로 변한다는 뜻은 아니다. 문서 너비 맞춤으로 전체 도표가 작아 보일 수 있다. 원본에서 Kanban padding/Timeline taskMargin은 원하는 배치 변화가 없었으므로 실제 작동하는 열 배율/여백으로 이름과 설정을 맞췄다. 미지원 속성의 동작을 다른 유형에도 보장하지 않는다.

### 2.4 커스텀 도구 만들기

1. 영역을 펼치면 8행 다중 대상 목록, 목록 갱신·같은 종류·XY 막대 전체·선택 해제·도표에서 선택이 보인다.
2. 목록은 Ctrl/⌘로 추가·해제, Shift로 연속 선택한다. 도표 선택 모드를 켠 뒤 Ctrl/⌘+클릭도 누적 선택한다. 일반 도표 클릭은 단일 선택으로 교체한다. 버튼으로 선택 모드를 종료한다.
3. `같은 종류 선택`은 현재 선택 역할의 합집합이다. XY 막대는 bar-plot 내 rect를 별도로 분류해 배경 rect·축·글자를 제외한다. 다른 유형은 태그/클래스/부모 태그·클래스를 사용하므로 의미상 동일 역할의 완전한 자동 인식은 아니다.
4. 대상/그룹을 고르고 도구 이름·속성·숫자 최소/최대/증감을 지정해 `하단에 도구 추가`를 누른다. 처음부터 유형별 개별 도구 카드가 만들어져 있으면 안 된다.
5. 새 카드에 `이름 · N개 개체`, 값 입력/색상 선택/선 모양, 숫자 −/+, 도구 삭제가 표시된다. 한 번에 여러 개체를 바꾸되 다른 개체/다른 속성은 유지한다.
6. 목록 선택을 나중에 바꿔도 이미 만든 도구의 대상 그룹은 바뀌지 않는다. `코드에 적용`해야 도구 정의까지 문서에 저장된다.

속성: 배경색·테두리색·글자색·선 두께·불투명도·글자 크기·반지름/모서리·너비/높이·X/Y 위치·실선/파선/점선. 너비/높이는 rect/foreignObject, 반지름은 rect/circle, 위치는 rect/foreignObject/text/circle/ellipse에 연결한다. 원/타원의 X/Y는 cx/cy다. 임의 CSS/selector/JavaScript 문자열 입력은 제공하지 않는다.

커스텀 숫자 한계: 선0~100, 불투명도0~1, 글자4~200, 반지름0.5~150, 너비/높이0.1~10000, 위치±10000. 사용자 지정 도구의 최소/최대는 이 안에서 정한다. 최대 도구100개, 대상 그룹500개, 규칙500개다.

`고급: 속성 직접 편집`과 `설정 JSON`은 내부 details다. 고급 폼은 첫 선택의 값을 보여주며 명시 적용은 선택 전체에 적용한다. 도구 삭제는 카드 정의만 삭제한다. 선택 초기화는 개별 규칙, 커스텀 전체 초기화는 규칙과 도구 정의를 제거한다. JSON 만들기/가져오기는 같은 원본 도표용이며 다른 sourceKey는 거부한다. JSON과 생성 도구를 단순한 전체 도표 프리셋으로 대체하지 않는다.

### 2.5 커스터마이즈 2 · 텍스트·내용 추가

| UI | 동작 |
| --- | --- |
| 종류/여러 줄 내용/텍스트·내용 추가 | 자유 텍스트·제목·설명/출처·메모 상자 여러 개 추가 |
| 항목별 X/Y, 글자 크기·색·굵기·정렬·줄바꿈 너비 | 추가 내용만 조절 |
| 메모 배경/테두리/두께/알파/여백 | 상자 스타일. 알파는 배경에 적용 |
| 이 내용 삭제 | 해당 추가 내용만 제거 |
| XY 막대 숫자 추가 details | 원본 bar 배열의 선택 숫자를 표시. 일반 텍스트 추가와 별도 |
| ME 요청/코드·내용 수정/수정 코드로 교체 | 기존 ME에서 실제 Mermaid 코드 구조 수정 |

제목은 위쪽, 기타 내용은 아래쪽에 기본 배치한 뒤 좌표로 이동한다. SVG 원문 데이터·노드/연결은 바꾸지 않는다. 어두운 도표의 일반 글자는 밝게, 밝은 메모 배경의 글자는 어둡게 기본화한다. 사용자 텍스트는 textContent로 넣는다. HTML/SVG 코드 입력으로 실행하지 않는다.

최대100개, 개별4000자/합계20000자; 글자4~200px; 위치±10000; 너비40~3000; 여백0~100; 테두리0~30; 알파0~1. 줄바꿈은 글자 수/크기 기반이며 전문 조판·자동 노드 회피 기능은 아니다.

XY 숫자는 원본 bar 배열/막대 대응을 확인한다. 세로/가로 막대, 여러 계열·일부 항목, 바깥/안/중앙, 간격/XY 이동, 글자 크기/색, 천 단위/소수/접두·접미 표시를 유지한다. 숫자 값 자체는 변경하지 않는다. 기존 숫자 설정은 annotations가 없어도 읽어야 한다.

### 2.6 창·반응형·접근성

- 같은 panel DOM을 부착/플로팅/Dock으로 이동한다. 입력이나 생성 카드 복제로 창 상태를 구현하지 않는다.
- 플로팅은 manual Popover, `role=dialog`, `aria-modal=false`. 헤더 드래그, 8방향 크기 조절, 헤더 방향키 이동·Shift+방향키 resize, Esc/닫기 시 ✎ 포커스 복귀를 유지한다.
- 기본 폭460/높이 최대620 기준, 최소300×220을 작은 화면에 맞춰 줄이고 화면8px 여백 안으로 clamp한다. 전체 OS 창이나 새 fullscreen 기능을 의미하지 않는다.
- 실제 `#main-workspace`에 Dock을 넣고 폭 splitter/키보드 조절을 유지한다. 600px 이하 하단 Dock 45dvh와 390px 화면 경계를 확인한다. Viewer의 다른 Dock/세로 메뉴가 차지하는 공간을 함께 계산한다.
- body/top layer로 분리된 패널을 wrapper.querySelector로 항상 찾을 수 없다. 패널/토글 참조나 panel별 식별을 사용한다. 문서 변경으로 wrapper가 사라지면 고아 패널·anchor·resize/drag 상태를 정리한다.
- 숫자/색/select/다중 목록은 접근 가능한 이름, 버튼은 용도를 설명하는 title/label, 작업/실패는 role=status를 유지한다. 기존 버튼·메뉴·바인딩을 숨기거나 제거하는 방식으로 폭을 맞추지 않는다.

## 3. 파일 구성과 대상 대응

경로는 각 저장소 루트 기준이다. 다음 네 helper가 Viewer에 없는 것을 확인했고 panel/source는 이미 존재한다.

| WebDAV 원본 | MDproViewer 대상/처리 |
| --- | --- |
| `mdpro/js/mermaid/appearance-custom.js` | `js/mermaid/appearance-custom.js` 신규: 선택/그룹/사용자 생성 카드/규칙 |
| `mdpro/js/mermaid/appearance-custom2.js` | 동일 js 경로 신규: 숫자 항목·annotations 통합 |
| `mdpro/js/mermaid/appearance-content.js` | 동일 js 경로 신규: 내용 검증/렌더/UI/ME 전달 |
| `mdpro/js/mermaid/appearance-types.js` | 동일 js 경로 신규: 유형 판별/config/CSS/후처리 |
| `mdpro/js/mermaid/appearance-panel.js` | 기존 모듈 선택 병합: 기본 플로팅, 두 커스텀 접기, Dock/선택 유지 |
| `mdpro/js/mermaid/appearance-source.js` | 기존 모듈 선택 병합: 범위/custom/custom2/그룹/annotation/비flowchart/replaceCode |
| `mdpro/js/mermaid/mermaid_render.js` | 기존 renderer 함수 단위 병합. 전체 파일 복사 금지 |
| `mdpro/js/app.js` MermaidAppearanceEditor | Viewer 기존 editor transaction 어댑터를 유지·보완 |
| `mdpro/js/inDB/inDB.js` | 기존 `js/inDB/inDB.js`의 mermaid_refs save/delete transaction 연결 확인 |
| `mdpro/js/mermaid/mermaid-editor/app.js` | 기존 자식 app의 부모 메시지 가져오기 경계에 ME 요청 준비 추가 |
| `mdpro/index.html`, 자식 index, PWA worker | 대상 실제 경로·로드 순서·캐시·빌드 복사 규칙에 적용 |

**Viewer의 더 나은 기존 구현을 보존해야 한다.** 실제 대상에는 renderMeasured가 있고 `MermaidEditorExport.replaceHtmlLabels`를 쓰는 native SVG 변환 경로가 있다. WebDAV renderer를 통째로 복사해 이를 이전 버전의 직접 run/별도 PNG 변환으로 되돌리지 않는다. Viewer의 라벨 측정/캐시 ID 분리·폰트·이미지 변환 계약을 유지하면서 새 후처리만 연결한다.

## 4. 렌더·UI 초기화 연결 순서

```text
fenced Markdown → buildMermaidNodeFromCode
  → original-source / 전처리 render-source 분리
  → readAppearance로 metadata 복원
  → 공통 직렬 큐: 폰트 준비 → configureMermaid(theme, appearance, source)
  → types.prepare의 렌더 사본 → Viewer의 renderMeasured/run
  → Sankey 한글 복원 → polish
      types.apply → 화살촉 보정 → 대비 보정
      → custom.apply(개별 규칙 우선)
      → custom2.apply(원본 숫자 + content.apply)
  → 크기/배율 유지, fixed controls 생성
      custom.attach / custom2.attach → panel.attach
```

모든 helper를 **첫 실제 도표 렌더 전에** 준비한다. 권장 의존성 순서는 custom/content → custom2/types/panel → source → 공통 image helper/renderer → 앱의 최초 렌더다. 현재 원본 index의 renderer 선행 defer 배치를 그대로 복제하기보다 대상의 실제 최초 렌더 시점을 확인한다. helper의 일부 참조는 호출 시점 의존성이며 파일 이름만 맞춰도 초기화 완료가 보장되지는 않는다.

`change(patch)`는 wrapper.__mdvMermaidAppearance에 병합하고 기존 직렬 큐에 들어간다. 작업 중 해당 패널 입력을 잠그고 finally에서 복구한다. 성공 시 custom/custom2 목록·카드를 갱신하고 실패 시 이전 SVG/appearance/theme을 복구한다. 스타일/개별 규칙 SVG를 평범한 원문 캐시에 섞지 않는다. 테마·배율과 편집 속성은 독립 상태다.

custom의 개체 목록은 defs/marker/clipPath/mask/HTML 내부 및 추가 숫자·내용 레이어를 제외한다. 추가 레이어 때문에 원래 개체 index가 이동하지 않게 해야 한다. sourceKey 불일치 또는 그룹 중 하나라도 signature가 다르면 그 그룹을 다른 요소에 강제 매핑하지 않는다. sourceKey는 암호학적 문서 서명이 아니다.

## 5. 원문 적용·백업·실행 취소

```text
미리보기 조절(문서 불변)
 → 코드에 적용
 → target: 현재 #viewer wrapper + 최신 문서 snapshot + fence 범위
 → serialize + validateSource(실제 렌더와 동일 전처리/직렬 큐)
 → 기존 mermaid_refs에 before/after 코드 저장 transaction 완료
 → editor adapter에서 session/documentKey/content/readOnly 재검사
 → 해당 fence 내용 범위만 원자적 교체
 → 기존 render/TOC/dirty/자동저장/undo transaction
```

`target`은 같은 원문인 도표가 여럿이면 실제 문서 후보 수와 #viewer wrapper 수를 비교하고 현재 순번을 사용한다. LF/CRLF, 백틱/틸드 fence와 긴 다른 fence 안의 예제를 처리한다. 복잡한 인용/목록 중첩, 불완전 fence·후보 수 불일치는 안전 적용을 거부한다. 첫 문자열 일치로 우회하지 않는다.

Viewer에는 이미 `MermaidAppearanceEditor.read/replace`가 있다. `beginEditorHistoryTransaction` → 해당 범위 변경 → render/TOC/performAutoSave → `commitEditorHistoryTransaction`을 유지한다. WebDAV의 pushReplaceUndoSnapshot/textarea·CM6 분기를 복사할 이유가 없다. 단, 범위 정수·경계 검사와 최신 snapshot 재검증을 대상 어댑터에도 확인한다.

현재 Viewer documentKey는 DB ID/파일 경로/가상 경로/파일명 순이다. 같은 이름의 다른 문서를 구별할 수 있는 안정 ID를 우선 사용하고 문서 재열기/전환을 감지하는 session을 포함한다. 새 서버/새 저장 루프/DB 버전 강제 변경을 만들지 않는다.

DB 계약: isInDbStorageEnabled, InDbStorage.getDatabase, saveFeatureRecordToInDb, deleteFeatureRecordFromInDb. 기존 store `mermaid_refs`, recordType `mermaid_style_snapshot`, id/시각/documentKey/blockIndex/code/afterCode/reason 등을 사용한다. OFF/미준비/저장 실패면 문서 적용을 중단한다. 복원도 현재 코드를 먼저 백업한다. 삭제는 해당 ID만 삭제하며 실패하면 목록을 남긴다. 비동기 저장 후 충돌하면 적용되지 않은 백업이 남을 수 있다.

## 6. 저장 형식과 호환성

```text
wrapper.__mdvMermaidAppearance
  font / fontWeight / fontFamily / textColor
  stroke / color / nodeStroke / nodeColor / fill / alpha
  width / direction / edgeLength / arrowSize
  pointSize / chartWidth / chartHeight / layoutSpacing
  custom:  {version:1, sourceKey, tools:[], rules:[]}
  custom2: {version:1, sourceKey, items:[], annotations:[]}
```

| 항목 | 필수 의미 |
| --- | --- |
| tools[] | id/label/property, 기존 첫 index/signature, 그룹 targets[{index,signature}], 숫자 min/max/step |
| rules[] | index/signature/style. 그룹 도구라도 실제 규칙은 개체별 저장 |
| style | 허용된 색/수치/선 모양만 수용. 임의 CSS key 거부 |
| items[] | 기존 XY 숫자 설정: id/label/series/indices/fontSize/color/distance/x/y/decimals/position/grouping/prefix/suffix |
| annotations[] | id/kind/text/x/y/fontSize/width/padding/borderWidth/opacity/color/fill/border/bold/align |

기존 tools에 targets가 없으면 한 개 대상 배열로 변환한다. 기존 custom2에 annotations가 없으면 빈 배열로 처리한다. 빈 그룹·중복 대상/id·과다 개수·범위 밖 값·NaN/Infinity·잘못된 색은 거부한다. schema의 정확한 검증은 각 clean 함수가 권위 구현이다.

source의 관리 구간은 `%% MDPRO appearance start/end`, `%% MDPRO appearance values {JSON}`, 원래 방향 메모를 사용한다. flowchart는 표준 style/linkStyle/init도 만든다. 비flowchart에 flowchart의 style 문법을 삽입하지 않는다. YAML이 있으면 원문을 변환하지 않고 주석 metadata를 frontmatter 뒤에 보존한다. flowchart YAML 원본 적용과 비JSON 수기 init에는 기존 제한이 있다.

텍스트 안의 %는 metadata JSON에서 `\u0025`로 escape한다. 사용자가 적은 `%%{init: ...}%%` 문구가 Mermaid 설정 지시문으로 재해석되면 안 된다. JSON.parse 후 사용자 글자는 정확히 복구한다. 읽을 수 없는/손상된 관리 블록을 삭제하고 강행하지 않는다.

다른 기본 Mermaid 앱은 MDpro metadata를 해석하지 않는다. 일부 표준 스타일/config와 별개로 커스텀 도구·개별 SVG 규칙·주석 레이어가 동일하게 재현된다고 보장하지 않는다. IndexedDB는 origin/프로필별이므로 WebDAV 이력이 Viewer로 자동 이전되지 않는다.

## 7. Jena ME 연결 UI와 안전 경계

`Jena ME에서 코드·내용 수정`은 원문과 사용자 요청을 기존 iframe에 전달한다. `mdv-load-document-selection` + `appearanceInstruction`을 사용하며 같은 출처 load/준비 상태를 확인한다. 자식은 기존처럼 현재 parent 메시지만 수용한다. 진행 중 ME 요청이 있으면 새 가져오기를 거부한다.

자식 처리: editor/source 채우기 → revisionPrompt 채우기 → AI 영역 펼치기 → `가져온 코드 수정` 탭 선택 → 기존 컨트롤 상태 동기화. 요청을 자동 실행하지 않는다. 기존 공급자/모델/인증/중지/결과 검토를 재사용한다.

사용자가 ME 결과를 확인하고 `ME 수정 코드로 이 도표 교체`를 누르면 raw-code-editor의 코드를 `MermaidAppearanceSource.replaceCode(wrapper, code)`로 보낸다. 이 함수는 앞 절의 백업/검증/원문 경합 경계를 재사용한다. 단순 문서 삽입 버튼이나 execCommand 전체 선택 교체로 대체하지 않는다. AI 생성 성공과 문서 교체 성공은 별개 상태다.

## 8. MDproViewer 구현 순서

1. 대상 AGENTS, `Docs/mdpro-development/README.md`, 창/편집/이미지/수식/출력 계약을 읽고 Git 상태를 기록한다. 무관한 작업을 덮어쓰지 않는다.
2. 대상 기존 panel/source/renderer/app adapter/inDB/native SVG 경로와 실제 최초 렌더 시점을 확인한다. 이 문서의 소스 hash/커밋과 비교한다.
3. 신규 네 helper를 추가하고 깨지지 않는 로드 순서를 연결한다. 기본 UI 없는 상태에서도 기존 렌더가 보존되는지 확인한다.
4. renderer의 범위/유형 config/개별 후처리/내용 레이어와 source 검증·schema를 선택 병합한다. Viewer renderMeasured/ID 캐시/내보내기를 보존한다.
5. panel에 기본 플로팅·두 영역 접기·Dock/cleanup을 적용한다. 첫 자동 선택을 추가하지 않는다.
6. 기존 editor transaction/mermaid_refs를 연결하고 원본 적용/복원/삭제/undo를 검증한다.
7. ME 자식 메시지 경계·탭/요청 준비·명시 replaceCode를 연결한다. 신규 공급자 로직을 만들지 않는다.
8. 데스크톱/390px·라이트/다크·부착/플로팅/Dock, 저장/reload와 SVG/PNG를 검사한다. 이후 필요한 PV/Word/PDF/설치 앱 검증은 별도 완료 상태로 기록한다.
9. 대상 문서 사본·목록·기능 지도·캐시·Tauri 대기를 갱신한다. 빌드 요청 시에만 대상 `Docs/mdpro-development/TAURI_BUILD.md`를 읽고 frontend/native/설치까지 실제 수행 상태를 구분한다. Tauri/dist 직접 수정은 이식이 아니다.

## 9. 수락 검사

| 구분 | 반드시 확인할 시나리오 |
| --- | --- |
| 초기 UI | 도표 렌더 직후 선택/강조0, ✎ 기본 플로팅, 두 custom 기본 접힘 |
| 상태 보존 | 펼치고 입력→Dock/부착/닫기/재열기, 입력/카드 유지·다시 플로팅 |
| 기존 컨트롤 | 줌/맞춤/SVG/PNG/DN/테마/인터랙티브 이동·복사 접근 가능 |
| 범위 | 글자64 직접 입력→Shift+증감, 선/테두리0·큰 값, invalid/빈 값 거부 |
| 유형 | Mindmap 연결선/글자/노드, Quadrant 점·크기, Kanban 열 배율, Journey 눈 보존, Timeline 여백 |
| 그룹 | XY 모든 막대 선택에 배경/축 제외, Ctrl/Shift 일부 선택, 그룹 도구1개로 전체 변경 |
| 생성 도구 | 처음 카드0 → 이름/대상/속성/범위 지정 → 카드 생성 → 숫자/색 조절 → 삭제/초기화 |
| 개별 보호 | 막대1개 변경 시 다른 막대·배경·축 값 보존, 원문/대상 불일치 시 강제 적용 금지 |
| 내용 | 네 유형에 여러 줄 메모/제목 추가, 이동/색/테두리/삭제, script/init 문구는 글자 그대로 |
| 기존 XY | 여섯 실제 숫자·가로 막대·여러 계열 일부·형식·삭제·기존 custom 공존 |
| 저장 | 둘째 중복 도표만 원문 적용, CRLF·외부 문장 유지, reload로 도구/규칙/내용 복원·강조0 |
| 실패 | DB OFF/실패, 비동기 수동 편집, 문서 전환, 읽기전용, 삭제 실패에서 원문/기록 보호 |
| ME | 코드/요청/수정 탭 준비, 자동 AI 없음, 명시 교체·undo, 진행 중 가져오기 거부 |
| 출력 | 실제 SVG/PNG에 개별 스타일·숫자·메모 포함, 원본 DOM·줌·데이터 불변 |
| 화면 | 390px, 라이트/다크, 여러 Dock과 세로 편집 메뉴 동시 사용, keyboard/Esc/cleanup |

원본 검사 예시(원본 루트 기준):

```powershell
node --test tests/mermaid*.test.mjs tests/mermaidAppearance*.test.cjs
node tests/mermaidAppearanceDefaults.browser.cjs
node tests/mermaidAppearanceMultiSelect.browser.cjs
node tests/mermaidAppearanceCustom2.browser.cjs
node tests/mermaidAppearanceContent.browser.cjs
git diff --check
```

Viewer는 경로·helper 로드·실제 팝업 DOM 위치·기본 접기/플로팅에 맞게 테스트를 적응한다. 예전 `wrapper.getByRole`로 플로팅 내부 버튼을 찾거나 custom 내용이 기본 펼침이라고 가정하는 검사 절차는 바꿔야 한다. PLAYWRIGHT_MODULE/MERMAID_TEST_SCRIPT 등 환경 의존 경로는 원본 테스트를 읽고 조정한다. 조정 없이 원본 명령의 성공을 대상에 주장하지 않는다.

## 10. 증거·한계·이번 문서 작업 상태

읽기 확인한 원본 증거:

- [다중 선택/그룹/저장 결과](../../artifacts/mermaid-multiselect-20261125/result.json)
- [커스텀 도구 결과](../../artifacts/mermaid-custom-20261125/result.json)
- [일반 내용/ME 준비·교체·undo 결과](../../artifacts/mermaid-content-20261125/result.json)
- [일반 메모 표시 화면](../../artifacts/mermaid-content-20261125/content.png)
- [기본 플로팅/접힘 결과](../../artifacts/mermaid-panel-defaults-20261125/result.json)
- [유형별 결과](../../artifacts/mermaid-types-20261125/result.json)

날짜별 기록의 Node 검사 수는 기능 추가 시점의 범위다(범용 내용 추가 시점 41개). 이번 문서 작업에서는 테스트/빌드를 재실행하지 않았다. 브라우저 증거는 실제 Chrome과 로컬 실제 Mermaid/vendor marked를 CDN 요청에 제공한 환경에서 얻었다. CDN 실연결·실제 AI 모델 생성·모든 Mermaid 유형/모든 SVG 구조·물리 모바일·NAS·CM6 직접 상호작용·PV/miniPV·Word/PDF/인쇄·설치 앱은 미검증이거나 부분 검증이다.

대상 문서에는 표준 문법 지원, metadata 지원, sourceKey/signature 기반 선택의 한계, 극단 수치와 주석 배치의 한계를 그대로 적는다. 기존 수식/인쇄/PDF 계약은 유지하지만 단순 빌드 성공을 전체 계약 준수로 표시하지 않는다.

관련 상세 기록: [기본 스타일 이식](changes/2026-11-25-mermaid-view-appearance-port.md), [유형별 조절](changes/2026-11-25-mermaid-diagram-type-controls.md), [생성 도구](changes/2026-11-25-mermaid-custom-tool-builder.md), [다중 선택](changes/2026-11-25-mermaid-custom-multiselect.md), [기본 UI](changes/2026-11-25-mermaid-panel-defaults.md), [일반 내용](changes/2026-11-25-mermaid-general-content.md), [자동 선택 제거](changes/2026-11-25-mermaid-no-default-selection.md).

## 11. 핵심 원본 파일 SHA256

이 값은 이번 문서 작성 시 실제 파일 바이트에서 계산했다. 다른 커밋/작업 트리라면 먼저 비교한다. hash 일치는 런타임 검증을 대신하지 않는다.

| `mdpro/js/mermaid/` 하위 파일 | SHA256 |
| --- | --- |
| mermaid_render.js | `389b0c8eaa46ff20718be262bbcbd4f7c600bede2a1d4cdfaacb4b8ade9999a9` |
| appearance-panel.js | `9751f8847c500479bb78ee0b3aae15c57569d8d7c1cafa1937fb227828963133` |
| appearance-source.js | `19d6531c96bc7dc2a5906de08e51d901824b5aacab8e7b7d1f289a12403bae07` |
| appearance-types.js | `54e856afd63b0b4c1613a83848b87f2ff75728483717a64d32c3755ec8ff3c1d` |
| appearance-custom.js | `e377b196c6d5e9e2e948f88611b079b766e1dc200fa404d2f28c50604abed594` |
| appearance-custom2.js | `8c9625c7b0d086e34b16abce8ce65653f6342668462c641bb904678628d512fd` |
| appearance-content.js | `47ea7ee2917f8303ff809736a5829ca378937cf27f4b6bb7b56402db064f649e` |
| mermaid-editor/app.js | `d5727177b993258d803a245ab3d1f2fbdd28cf21a94f185f36cb21b188b4c197` |

## 12. MDproViewer에서 실행할 재명령 프롬프트

```text
C:/CusorApps/md-viewerVscode/md_viewer에 Mermaid 렌더 후 편집 도구를 이식해줘.
먼저 AGENTS.md와 Docs/mdpro-development/README.md 및 창/편집/이미지/수식/출력 계약을 읽고,
C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/MERMAID_POST_RENDER_EDITOR_PORTING.md를
최종 기능·UI·데이터 계약으로 사용해줘. 원본 기준 커밋과 SHA256도 확인해줘.

전체 renderer/app.js를 복사하지 말고 기존 Viewer renderMeasured, native SVG/image-export,
editor history transaction, DB 저장·복원 경계를 보존하며 함수 단위로 병합해줘.
새 custom/content/custom2/types helper와 기존 panel/source/renderer, 부모 editor 어댑터,
ME 자식 가져오기 메시지·index/PWA/빌드 자산을 함께 연결해줘.

UI는 ✎ 기본 플로팅, custom/custom2 기본 접힘, 최초 선택/강조0을 지켜줘.
숫자 직접 입력/확대 범위/Shift 증감, 유형별 조절, 같은 종류/XY 막대 전체/Ctrl·Shift 다중 선택,
사용자가 이름·대상·속성·범위·증감을 정해 하단에 새 도구를 만드는 기능을 구현해줘.
원본 키/그룹 signature 검증, 구형 단일 대상 설정 호환, JSON 왕복을 유지해줘.
범용 제목/주석/메모와 기존 XY 숫자를 모두 보존하고 metadata로 저장·재열기해줘.
ME는 현재 코드와 요청을 준비하고 사용자가 실행·검토·명시 교체하도록 하며 자동 AI 호출하지 마.

명시 적용 전 원문은 유지하고 parse→기존 IDB 백업 transaction 완료→최신 snapshot 재검증→
선택 fence만 교체→기존 undo/렌더/dirty/자동저장을 재사용해줘.
이 문서 9절 수락 검사를 실제 대상 UI에서 수행하고 미검증 항목을 구분해줘.
특히 기존 컨트롤 접근성, 팝업 DOM 이동, 390px/다크/다중 Dock, 개별 스타일/숫자/메모의
SVG/PNG, 중복 둘째 도표 적용, DB 실패/원문 경합/읽기전용/undo/reload를 확인해줘.
원본 증거를 대상 성공 결과로 쓰지 말고 기술문서/목록/기능 지도/Tauri 대기를 갱신해줘.
이번 명령만으로 Tauri 빌드·설치·배포·커밋·푸시는 하지 마.
```
