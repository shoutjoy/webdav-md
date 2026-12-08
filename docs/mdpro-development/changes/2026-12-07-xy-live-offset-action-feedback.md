# 2026-12-07 값 글자 즉시 이동·초기화 버튼·적용 결과 알림

- 변경 ID: MDPRO-20261207-XY-LIVE-FEEDBACK
- 원본: `C:\CusorApps\Webdav_md\webdav-md`, 대상: `C:\CusorApps\md-viewerVscode\md_viewer`.
- 작성·확인: 2026-12-07, 미커밋. 대상 문서 사본 및 런타임 수정 없음.
- 상태: WebDAV 구현·Chrome 실제 화면·웹 빌드 검증. Viewer 읽기 비교만 수행. 상대 웹 이식/웹 검증/frontend 준비/네이티브 빌드/설치 앱 검증/배포 미실행.

## 요청과 완료 기준

선그래프 값 글자의 가로·세로 이동을 입력 중 즉시 반영하고, 선택 계열 초기화 버튼의 세로 줄바꿈을 해소한다. 추가 요청에 따라 ‘적용과 기록’의 초기화/코드에 적용/변경 기록 버튼 오른쪽에 결과 문구와 표시를 제공한다. 코드 적용으로 원래 도표가 다시 그려져도 완료 알림은 보인다.

사용자가 데이터 점은 ‘데이터 점 표시’를 누르면 정상적으로 나타난다고 정정했다. 점의 생성·좌표 해석·표시 토글 코드는 변경하지 않았다. 원본 데이터와 코드 적용/이전 코드 보관 계약도 유지한다.

## 실제 구현

- `mdpro/js/mermaid/appearance-xy.js`, `attach → field`: 기존 `change` 이벤트만으로는 입력 중 이동이 보이지 않고 전체 Mermaid 재렌더/컨트롤 재생성이 필요했다. x/y의 유효한 `input` 이벤트에서 현재 설정을 `clean`으로 검증하고 `wrapper.__mdvMermaidAppearance.xy`에 반영한 뒤 기존 `apply`를 호출한다. 입력 DOM을 교체하거나 포커스를 잃지 않는다. x/y의 `change`도 같은 미리보기를 사용하므로 한 입력을 마치고 다음 입력으로 이동할 때 재렌더 경합이 없다. 공백·범위 위반은 설정에 기록하지 않고 blur 시 기존 값으로 복원한다. 나머지 필드는 기존 경로 유지.
- 선택 초기화 버튼은 `trt-mermaid-btn`의 34px 고정 너비를 해제한다. `width:auto; min-height:36px; padding:8px 14px; justify-self:start; white-space:nowrap`과 전용 클래스로 한 줄의 텍스트 버튼으로 표시한다. 기존 선택 초기화 기능 유지.
- `mdpro/js/mermaid/mermaid_render.js`, `actionRow`: 각 버튼을 버튼+`role=status` 결과 문구 행으로 구성. 성공은 ✓, 실패는 ⚠. 코드 적용 성공은 `await MermaidAppearanceSource.apply` 완료 후에만 표시한다. 화면 우측 상단의 `#mdpro-mermaid-action-notice`는 body의 manual popover로 4.5초 표시한다. 도표 재렌더 및 스타일 패널의 top layer와 독립적이다. 연속 클릭 시 기존 알림/타이머를 교체한다. 초기화는 기존 `change`가 보고한 오류 상태를 확인한다.
- 변경 기록 버튼은 조회 완료/0건/닫힘/실패를 구분하고 조회 중 중복 클릭을 막는다. `appearance-source.js`의 `showHistory`가 기존 UI를 유지하면서 `{count}`, `{closed:true}`, `{error}`를 반환한다. 조회 실패를 완료로 표시하지 않는다.
- `mdpro/index.html` 및 `mdpro/Apps/PWA/service-worker.js`: XY/source/renderer 쿼리와 PWA 캐시를 갱신한다. 다른 작업에서 수정 중인 loader/캐시 항목을 보존했다. 신규 외부 의존성 없음.

## 상대 앱 대응표와 이식 순서

2026-12-07 실제 대상 읽기 확인:

| 원본 | 대상 실제 코드/차이 | 상태 |
| --- | --- | --- |
| `appearance-xy.js` | `js/mermaid/appearance-xy.js` 없음 | 선행 XY 스타일 이식 필요 |
| `mermaid_render.js` 적용과 기록 | 대상 `js/mermaid/mermaid_render.js`에 세 버튼과 `change` 존재. 성공 알림 없음, 초기화 필드 집합도 원본과 다름 | actionRow/결과만 기능 단위 적용 |
| `appearance-source.js` showHistory | 대상 `js/mermaid/appearance-source.js` 존재 | 조회 반환값 및 호출자 적응 필요 |
| index/PWA | 대상 index 및 Tauri 자산 구성 | 대상 loader/frontend 반영 확인 필요 |

전체 파일을 덮어쓰지 않는다. XY는 [선행 문서](2026-12-07-xy-plot-style.md)의 extensions/appearance 저장 연결을 먼저 이식한다. 결과 알림은 기존 브리지·저장·초기화 필드를 유지하면서 독립 이식할 수 있다. 이 문서의 존재는 대상 적용 완료를 의미하지 않는다.

## 값 이동·버튼 검증

- `tests/mermaidAppearanceXY.browser.cjs`: 첨부 BIC 값 `[315.6,288.9,275.4,292.1,310.8]`, 수치형 x축, native 데이터 라벨 설정을 사용한다. x=6/y=17 입력만으로 모든 라벨 좌표가 정확히 이동하고 포커스가 유지되는지 확인. 음수 x=-12/y=-9도 확인. 초기 구현에서는 첫 입력 blur에 따른 재렌더가 다음 입력과 경합해 검사가 실패했고, x/y change에서 재렌더를 제거한 후 통과했다.
- 선택 초기화 버튼 너비 120px 이상/높이 50px 이하 및 390px 화면 nowrap 검사. 기존 mixed bar/line, 독립 계열 설정, 점 표시, SVG/PNG 내보내기, 저장/reload, 가로 도표/flowchart 회귀 통과.
- 점 표시 자체는 사용자 정정대로 수정하지 않았으며 기존 회귀를 유지했다. 일반 BIC 예제의 기존 change 기반 이동 자체는 로컬에서 재현되지 않았으므로 모든 사용자 원문 조건의 원인이 확정됐다고 주장하지 않는다.

## 적용·기록 알림 검증

- 동일 Chrome 테스트에서 실제 버튼을 눌러 코드 적용/이전 코드 보관/재열기, 기록 0건/닫힘/1건 조회, 초기화 결과를 검사한다. 적용 실패는 함수에 모의 오류를 주입하여 성공 알림이 나오지 않는지 확인한다.
- 실제 앱에서 사용하는 Mermaid 11.14.0 공식 CDN 스크립트를 로컬 테스트에 공급해 실행, 통과. 기존 테스트는 marked도 로컬 route로 공급한다. NAS/API 요청은 없다.
- `node --test tests/mermaidAppearanceXY.test.cjs tests/mermaidAppearanceCustom2.test.cjs tests/mermaidExtensions.test.mjs`: 15 통과.
- `node --test tests/mermaidAppearanceSource.test.cjs tests/mermaidAppearanceTypes.test.cjs`: 11 통과.
- 추가 기존 `node tests/mermaidAppearanceSource.browser.cjs` 실행은 첫 ‘연결선 길이 늘리기’ 클릭에서 30초 시간 초과. 이 검사는 패널을 `#viewer`의 wrapper 내부에서 찾지만 현재 기본 플로팅 패널은 body로 이동한다. 이번 XY 브라우저 검사는 실제 플로팅 패널을 직접 찾아 코드 적용/기록/저장 재열기를 통과했다. 구형 source 브라우저 전체 시나리오는 미완료이며 검사 자체는 이번 범위에서 수정하지 않았다.
- 수정 JS 3개 `node --check`, `git diff --check`, `npm run build`: 통과. 기존 500kB chunk 크기 경고는 남아 있다.
- 증거: `artifacts/mermaid-xy-style-20261207/bic-fixed.png`, `action-feedback.png`, 기존 mixed/mobile/profile 출력. 우측 상단 체크 알림과 그래프 이미지를 시각 확인했다.
- 운영 배포/운영 캐시, 실제 NAS 저장, 전체 PV/miniPV 조작, Word/PDF/인쇄, 실기기 터치는 미검증. 테스트에서 저장은 앱 로컬 inDB/편집 문서 경로다.

## Tauri 반영 계획

대기 ID `MDPRO-20261207-XY-LIVE-FEEDBACK`. 선행 XY 웹 이식 및 실화면 검증 후 XY/source/renderer/index 자산을 대상 frontend에 포함한다. 웹 이식·검증·frontend 준비·native 빌드·설치 앱 검증 모두 미실행. 사용자가 빌드를 요청하면 대상 `Docs/mdpro-development/TAURI_BUILD.md`를 따른다. 이번 작업에서 Tauri 빌드·설치·배포하지 않았다.

## 다른 앱에서 다시 실행할 명령

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 AGENTS.md와
C:\CusorApps\Webdav_md\webdav-md\docs\mdpro-development\changes\2026-12-07-xy-live-offset-action-feedback.md,
2026-12-07-xy-plot-style.md를 읽고 값 글자 x/y 입력 즉시 이동, 선택 계열 초기화 한 줄 버튼,
적용과 기록의 버튼 오른쪽 결과와 재렌더 후에도 유지되는 우측 상단 체크/실패 알림을 이식해줘.
XY 선행 모듈·저장 연결을 확인하고 대상 초기화 필드·브리지·독립 기능을 유지해줘.
전체 파일 덮어쓰기 없이 BIC 좌표/연속 입력 포커스/음수 이동/390px/저장 재열기/
적용 성공·실패/기록 0건·조회·닫힘/초기화를 검증하고 문서·목록·Tauri 대기 상태를 갱신해줘.
점 표시 알고리즘은 수정 범위가 아니야. 이번 명령에 Tauri 빌드·설치·배포는 포함하지 않아.
```
