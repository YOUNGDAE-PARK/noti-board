import { requireGoogleAuth } from '../firebase/authGate.js';

const DEFAULT_SHEET_URL = 'https://docs.google.com/spreadsheets/d/1694hlLE9rfwYFf12SDCRzb3ZKp4CqqW6VNwnH3b7MAw/edit?usp=drive_link';
const STORAGE_KEY_RECORDS = 'math_meta_records_v3';
const STORAGE_KEY_SHEET = 'math_meta_sheet_url_v3';
const STORAGE_KEY_OVERRIDES = 'math_meta_overrides_v1';
const APP_HISTORY_ID = 'math-analysis';

const SHEET_HEADERS = [
  '날짜',
  '시험/교재명',
  '문항번호',
  '단원/영역',
  '정답',
  '내답안',
  '체감확신도',
  '오답원인_1차',
  '오답원인_세부메모',
  '핵심개념/공식',
  '재풀이여부',
  '문제원문',
  '선택지',
  '핵심풀이구조',
  '유사문제_출제포인트',
  '오답이미지_링크',
  '난이도',
];

const DIFFICULTY_ORDER = ['최상', '상', '중', '하'];
const MATH_CAUSE_ORDER = ['개념결손', '조건오독', '전략·식설계', '계산실수', '검증누락'];

const MATH_CAUSE_META = {
  개념결손: {
    desc: '정의·공식·성질·정리 자체를 모르거나 잘못 적용함',
    action: '핵심 정의·공식을 백지에 다시 유도하고 기본 예제 2문제로 확인하세요.',
  },
  조건오독: {
    desc: '범위·차수·자연수·등호·구하는 값 등 문제 조건을 놓치거나 반대로 읽음',
    action: '풀이 전 모든 제약조건과 구하는 대상에 밑줄을 그어 누락을 막으세요.',
  },
  '전략·식설계': {
    desc: '개념·조건은 아는데 관계식 구성이나 인수 배분·치환 등 변형 설계를 못 함',
    action: '유형별 첫 줄 트리거(전개 대신 인수 유지, 항등식 일반형 작성 등)를 정리하세요.',
  },
  계산실수: {
    desc: '풀이 길은 맞았는데 사칙연산·부호·이항·조립제법·기호(π) 누락 실수',
    action: '숫자 전개 전에 문자 약분을 먼저 하고, 마지막 한 줄을 역검산하세요.',
  },
  검증누락: {
    desc: '답을 구한 뒤 무연근·정의역·범위 확인이나 구하는 값 최종 대조를 생략함',
    action: '답을 적기 전 원식 조건 대입 검증 5초를 고정 루틴으로 두세요.',
  },
};

const SEED_RECORDS = [
  {
    id: 'seed-2026-12-19-30',
    날짜: '2026-12-19',
    '시험/교재명': '수학시험',
    문항번호: '30',
    '단원/영역': '다항식 - 나머지정리·인수분해',
    정답: '25',
    내답안: '미풀이(중단)',
    체감확신도: '하',
    '오답원인_1차': '전략·식설계',
    오답원인_세부메모: '좌변에 합차공식을 떠올렸으나, 이미 인수분해된 우변 x^2(x-1)(x-2)를 전개해버려 인수 배분 구조를 놓치고 풀이 중단',
    '핵심개념/공식': '합차공식 [P(x)]^2-[Q(x)]^2=[P(x)+Q(x)][P(x)-Q(x)], 다항식의 차수 조건(이차×이차=사차), 인수정리 및 절댓값 부등식을 이용한 인수 배분',
    재풀이여부: '미완료',
    문제원문: '두 이차다항식 P(x), Q(x)가 다음 조건을 만족시킨다.\n(가) 모든 실수 x에 대하여 [P(x)]^2 - [Q(x)]^2 = x^2(x-1)(x-2) 이다.\n(나) |P(2) - Q(2)| < |P(1) - Q(1)|.\nP(3) + Q(3) = 24일 때, P(4)의 값을 구하시오.',
    선택지: '주관식',
    핵심풀이구조: '1) 좌변 합차공식 인수분해: [P(x)+Q(x)][P(x)-Q(x)]=x^2(x-1)(x-2)\n2) P, Q가 이차다항식이므로 P+Q, P-Q 모두 이차다항식\n3) 조건(나)에 의해 P(x)+Q(x)=kx(x-1), P(x)-Q(x)=(1/k)x(x-2)\n4) P(3)+Q(3)=6k=24에서 k=4\n5) 2P(4)=4(4)(3)+(1/4)(4)(2)=50, P(4)=25',
    유사문제_출제포인트: '우변의 인수 구성 변형(예: (x+1)^2(x-2)(x-3)), 최고차항 계수 조건 추가, 조건(나)의 부등호 방향 반전',
    오답이미지_링크: 'https://drive.google.com/file/d/13w4kOmF2OWk3b8_vp_CeO_lrVJMxHFwR/view?usp=drivesdk',
    난이도: '상',
    _savedOrder: 0,
  },
];

let records = [];
let rawBaseRecords = [];
let selectedRecordId = null;
let photoRotation = 0;
let drawerPhotoRotation = 0;
let toastTimer = null;
let activeConfidenceDrill = null;
let activeLuckyOnlyDrill = false;
let currentTab = 'dashboard';

function isDrawerOpen() {
  const drawer = document.getElementById('detailDrawer');
  return Boolean(drawer && !drawer.classList.contains('translate-x-full'));
}

function isModalOpen(id) {
  const modal = document.getElementById(id);
  return Boolean(modal && !modal.classList.contains('hidden'));
}

function buildHistoryState({ tab = currentTab, prevTab = null, drawerId = null, modal = null } = {}) {
  return { app: APP_HISTORY_ID, tab, prevTab, drawerId, modal };
}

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

function canonicalizeCause(raw) {
  const s = String(raw || '').trim();
  if (!s) return '미분류';
  if (s === '식세우기실패' || s === '모델링실패' || s === '풀이전략막힘' || s === '풀이중단') return '전략·식설계';
  if (s === '계산오류' || s === '연산실수') return '계산실수';
  if (s === '조건누락' || s === '조건누락·오독') return '조건오독';
  if (s === '개념·해법결손') return '개념결손';
  if (s === '검증·시간실수' || s === '검산누락' || s === '시간부족' || s === '시간부족·찍기') return '검증누락';
  return s;
}

function isLuckyCorrect(r) {
  return /풀이\s*오류/.test(String(r?.내답안 || ''));
}

function classifyMetacogState(r) {
  const cause = canonicalizeCause(r?.['오답원인_1차']);
  const isExecution = cause === '계산실수' || cause === '검증누락';
  if (isLuckyCorrect(r) || (r?.체감확신도 === '상' && !isExecution)) {
    return '안다고 착각';
  }
  if (isExecution) {
    return '알면서 흘린 실수';
  }
  return '풀다 막힘';
}

function getMetacogBadgeClass(state) {
  if (state === '안다고 착각') return 'bg-red-50 text-[#b91c1c] border-red-200';
  if (state === '알면서 흘린 실수') return 'bg-amber-50 text-amber-800 border-amber-200';
  return 'bg-slate-100 text-[#003764] border-slate-300';
}

function normalizeDifficulty(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const m = s.match(/^(최상|상|중|하)/);
  return m ? m[1] : s;
}

function formatMathHtml(str) {
  let safe = escapeHtml(str || '');
  // 1) 아래첨자(중괄호 우선) — 위첨자와 결합된 a_{n+1}^2가 깨지지 않도록 선처리
  safe = safe.replace(/([a-zA-Zα-ωΑ-Ω])_\{([^{}]+)\}/g, '$1<sub>$2</sub>');
  // 2) 단일 아래첨자 (snake_case 식별자 file_name 등은 건드리지 않음)
  safe = safe.replace(/(?<![a-zA-Z0-9])([a-zA-Zα-ωΑ-Ω])_([a-zA-Z0-9α-ωΑ-Ω])(?![a-zA-Z0-9_])/g, '$1<sub>$2</sub>');
  // 3) 중괄호 밑 + 중괄호 지수: {f(x)-1}^{2} vs {P(x)}^{2}
  safe = safe.replace(/\{([^{}]+)\}\^\{([^{}]+)\}/g, (_, base, exp) => {
    const keepBraces = /[+\-*/=\s]/.test(base);
    return keepBraces ? `{${base}}<sup>${exp}</sup>` : `${base}<sup>${exp}</sup>`;
  });
  // 4) 중괄호 밑 + 숫자/단일문자 지수: {f(x)-1}^2 -> {f(x)-1}<sup>2</sup>, {P(x)}^2 -> P(x)<sup>2</sup>
  safe = safe.replace(/\{([^{}]+)\}\^(-?\d+|[a-zA-Zα-ωΑ-Ω])(?![a-zA-Z0-9])/g, (_, base, exp) => {
    const keepBraces = /[+\-*/=\s]/.test(base);
    return keepBraces ? `{${base}}<sup>${exp}</sup>` : `${base}<sup>${exp}</sup>`;
  });
  // 5) 일반 밑(또는 </sub> 닫힘 뒤) + 중괄호 지수: x^{n+1}, a<sub>n</sub>^{2}
  safe = safe.replace(/([0-9a-zA-Zα-ωΑ-Ω\)\]]|<\/sub>)\^\{([^{}]+)\}/g, '$1<sup>$2</sup>');
  // 6) 일반 밑(또는 </sub> 닫힘 뒤) + 숫자/단일문자 지수: x^2, y^3, x^n
  safe = safe.replace(/([0-9a-zA-Zα-ωΑ-Ω\)\]]|<\/sub>)\^(-?\d+|[a-zA-Zα-ωΑ-Ω])/g, '$1<sup>$2</sup>');
  // 7) 줄바꿈 보존
  safe = safe.replace(/\r?\n/g, '<br>');
  return safe;
}

function makeRecordKey(r) {
  const problemSig = String(r.문제원문 || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .slice(0, 40);
  return `${(r.날짜 || '').trim()}|${(r['시험/교재명'] || '').trim()}|${(r.문항번호 || '').trim()}|${problemSig}`;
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
    if (dateVal === '날짜' || (!dateVal && !r.문제원문)) return;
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
    const obj = { id: `sheet-row-${idx}`, _savedOrder: idx };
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
  const unit = document.getElementById('filterUnit');
  const cause = document.getElementById('filterCause');
  const metacog = document.getElementById('filterMetacog');
  const diff = document.getElementById('filterDifficulty');
  const res = document.getElementById('filterResolve');
  if (search) search.value = '';
  if (unit) unit.value = 'ALL';
  if (cause) cause.value = 'ALL';
  if (metacog) metacog.value = 'ALL';
  if (diff) diff.value = 'ALL';
  if (res) res.value = 'ALL';
  activeConfidenceDrill = null;
  activeLuckyOnlyDrill = false;
}

function drillDownArchive({ unit, cause, metacog, difficulty, confidence, luckyOnly } = {}) {
  resetArchiveFilters();
  if (unit) {
    const sel = document.getElementById('filterUnit');
    if (sel) sel.value = unit;
  }
  if (cause) {
    const sel = document.getElementById('filterCause');
    if (sel) sel.value = cause;
  }
  if (metacog) {
    const sel = document.getElementById('filterMetacog');
    if (sel) sel.value = metacog;
  }
  if (difficulty) {
    const sel = document.getElementById('filterDifficulty');
    if (sel) sel.value = difficulty;
  }
  if (confidence) activeConfidenceDrill = confidence;
  if (luckyOnly) activeLuckyOnlyDrill = true;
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

function renderMetaZoneStrip(stateCounts, total) {
  const strip = document.getElementById('metaZoneStrip');
  if (!strip) return;
  const defs = [
    {
      key: '안다고 착각',
      title: '안다고 착각',
      sub: '자신 있었는데 틀림 · 답만 우연히 맞음',
      tip: '가장 위험한 구간 — 백지 재풀이로 논리 구멍 확인',
      cardCls: 'border-red-200 bg-red-50/60 hover:border-[#b91c1c]',
      titleCls: 'text-[#b91c1c]',
      dotCls: 'bg-[#b91c1c]',
    },
    {
      key: '알면서 흘린 실수',
      title: '알면서 흘린 실수',
      sub: '풀이 길은 맞는데 계산·검산 실수',
      tip: '가장 빨리 회수할 점수 — 약분·5초 역검산 루틴',
      cardCls: 'border-amber-200 bg-amber-50/60 hover:border-amber-500',
      titleCls: 'text-amber-900',
      dotCls: 'bg-amber-500',
    },
    {
      key: '풀다 막힘',
      title: '풀다 막힘',
      sub: '모르는 걸 정확히 아는 상태',
      tip: '건강한 학습 신호 — 개념·첫 줄 전략부터 차근차근 보강',
      cardCls: 'border-slate-300 bg-slate-50 hover:border-[#003764]',
      titleCls: 'text-[#003764]',
      dotCls: 'bg-[#003764]',
    },
  ];
  strip.innerHTML = '';
  defs.forEach((d) => {
    const count = stateCounts[d.key] || 0;
    const pct = total ? Math.round((count / total) * 100) : 0;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `w-full text-left rounded-md p-4 border transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#003764]/25 ${d.cardCls}`;
    btn.innerHTML = `
      <div class="flex items-center justify-between gap-2">
        <span class="inline-flex items-center gap-1.5 text-xs font-bold ${d.titleCls}">
          <span class="w-2 h-2 rounded-full ${d.dotCls}"></span>
          ${escapeHtml(d.title)}
        </span>
        <span class="text-sm font-extrabold tabular-nums ${d.titleCls}">${count}건 <span class="text-[11px] font-semibold opacity-80">(${pct}%)</span></span>
      </div>
      <p class="text-[11px] font-medium text-slate-700 mt-1.5">${escapeHtml(d.sub)}</p>
      <p class="text-[11px] text-slate-500 mt-1">${escapeHtml(d.tip)}</p>
    `;
    btn.addEventListener('click', () => drillDownArchive({ metacog: d.key }));
    strip.appendChild(btn);
  });
}

function renderMathCauseMatrix(list) {
  const el = document.getElementById('causeDistContainer');
  if (!el) return;
  if (list.length === 0) {
    el.innerHTML = '<p class="text-xs text-slate-400">집계할 데이터가 없습니다.</p>';
    return;
  }

  const buckets = {};
  list.forEach((r) => {
    const cause = canonicalizeCause(r['오답원인_1차']);
    if (!buckets[cause]) {
      buckets[cause] = { total: 0, 상: 0, 중: 0, 하: 0, lucky: 0 };
    }
    buckets[cause].total += 1;
    if (r.체감확신도 === '상') buckets[cause].상 += 1;
    else if (r.체감확신도 === '중') buckets[cause].중 += 1;
    else if (r.체감확신도 === '하') buckets[cause].하 += 1;
    if (isLuckyCorrect(r)) buckets[cause].lucky += 1;
  });

  const orderedCauses = [
    ...MATH_CAUSE_ORDER.filter((c) => buckets[c]),
    ...Object.keys(buckets).filter((c) => !MATH_CAUSE_ORDER.includes(c)),
  ];
  const totalAll = list.length || 1;
  el.innerHTML = '';

  orderedCauses.forEach((cause) => {
    const b = buckets[cause];
    const pct = Math.round((b.total / totalAll) * 100);
    const desc = MATH_CAUSE_META[cause]?.desc || '';
    const isExecution = cause === '계산실수' || cause === '검증누락';

    const row = document.createElement('div');
    row.className = 'p-2.5 -mx-2 rounded border border-transparent hover:border-slate-200 hover:bg-slate-50 transition space-y-1.5';

    const headBtn = document.createElement('button');
    headBtn.type = 'button';
    headBtn.className = 'w-full text-left space-y-1 focus:outline-none';
    headBtn.innerHTML = `
      <div class="flex justify-between items-baseline gap-2 text-xs">
        <span class="font-bold text-slate-900 hover:text-[#003764] transition">${escapeHtml(cause)}</span>
        <span class="text-slate-500 tabular-nums shrink-0">${b.total}건 (${pct}%)</span>
      </div>
      <div class="w-full h-2 bg-slate-100 rounded-sm overflow-hidden border border-slate-200">
        <div class="h-full bg-[#b91c1c]" style="width:${pct}%"></div>
      </div>
      ${desc ? `<p class="text-[11px] text-slate-500 leading-snug">${escapeHtml(desc)}</p>` : ''}
    `;
    headBtn.addEventListener('click', () => drillDownArchive({ cause }));
    row.appendChild(headBtn);

    const chipRow = document.createElement('div');
    chipRow.className = 'flex flex-wrap gap-1.5 pt-0.5';
    const addChip = (label, count, cls, onClick) => {
      if (!count) return;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `px-2 py-0.5 rounded text-[11px] font-semibold border transition tabular-nums ${cls}`;
      chip.textContent = `${label} ${count}`;
      chip.addEventListener('click', onClick);
      chipRow.appendChild(chip);
    };
    addChip(
      '확신 상',
      b.상,
      !isExecution
        ? 'bg-red-50 text-[#b91c1c] border-red-200 hover:bg-red-100'
        : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100',
      () => drillDownArchive({ cause, confidence: '상' })
    );
    addChip('확신 중', b.중, 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100', () =>
      drillDownArchive({ cause, confidence: '중' })
    );
    addChip('확신 하', b.하, 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100', () =>
      drillDownArchive({ cause, confidence: '하' })
    );
    addChip('위장정답', b.lucky, 'bg-red-600 text-white border-red-600 hover:bg-red-700', () =>
      drillDownArchive({ cause, luckyOnly: true })
    );
    if (chipRow.children.length > 0) row.appendChild(chipRow);

    el.appendChild(row);
  });
}

function renderDashboard() {
  const total = records.length;
  const doneCount = records.filter((r) => r.재풀이여부 === '완료').length;
  const rate = total ? Math.round((doneCount / total) * 100) : 0;

  const stateCounts = { '안다고 착각': 0, '알면서 흘린 실수': 0, '풀다 막힘': 0 };
  let highConfIllusion = 0;
  let luckyCount = 0;

  const unitMap = {};
  const causeMap = {};
  const diffMap = {};
  records.forEach((r) => {
    const u = r['단원/영역'] || '기타';
    const c = canonicalizeCause(r['오답원인_1차']);
    const d = normalizeDifficulty(r.난이도);
    const ms = classifyMetacogState(r);
    stateCounts[ms] = (stateCounts[ms] || 0) + 1;
    const isLucky = isLuckyCorrect(r);
    if (isLucky) luckyCount += 1;
    if (r.체감확신도 === '상' && c !== '계산실수' && c !== '검증누락' && !isLucky) highConfIllusion += 1;
    unitMap[u] = (unitMap[u] || 0) + 1;
    causeMap[c] = (causeMap[c] || 0) + 1;
    if (d) diffMap[d] = (diffMap[d] || 0) + 1;
  });

  const illusionCount = stateCounts['안다고 착각'];
  const illusionRate = total ? Math.round((illusionCount / total) * 100) : 0;

  const topUnitEntry = Object.entries(unitMap).sort((a, b) => b[1] - a[1])[0];
  document.getElementById('kpiTotal').textContent = String(total);
  document.getElementById('kpiResolvedRate').textContent = `${rate}%`;
  document.getElementById('kpiResolvedCount').textContent = `${doneCount} / ${total} 완료`;
  document.getElementById('kpiTopUnit').textContent = topUnitEntry ? topUnitEntry[0] : '-';
  document.getElementById('kpiTopUnitCount').textContent = topUnitEntry ? `${topUnitEntry[1]}건 누적` : '0건 누적';
  document.getElementById('kpiOverconfidence').textContent = `${illusionRate}%`;
  const subEl = document.getElementById('kpiOverconfidenceSub');
  if (subEl) {
    subEl.textContent =
      illusionCount > 0
        ? `확신 '상' 착각 ${highConfIllusion}건 · 답만 맞은 풀이오류 ${luckyCount}건`
        : '자신 있었는데 틀림 · 답만 우연히 맞음';
  }

  renderMetaZoneStrip(stateCounts, total);
  renderBars('unitDistContainer', unitMap, 'bg-[#003764]', {
    onSelect: (unit) => drillDownArchive({ unit }),
  });
  renderMathCauseMatrix(records);
  renderDifficultyStrip(diffMap);

  const topCauseEntry = Object.entries(causeMap).sort((a, b) => b[1] - a[1])[0];
  const diagEl = document.getElementById('diagnosisSummaryText');
  if (total === 0) {
    diagEl.textContent = '누적된 오답 데이터가 없습니다. 상단 시트 연동 버튼으로 데이터를 불러오세요.';
  } else {
    const sampleNote = total < 5 ? `(초기 표본 ${total}건 기준 잠정 진단) ` : '';
    const action = MATH_CAUSE_META[topCauseEntry[0]]?.action || '오답 세부메모를 확인하며 재풀이를 진행하세요.';
    const priorityNote =
      illusionCount > 0
        ? `1순위: '안다고 착각' ${illusionCount}건(위장정답 ${luckyCount}건 포함)을 먼저 백지 재풀이하세요. `
        : '';
    diagEl.textContent = `${sampleNote}${priorityNote}전체 ${total}건 중 가장 자주 무너진 과정은 '${topCauseEntry[0]}'(${topCauseEntry[1]}건)입니다. 핵심 처방: ${action}`;
  }
}

function populateFilters() {
  const unitSet = new Set();
  const causeSet = new Set();
  const diffSet = new Set();
  records.forEach((r) => {
    if (r['단원/영역']) unitSet.add(r['단원/영역']);
    const c = canonicalizeCause(r['오답원인_1차']);
    if (c) causeSet.add(c);
    const d = normalizeDifficulty(r.난이도);
    if (d) diffSet.add(d);
  });

  const unitSel = document.getElementById('filterUnit');
  const prevU = unitSel.value;
  unitSel.innerHTML =
    '<option value="ALL">전체 단원</option>' +
    Array.from(unitSet)
      .map((u) => `<option value="${escapeHtml(u)}">${escapeHtml(u)}</option>`)
      .join('');
  if (Array.from(unitSet).includes(prevU)) unitSel.value = prevU;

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
  const fu = document.getElementById('filterUnit').value;
  const fc = document.getElementById('filterCause').value;
  const fm = document.getElementById('filterMetacog')?.value || 'ALL';
  const fd = document.getElementById('filterDifficulty')?.value || 'ALL';
  const fr = document.getElementById('filterResolve').value;

  const filtered = sortRecordsBySavedDesc(
    records.filter((r) => {
      if (fu !== 'ALL' && (r['단원/영역'] || '') !== fu) return false;
      if (fc !== 'ALL' && canonicalizeCause(r['오답원인_1차']) !== fc) return false;
      if (fm !== 'ALL' && classifyMetacogState(r) !== fm) return false;
      if (fd !== 'ALL' && normalizeDifficulty(r.난이도) !== fd) return false;
      if (fr !== 'ALL' && (r.재풀이여부 || '미완료') !== fr) return false;
      if (activeConfidenceDrill && r.체감확신도 !== activeConfidenceDrill) return false;
      if (activeLuckyOnlyDrill && !isLuckyCorrect(r)) return false;
      if (q) {
        const hay = `${r.문제원문} ${r['핵심개념/공식']} ${r.오답원인_세부메모} ${r.문항번호} ${r['시험/교재명']} ${r['단원/영역']} ${r.난이도 || ''}`.toLowerCase();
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
    const cause = canonicalizeCause(r['오답원인_1차']);
    const diff = normalizeDifficulty(r.난이도);
    const metaState = classifyMetacogState(r);
    const lucky = isLuckyCorrect(r);
    const card = document.createElement('div');
    card.className = 'bg-white rounded-md p-5 border border-slate-300 hover:border-[#003764] cursor-pointer transition flex flex-col gap-3';
    card.innerHTML = `
      <div class="flex items-start justify-between gap-2">
        <div class="flex flex-wrap gap-1.5">
          <span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-800 border border-slate-300">${escapeHtml(r['단원/영역'] || '기타')}</span>
          <span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-red-50 text-[#b91c1c] border border-red-200">${escapeHtml(cause)}</span>
          <span class="px-2 py-0.5 rounded text-[11px] font-semibold border ${getMetacogBadgeClass(metaState)}">${escapeHtml(metaState)}</span>
          ${lucky ? '<span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-red-600 text-white border border-red-600">위장정답</span>' : ''}
          ${diff ? `<span class="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">난이도: ${escapeHtml(diff)}</span>` : ''}
        </div>
        <span class="px-2 py-0.5 rounded text-[11px] font-semibold shrink-0 border ${isDone ? 'bg-[#003764] text-white border-[#003764]' : 'bg-white text-slate-700 border-slate-300'}">${escapeHtml(r.재풀이여부 || '미완료')}</span>
      </div>
      <div>
        <p class="text-xs font-semibold text-slate-500">${escapeHtml(r.날짜)} · ${escapeHtml(r['시험/교재명'])} · ${escapeHtml(r.문항번호)}번</p>
        <p class="text-sm font-medium text-slate-900 mt-1 line-clamp-2">${formatMathHtml(r.문제원문 || '(문제 원문 없음)')}</p>
      </div>
      <p class="text-xs text-slate-600 line-clamp-2">${formatMathHtml(r.오답원인_세부메모 || '')}</p>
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
    .map(
      (r) =>
        `<option value="${escapeHtml(r.id)}">[${escapeHtml(r['단원/영역'])}] ${escapeHtml(r.문항번호)}번 - ${escapeHtml((r.문제원문 || '').slice(0, 35))}...</option>`
    )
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
  box.innerHTML = `<strong class="text-[#003764]">[${escapeHtml(r['단원/영역'])} · ${escapeHtml(r.문항번호)}번]</strong><br>${formatMathHtml(r.문제원문)}`;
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

function openDrawer(id, { pushHistory = true } = {}) {
  const r = records.find((item) => item.id === id);
  if (!r) return;
  const shouldPush = pushHistory && (!isDrawerOpen() || history.state?.drawerId !== id);
  selectedRecordId = id;
  drawerPhotoRotation = 0;
  switchDrawerTab('analysis');

  const cause = canonicalizeCause(r['오답원인_1차']);
  const diff = normalizeDifficulty(r.난이도);
  const metaState = classifyMetacogState(r);
  const lucky = isLuckyCorrect(r);

  document.getElementById('drawerMeta').textContent = `${r.날짜} · ${r['시험/교재명']} · ${r.문항번호}번`;
  document.getElementById('drawerUnitBadge').textContent = r['단원/영역'] || '기타';
  document.getElementById('drawerCauseBadge').textContent = cause;
  const metacogBadge = document.getElementById('drawerMetacogBadge');
  if (metacogBadge) {
    metacogBadge.textContent = metaState;
    metacogBadge.className = `px-2.5 py-1 rounded text-xs font-semibold border ${getMetacogBadgeClass(metaState)}`;
  }
  document.getElementById('drawerLuckyWarning')?.classList.toggle('hidden', !lucky);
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

  document.getElementById('drawerProblem').innerHTML = formatMathHtml(r.문제원문 || '-');
  document.getElementById('drawerPhotoProblemText').innerHTML = formatMathHtml(r.문제원문 || '-');
  document.getElementById('drawerChoices').innerHTML = r.선택지 ? `선택지: ${formatMathHtml(r.선택지)}` : '';
  document.getElementById('drawerMemo').innerHTML = formatMathHtml(r.오답원인_세부메모 || '-');
  document.getElementById('drawerConcept').innerHTML = formatMathHtml(r['핵심개념/공식'] || '-');
  document.getElementById('drawerStructure').innerHTML = formatMathHtml(r.핵심풀이구조 || '-');
  document.getElementById('drawerVariantPoint').innerHTML = formatMathHtml(r.유사문제_출제포인트 || '-');
  document.getElementById('drawerAnswer').innerHTML = formatMathHtml(r.정답 || '-');
  document.getElementById('drawerMyAnswer').innerHTML = formatMathHtml(r.내답안 || '-');

  const hasPhoto = Boolean(r.오답이미지_링크 && String(r.오답이미지_링크).trim());
  const photoBtn = document.getElementById('drawerOpenPhotoBtn');
  const photoTabBadge = document.getElementById('drawerPhotoTabBadge');
  const photoContent = document.getElementById('drawerPhotoContent');
  const photoEmpty = document.getElementById('drawerPhotoEmpty');
  const photoImg = document.getElementById('drawerPhotoImg');
  const photoDriveLink = document.getElementById('drawerPhotoDriveLink');

  photoBtn.classList.toggle('hidden', !hasPhoto);
  photoTabBadge.classList.toggle('hidden', !hasPhoto);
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

  if (shouldPush) {
    history.pushState(
      buildHistoryState({ tab: currentTab, prevTab: history.state?.prevTab || null, drawerId: id, modal: null }),
      ''
    );
  }
}

function closeDrawer({ fromPopstate = false } = {}) {
  if (!fromPopstate && history.state?.app === APP_HISTORY_ID && history.state?.drawerId && !history.state?.modal) {
    history.back();
    return;
  }
  document.getElementById('detailDrawerOverlay').classList.add('hidden');
  document.getElementById('detailDrawer').classList.add('translate-x-full');
}

function openSyncModal({ pushHistory = true } = {}) {
  document.getElementById('sheetUrlInput').value = localStorage.getItem(STORAGE_KEY_SHEET) || DEFAULT_SHEET_URL;
  const modal = document.getElementById('syncModal');
  if (!modal) return;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  if (pushHistory && history.state?.modal !== 'sync') {
    history.pushState(
      buildHistoryState({
        tab: currentTab,
        prevTab: history.state?.prevTab || null,
        drawerId: isDrawerOpen() ? selectedRecordId : null,
        modal: 'sync',
      }),
      ''
    );
  }
}

function closeSyncModal({ fromPopstate = false } = {}) {
  if (!fromPopstate && history.state?.app === APP_HISTORY_ID && history.state?.modal === 'sync') {
    history.back();
    return;
  }
  const modal = document.getElementById('syncModal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function closePhotoModal({ fromPopstate = false } = {}) {
  if (!fromPopstate && history.state?.app === APP_HISTORY_ID && history.state?.modal === 'photo') {
    history.back();
    return;
  }
  const modal = document.getElementById('photoModal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function openPhotoModal(r, { pushHistory = true } = {}) {
  if (!r || !r.오답이미지_링크) return;
  photoRotation = 0;
  const img = document.getElementById('photoModalImg');
  img.style.transform = 'rotate(0deg)';
  img.src = normalizeDriveImageUrl(r.오답이미지_링크);
  document.getElementById('photoModalTitle').textContent = `${r['시험/교재명']} · ${r.문항번호}번 원본 사진`;
  document.getElementById('photoDriveLink').href = r.오답이미지_링크;
  document.getElementById('photoModal').classList.remove('hidden');
  document.getElementById('photoModal').classList.add('flex');
  if (pushHistory && history.state?.modal !== 'photo') {
    history.pushState(
      buildHistoryState({
        tab: currentTab,
        prevTab: history.state?.prevTab || null,
        drawerId: isDrawerOpen() ? selectedRecordId : null,
        modal: 'photo',
      }),
      ''
    );
  }
}

function buildOfflineCoachText(mode, r) {
  const cause = canonicalizeCause(r['오답원인_1차']);
  const causeAction = MATH_CAUSE_META[cause]?.action || '첫 식 세우기 후 문제 조건을 다시 확인하세요.';
  const concept = r['핵심개념/공식'] || '-';
  const structure = r.핵심풀이구조 || '-';
  const memo = r.오답원인_세부메모 || '-';
  const map = {
    hint: `[단계별 힌트]\n1단계(핵심 개념): ${concept}\n2단계(조건 점검): 문제의 제약조건과 구하는 값을 먼저 표시하고 첫 관계식을 세우세요.\n3단계(풀이 전환점): ${structure}`,
    debug: `[내 풀이 디버깅]\n- 분류 원인: ${cause}\n- 결정적 오류: ${memo}\n- 개선 포인트 1가지: ${causeAction}`,
    textbook: `[교과서 정석 풀이]\n${structure}\n\n정답: ${r.정답 || '-'}`,
    pro: `[실전 풀이 점검]\n핵심 개념(${concept})을 먼저 적용해 불필요한 계산을 줄이고, 조건(차수·범위·대칭성·부호)을 빠르게 확인한 뒤 답을 확정하세요.`,
    compare: `[풀이 비교 및 트리거]\n'${r['단원/영역'] || '기타'}' 문항에서는 첫 줄 식을 세운 직후 다음 행동을 점검해야 합니다.\n이번 문항 핵심 처방(${cause}): ${causeAction}`,
    trap: `[출제 의도와 함정]\n출제 의도는 ${concept} 적용 능력입니다.\n가장 흔한 함정 지점: ${memo}`,
    prereq: `[선행 개념 역추적]\n- 필수 개념·공식: ${concept}`,
    quiz: `[역질문 (백지 검증)]\nQ1. 이 문제에서 가장 먼저 적용해야 하는 개념·조건은 무엇이며, 왜 그 방법을 선택했나요?\nQ2. 본인이 겪은 '${cause}' 실수를 막으려면 다음 풀이에서 어떤 체크 1가지를 실행할까요?`,
  };
  return map[mode] || '코칭 내용을 준비 중입니다.';
}

function switchTab(tabName, { pushHistory = true, replaceHistory = false } = {}) {
  const prevTab = currentTab;
  currentTab = tabName;

  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.add('hidden'));
  const target = document.getElementById(`tab-${tabName}`);
  if (target) target.classList.remove('hidden');

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.className = `nav-tab px-4 py-2.5 text-sm whitespace-nowrap transition border-b-2 ${active ? 'font-bold border-[#003764] text-[#003764]' : 'font-medium border-transparent text-slate-600 hover:text-slate-900'}`;
  });

  if (tabName !== prevTab) {
    const nextState = buildHistoryState({ tab: tabName, prevTab, drawerId: null, modal: null });
    if (replaceHistory) {
      history.replaceState(nextState, '');
    } else if (pushHistory) {
      history.pushState(nextState, '');
    }
  }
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
  document.getElementById('kpiIllusionCard')?.addEventListener('click', () => {
    drillDownArchive({ metacog: '안다고 착각' });
  });
  document.getElementById('goToArchiveBtn')?.addEventListener('click', () => {
    resetArchiveFilters();
    switchTab('archive');
    renderArchive();
  });
  document.getElementById('backToDashboardBtn')?.addEventListener('click', () => {
    if (
      history.state?.app === APP_HISTORY_ID &&
      history.state?.prevTab === 'dashboard' &&
      !history.state?.drawerId &&
      !history.state?.modal
    ) {
      history.back();
      return;
    }
    switchTab('dashboard');
  });
  document.getElementById('quickSyncBtn')?.addEventListener('click', () => pullFromSheet(true));

  document.getElementById('openSyncModalBtn')?.addEventListener('click', () => openSyncModal());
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
    a.download = '수학_오답_누적DB.csv';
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
          id: `paste-${now}-${i}`,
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

  ['searchInput', 'filterUnit', 'filterCause', 'filterMetacog', 'filterDifficulty', 'filterResolve'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', () => {
      activeConfidenceDrill = null;
      activeLuckyOnlyDrill = false;
      renderArchive();
    });
    document.getElementById(id)?.addEventListener('change', () => {
      activeConfidenceDrill = null;
      activeLuckyOnlyDrill = false;
      renderArchive();
    });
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
    openDrawer(r.id, { pushHistory: false });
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
    closeDrawer({ fromPopstate: true });
    switchTab('trainer', { replaceHistory: true });
    document.getElementById('trainerProblemSelect').value = selectedRecordId;
    updateTrainerPreview();
  });

  document.querySelectorAll('.ai-coach-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const r = records.find((item) => item.id === selectedRecordId);
      if (!r) return;
      const out = document.getElementById('aiCoachOutputBox');
      out.innerHTML = formatMathHtml(buildOfflineCoachText(btn.dataset.aiMode, r));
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
    prob.innerHTML = formatMathHtml(
      `${vType}\n기준 문항(${r.문항번호}번)의 핵심 구조 '${r['핵심개념/공식']}'를 반영해 아래 변형 포인트를 적용한 신규 문제를 풀어보세요.\n\n변형 포인트: ${r.유사문제_출제포인트 || '조건 및 숫자 변형'}\n원본 문제: ${r.문제원문}`
    );
    ans.innerHTML = formatMathHtml(`[정답 및 핵심 풀이]\n정답: ${r.정답}\n풀이 구조: ${r.핵심풀이구조}`);
    ans.classList.add('hidden');
  });
  document.getElementById('toggleTrainerAnswerBtn')?.addEventListener('click', () => {
    document.getElementById('trainerResultAnswer').classList.toggle('hidden');
  });

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (isModalOpen('photoModal')) {
      closePhotoModal();
    } else if (isModalOpen('syncModal')) {
      closeSyncModal();
    } else if (isDrawerOpen()) {
      closeDrawer();
    }
  });

  window.addEventListener('popstate', (e) => {
    const st = e.state;
    if (!st || st.app !== APP_HISTORY_ID) {
      closePhotoModal({ fromPopstate: true });
      closeSyncModal({ fromPopstate: true });
      closeDrawer({ fromPopstate: true });
      return;
    }

    if (st.modal !== 'photo') closePhotoModal({ fromPopstate: true });
    if (st.modal !== 'sync') closeSyncModal({ fromPopstate: true });

    if (st.tab && st.tab !== currentTab) {
      switchTab(st.tab, { pushHistory: false });
    }

    if (st.drawerId && records.some((item) => item.id === st.drawerId)) {
      openDrawer(st.drawerId, { pushHistory: false });
    } else {
      closeDrawer({ fromPopstate: true });
    }

    if (st.modal === 'sync') {
      openSyncModal({ pushHistory: false });
    } else if (st.modal === 'photo' && st.drawerId) {
      const target = records.find((item) => item.id === st.drawerId);
      if (target) openPhotoModal(target, { pushHistory: false });
    }
  });
}

window.addEventListener('DOMContentLoaded', async () => {
  await requireGoogleAuth({
    theme: 'light',
    appTitle: '수학 오답 메타인지 분석 시스템',
    appSubtitle: 'Google 계정으로 로그인하여 수학 오답 누적 기록부를 확인하고 관리합니다.',
  });

  loadLocal();
  bindEvents();
  renderAll();
  history.replaceState(buildHistoryState({ tab: 'dashboard' }), '');
  pullFromSheet(false);
});
