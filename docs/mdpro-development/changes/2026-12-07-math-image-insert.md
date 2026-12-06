# 2026-12-07 수식 이미지 PNG 오류·입력 지우기·삽입창 UI

후속 수정: [실제 CHTML 이미지 전달·성공 후 닫기](2026-12-07-math-image-transfer-chtml.md)에서 화면 SVG 가정을 제거하고 CHTML 실엔진으로 검증했다.

- 변경 ID: MDPRO-20261207-MATH-IMAGE-INSERT
- 원본/적용: C:/CusorApps/Webdav_md/webdav-md. 비교: C:/CusorApps/md-viewerVscode/md_viewer (읽기만 수행).
- 작성·확인: 2026-12-07. 미커밋. 기존 다수 미커밋 작업은 보존.
- WebDAV 구현·Chrome 검증·웹 빌드 완료. Viewer 이식/프런트엔드/Tauri native/설치·배포 미실행.

## 요청과 완료 기준

사용자 스크린샷의 Probability Matrix가 이미지 삽입창으로 전달될 때 글자가 겹치고 가장자리가 잘리는 문제를 수정한다. 입력 이미지를 지울 수 있어야 하며 이미지 삽입창 글자가 주변 도구창과 비슷한 크기여야 한다.

기존 기능 목록: 업로드·파일선택·드롭·붙여넣기, 스케치그림판, Crop, imgBB 업로드, 문서내부저장, Gallery 새창, toPC, 캡쳐도구, URL 입력, Markdown/HTML 삽입, 삽입 후 닫기, 내부 저장 링크/삭제, 그림 캡션 형식/번호/설명/삽입, Dock·닫기·이동·리사이즈. 이를 모두 보존하고 이미지 지우기 버튼을 추가한다. 지우기는 현재 입력만 초기화하며 이미 저장된 DB 이미지나 본문의 이미지를 삭제하지 않는다.

## 실제 구현과 이유

- `mdpro/js/app.js`: `insertImg2MathPreviewAsImage`가 html2canvas로 스크롤 영역 전체를 캡처하던 부분을 `rasterizeImg2MathSvg(preview)`로 교체. 화면 캡처는 MathJax 보조 MathML까지 그리거나 긴 수식을 뷰포트에 자를 수 있다. 실제 MathJax SVG 하나만 복제해 전체 크기를 사용하고 외부 glyph use 참조를 defs에 포함한 standalone SVG를 Image.decode 후 흰 배경 canvas에 그린다. margin 12px·기본 2배 해상도, 최대 한 변 16384px/32MP 범위로 제한하며 object URL은 finally에서 회수한다. MathJax 재typeset 완료를 기다린 후 변환하므로 중간 DOM을 캡처하지 않는다. 기존 PNG 전달/이미지 삽입창/문서 저장 흐름은 유지한다. SVG 미리보기가 없으면 명시적인 오류를 보여준다. 현재 실제 SVG 엔진에서 검증했고 CHTML은 별도 변환하지 않는다.
- `mdpro/imageDB/image_insert.js`: `clearImageInsertInput`이 data URL·파일명·URL 입력·file input·미리보기 src·내부 저장 추적·Crop 연결을 초기화하고 업로드 진행 표시를 정리한다. 실제 DB 삭제 API는 호출하지 않는다. `imageInsertInputRevision`으로 파일읽기 완료와 imgBB/DB 저장 응답이 지운 입력을 되살리지 않게 한다. DB 저장 자체가 이미 완료됐다면 DB 기록은 보존한다. 늦은 crop 응답도 연결 참조를 비워 무시한다.
- 문서 전역 이미지 paste는 `readImageFileForInsertModal` 공통 경로로 합쳤다. 붙여넣기 영역 클릭만으로 'Image pasted'라던 안내도 실제 붙여넣기를 요청하는 문구로 변경.
- `mdpro/index.html`: 기존 액션 행에 `#img-insert-clear` 버튼 추가, title에 저장 이미지 미삭제 안내. 기존 ID/핸들러 유지.
- `mdpro/css/style.css`: 이미지 삽입창 안으로 범위를 제한해 본문/컨트롤 12px, 액션 11px, 제목 14px, 안내 10~11px, 일정한 버튼 높이·padding·간격으로 정리. 업로드 영역 100px, 미리보기 `width:100%;height:auto;max-height:200px;object-fit:contain`으로 전체 비율 보존. 캡쳐도구 배경/글자 대비 명시. 기존 모바일 입력 16px(자동 확대 예방) 규칙은 유지한다. 전체 앱의 글꼴 배율은 변경하지 않는다.
- 캐시: app query mathImage=20261207-1, CSS imageInsert=20261207-1, image_insert.js query 20261207-image-clear-1. PWA cache `20261207-math-image-1`, 새 image_insert URL 등록. 추가 의존성 없음.

```js
const dataUrl = await rasterizeImg2MathSvg(preview);
closeImg2MathPopup();
window.openImageInsertModal();
window.applyImageInsertDataUrl(dataUrl, 'img2math-formula-' + Date.now() + '.png');
```

## 상대 앱 대응표와 이식 순서

| WebDAV | Viewer 읽기 비교 | 이식 시 주의 |
| --- | --- | --- |
| js/app.js rasterizeImg2MathSvg / insertImg2MathPreviewAsImage | js/app.js sendImg2MathPreviewToImageInsert | Viewer는 CHTML 캡처 문제를 피하려고 독립 SVG output 문서를 만들어 변환하는 별도 구현이 이미 존재한다. 전체 파일 복사 금지, Viewer의 output/svg 및 설정 유지 |
| imageDB/image_insert.js clearImageInsertInput | imageDB/image_insert.js openImageInsertLargePreview 등 독립 구현 | Viewer는 큰 미리보기 UI도 있으므로 창·상태 계약을 확인하고 입력 초기화만 추가. 이번 작업에서 적용하지 않음 |
| index.html / css/style.css 이미지 삽입창 | index.html / css/style.css | 각 앱의 Dock·모바일 규칙과 캡션·다운로드·큰 미리보기를 보존하며 크기만 조정 |

## 검증과 증거

`node tests/mathImageInsert.browser.cjs` 통과. 실제 Chrome, bundled MathJax, 실제 Canvas/SVG 이미지 decode 및 IndexedDB를 사용한다. 사용자 확률행렬 4행×4열과 Probability Matrix 라벨로 PNG 전체 폭/높이·잘림 방지 검증, 실제 이미지 파일 확인. 실제 문서내부저장·Markdown 삽입, 저장 뒤 지우기(기존 DB 레코드 존재 검증), 지운 뒤 새 이미지 재입력, 지연 FileReader 완료 무시, toPC PNG 다운로드와 변환 원본 byte 동일 검증. 1440/800/390px의 기존 버튼·URL 접근, compact typography, dark Dock 표시 검증. AI/외부 업로드는 호출하지 않는다.

증거: `artifacts/math-image-insert-20261207/matrix.png`, `download.png`, `desktop.png`, `width-1440.png`, `width-800.png`, `width-390.png`, `dark-dock.png`. matrix.png를 직접 열어 중복 글자 없이 좌측 라벨~우측 괄호·4행 전체가 표시됨을 확인했다.

`node --check mdpro/js/app.js`, `node --check mdpro/imageDB/image_insert.js`, `git diff --check` 통과. 웹 빌드는 최초 dist 정리 ENOTEMPTY 실패 후 동일 명령 `npm run build` 재실행 통과(기존 500KB chunk 권고 경고). 최종 JS 보완 후 `npm run build`도 재실행하여 통과했다.

별도 기존 회귀 검사 한계: `imageInsertDock.browser.cjs`는 초기 Dock/입력/리사이즈/삽입 후 닫기까지 진행한 뒤 close→reopen 시 Dock 자동복원 assertion에서 실패. 해당 모드 저장 구현은 이번 수정 대상이 아니며 전체 Dock 회귀 통과로 주장하지 않는다. `imageInsertDownload.browser.cjs`는 기본 playwright 모듈을 찾지 못했고 PLAYWRIGHT_MODULE 지정 재실행 후 기존 Mermaid `.trt-mermaid-fixed-download` 표시 대기에서 timeout. 수식 PNG 경로는 신규 검사에서 실제 다운로드를 별도 검증했다. 설치 PWA 캐시 갱신, 운영 NAS, imgBB 실제 업로드, Viewer 실행/Tauri/배포는 미검증·미실행.

## Tauri 반영 계획

MDPRO-20261207-MATH-IMAGE-INSERT로 build queue 연결. Viewer에는 독립 SVG 변환 코드가 있어 우선 실제 출력 비교 후 필요한 차이만 이식한다. 지우기와 UI를 적용한다면 해당 index/JS/CSS·캐시가 Tauri/dist에 포함되는지 확인하고 Docs/mdpro-development/TAURI_BUILD.md 절차에 따라 frontend/native/설치 검증을 따로 수행한다. 이번 요청은 WebDAV 수정이며 Viewer 적용·빌드를 포함하지 않는다.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 작업해줘. AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-math-image-insert.md를 읽고 이미지 삽입창에 이미지 지우기 기능을 넣고 글자/버튼/URL/캡션의 크기를 주변 UI와 맞춰줘. 기존 sendImg2MathPreviewToImageInsert의 독립 SVG 변환, 큰 미리보기, Dock, 캡션, 저장/갤러리/다운로드를 보존해줘. 지우기는 입력만 초기화하고 저장된 DB/본문 이미지는 지우지 않으며 늦은 파일읽기/응답이 입력을 되살리지 않게 해줘. 사용자 Probability Matrix로 실제 PNG·문서저장·삽입·다운로드와 390px·dark Dock를 검증하고 기술문서/목록/Tauri 대기를 갱신해줘. 전체 파일 덮어쓰기와 Tauri 빌드/배포는 하지 말고 미검증 범위를 보고해줘.
```
