# 2026-12-07 Jena Math 텍스트 가져오기·수식창·우측 Dock

- 변경 ID: MDPRO-20261207-JENA-MATH-WINDOW
- 원본: C:/CusorApps/Webdav_md/webdav-md, 대상: C:/CusorApps/md-viewerVscode/md_viewer
- 작성·확인: 2026-12-07, 미커밋. 다른 작업의 기존 수정은 유지.
- 상태: WebDAV 구현·격리 Chrome 검증·웹 빌드 완료. Viewer 읽기 비교만 수행, 이식/프런트엔드 준비/네이티브 빌드/설치/배포 미실행.

## 요청과 완료 기준

1번의 수식화할 텍스트 가져오기는 유지한다. 3번에는 별도 선택 텍스트 가져오기를 추가해 결과 textarea에 직접 넣고 재렌더한다. AI 요청은 실행하지 않는다. 4번 제목 버튼은 큰 수식 미리보기 창을 연다. 상단 오른쪽에 전체화면/Dock/닫기를 순서대로 두고, Dock은 문서 폭을 줄여 오른쪽에 분할한다. 기존 이미지/클립보드/모델/인식/LaTeX 수정/문서 삽입/이미지 삽입/플로팅 이동·크기 조절 컨트롤은 유지한다.

## 실제 구현

- `mdpro/index.html`: `img2math-import-result`, `img2math-preview-open`, `img2math-fullscreen`, `img2math-dock`, native `img2math-preview-dialog` 추가. CSS/app.js URL에 `jenaMathWindow=20261207-1` 추가.
- `mdpro/js/app.js`: `importSelectedLatexIntoImg2Math()`는 기존 `getImg2MathSelectedDocumentText()`의 문서 선택/기억한 선택을 결과 입력에 넣고 기존 직렬 `renderImg2MathPreview()`를 호출한다. 1번의 `importSelectedTextIntoImg2Math()`와 분리되어 입력 목적이 유지된다.
- `openImg2MathPreviewWindow()`는 기존 렌더 DOM을 dialog로 이동해 동일 MathJax 큐를 사용한다. close/Escape 때 `restoreImg2MathPreview()`가 원래 위치로 복원한다. 새로운 파서나 수식 정규화는 추가하지 않는다. 큰 행렬은 스크롤로 원본 크기 열람 가능.
- `setImg2MathWindowMode()`는 floating/dock/fullscreen 상태, 버튼 텍스트와 aria-pressed, body 분할 클래스를 일괄 갱신한다. floating inline 위치/크기는 보존한다. `updateImg2MathDockBounds()`는 문서 영역 경계를 읽으며 resize/ResizeObserver로 갱신한다. Dock/fullscreen에서 기존 창 이동/resize 입력을 막는다.
- `mdpro/css/style.css`: Dock 폭 min(640px,48vw), 600px 이하 52vw. `#drop-zone`의 padding-right로 문서 실제 콘텐츠 폭을 확보한다. 전체화면은 앱 뷰포트 전체. 각 창에서 버튼 줄바꿈과 내용 스크롤을 유지한다. 닫으면 분할 클래스 해제, 재열면 마지막 창 모드를 복원한다. 상태는 세션 메모리에만 유지한다.
- `tests/jenaMathWindow.browser.cjs`: 기존 Chrome 로컬 자산 라우팅 fixture를 이용한 UI 회귀.

## 상대 앱 대응표와 이식 순서

| WebDAV | Viewer 실제 대응 | 차이·상태 |
| --- | --- | --- |
| js/app.js importSelectedTextIntoImg2Math | js/app.js 동명 함수 | Viewer는 기존 가져오기가 이미 result에 넣는 방식. WebDAV의 1번 입력 가져오기를 그대로 덮어쓰면 안 됨. 1·3번 목적을 명시해 연결 필요. 미이식 |
| renderImg2MathPreview | js/app.js 동명 함수 | Viewer 독립 구현 존재. 대상 큐/로더를 먼저 확인하고 기존 DOM 재사용 방식만 이식. 미이식 |
| index.html/style.css/setImg2MathWindowMode | 대상 index.html/css/style.css 및 신규 함수 | 대상 문서 영역·기존 Dock 예약 공간의 조합 확인 필요. 전체 파일 복사 금지. 미이식 |

## 회귀 예제와 검증

- `node tests/jenaMathWindow.browser.cjs`: PASS. 실제 headless Chrome에서 편집 문서 선택 → 3번 가져오기 → MathJax 분수 표시, 4행 확률행렬 → 큰 dialog 표시/MathJax 오류 없음 → Escape로 원위치 복원 및 Jena Math 유지, 문서 오른쪽 경계 ≤ Dock 왼쪽 경계, 전체화면/해제·입력 보존, 390px에서 6종 버튼 가로 경계와 스크롤 접근, 닫기 후 문서 분할 해제.
- 증거: `artifacts/jena-math-20261207/{dock,formula-window,mobile}.png`. 분수와 사용자 이미지의 구조에 해당하는 확률행렬 실제 렌더를 시각 확인했다.
- `node --test tests/aiJenaUiContract.test.mjs`: 29/29 통과.
- `node --check mdpro/js/app.js`, `node --check mdpro/AI_App/aiChat/ai-chat.js`, `git diff --check`: 통과.
- `npm run build`: 통과, 기존 500kB 이상 chunk 경고 존재.
- 테스트는 외부 통신을 차단한 로컬 자산 fixture다. 공급자 연결 실패 및 앱 초기화 실패 toast가 fixture 화면에 존재하며 실제 NAS 로그인/모델 요청/인식 품질을 검증한 것은 아니다. 실제 AI·이미지 변환/저장 회귀·운영 서버·PV·설치 앱은 미검증. 문서 공통 렌더러/PV/내보내기는 이번에 수정하지 않았다.

## Tauri 반영 계획

Viewer 이식 후 index.html/js/app.js/css/style.css 및 테스트를 대상 구조에 맞게 준비한다. 대상 TAURI_BUILD.md를 읽고 웹 검증 → frontend 자산 준비 → Tauri/dist 자산 확인 → native 빌드 → 설치 앱의 가져오기/행렬 창/Dock/전체화면/닫기를 각각 검증한다. 이번 요청에는 대상 이식과 빌드가 없으며 수행하지 않았다. 대기 목록 ID: MDPRO-20261207-JENA-MATH-WINDOW.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-jena-math-window.md를 읽고 Jena Math 1번 입력 가져오기 보존, 3번 결과 직접 가져오기, 4번 큰 수식창, 상단 우측 전체화면/Dock/닫기, 문서와 우측 분할 Dock을 대상 구조에 맞게 이식해줘. 대상 기존 가져오기는 이미 result에 연결된 차이가 있으니 전체 파일을 덮어쓰지 말고 기존 모델/이미지/삽입 기능을 보존해줘. 분수·4행 확률행렬·Escape·모드 전환·390px 컨트롤·닫기 후 문서 폭을 실제 브라우저에서 확인하고 문서/목록/Tauri 대기를 갱신해줘. Tauri 빌드와 배포는 실행하지 말고 미검증 범위를 구분해줘.
```
