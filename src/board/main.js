import { UNLOCK_SESSION_KEY } from './defaultData.js';
import {
  openAddBookmarkModal,
  openAddDdayModal,
  openAddDocModal,
  openBuiltinSummary,
  openDocPreview,
  openEventModal,
  openMemoModal,
  openSettingsModal,
  submitSettingsForm,
} from './modals.js';
import {
  renderAll,
  renderCalendar,
  renderDocs,
  renderRoutines,
  renderSelectedEvents,
  renderTodayHeader,
} from './renderers.js';
import { createBoardStore, setSyncStatus } from './store.js';
import { shiftDateString } from './utils.js';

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

function bindNavigationAndModals(store) {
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
  document.getElementById('addMemoBtn').addEventListener('click', () => openMemoModal({ store, onSaved: saveAndRender }));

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

document.addEventListener('DOMContentLoaded', () => {
  const store = createBoardStore();

  renderTodayHeader();
  initLockScreen(store);
  bindSearchAndFilterEvents(store);
  bindNavigationAndModals(store);
  bindDelegatedBoardActions(store);

  renderAll(store);
  store.preloadDocContents(() => renderDocs(store));

  const syncHooks = {
    onUpdated: () => {
      applyLockScreen(store);
      renderAll(store);
    },
    onPreload: () => store.preloadDocContents(() => renderDocs(store)),
  };

  if (store.state.settings.syncUrl) {
    store.pullFromRemote(true, syncHooks);
  } else {
    setSyncStatus('로컬');
  }

  window.addEventListener('focus', () => {
    if (store.state.settings.syncUrl) {
      store.pullFromRemote(true, syncHooks);
    }
  });
});
