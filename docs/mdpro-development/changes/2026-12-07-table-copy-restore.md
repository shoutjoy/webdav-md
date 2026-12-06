# 2026-12-07 보기 표 복사 복구

- 변경 ID: `MDPRO-20261207-TABLE-COPY-RESTORE`
- 원본 저장소: `C:/CusorApps/Webdav_md/webdav-md` / 대상: `C:/CusorApps/md-viewerVscode/md_viewer`
- 작성·확인: 2026-12-07, 이번 변경 미커밋. 증거: `artifacts/table-copy-20261207/result.json`, desktop/dark/mobile/touch.png.
- 상태: WebDAV 구현·Chrome 실제 클립보드/다운로드·웹 빌드 완료. Viewer 읽기 비교, 상대 런타임/문서 사본 미수정. Tauri frontend/native/설치·운영 배포 미실행.

## 요청과 완료 기준

사용자 화면에는 표 우측 상단에 CSV 저장만 있었다. 보기에서 표에 포인터를 올리거나 터치하면 `복사`와 `CSV 저장`을 함께 제공한다. 복사는 해당 표 한 개만 HTML과 탭 구분 텍스트로 기록한다. 기존 CSV, 문서 전체 복사, 원문·편집기·표 DOM·경로·선택 영역을 유지한다. 버튼은 본문 밖에 있어 PV/miniPV/내보내기 원문에 추가되지 않는다.

## 실제 구현과 이유

- `mdpro/js/viewmode/table-csv.js`: CSV 전용 격자를 `tableGrid()`로 분리해 CSV와 TSV가 동일한 병합 셀 위치·행 그룹 경계·빈 칸을 사용한다. CSV BOM/CRLF/따옴표 규칙은 유지한다.
- `copyTable(table)`: 표 clone에서 도구 버튼/script/id/contenteditable/이벤트 속성을 제거하고 표 구조와 굵은 글씨를 유지한다. 외부 문서에 붙여넣기 위한 흰 배경·검은 글씨·셀 테두리/패딩을 설정한다. HTML과 TSV 두 MIME을 ClipboardItem으로 기록한다. TSV 개행/탭/따옴표 값은 인용한다. 복사본 스타일은 원본 DOM에 적용하지 않는다.
- async clipboard가 없거나 거부되면 임시 contenteditable과 copy 이벤트/execCommand로 두 MIME을 제공하고 임시 노드를 제거하며 포커스·선택을 복원한다. 실제 실패 시 `복사 실패`, 성공 시 `복사됨`을 표시한다.
- `setup()`에서 `.md-table-copy`를 기존 `.md-table-csv` 앞에 추가한다. 기존 표 추적·화면 경계 보정·터치·Esc·편집 전환 이벤트를 공유하며 복사/저장 작업 중 두 버튼을 잠근다.
- `mdpro/css/style.css`: 기존 도구 모음에 flex/gap, 복사 버튼에 기존 버튼의 라이트/다크·focus·44px 터치 규칙을 적용한다. 기존 컨트롤 삭제/숨김 규칙은 추가하지 않았다.
- `mdpro/index.html`, `mdpro/Apps/PWA/service-worker.js`: CSS/script 질의 버전 `20261207-1`, PWA 캐시 `20261207-table-copy-1`. 기존 Mermaid 등 자산 목록을 유지했다. 신규 의존성·DB 변경 없음.

## 상대 앱 대응표와 이식 순서

| WebDAV | Viewer 실제 코드 | 차이와 상태 |
| --- | --- | --- |
| `mdpro/js/viewmode/table-csv.js` / tableGrid, copyTable, setup | `js/viewmode/table-copy.js` / tableGrid, tablePayload, writeTable, setup | Viewer는 이미 표 복사/CSV 두 버튼과 HTML/TSV fallback을 보유. 원본 미수정 |
| `.md-table-csv-actions`, `.md-table-copy` | `.md-table-actions`, `.md-table-copy` | 컨테이너 클래스·버튼 문구·초기화가 달라 전체 파일 교체 금지 |
| 행 그룹 경계 보정·직사각형 격자·TSV 값 인용 | preserveLines 인자를 쓰는 별도 grid와 computed style 복제 | Viewer는 계산된 스타일을 복제하고 WebDAV 복사본은 중립색 사용. 상대 동작 변경은 별도 요청 필요 |

Viewer 스크롤/터치 처리, 다운로드 브리지와 테마를 보존하고 필요한 보완만 비교 이식한다. 현재 Viewer 복사 기능의 실제 웹/설치 앱 동작을 검증했다는 의미는 아니다.

## 회귀 예제와 검증

- `node --check mdpro/js/viewmode/table-csv.js`: 통과.
- `node tests/tableCsv.browser.cjs`: Chrome 158 headless 실제 앱/로컬 HTTP에서 통과. Marked CDN URL만 로컬 vendor 응답으로 치환했다.
- 실제 클립보드 HTML/TSV 읽기: 한국어·음수·굵은 글씨·rowspan/colspan·해당 표만 복사 확인. async write를 의도적으로 거부한 뒤 실제 execCommand fallback 클립보드 읽기도 통과. 문서 상태/DOM/선택 스냅샷 보존.
- CSV 실제 다운로드·BOM/CRLF/쉼표/따옴표/개행/병합·비정형 행·행 그룹, 저장 실패/취소/잠금 모의 검사, Esc/스크롤/재렌더/편집 전환, desktop/mobile/dark/focus·터치 한 행 표·출력 시 버튼 숨김 통과. 페이지 오류 없음.
- 첫 검사에서 Chrome이 strong을 b로 정규화해 기대값을 수정했다. 이후 한 실행의 최초 hover가 타임아웃됐으며 코드 변경 없이 재실행 전체 통과. 초기 레이아웃/외부 자산 타이밍 변동 가능성은 남아 있다.
- `npm run build`: 통과(기존 500 kB 초과 청크 경고). `git diff --check`: 통과.
- Word/Excel 실제 붙여넣기, 사용자 운영 URL·실제 모바일 기기·수식 표 복사·운영 배포는 미검증. 수식 파싱/MathJax·인쇄/PDF 엔진을 변경하지 않았다.

## Tauri 반영 계획

빌드 대기 ID는 위 변경 ID와 동일하다. Viewer는 이미 복사 기능 코드가 있어 이번 WebDAV 복구만으로 재빌드할 필요는 없다. 보완 이식을 요청하면 Viewer 웹 소스/스타일/캐시 비교 후 웹 검증, frontend 준비, native 빌드, 설치 앱 검증을 각각 기록한다. Tauri/dist나 설치 파일은 이번에 생성·검사하지 않았다.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 작업해줘. AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-table-copy-restore.md를 읽고 js/viewmode/table-copy.js의 기존 표 복사와 CSV를 확인해줘. WebDAV의 행 그룹 경계·TSV 개행/탭 인용·터치 보완이 필요한지 비교하고 필요한 변경만 적용해줘. 기존 계산된 스타일·다운로드 브리지·버튼을 보존하고 전체 파일을 덮어쓰지 말아줘. 한국어·병합 셀·HTML/TSV 실제 클립보드·fallback·CSV·모바일을 검증하고 이식 문서/목록/Tauri 대기 상태를 갱신해줘. Tauri 빌드·설치·배포는 실행하지 말고 미검증 상태를 구분해줘.
```
