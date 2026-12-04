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
  ],
  docs: [
    {
      id: 'doc1',
      title: '디미고 e-비즈니스과 2027 신입생 종합가이드',
      category: '디미고/입시',
      desc: '학교생활 · 교육과정 · 내신 5등급제 · 대입 전략 총정리',
      localPath: 'docs/dimigo_ebiz_2027_guide.md',
      url: 'https://docs.google.com/document/d/1H1ozpC1TDbAqkunlEehr9KXjnsGo9i03/edit?usp=drivesdk',
    },
  ],
  bookmarks: [
    { id: 'b1', title: '한국디지털미디어고등학교 공식 홈페이지', desc: '학사일정, 입학안내, 공지사항 확인', url: 'https://www.dimigo.hs.kr' },
    { id: 'b3', title: '학교알리미', desc: '수익자부담경비(학비/기숙사비) 및 교육과정 공시', url: 'https://www.schoolinfo.go.kr' },
    { id: 'b4', title: '대입정보포털 어디가', desc: '특성화고 특별전형·학종 대학별 입시요강', url: 'https://www.adiga.kr' },
  ],
  events: [
    { id: 'e1', date: '2027-03-02', title: '2027학년도 고등학교 입학식 (예정)' },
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
let calDate = new Date();
let selectedDateStr = formatDate(new Date());
let routineDateStr = formatDate(new Date());

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_DATA);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_DATA),
      ...parsed,
      settings: { ...DEFAULT_DATA.settings, ...(parsed.settings || {}) },
    };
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
      saveState(false);
      applyLockScreen();
      renderAll();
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
    if (u.hostname.includes('docs.google.com')) {
      return url.replace(/\/(edit|view).*$/, '/preview');
    }
    return url;
  } catch {
    return url;
  }
}

// 초기화
document.addEventListener('DOMContentLoaded', () => {
  initTodayText();
  initLockScreen();
  bindEvents();
  renderAll();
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

  // 문서 카테고리 탭
  document.getElementById('docCategoryTabs').addEventListener('click', (e) => {
    if (!e.target.classList.contains('tab')) return;
    document.querySelectorAll('#docCategoryTabs .tab').forEach((t) => t.classList.remove('active'));
    e.target.classList.add('active');
    currentCategory = e.target.dataset.cat;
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

// 1. D-Day 렌더링 (수동 D-Day + 90일 이내 달력 일정 자동 표시)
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

  container.innerHTML = items.map((item) => {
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
  }).join('');
}

// 2. 문서 허브 렌더링
function renderDocs() {
  const container = document.getElementById('docList');
  const items = state.docs.filter((doc) => {
    const matchCat = currentCategory === 'all' || doc.category === currentCategory;
    const matchSearch =
      !searchQuery ||
      doc.title.toLowerCase().includes(searchQuery) ||
      (doc.desc || '').toLowerCase().includes(searchQuery);
    return matchCat && matchSearch;
  });

  if (items.length === 0) {
    container.innerHTML = '<div class="empty-state">조건에 맞는 문서가 없습니다</div>';
    return;
  }

  container.innerHTML = items.map((doc) => `
    <div class="doc-item">
      <div class="doc-info">
        <div class="doc-meta">
          <span class="tag">${escapeHtml(doc.category)}</span>
        </div>
        <div class="doc-title">${escapeHtml(doc.title)}</div>
        ${doc.desc ? `<div class="doc-desc">${escapeHtml(doc.desc)}</div>` : ''}
      </div>
      <div class="doc-actions">
        ${doc.isBuiltinSummary ? `<button class="btn btn-sm btn-outline" onclick="openBuiltinSummary()">핵심 요약</button>` : ''}
        <button class="btn btn-sm btn-outline" onclick="openDocPreview('${doc.id}')">미리보기</button>
        <a class="btn btn-sm btn-outline" href="${escapeHtml(doc.url)}" target="_blank" rel="noopener noreferrer"><span>열기</span>${ICON_EXTERNAL}</a>
        <button class="btn btn-icon-sm" onclick="deleteItem('docs', '${doc.id}')" title="삭제" aria-label="삭제">${ICON_CLOSE}</button>
      </div>
    </div>
  `).join('');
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
      const html = window.marked ? window.marked.parse(md) : `<pre>${escapeHtml(md)}</pre>`;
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
