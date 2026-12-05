const STORAGE_KEY = 'family_noti_board_v5';

const DEFAULT_DATA = {
  settings: {
    lockEnabled: false,
    pin: '2027',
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
    { id: 'b_notebook', title: '디미고 OT AI 챗봇 (Google Notebook)', desc: '2027 OT 자료집 전체(.md) 기반 AI 질의응답 챗봇', url: 'https://notebook.google.com/notebook/46f3a831-cfb5-478d-93fb-f53196b40aa7' },
    { id: 'b1', title: '한국디지털미디어고등학교 공식 홈페이지', desc: '학사일정, 입학안내, 공지사항 확인', url: 'https://www.dimigo.hs.kr' },
    { id: 'b3', title: '학교알리미', desc: '수익자부담경비(학비/기숙사비) 및 교육과정 공시', url: 'https://www.schoolinfo.go.kr' },
    { id: 'b4', title: '대입정보포털 어디가', desc: '특성화고 특별전형·학종 대학별 입시요강', url: 'https://www.adiga.kr' },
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

// 상태 관리
let state = loadState();
let currentCategory = 'all';
let searchQuery = '';
let docSearchQuery = '';
let ddayExpanded = false;
let docsExpanded = false;
let calDate = new Date();
let selectedDateStr = formatDate(new Date());
let routineDateStr = formatDate(new Date());
const docContentCache = {};

const SEED_DOC_IDS = new Set(DEFAULT_DATA.docs.map((d) => d.id));
const REMOVED_SEED_DOC_IDS = new Set(['ot_readme']);

function mergeDefaultSeedItems(targetState) {
  let changed = false;

  // 기본 문서: 신규 추가 + 시드 문서 메타데이터(Drive URL, 근거 페이지, 로컬 경로) 최신화
  const existingDocMap = new Map((targetState.docs || []).map((d) => [d.id, d]));
  for (const removedId of REMOVED_SEED_DOC_IDS) {
    if (existingDocMap.delete(removedId)) changed = true;
  }
  const mergedDocs = [];
  for (const seedDoc of DEFAULT_DATA.docs) {
    const existing = existingDocMap.get(seedDoc.id);
    if (existing) {
      mergedDocs.push({ ...existing, ...seedDoc });
      existingDocMap.delete(seedDoc.id);
    } else {
      mergedDocs.push(structuredClone(seedDoc));
      changed = true;
    }
  }
  for (const [id, userDoc] of existingDocMap.entries()) {
    if (!SEED_DOC_IDS.has(id)) mergedDocs.push(userDoc);
  }
  targetState.docs = mergedDocs;

  // 기본 북마크 병합 (중복 방지 및 시드 북마크 설명 최신화)
  const existingBookmarkIds = new Set((targetState.bookmarks || []).map((b) => b.id));
  const existingBookmarkUrls = new Set((targetState.bookmarks || []).map((b) => b.url));
  for (const seedBookmark of DEFAULT_DATA.bookmarks) {
    if (seedBookmark.id === 'b_notebook') {
      const existingNb = (targetState.bookmarks || []).find((b) => b.id === 'b_notebook' || b.url === seedBookmark.url);
      if (existingNb) {
        existingNb.title = seedBookmark.title;
        existingNb.desc = seedBookmark.desc;
        continue;
      }
    }
    if (!existingBookmarkIds.has(seedBookmark.id) && !existingBookmarkUrls.has(seedBookmark.url)) {
      targetState.bookmarks.unshift(structuredClone(seedBookmark));
      changed = true;
    }
  }

  // 기본 D-Day 병합
  const existingDdayIds = new Set((targetState.ddays || []).map((d) => d.id));
  for (const seedDday of DEFAULT_DATA.ddays) {
    if (!existingDdayIds.has(seedDday.id)) {
      targetState.ddays.push(structuredClone(seedDday));
      changed = true;
    }
  }

  // 기본 학사일정 병합 (중복 방지)
  const existingEventIds = new Set((targetState.events || []).map((e) => e.id));
  const existingEventKeys = new Set((targetState.events || []).map((e) => `${e.date}::${e.title}`));
  for (const seedEvent of DEFAULT_DATA.events) {
    const key = `${seedEvent.date}::${seedEvent.title}`;
    if (!existingEventIds.has(seedEvent.id) && !existingEventKeys.has(key)) {
      targetState.events.push(structuredClone(seedEvent));
      changed = true;
    }
  }

  return changed;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    const parsed = JSON.parse(raw);
    const merged = {
      ...structuredClone(DEFAULT_DATA),
      ...parsed,
      settings: { ...DEFAULT_DATA.settings, ...(parsed.settings || {}) },
    };
    mergeDefaultSeedItems(merged);
    return merged;
  } catch {
    return structuredClone(DEFAULT_DATA);
  }
}

function saveState(pushRemote = true) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  if (pushRemote && state.settings.syncUrl) {
    pushToRemote();
  }
}

function setSyncStatus(label) {
  const el = document.getElementById('syncStatusText');
  if (el) el.textContent = label;
}

function extractSyncPayload() {
  return {
    ddays: state.ddays,
    docs: state.docs,
    bookmarks: state.bookmarks,
    events: state.events,
    memos: state.memos,
    routines: state.routines,
    routineLogs: state.routineLogs,
    lockSettings: {
      lockEnabled: Boolean(state.settings.lockEnabled),
      pin: state.settings.pin || '2027',
    },
  };
}

function applyLockScreen() {
  const lockScreen = document.getElementById('lockScreen');
  if (!lockScreen) return;
  if (state.settings.lockEnabled && sessionStorage.getItem('board_unlocked') !== 'true') {
    lockScreen.classList.remove('hidden');
  } else {
    lockScreen.classList.add('hidden');
  }
}

async function pullFromRemote(silent = false) {
  const url = state.settings.syncUrl;
  if (!url) {
    setSyncStatus('로컬');
    return;
  }
  setSyncStatus('동기화 중...');
  try {
    const res = await fetch(url, { cache: 'no-store' });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Sync failed');
    if (json.data) {
      state.ddays = json.data.ddays || state.ddays;
      state.docs = json.data.docs || state.docs;
      state.bookmarks = json.data.bookmarks || state.bookmarks;
      state.events = json.data.events || state.events;
      state.memos = json.data.memos || state.memos;
      state.routines = Array.isArray(json.data.routines) ? json.data.routines : state.routines;
      state.routineLogs = json.data.routineLogs || state.routineLogs;
      if (json.data.lockSettings) {
        state.settings.lockEnabled = Boolean(json.data.lockSettings.lockEnabled);
        if (json.data.lockSettings.pin) state.settings.pin = json.data.lockSettings.pin;
      }
      const addedSeeds = mergeDefaultSeedItems(state);
      saveState(addedSeeds);
      applyLockScreen();
      renderAll();
      preloadDocContents();
    } else {
      await pushToRemote();
    }
    setSyncStatus('동기화됨');
  } catch (err) {
    console.error('Sync pull error:', err);
    setSyncStatus('연결 오류');
    if (!silent) alert('Google Sheets 동기화에 실패했습니다. URL과 배포 권한(모든 사용자)을 확인해 주세요.');
  }
}

async function pushToRemote() {
  const url = state.settings.syncUrl;
  if (!url) return;
  setSyncStatus('저장 중...');
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ data: extractSyncPayload() }),
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Push failed');
    setSyncStatus('동기화됨');
  } catch (err) {
    console.error('Sync push error:', err);
    setSyncStatus('저장 실패');
  }
}

function formatDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toGooglePreviewUrl(url) {
  try {
    const u = new URL(url);
    if (u.hostname.includes('docs.google.com') || u.hostname.includes('drive.google.com')) {
      return url.replace(/\/(edit|view).*$/, '/preview');
    }
    return url;
  } catch {
    return url;
  }
}

async function preloadDocContents() {
  const targets = (state.docs || []).filter((doc) => doc.localPath && !(doc.id in docContentCache));
  if (targets.length === 0) return;

  await Promise.all(targets.map(async (doc) => {
    try {
      const res = await fetch(doc.localPath);
      if (!res.ok) return;
      docContentCache[doc.id] = await res.text();
    } catch {
      // Ignore fetch errors in offline/file:// environments
    }
  }));

  if (searchQuery || docSearchQuery) renderDocs();
}

// 초기화
document.addEventListener('DOMContentLoaded', () => {
  initTodayText();
  initLockScreen();
  bindEvents();
  renderAll();
  preloadDocContents();
  if (state.settings.syncUrl) {
    pullFromRemote(true);
  } else {
    setSyncStatus('로컬');
  }
  window.addEventListener('focus', () => {
    if (state.settings.syncUrl) pullFromRemote(true);
  });
});

function initTodayText() {
  const now = new Date();
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  document.getElementById('todayText').textContent =
    `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일 (${days[now.getDay()]})`;
}

function initLockScreen() {
  applyLockScreen();

  document.getElementById('unlockForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('pinInput').value;
    if (input === state.settings.pin) {
      sessionStorage.setItem('board_unlocked', 'true');
      document.getElementById('lockScreen').classList.add('hidden');
      document.getElementById('pinError').classList.add('hidden');
      document.getElementById('pinInput').value = '';
    } else {
      document.getElementById('pinError').classList.remove('hidden');
    }
  });
}

function bindEvents() {
  // 상단 검색
  document.getElementById('globalSearch').addEventListener('input', (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    renderAll();
  });

  // 공유 문서 허브 전용 검색
  const docSearchInput = document.getElementById('docSearch');
  const docSearchClearBtn = document.getElementById('docSearchClear');
  if (docSearchInput) {
    docSearchInput.addEventListener('input', (e) => {
      docSearchQuery = e.target.value.trim().toLowerCase();
      if (docSearchClearBtn) {
        docSearchClearBtn.classList.toggle('hidden', !docSearchQuery);
      }
      renderDocs();
    });
  }
  if (docSearchClearBtn && docSearchInput) {
    docSearchClearBtn.addEventListener('click', () => {
      docSearchInput.value = '';
      docSearchQuery = '';
      docSearchClearBtn.classList.add('hidden');
      renderDocs();
      docSearchInput.focus();
    });
  }

  // 문서 카테고리 탭
  document.getElementById('docCategoryTabs').addEventListener('click', (e) => {
    if (!e.target.classList.contains('tab')) return;
    document.querySelectorAll('#docCategoryTabs .tab').forEach((t) => t.classList.remove('active'));
    e.target.classList.add('active');
    currentCategory = e.target.dataset.cat;
    docsExpanded = false;
    renderDocs();
  });

  // 캘린더 월 이동
  document.getElementById('prevMonthBtn').addEventListener('click', () => {
    calDate.setMonth(calDate.getMonth() - 1);
    renderCalendar();
  });
  document.getElementById('nextMonthBtn').addEventListener('click', () => {
    calDate.setMonth(calDate.getMonth() + 1);
    renderCalendar();
  });

  // 데일리 루틴 날짜 이동
  document.getElementById('prevRoutineDateBtn').addEventListener('click', () => {
    const d = new Date(routineDateStr + 'T00:00:00');
    d.setDate(d.getDate() - 1);
    routineDateStr = formatDate(d);
    renderRoutines();
  });
  document.getElementById('nextRoutineDateBtn').addEventListener('click', () => {
    const d = new Date(routineDateStr + 'T00:00:00');
    d.setDate(d.getDate() + 1);
    routineDateStr = formatDate(d);
    renderRoutines();
  });

  // 추가 버튼들
  document.getElementById('addDdayBtn').addEventListener('click', openAddDdayModal);
  document.getElementById('addDocBtn').addEventListener('click', openAddDocModal);
  document.getElementById('addBookmarkBtn').addEventListener('click', openAddBookmarkModal);
  document.getElementById('addEventBtn').addEventListener('click', openAddEventModal);
  document.getElementById('addMemoBtn').addEventListener('click', openAddMemoModal);

  // 설정 모달
  document.getElementById('settingsBtn').addEventListener('click', () => {
    document.getElementById('enableLockCheckbox').checked = state.settings.lockEnabled;
    document.getElementById('newPinInput').value = '';
    document.getElementById('routineItemsInput').value = (state.routines || []).join(', ');
    document.getElementById('syncUrlInput').value = state.settings.syncUrl || '';
    document.getElementById('driveFolderInput').value = state.settings.driveFolderUrl;
    document.getElementById('settingsModal').classList.remove('hidden');
  });

  document.getElementById('settingsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const wasLockEnabled = state.settings.lockEnabled;
    state.settings.lockEnabled = document.getElementById('enableLockCheckbox').checked;
    const newPin = document.getElementById('newPinInput').value.trim();
    if (newPin) state.settings.pin = newPin;

    const rawRoutines = document.getElementById('routineItemsInput').value;
    const parsedRoutines = rawRoutines
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parsedRoutines.length > 0) {
      state.routines = [...new Set(parsedRoutines)];
    }

    const prevSyncUrl = state.settings.syncUrl;
    state.settings.syncUrl = document.getElementById('syncUrlInput').value.trim();
    const folderUrl = document.getElementById('driveFolderInput').value.trim();
    if (folderUrl) state.settings.driveFolderUrl = folderUrl;

    if (state.settings.syncUrl && state.settings.syncUrl !== prevSyncUrl) {
      saveState(false);
      pullFromRemote(false);
    } else {
      saveState(true);
    }
    renderAll();
    document.getElementById('settingsModal').classList.add('hidden');
    if (!state.settings.syncUrl) setSyncStatus('로컬');
    if (state.settings.lockEnabled && (!wasLockEnabled || newPin)) {
      sessionStorage.removeItem('board_unlocked');
      applyLockScreen();
    } else {
      alert('설정이 저장되었습니다.');
    }
  });

  document.getElementById('resetDefaultBtn').addEventListener('click', () => {
    if (!confirm('모든 추가/수정 내역을 초기 기본 데이터로 되돌릴까요?')) return;
    state = structuredClone(DEFAULT_DATA);
    saveState();
    renderAll();
    document.getElementById('settingsModal').classList.add('hidden');
  });

  // 모달 닫기
  document.querySelectorAll('.close-modal').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.dataset.target).classList.add('hidden');
    });
  });

  document.querySelectorAll('.modal').forEach((modal) => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  });
}

function renderAll() {
  renderDdays();
  renderMemos();
  renderRoutines();
  renderDocs();
  renderBookmarks();
  renderCalendar();
  renderSelectedEvents();
}

// 데일리 루틴 렌더링
function renderRoutines() {
  const container = document.getElementById('routineList');
  const dateLabel = document.getElementById('routineDateLabel');
  const summaryEl = document.getElementById('routineSummary');
  if (!container) return;

  const todayStr = formatDate(new Date());
  dateLabel.textContent = routineDateStr === todayStr ? `오늘 (${routineDateStr.slice(5)})` : routineDateStr;

  const routines = state.routines || [];
  const dayLogs = (state.routineLogs && state.routineLogs[routineDateStr]) || {};
  const doneCount = routines.filter((name) => Boolean(dayLogs[name])).length;
  summaryEl.textContent = `${doneCount} / ${routines.length} 완료`;
  summaryEl.classList.toggle('all-done', routines.length > 0 && doneCount === routines.length);

  const progressBar = document.getElementById('routineProgressBar');
  if (progressBar) {
    const ratio = routines.length > 0 ? doneCount / routines.length : 0;
    progressBar.style.transform = `scaleX(${ratio.toFixed(3)})`;
    progressBar.classList.toggle('all-done', routines.length > 0 && doneCount === routines.length);
  }

  if (routines.length === 0) {
    container.innerHTML = '<div class="empty-state">설정에서 루틴 항목을 추가해 주세요</div>';
    return;
  }

  container.innerHTML = routines.map((name) => {
    const checked = Boolean(dayLogs[name]);
    return `
      <button type="button" class="routine-item ${checked ? 'checked' : ''}" onclick="toggleRoutine('${escapeHtml(name)}')">
        <span class="routine-check-box" aria-hidden="true">${checked ? ICON_CHECK : ''}</span>
        <span>${escapeHtml(name)}</span>
      </button>
    `;
  }).join('');
}

window.toggleRoutine = function (name) {
  if (!state.routineLogs) state.routineLogs = {};
  if (!state.routineLogs[routineDateStr]) state.routineLogs[routineDateStr] = {};
  state.routineLogs[routineDateStr][name] = !state.routineLogs[routineDateStr][name];
  saveState(true);
  renderRoutines();
};

const ICON_CHECK = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
const ICON_EDIT = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
const ICON_CLOSE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
const ICON_LINK = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="inline-icon" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';
const ICON_EXTERNAL = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';
const ICON_DOT = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="inline-icon" aria-hidden="true"><circle cx="12" cy="12" r="3"/></svg>';

function renderDdayCard(item) {
  const diff = item.diff;
  let badgeText = `D-${diff}`;
  let badgeClass = '';
  if (diff === 0) {
    badgeText = 'D-Day';
    badgeClass = 'today';
  } else if (diff < 0) {
    badgeText = `D+${Math.abs(diff)}`;
    badgeClass = 'past';
  }

  const deleteBtn = item.source === 'ddays'
    ? `<button class="card-delete-btn" onclick="deleteItem('ddays', '${item.id}')" title="삭제">${ICON_CLOSE}</button>`
    : '';
  const sourceTag = item.source === 'events'
    ? `<span class="dday-source-tag">달력</span>`
    : '';

  return `
    <div class="dday-card">
      ${deleteBtn}
      <div class="dday-badge ${badgeClass}">${badgeText}</div>
      <div class="dday-title">${escapeHtml(item.title)}</div>
      ${sourceTag}
      <div class="dday-date">${escapeHtml(item.date)}</div>
    </div>
  `;
}

window.toggleDdayAccordion = function () {
  ddayExpanded = !ddayExpanded;
  renderDdays();
};

// 1. D-Day 렌더링 (수동 D-Day + 90일 이내 달력 일정 자동 표시, 기본 최대 3개 + 아코디언)
function renderDdays() {
  const container = document.getElementById('ddayList');
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const manualItems = state.ddays.map((item) => ({
    ...item,
    source: 'ddays',
  }));

  const seenKeys = new Set(manualItems.map((i) => `${i.date}__${i.title}`));

  const upcomingEvents = (state.events || [])
    .map((ev) => {
      const target = new Date(ev.date + 'T00:00:00');
      const diff = Math.round((target - today) / (1000 * 60 * 60 * 24));
      return { ...ev, diff, source: 'events' };
    })
    .filter((ev) => ev.diff >= 0 && ev.diff <= 90 && !seenKeys.has(`${ev.date}__${ev.title}`));

  const items = [...manualItems, ...upcomingEvents]
    .map((item) => {
      const target = new Date(item.date + 'T00:00:00');
      const diff = Math.round((target - today) / (1000 * 60 * 60 * 24));
      return { ...item, diff };
    })
    .filter((item) => !searchQuery || item.title.toLowerCase().includes(searchQuery))
    .sort((a, b) => a.diff - b.diff);

  if (items.length === 0) {
    container.innerHTML = '<div class="empty-state">표시할 D-Day가 없습니다</div>';
    return;
  }

  const visibleItems = items.slice(0, 3);
  const hiddenItems = items.slice(3);

  let html = visibleItems.map(renderDdayCard).join('');

  if (hiddenItems.length > 0) {
    const toggleLabel = ddayExpanded
      ? `접기 (${hiddenItems.length}개)`
      : `나머지 ${hiddenItems.length}개 더보기`;
    html += `
      <div class="dday-accordion">
        <div class="dday-accordion-panel ${ddayExpanded ? 'open' : ''}" id="ddayAccordionPanel">
          <div class="dday-accordion-inner">
            ${hiddenItems.map(renderDdayCard).join('')}
          </div>
        </div>
        <button
          type="button"
          class="dday-accordion-toggle"
          aria-expanded="${ddayExpanded}"
          aria-controls="ddayAccordionPanel"
          onclick="toggleDdayAccordion()"
        >
          <span>${toggleLabel}</span>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
      </div>
    `;
  }

  container.innerHTML = html;
}

function extractSearchSnippet(content, query) {
  if (!content || !query) return '';
  const plain = content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*`|_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const idx = plain.toLowerCase().indexOf(query);
  if (idx === -1) return '';

  const start = Math.max(0, idx - 35);
  const end = Math.min(plain.length, idx + query.length + 55);
  const prefix = start > 0 ? '...' : '';
  const suffix = end < plain.length ? '...' : '';
  const slice = plain.slice(start, end);
  const matchStart = idx - start;
  const before = escapeHtml(slice.slice(0, matchStart));
  const matched = escapeHtml(slice.slice(matchStart, matchStart + query.length));
  const after = escapeHtml(slice.slice(matchStart + query.length));
  return `${prefix}${before}<mark>${matched}</mark>${after}${suffix}`;
}

function renderDocItem(doc, effectiveQuery) {
  const snippet = effectiveQuery ? extractSearchSnippet(docContentCache[doc.id], effectiveQuery) : '';
  return `
    <div class="doc-item">
      <div class="doc-info">
        <div class="doc-meta">
          <span class="tag">${escapeHtml(doc.category)}</span>
          ${doc.sourcePages ? `<span class="doc-source-tag">${escapeHtml(doc.sourcePages)}</span>` : ''}
        </div>
        <div class="doc-title">${escapeHtml(doc.title)}</div>
        ${doc.desc ? `<div class="doc-desc">${escapeHtml(doc.desc)}</div>` : ''}
        ${snippet ? `<div class="doc-search-snippet">${snippet}</div>` : ''}
      </div>
      <div class="doc-actions">
        ${doc.isBuiltinSummary ? `<button class="btn btn-sm btn-outline" onclick="openBuiltinSummary()">핵심 요약</button>` : ''}
        <button class="btn btn-sm btn-outline" onclick="openDocPreview('${doc.id}')">미리보기</button>
        <a class="btn btn-sm btn-outline" href="${escapeHtml(doc.url)}" target="_blank" rel="noopener noreferrer"><span>열기</span>${ICON_EXTERNAL}</a>
        <button class="btn btn-icon-sm" onclick="deleteItem('docs', '${doc.id}')" title="삭제" aria-label="삭제">${ICON_CLOSE}</button>
      </div>
    </div>
  `;
}

window.toggleDocsAccordion = function () {
  docsExpanded = !docsExpanded;
  renderDocs();
};

// 2. 문서 허브 렌더링 (기본 최대 3개 + 아코디언)
function renderDocs() {
  const container = document.getElementById('docList');
  const effectiveQuery = docSearchQuery || searchQuery;
  const items = state.docs.filter((doc) => {
    const matchCat = currentCategory === 'all' || doc.category === currentCategory;
    const bodyText = (docContentCache[doc.id] || '').toLowerCase();
    const matchSearch =
      !effectiveQuery ||
      doc.title.toLowerCase().includes(effectiveQuery) ||
      (doc.desc || '').toLowerCase().includes(effectiveQuery) ||
      (doc.sourcePages || '').toLowerCase().includes(effectiveQuery) ||
      doc.category.toLowerCase().includes(effectiveQuery) ||
      bodyText.includes(effectiveQuery);
    return matchCat && matchSearch;
  });

  if (items.length === 0) {
    container.innerHTML = '<div class="empty-state">조건에 맞는 문서가 없습니다</div>';
    return;
  }

  const visibleItems = items.slice(0, 3);
  const hiddenItems = items.slice(3);

  let html = visibleItems.map((doc) => renderDocItem(doc, effectiveQuery)).join('');

  if (hiddenItems.length > 0) {
    const toggleLabel = docsExpanded
      ? `접기 (${hiddenItems.length}개)`
      : `나머지 ${hiddenItems.length}개 문서 더보기`;
    html += `
      <div class="doc-accordion">
        <div class="dday-accordion-panel ${docsExpanded ? 'open' : ''}" id="docAccordionPanel">
          <div class="dday-accordion-inner">
            ${hiddenItems.map((doc) => renderDocItem(doc, effectiveQuery)).join('')}
          </div>
        </div>
        <button
          type="button"
          class="dday-accordion-toggle"
          aria-expanded="${docsExpanded}"
          aria-controls="docAccordionPanel"
          onclick="toggleDocsAccordion()"
        >
          <span>${toggleLabel}</span>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
      </div>
    `;
  }

  container.innerHTML = html;
}

window.openDocPreview = async function (id) {
  const doc = state.docs.find((d) => d.id === id);
  if (!doc) return;
  document.getElementById('previewTitle').textContent = doc.title;
  document.getElementById('previewExternalLink').href = doc.url;
  const previewBody = document.getElementById('previewBody');
  document.getElementById('previewModal').classList.remove('hidden');

  if (doc.localPath) {
    previewBody.innerHTML = '<div class="markdown-body">문서를 불러오는 중...</div>';
    try {
      const res = await fetch(doc.localPath);
      if (!res.ok) throw new Error('Fetch failed');
      const md = await res.text();
      // 한국어 범위 표기('2021~2023', '08:00~08:40')의 단일 물결표(~)가 GFM 취소선(<del>)으로 파싱되지 않도록 이스케이프
      const safeMd = md.replace(/(?<!~)~(?!~)/g, '&#126;');
      const html = window.marked ? window.marked.parse(safeMd) : `<pre>${escapeHtml(md)}</pre>`;
      previewBody.innerHTML = `<div class="markdown-body">${html}</div>`;
      return;
    } catch {
      // Fallback to Google Drive preview if local fetch fails
    }
  }

  previewBody.innerHTML =
    `<iframe src="${escapeHtml(toGooglePreviewUrl(doc.url))}" title="문서 미리보기"></iframe>`;
};

window.openBuiltinSummary = function () {
  document.getElementById('previewTitle').textContent = '디미고 e-비즈니스과 2027 신입생 핵심 요약';
  document.getElementById('previewExternalLink').href = state.docs[0].url;
  document.getElementById('previewBody').innerHTML = `
    <div class="builtin-guide">
      <h3>1. 학교생활 & 기숙사 핵심</h3>
      <ul>
        <li><b>전원 기숙사제:</b> 남(학봉관) / 여(우정학사), 6인실 중심. 평일 외출 원칙적 금지, 주말 정기 외박.</li>
        <li><b>일과:</b> 06:30 기상·점호 → 정규·방과후 수업 → 야간자율학습(22:50~23:00 종료) → 희망자 심야자습(~00:50).</li>
        <li><b>학비(자율학교):</b> 고교 무상교육 제외. 분기별 수업료 약 163만 원, 기숙사비 분기 약 47만 원, 학운위비 약 22만 원 선(특성화고 장학금 분기 약 35만 원 감면) + 급식비 실비.</li>
      </ul>
      <h3>2. e-비즈니스과 공부 & 내신(5등급제)</h3>
      <ul>
        <li><b>전공:</b> 회계·경영·마케팅 + 전자상거래·웹기초·Python/Java + 비즈쿨 창업동아리(창동)·캡스톤디자인.</li>
        <li><b>5등급제(상위 10% 1등급):</b> 지필고사 난이도가 높고 원점수·수행평가·서술형·세특의 중요성이 큼.</li>
      </ul>
      <h3>3. 대입 실적 & 2028 개편 대응</h3>
      <ul>
        <li><b>진학 현황:</b> 전체 진학률 약 84~86%, 인서울 약 77%+. (2024학년도 SKY 40명대, 2025학년도 진학률 85.7%)</li>
        <li><b>2028학년도 특성화고 특별전형 개편:</b> 기존 기준학과명 대신 <b>관련 교과(군) 전문교과 24학점 이상 이수</b> 시 동일계열 인정 → 선택과목 설계 필수.</li>
      </ul>
    </div>
  `;
  document.getElementById('previewModal').classList.remove('hidden');
};

// 3. 북마크 렌더링
function renderBookmarks() {
  const container = document.getElementById('bookmarkList');
  const items = state.bookmarks.filter((b) =>
    !searchQuery ||
    b.title.toLowerCase().includes(searchQuery) ||
    (b.desc || '').toLowerCase().includes(searchQuery)
  );

  if (items.length === 0) {
    container.innerHTML = '<div class="empty-state">등록된 북마크가 없습니다</div>';
    return;
  }

  container.innerHTML = items.map((b) => `
    <div class="bookmark-card">
      <button class="card-delete-btn" onclick="deleteItem('bookmarks', '${b.id}')" title="삭제" aria-label="삭제">${ICON_CLOSE}</button>
      <a href="${escapeHtml(b.url)}" target="_blank" rel="noopener noreferrer" class="bookmark-link">
        <div class="bookmark-title">${ICON_LINK}<span>${escapeHtml(b.title)}</span></div>
        ${b.desc ? `<div class="bookmark-desc">${escapeHtml(b.desc)}</div>` : ''}
      </a>
    </div>
  `).join('');
}

// 4. 캘린더 & 일정 렌더링
function renderCalendar() {
  const year = calDate.getFullYear();
  const month = calDate.getMonth();
  document.getElementById('calendarMonthLabel').textContent = `${year}년 ${month + 1}월`;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr = formatDate(new Date());

  const eventDateSet = new Set(state.events.map((e) => e.date));
  let html = '';

  for (let i = 0; i < firstDay; i++) {
    html += '<div class="cal-day empty"></div>';
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const isToday = dateStr === todayStr ? 'today' : '';
    const isSelected = dateStr === selectedDateStr ? 'selected' : '';
    const hasEvent = eventDateSet.has(dateStr);

    html += `
      <div class="cal-day ${isToday} ${isSelected}" onclick="selectDate('${dateStr}')">
        <span>${day}</span>
        ${hasEvent ? '<span class="cal-dot"></span>' : ''}
      </div>
    `;
  }

  document.getElementById('calendarDays').innerHTML = html;
}

window.selectDate = function (dateStr) {
  selectedDateStr = dateStr;
  renderCalendar();
  renderSelectedEvents();
};

function renderSelectedEvents() {
  document.getElementById('selectedDateTitle').textContent = `${selectedDateStr} 일정`;
  const container = document.getElementById('eventList');
  const items = state.events.filter((e) =>
    e.date === selectedDateStr &&
    (!searchQuery || e.title.toLowerCase().includes(searchQuery))
  );

  if (items.length === 0) {
    container.innerHTML = '<div class="empty-state">등록된 일정이 없습니다</div>';
    return;
  }

  container.innerHTML = items.map((ev) => `
    <div class="event-item">
      <span class="event-title-wrap">${ICON_DOT}<span>${escapeHtml(ev.title)}</span></span>
      <div class="event-actions">
        <button class="btn btn-icon-sm" onclick="openEditEventModal('${ev.id}')" title="수정" aria-label="수정">${ICON_EDIT}</button>
        <button class="btn btn-icon-sm" onclick="deleteItem('events', '${ev.id}')" title="삭제" aria-label="삭제">${ICON_CLOSE}</button>
      </div>
    </div>
  `).join('');
}

// 5. 메모 보드 렌더링
function renderMemos() {
  const container = document.getElementById('memoList');
  const items = state.memos.filter((m) =>
    !searchQuery ||
    m.text.toLowerCase().includes(searchQuery) ||
    m.author.toLowerCase().includes(searchQuery)
  );

  if (items.length === 0) {
    container.innerHTML = '<div class="empty-state">작성된 메모가 없습니다</div>';
    return;
  }

  container.innerHTML = items.map((m) => `
    <div class="memo-card ${escapeHtml(m.color || 'yellow')}">
      <div class="memo-actions">
        <button class="card-action-btn" onclick="openEditMemoModal('${m.id}')" title="수정">${ICON_EDIT}</button>
        <button class="card-action-btn delete" onclick="deleteItem('memos', '${m.id}')" title="삭제">${ICON_CLOSE}</button>
      </div>
      <div class="memo-header">
        <span class="memo-author-wrap"><span class="memo-marker" aria-hidden="true"></span><span class="memo-author">${escapeHtml(m.author)}</span></span>
        <span class="memo-date">${escapeHtml(m.date)}</span>
      </div>
      <div class="memo-body">${escapeHtml(m.text)}</div>
    </div>
  `).join('');
}

// 공통 삭제
window.deleteItem = function (key, id) {
  if (!confirm('이 항목을 삭제할까요?')) return;
  state[key] = state[key].filter((item) => item.id !== id);
  saveState();
  renderAll();
};

// 모달 폼 빌더
function openFormModal(title, fieldsHtml, onSubmit, submitLabel = '추가하기') {
  const modal = document.getElementById('formModal');
  const form = document.getElementById('dynamicForm');
  document.getElementById('formModalTitle').textContent = title;
  form.innerHTML = `
    ${fieldsHtml}
    <div class="form-actions">
      <button type="submit" class="btn btn-primary">${escapeHtml(submitLabel)}</button>
    </div>
  `;
  form.onsubmit = (e) => {
    e.preventDefault();
    onSubmit(new FormData(form));
    saveState();
    renderAll();
    modal.classList.add('hidden');
  };
  modal.classList.remove('hidden');
}

function openAddDdayModal() {
  openFormModal('새 D-Day 추가', `
    <div class="form-group">
      <label>제목</label>
      <input name="title" placeholder="예: 디미고 원서 접수" required />
    </div>
    <div class="form-group">
      <label>목표 날짜</label>
      <input type="date" name="date" required />
    </div>
  `, (fd) => {
    state.ddays.push({
      id: 'd_' + Date.now(),
      title: fd.get('title').trim(),
      date: fd.get('date'),
    });
  });
}

function openAddDocModal() {
  openFormModal('공유 문서 추가', `
    <div class="form-group">
      <label>문서 제목</label>
      <input name="title" placeholder="예: 2027 기숙사 준비물 체크리스트" required />
    </div>
    <div class="form-group">
      <label>카테고리</label>
      <select name="category">
        <option value="디미고/입시">디미고/입시</option>
        <option value="디미고/학교생활">디미고/학교생활</option>
        <option value="디미고/학사·진학">디미고/학사·진학</option>
        <option value="가족/생활">가족/생활</option>
        <option value="기타">기타</option>
      </select>
    </div>
    <div class="form-group">
      <label>Google Drive / 웹 문서 URL</label>
      <input type="url" name="url" placeholder="https://docs.google.com/..." required />
    </div>
    <div class="form-group">
      <label>간단 설명 (선택)</label>
      <input name="desc" placeholder="문서에 대한 간단한 메모" />
    </div>
  `, (fd) => {
    state.docs.unshift({
      id: 'doc_' + Date.now(),
      title: fd.get('title').trim(),
      category: fd.get('category'),
      url: fd.get('url').trim(),
      desc: fd.get('desc').trim(),
    });
  });
}

function openAddBookmarkModal() {
  openFormModal('새 북마크 추가', `
    <div class="form-group">
      <label>사이트 이름</label>
      <input name="title" placeholder="예: 디미고 입학처" required />
    </div>
    <div class="form-group">
      <label>URL</label>
      <input type="url" name="url" placeholder="https://..." required />
    </div>
    <div class="form-group">
      <label>설명 (선택)</label>
      <input name="desc" placeholder="간단한 설명" />
    </div>
  `, (fd) => {
    state.bookmarks.push({
      id: 'b_' + Date.now(),
      title: fd.get('title').trim(),
      url: fd.get('url').trim(),
      desc: fd.get('desc').trim(),
    });
  });
}

function openAddEventModal() {
  openFormModal('새 일정 추가', `
    <div class="form-group">
      <label>날짜</label>
      <input type="date" name="date" value="${selectedDateStr}" required />
    </div>
    <div class="form-group">
      <label>일정 내용</label>
      <input name="title" placeholder="예: 가족 외식 / 학교 설명회" required />
    </div>
  `, (fd) => {
    const date = fd.get('date');
    state.events.push({
      id: 'e_' + Date.now(),
      date,
      title: fd.get('title').trim(),
    });
    selectedDateStr = date;
  });
}

window.openEditEventModal = function (id) {
  const ev = state.events.find((item) => item.id === id);
  if (!ev) return;
  openFormModal('일정 수정', `
    <div class="form-group">
      <label>날짜</label>
      <input type="date" name="date" value="${escapeHtml(ev.date)}" required />
    </div>
    <div class="form-group">
      <label>일정 내용</label>
      <input name="title" value="${escapeHtml(ev.title)}" required />
    </div>
  `, (fd) => {
    const date = fd.get('date');
    ev.date = date;
    ev.title = fd.get('title').trim();
    selectedDateStr = date;
  }, '수정 완료');
};

function openAddMemoModal() {
  openFormModal('가족 메모 작성', `
    <div class="form-group">
      <label>작성자</label>
      <input name="author" placeholder="예: 엄마 / 아빠 / 민수" required />
    </div>
    <div class="form-group">
      <label>메모 색상</label>
      <select name="color">
        <option value="yellow">노랑 (기본)</option>
        <option value="blue">파랑</option>
        <option value="green">초록</option>
        <option value="pink">분홍</option>
      </select>
    </div>
    <div class="form-group">
      <label>내용</label>
      <textarea name="text" rows="4" placeholder="가족에게 남길 메모를 입력하세요" required></textarea>
    </div>
  `, (fd) => {
    state.memos.unshift({
      id: 'm_' + Date.now(),
      author: fd.get('author').trim(),
      color: fd.get('color'),
      date: formatDate(new Date()),
      text: fd.get('text').trim(),
    });
  });
}

window.openEditMemoModal = function (id) {
  const memo = state.memos.find((m) => m.id === id);
  if (!memo) return;
  const colorOptions = [
    ['yellow', '노랑 (기본)'],
    ['blue', '파랑'],
    ['green', '초록'],
    ['pink', '분홍'],
  ].map(([val, label]) =>
    `<option value="${val}" ${memo.color === val ? 'selected' : ''}>${label}</option>`
  ).join('');

  openFormModal('가족 메모 수정', `
    <div class="form-group">
      <label>작성자</label>
      <input name="author" value="${escapeHtml(memo.author)}" required />
    </div>
    <div class="form-group">
      <label>메모 색상</label>
      <select name="color">${colorOptions}</select>
    </div>
    <div class="form-group">
      <label>내용</label>
      <textarea name="text" rows="4" required>${escapeHtml(memo.text)}</textarea>
    </div>
  `, (fd) => {
    memo.author = fd.get('author').trim();
    memo.color = fd.get('color');
    memo.text = fd.get('text').trim();
    memo.date = formatDate(new Date()) + ' (수정)';
  }, '수정 완료');
};
