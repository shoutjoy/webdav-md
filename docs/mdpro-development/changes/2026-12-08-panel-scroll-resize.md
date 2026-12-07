# 2026-12-08 MDPRO 스크롤바와 창 크기 조절 영역 분리

- 변경 ID: MDPRO-20261208-PANEL-SCROLL-RESIZE
- 원본: `C:\CusorApps\Webdav_md\webdav-md` / 대상: `C:\CusorApps\md-viewerVscode\md_viewer`
- 작성·확인: 2026-12-08, 미커밋. 문서 사본은 원본 `docs/mdpro-development/changes/`에만 작성.
- 상태: WebDAV 구현·Chrome 자동 UI 검증·웹 빌드 완료. Viewer 읽기 비교만, 이식/대상 웹 검증/frontend 준비/native 빌드/설치 앱/운영 배포 미실행.

## 요청과 완료 기준

문서 스크롤 손잡이 위에서는 호버 후 휠 및 손잡이 드래그가 스크롤을 처리하고, 스크롤바가 없는 바깥 가장자리에서 창 크기를 조절한다. 호버만으로 문서가 자동 이동하는 기능은 추가하지 않는다. 편집/보기, 원문, 기존 도구 모음과 창 이동/크기 조절 기능은 보존한다.

## 실제 구현

원인은 iframe 내부 스크롤 코드가 아니라 React 부모의 `.panel-resize-handle.is-right`였다. 이 요소는 z-index 30, 폭 12px로 iframe 오른쪽을 덮어 내부 스크롤바의 마우스 입력을 가로챘다. 내부 z-index를 올려도 부모 문서 위로 나올 수 없다.

`src/index.css`에서 `.mdpro-stage:has(> .panel-resize-handle):not(.is-app-fullscreen) > .mdpro-workspace`에 `box-sizing:border-box; padding:0 18px 18px 12px`를 적용했다. 좌측 12px, 우측/아래 18px 공간 안에서 기존 조절 핸들을 사용한다. 18px 모서리까지 iframe에서 분리하므로 스크롤바 전체 길이와 하단 도구가 덮이지 않는다. iframe의 크기는 flex로 남은 공간을 사용한다. 조절 핸들이 없는 창과 `.is-app-fullscreen`에는 여백을 적용하지 않는다. 기존 요소/ID/바인딩/저장 구조 변경 없음. 새 의존성 없음. React CSS 번들 해시로 갱신되므로 MDpro PWA 내부 자산 버전 변경 없음.

## 상대 앱 대응과 이식 순서

- WebDAV `src/components/MdproEditor.jsx`는 `.mdpro-stage` 안에 React `PanelResizeHandles` 및 MDpro iframe을 함께 배치한다. `src/usePanelWindows.js`가 부모 pointer 이벤트를 처리한다. 이번 수정은 이 구조에 한정한다.
- Viewer 실제 `css/style.css`, `index.html`을 읽기 검색했다. 이미지/표 resize 핸들은 있으나 부모 React `.panel-resize-handle` 구조는 검색되지 않았다. Viewer `css/document-scrollbar.css`도 해당 경로에 없다. 이름이 유사한 이미지/표 핸들에 이 CSS를 복사하면 안 된다.
- Viewer에서 창 테두리와 스크롤바가 겹치는지 먼저 확인하고, 실제 부모/스크롤 컨테이너 구조에 맞춰 겹침이 있을 때만 공간을 확보한다. 전체 CSS/JS 덮어쓰기 금지. 대상 런타임 수정 없음.

## 회귀 예제와 검증

- `npm run build`: 성공. 기존 500kB 초과 청크 경고 있음.
- `node tests/panelScrollbarResize.browser.cjs`: Chrome headless 실제 빌드 파일/부모 React/내부 iframe 사용. NAS는 가짜 응답이며 실제 NAS 접속 검증 아님.
- 150개 단락 문서, 1440/800/390px 각각 편집/보기 6조합: 부모 hit-test가 스크롤 핸들 위치에서 iframe을 반환, 손잡이 위 wheel로 scrollTop 증가, 손잡이를 잡아 트랙 밖으로 이동해도 scrollTop 증가. 모두 통과.
- 부모 오른쪽 빈 가장자리 hit-test 및 드래그 후 실제 패널 폭 감소: 통과.
- 증거: `artifacts/panel-scroll-resize-20261208/after.png`. 스크롤바와 외곽 핸들 분리 화면 확인.
- `git diff --check`: 통과. diff에서 기존 컨트롤 제거·숨김 추가 없음.
- A4/실제 NAS/설치 앱/운영 배포 별도 검증 미실행. hover는 휠 입력을 받는 상태이며 무입력 자동 스크롤 없음.

## Tauri 반영 계획

대기 ID `MDPRO-20261208-PANEL-SCROLL-RESIZE`. 현재 변경은 WebDAV React 호스트 CSS이므로 Viewer에 직접 포함할 자산은 없다. 대상 구조 확인 후 필요한 경우 웹 코드 적응 및 브라우저 검증을 선행하고, 별도 빌드 요청 시 Viewer `Docs/mdpro-development/TAURI_BUILD.md`에 따라 frontend/native/설치 검증을 각각 수행한다. 이번 Tauri 빌드 요청 없음.

## 다른 앱에서 다시 실행할 명령

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 AGENTS.md와 C:\CusorApps\Webdav_md\webdav-md\docs\mdpro-development\changes\2026-12-08-panel-scroll-resize.md를 읽어줘. 창 크기 조절 영역이 문서 스크롤 손잡이를 덮는지 실제 구조를 확인하고, 겹칠 때만 대상 구조에 맞춰 분리해줘. WebDAV React CSS를 전체 복사하지 말고 스크롤 핸들 hover+wheel/드래그 및 핸들이 없는 바깥 가장자리 resize를 편집/보기와 좁은 화면에서 검증해줘. 기존 기능과 원문을 보존하고 이식 문서/목록/Tauri 대기 상태를 갱신해줘. Tauri 빌드와 배포는 이번 명령 범위에 포함하지 않아.
```
