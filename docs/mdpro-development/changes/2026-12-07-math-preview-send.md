# 2026-12-07 수식 미리보기에서 이미지삽입 보내기

- ID: MDPRO-20261207-MATH-PREVIEW-SEND
- 적용: C:/CusorApps/Webdav_md/webdav-md. 비교 대상: C:/CusorApps/md-viewerVscode/md_viewer.
- 2026-12-07 확인, 미커밋. WebDAV 구현/Chrome 검증 완료. Viewer 이식·frontend/native/설치·배포 미실행.
- 선행: [CHTML 수식 이미지 전달](2026-12-07-math-image-transfer-chtml.md).

## 요청과 동작

확대 수식 미리보기 창 하단에 `이미지삽입 보내기` 버튼과 기본 체크된 `보낸 후 닫기` 체크박스를 추가한다. 이미지 삽입창의 src 일치·decode·naturalWidth 확인 후에만 닫는다. 체크 시 미리보기 창만 닫고 Jena Math는 유지한다. 해제 시 미리보기 유지, 실패 시 체크값과 관계없이 유지·창 내부 상태/토스트 오류 표시. 체크값은 localStorage.jenaMathPreviewCloseAfterSend에 저장한다. 기존 Jena Math의 삽입 후 닫기와 독립적인 설정이다.

## 구현 코드와 호출 순서

- `mdpro/index.html`: img2math-preview-panes 아래 footer에 img2math-preview-send-image, img2math-preview-close-after-send, role=status인 img2math-preview-send-status 추가. 기존 렌더링/수식/같이 보기·상하/좌우·닫기와 resize/divider를 보존.
- `mdpro/js/app.js`: bindImg2MathPreviewControls에서 `insertImg2MathPreviewAsImage({fromPreview:true})` 호출·저장 설정 연결. 공통 함수가 fromPreview에 따라 상태 위치와 성공 후 닫기 대상을 결정한다. 독립 SVG iframe→PNG→기존 수신창 전달 코드를 재사용하며 새 캡처/별도 변환기 없음. 원문 textarea 변경이 공통 result로 동기화되는 기존 경로를 그대로 사용하므로 미리보기에서 수정한 현재 LaTeX를 전송한다.
- img2MathImageSending 및 두 보내기 버튼 동시 비활성화로 중복 전송 방지, finally 복원. 빈 원문은 전송하지 않고 안내한다.

```js
if (fromPreview) {
    if (document.getElementById('img2math-preview-close-after-send')?.checked !== false)
        document.getElementById('img2math-preview-dialog').close();
} else if (document.getElementById('img2math-close-after-insert')?.checked !== false) closeImg2MathPopup();
```

이 조건은 실제 수신·decode 확인 뒤에만 실행한다. unchecked 상태에서는 기존 modal 미리보기가 남으므로 이미지 삽입창을 조작하려면 기존 닫기로 미리보기를 닫으면 된다.

- `mdpro/css/style.css`: footer만 flex/wrap·12px 체크 문구·11px 상태·모바일 padding으로 지정. header와 기존 제어를 숨기거나 제거하지 않음.
- app query mathImage=20261207-3, CSS previewSend=20261207-1, PWA cache 20261207-math-preview-send-1 갱신. 새 런타임 의존성 없음.

## 상대 앱 대응

Viewer js/app.js의 sendImg2MathPreviewToImageInsert와 별도 수식창 구조는 선행 문서에서 실제 읽기 비교했다. Viewer에는 독립 SVG 변환과 다른 preview popup이 있으므로 WebDAV dialog ID나 전체 app.js를 복사하지 않는다. 대상 창의 실제 footer/close 함수/수신 검증을 확인해 같은 옵션만 추가한다. 이번 요청은 WebDAV에 적용했으며 Viewer는 수정하지 않았다.

## 검증

- `$env:MATH_IMAGE_TEST_CHTML='1'; node tests/mathPreviewSend.browser.cjs`: 실제 CHTML + bundled SVG 변환기로 수신/decode·체크 시 preview만 닫기·Jena Math 유지·해제 유지·수신 거부 오류/유지·localStorage 재로딩·1440/390px 버튼/기존 모드 접근 통과.
- `node tests/mathImageInsert.browser.cjs`: 기존 수식 보내기·문서저장/삽입/다운로드·입력 지우기·기존 두 창 닫기 계약 회귀 통과(SVG 모드).
- `node tests/jenaMathPreviewGeometry.browser.cjs`: 기존 700×340 기본 크기·전체 행렬·이동/8방향 조절·모바일 재열기 회귀 통과.
- 증거: artifacts/math-preview-send-20261207/{kept-open.png,width-1440.png,width-390.png}.
- `node --check mdpro/js/app.js`, `git diff --check`, `npm run build` 통과(기존 chunk 500KB 권고 경고). 사용자 운영 탭·PWA 설치 캐시 적용·NAS/외부 imgBB·Viewer/Tauri/배포는 미검증·미실행.

## Tauri 반영 계획과 재명령

MDPRO-20261207-MATH-PREVIEW-SEND로 queue에 연결. Viewer의 실제 preview popup에 옵션을 추가한 후에만 index/JS/CSS와 변환기 자산을 Tauri/dist에 포함하고 Docs/mdpro-development/TAURI_BUILD.md에 따라 frontend/native/설치를 각각 검증한다. 이번 작업에서는 모두 미실행.

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-math-preview-send.md를 읽고 수식 확대 미리보기 창 하단에 이미지삽입 보내기 버튼과 기본 체크된 보낸 후 닫기를 넣어줘. 기존 SVG 변환/수신 코드를 재사용하고 실제 이미지 수신·decode 확인 후 체크 시 미리보기만 닫아줘. 해제·실패 시 유지, 오류 표시, 옵션 저장을 추가하되 기존 main 창 삽입 후 닫기와 독립적으로 동작하게 해줘. CHTML/모바일/기존 보기 모드·분할·이동/resize와 성공·실패를 검증하고 문서/목록/Tauri 대기를 갱신해줘. Tauri 빌드·배포는 포함하지 말아줘.
```
