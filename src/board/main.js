import { UNLOCK_SESSION_KEY } from './defaultData.js';
import {
  openAddBookmarkModal,
  openAddDdayModal,
  openAddDocModal,
  openBuiltinSummary,
  openDocPreview,
  openEventModal,
  openMemoModal,
  openRoutineLedgerModal,
  openSettingsModal,
  submitSettingsForm,
  updateRoutineResetStatus,
} from './modals.js';
import {
  renderAll,
  renderCalendar,
  renderDocs,
  renderRoutines,
  renderSelectedEvents,
  renderTodayHeader,
} from './renderers.js';
import {
  createBoardStore,
  extractSyncPayload,
  registerSyncStatusHook,
  setSyncStatus,
} from './store.js';
import { formatDate, shiftDateString } from './utils.js';
import { mountAccountBar, requireGoogleAuth } from '../firebase/authGate.js';
import { createBoardSync } from '../firebase/boardSync.js';

function applyLockScreen(store) {
  const lockScreen = document.getElementById('lockScreen');
  if (!lockScreen) return;
  const shouldLock =
    store.state.settings.lockEnabled && sessionStorage.getItem(UNLOCK_SESSION_KEY) !== 'true';
  lockScreen.classList.toggle('hidden', !shouldLock);
}

function initLockScreen(store) {
  applyLockScreen(store);

  document.getElementById('unlockForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const pinInput = document.getElementById('pinInput');
    const pinError = document.getElementById('pinError');
    if (pinInput.value === store.state.settings.pin) {
      sessionStorage.setItem(UNLOCK_SESSION_KEY, 'true');
      document.getElementById('lockScreen').classList.add('hidden');
      pinError.classList.add('hidden');
      pinInput.value = '';
    } else {
      pinError.classList.remove('hidden');
    }
  });
}

function bindSearchAndFilterEvents(store) {
  document.getElementById('globalSearch').addEventListener('input', (e) => {
    store.ui.searchQuery = e.target.value.trim().toLowerCase();
    renderAll(store);
  });

  const docSearchInput = document.getElementById('docSearch');
  const docSearchClearBtn = document.getElementById('docSearchClear');
  if (docSearchInput) {
    docSearchInput.addEventListener('input', (e) => {
      store.ui.docSearchQuery = e.target.value.trim().toLowerCase();
      if (docSearchClearBtn) {
        docSearchClearBtn.classList.toggle('hidden', !store.ui.docSearchQuery);
      }
      renderDocs(store);
    });
  }
  if (docSearchClearBtn && docSearchInput) {
    docSearchClearBtn.addEventListener('click', () => {
      docSearchInput.value = '';
      store.ui.docSearchQuery = '';
      docSearchClearBtn.classList.add('hidden');
      renderDocs(store);
      docSearchInput.focus();
    });
  }

  document.getElementById('docCategoryTabs').addEventListener('click', (e) => {
    if (!e.target.classList.contains('tab')) return;
    document.querySelectorAll('#docCategoryTabs .tab').forEach((t) => t.classList.remove('active'));
    e.target.classList.add('active');
    store.ui.currentCategory = e.target.dataset.cat;
    store.ui.docsExpanded = false;
    renderDocs(store);
  });
}

function bindNavigationAndModals(store, { defaultAuthor = '' } = {}) {
  const saveAndRender = () => {
    store.saveState(true);
    renderAll(store);
  };

  document.getElementById('prevMonthBtn').addEventListener('click', () => {
    store.ui.calDate.setMonth(store.ui.calDate.getMonth() - 1);
    renderCalendar(store);
  });
  document.getElementById('nextMonthBtn').addEventListener('click', () => {
    store.ui.calDate.setMonth(store.ui.calDate.getMonth() + 1);
    renderCalendar(store);
  });

  document.getElementById('prevRoutineDateBtn').addEventListener('click', () => {
    store.ui.routineDateStr = shiftDateString(store.ui.routineDateStr, -1);
    renderRoutines(store);
  });
  document.getElementById('nextRoutineDateBtn').addEventListener('click', () => {
    store.ui.routineDateStr = shiftDateString(store.ui.routineDateStr, 1);
    renderRoutines(store);
  });

  document.getElementById('addDdayBtn').addEventListener('click', () => openAddDdayModal(store, saveAndRender));
  document.getElementById('addDocBtn').addEventListener('click', () => openAddDocModal(store, saveAndRender));
  document.getElementById('addBookmarkBtn').addEventListener('click', () => openAddBookmarkModal(store, saveAndRender));
  document.getElementById('addEventBtn').addEventListener('click', () => openEventModal({ store, onSaved: saveAndRender }));
  document.getElementById('addMemoBtn').addEventListener('click', () =>
    openMemoModal({ store, onSaved: saveAndRender, defaultAuthor })
  );

  const importSheetsBtn = document.getElementById('importSheetsBtn');
  if (importSheetsBtn) {
    importSheetsBtn.addEventListener('click', async () => {
      const url = document.getElementById('syncUrlInput')?.value.trim();
      if (!url) {
        alert('Google Sheets 웹 앱 URL을 먼저 입력해 주세요.');
        return;
      }
      if (!confirm('기존 Google Sheets의 공유 보드 데이터를 가져와 현재 클라우드 보드에 덮어쓸까요?')) {
        return;
      }
      importSheetsBtn.disabled = true;
      importSheetsBtn.textContent = '가져오는 중...';
      try {
        await store.importFromLegacySheets(url, {
          onUpdated: () => {
            applyLockScreen(store);
            renderAll(store);
          },
          onPreload: () => store.preloadDocContents(() => renderDocs(store)),
        });
        alert('Google Sheets 데이터를 가져와 클라우드에 저장했습니다.');
      } catch (err) {
        console.error('Sheets import error:', err);
        alert(`Google Sheets 데이터를 가져오지 못했습니다. (${err?.message || '연결 오류'})`);
      } finally {
        importSheetsBtn.disabled = false;
        importSheetsBtn.textContent = '기존 Sheets에서 데이터 가져오기';
      }
    });
  }

  document.getElementById('settingsBtn').addEventListener('click', () => openSettingsModal(store));
  document.getElementById('settingsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    submitSettingsForm(store, {
      onApplyLock: () => applyLockScreen(store),
      onRenderAll: () => renderAll(store),
      onPullRemote: (silent) =>
        store.pullFromRemote(silent, {
          onUpdated: () => {
            applyLockScreen(store);
            renderAll(store);
          },
          onPreload: () => store.preloadDocContents(() => renderDocs(store)),
        }),
    });
  });

  const resetRoutineBtn = document.getElementById('resetRoutinePointsBtn');
  if (resetRoutineBtn) {
    resetRoutineBtn.addEventListener('click', () => {
      const targetDate = document.getElementById('routineResetDateInput')?.value || formatDate(new Date());
      if (
        !confirm(
          `${targetDate} 기준으로 데일리 루틴 누적을 0으로 리셋할까요?\n기준일 이전 기록은 제외되고, ${targetDate}부터 새로 누적됩니다.`
        )
      ) {
        return;
      }
      const appliedDate = store.resetRoutinePoints(targetDate);
      store.ui.routineDateStr = appliedDate;
      updateRoutineResetStatus(store);
      renderAll(store);
      alert(`${appliedDate} 기준으로 데일리 루틴 누적이 0으로 리셋되었습니다.`);
    });
  }

  document.getElementById('resetDefaultBtn').addEventListener('click', () => {
    if (!confirm('모든 추가/수정 내역을 초기 기본 데이터로 되돌릴까요?')) return;
    store.resetToDefault();
    renderAll(store);
    document.getElementById('settingsModal').classList.add('hidden');
  });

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

function bindDelegatedBoardActions(store) {
  const saveAndRender = () => {
    store.saveState(true);
    renderAll(store);
  };

  const actionHandlers = {
    'toggle-routine': (el) => {
      store.toggleRoutine(el.dataset.name);
      renderRoutines(store);
    },
    'open-routine-ledger': () => {
      openRoutineLedgerModal(store, {
        onChanged: () => renderRoutines(store),
        onJumpDate: (dateStr) => {
          store.ui.routineDateStr = dateStr;
          renderRoutines(store);
        },
      });
    },
    'delete-item': (el) => {
      if (!confirm('이 항목을 삭제할까요?')) return;
      store.deleteItem(el.dataset.key, el.dataset.id);
      renderAll(store);
    },
    'toggle-dday-accordion': () => {
      store.ui.ddayExpanded = !store.ui.ddayExpanded;
      renderAll(store);
    },
    'toggle-docs-accordion': () => {
      store.ui.docsExpanded = !store.ui.docsExpanded;
      renderDocs(store);
    },
    'open-builtin-summary': () => {
      openBuiltinSummary(store.state);
    },
    'open-doc-preview': (el) => {
      const doc = store.state.docs.find((d) => d.id === el.dataset.id);
      openDocPreview(doc);
    },
    'select-date': (el) => {
      store.ui.selectedDateStr = el.dataset.date;
      renderCalendar(store);
      renderSelectedEvents(store);
    },
    'edit-event': (el) => {
      const event = store.state.events.find((item) => item.id === el.dataset.id);
      if (event) openEventModal({ store, event, onSaved: saveAndRender });
    },
    'edit-memo': (el) => {
      const memo = store.state.memos.find((item) => item.id === el.dataset.id);
      if (memo) openMemoModal({ store, memo, onSaved: saveAndRender });
    },
  };

  document.querySelector('main.container').addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-action]');
    if (!trigger) return;
    const handler = actionHandlers[trigger.dataset.action];
    if (handler) handler(trigger);
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  const authSession = await requireGoogleAuth({
    theme: 'light',
    appTitle: '윤하네 공유 보드',
    appSubtitle: '가족 공유 보드를 열람하고 함께 편집하려면 Google 계정으로 로그인하세요.',
  });

  let store;
  let boardSync = null;
  let accountBar = { setSyncStatus: () => {} };

  if (!authSession.isSelftest && authSession.services) {
    boardSync = createBoardSync({
      services: authSession.services,
      user: authSession.user,
      onRemoteData: (remote) => {
        store.applyRemoteData(remote, {
          onUpdated: () => {
            applyLockScreen(store);
            renderAll(store);
          },
          onPreload: () => store.preloadDocContents(() => renderDocs(store)),
          pushIfSeeded: true,
        });
      },
      onStatusChange: (status) => {
        accountBar.setSyncStatus(status);
      },
    });
  }

  store = createBoardStore({ boardSync });

  if (!authSession.isSelftest && authSession.user) {
    accountBar = mountAccountBar('#accountSettingsSlot', {
      user: authSession.user,
      onBeforeSignOut: async () => {
        if (boardSync) {
          await boardSync.flush();
          boardSync.stop();
        }
      },
      signOut: authSession.signOut,
    });
    registerSyncStatusHook((label) => {
      if (label === '로컬') accountBar.setSyncStatus('offline');
    });
  }

  renderTodayHeader();
  initLockScreen(store);
  bindSearchAndFilterEvents(store);
  bindNavigationAndModals(store, { defaultAuthor: authSession.user?.displayName || '' });
  bindDelegatedBoardActions(store);

  renderAll(store);
  store.preloadDocContents(() => renderDocs(store));

  if (boardSync) {
    boardSync.start(extractSyncPayload(store.state), store.state.settings.syncUrl);
  } else if (store.state.settings.syncUrl) {
    const syncHooks = {
      onUpdated: () => {
        applyLockScreen(store);
        renderAll(store);
      },
      onPreload: () => store.preloadDocContents(() => renderDocs(store)),
    };
    store.pullFromRemote(true, syncHooks);
  } else {
    setSyncStatus('로컬');
  }
});
