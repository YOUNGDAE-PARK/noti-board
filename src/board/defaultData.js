export const STORAGE_KEY = 'family_noti_board_v5';
export const UNLOCK_SESSION_KEY = 'board_unlocked';
export const DEFAULT_PIN = '2027';

export const MS_PER_DAY = 86_400_000;
export const UPCOMING_EVENT_WINDOW_DAYS = 90;
export const DEFAULT_VISIBLE_COUNT = 3;

export const DOC_CATEGORIES = [
  '디미고/입시',
  '디미고/학교생활',
  '디미고/학사·진학',
  '가족/생활',
  '기타',
];

export const MEMO_COLOR_OPTIONS = [
  ['yellow', '노랑 (기본)'],
  ['blue', '파랑'],
  ['green', '초록'],
  ['pink', '분홍'],
];

export const DEFAULT_DATA = {
  settings: {
    lockEnabled: false,
    pin: DEFAULT_PIN,
    driveFolderUrl: 'https://drive.google.com/drive/folders/1ujgfntAzXieKBq4ps_JOVPWluYL7VR-_',
    syncUrl: 'https://script.google.com/macros/s/AKfycbwjQtXOFh3B1lt8f5UqSvse27IyY9VSgDr5kZXrcfo9fUHYKt1A5h_XtMi_QocyIs13/exec',
  },
  ddays: [
    { id: 'd1', title: '2027 디미고 입학일 (예정)', date: '2027-03-02' },
    { id: 'd2', title: '중3 겨울방학 자기주도 학습 시작', date: '2026-12-26' },
    { id: 'd_diag1', title: '디미고 1차 진단고사 · 1차 방학과제 마감', date: '2027-01-20' },
    { id: 'd_diag2', title: '디미고 2차 진단고사 · 2차 방학과제 마감', date: '2027-02-23' },
  ],
  docs: [
    {
      id: 'doc1',
      title: '디미고 e-비즈니스과 2027 신입생 종합가이드',
      category: '디미고/입시',
      sourcePages: '웹 조사 + OT 23·35쪽 반영',
      desc: '학교생활 · 교육과정 · 내신 5등급제 · 대입 전략 총정리 (공식 OT 수치 반영)',
      localPath: 'docs/dimigo_ebiz_2027_guide.md',
      url: 'https://drive.google.com/file/d/1H1ozpC1TDbAqkunlEehr9KXjnsGo9i03/view?usp=drivesdk',
    },
    {
      id: 'ot_01',
      title: '01. 학교법인 이산학원 & 02. 학교 현황',
      category: '디미고/학교생활',
      sourcePages: 'OT 자료집 7쪽 및 7쪽 직전',
      desc: '설립 이념·비전·학교 연혁(2001~2027), 교직원(62명)·교원(39명)·신입생(183명)·시설 현황',
      localPath: 'doc/01-school-overview.md',
      url: 'https://drive.google.com/file/d/1ggfUZwqcA80smqeCSe7UcoljP_mCu2oT/view?usp=drivesdk',
    },
    {
      id: 'ot_02',
      title: '03. 일과시간 운영 (평일·토요일·일요일/휴무일)',
      category: '디미고/학교생활',
      sourcePages: 'OT 자료집 7쪽 이후 ~ 11쪽 이전',
      desc: '평일·토요일·일요일 포함 휴무일 잔류 시간표, 야간·심야자습, 일요일 외출·귀교 안내',
      localPath: 'doc/02-daily-schedule.md',
      url: 'https://drive.google.com/file/d/1qLL4CS_FY8fa4z8Zp2f77Lfb6iE9gBFm/view?usp=drivesdk',
    },
    {
      id: 'ot_03',
      title: '04. 출결처리 안내 및 교외체험학습 안내',
      category: '디미고/학교생활',
      sourcePages: 'OT 자료집 11쪽 이전 ~ 13쪽',
      desc: '결석·지각·조퇴·결과 기준, 증빙서류, H-class 신고서 작성법, 학교장 출석 인정 체험학습(연 10일)',
      localPath: 'doc/03-attendance-and-field-trip.md',
      url: 'https://drive.google.com/file/d/1AgYXqvz0ybgVFqIfkZVKu-sCpEJ095LM/view?usp=drivesdk',
    },
    {
      id: 'ot_04',
      title: '05. 교육과정 편성 · 06. 방과후학교 · 07. 베네듀(BENEDU)',
      category: '디미고/학사·진학',
      sourcePages: 'OT 자료집 15쪽 ~ 17쪽',
      desc: '비즈니스·소프트웨어 계열 교육과정 단위표, 방과후학교 개설과목, 베네듀 메뉴·로그인 방법',
      localPath: 'doc/04-curriculum-and-programs.md',
      url: 'https://drive.google.com/file/d/15qpt7qcWnQoORc3HEKiOSlV3tMYQG0Fo/view?usp=drivesdk',
    },
    {
      id: 'ot_05',
      title: '08. IT 교육 프로그램 & 09. 취창업 프로그램',
      category: '디미고/학사·진학',
      sourcePages: 'OT 자료집 17쪽 이후 ~ 21쪽',
      desc: 'IT 역량UP·전공UP·연구동아리·자격증 계획, 창업동아리 14개·연간계획, 학습중심 현장실습',
      localPath: 'doc/05-it-and-career-programs.md',
      url: 'https://drive.google.com/file/d/1IJmBxpLD9jBJIB2S9KY0WpvaJa_WN6yH/view?usp=drivesdk',
    },
    {
      id: 'ot_06',
      title: '10. 대입 전형 및 수능 안내',
      category: '디미고/학사·진학',
      sourcePages: 'OT 자료집 23쪽 직전 ~ 23쪽',
      desc: '특성화고 특별전형, 2028 수능·학생부 대입 반영 항목, 대입전형자료 변경사항, 주요 대학 진학 현황',
      localPath: 'doc/06-college-admission.md',
      url: 'https://drive.google.com/file/d/1ZiE4xdo4KlJwfy1pHM5Rj8Bz7jSY45pN/view?usp=drivesdk',
    },
    {
      id: 'ot_07',
      title: '14. 장학 규정 안내 & 15. 방학 과제·진단고사 일정',
      category: '디미고/입시',
      sourcePages: 'OT 자료집 33쪽 및 33쪽 다음',
      desc: 'IT·성적 우수 장학금 기준, 국·수·영·IT 방학 과제, 1·2차 진단고사 일정 및 출제 범위',
      localPath: 'doc/07-scholarship-and-vacation-tasks.md',
      url: 'https://drive.google.com/file/d/1vShQlotnnNA0qYCpeERbMHDqoddqMn-r/view?usp=drivesdk',
    },
    {
      id: 'ot_08',
      title: '16. 학교 납부금·등록금 납부 및 신입생 교과서 안내',
      category: '디미고/입시',
      sourcePages: 'OT 자료집 35쪽 및 35쪽 다음',
      desc: '분기별 학비·기숙사비·급식비, 신입생 등록금(2,663,230원), 수익자부담경비·보류 신청, 교과서 목록',
      localPath: 'doc/08-tuition-and-textbooks.md',
      url: 'https://drive.google.com/file/d/1wb9O4epCdB-r4RTwZz0a54kwOO4OprqN/view?usp=drivesdk',
    },
    {
      id: 'ot_09',
      title: '건물 배치 안내 및 본관·정보기술문화센터 평면도',
      category: '디미고/학교생활',
      sourcePages: 'OT 자료집 부록 (35쪽 이후)',
      desc: '학교 전경 드론 배치, 본관동(지하1층~3층)·정보기술문화센터(1층~5층) 실별 평면도',
      localPath: 'doc/09-campus-facilities-and-floorplans.md',
      url: 'https://drive.google.com/file/d/1_6PHBBr1DTjcfrDe1YXYGUevkXRl_LAu/view?usp=drivesdk',
    },
  ],
  bookmarks: [
    {
      id: 'b_notebook',
      title: '디미고 OT AI 챗봇 (Google Notebook)',
      desc: '2027 OT 자료집 전체(.md) 기반 AI 질의응답 챗봇',
      url: 'https://notebook.google.com/notebook/46f3a831-cfb5-478d-93fb-f53196b40aa7',
    },
    {
      id: 'b1',
      title: '한국디지털미디어고등학교 공식 홈페이지',
      desc: '학사일정, 입학안내, 공지사항 확인',
      url: 'https://www.dimigo.hs.kr',
    },
    {
      id: 'b3',
      title: '학교알리미',
      desc: '수익자부담경비(학비/기숙사비) 및 교육과정 공시',
      url: 'https://www.schoolinfo.go.kr',
    },
    {
      id: 'b4',
      title: '대입정보포털 어디가',
      desc: '특성화고 특별전형·학종 대학별 입시요강',
      url: 'https://www.adiga.kr',
    },
  ],
  events: [
    { id: 'e_pay_method_start', date: '2026-12-04', title: '[디미고] 수익자부담경비 납부방법 신청 시작 (~12/18, 자료집 35쪽)' },
    { id: 'e_fee_defer_start', date: '2026-12-07', title: '[디미고] 법정자격 대상자 교육비 납입 보류 신청 시작 (~12/31, 자료집 35쪽)' },
    { id: 'e_pay_method_end', date: '2026-12-18', title: '[디미고] 수익자부담경비 납부방법 신청 마감 (자료집 35쪽)' },
    { id: 'e_fee_defer_end', date: '2026-12-31', title: '[디미고] 법정자격 대상자 교육비 납입 보류 신청 마감 (자료집 35쪽)' },
    { id: 'e_grad_23', date: '2027-01-15', title: '[디미고] 제23회 졸업식 예정 (OT 01. 학교 연혁)' },
    { id: 'e_tuition_start', date: '2027-01-18', title: '[디미고] 신입생 등록금 납부 기간 시작 (~1/22 예정, 자료집 35쪽)' },
    { id: 'e_diag_1', date: '2027-01-20', title: '[디미고] 신입생 1차 진단고사 및 1차 방학 과제 마감 (OT 15단원)' },
    { id: 'e_tuition_end', date: '2027-01-22', title: '[디미고] 신입생 등록금 납부 기간 마감 예정 (자료집 35쪽)' },
    { id: 'e_diag_2', date: '2027-02-23', title: '[디미고] 신입생 2차 진단고사 및 2차 방학 과제 마감 (OT 15단원)' },
    { id: 'e1', date: '2027-03-02', title: '2027학년도 제26회 신입생 입학식 (예정, OT 01. 학교 연혁)' },
  ],
  memos: [
    {
      id: 'm1',
      author: '가족 공지',
      color: 'blue',
      date: '2026-12-03',
      text: '겨울방학 동안 고1 공통수학·영어 기초와 파이썬/Figma를 가볍게 예습하고, 기숙사 준비물 리스트를 함께 체크해요',
    },
  ],
  routines: ['스픽', '영어', '국어'],
  routineLogs: {},
};

export const SEED_DOC_IDS = new Set(DEFAULT_DATA.docs.map((d) => d.id));
export const REMOVED_SEED_DOC_IDS = new Set(['ot_readme']);
