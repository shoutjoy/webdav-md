# 2026-12-07 미리보기 옆 이미지 지우기

- 변경 ID: MDPRO-20261207-IMAGE-PREVIEW-CLEAR
- 원본: C:/CusorApps/Webdav_md/webdav-md; 대상: C:/CusorApps/md-viewerVscode/md_viewer
- 작성·최종 확인: 2026-12-07, 미커밋. 상대 문서 사본 없음(이식 요청 없음).
- 상태: WebDAV 구현·로컬 Chrome·웹 빌드 완료. Viewer 읽기 비교만, 웹 이식/frontend 준비/native 빌드/설치 앱 검증/배포 미실행.

## 요청과 완료 기준

첨부 화면의 미리보기 위 우측 위치에 × 삭제 버튼을 제공한다. 클릭 시 현재 삽입 대기 이미지·미리보기 src·URL·파일 입력·내부저장 선택 상태를 초기화하고 다시 이미지를 넣을 수 있다. 갤러리에 저장된 자산이나 문서에 삽입된 이미지를 삭제하는 기능은 아니다. 기존 상단 이미지 지우기 버튼 및 전체 삽입 도구는 유지한다.

## 실제 구현

mdpro/index.html의 #img-insert-status를 flex 행으로 감싸고 우측에 #img-insert-preview-clear를 추가했다. 32×32 크기의 × 버튼은 title="이미지 지우기", aria-label="미리보기 이미지 지우기", onclick="clearImageInsertInput()"을 갖는다. 상태 메시지에는 aria-live="polite"를 추가했다. 기존 status ID를 유지하며 min-w-0/flex-1로 좁은 Dock에서도 버튼 자리를 확보한다.

기존 imageDB/image_insert.js의 clearImageInsertInput()를 재사용하므로 별도 상태 관리나 의존성 추가 없음. 입력 revision 증가와 비동기 입력 보호도 유지. 미리보기 숨김은 요청된 이미지 삭제에만 적용된다. main/PV/miniPV/AI/내보내기 경로 및 저장 정책은 변경하지 않았다. 독립 PV 삽입창은 미수정.

## 상대 앱 대응표와 이식 순서

| 원본 | 대상 실제 대응 | 차이·선행 조건 | 상태 |
| --- | --- | --- | --- |
| index.html #img-insert-status 옆 #img-insert-preview-clear | index.html #img-insert-status (버튼 없음) | 같은 위치에 접근 가능한 버튼만 추가 | 미이식 |
| imageDB/image_insert.js clearImageInsertInput | imageDB/image_insert.js clearImageInsertCurrent | Viewer는 이름과 revision 변수, dialog/Crop 닫기, 이벤트 전파·포커스 정책이 다름. 대상 기존 함수를 호출 | 비교만 |

함수나 파일 전체를 덮어쓰지 않는다. 원본 선행 기능은 기존 입력 지우기 함수이며 상대 앱은 이미 clearImageInsertCurrent가 있다.

## 회귀 예제와 검증

- node tests/imageInsertLargePreview.browser.cjs: 종료 0. 기존 확대 창 검증에 추가하여 390px Dock에서 실제 × 버튼 클릭, src 제거/미리보기 숨김/URL 빈 값/현재 data URL 초기화/재입력 표시/다시 삭제 확인.
- artifacts/image-large-preview-20261207/clear-mobile.png: 클릭 직전 우측 × 버튼 실제 화면. 직접 이미지 열어 표시 확인.
- npm run build: 종료 0, 기존 chunk 크기 경고 있음.
- node --check mdpro/AI_App/aiChat/ai-chat.js, git diff --check: 통과.
- 최종 변경 검토: 기존 컨트롤 제거 없음. 실제 사용자 이미지 대신 래스터 fixture 사용. 실제 모바일 기기·운영 배포·Viewer·설치 앱 미검증.

## Tauri 반영 계획

대기 ID MDPRO-20261207-IMAGE-PREVIEW-CLEAR. Viewer 적용 시 index.html에 버튼을 추가하고 clearImageInsertCurrent를 호출한다. 웹 검증 후 frontend 자산 준비, Tauri/dist/index.html에서 버튼 포함 확인, native 빌드, 설치 앱에서 클릭/재입력 및 기존 도구 검증 순서. 현재 상대 이식/frontend/native/설치 검증 모두 대기, 이번 요청에 Tauri 빌드는 포함되지 않음.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-image-preview-clear.md를 읽어줘. 이미지 삽입 미리보기 바로 위 우측에 × 이미지 지우기 버튼을 추가하고 기존 clearImageInsertCurrent를 호출해줘. 전체 파일 덮어쓰기 없이 Popup/Dock/390px/키보드/URL·미리보기 초기화/재입력을 검증하고 기존 도구를 보존해줘. 이식 문서·목록·Tauri 대기 상태를 갱신하되 빌드·배포는 하지 말아줘.
```
