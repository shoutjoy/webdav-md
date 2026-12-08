# 2026-12-07 Jena Math 수식 클릭·크기 조절·보기 전환·하단 한 줄

- ID: MDPRO-20261207-JENA-MATH-PREVIEW-MODES
- 원본: C:/CusorApps/Webdav_md/webdav-md / 대상: C:/CusorApps/md-viewerVscode/md_viewer
- 작성/확인: 2026-12-07, 미커밋. 기존 미커밋 편집/교체 및 다른 작업 보존.
- 상태: WebDAV 구현·실제 격리 Chrome·웹 빌드 통과. Viewer 읽기 비교·미이식. Tauri frontend/native/설치·배포 미실행.

## 요청과 완료 기준

4번에 표시된 수식을 클릭하면 큰 수식창을 연다. 기존 제목 열기도 유지한다. 열린 창을 크기 조절할 수 있고 렌더링/수식/같이 보기로 전환한다. 추가 요청에 따라 문서 커서 위치에 삽입/교체하기/이미지로 삽입은 작은 화면을 포함해 한 줄에 배치한다. 버튼 자체는 삭제하지 않으며 긴 버튼 글자는 내부 줄바꿈 가능하다.

## 실제 구현

- `mdpro/index.html`: img2math-render에 role=button/tabindex/aria-haspopup/label을 추가. preview dialog의 상단에 data-math-preview-view=render/source/both 버튼 및 aria-pressed 상태를 추가. img2math-preview-panes 안에 기존 render content와 LaTeX textarea를 두고, 우하단에 pointer/키보드용 resize separator를 추가.
- `mdpro/js/app.js`: bindImg2MathPreviewControls는 미리보기 수식 클릭 및 Enter/Space를 openImg2MathPreviewWindow에 연결한다. 수식 DOM은 기존처럼 한 개만 사용하며 dialog로 이동/원위치 복원한다. 열린 동안 role/tabindex/열기 aria 속성을 해제하고 닫을 때 복원·포커스한다. 제목의 기존 열기 기능도 유지한다.
- setImg2MathPreviewView는 data-view와 버튼 aria-pressed를 일괄 갱신한다. 기본은 렌더링, 같은 세션의 마지막 보기 모드는 유지된다.
- LaTeX textarea input은 3번 result.value에 그대로 반영해 기존 renderImg2MathPreview 직렬 큐를 호출한다. 해당 함수는 result와 preview-source 값을 동기화하며 값이 같으면 덮어쓰지 않아 입력 caret을 유지한다. 수식 문법·MathJax 로더·문서 렌더링 파서는 추가/변경하지 않는다.
- resize handle: pointer capture로 마우스/터치 드래그, 방향키 20px 증감. CSS resize:both도 제공한다. 뷰포트 안에서 최소 min(360px,뷰포트-24px) × min(240px,뷰포트-24px)로 제한하고 크기는 세션 내 재열기에서 유지한다. 최대 크기 CSS는 작은 화면 전환에도 적용된다.
- `mdpro/css/style.css`: 렌더링/수식은 한 pane, 같이 보기는 데스크톱 좌우·600px 이하 상하 분할. 두 pane은 독립 스크롤이며 코드 textarea 자체 resize는 창 resize와 분리한다. 숨김 규칙은 요청한 보기 모드의 비선택 pane에만 적용한다. 헤더 보기/닫기 제어는 줄바꿈 가능.
- 하단 actions는 flex nowrap, 각 버튼 flex:1 1 0/min-width:0으로 같은 행을 유지한다. Dock/전체화면/기존 편집·교체/이미지 버튼 모두 보존한다.
- 캐시: index의 CSS/app JenaMathWindow=20261207-3, app mathEdit=20261207-2.

## 상대 앱 대응과 이식

| 원본 | Viewer 실제 대응 | 차이/상태 |
| --- | --- | --- |
| native img2math-preview-dialog/openImg2MathPreviewWindow | index.html img2math-preview-popup 및 js/app.js openImg2MathPreviewPopup | Viewer는 별도 popup/large 렌더 컨테이너와 이미지 삽입으로 보내기 버튼이 있음. native dialog 전체 복사 금지. 기존 이미지 보내기 제어를 유지하고 대상 popup에 모드·resize 추가 필요. 읽기 확인·미이식 |
| 단일 render DOM 이동/복원 | js/app.js img2math-preview-large 렌더 | 대상은 별도 큰 렌더다. 대상 큐/닫기/이미지 삽입 경로를 보존해 동기화해야 함. 미이식 |
| app/css/index actions | 대상 기존 버튼 구조 | 선행 jena-math-window 및 jena-math-inline-edit 이식 상태 확인 후 한 행 적용. 미이식 |

## 검증

- `node tests/jenaMathPreviewModes.browser.cjs`: PASS. 실제 Chrome/로컬 MathJax로 BIC 수식 클릭 열기, 수식 모드 원문, 코드 수정→3번 동기화, 같이 보기 분수 렌더, pointer drag 후 폭/높이 감소, 렌더링 전환, Escape/원위치, desktop 및 390px 하단 3개 같은 y좌표/가로 경계, 모바일 보기 버튼 가시성, 닫기 후 Enter 재열기 검증.
- 증거: `artifacts/jena-math-preview-modes-20261207/both-resized.png`, `bottom-row.png`, `mobile-both.png`. 같이 보기·resize 결과 시각 확인.
- `node tests/jenaMathWindow.browser.cjs`, `node tests/jenaMathEdit.browser.cjs`: 기존 수식창/Dock/fullscreen/390px/중복 수식 교체·stale 보호 PASS.
- `node --test tests/aiJenaUiContract.test.mjs`: 29/29 PASS.
- app.js/ai-chat.js syntax, git diff --check, npm run build PASS. 기존 큰 chunk 경고만 존재.
- 격리 fixture는 외부 AI/NAS 통신을 차단한다. fixture 앱 초기화 실패 toast는 실제 운영 동작 검증이 아니다. 실제 NAS/AI/설치 앱·OS 터치 하드웨어는 미검증. 이번은 수식 파서/PV/Word/PDF 출력 변경 없음.

## Tauri 대기

MDPRO-20261207-JENA-MATH-PREVIEW-MODES: Viewer 웹 이식 → 웹 검증 → frontend 준비 → Tauri/dist 자산 확인 → native 빌드 → 설치 앱 크기 조절/3모드/하단 한 줄 검증 필요. 이번 요청은 WebDAV 변경이며 대상 이식·빌드 미실행.

## 재명령 프롬프트

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-jena-math-preview-modes.md를 읽고, Jena Math 4번 수식 클릭으로 큰 창 열기, 마우스/터치/키보드 크기 조절, 렌더링/수식/같이 보기, 하단 삽입/교체/이미지 버튼 한 줄을 이식해줘. 대상은 img2math-preview-popup/large 별도 렌더 구조이므로 파일 전체를 덮어쓰지 말고 기존 이미지 삽입 보내기 등 모든 제어를 보존해줘. 선행 창/교체 기능 이식 상태를 확인하고 BIC·분수, 코드 동기화, resize, 닫기·재열기, 390px 버튼 좌표/가시성·기존 Dock/교체를 실제 브라우저에서 검증해줘. 문서/목록/Tauri 대기를 갱신하고 Tauri 빌드와 배포는 실행하지 마.
```
