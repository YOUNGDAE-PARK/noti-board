import { requireGoogleAuth } from '../firebase/authGate.js';
import { SEED_RECORDS } from './seedRecords.js';

const DEFAULT_SHEET_URL = 'https://docs.google.com/spreadsheets/d/10dcHOXsHHML9mKpYflklPDeqLa0hObVbfs8hgWiJlAs/edit?usp=drivesdk';
const STORAGE_KEY_RECORDS = 'eng_meta_records_v1';
const STORAGE_KEY_SHEET = 'eng_meta_sheet_url_v1';
const STORAGE_KEY_OVERRIDES = 'eng_meta_overrides_v1';

const SHEET_HEADERS = [
  '날짜',
  '시험/교재명',
  '문항번호',
  '유형',
  '정답',
  '내선택',
  '체감확신도',
  '오답원인_1차',
  '오답원인_세부메모',
  '핵심어휘/구문',
  '재풀이여부',
  '지문원문',
  '선택지',
  '핵심논리구조',
  '유사문제_출제포인트',
  '오답이미지_링크',
  '난이도',
];

const DIFFICULTY_ORDER = ['최상', '상', '중', '하'];

const ENG_CAUSE_META = {
  '어휘·환언결손': {
    desc: '핵심 단어·다의어·문맥 반의어 또는 패러프레이징 연결을 놓침',
    action: '오답 지문의 핵심 표현과 정답 선지 재진술(paraphrase) 쌍을 짝지어 복습하세요.',
  },
  구문해석오류: {
    desc: '관계사·분사구문·도치·생략 등 긴 문장 구조 파악에 실패함',
    action: '틀린 문장 1~2개를 주어·동사·수식어로 끊어읽기(/)하며 다시 해석하세요.',
  },
  '논리·응집성오류': {
    desc: '지시어(this/such/he), 연결어(however/therefore), 순서·삽입 연결을 놓침',
    action: '지시어·연결어에 동그라미를 치고 앞뒤 문장 연결 근거를 화살표로 표시하세요.',
  },
  '핵심논지·추론실패': {
    desc: '개별 문장은 읽었으나 글 전체 주제·요지·비유·인과 결론 추론에 실패함',
    action: '지문 읽기 직후 주제와 전개 흐름을 한국어 1~2줄로 요약한 뒤 선지를 보세요.',
  },
  선지소거실패: {
    desc: '과잉 추론·극단적 표현·부분 일치·반대 방향 등 매력적 오답에 낚임',
    action: '선지를 고르기 전 지문에 없는 정보·범위 확대 표현부터 X표시로 소거하세요.',
  },
  '조건·시간실수': {
    desc: '시간 압박, NOT/불일치 조건 누락, 근거 없는 찍기 또는 마킹 실수',
    action: '발문의 부정어·조건에 먼저 표시하고 문항당 시간 제한을 지키세요.',
  },
  논리흐름놓침: {
    desc: '기존 분류: 지시어·연결어 단서 누락 또는 핵심 논지·추론 오류(세분화 이전 데이터)',
    action: '지시어·연결어 표시와 문단 핵심 요약을 함께 점검하세요.',
  },
  메타인지오류: {
    desc: '기존 분류: 확신도(상)와 혼용된 과거 라벨(신규 기록은 독해 원인 6종으로 분리)',
    action: '확신도가 높은 문항일수록 본문 근거 문장 번호를 1회 더 확인하세요.',
  },
};

let records = [];
let rawBaseRecords = [];
let selectedRecordId = null;
let photoRotation = 0;
let drawerPhotoRotation = 0;
let toastTimer = null;

function showToast(msg) {
  const box = document.getElementById('toastBox');
  if (!box) return;
  box.textContent = msg;
  box.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.add('hidden'), 2600);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatTextHtml(str) {
  return escapeHtml(str || '').replace(/\r?\n/g, '<br>');
}

function canonicalizeCause(raw) {
  const s = String(raw || '').trim();
  if (!s) return '미분류';
  if (s === '어휘결손') return '어휘·환언결손';
  if (s === '시간부족실수' || s === '시간부족') return '조건·시간실수';
  return s;
}

function normalizeDifficulty(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const m = s.match(/^(최상|상|중|하)/);
  return m ? m[1] : s;
}

function countWords(text) {
  const s = String(text || '').trim();
  if (!s) return 0;
  return s.split(/\s+/).filter(Boolean).length;
}

function makeRecordKey(r) {
  const passageSig = String(r.지문원문 || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .slice(0, 60);
  return `${(r.날짜 || '').trim()}|${(r['시험/교재명'] || '').trim()}|${(r.문항번호 || '').trim()}|${passageSig}`;
}

function parseTimestampMs(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const s = String(value || '').trim();
  if (!s) return 0;
  if (/^\d{10,13}$/.test(s)) {
    const num = Number(s);
    return s.length === 10 ? num * 1000 : num;
  }
  const direct = Date.parse(s);
  if (Number.isFinite(direct)) return direct;
  const m = s.match(/^(\d{4})[.\-/년\s]+(\d{1,2})[.\-/월\s]+(\d{1,2})(?:일)?(?:[T\s]+(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/);
  if (m) {
    const year = Number(m[1]);
    const month = Number(m[2]) - 1;
    const day = Number(m[3]);
    const hour = Number(m[4] || 0);
    const min = Number(m[5] || 0);
    const sec = Number(m[6] || 0);
    return new Date(year, month, day, hour, min, sec).getTime();
  }
  return 0;
}

function getRecordSavedTimeMs(r) {
  if (!r) return 0;
  const candidates = [r.저장시간, r.타임스탬프, r.등록일시, r.생성일시, r.timestamp, r.createdAt, r._savedAt];
  for (const val of candidates) {
    const ms = parseTimestampMs(val);
    if (ms > 0) return ms;
  }
  return parseTimestampMs(r.날짜);
}

function sortRecordsBySavedDesc(list) {
  return [...list].sort((a, b) => {
    const timeDiff = getRecordSavedTimeMs(b) - getRecordSavedTimeMs(a);
    if (timeDiff !== 0) return timeDiff;
    const orderA = Number.isFinite(a?._savedOrder) ? a._savedOrder : -1;
    const orderB = Number.isFinite(b?._savedOrder) ? b._savedOrder : -1;
    return orderB - orderA;
  });
}

function dedupeRecords(list) {
  const map = new Map();
  list.forEach((r, idx) => {
    if (!r) return;
    const dateVal = String(r.날짜 || '').trim();
    if (dateVal === '날짜' || (!dateVal && !r.지문원문)) return;
    const normalized = {
      ...r,
      _savedOrder: Number.isFinite(r._savedOrder) ? r._savedOrder : idx,
    };
    const key = makeRecordKey(normalized);
    if (!map.has(key)) {
      map.set(key, normalized);
    } else {
      const prev = map.get(key);
      const prevOrder = Number.isFinite(prev._savedOrder) ? prev._savedOrder : -1;
      const nextOrder = Number.isFinite(normalized._savedOrder) ? normalized._savedOrder : -1;
      const prevAt = Number.isFinite(prev._savedAt) ? prev._savedAt : 0;
      const nextAt = Number.isFinite(normalized._savedAt) ? normalized._savedAt : 0;
      const merged = {
        ...prev,
        ...normalized,
        id: prev.id || normalized.id,
        _savedOrder: Math.max(prevOrder, nextOrder),
      };
      if (Math.max(prevAt, nextAt) > 0) {
        merged._savedAt = Math.max(prevAt, nextAt);
      }
      map.set(key, merged);
    }
  });
  return Array.from(map.values());
}

function loadOverrides() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_OVERRIDES);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        resolved: parsed && typeof parsed.resolved === 'object' && parsed.resolved ? parsed.resolved : {},
        deleted: parsed && typeof parsed.deleted === 'object' && parsed.deleted ? parsed.deleted : {},
      };
    }
  } catch {
    // 무시
  }
  return { resolved: {}, deleted: {} };
}

function saveOverrides(overrides) {
  try {
    localStorage.setItem(STORAGE_KEY_OVERRIDES, JSON.stringify(overrides));
  } catch {
    // 무시
  }
}

function applyLocalOverrides(list) {
  const ov = loadOverrides();
  return list
    .filter((r) => !ov.deleted[makeRecordKey(r)])
    .map((r) => {
      const key = makeRecordKey(r);
      if (Object.prototype.hasOwnProperty.call(ov.resolved, key)) {
        return { ...r, 재풀이여부: ov.resolved[key] };
      }
      return r;
    });
}

function extractSheetId(urlOrId) {
  const s = String(urlOrId || '').trim();
  const m = s.match(/\/d\/([a-zA-Z0-9-_]+)/);
  if (m) return m[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(s)) return s;
  return '';
}

function normalizeDriveImageUrl(url) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  const m = trimmed.match(/\/d\/([a-zA-Z0-9-_]+)/) || trimmed.match(/[?&]id=([a-zA-Z0-9-_]+)/);
  if (m && trimmed.includes('drive.google.com')) {
    return `https://drive.google.com/thumbnail?id=${m[1]}&sz=w1600`;
  }
  return trimmed;
}

function saveLocal() {
  try {
    localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(rawBaseRecords));
  } catch {
    // 저장소 제한 환경 무시
  }
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_RECORDS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        rawBaseRecords = dedupeRecords(parsed);
        records = applyLocalOverrides(rawBaseRecords);
        return;
      }
    }
  } catch {
    // 파싱 오류 시 기본 데이터 사용
  }
  rawBaseRecords = dedupeRecords(SEED_RECORDS);
  records = applyLocalOverrides(rawBaseRecords);
}

function setSheetStatus(text) {
  const el = document.getElementById('sheetStatusText');
  if (el) el.textContent = text;
}

function loadGvizJsonp(sheetId, sheetName) {
  return new Promise((resolve, reject) => {
    const cbName = `gvizCb_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const script = document.createElement('script');
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('JSONP timeout'));
    }, 8000);

    function cleanup() {
      clearTimeout(timer);
      if (script.parentNode) script.parentNode.removeChild(script);
      try {
        delete window[cbName];
      } catch {
        window[cbName] = undefined;
      }
    }

    window[cbName] = function onGvizResponse(json) {
      cleanup();
      if (json && json.table && Array.isArray(json.table.rows)) {
        resolve(json.table);
      } else {
        reject(new Error('Invalid JSONP payload'));
      }
    };

    const qSheet = sheetName ? `&sheet=${encodeURIComponent(sheetName)}` : '';
    script.src = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:json;responseHandler:${cbName}${qSheet}`;
    script.onerror = () => {
      cleanup();
      reject(new Error('Script load error'));
    };
    document.head.appendChild(script);
  });
}

function gvizTableToRecords(table) {
  const headers = (table.cols || []).map((c, idx) => (c && c.label ? c.label.trim() : `COL_${idx}`));
  const out = [];
  (table.rows || []).forEach((row, idx) => {
    const cells = (row && row.c) || [];
    const obj = { id: `sheet-eng-row-${idx}`, _savedOrder: idx };
    headers.forEach((h, ci) => {
      const cell = cells[ci];
      const val = cell
        ? cell.f !== undefined && cell.f !== null
          ? String(cell.f)
          : cell.v !== null && cell.v !== undefined
            ? String(cell.v)
            : ''
        : '';
      obj[h] = val.trim();
    });
    if (obj.날짜 && obj.날짜 !== '날짜') {
      out.push(obj);
    }
  });
  return out;
}

async function pullFromSheet(showMsg = true) {
  const url = localStorage.getItem(STORAGE_KEY_SHEET) || DEFAULT_SHEET_URL;
  const sheetId = extractSheetId(url);
  if (!sheetId) {
    if (showMsg) showToast('올바른 Google Sheets URL을 입력하세요.');
    return;
  }
  setSheetStatus('동기화 중...');
  const icon = document.getElementById('quickSyncIcon');
  if (icon) icon.classList.add('animate-spin');

  try {
    let table;
    try {
      table = await loadGvizJsonp(sheetId, '오답로그');
    } catch {
      table = await loadGvizJsonp(sheetId, '');
    }
    const fetched = gvizTableToRecords(table);
    if (fetched.length > 0) {
      rawBaseRecords = dedupeRecords(fetched);
      records = applyLocalOverrides(rawBaseRecords);
      saveLocal();
      renderAll();
      setSheetStatus(`연동됨 (${records.length}건)`);
      if (showMsg) showToast(`구글 시트에서 ${records.length}건을 불러왔습니다.`);
    } else {
      setSheetStatus('데이터 없음');
      if (showMsg) showToast('시트에 유효한 오답 행이 없습니다.');
    }
  } catch {
    setSheetStatus(`로컬 캐시 (${records.length}건)`);
    if (showMsg) showToast('시트 직접 접근에 실패하여 저장된 데이터를 표시합니다.');
  } finally {
    if (icon) icon.classList.remove('animate-spin');
  }
}

function resetArchiveFilters() {
  const search = document.getElementById('searchInput');
  const type = document.getElementById('filterType');
  const cause = document.getElementById('filterCause');
  const diff = document.getElementById('filterDifficulty');
  const res = document.getElementById('filterResolve');
  if (search) search.value = '';
  if (type) type.value = 'ALL';
  if (cause) cause.value = 'ALL';
  if (diff) diff.value = 'ALL';
  if (res) res.value = 'ALL';
}

function drillDownArchive({ type, cause, difficulty } = {}) {
  resetArchiveFilters();
  if (type) {
    const sel = document.getElementById('filterType');
    if (sel) sel.value = type;
  }
  if (cause) {
    const sel = document.getElementById('filterCause');
    if (sel) sel.value = cause;
  }
  if (difficulty) {
    const sel = document.getElementById('filterDifficulty');
    if (sel) sel.value = difficulty;
  }
  switchTab('archive');
  renderArchive();
}

function renderBars(containerId, map, barColorClass, { metaMap = null, onSelect = null } = {}) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) {
    el.innerHTML = '<p class="text-xs text-slate-400">집계할 데이터가 없습니다.</p>';
    return;
  }
  const total = entries.reduce((sum, e) => sum + e[1], 0) || 1;
  el.innerHTML = '';
  entries.forEach(([label, count]) => {
    const pct = Math.round((count / total) * 100);
    const desc = metaMap && metaMap[label] ? metaMap[label].desc : '';
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'w-full text-left p-2 -mx-2 rounded hover:bg-slate-50 transition group focus:outline-none focus:ring-2 focus:ring-[#003764]/25';
    item.innerHTML = `
      <div class="space-y-1">
        <div class="flex justify-between items-baseline gap-2 text-xs">
          <span class="font-semibold text-slate-800 group-hover:text-[#003764] transition">${escapeHtml(label)}</span>
          <span class="text-slate-500 tabular-nums shrink-0">${count}건 (${pct}%)</span>
        </div>
        <div class="w-full h-2 bg-slate-100 rounded-sm overflow-hidden border border-slate-200">
          <div class="h-full ${barColorClass}" style="width:${pct}%"></div>
        </div>
        ${desc ? `<p class="text-[11px] text-slate-500 leading-snug">${escapeHtml(desc)}</p>` : ''}
      </div>
    `;
    if (typeof onSelect === 'function') {
      item.addEventListener('click', () => onSelect(label));
    }
    el.appendChild(item);
  });
}

function renderDifficultyStrip(diffMap) {
  const strip = document.getElementById('difficultyStrip');
  if (!strip) return;
  const tiers = DIFFICULTY_ORDER.filter((t) => diffMap[t] > 0);
  const extra = Object.keys(diffMap).filter((k) => !DIFFICULTY_ORDER.includes(k));
  const ordered = [...tiers, ...extra];
  if (ordered.length === 0) {
    strip.classList.add('hidden');
    strip.innerHTML = '';
    return;
  }
  strip.classList.remove('hidden');
  strip.innerHTML = '<span class="font-bold text-slate-600 mr-1">난이도별:</span>';
  ordered.forEach((tier) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'px-2.5 py-1 rounded border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold transition tabular-nums';
    btn.textContent = `${tier} ${diffMap[tier]}건`;
    btn.addEventListener('click', () => drillDownArchive({ difficulty: tier }));
    strip.appendChild(btn);
  });
}

function renderDashboard() {
  const total = records.length;
  const doneCount = records.filter((r) => r.재풀이여부 === '완료').length;
  const rate = total ? Math.round((doneCount / total) * 100) : 0;

  const highConfRecords = records.filter((r) => r.체감확신도 === '상');
  const overRate = total ? Math.round((highConfRecords.length / total) * 100) : 0;
  const highConfCauseMap = {};
  highConfRecords.forEach((r) => {
    const c = canonicalizeCause(r.오답원인_1차);
    highConfCauseMap[c] = (highConfCauseMap[c] || 0) + 1;
  });
  const topHighConfCause = Object.entries(highConfCauseMap).sort((a, b) => b[1] - a[1])[0];

  const typeMap = {};
  const causeMap = {};
  const diffMap = {};
  records.forEach((r) => {
    const t = r.유형 || '기타';
    const c = canonicalizeCause(r.오답원인_1차);
    const d = normalizeDifficulty(r.난이도);
    typeMap[t] = (typeMap[t] || 0) + 1;
    causeMap[c] = (causeMap[c] || 0) + 1;
    if (d) diffMap[d] = (diffMap[d] || 0) + 1;
  });

  const topTypeEntry = Object.entries(typeMap).sort((a, b) => b[1] - a[1])[0];
  document.getElementById('kpiTotal').textContent = String(total);
  document.getElementById('kpiResolvedRate').textContent = `${rate}%`;
  document.getElementById('kpiResolvedCount').textContent = `${doneCount} / ${total} 완료`;
  document.getElementById('kpiTopType').textContent = topTypeEntry ? topTypeEntry[0] : '-';
  document.getElementById('kpiTopTypeCount').textContent = topTypeEntry ? `${topTypeEntry[1]}건 누적` : '0건 누적';
  document.getElementById('kpiOverconfidence').textContent = `${overRate}%`;
  const subEl = document.getElementById('kpiOverconfidenceSub');
  if (subEl) {
    subEl.textContent =
      highConfRecords.length > 0 && topHighConfCause
        ? `확신도 '상' ${highConfRecords.length}건 · 주원인: ${topHighConfCause[0]}`
        : "확신도 '상' 오답 비율";
  }

  renderBars('typeDistContainer', typeMap, 'bg-[#003764]', {
    onSelect: (type) => drillDownArchive({ type }),
  });
  renderBars('causeDistContainer', causeMap, 'bg-[#b91c1c]', {
    metaMap: ENG_CAUSE_META,
    onSelect: (cause) => drillDownArchive({ cause }),
  });
  renderDifficultyStrip(diffMap);

  const topCauseEntry = Object.entries(causeMap).sort((a, b) => b[1] - a[1])[0];
  const diagEl = document.getElementById('diagnosisSummaryText');
  if (total === 0) {
    diagEl.textContent = '누적된 오답 데이터가 없습니다. 상단 시트 연동 버튼으로 데이터를 불러오세요.';
  } else {
    const sampleNote = total < 5 ? `(초기 표본 ${total}건 기준 잠정 진단) ` : '';
    const action = ENG_CAUSE_META[topCauseEntry[0]]?.action || '지문 근거 문장에 표시하며 재풀이를 진행하세요.';
    diagEl.textContent = `${sampleNote}현재 누적 오답 ${total}건 중 최다 취약 유형은 '${topTypeEntry[0]}'(${topTypeEntry[1]}건), 가장 빈번한 오답 원인은 '${topCauseEntry[0]}'(${topCauseEntry[1]}건)입니다. 미완료 ${total - doneCount}건 우선 처방: ${action}`;
  }
}

function populateFilters() {
  const typeSet = new Set();
  const causeSet = new Set();
  const diffSet = new Set();
  records.forEach((r) => {
    if (r.유형) typeSet.add(r.유형);
    const c = canonicalizeCause(r.오답원인_1차);
    if (c) causeSet.add(c);
    const d = normalizeDifficulty(r.난이도);
    if (d) diffSet.add(d);
  });

  const typeSel = document.getElementById('filterType');
  const prevT = typeSel.value;
  typeSel.innerHTML =
    '<option value="ALL">전체 유형</option>' +
    Array.from(typeSet)
      .map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`)
      .join('');
  if (Array.from(typeSet).includes(prevT)) typeSel.value = prevT;

  const causeSel = document.getElementById('filterCause');
  const prevC = causeSel.value;
  causeSel.innerHTML =
    '<option value="ALL">전체 오답원인</option>' +
    Array.from(causeSet)
      .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
      .join('');
  if (Array.from(causeSet).includes(prevC)) causeSel.value = prevC;

  const diffSel = document.getElementById('filterDifficulty');
  if (diffSel) {
    const prevD = diffSel.value;
    const orderedDiffs = [
      ...DIFFICULTY_ORDER.filter((d) => diffSet.has(d)),
      ...Array.from(diffSet).filter((d) => !DIFFICULTY_ORDER.includes(d)),
    ];
    diffSel.innerHTML =
      '<option value="ALL">전체 난이도</option>' +
      orderedDiffs.map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('');
    if (orderedDiffs.includes(prevD)) diffSel.value = prevD;
  }
}

function renderArchive() {
  const q = (document.getElementById('searchInput').value || '').toLowerCase().trim();
  const ft = document.getElementById('filterType').value;
  const fc = document.getElementById('filterCause').value;
  const fd = document.getElementById('filterDifficulty')?.value || 'ALL';
  const fr = document.getElementById('filterResolve').value;

  const filtered = sortRecordsBySavedDesc(
    records.filter((r) => {
      if (ft !== 'ALL' && (r.유형 || '') !== ft) return false;
      if (fc !== 'ALL' && canonicalizeCause(r.오답원인_1차) !== fc) return false;
      if (fd !== 'ALL' && normalizeDifficulty(r.난이도) !== fd) return false;
      if (fr !== 'ALL' && (r.재풀이여부 || '미완료') !== fr) return false;
      if (q) {
        const hay = `${r.지문원문} ${r['핵심어휘/구문']} ${r.오답원인_세부메모} ${r.핵심논리구조} ${r.문항번호} ${r['시험/교재명']} ${r.유형} ${r.난이도 || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
  );

  const countBadge = document.getElementById('archiveCountBadge');
  if (countBadge) {
    countBadge.textContent = filtered.length === records.length ? `${filtered.length}건` : `${filtered.length} / ${records.length}건`;
  }

  const listEl = document.getElementById('archiveList');
  const emptyEl = document.getElementById('archiveEmpty');
  if (filtered.length === 0) {
    listEl.innerHTML = '';
    emptyEl.classList.remove('hidden');
    return;
  }
  emptyEl.classList.add('hidden');

  listEl.innerHTML = '';
  filtered.forEach((r) => {
    const isDone = r.재풀이여부 === '완료';
    const cause = canonicalizeCause(r.오답원인_1차);
    const diff = normalizeDifficulty(r.난이도);
    const previewText = r.지문원문 || r.핵심논리구조 || '(지문 원문 미등록)';
    const card = document.createElement('div');
    card.className = 'bg-white rounded-md p-5 border border-slate-300 hover:border-[#003764] cursor-pointer transition flex flex-col gap-3';
    card.innerHTML = `
      <div class="flex items-start justify-between gap-2">
        <div class="flex flex-wrap gap-1.5">
          <span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-800 border border-slate-300">${escapeHtml(r.유형 || '기타')}</span>
          <span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-red-50 text-[#b91c1c] border border-red-200">${escapeHtml(cause)}</span>
          ${diff ? `<span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">난이도: ${escapeHtml(diff)}</span>` : ''}
        </div>
        <span class="px-2 py-0.5 rounded text-[11px] font-semibold shrink-0 border ${isDone ? 'bg-[#003764] text-white border-[#003764]' : 'bg-white text-slate-700 border-slate-300'}">${escapeHtml(r.재풀이여부 || '미완료')}</span>
      </div>
      <div>
        <p class="text-xs font-semibold text-slate-500">${escapeHtml(r.날짜)} · ${escapeHtml(r['시험/교재명'])} · ${escapeHtml(r.문항번호)}번</p>
        <p class="text-sm font-medium text-slate-900 mt-1 line-clamp-2">${escapeHtml(previewText)}</p>
      </div>
      <p class="text-xs text-slate-600 line-clamp-2">${escapeHtml(r.오답원인_세부메모 || '')}</p>
    `;
    card.addEventListener('click', () => openDrawer(r.id));
    listEl.appendChild(card);
  });
}

function renderTrainerSelect() {
  const sel = document.getElementById('trainerProblemSelect');
  if (!sel) return;
  const sorted = sortRecordsBySavedDesc(records);
  if (sorted.length === 0) {
    sel.innerHTML = '<option value="">등록된 문항이 없습니다</option>';
    document.getElementById('trainerPreviewBox').textContent = '기준 문항을 먼저 등록해 주세요.';
    return;
  }
  const prev = sel.value;
  sel.innerHTML = sorted
    .map((r) => {
      const snippet = (r.지문원문 || r.오답원인_세부메모 || '').slice(0, 40);
      return `<option value="${escapeHtml(r.id)}">[${escapeHtml(r.유형 || '기타')}] ${escapeHtml(r['시험/교재명'])} ${escapeHtml(r.문항번호)}번 - ${escapeHtml(snippet)}...</option>`;
    })
    .join('');
  if (sorted.some((r) => r.id === prev)) sel.value = prev;
  updateTrainerPreview();
}

function updateTrainerPreview() {
  const sel = document.getElementById('trainerProblemSelect');
  const box = document.getElementById('trainerPreviewBox');
  const r = records.find((item) => item.id === sel.value);
  if (!r) {
    box.textContent = '기준 문항을 선택해 주세요.';
    return;
  }
  const preview = r.지문원문 || r.핵심논리구조 || r.오답원인_세부메모 || '(지문 원문 미등록)';
  box.innerHTML = `<strong class="text-[#003764]">[${escapeHtml(r.유형 || '기타')} · ${escapeHtml(r['시험/교재명'])} ${escapeHtml(r.문항번호)}번]</strong><br>${formatTextHtml(preview)}`;
}

function switchDrawerTab(tabName) {
  const isPhoto = tabName === 'photo';
  document.getElementById('drawerPanelAnalysis')?.classList.toggle('hidden', isPhoto);
  document.getElementById('drawerPanelPhoto')?.classList.toggle('hidden', !isPhoto);

  document.querySelectorAll('.drawer-tab').forEach((btn) => {
    const active = btn.dataset.drawerTab === (isPhoto ? 'photo' : 'analysis');
    btn.className = `drawer-tab px-3.5 py-2.5 text-xs transition border-b-2 inline-flex items-center gap-1.5 ${
      active
        ? 'font-bold border-[#003764] text-[#003764]'
        : 'font-medium border-transparent text-slate-600 hover:text-slate-900'
    }`;
  });
}

function openDrawer(id) {
  const r = records.find((item) => item.id === id);
  if (!r) return;
  selectedRecordId = id;
  drawerPhotoRotation = 0;
  switchDrawerTab('analysis');

  const cause = canonicalizeCause(r.오답원인_1차);
  const diff = normalizeDifficulty(r.난이도);

  document.getElementById('drawerMeta').textContent = `${r.날짜} · ${r['시험/교재명']} · ${r.문항번호}번`;
  document.getElementById('drawerTypeBadge').textContent = r.유형 || '기타';
  document.getElementById('drawerCauseBadge').textContent = cause;
  const diffBadge = document.getElementById('drawerDiffBadge');
  if (diffBadge) {
    diffBadge.textContent = diff ? `난이도: ${diff}` : '';
    diffBadge.classList.toggle('hidden', !diff);
  }
  document.getElementById('drawerConfBadge').textContent = `확신도: ${r.체감확신도 || '-'}`;

  const resBtn = document.getElementById('drawerToggleResolveBtn');
  const isDone = r.재풀이여부 === '완료';
  resBtn.textContent = isDone ? '재풀이 완료' : '미완료 (완료 처리)';
  resBtn.className = `px-2.5 py-1 rounded text-xs font-semibold border transition ${isDone ? 'bg-[#003764] text-white border-[#003764]' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'}`;

  const rawPassage = String(r.지문원문 || '').trim();
  const passageText = rawPassage || '(지문 원문 미등록)';
  const choicesText = r.선택지 || '-';

  document.getElementById('drawerPassage').innerHTML = formatTextHtml(passageText);
  document.getElementById('drawerPhotoPassageText').innerHTML = formatTextHtml(passageText);
  document.getElementById('drawerChoices').textContent = r.선택지 ? `선택지: ${r.선택지}` : '';
  document.getElementById('drawerPhotoChoicesText').innerHTML = formatTextHtml(choicesText);
  document.getElementById('drawerMemo').innerHTML = formatTextHtml(r.오답원인_세부메모 || '-');
  document.getElementById('drawerVocab').innerHTML = formatTextHtml(r['핵심어휘/구문'] || '-');
  document.getElementById('drawerLogic').innerHTML = formatTextHtml(r.핵심논리구조 || '-');
  document.getElementById('drawerVariantPoint').innerHTML = formatTextHtml(r.유사문제_출제포인트 || '-');
  document.getElementById('drawerAnswer').textContent = r.정답 || '-';
  document.getElementById('drawerMyChoice').textContent = r.내선택 || '-';

  const isSummaryPassage = rawPassage.length > 0 && countWords(rawPassage) < 80;
  const qualityBadge = document.getElementById('drawerPassageQualityBadge');
  if (qualityBadge) {
    qualityBadge.classList.toggle('hidden', !isSummaryPassage);
  }

  const hasPhoto = Boolean(r.오답이미지_링크 && String(r.오답이미지_링크).trim());
  const hasPassage = rawPassage.length > 0;
  const photoTabBadge = document.getElementById('drawerPhotoTabBadge');
  const photoContent = document.getElementById('drawerPhotoContent');
  const photoEmpty = document.getElementById('drawerPhotoEmpty');
  const photoImg = document.getElementById('drawerPhotoImg');
  const photoDriveLink = document.getElementById('drawerPhotoDriveLink');

  photoTabBadge.classList.toggle('hidden', !(hasPhoto || hasPassage));
  photoContent.classList.toggle('hidden', !hasPhoto);
  photoEmpty.classList.toggle('hidden', hasPhoto);

  if (photoImg) {
    photoImg.style.transform = 'rotate(0deg)';
    if (hasPhoto) {
      photoImg.src = normalizeDriveImageUrl(r.오답이미지_링크);
    } else {
      photoImg.removeAttribute('src');
    }
  }
  if (photoDriveLink) {
    photoDriveLink.href = hasPhoto ? r.오답이미지_링크 : '#';
  }

  document.getElementById('aiCoachOutputBox').classList.add('hidden');
  document.getElementById('detailDrawerOverlay').classList.remove('hidden');
  document.getElementById('detailDrawer').classList.remove('translate-x-full');
}

function closeDrawer() {
  document.getElementById('detailDrawerOverlay').classList.add('hidden');
  document.getElementById('detailDrawer').classList.add('translate-x-full');
}

function closeSyncModal() {
  const modal = document.getElementById('syncModal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function closePhotoModal() {
  const modal = document.getElementById('photoModal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function openPhotoModal(r) {
  if (!r || !r.오답이미지_링크) return;
  photoRotation = 0;
  const img = document.getElementById('photoModalImg');
  img.style.transform = 'rotate(0deg)';
  img.src = normalizeDriveImageUrl(r.오답이미지_링크);
  document.getElementById('photoModalTitle').textContent = `${r['시험/교재명']} · ${r.문항번호}번 원본 사진`;
  document.getElementById('photoDriveLink').href = r.오답이미지_링크;
  document.getElementById('photoModal').classList.remove('hidden');
  document.getElementById('photoModal').classList.add('flex');
}

function buildOfflineCoachText(mode, r) {
  const cause = canonicalizeCause(r.오답원인_1차);
  const causeAction = ENG_CAUSE_META[cause]?.action || '지문 근거 문장에 표시하며 재풀이를 진행하세요.';
  const logic = r.핵심논리구조 || '지문 전개 흐름(주제 → 근거/대조 → 결론)을 다시 정리하세요.';
  const vocab = r['핵심어휘/구문'] || '지문 속 핵심 연결어·지시어와 주요 구문을 확인하세요.';
  const memo = r.오답원인_세부메모 || '풀이 근거와 선지 소거 과정을 점검하세요.';
  const map = {
    hint: `[단계별 단서 힌트]\n1단계(유형 파악): '${r.유형 || '기타'}' 문항에서 찾아야 할 핵심 단서를 먼저 지정하세요.\n2단계(핵심 어휘·구문): ${vocab}\n3단계(논리 전환점): ${logic}`,
    debug: `[내 독해 디버깅]\n- 분류 원인: ${cause}\n- 내 선택(${r.내선택 || '-'}) vs 정답(${r.정답 || '-'})\n- 결정적 오류: ${memo}\n- 개선 포인트 1가지: ${causeAction}`,
    textbook: `[논리 정석 풀이]\n${logic}\n\n정답: ${r.정답 || '-'}`,
    pro: `[실전 선지 소거법]\n지문 범위를 벗어난 과잉 추론·극단적 표현·부분 일치 선지를 먼저 지운 뒤, '${r.유형 || '기타'}' 핵심 근거와 정확히 재진술(paraphrasing)되는 선지만 남기세요.\n출제 포인트: ${r.유사문제_출제포인트 || '논리 구조·재진술 확인'}`,
    compare: `[유형별 풀이 트리거]\n'${r.유형 || '기타'}' 문제에서는 지시어(this/such), 역접·인과 연결어(however/therefore), 대조 키워드 쌍을 표시하며 읽으면 함정에 덜 흔들립니다.\n이번 문항 처방(${cause}): ${causeAction}`,
    trap: `[오답 함정 분석]\n가장 주의할 함정 지점: ${memo}\n핵심 논리 요약: ${logic}`,
    prereq: `[핵심 어휘·구문 복습]\n- 필수 표현: ${vocab}`,
    quiz: `[역질문 (백지 검증)]\nQ1. 이 지문의 핵심 논리 흐름(전개 → 전환 → 결론)을 한국어 2문장으로 설명해 보세요.\nQ2. 본인이 '${r.내선택 || '-'}'을 고른 이유와, '${cause}' 실수를 막기 위한 체크 규칙 1가지는 무엇인가요?`,
  };
  return map[mode] || '코칭 내용을 준비 중입니다.';
}

function switchTab(tabName) {
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.add('hidden'));
  const target = document.getElementById(`tab-${tabName}`);
  if (target) target.classList.remove('hidden');

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.className = `nav-tab px-4 py-2.5 text-sm whitespace-nowrap transition border-b-2 ${active ? 'font-bold border-[#003764] text-[#003764]' : 'font-medium border-transparent text-slate-600 hover:text-slate-900'}`;
  });
}

function renderAll() {
  populateFilters();
  renderDashboard();
  renderArchive();
  renderTrainerSelect();
}

function bindEvents() {
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.getElementById('kpiTotalCard')?.addEventListener('click', () => {
    resetArchiveFilters();
    switchTab('archive');
    renderArchive();
  });
  document.getElementById('goToArchiveBtn')?.addEventListener('click', () => {
    resetArchiveFilters();
    switchTab('archive');
    renderArchive();
  });
  document.getElementById('backToDashboardBtn')?.addEventListener('click', () => switchTab('dashboard'));
  document.getElementById('quickSyncBtn')?.addEventListener('click', () => pullFromSheet(true));

  document.getElementById('openSyncModalBtn')?.addEventListener('click', () => {
    document.getElementById('sheetUrlInput').value = localStorage.getItem(STORAGE_KEY_SHEET) || DEFAULT_SHEET_URL;
    document.getElementById('syncModal').classList.remove('hidden');
    document.getElementById('syncModal').classList.add('flex');
  });
  document.getElementById('closeSyncModalBtn')?.addEventListener('click', closeSyncModal);
  document.getElementById('syncModal')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeSyncModal();
  });

  document.getElementById('saveAndSyncBtn')?.addEventListener('click', () => {
    const url = document.getElementById('sheetUrlInput').value.trim();
    if (url) localStorage.setItem(STORAGE_KEY_SHEET, url);
    closeSyncModal();
    pullFromSheet(true);
  });

  document.getElementById('resetLocalOverridesBtn')?.addEventListener('click', () => {
    saveOverrides({ resolved: {}, deleted: {} });
    records = applyLocalOverrides(rawBaseRecords);
    renderAll();
    closeSyncModal();
    showToast('로컬 재풀이/삭제 변경사항을 초기화했습니다.');
  });

  document.getElementById('exportCsvBtn')?.addEventListener('click', () => {
    const csv = [
      SHEET_HEADERS.join(','),
      ...records.map((r) => SHEET_HEADERS.map((h) => `"${String(r[h] || '').replace(/"/g, '""')}"`).join(',')),
    ].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '영어_오답_누적DB.csv';
    a.click();
  });

  document.getElementById('importPasteBtn')?.addEventListener('click', () => {
    const text = (document.getElementById('pasteTsvInput').value || '').trim();
    if (!text) return;
    const maxOrder = rawBaseRecords.reduce((m, r) => Math.max(m, Number.isFinite(r._savedOrder) ? r._savedOrder : -1), -1);
    const now = Date.now();
    const added = text
      .split('\n')
      .map((line, i) => {
        const cols = line.split('\t');
        const obj = {
          id: `paste-eng-${now}-${i}`,
          _savedOrder: maxOrder + 1 + i,
          _savedAt: now + i,
        };
        SHEET_HEADERS.forEach((h, ci) => {
          obj[h] = (cols[ci] || '').trim();
        });
        return obj;
      })
      .filter((r) => r.날짜 && r.날짜 !== '날짜');
    if (added.length > 0) {
      rawBaseRecords = dedupeRecords([...rawBaseRecords, ...added]);
      records = applyLocalOverrides(rawBaseRecords);
      saveLocal();
      renderAll();
      document.getElementById('pasteTsvInput').value = '';
      showToast(`${added.length}건을 추가했습니다.`);
    }
  });

  ['searchInput', 'filterType', 'filterCause', 'filterDifficulty', 'filterResolve'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', renderArchive);
    document.getElementById(id)?.addEventListener('change', renderArchive);
  });

  document.getElementById('closeDrawerBtn')?.addEventListener('click', closeDrawer);
  document.getElementById('detailDrawerOverlay')?.addEventListener('click', closeDrawer);

  document.getElementById('drawerToggleResolveBtn')?.addEventListener('click', () => {
    const r = records.find((item) => item.id === selectedRecordId);
    if (!r) return;
    const nextState = r.재풀이여부 === '완료' ? '미완료' : '완료';
    r.재풀이여부 = nextState;
    const ov = loadOverrides();
    ov.resolved[makeRecordKey(r)] = nextState;
    saveOverrides(ov);
    records = applyLocalOverrides(rawBaseRecords);
    renderAll();
    openDrawer(r.id);
    showToast(`재풀이 상태가 '${nextState}'로 변경되었습니다. (브라우저 저장)`);
  });

  document.getElementById('drawerDeleteBtn')?.addEventListener('click', () => {
    const target = records.find((item) => item.id === selectedRecordId);
    if (!target) return;
    const ov = loadOverrides();
    ov.deleted[makeRecordKey(target)] = true;
    saveOverrides(ov);
    records = applyLocalOverrides(rawBaseRecords);
    closeDrawer();
    renderAll();
    showToast('선택한 기록을 숨겼습니다. (시트 연동 > 로컬 변경 초기화로 복구 가능)');
  });

  document.querySelectorAll('.drawer-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchDrawerTab(btn.dataset.drawerTab));
  });

  document.getElementById('drawerOpenPhotoBtn')?.addEventListener('click', () => {
    switchDrawerTab('photo');
  });

  document.getElementById('drawerInlineRotateBtn')?.addEventListener('click', () => {
    drawerPhotoRotation = (drawerPhotoRotation + 90) % 360;
    const img = document.getElementById('drawerPhotoImg');
    if (img) img.style.transform = `rotate(${drawerPhotoRotation}deg)`;
  });

  document.getElementById('drawerExpandPhotoBtn')?.addEventListener('click', () => {
    const r = records.find((item) => item.id === selectedRecordId);
    openPhotoModal(r);
  });

  const drawerPhotoImg = document.getElementById('drawerPhotoImg');
  drawerPhotoImg?.addEventListener('click', () => {
    const r = records.find((item) => item.id === selectedRecordId);
    openPhotoModal(r);
  });
  drawerPhotoImg?.addEventListener('error', () => {
    const fallback = 'https://placehold.co/600x400/e2e8f0/475569?text=Image+Preview';
    const currentSrc = drawerPhotoImg.getAttribute('src');
    if (currentSrc && currentSrc !== fallback) {
      drawerPhotoImg.src = fallback;
    }
  });

  const photoModalImg = document.getElementById('photoModalImg');
  photoModalImg?.addEventListener('error', () => {
    const fallback = 'https://placehold.co/600x400/e2e8f0/475569?text=Image+Preview';
    const currentSrc = photoModalImg.getAttribute('src');
    if (currentSrc && currentSrc !== fallback) {
      photoModalImg.src = fallback;
    }
  });

  document.getElementById('drawerGenerateSimilarBtn')?.addEventListener('click', () => {
    closeDrawer();
    switchTab('trainer');
    document.getElementById('trainerProblemSelect').value = selectedRecordId;
    updateTrainerPreview();
  });

  document.querySelectorAll('.ai-coach-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const r = records.find((item) => item.id === selectedRecordId);
      if (!r) return;
      const out = document.getElementById('aiCoachOutputBox');
      out.innerHTML = formatTextHtml(buildOfflineCoachText(btn.dataset.aiMode, r));
      out.classList.remove('hidden');
    });
  });

  document.getElementById('closePhotoModalBtn')?.addEventListener('click', closePhotoModal);
  document.getElementById('photoModal')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closePhotoModal();
  });
  document.getElementById('photoRotateBtn')?.addEventListener('click', () => {
    photoRotation = (photoRotation + 90) % 360;
    document.getElementById('photoModalImg').style.transform = `rotate(${photoRotation}deg)`;
  });

  document.getElementById('trainerProblemSelect')?.addEventListener('change', updateTrainerPreview);
  document.getElementById('generateSimilarBtn')?.addEventListener('click', () => {
    const r = records.find((item) => item.id === document.getElementById('trainerProblemSelect').value);
    if (!r) return;
    const vType = document.getElementById('trainerVariantType').value;
    const card = document.getElementById('trainerResultCard');
    const prob = document.getElementById('trainerResultProblem');
    const ans = document.getElementById('trainerResultAnswer');
    card.classList.remove('hidden');
    prob.innerHTML = formatTextHtml(
      `${vType}\n기준 문항: ${r['시험/교재명']} ${r.문항번호}번 (${r.유형 || '기타'})\n\n변형 포인트: ${r.유사문제_출제포인트 || '동일 논리 구조 기반 어휘·빈칸·순서 변형'}\n핵심 논리 구조: ${r.핵심논리구조 || '-'}\n\n기준 지문:\n${r.지문원문 || '(지문 원문 미등록)'}`
    );
    ans.innerHTML = formatTextHtml(
      `[정답 및 핵심 복습]\n정답: ${r.정답 || '-'} (내 선택: ${r.내선택 || '-'})\n오답원인(${canonicalizeCause(r.오답원인_1차)}): ${r.오답원인_세부메모 || '-'}\n핵심어휘/구문: ${r['핵심어휘/구문'] || '-'}`
    );
    ans.classList.add('hidden');
  });
  document.getElementById('toggleTrainerAnswerBtn')?.addEventListener('click', () => {
    document.getElementById('trainerResultAnswer').classList.toggle('hidden');
  });

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closePhotoModal();
    closeSyncModal();
    closeDrawer();
  });
}

window.addEventListener('DOMContentLoaded', async () => {
  await requireGoogleAuth({
    theme: 'light',
    appTitle: '영어 오답 메타인지 분석 시스템',
    appSubtitle: 'Google 계정으로 로그인하여 영어 오답 누적 기록부를 확인하고 관리합니다.',
  });

  loadLocal();
  bindEvents();
  renderAll();
  pullFromSheet(false);
});
