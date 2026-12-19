# 윤하네 공유 보드 (`noti-board`)

가족이 D-Day, 데일리 루틴, 가족 메모, 공유 문서, 북마크, 일정을 한곳에서 확인하고 관리하는 웹 대시보드입니다.

- **배포 URL**: https://yunha-noti-board.pages.dev

## 주요 기능

- **주요 D-Day**: 직접 등록한 D-Day와 90일 이내의 캘린더 일정을 자동으로 모아 카운트다운 표시
- **데일리 루틴**: 날짜별 루틴 체크, 완료율 진행 바, 대시보드 설정에서 루틴 항목 편집, 완료 **1개당 1,000원 누적 포인트** 자동 집계 및 `누적 관리` 모달(항목별 누적 횟수·포인트, 지급/정산 등록·삭제, 날짜별 완료 기록 바로가기)
- **가족 메모 보드**: 작성자·날짜·컬러 마커로 구분되는 가족 공지 및 메모 작성·수정·삭제
- **공유 문서 허브**: 카테고리별(`디미고/입시`, `가족/생활`, `기타`) 필터링 및 로컬 Markdown/외부 문서 미리보기 모달
- **링크 북마크 보드**: 자주 방문하는 사이트 및 참고 링크 관리
- **가족 캘린더 & 일정**: 월간 달력 탐색 및 날짜별 일정 추가·수정·삭제
- **영어 단어 퀴즈 (별도 페이지)**: 공유 보드에서는 `영어 단어 퀴즈` 링크만 두고, `quiz.html`에서 워드마스터 수능 2000 대표 단어 10개를 **문장 빈칸 / 유의어·유사어 / 반의어** 3가지 유형(4지선다)으로 풉니다. 전체 혼합·유형별 필터, 즉시 채점과 해설(뜻·예문 해석·보기별 뜻풀이·유의어/반의어), 진행률, 다시 풀기, 복습 목록을 지원하고 진행 기록은 공유 보드와 분리된 `localStorage` 키(`yunha_english_quiz_v2`)에만 저장합니다.
- **배틀 스터디(솔로 챌린지) 모드**: 같은 퀴즈를 다크 아레나 HUD에서 혼자 도전합니다. 문제당 15~20초 카운트다운(마지막 5초 경고), 정답 시 스코어·콤보 배율·스피드 보너스와 진행 바 타격 연출, 오답·시간 초과 시 집중력 20 감소와 화면 흔들림, 집중력이 0이면 GAME OVER 뒤 집중력 회복으로 이어서 도전, 모든 문항을 끝내면 STAGE CLEAR/PERFECT CLEAR 결과를 보여 줍니다. 최고 점수·최대 콤보는 `yunha_english_quiz_battle_v1`, 진행 중인 판(집중력·점수)은 `yunha_english_quiz_battle_run_v1`에 저장되어 새로고침해도 이어집니다. `quiz.html?selftest=1`로 챌린지 규칙·저장·화면 자기 점검을 실행합니다.
- **누적 오답 · 오답풀기**: 오답과 시간 초과를 문항별로 `yunha_english_quiz_lifetime_wrong_v1`에 영구 누적합니다. 상단 **오답풀기 (N)** 탭은 누적 오답이 많은 문제부터(내림차순) 새 덱을 만들어 솔로 배틀로 풀게 하고, 문제 카드·복습 목록·취약 단어 패널에 `누적 오답 3회` 배지를 보여 줍니다. 누적 오답은 “기록 지우고 새 배틀”이나 오답풀기에서 정답을 맞혀도 지워지지 않습니다(삭제 API 자체를 두지 않음). 누적 오답이 0이면 안내 화면과 함께 일반 모드로 돌아가는 버튼을 제공합니다.
- **문제 생성 기준 문서**: 새 단어·문항을 이어서 만들 때의 출제 기준과 확장 절차는 [docs/QUIZ_GENERATION_GUIDE.md](docs/QUIZ_GENERATION_GUIDE.md)에 정리했습니다.
- **수학 오답 메타인지 분석 시스템 (별도 페이지)**: 공유 보드 상단의 `수학 오답 분석` 링크로 이동하는 `math.html`에서 Google Sheets(`오답로그` 시트) JSONP 연동 및 로컬 캐시를 통해 수학 오답을 누적 관리합니다. 상단 탭은 `현황 대시보드`, `유사문제 출제`로 간소화했으며, 대시보드의 **총 누적 오답** 카드(또는 전체 보기 링크)를 누르면 저장시간 내림차순(최신순)으로 정렬된 오답 목록으로 이동합니다. 상세 분석 드로어 안의 `상세 분석` / `원문` 메뉴에서 4단계 메타인지 코칭과 촬영 원문 사진(회전·확대·드라이브 열기)을 함께 볼 수 있으며, CSV 내보내기/TSV 붙여넣기도 지원합니다.
- **영어 오답 메타인지 분석 시스템 (별도 페이지)**: 공유 보드 상단의 `영어 오답 분석` 링크로 이동하는 `english.html`에서 `영어_오답_누적DB` 기반 초기 데이터(`src/english/seedRecords.js`)와 Google Sheets(`오답로그` 시트) JSONP 연동으로 영어 오답을 누적 관리합니다. `math.html`과 동일한 2탭 구조(`현황 대시보드`, `유사문제 출제`), **총 누적 오답** 카드 클릭 → 저장시간 내림차순(최신순) 오답 목록, 상세 분석 드로어 내 `상세 분석` / `원문`(촬영 원문 사진 + 지문 전체 원문·선택지) 메뉴, 유형·오답원인별 분포, 4단계 메타인지 코칭, CSV 내보내기/TSV 붙여넣기를 지원합니다.
- **통합 검색 및 PIN 잠금**: D-Day·문서·북마크·일정·메모 실시간 검색 및 가족 비밀번호(PIN) 잠금 지원
- **Google 계정 로그인 & Cloud Firestore 동기화**: 모든 페이지(`index.html`, `quiz.html`, `english.html`, `math.html`, `campus3d.html`)에서 Google 계정을 필수로 로그인합니다. 공유 보드는 `sharedBoards/family`에 저장되어 로그인한 사용자들이 실시간(`onSnapshot`)으로 함께 공유하고, 영어 단어 퀴즈와 3D 캠퍼스 RPG 기록은 로그인한 Google 계정(`users/{uid}/apps/*`)별로 분리 저장됩니다. 기존 Google Sheets 보드와 브라우저 `localStorage` 기록의 1회 이관도 지원합니다. 연동 절차는 [docs/FIREBASE_SETUP.md](docs/FIREBASE_SETUP.md)를 참고하세요.

## 파일 구조

```text
.
├── index.html                    # 대시보드 마크업 및 모달 구조
├── auth.css                      # Google 로그인 게이트 · 계정 바 · 이관 모달 스타일
├── tokens.css                    # Hallmark Ink 테마 디자인 토큰
├── base.css                      # 기본 리셋 및 타이포그래피·접근성 규칙
├── styles.css                    # 대시보드 레이아웃 및 컴포넌트 스타일
├── campus3d.html                 # 디미고 3D 캠퍼스 맵 마크업
├── campus3d.css                  # 3D 캠퍼스 HUD·모바일 컨트롤·게임 UI 스타일
├── quiz.html                     # 영어 단어 배틀 페이지 마크업(공유 보드에서 링크로 이동)
├── quiz.css                      # 다크 아레나 HUD·HP·타이머·콤보·타격 연출·결과 화면 스타일
├── english.html                  # 영어 오답 메타인지 분석 시스템 페이지 마크업(공유 보드에서 링크로 이동)
├── math.html                     # 수학 오답 메타인지 분석 시스템 페이지 마크업(공유 보드에서 링크로 이동)
├── server.js                     # 로컬 정적 파일 개발 서버
├── firebase.json                 # Firebase Firestore 규칙 설정(정적 배포 제외)
├── firestore.rules               # Cloud Firestore 보안 규칙(정적 배포 제외)
├── src/
│   ├── firebase/                 # Google 로그인 게이트 · 계정별/공유 Firestore 동기화
│   │   ├── config.js
│   │   ├── client.js
│   │   ├── authGate.js
│   │   ├── syncedStorage.js
│   │   └── boardSync.js
│   ├── board/                    # 공유 보드 상태 관리·렌더링·모달·동기화 모듈
│   │   ├── defaultData.js
│   │   ├── utils.js
│   │   ├── store.js
│   │   ├── renderers.js
│   │   ├── modals.js
│   │   └── main.js
│   ├── campus3d/                 # 3D 캠퍼스 씬·건물·실내·캐릭터·게이미피케이션 모듈
│   │   ├── data/
│   │   ├── scene/
│   │   ├── world/
│   │   ├── interiors/
│   │   ├── student/
│   │   ├── gameplay/
│   │   ├── gamification/
│   │   ├── controls/
│   │   ├── ui/
│   │   ├── selftest.js
│   │   └── main.js
│   ├── quiz/                     # 영어 단어 퀴즈 데이터·진행 상태·배틀 규칙·렌더링 모듈
│   │   ├── data.js               # 단어 10개 × 3유형(빈칸/유의어/반의어) 문제·해설 데이터
│   │   ├── battle.js             # 집중력·콤보·스코어 규칙, 최고 기록·진행 판 저장
│   │   ├── battleTimer.js        # 문제당 카운트다운(일시정지·재개·만료)
│   │   ├── quizStore.js          # 문항별 정답/시간 초과 기록·복습 목록·모드
│   │   ├── lifetime.js           # 지워지지 않는 누적 오답(문항별 횟수)·취약 단어 집계
│   │   ├── quizView.js           # 아레나 HUD·문제 카드·해설·결과 화면 렌더링
│   │   ├── selftest.js           # `?selftest=1` 규칙·저장·화면 자기 점검
│   │   └── main.js               # 이벤트·타이머·타격 연출 연결
│   ├── english/                  # 영어 오답 메타인지 분석 시스템 로직·초기 DB 시드·Google Sheets JSONP 연동
│   │   ├── main.js
│   │   └── seedRecords.js
│   └── math/                     # 수학 오답 메타인지 분석 시스템 로직·Google Sheets JSONP 연동
│       └── main.js
├── docs/
│   ├── dimigo_ebiz_2027_guide.md # 내장 Markdown 가이드 문서
│   ├── FIREBASE_SETUP.md         # Firebase Auth · Cloud Firestore 연동 가이드
│   └── QUIZ_GENERATION_GUIDE.md  # 단어 퀴즈 문제 생성 기준·확장 절차
├── .cfignore                     # Cloudflare Pages 배포 제외 목록
└── .github/workflows/deploy.yml  # main 브랜치 push 시 Cloudflare Pages 자동 배포
```

## 로컬 실행

정적 웹 앱이므로 로컬 정적 서버로 바로 실행할 수 있습니다.

```bash
npx serve .
```

## 배포

`main` 브랜치에 push하면 [deploy.yml](.github/workflows/deploy.yml) 워크플로가 실행되어 정적 파일만 추출한 뒤 Cloudflare Pages(`yunha-noti-board`)에 자동 배포합니다.

### 필요한 GitHub Actions Secrets
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
