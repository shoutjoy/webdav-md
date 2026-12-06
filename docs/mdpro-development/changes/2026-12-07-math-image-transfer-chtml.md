# 2026-12-07 CHTML 수식 이미지 전달·성공 후 닫기

- 변경 ID: MDPRO-20261207-MATH-IMAGE-TRANSFER-CHTML
- 원본/적용: C:/CusorApps/Webdav_md/webdav-md. 비교: C:/CusorApps/md-viewerVscode/md_viewer.
- 확인: 2026-12-07, 미커밋. 기존 다른 변경 보존.
- 상태: WebDAV 구현/실제 Chrome CHTML·SVG/웹 빌드 통과. Viewer 비교만·이식/frontend/native/설치·운영 배포 미실행.
- 선행 기록: [수식 PNG·이미지 지우기](2026-12-07-math-image-insert.md). 해당 기록의 CHTML 미지원 한계를 이번 수정으로 해소.

## 요청과 원인

이미지로 삽입 버튼으로 수식을 보내도 이미지 삽입창이 비어 있고 Jena Math도 닫히지 않는 사용자 보고. 실제 `OPTIONAL_SCRIPT_URLS.mathJax`는 CDN의 tex-mml-chtml.min.js를 사용한다. 이전 rasterizeImg2MathSvg는 미리보기에서 SVG만 검색하므로 CHTML에서 실패했다. 이전 browser route 검사가 CDN MathJax를 bundled SVG로 대체하여 이 차이를 놓쳤다. 실패 안내는 위쪽 img2math-status에만 있어 버튼 주변에서 확인하기 어려웠다.

## 구현

- `mdpro/js/math_render/math-image-renderer.html`: 동일 출처의 독립 변환 iframe. 기존 bundled MathJax tex-mml-svg.min.js를 사용하고 `startup.typeset:false`, `svg.fontCache:none`으로 모든 glyph를 자체 SVG path에 포함. 화면 MathJax CHTML·설정·문서 렌더링은 변경하지 않는다. 외부 CDN 없이 변환할 수 있다.
- `mdpro/js/app.js`의 `ensureImg2MathImageRenderer`: 변환 iframe을 최초 1회 지연 생성·재사용. 준비 실패/15초 timeout은 iframe 제거·promise 초기화로 재시도 가능. iframe은 화면 밖·aria-hidden/tabIndex=-1로 도구 UI와 구별.
- `createImg2MathPng(latex)`: iframe 엔진의 tex2svgPromise로 원문을 18px em/9px ex/넓은 container로 변환, MathJax 오류 검출 후 독립 host에 잠깐 추가해 전체 크기 측정. 기존 rasterizeImg2MathSvg로 PNG 생성하고 finally에서 host 내용 제거.
- `insertImg2MathPreviewAsImage`: 현재 화면 DOM의 SVG 검색 대신 createImg2MathPng(latex) 호출. 수신창을 열어 applyImageInsertDataUrl 결과, 미리보기 src 일치, decode 및 naturalWidth를 확인한 다음에만 닫기 조건 적용. 실패 시 status와 showToast에 오류를 표시하고 Jena Math를 닫지 않는다. 기존 이미지 삽입창은 유지하며 그 창으로 실제 수신되기 전 성공 표시하지 않는다.

```js
const accepted = await window.applyImageInsertDataUrl(dataUrl, fileName);
if (accepted === false) throw new Error('이미지 삽입창이 수식 이미지를 받지 못했습니다.');
// 실제 코드에서 src 일치·decode·naturalWidth를 추가 확인
if (document.getElementById('img2math-close-after-insert')?.checked !== false) closeImg2MathPopup();
```

체크 해제 시 전달 성공해도 Jena Math 유지, 체크 시 전달 성공 후 닫음. 이미지 삽입창의 별도 삽입 후 닫기 옵션도 Markdown 삽입 후 닫히는 것을 확인했다. 자동 DB저장이나 문서 삽입을 추가하지 않았으며 수식창→이미지 삽입창 전달과 이미지 삽입창→문서 삽입은 기존 조작을 유지한다.

- `mdpro/index.html` app query `mathImage=20261207-2`.
- PWA `20261207-math-image-2`, 변환 HTML query와 bundled SVG 엔진을 core assets에 등록.
- 기존 컨트롤 삭제·비활성화·메뉴 변경 없음. 새 숨김 iframe은 기존 기능을 감추는 규칙이 아니다.

## 상대 앱 대응과 재이식

| WebDAV | Viewer 현재 코드 | 차이 |
| --- | --- | --- |
| ensureImg2MathImageRenderer/createImg2MathPng | js/app.js sendImg2MathPreviewToImageInsert | Viewer는 메인 MathJax에 output/svg를 동적 로드하고 독립 SVG document를 생성. WebDAV는 bundled SVG 엔진을 별도 iframe에 격리해 메인 CHTML의 추가 CDN component 로딩 없이 변환 |
| insertImg2MathPreviewAsImage | sendImg2MathPreviewToImageInsert | WebDAV에 수신 성공 확인/미리보기 decode/체크값에 따른 닫기·오류 toast 추가. Viewer에는 적용하지 않음 |

원본 Viewer의 독립 SVG 렌더링 아이디어를 참고했으나 전체 파일을 복사하지 않았다. Viewer에는 별도 수식창·Dock·결과 모듈·브리지가 있으므로 후속 이식 전 실제 함수를 확인해야 한다.

## 검증

`tests/mathImageInsert.browser.cjs`에 실제 CHTML 모드 추가. CHTML runtime은 앱과 동일한 공개 CDN URL에서 검사용으로 다운로드한 `artifacts/math-image-insert-20261207/tex-mml-chtml.min.js`를 제공한다. 앱에 이 파일을 배포하거나 새 의존성을 추가하지 않는다. 테스트는 본문 `mjx-container[jax=CHTML]`을 확인하며 이미지 변환 iframe에는 실제 bundled SVG 엔진을 별도로 제공한다. CHTML 외부 폰트는 fixture에서 차단하므로 설치 환경의 폰트 표시 품질을 검증했다는 뜻은 아니다.

- PowerShell `$env:MATH_IMAGE_TEST_CHTML='1'; node tests/mathImageInsert.browser.cjs` 통과.
- `$env:MATH_IMAGE_TEST_CHTML='0'; node tests/mathImageInsert.browser.cjs`도 통과.
- 두 모드 모두 확률행렬 PNG의 전체 크기, 실제 수신/decode, 닫기 체크 on/off, 수신 거부 시 창 유지·오류, 실제 PNG 다운로드 byte 일치, 내부 DB 저장·Markdown 문서 삽입·이미지 삽입창 체크 후 닫기, 입력 지우기/DB 보존/지연 읽기, 1440/800/390px 및 dark Dock를 검증.
- 증거: `artifacts/math-image-transfer-chtml-20261207/{transferred.png,matrix.png,download.png,dark-dock.png}`; 기존 SVG 모드는 artifacts/math-image-insert-20261207.
- `node --check mdpro/js/app.js`, `git diff --check`, `npm run build` 통과(기존 chunk 500KB 권고 경고).
- 실제 사용자 열린 탭의 캐시 적용, 운영 NAS/배포, imgBB 외부 업로드, Viewer/Tauri/설치 검증은 미실행. 기존 별도 Dock 재열기/옛 Mermaid 다운로드 회귀 한계는 선행 문서에 남아 있으며 이번 CHTML 전송 검증과 구별한다.

## Tauri 반영 계획

MDPRO-20261207-MATH-IMAGE-TRANSFER-CHTML로 빌드 대기 목록에 기록. Viewer 이식 필요성을 실제 독립 SVG 경로와 비교한 뒤 수신 확인/닫기 조건만 좁게 추가할 수 있다. iframe 방식을 택하면 HTML·bundled SVG 파일이 Tauri/dist와 CSP/asset scope에서 로드되는지 확인해야 한다. frontend/native/설치 빌드는 사용자 요청이 없어 미실행.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-math-image-transfer-chtml.md를 읽고 작업해줘. 기존 sendImg2MathPreviewToImageInsert의 CHTML과 독립 SVG 변환을 보존하면서 이미지 삽입창 수신·decode 성공을 확인한 뒤에만 Jena Math의 삽입 후 닫기 체크값을 적용해줘. 실패하면 창 유지·눈에 보이는 오류, 체크 해제면 전달 후 창 유지. 실제 CHTML 엔진으로 확률행렬 PNG 수신/문서 저장/삽입/다운로드를 검증하고 기존 SVG 모드도 회귀 검사해줘. 전체 파일을 덮어쓰지 말고 기술문서/목록/Tauri 대기를 갱신해줘. Tauri 빌드/배포는 포함하지 말아줘.
```
