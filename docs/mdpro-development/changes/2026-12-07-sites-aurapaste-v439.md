# Sites AuraPasteV439 기본 등록

- 변경 ID: MDPRO-20261207-SITES-AURAPASTE-V439
- 작성·검증: 2026-12-07. 원본: WebDAV MDpro, 커밋 전 작성.
- 상대 앱: `C:/CusorApps/md-viewerVscode/md_viewer`, 읽기 비교만 수행. 문서 사본·런타임 수정·Tauri 빌드·설치·배포 미실행.

## 요청과 실제 구현

Sites 기본 목록에 `AuraPasteV439` / `https://share.gemini.google/LBY0ACxgBNCh`를 추가했다.
`mdpro/ShareSites/sitesshow/sitesshow.js`의 `DEFAULT_SITES_LIST`에 항목을 추가하며, 기존 `normalizeSitesList()`의 Gemini 공유 URL 병합을 그대로 사용한다. 신규 사용자와 저장 목록 사용자 모두 항목을 받는다. 기존 사용자 항목은 보존하며 동일 URL은 중복 추가하지 않는다. 저장 시 기존 Sites 저장 경로를 사용한다.
`mdpro/index.html`의 Sites 스크립트 쿼리를 `20261207-aurapaste-v439-1`로 갱신하고 기존 `tests/sitesDefaults.test.mjs`의 캐시 기대값을 갱신했다. 신규 의존성·컨트롤 변경 없음. 보기/PV/miniPV/AI/내보내기 영향 없음.

## 상대 앱 차이와 이식

| 원본 | 상대 앱 대응 | 차이·상태 |
| --- | --- | --- |
| `mdpro/ShareSites/sitesshow/sitesshow.js`의 기본 목록·정규화 | `ShareSites/sitesshow/sitesshow.js`의 동일 함수 | Viewer는 `visible` 속성과 별도 인포그래픽 마이그레이션이 존재하고 AuraPaste 항목은 없음. 전체 파일 복사 없이 기본 목록과 기존 저장 목록 병합 지점을 개별 적용해야 함. 미이식 |
| `mdpro/index.html` Sites 쿼리 | 상대 앱 `index.html` 로더 확인 필요 | 대상 캐시 처리에 맞춰 갱신. 미적용 |

## 검증

- `node --test tests/sitesDefaults.test.mjs`: 기존 계약 2개 통과.
- `node --check mdpro/ShareSites/sitesshow/sitesshow.js`: 통과.
- Node VM으로 실제 기본 목록 및 정규화 함수 실행: 신규/빈 목록/사용자 저장 목록/동일 URL 기존 목록에서 정확한 이름·주소 1개, 사용자 항목 보존, 재정규화 중복 없음 확인.
- `git diff --check`: 통과.
- `npm run build`: 통과. 기존 500 kB 초과 번들 경고 있음.
- 실제 브라우저 클릭·외부 Gemini 접근·운영 배포는 미검증. URL 등록 작업으로 공유 페이지 내용은 조회하지 않음.

## Tauri 반영 계획

대기 ID: MDPRO-20261207-SITES-AURAPASTE-V439. 상대 웹 이식·웹 검증·프런트엔드 준비·네이티브 빌드·설치 앱 검증 모두 미실행. 이식 후 Sites 자산의 Tauri 포함 여부를 확인하고 설치 앱 신규/저장 목록에서 항목과 링크를 검증한다. 빌드 요청 시 상대 `Docs/mdpro-development/TAURI_BUILD.md`를 따른다.

## 다른 앱에서 다시 실행할 명령

```text
C:/CusorApps/md-viewerVscode/md_viewer에서 AGENTS.md와 C:/CusorApps/Webdav_md/webdav-md/docs/mdpro-development/changes/2026-12-07-sites-aurapaste-v439.md를 읽고 Sites에 AuraPasteV439(https://share.gemini.google/LBY0ACxgBNCh)를 기본 등록해줘. 기본 목록·저장 목록 병합·로더 캐시를 확인하고 Viewer의 visible 설정과 인포그래픽 마이그레이션을 보존해줘. 전체 파일 덮어쓰기 없이 신규/기존 목록과 중복 방지·실제 클릭을 검증하고 문서·목록·Tauri 대기 상태를 갱신해줘. 빌드·배포는 하지 말고 미검증 항목을 구분해줘.
```
