import {
  DEFAULT_DATA,
  DEFAULT_PIN,
  REMOVED_SEED_DOC_IDS,
  SEED_DOC_IDS,
  STORAGE_KEY,
} from './defaultData.js';
import { DATE_KEY_RE, PAYOUTS_LOG_KEY, RESET_DATE_LOG_KEY } from './routines.js';
import { formatDate } from './utils.js';

function mergeSeedDocs(targetState) {
  let changed = false;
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
  return changed;
}

function mergeSeedBookmarks(targetState) {
  let changed = false;
  const existingIds = new Set((targetState.bookmarks || []).map((b) => b.id));
  const existingUrls = new Set((targetState.bookmarks || []).map((b) => b.url));

  for (const seedBookmark of DEFAULT_DATA.bookmarks) {
    if (seedBookmark.id === 'b_notebook') {
      const existingNb = (targetState.bookmarks || []).find(
        (b) => b.id === 'b_notebook' || b.url === seedBookmark.url
      );
      if (existingNb) {
        existingNb.title = seedBookmark.title;
        existingNb.desc = seedBookmark.desc;
        continue;
      }
    }
    if (!existingIds.has(seedBookmark.id) && !existingUrls.has(seedBookmark.url)) {
      targetState.bookmarks.unshift(structuredClone(seedBookmark));
      changed = true;
    }
  }
  return changed;
}

function mergeSeedDdays(targetState) {
  let changed = false;
  const existingIds = new Set((targetState.ddays || []).map((d) => d.id));
  for (const seedDday of DEFAULT_DATA.ddays) {
    if (!existingIds.has(seedDday.id)) {
      targetState.ddays.push(structuredClone(seedDday));
      changed = true;
    }
  }
  return changed;
}

function mergeSeedEvents(targetState) {
  let changed = false;
  const existingIds = new Set((targetState.events || []).map((e) => e.id));
  const existingKeys = new Set((targetState.events || []).map((e) => `${e.date}::${e.title}`));

  for (const seedEvent of DEFAULT_DATA.events) {
    const key = `${seedEvent.date}::${seedEvent.title}`;
    if (!existingIds.has(seedEvent.id) && !existingKeys.has(key)) {
      targetState.events.push(structuredClone(seedEvent));
      changed = true;
    }
  }
  return changed;
}

function mergeDefaultSeedItems(targetState) {
  const docsChanged = mergeSeedDocs(targetState);
  const bookmarksChanged = mergeSeedBookmarks(targetState);
  const ddaysChanged = mergeSeedDdays(targetState);
  const eventsChanged = mergeSeedEvents(targetState);
  return docsChanged || bookmarksChanged || ddaysChanged || eventsChanged;
}

function loadPersistedState() {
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

export function extractSyncPayload(state) {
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
      pin: state.settings.pin || DEFAULT_PIN,
    },
  };
}

let statusHook = null;
export function registerSyncStatusHook(fn) {
  statusHook = fn;
}

export function setSyncStatus(label) {
  const el = document.getElementById('syncStatusText');
  if (el) el.textContent = label;
  if (typeof statusHook === 'function') statusHook(label);
}

export function createBoardStore({ boardSync = null } = {}) {
  const todayStr = formatDate(new Date());

  const store = {
    hasCloudSync: Boolean(boardSync),
    state: loadPersistedState(),
    ui: {
      currentCategory: 'all',
      searchQuery: '',
      docSearchQuery: '',
      ddayExpanded: false,
      docsExpanded: false,
      calDate: new Date(),
      selectedDateStr: todayStr,
      routineDateStr: todayStr,
      docContentCache: {},
    },

    saveState(pushRemote = true) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store.state));
      if (!pushRemote) return;
      if (boardSync) {
        boardSync.save(extractSyncPayload(store.state));
      } else if (store.state.settings.syncUrl) {
        store.pushToRemote();
      }
    },

    applyRemoteData(remote, { onUpdated, onPreload, pushIfSeeded = true } = {}) {
      if (!remote || typeof remote !== 'object') return;
      store.state.ddays = remote.ddays || store.state.ddays;
      store.state.docs = remote.docs || store.state.docs;
      store.state.bookmarks = remote.bookmarks || store.state.bookmarks;
      store.state.events = remote.events || store.state.events;
      store.state.memos = remote.memos || store.state.memos;
      store.state.routines = Array.isArray(remote.routines) ? remote.routines : store.state.routines;
      store.state.routineLogs = remote.routineLogs || store.state.routineLogs;
      if (remote.lockSettings) {
        store.state.settings.lockEnabled = Boolean(remote.lockSettings.lockEnabled);
        if (remote.lockSettings.pin) store.state.settings.pin = remote.lockSettings.pin;
      }

      const addedSeeds = mergeDefaultSeedItems(store.state);
      store.saveState(pushIfSeeded && addedSeeds);
      if (onUpdated) onUpdated();
      if (onPreload) onPreload();
    },

    async importFromLegacySheets(syncUrl, hooks = {}) {
      if (!boardSync) {
        await store.pullFromRemote(false, hooks);
        return;
      }
      const remote = await boardSync.importFromSheets(syncUrl);
      store.applyRemoteData(remote, { ...hooks, pushIfSeeded: false });
      store.saveState(true);
    },

    resetToDefault() {
      store.state = structuredClone(DEFAULT_DATA);
      store.saveState(true);
    },

    deleteItem(key, id) {
      store.state[key] = store.state[key].filter((item) => item.id !== id);
      store.saveState(true);
    },

    toggleRoutine(name) {
      if (!store.state.routineLogs) store.state.routineLogs = {};
      if (!store.state.routineLogs[store.ui.routineDateStr]) {
        store.state.routineLogs[store.ui.routineDateStr] = {};
      }
      const dayLogs = store.state.routineLogs[store.ui.routineDateStr];
      if (dayLogs[name]) {
        delete dayLogs[name];
        if (Object.keys(dayLogs).length === 0) {
          delete store.state.routineLogs[store.ui.routineDateStr];
        }
      } else {
        dayLogs[name] = true;
      }
      store.saveState(true);
    },

    addRoutinePayout({ date, amount, memo } = {}) {
      const numericAmount = Math.round(Number(amount));
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) return false;
      if (!store.state.routineLogs) store.state.routineLogs = {};
      if (!Array.isArray(store.state.routineLogs[PAYOUTS_LOG_KEY])) {
        store.state.routineLogs[PAYOUTS_LOG_KEY] = [];
      }
      store.state.routineLogs[PAYOUTS_LOG_KEY].push({
        id: `p_${Date.now()}`,
        date: String(date || formatDate(new Date())).trim(),
        amount: numericAmount,
        memo: String(memo || '').trim(),
      });
      store.saveState(true);
      return true;
    },

    deleteRoutinePayout(id) {
      if (!store.state.routineLogs || !Array.isArray(store.state.routineLogs[PAYOUTS_LOG_KEY])) {
        return;
      }
      store.state.routineLogs[PAYOUTS_LOG_KEY] = store.state.routineLogs[PAYOUTS_LOG_KEY].filter(
        (entry) => String(entry?.id || '') !== String(id || '')
      );
      store.saveState(true);
    },

    resetRoutinePoints(resetDateStr) {
      const candidate = String(resetDateStr || '').trim();
      const targetDate = DATE_KEY_RE.test(candidate) ? candidate : formatDate(new Date());
      if (!store.state.routineLogs || typeof store.state.routineLogs !== 'object') {
        store.state.routineLogs = {};
      }
      store.state.routineLogs[RESET_DATE_LOG_KEY] = targetDate;
      for (const key of Object.keys(store.state.routineLogs)) {
        if (DATE_KEY_RE.test(key) && key >= targetDate) {
          delete store.state.routineLogs[key];
        }
      }
      store.state.routineLogs[PAYOUTS_LOG_KEY] = [];
      store.saveState(true);
      return targetDate;
    },

    async pushToRemote() {
      const url = store.state.settings.syncUrl;
      if (!url) return;
      setSyncStatus('저장 중...');
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ data: extractSyncPayload(store.state) }),
        });
        const json = await res.json();
        if (!json.ok) throw new Error(json.error || 'Push failed');
        setSyncStatus('동기화됨');
      } catch (err) {
        console.error('Sync push error:', err);
        setSyncStatus('저장 실패');
      }
    },

    async pullFromRemote(silent = false, { onUpdated, onPreload } = {}) {
      const url = store.state.settings.syncUrl;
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
          store.applyRemoteData(json.data, { onUpdated, onPreload, pushIfSeeded: true });
        } else {
          await store.pushToRemote();
        }
        setSyncStatus('동기화됨');
      } catch (err) {
        console.error('Sync pull error:', err);
        setSyncStatus('연결 오류');
        if (!silent) {
          alert('Google Sheets 동기화에 실패했습니다. URL과 배포 권한(모든 사용자)을 확인해 주세요.');
        }
      }
    },

    async preloadDocContents(onLoaded) {
      const targets = (store.state.docs || []).filter(
        (doc) => doc.localPath && !(doc.id in store.ui.docContentCache)
      );
      if (targets.length === 0) return;

      await Promise.all(
        targets.map(async (doc) => {
          try {
            const res = await fetch(doc.localPath);
            if (!res.ok) return;
            store.ui.docContentCache[doc.id] = await res.text();
          } catch {
            // Ignore fetch errors in offline/file:// environments
          }
        })
      );

      if (onLoaded && (store.ui.searchQuery || store.ui.docSearchQuery)) {
        onLoaded();
      }
    },
  };

  return store;
}
