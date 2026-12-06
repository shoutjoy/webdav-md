# 2026-12-07 XY 막대·선그래프 스타일 패널

- 변경 ID: MDPRO-20261207-XY-PLOT-STYLE
- 원본: `C:\CusorApps\Webdav_md\webdav-md`, 대상: `C:\CusorApps\md-viewerVscode\md_viewer`
- 작성·확인: 2026-12-07, 미커밋. 대상 문서 사본 미작성(대상 수정 요청 없음).
- 상태: WebDAV 구현·로컬 Chrome 검증·웹 빌드 완료. Viewer 읽기 비교만 수행, 웹 이식/프런트엔드 준비/네이티브 빌드/설치 앱 검증/배포 미실행.

## 요청과 완료 기준

‘도표 스타일 조절’의 **도형 아래, 배치 위**에 `XY 막대·선그래프` 영역을 추가한다. XY 도표에만 표시한다. 기존 글자/연결선/도형/배치/코드 적용/기록/커스텀/커스터마이즈 2 컨트롤을 유지한다.

- `꾸밀 그래프 계열`: 실제 코드 순서와 계열 이름으로 bar/line 선택.
- 막대: 계열 색, 테두리 색·두께(0~30), 펼침 영역에서 막대별 색 및 막대별 색 초기화.
- 선: 계열별 색·두께, 실선/파선/점선/일점쇄선, 데이터 점 켜기·끄기와 반지름(1~20).
- 값 글자: 계열별 표시, 색, 크기(4~120), 위/아래/가운데/왼쪽/오른쪽, 가로·세로 이동(-1000~1000).
- 선택 계열 초기화와 기존 전체 초기화. 미설정 속성은 원래 Mermaid 표현 유지. 색·두께 입력은 실제 SVG 계산 스타일에서 초기값을 얻는다. 점 기본값은 기존 `%% points` 설정을 따른다. 값 글자 추가는 기본 꺼짐.
- 조절은 미리보기, `코드에 적용`은 기존 inDB 이전 코드 보관 및 원문 적용 경로를 사용한다. 원래 숫자·계열 이름·수제 YAML은 보존한다. 원문 변경 시 sourceKey가 다른 설정은 적용하지 않는다.

## 실제 구현

### 신규 `mdpro/js/mermaid/appearance-xy.js`

`parse → MermaidAppearanceSource.baseSource → MermaidExtensions.prepare`로 이름 있는 계열·주석 확장·일반 bar/line을 같은 순서로 읽는다. `clean`은 version/sourceKey, 계열 중복, 색상, 수치 범위, 표시 불리언, 열거형, 막대별 색상 배열을 검증하고 알려진 필드만 남긴다. 최대 계열 100개, 계열당 값/색 500개.

`attach(wrapper, layoutGroup, change)`는 배치 바로 앞에 fieldset을 삽입하고 선택 계열만 수정한다. 기존 공통 `change`가 재렌더 후 `xyTools.refresh()`를 호출한다. 설정은 다음 형태로 기존 appearance 주석 안에 보관한다.

```js
xy: { version: 1, sourceKey, series: [
  { index: 0, color: '#2266aa', border: '#aa2233', width: 3,
    bars: [null, '#00cc44', null], labels: true, fontSize: 22, position: 'above' },
  { index: 1, color: '#aa5500', width: 5, dash: 'dashdot',
    points: true, radius: 7, labels: true, textColor: '#114488', x: 12 }
] }
```

`apply`는 SVG의 `.bar-plot-N rect` / `.line-plot-N path`에 스타일을 한정한다. 데이터 점과 값은 plot 내부 `data-mdpro-xy-style-layer`에 추가해 좌표 변환을 보존한다. `vertices`는 native M/L 경로의 실제 꼭짓점과 데이터 개수가 일치할 때만 좌표를 반환한다. 곡선 경로를 길이로 추측하지 않는다. 기존 전체 점 확장보다 명시적인 계열 설정을 우선하고, 범례 선 색/두께/형태도 갱신한다. 기존 native 값 글자는 명시적인 값 표시 설정 시 중복 방지를 위해 대체한다. 축·제목·다른 계열은 건드리지 않는다. 추가 텍스트와 점의 bounds로 viewBox를 확장한다.

### 기존 연결부

- `mermaid_render.js`: 테마 변경/재렌더와 `enhanceExistingMermaidWrappers` 양쪽에서 **MermaidExtensions.enhance 이후** XY 스타일 적용. 그룹 막대 배치와 범례 생성 후에 적용해야 한다. 전체 초기화에 `xy:null`, UI 갱신에 `xyTools.refresh`, 컨트롤 생성에 `attach` 추가.
- `appearance-source.js`: `readAppearance`와 `serialize`에서 `xy` 검증/복원 추가. 기존 source snapshot/코드 위치 판정/적용 방식 유지.
- `index.html`: 신규 스크립트, renderer/source 캐시 쿼리 갱신. 모듈들은 defer로 앱 실행 전에 로드된다.
- `Apps/PWA/service-worker.js`: 캐시 버전과 source URL 갱신, XY 스크립트 core asset 등록. 신규 외부 의존성 없음.

다른 작업의 미커밋 변경이 처음부터 존재했다. `app.js`, Mermaid editor/skills/extensions 등 기존 변경을 되돌리거나 전체 파일로 덮어쓰지 않았다. `appearance-custom2.js` 등 별도 동시 변경은 이번 기능의 구현으로 계산하지 않는다.

## 상대 앱 대응표와 이식 순서

2026-12-07 실제 대상 읽기 확인:

| WebDAV | Viewer 실제 대응/차이 | 이식 상태 |
| --- | --- | --- |
| `mdpro/js/mermaid/appearance-xy.js` | `js/mermaid/appearance-xy.js` 없음 | 신규 이식 필요 |
| `mdpro/js/mermaid/mermaid-extensions.js` | `js/mermaid/mermaid-extensions.js` 없음 | 이름/범례/점/그룹 막대 선행 확장 필요 |
| `mdpro/js/mermaid/mermaid_render.js` | `js/mermaid/mermaid_render.js`에 polish와 글자/연결선/도형/배치 생성은 존재, 동일 Custom/Extensions 연결은 없음 | 대상 초기화·렌더·내보내기 경로별 적응 필요 |
| `mdpro/js/mermaid/appearance-source.js` | `js/mermaid/appearance-source.js` 존재, 동일 최신 `custom2` 검증 연결 없음 | 대상 저장소/스냅샷과 독립 필드 보존 필요 |
| `mdpro/index.html`, PWA worker | 대상 `index.html`, Tauri 자산 구성 | 앱별 로더·캐시·번들 확인 필요 |

상대 파일 전체를 복사하지 않는다. 먼저 [Mermaid 주석 확장](2026-12-07-mermaid-portable-extensions.md)의 portable prepare/enhance와 대상 렌더 연결을 기능 단위로 이식한다. 이후 신규 모듈, appearance 검증·저장, UI 생성·초기화·refresh, 확장 이후 apply 순서로 이식한다. Viewer의 브리지·내보내기·저장·기존 독립 기능은 보존한다. 대상 검사 없이 같은 함수명이 존재한다는 이유로 적용 완료로 판정하지 않는다.

## 회귀 예제와 검증

```mermaid
xychart-beta
 title "잠재 프로파일별 주요 변수 평균 비교"
 x-axis [P1,P2,P3]
 y-axis "평균 점수" 0 --> 5
 line "변수 A" [4.2,1.5,3.0]
 line "변수 B" [2.1,1.8,3.5]
 line "변수 C" [3.8,1.2,2.5]
```

검증 파일:

- `tests/mermaidAppearanceXY.test.cjs`: source roundtrip/데이터 보존, 악성·범위 초과·중복 설정 거부, M/L 데이터 꼭짓점 매핑.
- `tests/mermaidAppearanceXY.browser.cjs`: 실제 앱 main renderer/패널 클릭, mixed bar/line, -4/0/7, 계열별 독립 설정, 범례, 글자 스타일, 데이터 점, 저장·reload, 선택 초기화, 가로 막대, 390px, flowchart에 XY 미노출. 저장된 도표의 별도 preview형 컨테이너 렌더도 검사. 공급자/API 호출 없음. 로컬 Mermaid 테스트 스크립트와 marked를 route로 공급한다.
- `node --test tests/mermaidAppearanceXY.test.cjs tests/mermaidAppearanceCustom2.test.cjs tests/mermaidExtensions.test.mjs`: 15검사 통과.
- `node tests/mermaidAppearanceXY.browser.cjs`: Chrome headless 통과.
- `node tests/mermaidAppearanceCustom2.browser.cjs`: 기존 커스텀·숫자·좌표·내보내기·저장·가로 복수 계열·모바일 회귀 통과.
- `node --check` 신규 모듈/renderer/source, `git diff --check`, `npm run build`: 통과. 웹 빌드는 기존 chunk 크기 경고 있음.
- 증거: `artifacts/mermaid-xy-style-20261207/`의 mixed.svg/png, horizontal.png, mobile.png, profile.png. exported mixed.png 시각 확인: 막대 테두리·개별색·선 패턴·점·글자·범례 반영.

전체 PV/miniPV 앱 조작, 실제 NAS 문서 저장, 운영 사이트 캐시, Word/PDF/인쇄 출력은 미검증이다. 공통 renderer를 사용하는 경로는 적용 대상이지만 preview형 컨테이너 검사를 전체 PV UI 검증으로 간주하지 않는다. 곡선 등 native M/L 외 경로에서는 점·값 좌표를 추측하지 않는다. 기존 커스터마이즈 2 숫자 추가와 새 값 표시를 동시에 켜면 각 도구가 별도 숫자 레이어를 유지한다.

## Tauri 반영 계획

대기 ID `MDPRO-20261207-XY-PLOT-STYLE`. 상대 웹 이식과 실제 화면/저장/이미지 출력 검증이 선행이다. 신규 XY·선행 extensions 스크립트 및 source/renderer/index 자산이 Tauri frontend 산출물에 포함되는지 검사하고, 대상 `Docs/mdpro-development/TAURI_BUILD.md` 절차를 따른다. 네이티브 빌드·설치 앱은 사용자가 요청할 때 실행한다. 현재 대상 웹/프런트엔드/네이티브/설치/배포 모두 미실행.

## 다른 앱에서 다시 실행할 명령

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 작업해줘. AGENTS.md와
C:\CusorApps\Webdav_md\webdav-md\docs\mdpro-development\changes\2026-12-07-xy-plot-style.md 및
2026-12-07-mermaid-portable-extensions.md를 읽고, 도형 아래 XY 막대·선그래프 설정을 기능 단위로 이식해줘.
먼저 portable prepare/enhance와 저장 주석 호환을 확보하고, 계열별 막대색·테두리·두께·개별 막대색,
선 색·두께·패턴·데이터 점, 값 글자 표시·색·크기·위치·이동을 구현해줘.
원본 숫자와 이름, Viewer 브리지·저장·독립 UI를 보존하고 파일 전체 덮어쓰기는 하지 마.
복수 선/혼합 막대선/가로/음수0/저장 재열기/이미지 출력/모바일/기존 도구를 검증하고 문서·목록·Tauri 대기 상태를 갱신해줘.
이번 명령에는 Tauri 빌드·설치·배포를 포함하지 않아. 실제 미검증 경로를 구분해 보고해줘.
```
