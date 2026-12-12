# MDpro 개발 기록과 양방향 이식 절차

- MDPRO-20261212-HELIUM-DOCUMENT-OPEN: [Helium 문서 열기·내부 DB 초기화 분리](changes/2026-12-12-helium-document-open.md) — 핵심 에디터 준비·지연 복구 덮어쓰기 방지·DB 실패 중 단축키, 49자동/DB대기·거부·지연 3조건 실제 앱·배포 빌드 통과. 기존 설정 VM2실패, Arch/Helium·NAS 실기기 미검증, Viewer/Tauri 미실행.

- MDPRO-20261212-HELIUM-BINDING-RECOVERY: [Helium 저장 후 닫기·원본 연결 복구](changes/2026-12-12-helium-webdav-binding-recovery.md) — 원본 snapshot·초기 메시지 보존·자동 Save As 제거·닫기 ACK, 실제 React/SDK 합성 NAS 검사 및 웹 빌드. Arch/Helium 실기기·실제 NAS 미검증, Viewer 비교·미수정/Tauri 미실행.

- MDPRO-20261212-CLOUD-PROVIDER-KEYS-TOKENS: [클라우드 API 키 링크·자동 토큰](changes/2026-12-12-cloud-provider-keys-tokens.md) — 선택별 10개 콘솔·모델 링크/공식·API 한도/수동값 보존·Chrome ENV/Jena/모의 이어쓰기·63자동·웹 빌드 통과. 기존 과거 context 검사7실패, 실제 공급자·Viewer 이식/frontend/native/설치·배포 미실행.

- MDPRO-20261212-MODEL-TOKEN-CONTINUATION: [모델별 토큰 설정·클라우드 이어쓰기](changes/2026-12-12-model-token-continuation.md) — WebDAV ENV/Jena MAX·모델/계정 한도·취소 가능한 재시도·Chrome 합성 JSON/SSE 이어쓰기/45직접 검사/웹 빌드 통과. 확대67/70(3실패), 수정 전 context7실패. 실제 공급자 미검증, Viewer 비교만·웹 이식/frontend/native/설치·배포 미실행.

- MDPRO-20261212-GROQ-PROVIDER-LABEL: [Groq ENV 설정·Jena 공급자 이름](changes/2026-12-12-groq-provider-label.md) — WebDAV 전용 카드/공유 프로필·동적 이름·Chrome 전환/복원/모의 연결·45/46자동·웹 빌드. 기존 llama.cpp VM 실패 1개, 실제 Groq 추론 미검증. Viewer 읽기 비교만·웹 이식/frontend/native/설치·배포 미실행.

- MDPRO-20261212-HELIUM-WEBDAV-SAVE: [Helium WebDAV 원본 저장 경로 보존](changes/2026-12-12-helium-webdav-save.md) — 일반 저장·Ctrl+S 원본 경로/ACK 연결, 44자동·Chrome picker 유무·웹 빌드 통과. Arch/Helium·실제 NAS·배포 미검증, Viewer 비교·미수정/Tauri 미실행.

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

- MDPRO-20261209-MOBILE-WEBDAV-DOCK: [모바일 WebDAV 보관함 제거](changes/2026-12-09-mobile-webdav-dock.md) — 767px 이하 숨김·상단 탐색기 경로/데스크톱 복원 유지. Chrome 4폭·5자동 검사·웹 빌드 통과. Viewer 대응 UI 미발견/미수정, Tauri·운영 배포·실제 휴대폰 미검증.

- MDPRO-20261208-PUBLISHED-SITE-LOGIN: [배포 사이트 열기·저장 계정 일회용 전달](changes/2026-12-08-published-site-login.md) — 새 EXE 버튼·exact origin/2분/일회용 bridge·최초 권한 클릭/자동 접속. 16자동/4 HTTPS 가짜 NAS Chrome/12트레이/Vite smoke/웹 빌드 통과. 실제 배포·라이브 상태는 변경 문서 참조. Viewer/Tauri 미실행.

- MDPRO-20261208-PANEL-SCROLL-RESIZE: [문서 스크롤바와 창 크기 조절 영역 분리](changes/2026-12-08-panel-scroll-resize.md) — WebDAV 부모 iframe 외곽 여백으로 겹침 제거·Chrome 3폭 편집/보기 wheel/drag 및 외곽 resize·웹 빌드 통과. Viewer 읽기 비교·미이식/대상 웹 검증/frontend/native/설치/배포 미실행.

- MDPRO-20261207-LAUNCHER-SYSTEM-TRAY: [실행 앱 시스템 트레이 백그라운드 옵션](changes/2026-12-07-launcher-system-tray.md) — 기본 켜짐·상태 저장·X 숨김/서버 유지·복원/완전 종료·중복 실행 복원. 두 EXE/12자동/실제 Vite smoke 통과. 실바탕화면 클릭은 도구 시간 초과로 미검증. Viewer 비교·미이식/Tauri 미실행.

- MDPRO-20261207-MERMAID-EDIT-PERFORMANCE: [Mermaid 편집 성능](changes/2026-12-07-mermaid-edit-performance.md) — observer 내부 mutation 반복 차단·ME 최신 요청 병합, 62자동/Chrome 전후 무입력 후처리14→0·100요청2회·100입력1회·스타일/신규도표·웹 빌드 통과. Viewer 읽기 비교·미이식, Tauri/운영 배포 미실행.

- MDPRO-20261207-LOCAL-LOGIN-STORE: [로컬 앱 접속 정보 저장·자동 사용](changes/2026-12-07-local-login-store.md) — Windows DPAPI 설정 창·개발 전용 동일 origin bridge·기존 세션 보존. 9자동/5가짜 NAS Chrome/실제 native 암호화·설정 화면/웹 빌드 통과. 실제 사용자 정보·NAS 자동 접속·Viewer/Tauri 미실행.

- MDPRO-20261207-WINDOWS-DEV-LAUNCHER: [WebDAV 메인 실행 BAT·EXE 앱](changes/2026-12-07-windows-dev-launcher.md) — 루트 WebDAV 메인 진입 수정·WebDAV-Launcher.exe/이전 EXE 호환·dist_exe 실행 앱·WebDAV 팔레트/사이드바/카드 재디자인·시작 메뉴/우클릭 등록·해제·작업 표시줄 수동 고정 안내. 실제 서버 HTTP·소유 프로세스 종료·등록 검사·화면 확인 통과. Viewer 미이식/Tauri 미실행.

- MDPRO-20261207-SITES-AURAPASTE-V439: [Sites AuraPasteV439 기본 등록](changes/2026-12-07-sites-aurapaste-v439.md) — 신규/저장 목록 병합·중복 방지·기존 항목 보존·2계약/VM/웹 빌드 통과. 실제 클릭 미검증, Viewer 비교·미이식/Tauri 미실행.

- MDPRO-20261207-DOCUMENT-SCROLLBAR: [문서 스크롤바 드래그](changes/2026-12-07-document-scrollbar-drag.md) — pointer capture·보기/편집/A4·좁은 화면 하단 메뉴 회피, Chrome 6화면·짧은 문서·웹 빌드 통과. Viewer 읽기 비교·미이식, Tauri/배포 미실행.

- MDPRO-20261207-IMAGE-PREVIEW-CLEAR: [미리보기 옆 이미지 지우기](changes/2026-12-07-image-preview-clear.md) — 우측 × 버튼·기존 초기화 재사용·Chrome 390px 삭제/재입력·웹 빌드 통과. Viewer 비교만·웹 이식/frontend/native/설치/배포 미실행.

- MDPRO-20261207-LINE-METADATA-CONTAINER: [선그래프 점·수치 저장/목록·인용문 원본 매핑](changes/2026-12-07-line-points-values-container.md) — 도표 포함 구간만 원본 매핑·목록/checkbox·CSS/HTML 주석 보존, 38자동/Chrome7입력+실제 전체 문서 전후 비교·적용/재열기 확인. Viewer/Tauri/운영 배포 미실행.

- MDPRO-20261207-IMAGE-LARGE-PREVIEW: [이미지 미리보기 새 창 확대](changes/2026-12-07-image-large-preview.md) — WebDAV Popup/Dock·실제 Chrome 줌/맞춤/키보드/닫기·10검사·웹 빌드 통과. Viewer 기존 dialog 비교만·미이식/frontend/native/설치/배포 미실행.

- MDPRO-20261207-MATH-PREVIEW-SEND: [수식 미리보기 이미지삽입 보내기·보낸 후 닫기](changes/2026-12-07-math-preview-send.md) — 공통 CHTML→PNG 수신 검증 재사용·미리보기만 닫기·해제/실패 유지·옵션 저장, Chrome 모바일 검증. Viewer 미이식·frontend/native/설치/배포 미실행.

- MDPRO-20261207-MATH-IMAGE-TRANSFER-CHTML: [실제 CHTML 수식 이미지 전달·성공 후 닫기](changes/2026-12-07-math-image-transfer-chtml.md) — bundled SVG iframe으로 화면 엔진과 분리·수신/decode 후 닫기·실패 유지, 실제 CHTML/SVG Chrome·문서저장/삽입/다운로드·웹 빌드 통과. Viewer 비교만·frontend/native/설치/배포 미실행.

통합 기술명세: [Mermaid 렌더링·편집·메타데이터](../MERMAID_RENDERING_TECHNICAL_GUIDE.md) — 기본/확장 구분, 렌더 큐·캐시, XY·스타일·원문 저장, AI 공식 문법 검증, 내보내기, 표면별 검증·한계와 이식 절차(2026-12-07).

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

- MDPRO-20261207-JENA-VIEW-STREAM: [AI Jena 보기 모드 실시간 문서 쓰기](changes/2026-12-07-jena-view-streaming.md) — 보기 유지·직렬 렌더·중지/완료 최종 반영, 55검사/Chrome 모의 스트림/웹 빌드 통과. Viewer 브리지 차이 확인·미이식, 실제 공급자/전체 main·PV 수식/배포/Tauri 미검증·미실행.

- MDPRO-20261130-NAS-SHARE-SERVICE: [NAS 공유 서버·MDpro 연동](../../pwShare/2026-11-30-nas-share-service.md) — 독립 HTTP/SQLite·비밀번호/만료/중지·원문 다운로드·수식/Mermaid·NAS 공유창 구현. [공유 문서 모음](../../pwShare/README.md). 로컬 API/Chrome 검증, Docker 실행/NAS/Viewer/Tauri 미검증·미실행.

- MDPRO-20261130-WINDOW-CHROME: [창 제어·최소화 보관함](changes/2026-11-30-window-chrome-minimized-docks.md) — 시스템 사용량 접힘·최소화/전체화면/닫기·하단/좌우 세로 투명 보관함·WebDAV 복원. Chrome·웹 빌드 검증, 실제 NAS/메모리 회수·Viewer/Tauri/배포 미실행.

- MDPRO-20261130-PANEL-MOVE-MODE: [ENV MDPRO 창 이동 방식](changes/2026-11-30-panel-move-mode.md) — PWA 아래 즉시이동(기본)/인식이동(3초), 저장·다중 창 동기화. Chrome 7흐름·다중 창8회귀·웹 빌드 통과. Viewer 미이식·Tauri/배포 미실행.

- MDPRO-20261130-NAS-SHARE-PLAN: [NAS 외부 공유 기술 기획](../../pwShare/NAS_EXTERNAL_SHARE_PLAN.md) — 독립 공유 서버·사본 발행·비밀번호/만료/중지·웹 열람/.md 다운로드·인증/API·배포/검증 단계. 현재 소스 정적 분석 기반 문서 전용, 서버 구현/NAS 배포/Viewer 이식/Tauri 미실행.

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

규칙 ID: `MDPRO-DEVELOPMENT-HANDOFF-01` / 작성일: 2026-10-24

## 적용 범위

WebDAV MDpro와 MDproViewer의 기능 개발, 버그 수정, 리팩터링, 이식 작업마다 이 절차를 적용한다. 코드 작업과 함께 **다른 앱에 다시 명령해 구현할 수 있는 기술문서**를 남긴다. 순수 문서·규칙 수정은 별도 변경 문서를 재귀적으로 만들지 않아도 된다. 사용자의 현재 명령이 우선한다.

| 항목 | WebDAV | MDproViewer |
| --- | --- | --- |
| MDPRO-20261112-WORKSPACE-UI | [Macro Dock·Viewer형 Jena Tidy·표 메뉴 앵커](changes/2026-11-12-macro-dock-tidy-workspace-table-anchor.md) | WebDAV 구현·Chrome 3화면·매크로/저장/Worker/모의 AI·빌드 통과 | Viewer UI·브리지 비교, 대상 미수정 | Viewer 빌드·설치 미실행 |
| MDPRO-20261112-IMAGE-INSERT-DOCK | [이미지 넣기 분할 Dock](changes/2026-11-12-image-insert-dock.md) | WebDAV 구현·Chrome 1440/800/390·25개 컨트롤·웹 빌드 통과 | Viewer 우측 정렬 소스 비교·신규 분할 미적용 | Viewer 빌드·설치 미실행 |
| 작업공간 | `C:\CusorApps\Webdav_md` | `C:\CusorApps\md-viewerVscode\md_viewer` |
| 실제 앱 저장소 | `webdav-md/` | 작업공간 루트 |
| 앱 소스 | `mdpro/` | 루트의 `js/`, `css/`, `AI_App/`, `index.html` 등 |
| 이 문서 폴더 | `webdav-md/docs/mdpro-development/` | `Docs/mdpro-development/` |
| 데스크톱 빌드 | 대상 아님 | `Tauri/`의 실제 스크립트와 설정 확인 |

동일 기능이라도 함수, 초기화 순서, 코드 보호 위치, 브리지, 저장소, 빌드 방식이 다르다. 경로에서 `mdpro/`만 삭제하거나 전체 파일을 덮어쓰는 방식으로 이식하지 않는다.

## 개발 중과 완료 전 필수 작업

1. 해당 저장소의 `AGENTS.md`, 기존 변경 목록, 관련 수식·인쇄 계약을 읽는다. 작업 전 변경 파일을 확인해 기존 작업과 이번 수정을 구분한다.
2. 원본 보존, UI 위치·기본값·저장 동작, 영향받는 보기/PV/miniPV/AI/내보내기 경로를 기록한다.
3. 구현하면서 바뀐 함수와 호출 순서, 선행 조건, 주요 diff 또는 정확한 코드 발췌를 기록한다. 소스 커밋이 없으면 미커밋이라고 적고 경로·함수명·작성일로 식별한다. 줄 번호만으로 구현을 설명하지 않는다.
4. 상대 저장소를 읽을 수 있으면 실제 대응 코드를 비교한다. 읽지 못했으면 `대상 확인 필요`라고 기록한다. 기능 이름이 같다는 이유로 이미 반영됐다고 판정하지 않는다.
5. [변경 문서 양식](CHANGE_TEMPLATE.md)으로 `changes/YYYY-MM-DD-기능명.md`를 작성하고 아래 목록을 갱신한다. 재명령 프롬프트에는 대상 경로, 읽을 문서, 변경 범위, 선행 작업, 완료 기준을 포함한다.
6. MDproViewer의 Tauri 영향은 [빌드 대기 목록](TAURI_BUILD_QUEUE.md)에 연결한다. 웹 이식, 웹 검증, 프런트엔드 준비, 네이티브 빌드, 설치 앱 검증을 각각 기록한다.
7. 원본 저장소의 문서를 우선 작성한다. 상대 저장소도 수정하도록 요청받았으면 문서 사본과 상대 목록을 갱신하되, 상대 저장소의 별도 기록은 덮어쓰지 않는다. 요청받지 않은 상대 런타임 수정·빌드·배포를 자동 실행하지 않는다.
8. 최종 응답에 문서 링크, 구현/문서화/상대 적용/빌드 상태를 구분하고 복사해 실행할 다음 명령을 제시한다.

문서의 존재는 이식 완료가 아니다. 자동 검사 통과는 실제 UI·Word·설치 앱·OS 인쇄 검증과 구분한다. 실패한 검사, 미실행 검사, 미검증 항목을 누락하지 않는다. `Docs/`가 Git에서 무시되면 새 문서의 추적 여부도 확인하고, 필요한 경우 해당 문서 경로만 ignore 예외에 추가한다. 커밋·푸시는 별도 요청을 따른다.

## 기능 기술문서

- [Mermaid 스타일 코드 적용·저장·복원 동작](MERMAID_STYLE_SOURCE_APPLY.md) — 원문/화면 source 분리·도표 포함 container 매핑·다중 계열 metadata·sourceKey·백업/undo/저장 ACK, 실제 전체 문서 수정 전후 비교·38자동/Chrome7시나리오 검증 범위와 이식 기준. 문서 전용.

- [Mermaid 렌더 후 편집 도구 통합 명세·MDproViewer 이식](MERMAID_POST_RENDER_EDITOR_PORTING.md) — 2026-11-25 현재 코드/원본 커밋·SHA256 기준. UI/기본 플로팅·접힘·무선택, 유형/범위, 생성 도구·다중 선택·내용 추가/ME·schema·저장·대상 차이·수락 검사·재명령 프롬프트. 문서 전용, Viewer 코드/빌드 미실행.

- [Mermaid Ref UI 디자인·기능 기술문서](MERMAID_REF_UI_FUNCTIONS.md) — 2026-11-13 현재 소스 기준. 화면·기능·상태·저장·브리지·검증·이식 기준. 문서 전용, 상대 앱 미이식/Tauri 빌드 없음.

## 변경 목록

- MDPRO-20261126-R-MEMBER-MATH: [R 코드의 달러 기호 수식 오인 방지](changes/2026-11-26-r-member-math.md) — bare R 체인·MathJax 3 제외 클래스·공통 캐시·37회귀/웹 빌드 통과. 실제 UI 결과는 문서 참고. Viewer 기존 구현 읽기 비교·미수정, Tauri 미실행.

- MDPRO-20261126-TABLE-CSV: [렌더링된 표 CSV 다운로드](changes/2026-11-26-table-csv.md) — Viewer CSV 선택 이식·WebDAV 브라우저 저장 연결·한글/병합/개행 실제 다운로드·모바일 터치·16회귀/웹 빌드 통과. Viewer 미수정, Tauri/설치/배포 미실행.

- MDPRO-20261125-MERMAID-NO-AUTOSELECT: [개체 자동 선택 제거](changes/2026-11-25-mermaid-no-default-selection.md) — 초기·목록 갱신·reload 강조0/수동 다중 선택 Chrome·웹 빌드 검증. Viewer 미적용/Tauri 미실행.

- MDPRO-20261125-MERGE-PUSH-RECOVERY: [오늘 작업 보존·Git 병합/푸시 복구](changes/2026-11-25-merge-push-recovery.md) — 충돌 5파일·중복 ID/변수/CSS 복구·저장 호환·170검사/Chrome18검사/Mermaid4종/웹 빌드 통과. 전체 기존 실패36건 별도 기록. Viewer 미수정·Tauri 해당 없음/미실행.

- MDPRO-20261125-MERMAID-CONTENT: [범용 텍스트·내용 추가/Jena ME 연결](changes/2026-11-25-mermaid-general-content.md) — 제목/주석/메모·위치/스타일·XY 숫자 보존·ME 준비/명시 교체·41검사/Chrome 네 유형 저장/reload/출력/웹 빌드. 실제 AI 생성/Viewer/Tauri 미실행.

- MDPRO-20261125-MERMAID-PANEL-DEFAULTS: [커스텀 기본 접기·편집 기본 플로팅](changes/2026-11-25-mermaid-panel-defaults.md) — 기존 DOM/입력 유지·Chrome 기본값/재열기/390px·39검사/웹 빌드 통과. Viewer 미적용/Tauri 미실행.

- MDPRO-20261125-MERMAID-CUSTOM2: [커스텀 hover 설명·코드 수치 항목 추가](changes/2026-11-25-mermaid-custom2-value-labels.md) — XY bar 원본 값/부분 선택·모양/위치/서식·SVG/PNG·코드 저장/reload·37검사/Chrome/기존 다중 선택 회귀/웹 빌드. Viewer 미이식/Tauri 미실행.

- MDPRO-20261125-EDITOR-SHIFT-MODES: [문서 도구 모음 가로·세로·하단바](changes/2026-11-25-editor-shift-three-modes.md) — 하단바 기본·3단계 순환·기존 상태줄 한 행 삽입·문서 공간/높이 보존·35검사/Chrome18검사/웹 빌드 통과. Viewer 기존 유사 기능 읽기 비교·미수정, Tauri/설치 미실행.

- MDPRO-20261125-MERMAID-MULTISELECT: [커스텀 다중 선택·같은 종류·XY 막대 전체](changes/2026-11-25-mermaid-custom-multiselect.md) — 그룹 생성 도구/기존 단일 설정 호환·35검사/Chrome 그룹 적용·저장/reload/웹 빌드 통과. Viewer 미이식/Tauri 미실행.

- MDPRO-20261125-MERMAID-CUSTOM-TOOLS: [수치 범위 확대·하단 커스텀 도구 만들기](changes/2026-11-25-mermaid-custom-tool-builder.md) — 사용자 지정 대상/속성/이름/범위로 새 도구 생성·JSON/코드 저장/reload·34검사/Chrome XY·한글Sankey·flowchart/웹 빌드. Viewer 미이식/Tauri 미실행.

- MDPRO-20261125-MERMAID-TYPE-CONTROLS: [유형별 Mermaid 스타일·배치](changes/2026-11-25-mermaid-diagram-type-controls.md) — 공통 스타일/점·차트 크기·유형별 배치/YAML 보존·31검사/Chrome 10종·전체 앱4종 적용/reload·PNG·웹 빌드 통과. 전체 유형/PV/실문서 미검증, Viewer 미이식/Tauri 미실행.

- MDPRO-20261125-MERMAID-EDGE-LENGTH: [연결선 길이 조절](changes/2026-11-25-mermaid-edge-length.md) — 0.5~5배·표준 코드 저장/reload 복구·28검사/Chrome 2종/웹 빌드 통과. Viewer 읽기 비교·미이식/Tauri 미실행.

- MDPRO-20261125-MERMAID-VIEW-APPEARANCE: [Mermaid 보기 스타일 수정 이식](changes/2026-11-25-mermaid-view-appearance-port.md) — WebDAV ✎·폰트/색/배치·플로팅/Dock·코드 적용/IDB 복원·27검사/Chrome 2종/웹 빌드 통과. 로컬 실제 Mermaid로 검증, CDN·사용자 원문·CM6/NAS/PV·설치 앱 미검증. Viewer 미수정/Tauri 미실행.

- MDPRO-20261115-DOCUMENT-CONTROL-FOOTER: [문서 조절기 하단 바 배치](changes/2026-11-15-document-control-footer.md) — WebDAV 구현·상태 회귀 통과, 실제 UI/Viewer 이식/Tauri/설치 검증 대기. 빌드 요청 없음.

- MDPRO-20261115-ENTER-BREAKS: [Markdown Enter 줄바꿈 보존](changes/2026-11-15-markdown-enter-breaks.md) — 공통 parser breaks:true·원문 보존·메인/PV 줄바꿈/수식8개 실제 검증. Viewer 웹 이식/frontend/native/설치 대기, 실제 인쇄/PDF 미검증.

- MDPRO-20261115-EXAONE-PORT: [LG EXAONE ENV·JENA·텍스트 도구 이식](changes/2026-11-15-exaone-provider-port.md) — WebDAV scoped 설정/공통 브리지/고정 SSE relay/EXAONE TL 구현·Chrome 합성·회귀/빌드 검증. Viewer 원본 미수정, 실제 공급자·운영 중계·Tauri frontend/native/설치 검증 대기.
- MDPRO-20261115-PARENTHETICAL-EMPHASIS: [괄호 안 통계 기울임](changes/2026-11-15-parenthetical-emphasis.md) — WebDAV 32검사·Chrome 메인 4개 r·수식 회귀·웹 빌드 통과. 실제 PV 초기화 시간 초과로 미검증. Viewer 대응 가드 존재 확인·미수정, Tauri 미실행.

- MDPRO-20261113-MERMAID-COMPACT-PREVIEW: [Mermaid Ref 저장기록 탭·프롬프트 실행 한 행·Dock·Crop](changes/2026-11-13-mermaid-ref-compact-preview.md) — WebDAV 구현·45관련검사/빌드 통과, 브라우저 소켓 권한 오류로 UI 미검증. Viewer 이식/Tauri/설치 대기, 빌드 요청 없음.

- MDPRO-20261113-TIDY-DOCK-RESPONSIVE: [TIDY Dock 반응형 1열](changes/2026-11-13-tidy-dock-responsive.md) — WebDAV 구현/빌드 통과. 브라우저 검사는 playwright-core 부재로 실행 실패, 실제 UI 미검증. Viewer 웹 이식/frontend/native/설치 대기, 빌드 요청 없음.

- MDPRO-20261113-TABLE-SIZE-COMPACT: [표 크기·편집 기본 접기·한 줄 격자](changes/2026-11-13-table-size-compact.md) — WebDAV 구현·6검사/빌드 통과, 실제 UI 미검증. Viewer 웹 이식·frontend/native/설치 대기, 빌드 요청 없음.

- MDPRO-20261113-MATH-PICKER: [Jena Math 연결·선택 상자 대비](changes/2026-11-13-jena-math-picker.md) — iframe 자체 AI 경로·Lemonade16개·UI 대비·55검사/빌드 통과. 실제 OCR 생성·Viewer 이식/Tauri/설치 미검증.

- MDPRO-20261113-TIDY-CONNECTION: [Jena Tidy·JS 연결 상태 보존](changes/2026-11-13-tidy-connection.md) — 상태 badge 보존·초기/모델 변경 확인·34검사/빌드 통과, 실제 UI/공급자 미검증·Viewer 미이식.

- MDPRO-20261113-FIGURE-CAPTION-FOLD: [그림 캡션 기본 접기·모바일 이미지 압축](changes/2026-11-13-figure-caption-fold.md) — Chrome390 접기/펼치기·6검사/빌드 통과, Viewer 미이식.

- MDPRO-20261113-MOBILE-EDITOR-MENUS: [모바일 편집 메뉴·우측 세로 Dock](changes/2026-11-13-mobile-editor-menus.md) — WebDAV 구현·표 10열/숫자입력/모바일 기본 Dock·크기/편집 접기·Mermaid Ref 압축/160px/기본 Dock·샘플/전체화면 후속 수정·Chrome 390/767/1280·35개 검사/빌드 통과, 실기기/Viewer 미검증.

- MDPRO-20261113-ME-SCOPED-CHAT: [Mermaid Ref 상단 내부 코드·대화 분할](changes/2026-11-13-me-scoped-chat.md) — 62검사·빌드·Chrome 모의 오류/중지·실제 FLM 수정/SVG·코드/미리보기 탭·390px·테마/줌/DN PNG 검증 통과, Viewer 미이식.

- MDPRO-20261113-NPU-TASK-ROUTE: [FLM NPU 실행 경로 분리](changes/2026-11-13-npu-task-route.md) — 62검사·빌드·직접 FLM 추론 OK, 실제 Mermaid UI 미검증·Viewer 미이식.

- MDPRO-20261113-MERMAID-REF-FOLD: [Mermaid Ref 코드 수정 기본 접기](changes/2026-11-13-mermaid-ref-revision-fold.md) — WebDAV 구현·빌드 통과, 실제 UI 미검증·Viewer 미이식.

- MDPRO-20261113-PROVIDER-ISOLATION: [공급자 분리·Lemonade 성능 표시](changes/2026-11-13-provider-isolation.md) — 자동 전환 제거·중복 조회 제거·실측 통계·검사/빌드 통과, 새 live 측정 네트워크 실패·Viewer 미이식.

- MDPRO-20261113-CONTINUATION-START: [이어쓰기·Auto 복구/응답 시작 최적화](changes/2026-11-13-continuation-start.md) — 단일 문서 세션·single-turn 적응·native 클릭·47검사/빌드·첫 본문714ms 실측. Viewer 미이식.

- MDPRO-20261113-LOCAL-MODEL-LOAD: [Viewer 로컬 모델 로딩 이식](changes/2026-11-13-local-model-loading-port.md) — WebDAV jobs/health·공통 버튼·제한 중계·실제 LM/Ollama 로드/생성·Lemonade 적재·검사/빌드 통과. 참고 Viewer 실제 경로 C:\CusorApps\MDPRO\MDproViewer·원본 미수정.

- MDPRO-20261113-LEMONADE-EMPTY: [Lemonade 빈 응답 복구](changes/2026-11-13-lemonade-empty-response.md) — JSON/SSE 분기·빈 결과 1회 복구·38검사/Chrome 모의/로컬 실모델/빌드 통과, 사용자 장문 동일 재현·Viewer 미확인.

- MDPRO-20261113-RESUME-ANSWER: [중단 답변 이어쓰기](changes/2026-11-13-resume-answer.md) — WebDAV 수동 버튼·중단 본문 보존·Chrome 모의 공급자·32개 검사/빌드 통과, 실제 공급자/Viewer 미검증.

- MDPRO-20261113-STUDIO-NOTICE: [AI Studio 안내 문구 제거](changes/2026-11-13-studio-model-notice.md) — 원본 구현·빈 안내 영역 접기/캐시2차 갱신·29개 계약·빌드 통과, 실제 화면/Viewer 미검증.

- MDPRO-20261113-JENA-DOCK-POPOVER: [Jena Dock popover 분리](changes/2026-11-13-jena-dock-popover.md) — WebDAV 방어 수정·Chrome iframe 7배치·29개 계약 통과, 사용자 공백 재현/해결 미확인·Viewer 미이식.

- MDPRO-20261113-HOSTED-IMAGE-REFERRER: [imgBB 보기 로딩 정책](changes/2026-11-13-hosted-image-referrer.md) — WebDAV 구현·Chrome 9항목·빌드 통과, 실제 사용자 보기/PV 미검증·Viewer 대상 없음/미이식.


| ID | 기술문서 | 원본 구현 | 상대 앱 적용 | Tauri |
| --- | --- | --- | --- | --- |
| MDPRO-20261112-TABLE-DOCK-MERGE | [표 메뉴 상단·Dock·행/열 병합](changes/2026-11-12-table-menu-dock-merge.md) | WebDAV 구현·43개 검사·Chrome desktop/mobile·빌드 통과 | Viewer 실제 layout/병합 비교·미수정 | Viewer 자산 미수정·이번 빌드 불필요 |
| MDPRO-20261112-TIDY-MENU-DOCK | [TIDY 메뉴 우측 도킹](changes/2026-11-12-tidy-menu-right-dock.md) | WebDAV 구현·Chrome 3폭/양 테마·기존 TIDY 5검사·웹 빌드 통과 | Viewer 기존 메뉴 Dock 소스 비교·WebDAV 적응·상대 미수정 | Viewer frontend/native/설치 미실행 |
| MDPRO-20261112-JENA-SERIES-RUNTIME | [Jena 군 모델·연결·독립 실행·UI 안정화](changes/2026-11-12-jena-series-runtime-port.md) | WebDAV 적응 구현·도구별 브라우저/Worker/저장 왕복·실제 Lemonade fixture 확인, 최종 검증 수치는 문서 참고 | Viewer toskill 최신본·실제 소스 비교, 원본 미수정·대상별 PNG/저장/인증 차이 보존 | WebDAV 웹 빌드, Viewer frontend/native/설치 미실행 |
| MDPRO-20261110-JENA-ALT4-DOC | [AI Jena 하단 플로팅 Alt+4 구현·모바일](changes/2026-11-10-ai-jena-alt4-bottom-floating.md) | 기존 코드 기술서 작성·UI 계약 29개 통과, 모바일 실기기 미검증·코드 미수정 | Viewer 세 배치·모바일 viewport 차이 읽기 비교·미이식 | 문서 전용·이번 재빌드 불필요 |
| MDPRO-20261110-VITE-CLASSIC-SCRIPTS | [Vite 버튼 실행 오류](changes/2026-11-10-vite-classic-script-buttons.md) | 개발 서버 script 원문 제공·13개 검사·Chrome root/nested/React iframe·빌드 통과 | Viewer 동적 import 확인·루트 Vite 설정 없음·미수정 | 서버 전용 수정·이 항목 재빌드 불필요 |
| MDPRO-20261110-ME-AI-SETTINGS | [ME AI 설정·압축 UI·도표별 테마](changes/2026-11-10-me-ai-settings-port.md) | WebDAV 이식·102개 검사·Chrome 4개 회귀·웹 빌드 통과, 실제 공급자 품질 미검증 | Viewer 원본 함수 읽기 비교·미수정 | frontend/네이티브/설치 앱 미실행 |
| MDPRO-20261113-TABLE-ANCHOR-OWNER | [표 버튼 아래 위치 보존](changes/2026-11-13-table-anchor-owner.md) | 구현·43개 검사·desktop/mobile 실제 클릭·빌드 통과 | 대상 경로 없음·미이식 | 웹 이식 후 대기 |
| MDPRO-20261112-GEMINI-FAST | [Gemini 즉시 응답 추론 복원](changes/2026-11-12-gemini-fast-thinking.md) | 구현·42개 검사·빌드 통과, 실제 속도 미측정 | 대상 경로 없음·미이식 | 웹 이식 후 대기 |
| MDPRO-20261104-WEBDAV-HWP | [HWP/HWPX 열기·내보내기 이식](changes/2026-11-04-hwp-hwpx-port.md) | 구현·69개 검사·Chrome 열기/수식/중지·빌드 통과, PV 별도 검사 실패 | Viewer 원본 읽기 비교·미수정 | Viewer 원본 존재·WebDAV 적응 역이식 불필요 |
| MDPRO-20261104-LM-FAST | [LM Studio FAST 추론 정책](changes/2026-11-04-lmstudio-fast-reasoning.md) | 요청 정책 보완·31개 검사·빌드 통과, 실속도 미측정 | 대상 경로 없음·미이식 | 이식 후 반영 대기 |
| MDPRO-20261029-SITES-INFOGRAPHIC | [Sites 인포그래픽 링크](changes/2026-10-29-sites-infographic-link.md) | URL·캐시 갱신·2개 검사·빌드 통과, UI 미검증 | 대상 확인 필요·미이식 | 웹 이식 후 반영 대기 |
| MDPRO-20261108-IMAGE-DOWNLOAD | [Mermaid·이미지 PC 다운로드](changes/2026-11-08-mermaid-image-download.md) | WebDAV DN·toPC·ME 저장 이식, 35개 검사·실제 Chrome 두 회귀·빌드 성공 | Viewer 기존 구현 읽기 비교·미수정 | native 포함·설치 앱 미검증, 빌드 미실행 |
| MDPRO-20261027-LEMONADE-DIAG | [Lemonade 연결·추론 지연 진단](changes/2026-10-27-lemonade-performance-diagnosis.md) | GPU PC 참고 측정·코드 미수정, 실제 대상인 별도 NPU 컴퓨터 미점검 | NPU/추론 경로 읽기 비교·미수정 | 자산 변경 없음·빌드 불필요 |
| MDPRO-20261027-JENA-FACE-LAYOUT | [얼굴 유지 위치 정리](changes/2026-10-27-jena-face-toggle-layout.md) | 안내 제거·파일부터 선택 가져오기 한 줄·29개 검사·빌드 통과, 실제 UI 미검증 | 대상 버튼·기능·CSS 차이 확인·미이식 | 웹 이식 후 반영 대기 |
| MDPRO-20261027-DOCX-BOLD-MATH | [DOCX 볼드 안 수식·특수문자](changes/2026-10-27-docx-bold-math.md) | 구현·32개 검사·빌드·실제 DOCX XML 확인, Word 미검증 | 대상 OMML 차이 확인·미이식 | 웹 이식 후 반영 대기 |
| MDPRO-20261027-JENA-IMAGE-UI | [AI Jena 이미지 설정 UI](changes/2026-10-27-jena-image-settings-ui.md) | 폰트·간격·청록 카드·29개 검사·빌드·Edge 도킹 확인 | 대상 클래스 차이 확인·미이식 | 웹 이식 후 반영 대기 |
| MDPRO-20261027-FMA-LEMONADE-QUALITY | [FMA Lemonade 생성·편집과 해상도](changes/2026-10-27-fma-lemonade-quality.md) | 모델별 크기·품질 공유·자동 원본 선택·90개 검사·빌드·실제256×512 생성/편집 성공 | Viewer provider 차이 확인·미이식 | 웹 이식 후 반영 대기 |
| MDPRO-20261027-WEBDAV-REFRESH | [WebDAV 새 항목 새로고침](changes/2026-10-27-webdav-new-items-refresh.md) | 목록 추가 병합·9개 검사·빌드 통과, NAS/UI 미검증 | NAS refresh 구조 비교·미이식 | 웹 이식 후 반영 대기 |
| MDPRO-20261027-FMA-STUDIO-QUOTA | [AI Studio 이미지 할당량 오류](changes/2026-10-27-fma-studio-quota.md) | 할당량 오류 안내·62개 검사·빌드 통과, 실제 편집은 계정 할당량 확인 필요 | 전송 구조 차이 확인·미이식 | 웹 이식 후 반영 대기 |
| MDPRO-20261027-FMA-PERSON | [반복 편집 인물 보존](changes/2026-10-27-fma-person-preservation.md) | 로컬 원본 참조·자동 생성 대체 방지·67개 검사·빌드 성공, 실화질 미검증 | 기존 identity/cameraOnly 차이 확인·미이식 | 웹 이식·실화질 검증 후 반영 대기 |
| MDPRO-20261027-LINK-PERSIST | [링크 삽입·저장·새로고침 원문 보존](changes/2026-10-27-link-insert-persistence.md) | 추가 수정·48개 검사·빌드·Edge 격리 HTTP 디스크 재열기 검증, NAS 재열기·배포 미확인 | 대상 native 삽입·autosave 차이 확인·미이식 | 웹 이식 후 반영 대기 |
| MDPRO-20261027-FMA-JENA-WAIT | [FMA Jena 92% 표시·편집 대기](changes/2026-10-27-fma-jena-progress-and-edit-wait.md) | 구현·67개 검사·실제 직접/앱 프록시 참조 편집 성공 | 대상 가상92% 존재 확인·미이식 | 웹 이식 후 반영 대기 |
| MDPRO-20261027-FMA-SPLIT-CLOSE | [FMA 공급자 버튼 분리·이미지 편집 닫기](changes/2026-10-27-fma-provider-buttons-and-close.md) | WebDAV 구현·51개 검사·빌드·Edge 다크/라이트 클릭 | Viewer 별도 버튼 문서 비교·닫기 미이식 | 닫기 이식 후 반영 대기 |
| MDPRO-20261027-FMA-JENA-CONNECTION | [FMA Jena 공급자·모델 선택과 연결](changes/2026-10-27-fma-jena-provider-and-transport.md) | 구현·53개 검사·빌드·4B 신규 생성 성공, 실제 편집 timeout·Google/UI 미검증 | 독립 provider 차이 확인·미수정 | 웹 이식 후 반영 대기 |
| MDPRO-20261027-IMAGE-QUALITY | [Lemonade 이미지 원본 해상도·품질 설정](changes/2026-10-27-lemonade-image-quality.md) | WebDAV 이식·90개 검사·빌드·브라우저 저장 복원, 실제 생성은 서버 오류 | Viewer 원본 읽기 비교·미수정 | 원본 웹 자산의 native 반영 대기 |
| MDPRO-20261027-IMAGE-PREVIEW | [원본 크기 이미지 미리보기·창 조작](changes/2026-10-27-original-size-image-preview.md) | WebDAV 구현·39개 검사·빌드 통과·실제 UI 미검증 | 대상 기존 창 조작·축소 정책 차이 확인·미수정 | 배율 정책 조정 후 반영 대기 |
| MDPRO-20261026-UPLOAD-ACTIONS | [업로드 이미지 도구와 접기](changes/2026-10-26-uploaded-image-actions.md) | WebDAV 구현·46개 검사·빌드 통과·실제 UI 미검증 | 갤러리·CSV 차이 확인·미이식 | 이식 후 반영 대기 |
| MDPRO-20261027-LEMONADE-SAVE-BORDER | [Lemonade 저장 버튼 테두리](changes/2026-10-27-lemonade-save-button-border.md) | WebDAV 스타일 수정·검증은 기술문서 참고 | 대상 저장 버튼 확인 필요·미이식 | 이식 후 반영 대기 |
| MDPRO-20261027-APIKEY-FOLD | [API Key 입력 기본 접기](changes/2026-10-27-openai-api-key-fold.md) | WebDAV 구현·검사/빌드 결과는 기술문서 참고 | Viewer 고유 ID 확인·미이식 | 이식 후 반영 대기 |
| MDPRO-20261026-LLAMACPP | [llama.cpp 주소 기반 연결 이식](changes/2026-10-27-llamacpp-address-only.md) | WebDAV 이식·70개 검사·빌드 통과, 실제 UI/추론 미검증 | Viewer 원본 구현 읽기 확인·미수정 | Viewer 원본 native 반영 대기 |
| MDPRO-20261026-FLUX9B-VRAM | [Flux 9B 8GB VRAM 실행 오류](changes/2026-10-26-flux9b-low-vram.md) | 로컬 프로필 저장·실제 256 생성/512 참조 편집·재로딩 지속성 검증 | 같은 서버 프로필 공유·대상 코드 미수정 | 자산 변경 없음·재빌드 불필요 |
| MDPRO-20261026-FACE-REFERENCE | [이미지 재생성 얼굴 참조 유지](changes/2026-10-26-image-face-reference.md) | WebDAV 구현·60개 검사·빌드·옵션 UI 확인, 실제 얼굴 품질 미검증 | 기존 복수 참조 전송 확인·미수정 | 웹 이식 후 반영 대기 |
| MDPRO-20261026-LEMONADE-MODELS | [Lemonade 설치 모델 전체 표시](changes/2026-10-26-lemonade-installed-model-list.md) | WebDAV 구현·캐시 버전 갱신·ENV 동기화·자동 검사·빌드, 로컬 UI 10개 검증 | 공급자 구조 차이 확인·미수정 | 대상 확인 후 반영 대기 |
| MDPRO-20261026-FMA-INSERT | [내부 FMA → 문서 IMG 전달](changes/2026-10-26-fma-document-insert.md) | WebDAV 로컬 수정·회귀 검사·빌드, 실제 UI 미검증 | 대상 구형 수신 확인·미수정 | 메시지 계약 확인 후 반영 대기 |
| MDPRO-20261026-AI-IMAGES | [AI Jena 이미지 입력과 첨부 복원](changes/2026-10-26-ai-chat-image-attachments.md) | WebDAV 로컬 구현·자동 검사·빌드, 실제 모델/UI 미검증 | 대상 복원·별도 비전 경로 확인, 추가 검증 필요·미수정 | 차이 검증 후 반영 대기 |
| MDPRO-20261026-DOCX-MERMAID | [MS Word Mermaid 이미지 보존](changes/2026-10-26-docx-mermaid-images.md) | WebDAV 로컬 구현·브라우저 DOCX 생성 검증, Word 열기 미검증 | MDproViewer 차이 확인·미이식 | 이식 후 빌드 대기 |
| MDPRO-20261024-STATS-PV | [통계 별표와 PV 표 연결](changes/2026-10-24-statistical-stars-and-pv-continuation.md) | WebDAV 로컬 구현·검증 | MDproViewer 미적용, 선행 열 분할 이식 필요 | 이식 후 빌드 대기 |

이 목록은 현재 대화에서 수행한 두 기능을 초기 등록한다. 과거 전체 개발 이력을 전부 조사·등록했다는 뜻은 아니다. 이후 작업은 이 목록에 추가하고, 기존 항목의 상태를 증거에 맞춰 갱신한다.

## Tauri 명령 처리

MDproViewer에서 “타우리앱으로 빌드”, “Tauri 빌드”, “exe/설치파일 만들어줘” 요청을 받으면 먼저 [TAURI_BUILD.md](TAURI_BUILD.md)와 [TAURI_BUILD_QUEUE.md](TAURI_BUILD_QUEUE.md)를 읽고 그 절차로 실행한다. 대기 기능을 몰래 누락하거나, 문서의 존재만으로 앱에 반영된 것으로 처리하지 않는다.

- MDPRO-20261113-MATH-FOLD: [Jena Math 이름·모델 기본 접기·연결 상태](changes/2026-11-13-jena-math-fold.md) — WebDAV 구현/검사/빌드 통과, 실제 UI 미검증. Viewer 웹 이식/frontend/native/설치 대기, 빌드 요청 없음.

- MDPRO-20261113-ME-PROVIDER-LAYOUT: [Jena ME 접기·모델 행 겹침·글자 크기](changes/2026-11-13-me-provider-layout.md) — WebDAV 구현·33검사/빌드 통과, 브라우저 소켓 권한으로 실제 UI 미검증. Viewer 웹/frontend/native/설치 대기, 빌드 요청 없음.

- MDPRO-20261113-ME-COMPACT-ACTIONS: [참고 텍스트 버튼·코드 수정 배치](changes/2026-11-13-me-compact-actions.md) — 원본 구현·33검사/빌드 통과, 실제 UI 미검증. Viewer 웹/frontend/native/설치 대기, 빌드 요청 없음.

- [Jena Table 인식 프롬프트 기본 접힘](changes/2026-11-13-table-prompt-fold.md): WebDAV 실제 소스 적용, Chrome 접힘/키보드/값 보존/실행 노출·웹 빌드 통과. Viewer 기존 구현 확인, Tauri/배포 미실행.

- MDPRO-20261114-MOVE-MODAL-LAYER: [파일 이동창 전면 표시](changes/2026-11-14-move-modal-layer.md) — WebDAV portal·레이어 수정/빌드 통과, 실제 UI 미검증. Viewer 대응 확인·이식/frontend/native/설치 대기, 빌드 요청 없음.

- MDPRO-20261114-MOVE-SOURCE-EXPAND: [이동 원본 폴더 초기 펼침](changes/2026-11-14-move-source-expand.md) — WebDAV 구현·초기값/빌드 통과, 실제 UI 미검증. Viewer 이식/frontend/native/설치 대기, 빌드 요청 없음.

- MDPRO-20261114-MOVE-SOURCE-EXPAND 후속: 파일이 있는 모든 폴더/조상 초기 펼침·파일 전용 폴더 펼침·읽기 전용 파일 행 추가. [변경 문서](changes/2026-11-14-move-source-expand.md). WebDAV 검사/빌드 통과, 실제 UI 미검증. Viewer 이식/frontend/native/설치 대기.

- MDPRO-20261120-JENA-LIVE-FLM-PORT: [Jena 보기 실시간 작성·FLM 첫 본문 이식](changes/2026-11-20-jena-live-view-flm-port.md) — WebDAV 함수 적응·35검사·Chrome 40/65문단·웹 빌드 통과. 실제 공급자 TTFT/PV 수식/Viewer native·설치 검증 대기.
