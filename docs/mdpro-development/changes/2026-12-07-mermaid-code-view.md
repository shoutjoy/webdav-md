# 2026-12-07 Mermaid 코드보기

- 변경 ID: MDPRO-20261207-MERMAID-CODE-VIEW
- 원본: C:\CusorApps\Webdav_md\webdav-md / 대상: C:\CusorApps\md-viewerVscode\md_viewer
- 작성·확인: 2026-12-07. 미커밋 로컬 변경. 상대 문서 사본 없음.
- 상태: WebDAV 구현·실제 로컬 Chrome·웹 빌드 통과. Viewer 읽기 비교만 수행, 웹 이식·frontend 준비·native 빌드·설치 앱 검증·배포 미실행.

## 요청과 구현

고정형 Mermaid 도표의 다크/라이트 버튼 바로 오른쪽에 `코드보기`를 추가했다. 기본 접힘이며 클릭하면 도표 위에 원본 텍스트가 나타난다. 열리면 `코드접기`, 다시 클릭하거나 코드 영역에서 Escape를 누르면 접히고 Escape는 버튼으로 초점을 돌린다. 도표별 독립 상태이며 문서 저장 내용은 바꾸지 않는다. 기존 축소/확대/배율/스타일/맞춤/SVG/PNG/DN/테마 버튼을 보존한다. 좁은 화면에서는 기존 flex-wrap으로 줄바꿈한다.

- `mdpro/js/mermaid/mermaid_render.js`: `injectMermaidControlsStyle()`에 버튼·패널·다크 스타일 추가. `addFixedMermaidControls()`에서 테마 버튼 다음 버튼과 section/pre/code 생성, aria-controls/expanded와 Escape 처리. source는 펼칠 때 `data-mermaid-original-source || data-mermaid-source`를 `textContent`로 넣어 HTML·주석을 원문 그대로 표시한다. 길면 320px 높이 코드 영역 내부 스크롤, 선택/복사 가능.
- 같은 파일 `buildMermaidNodeFromCode()`에 `if (codeEl.closest('.trt-mermaid-code-panel')) return null;` 추가. 관찰자가 코드보기의 pre/code를 도표로 다시 변환하는 것을 막는다. 이 보호 없이 코드가 중첩 도표로 변하는 것을 시각 확인 후 수정했다.
- `mdpro/index.html`: mermaid_render.js 쿼리 `codeView=20261207-1` 추가.
- `mdpro/Apps/PWA/service-worker.js`: 캐시 버전 `20261207-mermaid-code-view-1`. 같은 파일의 다른 작업을 보존한다. 새 의존성 없음.
- 코드 패널은 `.trt-mermaid-fixed-controls` 내부에 둔다. 기존 HTML 내보내기의 도구 제거 대상에 포함된다. 인쇄/PDF 파이프라인과 수식 파서는 수정하지 않았다. 실제 인쇄/PDF 출력은 미검증.

## 상대 앱 비교·이식

| WebDAV | Viewer 실제 대응 | 차이·선행 조건 | 상태 |
| --- | --- | --- | --- |
| mdpro/js/mermaid/mermaid_render.js의 addFixedMermaidControls / injectMermaidControlsStyle / buildMermaidNodeFromCode | js/mermaid/mermaid_render.js의 동명 함수 | 대상에도 고정형 도구와 테마 버튼, 원본 source 속성 존재. 대상 고유 스타일·내보내기·브리지를 보존하고 코드보기 부분만 추가. 원문 재렌더 제외 guard 필수 | 읽기 비교, 미이식 |
| mdpro/index.html / Apps/PWA/service-worker.js | 대상 index.html 및 별도 빌드 자산 경로 | WebDAV 캐시 문자열을 통째로 복사하지 말고 대상 자원·Tauri 경로 확인 | 미적용 |

## 검증

- `node artifacts/mermaid-code-view-check.cjs`: 실제 로컬 HTTP 앱과 Chrome headless 사용. 기존 Mermaid 테스트의 로컬 Mermaid/marked 대체를 사용하며 운영 CDN/배포는 검사하지 않음.
- 통과: 기본 접힘, 테마 버튼 다음 순서, 클릭 시 주석/HTML 포함 원문 일치, HTML 미실행, 두 도표 독립, 테마 전환 중 코드 유지, Escape·초점, 반복 토글, 390px 기존 모든 버튼 노출, 500ms 관찰 후 원문 유지·중첩 도표 없음.
- 증거: `artifacts/mermaid-code-view-20261207/mobile.png`, `desktop.png`. mobile 이미지를 직접 열어 원문과 도표 동시 표시 확인.
- `node --check mdpro/js/mermaid/mermaid_render.js`, `git diff --check`, `npm run build`: 통과. 빌드는 기존 큰 chunk 경고 있음.
- PV 별도 UI·실기기·운영 사이트·실제 인쇄/PDF·Viewer·설치 앱 검증은 미실행. 유동형 도표의 기존 도구는 변경하지 않음.

## Tauri 반영 계획과 재명령

대기 목록 ID: MDPRO-20261207-MERMAID-CODE-VIEW. 대상 웹에 부분 이식 후 웹 검증, frontend 준비, native 빌드, 설치 앱 검증을 각각 기록한다. 현재 빌드 요청 없으며 Tauri 빌드는 수행하지 않았다.

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 작업해줘. AGENTS.md와 C:\CusorApps\Webdav_md\webdav-md\docs\mdpro-development\changes\2026-12-07-mermaid-code-view.md를 읽고 고정형 Mermaid 테마 버튼 오른쪽 코드보기/코드접기를 대상 구조에 맞춰 이식해줘. 원본 속성과 고정형 컨트롤을 확인하고 전체 파일 덮어쓰기 없이 패널 재렌더 제외, textContent 안전 표시, Escape·초점, 두 도표 독립, 모바일 기존 버튼과 다크 모드를 검증해줘. 대상 기술문서·목록·Tauri 대기 상태도 갱신해줘. Tauri 빌드와 배포는 실행하지 말고 미검증 항목을 구분해줘.
```
