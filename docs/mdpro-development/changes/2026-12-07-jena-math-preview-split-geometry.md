# 2026-12-07 수식 편집 즉시 해제·상하/좌우 분할·미리보기 이동과 8방향 크기 조절

- ID: MDPRO-20261207-JENA-MATH-SPLIT-GEOMETRY
- 원본: C:/CusorApps/Webdav_md/webdav-md / 대상: C:/CusorApps/md-viewerVscode/md_viewer
- 2026-12-07 작성·검증, 미커밋. 기존 작업 보존.
- 상태: WebDAV 구현·격리 Chrome·29검사·웹 빌드 완료. Viewer 읽기 비교만·미이식. frontend/native/설치·배포 미실행.

## 요청과 완료 기준

수식의 편집 버튼은 수식/버튼 영역에서 벗어나면 즉시 사라진다. 같이 보기는 상하가 기본이며 좌우로 전환할 수 있다. 분할선을 움직여 렌더 영역을 넓힐 수 있고 수식 전체를 보이는 영역에 맞춘다. 후속 요청으로 미리보기 제목줄 이동, 약 700×340px 기본 크기, 상하좌우 및 모서리 크기 조절을 추가한다. 기존 렌더링/수식/같이 보기, 코드 동기화, 하단 한 줄, Dock/편집/교체를 유지한다.

## 구현 코드와 이유

- `mdpro/js/app.js` bindDocumentMathEditing: 350ms timer를 제거하고 pointerout/focusout에서 수식 또는 편집 버튼으로 이동하는 경우만 유지한다. document pointermove도 수식/버튼 밖이면 즉시 hide한다. 버튼 위치는 수식 우측 경계에 4px 겹치게 두어 버튼으로 가는 빈 간격 때문에 클릭이 불가능해지는 것을 막는다.
- `setImg2MathPreviewLayout`: dialog data-layout=vertical/horizontal, 상하/좌우 버튼 aria-pressed, separator 방향을 갱신한다. 기본 HTML은 vertical이며 상하/좌우 선택은 세션 내 유지한다.
- `bindImg2MathPreviewControls`: 같이 보기에서만 배치 선택을 표시한다. divider pointer capture로 분할 비율 15~85%, 기본 렌더 65%/원문35%를 조절한다. 방향키는 배치에 맞춰 5%씩 조절한다.
- `fitImg2MathPreview`: 기존 렌더 결과의 SVG 또는 CHTML mjx-math 실제 가로/세로 크기를 읽어 최대 18px 기준 표시 배율을 조절한다. 수식 TeX/파서/전역 렌더링은 바꾸지 않는다. 창/분할 크기는 ResizeObserver와 requestAnimationFrame, typeset 완료에서 재측정한다. 큰 식은 전체가 보이도록 축소되므로 작은 pane에서는 글자가 작아질 수 있으며 pane/창을 넓혀 읽을 수 있다. 창 닫기 시 font-size 사본 스타일을 제거한다.
- `openImg2MathPreviewWindow`: 첫 기본 700×340px(뷰포트-24px 한도), 중앙 배치. 이후 세션 내 창 위치/크기를 유지하되 매번 재열기 시 현재 뷰포트에 clamp한다. 데스크톱에서 닫고 모바일 폭으로 바꾼 경우 이전 left 때문에 화면 밖으로 나가지 않게 한다. 초기 보기 모드는 기존 렌더링이며 같이 보기 기본 배치는 상하다.
- header pointer capture로 이동한다. 버튼/input 등 조작은 이동 시작에서 제외한다. 공통 applyBounds로 12px 여백/최소360×240/최대 뷰포트를 제한한다. 각 변/모서리 pointer resize는 맞은편 변을 고정하며 방향키20px 조절도 지원한다. 브라우저 native resize 대신 명시 8개 핸들로 통일한다.
- `mdpro/index.html`: 상하/좌우 버튼, 8px divider, 기존 se 핸들에 추가 n/s/e/w/ne/nw/sw 핸들. aria 방향/현재비율/핸들 이름 포함.
- `mdpro/css/style.css`: 상하는 3행, 좌우는 3열의 grid를 사용하며 가운데 8px divider. 좁은 화면에서도 사용자가 고른 좌우/상하를 유지한다. 모든 pane은 min-size:0 및 스크롤 fallback, 수식 전체 배율 적용. 미리보기는 fixed/inset:auto/margin:0으로 이동 좌표를 소유한다. 기존 하단 3버튼 한 줄 유지.
- 캐시: CSS/app jenaMathWindow=20261207-5, app mathEdit=20261207-4.

## 상대 앱과 이식

| 원본 | Viewer 대응 | 차이·상태 |
| --- | --- | --- |
| native dialog / 단일 render 이동 | index.html img2math-preview-popup/large, js/app.js openImg2MathPreviewPopup | Viewer는 별도 큰 렌더와 이미지 삽입으로 보내기 제어. 대상 고유 DOM/queue/이미지 버튼을 보존하고 layout·geometry만 적응 필요. 읽기 확인·미이식 |
| bindDocumentMathEditing | 대상 수식 편집 관련 선행 적용 확인 필요 | 선행 2026-12-07-jena-math-inline-edit 이식 필요. 타이머 제거 및 버튼 이동 경로를 대상에서 확인. 미이식 |
| fitImg2MathPreview / divider | 대상 큰 렌더 DOM | 대상 실제 출력 SVG/CHTML 확인 후 렌더 완료 큐와 resize observer 연결. 전체 app/css/index 복사 금지. 미이식 |

선행 문서: jena-math-window, jena-math-inline-edit, jena-math-preview-modes 및 MATH_RENDER_RULES. 이번 변경은 수식창 표시/조작에 한정되어 공통 문서/PV/출력 파서의 변경은 없다.

## 검증

- `node tests/jenaMathEdit.browser.cjs`: 수식 hover 후 다른 곳 pointer 이동 직후 button.hidden 확인, 중복 수식 편집/교체/문서 변경 보호 PASS.
- `node tests/jenaMathPreviewSplit.browser.cjs`: 상하 기본, 상하 키보드 divider, 좌우 pointer divider로 렌더 폭 증가, 확률행렬 우측 끝이 pane 내부, 창 크기·보기 모드·모바일·하단 한 줄 회귀 PASS.
- `node tests/jenaMathPreviewGeometry.browser.cjs`: 기본700×340, 확률행렬 SVG의 사방 경계가 pane 내부, header 이동, n/s/e/w/ne/nw/sw/se 각각 크기 증가, 모바일 재열기 경계 PASS.
- 기존 `jenaMathPreviewModes.browser.cjs`, `jenaMathWindow.browser.cjs`, `jenaMathEdit.browser.cjs` PASS. 단일 렌더/코드 동기화/Escape/Dock/fullscreen/390px/교체 보존.
- `node --test tests/aiJenaUiContract.test.mjs`: 29/29 PASS. app.js/ai-chat.js syntax, git diff --check, npm run build PASS. 기존 큰 chunk 경고 존재.
- 증거: `artifacts/jena-math-preview-split-20261207/{stacked-matrix,horizontal-matrix}.png`, `artifacts/jena-math-preview-geometry-20261207/{default-whole-matrix,moved-resized}.png`. 기본 전체 행렬을 시각 확인했다.
- 로컬 자산 격리 Chrome fixture는 실제 MathJax SVG를 사용한다. 운영 CHTML 코드 경로는 지원하나 실제 CHTML 엔진 배율은 미검증. 실제 NAS/AI/OS 터치 하드웨어/Word/PDF/설치 앱 미검증. fixture 기존 초기화 실패 toast는 운영 앱 전체 검증 증거가 아니다.

## Tauri 대기

MDPRO-20261207-JENA-MATH-SPLIT-GEOMETRY: Viewer 웹 이식/검증 → frontend 준비 → Tauri/dist 확인 → native 빌드 → 설치 앱 이동/8방향/분할/전체 수식/즉시 hover 해제 검증 필요. 대상 수정·Tauri 빌드·배포 미실행.

## 재명령 프롬프트

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-jena-math-preview-split-geometry.md 및 선행 Jena Math 문서들을 읽어줘. 수식 편집 버튼의 마우스 이탈 즉시 숨김, 같이 보기 상하 기본/좌우 전환과 분할선 비율 조절, 미리보기 기본700×340·수식 전체 표시 배율·제목줄 이동·상하좌우/모서리8방향 resize를 대상 구조에 맞게 이식해줘. 대상 popup/large 및 이미지 삽입 보내기와 기존 편집/교체/한 줄 하단 버튼을 보존하고 전체 파일을 덮어쓰지 마. 실제 대상 SVG/CHTML로 확률행렬 전체 경계, 원문 동기화, 8방향 resize/이동, 상하좌우 divider, 390px 재열기 및 hover 즉시 해제를 검증하고 문서/목록/Tauri 대기를 갱신해줘. Tauri 빌드와 배포는 실행하지 마.
```
