# Git pull 충돌 해결·푸시 복구

- 변경 ID: MDPRO-20261211-MERGE-PUSH-RECOVERY
- 작성·확인: 2026-12-11
- 원본: C:/CusorApps/WebDav-MD/webdav-md
- 비교 대상: C:/CusorApps/MDPRO/MDproViewer (읽기 확인만, 수정 없음)
- 소스: 로컬 HEAD 29df4e3과 origin/main 38a0580의 진행 중 병합. 이 문서는 병합 커밋에 포함한다.

## 요청과 완료 기준

사용자가 git push의 non-fast-forward 거절 후 git pull에서 멈춘 병합을 해결하고 커밋·푸시하도록 요청했다. 로컬 1개와 원격 6개 커밋을 보존하고 강제 푸시 없이 main에 병합한다.

## 실제 구현

충돌 3파일을 문맥 단위로 해결했다. 함수·이벤트·컨트롤 ID·초기화 순서는 변경하지 않았다.

- mdpro/index.html: 로컬의 `<link rel="stylesheet" href="./css/jena-background.css?v=20261209-5">`를 유지한다. 원격의 YouTube 자산 및 miniPV/style/table-csv 캐시 쿼리 변경도 유지한다. 해결 후 파일은 병합 전 로컬 HTML에 원격의 캐시 쿼리 변경 3개만 적용한 상태다.
- docs/mdpro-development/README.md: 로컬 Jena 변경 5항목과 원격 miniPV Dock·모바일 WebDAV Dock·배포 로그인 3항목을 모두 유지한다. 이번 복구 항목을 추가한다.
- docs/mdpro-development/TAURI_BUILD_QUEUE.md: 양쪽의 같은 8항목과 각각의 미완료 상태를 모두 유지하고 이번 복구 상태를 추가한다.
- 그 외 파일은 Git이 자동 병합한 변경을 유지한다. 원격의 모바일 WebDAV Dock 숨김은 기존 원격 커밋 fc8c5b5의 의도적 변경이며 이번 충돌 해결에서 새로 추가한 숨김 규칙이 아니다. 신규 의존성이나 렌더링 알고리즘 변경은 없다.

## 검증과 증거

- git fetch origin 성공, MERGE_HEAD와 origin/main이 모두 38a05804a4a18c6dc48299abacdd853f2a98a2aa임을 확인.
- 다음 7개 파일의 node --test 검사 총 64개 통과, 실패/skip 0: aiJenaUiContract.test.mjs, jenaTelemetry.test.mjs, jenaImageActions.test.mjs, publishedLogin.test.mjs, miniPreviewLayout.test.mjs, miniPreviewMermaid.test.mjs, youtubeEmbed.test.cjs.
- node --check mdpro/AI_App/aiChat/ai-chat.js, git diff --check, git diff --cached --check 통과.
- npm run build 종료 0. 기존 500kB 초과 청크 경고는 남아 있다.
- 공통 조상 이후 변경 125파일에서 충돌 표시 0, 100MB 이상 파일 0, .env/개인키/DPAPI/node_modules 등 민감 파일명 경로 0. .gitignore의 node_modules/dist/로컬 설정/DPAPI 제외 규칙 유지. 추적 중인 배포용 EXE와 기존 검증 증거는 보존한다. 파일명 검사는 비밀값 전수 검증을 의미하지 않는다.
- CSS diff의 숨김·overflow 등과 React 자동 병합을 검토했다. 이번 수동 해결은 자산 링크·문서만 변경하고 컨트롤 제거는 없다.
- 실제 브라우저 main/PV·DOCX/Word·실제 NAS 로그인·설치 앱은 이번 복구에서 미검증. 자동 검사/빌드 결과를 실제 렌더링 증명으로 간주하지 않는다.

## 상대 앱 대응과 Tauri

Viewer의 index.html에서 YouTube 자산 연결은 확인했지만 jena-background 스타일 연결은 발견하지 못했다. 기능 전체 대응·이식 여부는 미검증이다. WebDAV는 mdpro/ 하위, Viewer는 루트 자산을 사용하므로 전체 HTML을 복사하지 않는다. 이번 Git 병합 복구 자체에는 이식할 런타임 기능이나 새 Tauri 자산이 없다.

Viewer 웹 이식/실제 웹 검증/frontend 준비/native 빌드/설치 검증 모두 미실행. 기존 Jena·miniPV 등 기능의 대기 상태는 양쪽 기록 그대로 보존했다. 빌드 대기 목록 연결: MDPRO-20261211-MERGE-PUSH-RECOVERY. Tauri 빌드 요청 없음.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/MDPRO/MDproViewer에서 AGENTS.md와 WebDAV 저장소의
 docs/mdpro-development/changes/2026-12-11-merge-push-recovery.md를 읽고,
대상 Git 충돌 유무와 Jena 스타일/YouTube 자산 연결을 먼저 비교해줘.
실제 충돌이 있으면 양쪽 기능·개발 기록·Tauri 대기 상태를 모두 보존해서 해결해줘.
전체 파일을 덮어쓰지 말고 대상의 자산 경로·초기화 구조를 유지해줘.
관련 계약 검사와 웹 빌드를 실행하고 실제 웹 검증 여부를 구분해줘.
Git 복구만으로 기능이 이식되었다고 처리하지 말고 이식 문서·목록을 갱신해줘.
Tauri 빌드·설치 검증·커밋·푸시는 이 프롬프트에서 요청하지 않는다.
```
