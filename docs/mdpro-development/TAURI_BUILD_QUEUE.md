# MDproViewer Tauri 반영 대기 및 빌드 기록

- MDPRO-20261212-HELIUM-DOCUMENT-OPEN: [Helium 문서 열기·내부 DB 초기화 분리](changes/2026-12-12-helium-document-open.md) — 핵심 에디터 준비·지연 복구 덮어쓰기 방지·DB 실패 중 단축키, 49자동/DB대기·거부·지연 3조건 실제 앱·배포 빌드 통과. 기존 설정 VM2실패, Arch/Helium·NAS 실기기 미검증, Viewer/Tauri 미실행.

- MDPRO-20261212-HELIUM-BINDING-RECOVERY: [Helium 저장 후 닫기·원본 연결 복구](changes/2026-12-12-helium-webdav-binding-recovery.md) — 원본 snapshot·초기 메시지 보존·자동 Save As 제거·닫기 ACK, 실제 React/SDK 합성 NAS 검사 및 웹 빌드. Arch/Helium 실기기·실제 NAS 미검증, Viewer 비교·미수정/Tauri 미실행.

- MDPRO-20261212-CLOUD-PROVIDER-KEYS-TOKENS: [클라우드 API 키 링크·자동 토큰](changes/2026-12-12-cloud-provider-keys-tokens.md) — 선택별 10개 콘솔·모델 링크/공식·API 한도/수동값 보존·Chrome ENV/Jena/모의 이어쓰기·63자동·웹 빌드 통과. 기존 과거 context 검사7실패, 실제 공급자·Viewer 이식/frontend/native/설치·배포 미실행.

- MDPRO-20261212-MODEL-TOKEN-CONTINUATION: [모델별 토큰 설정·클라우드 이어쓰기](changes/2026-12-12-model-token-continuation.md) — WebDAV ENV/Jena MAX·모델/계정 한도·취소 가능한 재시도·Chrome 합성 JSON/SSE 이어쓰기/45직접 검사/웹 빌드 통과. 확대67/70(3실패), 수정 전 context7실패. 실제 공급자 미검증, Viewer 비교만·웹 이식/frontend/native/설치·배포 미실행.

- MDPRO-20261212-GROQ-PROVIDER-LABEL: [Groq ENV 설정·Jena 공급자 이름](changes/2026-12-12-groq-provider-label.md) — WebDAV 전용 카드/공유 프로필·동적 이름·Chrome 전환/복원/모의 연결·45/46자동·웹 빌드. 기존 llama.cpp VM 실패 1개, 실제 Groq 추론 미검증. Viewer 읽기 비교만·웹 이식/frontend/native/설치·배포 미실행.

- MDPRO-20261212-HELIUM-WEBDAV-SAVE: [Helium WebDAV 원본 저장 경로 보존](changes/2026-12-12-helium-webdav-save.md) — WebDAV iframe 호스트 전용 저장 연결·ACK. Viewer 독립 저장 구조 읽기 비교·미수정. 상대 웹 이식/검증/frontend/native/설치 미실행, 직접 복사할 자산 없음. 실제 Arch/Helium·NAS·운영 배포 미검증.

- MDPRO-20261212-MINIPV-DOCK-SYNC: [Dock miniPV 편집기 동기화 복구](changes/2026-12-12-minipv-dock-sync.md) — 스크롤/커서 구분·ED OFF/ON·PV 일회 이동, Chrome 재현 전후/50자동/웹 빌드 통과. Viewer 비교·미수정, 대상 frontend/native/설치·배포 미실행.

- MDPRO-20261212-DICTATION: [받아적기 STT UI·기능](changes/2026-12-12-dictation.md) — WebDAV ENV/@·비모달·커서 삽입·DB10→11/히스토리·Chrome 모의 STT/실제 DB·29계약/웹 빌드 통과. 실제 마이크/CM6/Viewer 웹 동등성/frontend/native/설치 검증 대기; 빌드 미요청.

- MDPRO-20261212-CHARACTER-COUNT: [글자수세기 이식](changes/2026-12-12-character-count.md) — WebDAV Unicode·선택/원문 반영·MD/inDB·ENV/@·popup/Dock/전체 구현, Chrome 2스크립트·33회귀·웹 빌드 통과. 실제 CM6/터치/Viewer 웹/frontend/native/설치 검증 미실행.

- MDPRO-20261211-JENA-LAUNCHER-LIFECYCLE: [Jena 중복 플로팅·완료 후 잔류 제거](changes/2026-12-11-jena-launcher-lifecycle.md) — 설정 기반 상단 표시·작업 하단 종료·lazy cleanup, PC/모바일 on/off·성공/오류/중지·35검사/웹 빌드 통과. Viewer 이식/frontend/native/설치 대기.

- MDPRO-20261211-AI-VIEW-STREAM-STABILITY: [보기 AI 작성 화면 흔들림 방지](changes/2026-12-11-ai-view-stream-stability.md) — 읽기/수동 스크롤·끝 따라가기·높이 경합 방지, 70검사·PC/모바일·main/PV 수식·웹 빌드 검증. Viewer 이식/frontend/native/설치 대기.

- MDPRO-20261211-MERGE-PUSH-RECOVERY: [Git pull 충돌 해결·푸시 복구](changes/2026-12-11-merge-push-recovery.md) — Jena 스타일·양쪽 개발 이력 보존, 64자동 검사/웹 빌드 통과. Viewer 미수정, Tauri 해당 없음·미실행.

- MDPRO-20261209-YOUTUBE-COLLAPSE: [YouTube 영상 접기·펼치기](changes/2026-12-09-youtube-collapse.md) — native 접기·iframe unload/reopen·재렌더 상태·main/miniPV/320·390px/키보드·43검사/웹 빌드 확인. 외부 PV 미완료, Viewer 이식/frontend/native/설치 대기.

- MDPRO-20261209-YOUTUBE-EMBED: [YouTube 링크 아래 영상 표시](changes/2026-12-09-youtube-embed.md) — WebDAV main/miniPV/A4·모바일·실제 클릭 재생·43자동/웹 빌드 확인. 외부 PV 수식 미완료. Viewer 원본 존재·frontend/native/설치 검증 대기.

- MDPRO-20261209-JENA-FLOATING-VISIBILITY: [작성 상태 버튼 하단 노출·빛나는 그림자](changes/2026-12-09-jena-floating-visibility.md) — 자체 스타일/top layer/lazy 복구·CSS/JS 누락·스크롤·PC/모바일·35검사/웹 빌드 통과. Viewer 이식/frontend/native/설치 검증 대기.


- MDPRO-20261209-JENA-FLOATING-TELEMETRY: [Jena 플로팅 모델 로딩·진행바·tok/s](changes/2026-12-09-jena-floating-telemetry.md) — cold health 관찰·예상/실측 구분·FLM·58검사/브라우저/웹 빌드 통과, 실제 모델 검사1skip. Viewer 웹/frontend/native/설치 검증 대기.


- MDPRO-20261209-JENA-REQUEST-DIALOG: [@jena 요청창 배치·CSS 누락 방어](changes/2026-12-09-jena-request-dialog.md) — 독립 스타일·제목/입력/버튼 분리·Ctrl+Enter 작성, 브라우저 8조건·IME/빈 입력 방어·UI29검사·웹 빌드 통과. Viewer 선행 이식/frontend/native/설치 검증 대기.


- MDPRO-20261209-JENA-COMMAND-CLEANUP: [@jena 호출 문자 잔여·본문 전용 지시](changes/2026-12-09-jena-command-cleanup.md) — CodeMirror transaction 적응·38검사/PC·모바일 native/호환 레이어/웹 빌드 통과. 실제 모델 문장 품질·Viewer 웹 이식/frontend/native/설치 검증 대기.


- MDPRO-20261209-JENA-MENTION-IMAGE: [@jena 백그라운드 작성·이미지 FMA/전사](changes/2026-12-09-jena-mention-image-transcription.md) — WebDAV 구현·53개 관련 검사/브라우저 모의 요청·클릭 경계/main·PV/웹 빌드 검증. 추가 기존 검사 실패는 기술문서 참조. 실제 공급자·NAS·Viewer 웹 이식/frontend/native/설치 검증 대기.

- MDPRO-20261209-MINIPV-RIGHT-DOCK: [miniPV 우측 분할 Dock·표 도구 이식](changes/2026-12-09-minipv-right-dock.md) — WebDAV 함수 단위 이식·50자동/Chrome Dock·기존 표 회귀/웹 빌드 통과. Viewer 원본 비교·미수정, Tauri frontend/native/설치·운영 배포 미실행.

- MDPRO-20261209-MOBILE-WEBDAV-DOCK: [모바일 WebDAV 보관함 제거](changes/2026-12-09-mobile-webdav-dock.md) — WebDAV React 셸 전용. Viewer 동일 보관함 미발견·직접 반영할 자산 없음. 대상 웹 이식/웹 검증/frontend 준비/native 빌드/설치 검증 미실행, 이번 Tauri 빌드 요청 없음.

- MDPRO-20261208-PUBLISHED-SITE-LOGIN: [배포 사이트 계정 전달](changes/2026-12-08-published-site-login.md) — WebDAV Windows 런처·React/Vite 일회용 bridge 구현/검증. Viewer는 기존 Rust/native 저장·배포 주소 확인 후 적응 필요. 웹 이식/대상 웹 검증/frontend/native Tauri/설치 검증 미실행. 원본 웹 배포는 변경 문서 상태 참조.

- MDPRO-20261208-PANEL-SCROLL-RESIZE: [문서 스크롤바와 창 크기 조절 영역 분리](changes/2026-12-08-panel-scroll-resize.md) — WebDAV 부모 iframe 외곽 여백으로 겹침 제거·Chrome 3폭 편집/보기 wheel/drag 및 외곽 resize·웹 빌드 통과. Viewer 읽기 비교·미이식/대상 웹 검증/frontend/native/설치/배포 미실행.

- MDPRO-20261207-LAUNCHER-SYSTEM-TRAY: [실행 앱 시스템 트레이 백그라운드 옵션](changes/2026-12-07-launcher-system-tray.md) — WebDAV WinForms 구현·두 EXE/12자동/실제 서버 smoke 통과. Viewer Rust window event 비교만, tray·설정·종료는 별도 native 적응 필요. Viewer 웹 이식/frontend 준비/native 빌드/설치 검증 미실행, 이번 요청은 WebDAV 런처 한정.

- MDPRO-20261207-MERMAID-EDIT-PERFORMANCE: [Mermaid 편집 성능](changes/2026-12-07-mermaid-edit-performance.md) — observer 내부 mutation 반복 차단·ME 최신 요청 병합, 62자동/Chrome 전후 무입력 후처리14→0·100요청2회·100입력1회·스타일/신규도표·웹 빌드 통과. Viewer 읽기 비교·미이식, Tauri/운영 배포 미실행.

- MDPRO-20261207-LOCAL-LOGIN-STORE: [로컬 앱 접속 정보 저장](changes/2026-12-07-local-login-store.md) — 원본 Windows 실행 앱/React/Vite 연동 완료. Viewer는 별도 Rust/native 저장 구조 확인 후 적응 필요. 웹 이식/대상 웹 검증/frontend/native Tauri 빌드/설치 검증 미실행. 이번 빌드는 WebDAV 런처 EXE와 웹 빌드에 한정.

- MDPRO-20261207-WINDOWS-DEV-LAUNCHER: [Windows 개발 서버 실행 앱](changes/2026-12-07-windows-dev-launcher.md) — WebDAV 전체 메인(/) 실행으로 정정·별도 WinForms EXE 빌드/실제 로그인 진입 확인 완료. Viewer 루트 dev 명령 없음/Tauri 구조 별도. Viewer 웹 이식·frontend 준비·native 빌드·설치 검증은 해당 없음·미실행. 작업 표시줄 실제 고정은 사용자 선택 대기.

- MDPRO-20261207-SITES-AURAPASTE-V439: [Sites AuraPasteV439 기본 등록](changes/2026-12-07-sites-aurapaste-v439.md) — WebDAV 기본 목록·로더 쿼리 변경/검증 완료. Viewer visible·별도 마이그레이션 보존 후 이식 필요. 웹 이식/대상 웹 검증/frontend 준비/native 빌드/설치 검증 대기, 이번 빌드·배포 미실행.

- MDPRO-20261207-DOCUMENT-SCROLLBAR: [문서 스크롤바 드래그](changes/2026-12-07-document-scrollbar-drag.md) — WebDAV 신규 CSS/JS·index/PWA 캐시 연결. Viewer 별도 A4 스크롤러 대응 필요. 웹 이식/대상 웹 검증/frontend 준비/native 빌드/설치 검증 대기, 이번 요청에서 빌드·배포 미실행.

- MDPRO-20261207-IMAGE-PREVIEW-CLEAR: [미리보기 옆 이미지 지우기](changes/2026-12-07-image-preview-clear.md) — 우측 × 버튼·기존 초기화 재사용·Chrome 390px 삭제/재입력·웹 빌드 통과. Viewer 비교만·웹 이식/frontend/native/설치/배포 미실행.

- MDPRO-20261207-LINE-METADATA-CONTAINER: [선그래프 점·수치 저장/목록·인용문 원본 매핑](changes/2026-12-07-line-points-values-container.md) — 도표 포함 구간만 원본 매핑·목록/checkbox·CSS/HTML 주석 보존, 38자동/Chrome7입력+실제 전체 문서 전후 비교·적용/재열기 확인. Viewer/Tauri/운영 배포 미실행.

- MDPRO-20261207-IMAGE-LARGE-PREVIEW: [이미지 미리보기 새 창 확대](changes/2026-12-07-image-large-preview.md) — WebDAV Popup/Dock·실제 Chrome 줌/맞춤/키보드/닫기·10검사·웹 빌드 통과. Viewer 기존 dialog 비교만·미이식/frontend/native/설치/배포 미실행.

- MDPRO-20261207-MATH-PREVIEW-SEND: [수식 미리보기 이미지삽입 보내기·보낸 후 닫기](changes/2026-12-07-math-preview-send.md) — 공통 CHTML→PNG 수신 검증 재사용·미리보기만 닫기·해제/실패 유지·옵션 저장, Chrome 모바일 검증. Viewer 미이식·frontend/native/설치/배포 미실행.

- MDPRO-20261207-MATH-IMAGE-TRANSFER-CHTML: [실제 CHTML 수식 이미지 전달·성공 후 닫기](changes/2026-12-07-math-image-transfer-chtml.md) — bundled SVG iframe으로 화면 엔진과 분리·수신/decode 후 닫기·실패 유지, 실제 CHTML/SVG Chrome·문서저장/삽입/다운로드·웹 빌드 통과. Viewer 비교만·frontend/native/설치/배포 미실행.

- MDPRO-20261207-MATH-IMAGE-INSERT: [수식 PNG 겹침·잘림 수정/입력 지우기/UI 크기](changes/2026-12-07-math-image-insert.md) — 실제 SVG→PNG·내부저장/삽입/다운로드·지우기·지연읽기 보호·Chrome 1440/800/390/dark Dock·웹 빌드 통과. 기존 Dock 재열기/별도 Mermaid 다운로드 검사 실패 기록. Viewer 비교만, frontend/native/설치/배포 미실행.

- MDPRO-20261207-JENA-MATH-HWP-CLOSE: [HWP LaTeX 변환·복사·삽입 후 닫기](changes/2026-12-07-jena-math-hwp-close.md) — Viewer 변환기/결과 UI 이식·옵션 저장/연속 삽입, Chrome·HWP/HWPX 재열기·main/PV·32자동·웹 빌드 통과. Viewer 옵션 미이식/frontend/native/설치·운영 배포·설치 한글 미검증·미실행.

- MDPRO-20261207-JENA-MATH-SPLIT-GEOMETRY: [수식 hover 즉시 해제·상하/좌우 분할·창 이동/8방향 조절](changes/2026-12-07-jena-math-preview-split-geometry.md) — WebDAV Chrome 즉시 숨김/확률행렬 전체/700×340/이동/8방향/divider/390px·29검사·웹 빌드 통과. Viewer 읽기 비교·미이식, CHTML 실엔진/frontend/native/설치·배포 미검증·미실행.


- MDPRO-20261207-MERMAID-APPLY-SOURCE: [코드 적용 위치 오류·스타일 메타데이터](changes/2026-12-07-mermaid-apply-source-metadata.md) — untagged/indent/CRLF 매핑·원문 보존·metadata 재열기, 30자동/Chrome 4입력·새 context·기존 history 회귀/웹 빌드 통과. 실제 NAS/Viewer/Tauri/배포 미실행.

- MDPRO-20261207-JENA-MATH-PREVIEW-MODES: [수식 클릭·창 크기·렌더링/수식/같이 보기·하단 한 줄](changes/2026-12-07-jena-math-preview-modes.md) — WebDAV Chrome 클릭/코드 동기화/resize/3모드/390px·기존 편집/Dock·29검사·웹 빌드 통과. Viewer popup 구조 읽기 비교·미이식, frontend/native/설치·배포 미실행.


- MDPRO-20261207-JENA-MATH-INLINE-EDIT: [문서 수식 hover 편집·교체·수식화 텍스트 가져오기](changes/2026-12-07-jena-math-inline-edit.md) — WebDAV Chrome 중복 수식/행렬/교체 보호·main/PV·51검사·웹 빌드 통과. Viewer 읽기 비교·미이식, frontend/native/설치·배포 미실행.


- MDPRO-20261207-STYLE-PERSISTENCE: [스타일 코드 적용·문서 저장·다른 환경 재열기](changes/2026-12-07-mermaid-style-persistence.md) — portable 변환 식별값 보존·저장 완료 확인/실패 재시도, 35자동/Chrome 실제 inDB 저장·MD 다운로드·새 컨텍스트 재열기/웹 빌드 통과. NAS 응답 모의·운영 미검증, Viewer 비교·미이식/frontend/native/설치·배포 미실행.

- MDPRO-20261207-JENA-MATH-WINDOW: [Jena Math 텍스트 가져오기·수식창·우측 Dock](changes/2026-12-07-jena-math-window.md) — WebDAV Chrome 분수/행렬/dialog/Escape/분할/전체화면/390px·29검사·웹 빌드 통과. Viewer 가져오기 차이 읽기 비교·미이식, frontend/native/설치·배포 미실행.


- MDPRO-20261207-TABLE-BOLD: [표 내부 숫자 볼드 복구](changes/2026-12-07-table-bold.md) — WebDAV 공통 별표 보호 수정·36검사/Chrome main·PV/웹 빌드 통과. Viewer HTML·링크 보호 차이 읽기 비교·미이식, frontend/native/설치·배포 미실행.

- MDPRO-20261207-MERMAID-CODE-VIEW: [Mermaid 코드보기](changes/2026-12-07-mermaid-code-view.md) — 테마 우측 원본 코드 토글·Escape·도표별 독립·Chrome/390px/웹 빌드 통과. Viewer 읽기 비교·미이식, frontend/native/설치·배포 미실행.

- MDPRO-20261207-MERMAID-OFFICIAL-GRAMMAR: [공식 Mermaid 문법 참조·생성 파서 검증](changes/2026-12-07-mermaid-official-grammar-validation.md) — 공식 11.14 문법26종·공통 참조·단1회 진단 교정·실패 미반영, 64자동/Chrome 파이프라인/26예제/웹 빌드 검증. 실제 공급자 품질·Viewer/Tauri/배포 미검증·미실행.

- MDPRO-20261207-XY-LIVE-FEEDBACK: [값 글자 즉시 이동·초기화 버튼·적용 결과 알림](changes/2026-12-07-xy-live-offset-action-feedback.md) — WebDAV Chrome 좌표/입력 포커스/버튼/적용·기록 성공·실패/저장 회귀·26자동·웹 빌드 통과. 점 표시 변경 없음. Viewer 비교·미이식, frontend/native/설치·배포 미실행.

- MDPRO-20261207-JENA-MERMAID-MENTION: [AI Jena @mermaid 공통 스킬](changes/2026-12-07-ai-jena-mermaid-mention.md) — 동일 ME SKILL.md 로드·공통 공급자/이어쓰기 연결, 34자동/Chrome 입력·전송 검증. 실제 공급자 품질·Viewer/Tauri/배포 미검증·미실행.

- MDPRO-20261207-HEADER-DEFAULT-ENV: [ENV 문서 헤더 기본 배율 90%](changes/2026-12-07-header-default-env.md) — WebDAV 저장/초기화/기본값 모의 검사·웹 빌드 통과, 실제 UI/배포 미검증. Viewer 읽기 비교·미이식, frontend/native/설치 검증 대기·빌드 미실행.


- MDPRO-20261207-XY-PLOT-STYLE: [XY 막대·선그래프 스타일](changes/2026-12-07-xy-plot-style.md) — 도형 아래 계열/개별 막대색·테두리·선 패턴·데이터 점·값 글자·저장 복원, 15검사/Chrome/기존 커스텀 회귀/웹 빌드 통과. Viewer 대응 읽기 비교·미이식, Tauri frontend/native/설치·배포 미실행.

- MDPRO-20261207-XY-COMBO-SKILL: [XY 복합·점·막대 숫자·JENA ME 스킬](changes/2026-12-07-mermaid-xy-combo-jena-skill.md) — WebDAV 구현·실제 Chrome main/PV/ME·모의 AI 요청 프롬프트·웹 빌드 검증. Viewer 웹/frontend/native/설치·배포 미실행.

- MDPRO-20261207-HEADING-COPY-SPACING: [제목 간격·SHARE 복사 줄바꿈](changes/2026-12-07-heading-copy-spacing.md) — WebDAV h1~h6 앞뒤 BR·기존 BR 보존·Chrome 실제 HTML/plain 클립보드·웹 빌드 통과. 전체 앱/운영 사이트 미검증, Viewer 비교·미이식/Tauri 미실행.

- MDPRO-20261207-SHARE-JENA-POSITION: [AI Jena 사용 시 Share 좌측 상단 배치](changes/2026-12-07-share-jena-position.md) — WebDAV 구현·Chrome 격리 5흐름·29검사·웹 빌드 통과. 실제 전체 앱 미검증. Viewer 기존 sidebar 배치 비교·미수정, 웹 이식/frontend/native/설치/배포 미실행.

- MDPRO-20261207-TABLE-COPY-RESTORE: [보기 표 복사 복구](changes/2026-12-07-table-copy-restore.md) — WebDAV HTML/TSV 실제 클립보드·fallback/CSV·Chrome/웹 빌드 통과. Viewer 기존 복사 코드 비교·미수정, Tauri frontend/native/설치·배포 미실행.

- MDPRO-20261207-MERMAID-EXTENSIONS: [Mermaid 주석 기반 확장·기본 문법 호환](changes/2026-12-07-mermaid-portable-extensions.md) — WebDAV 구현·자동/Chrome/웹 빌드 검증. Viewer 웹 이식/frontend/native/설치·배포 미실행.

- MDPRO-20261130-NAS-SHARE-SERVICE: [NAS 공유 서버·MDpro 연동](../../pwShare/2026-11-30-nas-share-service.md) — WebDAV+독립 서버 구현/로컬 검증, Viewer 웹 이식/frontend/native/설치 미실행. NAS 공유 서버는 별도 배포 단위이며 이번 Viewer 빌드 불필요.

- MDPRO-20261130-WINDOW-CHROME: [창 제어·최소화 보관함](changes/2026-11-30-window-chrome-minimized-docks.md) — 시스템 사용량 접힘·최소화/전체화면/닫기·하단/좌우 세로 투명 보관함·WebDAV 복원. Chrome·웹 빌드 검증, 실제 NAS/메모리 회수·Viewer/Tauri/배포 미실행.

- MDPRO-20261130-PANEL-MOVE-MODE: [ENV MDPRO 창 이동 방식](changes/2026-11-30-panel-move-mode.md) — PWA 아래 즉시이동(기본)/인식이동(3초), 저장·다중 창 동기화. Chrome 7흐름·다중 창8회귀·웹 빌드 통과. Viewer 미이식·Tauri/배포 미실행.

- MDPRO-20261130-NAS-SHARE-PLAN: [NAS 외부 공유 기술 기획](../../pwShare/NAS_EXTERNAL_SHARE_PLAN.md) — 문서 전용. Viewer 대응 미조사·웹 이식/frontend/native/설치 검사 미실행. 이번 문서 변경은 빌드 불필요, 실제 연동 요청 시 별도 조사.

- MDPRO-20261130-MULTI-MDPRO: [WD Dock 다중 MDPRO 작업창](changes/2026-11-30-wd-dock-multi-mdpro.md) — 독립 편집·저장·창 조작, Chrome 8흐름·기존 내부 링크3흐름·8단위 검사·웹 빌드 통과. NAS 모의, Viewer 미이식·Tauri/배포 미실행.

- MDPRO-20261130-SHARE-COPY-OPTIONS: [공유 링크 복사 알림·닫기·Markdown 이름](../../pwShare/2026-11-30-share-copy-options.md) — 27회귀/Chrome 4스크립트/웹 빌드 통과. 기본 닫기 체크·URL/MD 형식·문서명·실패 시 미닫기. Clipboard/NAS fixture, 운영 배포/Viewer/Tauri 미실행.

- MDPRO-20261130-INTERNAL-NAV-DOWNLOAD: [내부 링크 현재 문서 이동·공유 MD 다운로드](../../pwShare/2026-11-30-internal-navigation-share-download.md) — 24회귀/Chrome 3스크립트/웹 빌드 통과. 실제 편집기 새 창·새로고침 없이 이동·미저장 보호, 인증 후 원문 다운로드. NAS 모의·운영 배포/Viewer/Tauri 미실행.

- MDPRO-20261130-PWSHARE-PUBLIC: [pwShare 외부 주소·암호화 사본](../../pwShare/2026-11-30-pwshare-public-links.md) — localhost ID 외부 공유 보완·21회귀/Chrome 별도 수신자/기존5흐름/웹 빌드 통과. 공개 뷰어 배포 필요·실제 NAS/인터넷 미검증, Viewer 미이식/Tauri 미실행.

- MDPRO-20261130-INNERSHARE: [innerShare·정적 공유 오류·문서 내부 링크](../../pwShare/2026-11-30-innershare-document-links.md) — WebDAV 구현·17회귀/Chrome 5흐름/웹 빌드 통과. NAS/API 모의 응답, 실제 NAS/운영 배포 미검증. Viewer 미이식·Tauri 빌드 해당 없음/미실행.

- MDPRO-20261117-NEW-WEBDAV-SAVE: [신규 문서 WebDAV 새 파일 저장](changes/2026-11-17-new-document-webdav-save.md) — 확장자 생략 시 .md 자동 추가 포함, 3검사/빌드 통과, 실제 NAS/UI·Viewer 대상 필요성/Tauri 미검증.

- MDPRO-20261117-MODEL-PROGRESS: [Jena 모델 로드·예상 %](changes/2026-11-17-jena-model-load-progress.md) — 9공급자·64px 우측 버튼, WebDAV 45검사/빌드 통과, Chrome 실행 실패·실제 공급자/Viewer/Tauri 미검증.

- MDPRO-20261117-ORIGINAL-RESTORE: [AI 원문 저장·복원](changes/2026-11-17-original-restore.md) — 문서별 최신 백업·복원 버튼·38검사/빌드 통과, 실제 UI·Viewer·Tauri 대기.

- MDPRO-20261117-IMPORT-REPLACE: [가져온 원문 대체 복구](changes/2026-11-17-import-selection-replace.md) — 35검사/빌드 통과, 실제 UI·Viewer·Tauri 대기. 기존 실시간 계약 검사 3건 문구/캐시 불일치 기록.

- MDPRO-20261116-NPU-STREAMING: [Lemonade NPU 스트리밍 복구](changes/2026-11-16-lemonade-npu-streaming.md) — 전송/이어쓰기 콜백·thinking 정책·46검사/빌드 통과. 실제 속도/UI·Viewer 이식·Tauri 검증 대기.

- MDPRO-20261116-MERGE-RESOLUTION: [Git 병합 충돌 표시 제거](changes/2026-11-16-merge-resolution.md) — 5파일 충돌 제거·양쪽 항목 보존·26검사/웹 빌드 통과. Viewer 이식/Tauri/실제 UI 미실행.

- MDPRO-20261116-EXAONE-405: [EXAONE HTTP 405 요청 경로 보완](changes/2026-11-16-exaone-http-405.md) — GitHub Pages 전용 승인된 Vercel 중계 연결·38회귀/빌드 통과. GitHub Pages 실제 사용자 키 ENV 연결 성공·OK 확인, Tauri 미빌드.

최종 확인: 2026-10-24. 실제 빌드 대상은 `C:\CusorApps\md-viewerVscode\md_viewer`이다. WebDAV의 문서 사본은 참고용이며 대상 앱의 적용·빌드 사실을 대신하지 않는다.

## 대기 기능

- MDPRO-20261207-JENA-VIEW-STREAM: [AI Jena 보기 모드 실시간 문서 쓰기](changes/2026-12-07-jena-view-streaming.md) — WebDAV 55검사/Chrome 모의 스트림/웹 빌드 통과. Viewer 문서 스트림 브리지 선행 구현 필요, 웹 이식/frontend 준비/native 빌드/설치 검증 모두 대기. 이번 빌드 요청 없음.

- MDPRO-20261126-R-MEMBER-MATH: [R 코드 수식 오인 방지](changes/2026-11-26-r-member-math.md) — WebDAV 구현·37회귀/웹 빌드 통과. Viewer에는 별도 R 보호 구현 존재, `tex2jax_ignore`와 MathJax 3 설정 비교·캐시·실제 웹 회귀 확인 필요. 상대 웹 수정/frontend/native/설치 검증 미실행, 빌드 요청 없음.

- MDPRO-20261126-TABLE-CSV: [렌더링된 표 CSV 다운로드](changes/2026-11-26-table-csv.md) — Viewer 기존 CSV → WebDAV 선택 이식·Chrome 실제 다운로드/터치·16회귀/웹 빌드 통과. Viewer 원본은 미수정. 스크롤/터치/rowspan 보완 역이식은 별도 비교 필요, 이번 Viewer frontend/native/설치/배포 미실행.

- MDPRO-MERMAID-POST-RENDER-PORT-01: [렌더 후 편집 도구 통합 이식 실행서](MERMAID_POST_RENDER_EDITOR_PORTING.md) — 기존 2026-11-25 Mermaid 기능 대기 항목을 UI/모듈/검증 순서로 통합한 문서. 신규 런타임 변경·추가 빌드 없음. Viewer 선택 이식/frontend/native/설치 검증은 별도 수행 필요.

- MDPRO-20261125-MERMAID-NO-AUTOSELECT: [개체 자동 선택 제거](changes/2026-11-25-mermaid-no-default-selection.md) — WebDAV custom/index/PWA 수정·Chrome 검증. 선행 helper 이식 후 Viewer 선택 적용 대기, Tauri 빌드 요청 없음.

- MDPRO-20261125-MERGE-PUSH-RECOVERY: [오늘 작업 보존·Git 병합/푸시 복구](changes/2026-11-25-merge-push-recovery.md) — 충돌 5파일·중복 ID/변수/CSS 복구·저장 호환·170검사/Chrome18검사/Mermaid4종/웹 빌드 통과. 전체 기존 실패36건 별도 기록. Viewer 미수정·Tauri 해당 없음/미실행.

- MDPRO-20261125-MERMAID-CONTENT: [범용 내용 추가/ME 연결](changes/2026-11-25-mermaid-general-content.md) — WebDAV content/custom2/source/ME 자식/index/PWA 구현·Chrome/41검사/웹 빌드. Viewer 선행 helper/schema/브리지 선택 이식 및 frontend/native/설치 대기. 이번 Tauri 빌드 요청 없음.

- MDPRO-20261125-MERMAID-PANEL-DEFAULTS: [스타일 기본 플로팅·custom 접기](changes/2026-11-25-mermaid-panel-defaults.md) — WebDAV panel/index/PWA 반영·Chrome/39검사/웹 빌드 완료. Viewer 선택 이식/frontend/native/설치 대기, 빌드 요청 없음.

- MDPRO-20261125-MERMAID-CUSTOM2: [hover 설명·커스터마이즈 2 원본 수치](changes/2026-11-25-mermaid-custom2-value-labels.md) — WebDAV custom/custom2/source/renderer/index/PWA 구현, 37검사/Chrome/SVG·PNG/reload/기존 다중 선택/웹 빌드. Viewer helper 없음 확인·선행 커스텀/유형별 구조 이식 필요. 웹 이식/frontend/native/설치 대기, 이번 빌드 요청 없음.

- MDPRO-20261125-EDITOR-SHIFT-MODES: [문서 도구 모음 3단계 전환](changes/2026-11-25-editor-shift-three-modes.md) — WebDAV 하단바 기본·가로/세로/하단바·기존 상태줄 한 행 삽입/문서 공간 보존·35검사/Chrome18검사/웹 빌드 완료. Viewer 기존 세 모드 함수 확인, 추가 모바일/드래그 선택 적용은 별도 비교 필요. 이번 Viewer 웹 이식/frontend/native/설치 미수정·미실행, 빌드 요청 없음.

- MDPRO-20261125-MERMAID-MULTISELECT: [커스텀 다중 선택](changes/2026-11-25-mermaid-custom-multiselect.md) — WebDAV 그룹 도구·동일 종류/XY 막대 전체 선택·Chrome/35검사/웹 빌드 완료. 선행 custom 이식 후 Viewer targets/schema/UI 적용 필요. frontend/native/설치 미실행, 빌드 요청 없음.

- MDPRO-20261125-MERMAID-CUSTOM-TOOLS: [수치 확대·사용자 생성 커스텀 도구](changes/2026-11-25-mermaid-custom-tool-builder.md) — WebDAV helper/renderer/source/index/PWA 구현·Chrome/34검사/웹 빌드. Viewer 범위·schema 차이 확인, 웹 이식/frontend/native/설치 대기. 이번 Tauri 빌드 요청 없음.

- MDPRO-20261125-MERMAID-TYPE-CONTROLS: [유형별 Mermaid 조절](changes/2026-11-25-mermaid-diagram-type-controls.md) — WebDAV 구현·31검사/Chrome 10종/전체 앱4종·웹 빌드 완료. Viewer는 flowchart 한정 source 확인, types helper/renderer/source/index/PWA 웹 이식 대기. frontend/native/설치 빌드 미실행·요청 없음.

- MDPRO-20261125-MERMAID-EDGE-LENGTH: [연결선 길이 조절](changes/2026-11-25-mermaid-edge-length.md) — WebDAV 구현/Chrome/28검사/웹 빌드 완료. Viewer renderer 고정 rankSpacing 50 확인, pair/reset/source metadata·init 이식 대기. Viewer frontend/native/설치 미실행, 이번 빌드 요청 없음.

- MDPRO-20261125-MERMAID-VIEW-APPEARANCE: [Mermaid 보기 스타일 이식](changes/2026-11-25-mermaid-view-appearance-port.md) — Viewer 원본 → WebDAV 선택 이식·27검사/Chrome/웹 빌드 완료. Viewer runtime/frontend/native/설치 미수정·미실행. 기존 원본 기능의 WebDAV 적응이므로 자동 역이식/추가 Tauri 빌드 없음. 추후 renderer bounds 보완 역이식은 독립 비교 필요.

- MDPRO-20261115-DOCUMENT-CONTROL-FOOTER: [문서 조절기 하단 바 배치](changes/2026-11-15-document-control-footer.md) — WebDAV 구현·상태 회귀 통과, 실제 UI/Viewer 이식/Tauri/설치 검증 대기. 빌드 요청 없음.

- MDPRO-20261115-ENTER-BREAKS: [Markdown Enter 줄바꿈 보존](changes/2026-11-15-markdown-enter-breaks.md) — 공통 parser breaks:true·원문 보존·메인/PV 줄바꿈/수식8개 실제 검증. Viewer 웹 이식/frontend/native/설치 대기, 실제 인쇄/PDF 미검증.

- MDPRO-20261115-EXAONE-PORT: [LG EXAONE ENV·JENA·텍스트 도구 이식](changes/2026-11-15-exaone-provider-port.md) — WebDAV scoped 설정/공통 브리지/고정 SSE relay/EXAONE TL 구현·Chrome 합성·회귀/빌드 검증. Viewer 원본 미수정, 실제 공급자·운영 중계·Tauri frontend/native/설치 검증 대기.
- MDPRO-20261115-PARENTHETICAL-EMPHASIS: [괄호 안 통계 기울임](changes/2026-11-15-parenthetical-emphasis.md) — WebDAV 구현·32검사/Chrome 메인/웹 빌드 통과, 실제 PV 미검증. Viewer 대응 가드 존재 읽기 확인; 웹 회귀·캐시·frontend/native/설치 반영 확인 대기. Viewer 수정·Tauri 빌드 요청 없음.

- MDPRO-20261113-MERMAID-COMPACT-PREVIEW: [Mermaid Ref 저장기록 탭·프롬프트 실행 한 행·Dock·Crop](changes/2026-11-13-mermaid-ref-compact-preview.md) — WebDAV 구현·45관련검사/빌드 통과, 브라우저 소켓 권한 오류로 UI 미검증. Viewer 이식/Tauri/설치 대기, 빌드 요청 없음.

- MDPRO-20261113-TIDY-DOCK-RESPONSIVE: [TIDY Dock 반응형 1열](changes/2026-11-13-tidy-dock-responsive.md) — WebDAV 구현/빌드 통과. 브라우저 검사는 playwright-core 부재로 실행 실패, 실제 UI 미검증. Viewer 웹 이식/frontend/native/설치 대기, 빌드 요청 없음.

- MDPRO-20261113-TABLE-SIZE-COMPACT: [표 크기·편집 기본 접기·한 줄 격자](changes/2026-11-13-table-size-compact.md) — WebDAV 구현·6검사/빌드 통과, 실제 UI 미검증. Viewer 웹 이식·frontend/native/설치 대기, 빌드 요청 없음.

- MDPRO-20261113-MATH-PICKER: [Jena Math 연결·선택 상자 대비](changes/2026-11-13-jena-math-picker.md) — iframe 자체 AI 경로·Lemonade16개·UI 대비·55검사/빌드 통과. 실제 OCR 생성·Viewer 이식/Tauri/설치 미검증.

- MDPRO-20261113-TIDY-CONNECTION: [Jena Tidy·JS 연결 표시](changes/2026-11-13-tidy-connection.md). WebDAV 구현·34검사/웹 빌드 통과, 실제 UI 미검증. Viewer 독립 HTML 선택기 적응·웹 검증·frontend/native/설치 모두 대기. 이번 Tauri 빌드 요청 없음.

- MDPRO-20261113-FIGURE-CAPTION-FOLD: [그림 캡션 기본 접기·모바일 이미지 압축](changes/2026-11-13-figure-caption-fold.md). WebDAV 웹 검증/빌드 완료, Viewer 웹 이식/frontend/native/설치 대기. 이번 빌드 요청 없음.

- MDPRO-20261113-MOBILE-EDITOR-MENUS: [모바일 편집 메뉴·우측 Dock](changes/2026-11-13-mobile-editor-menus.md). WebDAV 표 크기 10열·숫자 입력·모바일 기본 Dock·크기/편집 접기·Mermaid Ref 압축/160px/기본 Dock·샘플/전체화면 후속 수정, Chrome 390/767/1280 검증/빌드 완료. Viewer mobile 변수 적응·웹 이식·frontend/native/설치 모두 대기, 이번 빌드 요청 없음.

| ID | 적용 항목 | 대상 웹 소스 | 웹 검증 | 프런트엔드 준비 | 네이티브 빌드 | 설치 앱 검증 |
| --- | --- | --- | --- | --- | --- | --- |
| MDPRO-20261113-MERMAID-REF-FOLD | [Mermaid Ref 기본 접기](changes/2026-11-13-mermaid-ref-revision-fold.md) | Viewer open 속성 확인·제거 미이식 | WebDAV 빌드 통과·실제 UI 미검증 | 미실행 | 요청 범위 밖·미실행 | 미실행 |
| MDPRO-20261112-WORKSPACE-UI | [Macro/Tidy/표 메뉴](changes/2026-11-12-macro-dock-tidy-workspace-table-anchor.md) | Viewer 고유 구현 비교·선택 역이식 대기 | WebDAV Chrome 3화면·모의 AI·로컬 저장/Worker·웹 빌드 통과 | Viewer 미실행 | 요청 범위 밖·미실행 | 미실행 |
| MDPRO-20261112-IMAGE-INSERT-DOCK | [이미지 넣기 Dock](changes/2026-11-12-image-insert-dock.md) | Viewer 기존 우측 정렬 확인·분할 Dock 미적용 | WebDAV Chrome 3화면·양 테마·삽입/복귀·빌드 통과 | Viewer 미실행 | 요청 범위 밖·미실행 | 미실행 |
| MDPRO-20261112-TABLE-DOCK-MERGE | [표 메뉴 Dock·병합](changes/2026-11-12-table-menu-dock-merge.md) | Viewer 대응 기능 이미 존재·이번 미수정 | WebDAV 43개·Chrome 1440/390·빌드 통과 | Viewer 미실행 | 자산 미수정·불필요 | 미실행 |
| MDPRO-20261112-TIDY-MENU-DOCK | [TIDY 메뉴 우측 도킹](changes/2026-11-12-tidy-menu-right-dock.md) | Viewer 원본 존재·pointer capture/Observer 가드 등 필요시 선택 반영·이번 미수정 | WebDAV Chrome 1440/800/390·양 테마·변환/복귀 검증 | WebDAV 웹 빌드 완료·Viewer 미실행 | 요청 범위 밖·미실행 | 미실행 |
| MDPRO-20261112-JENA-SERIES-RUNTIME | [Jena 군 연결·작업 실행·UI 안정화](changes/2026-11-12-jena-series-runtime-port.md) | Viewer 원본 기능 존재·WebDAV 고유 안정화 역이식은 대상 코드 비교 후 선택, 이번 Viewer 미수정 | WebDAV 도구별 root/nested·Worker·MPP/inDB·실제 Lemonade 확인, 다른 실제 공급자는 구분 | WebDAV 웹 빌드만·Viewer frontend 미실행 | 이번 요청에 포함 안 됨·미실행 | 미실행 |
| MDPRO-20261110-JENA-ALT4-DOC | [Alt+4 구현·모바일 기술서](changes/2026-11-10-ai-jena-alt4-bottom-floating.md) | Viewer floating 미구현 확인·이번 문서만 작성·대상 미수정 | WebDAV 소스/CSS 계약 29개 통과·브라우저/모바일 미검증 | 미실행·향후 이식 시 대상 절차 확인 | 문서 전용·이번 재빌드 불필요 | 미검증 |
| MDPRO-20261110-VITE-CLASSIC-SCRIPTS | [Vite 버튼 오류 수정](changes/2026-11-10-vite-classic-script-buttons.md) | WebDAV 개발 서버 전용·Viewer 런타임 변경 없음 | Node13개·실제Vite Chrome root/nested/React iframe 통과 | 자산 변경 없음 | 이 항목 재빌드 불필요·미실행 | 미실행 |
| MDPRO-20261110-ME-AI-SETTINGS | [ME AI 설정·고밀도 UI·테마 격리](changes/2026-11-10-me-ai-settings-port.md) | Viewer 원본 존재·WebDAV profile/저장 이전 적응은 비교 후 선택 적용 | WebDAV102개·Chrome4회귀·웹 빌드 통과, 실비전 미검증 | 이번 미실행 | 이번 미실행 | 미실행 |
| MDPRO-20261113-TABLE-ANCHOR-OWNER | [표 메뉴 위치 소유권](changes/2026-11-13-table-anchor-owner.md) | 공통 배치 가드 적응 필요·미이식 | WebDAV43개·desktop/mobile 실제 클릭 확인 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261112-GEMINI-FAST | [Gemini 즉시 응답](changes/2026-11-12-gemini-fast-thinking.md) | js/app.js·캐시 적응 필요·미이식 | WebDAV 42개 통과·실제 속도 미측정 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261104-WEBDAV-HWP | [HWP/HWPX 이식](changes/2026-11-04-hwp-hwpx-port.md) | 실제 Viewer 원본 rHwp 존재·미수정 | WebDAV69개·Chrome 열기/수식/중지 통과, PV 미완료 | 이번 작업 미실행 | 이번 작업 미실행 | 미검증 |
| MDPRO-20261104-LM-FAST | [LM Studio FAST 추론 정책](changes/2026-11-04-lmstudio-fast-reasoning.md) | app.js 요청 정책 적응·미이식 | WebDAV 31개 통과·실속도 미측정 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261029-SITES-INFOGRAPHIC | [Sites 인포그래픽 링크](changes/2026-10-29-sites-infographic-link.md) | 대상 Sites 경로 확인 필요·미이식 | WebDAV 2개 검사·빌드 통과, 실제 UI 미검증 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261108-IMAGE-DOWNLOAD | [DN·toPC·ME 저장](changes/2026-11-08-mermaid-image-download.md) | Viewer 원본 대응 기능 존재·이번 미수정 | WebDAV Chrome 두 회귀·35개 검사·빌드 통과, 대상 설치 앱 미검증 | 이번 미실행 | 이번 미실행 | 미실행 |
| MDPRO-20261027-JENA-FACE-LAYOUT | [얼굴 유지 위치 정리](changes/2026-10-27-jena-face-toggle-layout.md) | 대상 얼굴 유지·고유 생성 버튼・한 줄 CSS 대응 필요·미이식 | WebDAV 29개·빌드 통과, 실제 UI 미검증 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261027-DOCX-BOLD-MATH | [DOCX 수식 볼드](changes/2026-10-27-docx-bold-math.md) | 대상 OMML·파서·로더 적응 필요·미이식 | WebDAV 32개·빌드·DOCX XML 확인, Word 미검증 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261027-JENA-IMAGE-UI | [AI Jena 이미지 설정 UI](changes/2026-10-27-jena-image-settings-ui.md) | compatible-generation 클래스 적응 필요·미이식 | WebDAV 29개·빌드·Edge 도킹 확인 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261027-FMA-LEMONADE-QUALITY | [FMA Lemonade 생성·편집과 해상도](changes/2026-10-27-fma-lemonade-quality.md) | Viewer provider·identity 구조 적응 필요·미이식 | WebDAV90개·빌드·UI·실제256×512 생성/편집 성공 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261027-WEBDAV-REFRESH | [WebDAV 새 항목 확인](changes/2026-10-27-webdav-new-items-refresh.md) | nas-webdav.js 목록·선택 구조 적응 필요·미이식 | WebDAV 9개 검사·빌드 통과, NAS/UI 미검증 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261027-FMA-STUDIO-QUOTA | [AI Studio 이미지 할당량 오류](changes/2026-10-27-fma-studio-quota.md) | Google 전송 구조 차이 확인·미이식 | WebDAV 62개 검사·빌드 통과, 실제 편집 미검증 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261027-FMA-PERSON | [반복 편집 인물 보존](changes/2026-10-27-fma-person-preservation.md) | identity/cameraOnly·공급자 차이 확인·미이식 | WebDAV 67개·빌드 성공, 서버 연결 실패·실화질 미검증 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261027-LINK-PERSIST | [링크 삽입·저장 원문 보존](changes/2026-10-27-link-insert-persistence.md) | 대상 native 삽입・알림・autosave 이식 대기 | WebDAV 48개·빌드·Edge 격리 디스크 저장/새로고침 통과, NAS 재열기 미확인 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261027-FMA-JENA-WAIT | [FMA Jena 92% 표시·편집 대기](changes/2026-10-27-fma-jena-progress-and-edit-wait.md) | 대상 가상92% 존재·공급자 구조 차이·미이식 | 대상 미실행 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261027-FMA-SPLIT-CLOSE | [FMA 공급자 버튼 분리·이미지 편집 닫기](changes/2026-10-27-fma-provider-buttons-and-close.md) | Viewer 기존 버튼 보존·닫기 개선 미이식 | WebDAV 51개·빌드·Edge 다크/라이트 열기·닫기 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261027-FMA-JENA-CONNECTION | [FMA Jena 공급자·모델 선택과 연결](changes/2026-10-27-fma-jena-provider-and-transport.md) | 대상 독립 공급자/Google 경로 확인·미이식 | 대상 미실행 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261027-IMAGE-QUALITY | [Lemonade 이미지 원본 해상도·품질 설정](changes/2026-10-27-lemonade-image-quality.md) | Viewer 원본 존재·이번 WebDAV 적응, 대상 런타임 미수정 | WebDAV 90개·빌드·UI 저장 복원, 실생성 backend_error | 미실행 | 미실행 | 미실행 |
| MDPRO-20261027-IMAGE-PREVIEW | [원본 크기 이미지 미리보기·창 조작](changes/2026-10-27-original-size-image-preview.md) | 대상 이동·5방향 조절 존재·원본 배율/스크롤 정책 미이식 | 미실행 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261027-LEMONADE-SAVE-BORDER | [Lemonade 저장 버튼 테두리](changes/2026-10-27-lemonade-save-button-border.md) | 대상 저장 버튼 확인 필요·미이식 | 실제 UI 미검증 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261027-APIKEY-FOLD | [API Key 입력 기본 접기](changes/2026-10-27-openai-api-key-fold.md) | Viewer 고유 ID 보존 필요·미이식 | 실제 UI 미검증 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261026-LLAMACPP | [llama.cpp 주소 기반 연결](changes/2026-10-27-llamacpp-address-only.md) | Viewer 원본 3개 자산 구현 확인·이번 WebDAV 이식만 수행 | WebDAV 70개·빌드 통과, Viewer UI/실제 추론 미검증 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261026-UPLOAD-ACTIONS | [업로드 이미지 도구와 접기](changes/2026-10-26-uploaded-image-actions.md) | 대상 갤러리 차이 확인·미이식 | 미실행 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261026-FLUX9B-VRAM | [Flux 9B 저메모리 프로필](changes/2026-10-26-flux9b-low-vram.md) | 자산 수정 없음·동일 로컬 서버 프로필 공유 | 대상 설치 앱 미실행 | 불필요 | 불필요 | 미실행 |
| MDPRO-20261026-FACE-REFERENCE | [이미지 재생성 얼굴 참조 유지](changes/2026-10-26-image-face-reference.md) | 대상 복수 참조 전송 확인·프롬프트/원본 보존 미이식 | 미실행 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261026-LEMONADE-MODELS | [Lemonade 설치 모델 전체 표시](changes/2026-10-26-lemonade-installed-model-list.md) | 공급자 구조 차이·하위 목록·로더 버전·ENV 동기화 확인 대기·미수정 | 미실행 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261026-FMA-INSERT | [내부 FMA → 문서 IMG 전달](changes/2026-10-26-fma-document-insert.md) | 구형 수신 확인·메시지 계약 추가 확인·미수정 | 미실행 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261026-AI-IMAGES | [이미지 입력과 질문 첨부 복원](changes/2026-10-26-ai-chat-image-attachments.md) | 대상 동등 경로 일부 확인·추가 차이 미적용 | 미실행 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261026-DOCX-MERMAID | [Word Mermaid 이미지·원본 코드 보존](changes/2026-10-26-docx-mermaid-images.md) | 차이 확인·미이식 | 미실행 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261024-STATS-PV-A | 통계 별표 보존 | 미이식 | 미실행 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261024-STATS-PV-B | 넓은 표 열 분할 선행 기능 및 표 연결 caption | 미이식 | 미실행 | 미실행 | 미실행 | 미실행 |
| MDPRO-20261024-STATS-PV-C | 긴 표의 다음 페이지 연결 caption | 미이식 | 미실행 | 미실행 | 미실행 | 미실행 |

상세 구현·코드·선행 작업·재현 입력: [기술문서](changes/2026-10-24-statistical-stars-and-pv-continuation.md).

## 상태 갱신 규칙

- 웹 소스 수정 시 문서 링크와 실제 변경 파일을 추가한다. 항목 ID는 유지한다.
- 성공한 단계만 완료로 바꾼다. 웹 소스 이식만으로 빌드 완료, frontend 준비만으로 EXE 완료라고 표시하지 않는다.
- 빌드 요청 시 아래 실행 기록을 새로 추가한다. 기존 기록은 보존한다.
- 대기 기능의 이식을 포함하는 빌드 요청이면 선행 이식·검증 후 빌드한다. 사용자가 현재 소스만 빌드하라고 범위를 정했다면 제외 항목과 이유를 기록하고 현재 소스를 빌드한다.
- 실제 장애가 있으면 실패 지점·로그·이미 완료한 단계를 기록한다. 누락된 기능을 포함했다고 보고하지 않는다.

## 빌드 실행 기록 양식

```text
실행 날짜/시간(Asia/Seoul):
소스 경로 / Git HEAD / dirty 파일 요약:
MDPRO_VIEWER_SOURCE / CARGO_TARGET_DIR 사용 여부와 실제 경로:
참조 기술문서와 포함 ID:
제외 ID 및 이유:
선행 이식 / 검사 / 실제 웹 검증 결과:
실행 명령과 각 종료 코드:
Tauri/dist 자산 확인(파일별 SHA256 또는 변환 결과):
네이티브 EXE 경로 / 크기 / 수정시각 / SHA256:
NSIS 경로 / 크기 / 수정시각 / SHA256:
publish 스크립트 결과와 최종 제공 경로:
설치 앱 / WebView2 / 실제 인쇄·PDF 검증 결과 또는 미실행:
실패 / 미완료 / 다음 조치:
```

현재 문서 등록 작업에서는 프런트엔드 준비, 네이티브 빌드, 설치 실행을 수행하지 않았다.

- MDPRO-20261113-HOSTED-IMAGE-REFERRER: [imgBB 보기 로딩 정책](changes/2026-11-13-hosted-image-referrer.md). WebDAV Chrome 9항목/빌드 통과, 사용자 문서 보기/PV 미검증. Viewer 경로 없음·웹 이식/프런트엔드 준비/네이티브 빌드/설치 검증 대기. 요청에 빌드 미포함.

- MDPRO-20261113-JENA-DOCK-POPOVER: [Jena Dock popover 분리](changes/2026-11-13-jena-dock-popover.md). WebDAV 방어 수정·Chrome iframe 전환/29개 계약 통과. 사용자 공백 재현/해결 미확인. Viewer 웹 이식·웹 검증·프런트엔드 준비·네이티브 빌드·설치 앱 검증 대기, 이번 요청에 빌드 미포함.

- MDPRO-20261113-STUDIO-NOTICE: [AI Studio 안내 제거](changes/2026-11-13-studio-model-notice.md). 원본 구현·빈 안내 영역 CSS/캐시2차 보완·계약/빌드 통과. Viewer 대상 확인·웹 이식·웹 검증·프런트엔드 준비·네이티브 빌드·설치 검증 대기. 빌드 미요청.

- MDPRO-20261113-RESUME-ANSWER: [중단 답변 이어쓰기](changes/2026-11-13-resume-answer.md). WebDAV Chrome 모의 중단→이어쓰기/32개 검사·빌드 통과. Viewer 대상 비교·웹 이식·웹 검증·프런트엔드 준비·네이티브 빌드·설치 앱 검증 대기. 빌드 미요청.

- MDPRO-20261113-LEMONADE-EMPTY: [Lemonade 빈 응답 복구](changes/2026-11-13-lemonade-empty-response.md). 원본 자동/브라우저 모의/로컬 실모델·빌드 통과. Viewer 비교·웹 이식·웹 검증·프런트엔드 준비·네이티브 빌드·설치 검증 대기. 빌드 미요청.

- MDPRO-20261113-LOCAL-MODEL-LOAD: [Viewer 로딩 이식](changes/2026-11-13-local-model-loading-port.md). WebDAV 세 공급자 실서버 목록·LM/Ollama 로드/생성·Lemonade health 확인. Viewer(C:\CusorApps\MDPRO\MDproViewer)는 참고 원본 미수정, frontend/native/설치 검증 미실행·이번 빌드 불필요. Vite 중계는 Viewer native에 직접 복사 금지.

- MDPRO-20261113-CONTINUATION-START: [이어쓰기/Auto/시작 지연](changes/2026-11-13-continuation-start.md). WebDAV 실제 클릭·실모델 첫 본문714ms 확인. Viewer 함수 대응·웹 이식·웹 검증·프런트엔드 준비·native/설치 검증 미실행, 빌드 미요청.

- MDPRO-20261113-PROVIDER-ISOLATION: [공급자 분리](changes/2026-11-13-provider-isolation.md). WebDAV 구현/자동검사·빌드, 새 live 측정 실패. Viewer 비교·웹 이식·웹 검증·frontend/native/설치 검증 대기. 빌드 미요청.

- MDPRO-20261113-NPU-TASK-ROUTE: [FLM 실행 경로](changes/2026-11-13-npu-task-route.md). Viewer 고유 프로필 읽기 비교, 웹 이식/frontend/native/설치 검증 미실행.

- MDPRO-20261113-ME-SCOPED-CHAT: [Mermaid Ref 상단 내부 분할](changes/2026-11-13-me-scoped-chat.md). Viewer 기존 source/result 구현 비교, 코드/미리보기 탭·JENA ME 실행·독립 테마/줌/DN PNG 포함. 웹 이식/frontend/native/설치 검증 대기.

- MDPRO-20261113-MATH-FOLD: [Jena Math 이름·모델 기본 접기·연결 상태](changes/2026-11-13-jena-math-fold.md) — WebDAV 구현/검사/빌드 통과, 실제 UI 미검증. Viewer 웹 이식/frontend/native/설치 대기, 빌드 요청 없음.

- MDPRO-20261113-ME-PROVIDER-LAYOUT: [Jena ME 접기·모델 행 겹침·글자 크기](changes/2026-11-13-me-provider-layout.md) — WebDAV 구현·33검사/빌드 통과, 브라우저 소켓 권한으로 실제 UI 미검증. Viewer 웹/frontend/native/설치 대기, 빌드 요청 없음.

- MDPRO-20261113-ME-COMPACT-ACTIONS: [참고 텍스트 버튼·코드 수정 배치](changes/2026-11-13-me-compact-actions.md) — 원본 구현·33검사/빌드 통과, 실제 UI 미검증. Viewer 웹/frontend/native/설치 대기, 빌드 요청 없음.

- [Jena Table 인식 프롬프트 기본 접힘](changes/2026-11-13-table-prompt-fold.md): WebDAV 실제 소스 적용, Chrome 접힘/키보드/값 보존/실행 노출·웹 빌드 통과. Viewer 기존 구현 확인, Tauri/배포 미실행.

- MDPRO-20261114-MOVE-MODAL-LAYER: [파일 이동창 전면 표시](changes/2026-11-14-move-modal-layer.md) — WebDAV portal·레이어 수정/빌드 통과, 실제 UI 미검증. Viewer 대응 확인·이식/frontend/native/설치 대기, 빌드 요청 없음.

- MDPRO-20261114-MOVE-SOURCE-EXPAND: [이동 원본 폴더 초기 펼침](changes/2026-11-14-move-source-expand.md) — WebDAV 구현·초기값/빌드 통과, 실제 UI 미검증. Viewer 이식/frontend/native/설치 대기, 빌드 요청 없음.

- MDPRO-20261114-MOVE-SOURCE-EXPAND 후속: 파일이 있는 모든 폴더/조상 초기 펼침·파일 전용 폴더 펼침·읽기 전용 파일 행 추가. [변경 문서](changes/2026-11-14-move-source-expand.md). WebDAV 검사/빌드 통과, 실제 UI 미검증. Viewer 이식/frontend/native/설치 대기.

- MDPRO-20261120-JENA-LIVE-FLM-PORT: [Jena 보기 실시간 작성·FLM 첫 본문 이식](changes/2026-11-20-jena-live-view-flm-port.md) — WebDAV 함수 적응·35검사·Chrome 40/65문단·웹 빌드 통과. 실제 공급자 TTFT/PV 수식/Viewer native·설치 검증 대기.
