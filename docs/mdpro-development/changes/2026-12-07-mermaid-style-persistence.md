# 2026-12-07 도표 스타일 코드 적용·문서 저장·다른 환경 재열기

- 변경 ID: MDPRO-20261207-STYLE-PERSISTENCE
- 원본: `C:\CusorApps\Webdav_md\webdav-md`, 대상: `C:\CusorApps\md-viewerVscode\md_viewer`.
- 작성·최종 확인: 2026-12-07, 미커밋. 대상 사본/런타임 수정 없음.
- 상태: WebDAV 구현, 실제 Chrome inDB 저장·MD 다운로드·새 브라우저 컨텍스트 재열기 검증. WebDAV 서버 저장 응답은 실제 함수의 모의 host 검사. 운영 NAS/배포/Viewer 이식/frontend/native/설치 앱 검증 미실행.

## 요청과 완료 기준

스타일을 조절하고 ‘코드에 적용’을 누르면 원문에 설정을 기록하고 현재 문서 저장을 완료해야 한다. 해당 MD 파일을 다른 위치의 MDpro에서 열어도 설정을 복원해야 한다. 이전 코드 기록과 기존 기능은 보존한다. 저장 실패를 성공으로 표시하지 않는다.

이 변경의 호환 대상은 같은 기능을 갖춘 MDpro 렌더러다. 일반 Mermaid 뷰어는 MDPRO 주석에 저장된 계열별 점·숫자 위치·커스텀 설정을 해석하지 않는다. 그 뷰어까지 동일한 외형을 보장하는 변경이나 Viewer 앱 자동 이식은 이번 작업에 포함하지 않았다. 외형만 전달할 때 기존 SVG/PNG 내보내기는 유지한다.

## 확인한 원인

1. `downloadMarkdownFile → MermaidExtensions.portableMarkdown → prepare`와 도표 코드 복사는 이름 있는 `line "계열" [...]`를 표준 line 문법과 범례 메타데이터로 바꾼다. 기존 appearance의 `xy/custom/custom2.sourceKey`는 바꾸기 전 원문에 묶여 있었다. 다운로드 파일은 설정을 포함해도 재열기에서 다른 원문으로 판단해 설정을 무시할 수 있었다. 기존 테스트는 변환 전 saved 문자열 재열기만 검사했다. 새로운 단위 검사에서 `b2cc5068-71` 대 `7c426ae7-156` 불일치로 실제 실패를 재현했다.
2. 기존 코드 적용은 편집 원문 교체와 inDB의 이전 코드 보관까지만 기다렸다. `performAutoSave`는 비동기 요청이며 WebDAV 호스트 문서의 서버 저장 완료를 기다리는 경로도 아니었다.

## 실제 구현

### 저장 파일의 스타일 식별값 보존

- `mdpro/js/mermaid/appearance-source.js`: `rebasePortable(source, portable)` 추가. 원래 source의 managed 주석 JSON을 읽고 `sourceKey(source)`와 **현재 일치하는** xy/custom/custom2에 대해서만 변환 후 `sourceKey(portable)`로 갱신한다. 원본 숫자·다른 설정·원문 의미는 변경하지 않는다. 이미 데이터가 바뀌어 오래된 key는 갱신하지 않는다. 잘못된 JSON/관리 주석은 그대로 두며 정상 렌더 검증을 우회하지 않는다. JSON 재기록은 함수형 replace와 기존 `%` 이스케이프를 사용한다.
- `mdpro/js/mermaid/mermaid-extensions.js`: prepare에서 표준 코드+범례 주석을 만든 뒤 위 함수를 호출한다. 코드 복사와 MD 다운로드는 모두 기존 prepare 경로를 사용하므로 같은 보정을 받는다. source 모듈이 없는 독립 실행은 기존 동작을 유지한다. 동일 파일에 반복 적용하면 변환이 안정적이다.

### 코드 적용 후 현재 문서 저장

- `mdpro/js/app.js`: `MermaidAppearanceEditor.persist` 추가. WebDAV 문서는 host 저장 훅, 연결된 로컬 파일은 기존 `saveCurrentLocalFile`, 연결된 inDB/SQLite 문서는 강제 autosave 및 `storageAutoSavePromise` 완료 확인을 사용한다. 저장 위치가 없는 새 문서는 `{saved:false}`로 반환하여 완료로 오인하지 않게 한다.
- `appearance-source.js`: `apply`는 원문 교체/이전 코드 보관 후 `persist`를 기다린다. 저장 실패는 “코드는 적용되었지만 문서 저장에 실패했습니다”로 구분한다. 실패 후 편집 원문은 유지한다. 같은 코드로 재시도할 때 불필요한 이전 코드 기록이나 ‘원본과 같은 코드’ 오류 없이 저장을 다시 시도한다. 복원/Jena 코드 교체의 기존 replace 동작은 변경하지 않았다.
- `mdpro/js/webdav-host-bridge.js`: `persistMermaidStylesToWebDav()`가 requestId/문서 경로/내용 스냅샷을 보낸다. 30초 내 parent의 동일 requestId·경로·내용 성공 응답을 기다린다. 다른 origin/source, 다른 requestId, 경로 불일치는 완료 처리하지 않는다. 실패/시간 초과는 reject한다. 기존 일반 저장 메뉴·새 위치 저장 계약은 그대로다.
- `src/components/MdproEditor.jsx`: 기존 `webdav-save-document` 처리에서 requestId가 있을 때 명시적인 결과 응답을 추가한다. 열린 경로가 바뀜/onSave false/동기·비동기 예외를 실패로 전달한다. 실제 onSave 완료 후에만 성공한다. 이전 일반 저장 및 저장 후 닫기도 보존한다.
- `mermaid_render.js`: 결과에 따라 “코드에 적용되었습니다. 문서 저장도 완료했습니다.” 또는 저장 위치 미지정 시 문서 저장/MD 내보내기 안내를 표시한다. 알림은 이전 [결과 알림 구현](2026-12-07-xy-live-offset-action-feedback.md)을 사용한다.
- index/source/extensions/renderer/app 쿼리, host bridge URL 및 PWA 캐시를 갱신한다. 기존 동시 변경은 되돌리지 않았다. 신규 외부 의존성 없음.

## 상대 앱 대응표와 이식 순서

2026-12-07 실제 대상 읽기 비교:

| WebDAV | Viewer 실제 상태/적응 | 이식 상태 |
| --- | --- | --- |
| `appearance-source.js` | 대상 `js/mermaid/appearance-source.js`에 기존 apply/serialize/readAppearance 있음. 최신 xy/rebasePortable 없음 | 기능 단위 이식 필요 |
| `mermaid-extensions.js` | 대상 `js/mermaid/mermaid-extensions.js` 없음 | portable 확장 선행 이식 필요 |
| `MermaidAppearanceEditor.persist` | 대상 editor/native 저장 구조에 맞는 완료 확인 필요 | WebDAV app.js 전체 복사 금지 |
| host bridge/React onSave | WebDAV 전용 iframe 저장 계약 | Viewer에 복사하지 않고 대상 Tauri/파일/DB 저장 API에 적응 |

[XY 스타일 선행 문서](2026-12-07-xy-plot-style.md)의 저장·렌더 연결과 portable 확장을 먼저 확인한다. Viewer의 독립 커스텀·브리지·파일 저장·네이티브 동작을 유지한다. 대상 경로에 파일이 존재한다는 것만으로 적용 완료로 판정하지 않는다.

## 원문 변환·저장 검증

- `node --test tests/mermaidStylePersistence.test.mjs tests/webdavNewDocumentSave.test.mjs tests/webdavAutosave.test.mjs tests/mermaidAppearanceXY.test.cjs tests/mermaidAppearanceSource.test.cjs tests/mermaidAppearanceCustom2.test.cjs tests/mermaidExtensions.test.mjs`: **35 통과**.
- 신규 `mermaidStylePersistence.test.mjs`: 실제 bridge와 React host 메시지 처리 코드를 연결해 저장 미완료 시 pending, 성공 응답 이후 완료, 실패 false/throw, 문서 전환, 잘못된 origin, 저장 경로 미지정 검사. 실제 NAS 요청은 모의한다.
- XY 회귀: portable 다운로드/복사 시 sourceKey 갱신, 반복 변환 안정성, 변환 후 이름/값 보존, 데이터가 바뀐 stale 설정의 자동 재연결 방지.

## 실제 브라우저 재열기 검증

- `node tests/mermaidAppearanceXY.browser.cjs`: Chrome 통과. 기존 스타일·포커스·양음수 좌표·초기화·모바일·SVG/PNG·main/preview형 컨테이너 회귀 포함.
- 실제 `MDPStorage.createDocument`로 inDB 문서 생성 후 버튼으로 적용. 저장소에서 문서를 다시 읽어 현재 editor 원문과 일치하는지 확인. 저장 실패 모의 후 같은 코드 재적용/저장 재시도 통과. reload 시 동일 문서 ID를 다시 열어 변경 기록도 확인.
- 실제 `downloadMarkdownFile`로 MD 다운로드 → 브라우저의 FileReader로 읽기 → 기존 IDB/localStorage/캐시 없는 새 브라우저 컨텍스트에서 다른 파일명으로 열기. 색상·두께·막대별 색·점·값 글자 복원 확인. 실제 파일의 BOM을 읽는 브라우저 파일 경로를 사용했다.
- 증거: `artifacts/mermaid-style-persistence-20261207/styled-chart.md`, `fresh-context.png`. 새 환경에서 복원된 그래프를 시각 확인했다.
- 수정 JS syntax 검사, `git diff --check`, `npm run build` 통과. 웹 빌드는 기존 chunk 크기 경고 있음.
- 운영 NAS/운영 사이트 캐시·실제 로컬 파일 쓰기·SQLite·다른 브라우저 제품·전체 PV/miniPV 조작·인쇄/PDF/Word·Viewer 설치 앱은 미검증. 이미 오래된 파일에서 sourceKey가 잘못된 상태는 임의로 재연결하지 않는다. 원문에서 스타일을 다시 조절해 적용/저장해야 한다.

## Tauri 반영 계획

대기 ID `MDPRO-20261207-STYLE-PERSISTENCE`. 대상 웹 이식/웹 검증/frontend 준비/native 빌드/설치 앱 검증 모두 미실행. 대상 앱 저장 API의 성공 응답을 기다리고, native 저장 실패 시 코드 적용과 저장 실패를 구분해야 한다. source/extensions/renderer/index 자산과 저장 연결을 frontend에 포함한 뒤 사용자 빌드 요청 시 대상 `Docs/mdpro-development/TAURI_BUILD.md`를 따른다. 이번 작업에서 Tauri 빌드·설치·배포하지 않았다.

## 다른 앱에서 다시 실행할 명령

```text
C:\CusorApps\md-viewerVscode\md_viewer에서 AGENTS.md와
C:\CusorApps\Webdav_md\webdav-md\docs\mdpro-development\changes\2026-12-07-mermaid-style-persistence.md 및
2026-12-07-xy-plot-style.md를 읽어줘. 선행 XY/portable 저장 연결을 확인한 뒤,
호환 코드 변환 시 현재 원문과 일치하는 xy/custom/custom2.sourceKey만 새 원문에 연결하고,
코드에 적용 후 대상 앱의 실제 파일/DB 저장 완료까지 기다리도록 기능 단위로 이식해줘.
WebDAV bridge와 app.js 전체를 복사하지 말고 Viewer/Tauri 저장 API에 맞춰 구현해줘.
실패 시 코드 적용과 저장 실패를 구분하고 같은 코드 저장 재시도를 지원해줘.
MD 다운로드 후 깨끗한 새 환경 재열기, 실제 저장소 재조회, stale 설정 보호, 저장 실패/재시도,
기존 기능을 검증하고 문서·목록·Tauri 대기 상태를 갱신해줘.
이번 명령에 Tauri 빌드·설치·배포는 포함하지 않아. 미검증 경로는 별도로 보고해줘.
```
