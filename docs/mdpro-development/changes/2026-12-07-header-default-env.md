# 2026-12-07 ENV 문서 헤더 기본 배율

- 변경 ID: MDPRO-20261207-HEADER-DEFAULT-ENV
- 원본: C:/CusorApps/Webdav_md/webdav-md / 대상: C:/CusorApps/md-viewerVscode/md_viewer
- 작성·확인: 2026-12-07, 원본 미커밋. 대상 문서 사본·런타임 수정 없음.
- 상태: WebDAV 구현/로직 검증/웹 빌드 완료. 실제 브라우저 UI·운영 배포 미검증. Viewer 웹 이식/frontend 준비/native 빌드/설치 검증 미실행.

## 요청과 완료 기준

문서 보기의 고정 70%를 90%로 변경하고 ENV에서 시작 기본 배율을 지정한다. ENV 일반 설정의 `문서 헤더 기본값` 카드에 55~150%, 5% 단위 슬라이더를 추가했다. 변경 즉시 현재 문서에 적용하고 다음 실행에도 복원한다. 초기화는 90%를 저장한다. 도구 모음 ±는 기존처럼 현재 세션 배율만 조절한다. 별도 PV 헤더 100% 설정·배경 제거 컨트롤은 보존한다. 문서 원문은 변경하지 않는다.

## 실제 구현

- `mdpro/js/app.js`: `MAIN_HEADER_SCALE_DEFAULT_KEY = md_viewer_main_header_scale_default_v1`, `MAIN_HEADER_SCALE_DEFAULT = 0.9`. 시작 시 `getMainHeaderScaleDefault()` → CSS `--md-header-scale` → `adjustHeaderScale(0)`로 도구 모음 표시까지 동기화한다.
- `getMainHeaderScaleDefault`: 누락·공백·비수치·범위 밖·저장소 접근 실패 시 0.9. 정상 저장값은 소수 둘째 자리까지 복원한다.
- `setMainHeaderScaleDefaultPercent`: 범위 제한, localStorage 저장, 현재 배율 적용, ENV 값 동기화. `syncMainHeaderScaleSettingsUi`는 설정 초기화/열기에 연결했다.
- `initializeSettingsDashboardLayout`의 기존 카드 이동 흐름과 `initializeSettingsContainerFolds`에 새 카드를 연결했다. 설정 export/import 키 목록에도 새 키를 포함한다.
- `mdpro/index.html`: 새 카드와 이벤트를 추가하고 도구 모음 초기 텍스트를 90%로 변경. `app.js` 쿼리 `headerDefault=20261207-1` 추가.
- `mdpro/Apps/PWA/service-worker.js`: 캐시 버전 `20261207-header-default-1`. 기존 미커밋 Mermaid 작업과 관련 자산을 보존했다. 의존성 추가 없음.
- 본문 h1~h6 CSS 배율만 기존 변수로 조절한다. PV/miniPV/AI/내보내기 전용 코드·수식 파싱·인쇄 로직은 변경하지 않았다. 해당 화면의 실출력은 이번에 검증하지 않았다.

## 상대 앱 대응표와 이식 순서

| 원본 | Viewer 실제 대응 | 차이·선행 조건 | 상태 |
| --- | --- | --- | --- |
| mdpro/js/app.js 초기 배율/adjustHeaderScale | js/app.js의 headerScale=0.7, adjustHeaderScale | 같은 55~150% 제한, 독립 파일의 초기화·설정 export 키 목록에 부분 적용 필요 | 읽기 비교, 미이식 |
| mdpro/index.html ENV 카드 | index.html의 pv-header-settings-card 및 헤더 ± | 별도 PV 카드가 이미 존재하므로 문서 기본값 카드만 추가, 기존 ID/이벤트 보존 | 읽기 비교, 미이식 |
| PWA 캐시·스크립트 쿼리 | 대상 캐시/로더 | 대상 로더와 Tauri 자산 경로 확인 후 별도 갱신 | 미이식 |

전체 파일을 복사하지 않는다. 기본값 읽기 함수를 초기 변수보다 먼저 사용할 수 있도록 함수 선언과 상수 순서를 보장한다. 대상의 독립 저장소·브리지 변경은 보존한다.

## 회귀 예제와 검증

- `node --check mdpro/js/app.js`: 종료 0.
- Node VM에서 실제 함수 추출 실행: 미저장 90%, 잘못된 값/저장소 예외 90%, ENV 105% 즉시 적용·저장 복원, ± 조절 110% 후 기본값 105% 보존, 초기화 90% 및 ENV/도구 모음 표시 동기화 통과. DOM/localStorage 모의 검사이며 실제 브라우저 검증을 대신하지 않는다.
- `npm run build`: 종료 0. 기존 500kB 청크 경고 있음.
- `git diff --check`: 종료 0. 기존 컨트롤 삭제·숨김 CSS 추가 없음.
- 실제 ENV 슬라이더 조작/새로고침/모바일 화면/운영 사이트/PWA 업데이트 수신: 미검증.

## Tauri 반영 계획

빌드 대기 항목 `MDPRO-20261207-HEADER-DEFAULT-ENV`. Viewer에 부분 이식 후 새 카드/설정 저장·재시작/도구 모음/별도 PV 보존을 실제 웹에서 검증한다. 대상 TAURI_BUILD.md를 읽고 frontend 자산에 index.html/js/app.js가 반영됐는지 확인한 뒤 native 빌드 및 설치 앱에서 설정 복원을 검증한다. 현재 요청은 WebDAV 수정이며 Tauri 빌드 요청 없음.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 작업해줘. AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-header-default-env.md를 읽고 문서 헤더 기본 배율 90% 및 ENV 기본값 저장 설정을 대상 초기화·설정 구조에 맞춰 부분 이식해줘. 기존 PV 헤더 설정과 도구 모음 ±를 보존하고 새로고침 복원/초기화/저장소 예외를 검증해줘. 전체 파일을 덮어쓰지 말고 이식 문서·목록·Tauri 대기 상태를 갱신해줘. 이번 명령에 Tauri 빌드·설치·배포는 포함하지 않아. 실제 UI 검증과 모의 검사 결과를 구분해줘.
```
