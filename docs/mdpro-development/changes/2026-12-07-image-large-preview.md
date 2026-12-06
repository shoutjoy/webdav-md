# 2026-12-07 이미지 삽입 미리보기 새 창 확대

- 변경 ID: MDPRO-20261207-IMAGE-LARGE-PREVIEW
- 원본: C:/CusorApps/Webdav_md/webdav-md (mdpro/)
- 대상: C:/CusorApps/md-viewerVscode/md_viewer. 대상 문서 사본 미작성(상대 수정 요청 없음).
- 작성·확인: 2026-12-07, 미커밋. 증거: artifacts/image-large-preview-20261207/{popup,dock-popup}.png
- 상태: WebDAV 구현/실제 로컬 Chrome 검증/웹 빌드 완료. Viewer 읽기 비교만, 이식/frontend 준비/native 빌드/설치 앱 검증/운영 배포 미실행.

## 요청과 완료 기준

이미지 삽입창 하단의 작은 미리보기를 클릭하면 별도 브라우저 창에서 크게 본다. Popup과 Dock 공통 적용. Enter/Space도 사용 가능하며 title과 접근성 레이블로 알린다. 기본 화면 맞춤, 확대/축소/100%/닫기/Escape 제공. 창 크기는 1100×760 요청(브라우저 정책에 따라 탭으로 열릴 수 있음). 원본 이미지·문서·URL·기존 업로드/붙여넣기/Crop/지우기/imgBB/내부저장/Gallery/toPC/캡처/삽입/캡션 기능과 저장 설정은 유지한다.

## 실제 구현

- mdpro/imageDB/image_insert.js: openImageInsertLargePreview() 추가. 미리보기의 실제 src를 읽고 클릭 이벤트 안에서 window.open('', '_blank', 'popup,width=1100,height=760,resizable=yes,scrollbars=yes') 호출. 팝업 차단 시 기존 상태 영역에 안내하고 false 반환. src가 비어 있으면 창을 열지 않는다.
- 새 창의 DOM으로 toolbar/main/img를 구성한다. 이미지 URL과 파일명을 HTML에 보간하지 않고 img.src/alt 속성으로 전달하며 opener는 null 처리한다. 화면 맞춤은 가용 영역 내 비율 유지, 100%는 naturalWidth, +/-는 현재 폭을 1.25배/역수로 조절하고 원본 16배까지 허용한다. 원본 픽셀을 재인코딩하지 않는다. 창별 독립 이미지이므로 이후 입력을 지워도 이미 연 창의 data URL은 유지된다.
- mdpro/index.html: #img-insert-preview에 role=button/tabindex/title/aria-label/zoom-in 커서와 클릭·Enter·Space 바인딩 추가. image_insert.js 캐시 키를 20261207-large-preview-1로 갱신.
- tests/imageInsertLargePreview.browser.cjs: 실제 앱 로컬 Vite+Chrome에서 별도 창 검증. 1800×360 확률행렬 모양의 래스터 fixture 사용. 수식 렌더링 자체를 변경하거나 검증하는 작업은 아님.
- tests/imageInsertImgbbGallery.test.mjs: 기존 20261108 캐시 값에 고정돼 실패하던 검사(작업 전 값도 이미 다름)를 버전 있는 script 로드 검사로 수정. imgBB 동작 검사는 유지.
- 신규 의존성 없음. 보기/PV/miniPV/AI/내보내기 파이프라인 수정 없음. PV 독립 삽입창은 이번 범위 밖이며 미수정.

## 상대 앱 대응표와 이식 순서

| WebDAV | Viewer 실제 코드 | 차이/선행 조건 | 상태 |
| --- | --- | --- | --- |
| imageDB/image_insert.js openImageInsertLargePreview | imageDB/image_insert.js 동명 함수 | Viewer는 이미 dialog 기반 크게 보기 존재. 새 함수 중복 추가 금지. 새 브라우저 창 요구가 있으면 기존 dialog 호출 정책과 네이티브 팝업 지원을 먼저 확인 | 읽기 비교, 미수정 |
| index.html #img-insert-preview | index.html #img-insert-preview | Viewer는 클릭/키보드/접근성 바인딩 이미 존재. WebDAV는 신규 추가 | 미이식 |

전체 파일 복사 금지. 상대 clear/version/갤러리/내부저장/다운로드의 독립 구현을 보존하고 확대 함수와 관련 바인딩만 적응한다.

## 회귀 예제와 검증

- node tests/imageInsertLargePreview.browser.cjs: 종료 0. 실제 Chrome 별도 창, Popup 클릭/Dock Enter, 원본 src/naturalWidth, opener=null, 1800→2250→1800 줌, 화면 맞춤, Escape/닫기, 기존 src/버튼 개수 유지, 팝업 차단 안내, 입력 지운 뒤 열리지 않음 통과.
- 첫 브라우저 검사에서는 Escape로 창이 즉시 닫혀 Playwright keyboard.press가 closed 오류를 반환. 닫힘이 실제 확인되는 경우에만 이 경쟁 상태를 허용하도록 검사 보완 후 통과.
- node --test tests/imageInsertImgbbGallery.test.mjs tests/imageInsertCapture.test.mjs: 최초 9/10(오래된 캐시 키 검사 실패), 검사 보완 후 10/10 통과.
- node --check mdpro/imageDB/image_insert.js 및 mdpro/AI_App/aiChat/ai-chat.js: 통과.
- npm run build: 종료 0. 기존 500kB chunk 경고 있음.
- git diff --check: 통과. 최종 diff에서 기존 컨트롤 제거 없음 확인.
- screenshot popup.png 직접 열어 전체 이미지와 도구 표시 확인. 실제 사용자 첨부 PNG 대신 동형 래스터 fixture로 검증. 실제 모바일/운영 배포/설치 앱은 미검증.

## Tauri 반영 계획

대기 목록 ID: MDPRO-20261207-IMAGE-LARGE-PREVIEW. Viewer에 적용한다면 index.html 및 imageDB/image_insert.js가 대상 웹 자산이며 기존 dialog 스타일 삭제는 별도 판단. 브라우저 팝업 동작과 Tauri window.open/웹뷰 제약을 확인하고 필요하면 Viewer 기존 dialog를 유지하거나 승인된 네이티브 창 API에 적응한다. 웹 검증 → frontend 준비 → Tauri/dist 자산 확인 → native 빌드 → 설치 앱에서 원본 크기/줌/닫기/입력 보존 검증 순서. 이번 요청은 WebDAV 기능 구현이므로 상대 이식과 Tauri 빌드는 실행하지 않았다.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 작업해줘. AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-image-large-preview.md를 읽고 이미지 삽입 미리보기 클릭 시 새 창 확대 보기를 대상 앱에 맞춰 구현해줘. 기존 openImageInsertLargePreview dialog와 Tauri 팝업 지원을 먼저 확인하고 전체 파일 덮어쓰기 없이 적응해줘. Popup/Dock/키보드/줌/화면맞춤/100%/닫기/원본 보존/팝업 차단을 검증하고 문서·목록·Tauri 대기 상태를 갱신해줘. Tauri 빌드와 배포는 실행하지 말고 미검증 항목을 구분해줘.
```
