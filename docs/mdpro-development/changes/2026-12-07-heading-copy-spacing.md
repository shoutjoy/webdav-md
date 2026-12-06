# 2026-12-07 제목 간격과 SHARE 복사 줄바꿈

- 변경 ID: MDPRO-20261207-HEADING-COPY-SPACING
- 원본: `C:/CusorApps/Webdav_md/webdav-md`
- 대상: `C:/CusorApps/md-viewerVscode/md_viewer`
- 작성·최종 확인: 2026-12-07. 구현 식별: 이번 변경 커밋의 `mdpro/js/app.js`, `prepareHeadingSpacingForCopy`.
- 상태: WebDAV 구현·Chrome 격리 검증·웹 빌드 완료. Viewer 비교만 수행, 웹 이식/웹 검증/frontend 준비/native 빌드/설치 앱 검증 미실행.

## 요청과 완료 기준

`#`부터 `######`까지 모든 제목 뒤에 한 줄 여백을 두고, 원문에 보이지 않더라도 SHARE 복사본에는 제목 앞에 실제 `<br>`이 포함되어야 한다. 제목 이후에도 `<br>`을 넣어 외부 사이트 스타일에 의존하지 않도록 한다. 기존 제목 앞뒤 `<br>`은 중복하지 않는다. 편집기와 저장 Markdown은 보존한다.

## 실제 구현과 이유

- `mdpro/js/app.js`: `prepareHeadingSpacingForCopy(html)`가 분리된 DOM에서 `h1,h2,h3,h4,h5,h6`의 인접 공백 텍스트를 건너뛰고 앞뒤 BR을 보장한다. Markdown의 `<p><br></p>`도 기존 줄바꿈으로 인정한다. 반복 적용해도 같은 결과이며 pre/code 내부는 제외한다.
- `copyViewFormattedToClipboard`: 기존 `htmlTransform` 이후 위 함수를 적용한다. 복사 사본을 화면 밖 DOM에 잠깐 넣어 브라우저 `innerText`로 일반 텍스트 줄바꿈과 표 탭을 얻고 즉시 제거한다. 이후 기존 `textTransform`을 실행한다. 표·수식 내부 구조와 원문은 변경하지 않는다. ClipboardItem 및 `execCommand` fallback 모두 같은 HTML을 사용한다.
- SHARE 일반 사이트/사용자 사이트/네이버/선택 사이트 복사는 기존 공통 함수 호출을 유지한다. 네이버의 HTML 변환 후 간격을 적용하고 일반 텍스트 변환에도 그 HTML을 전달한다. Google Docs와 보기 서식 복사도 공통 함수를 사용하므로 적용된다.
- `mdpro/css/style.css`: `#viewer.markdown-body :is(h1,h2,h3,h4,h5,h6)`에 `margin-top: 1lh; margin-bottom: 1lh`을 적용한다. 화면에서는 태그 문자를 보이지 않고 한 줄 간격을 제공한다.
- `mdpro/index.html`: app.js/style.css 쿼리 갱신. `mdpro/Apps/PWA/service-worker.js`: 캐시 `20261207-heading-spacing-1`.
- `tests/headingCopy.browser.cjs`: 실제 Chrome 클립보드를 사용하는 격리 검증. 새 의존성 없음.

```js
html = prepareHeadingSpacingForCopy(html); // 사이트별 HTML 변환 후
// 일반 텍스트를 복사 HTML에서 얻고 기존 textTransform을 이어 실행
```

## 상대 앱 차이와 이식

대상 `js/app.js`의 `copyViewFormattedToClipboard()`를 읽어 확인했다. 대상은 `getViewerHtmlWithoutInteractiveControls()`로 복사 HTML을 취득한다. WebDAV는 `viewer.innerHTML`을 사용한다. 대상의 컨트롤 제거 로직을 보존하고, 그 결과에 간격 함수를 추가해야 한다. `app.js` 전체를 덮어쓰지 않는다. 대상의 CSS 선택자, 스크립트 버전과 캐시는 별도 확인이 필요하다. 대상 런타임·문서 사본은 수정하지 않았다.

## 검증

- `node tests/headingCopy.browser.cjs`: 통과. h1–h6 앞뒤 BR, 기존 대문자 BR/문단 BR/공백, 반복 적용, 실제 HTML/plain 클립보드 읽기, 복사 HTML의 붙여넣기 DOM, 제목 뒤 일반 텍스트 빈 줄, 보기 1lh 간격, 원문/코드/표 보존, 변환 콜백, 권한 거부 시 fallback 전달을 확인했다.
- 첫 CSS 로딩 검사는 stylesheet import의 격리 URL 처리로 실패해 테스트에서 외부 import를 제외했다. 이후 간격 비교는 브라우저 소수점 반올림 허용, Windows 클립보드는 CRLF 정규화를 적용해 최종 통과했다.
- `node --check mdpro/js/app.js`, `git diff --check`: 통과.
- `node --test tests/aiJenaUiContract.test.mjs`: 29개 통과.
- `npm run build`: 통과. 기존 번들 크기 경고 있음.
- 실제 전체 앱 SHARE 버튼·네이버/Google Docs 운영 사이트의 붙여넣기는 미검증. 사이트가 HTML을 다시 가공하면 결과가 달라질 수 있다. fallback 실제 OS 클립보드는 이번 검사에서 모의 처리, Clipboard API HTML/plain은 실제 Chrome 클립보드로 확인했다. PDF/DOCX/PV/수식 파이프라인은 수정하지 않았으며 별도 출력 검증 미실행.

## Tauri 반영 계획

MDPRO-20261207-HEADING-COPY-SPACING을 빌드 대기 목록에 등록한다. 대상 `js/app.js`, `css/style.css`, 스크립트/캐시를 개별 이식하고 웹 검증 후 frontend를 준비한다. 빌드 요청 시 대상 `Docs/mdpro-development/TAURI_BUILD.md`를 따르고 Tauri/dist 자산 및 설치 앱 SHARE 붙여넣기를 확인한다. 이번에는 WebDAV 웹 빌드만 실행했다.

## 재명령용 프롬프트

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 AGENTS.md와 WebDAV의
C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-heading-copy-spacing.md를 읽고
제목 h1~h6의 앞뒤 줄바꿈과 SHARE 복사 간격을 대상 구조에 맞춰 이식해줘.
getViewerHtmlWithoutInteractiveControls와 기존 네이버 HTML/text 변환을 보존하고
전체 파일 덮어쓰기 없이 prepareHeadingSpacingForCopy 및 복사 처리만 적응해줘.
원문 보존, 기존 BR 중복 방지, 실제 HTML/plain 클립보드, fallback, 보기 간격을 검증하고
문서·목록·Tauri 대기 상태를 갱신해줘. Tauri 빌드는 별도 요청 전 실행하지 말아줘.
```
