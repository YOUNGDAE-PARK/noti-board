import { DEFAULT_VISIBLE_COUNT, UPCOMING_EVENT_WINDOW_DAYS } from './defaultData.js';
import {
  computeRoutineStats,
  formatWon,
} from './routines.js';
import {
  ICONS,
  escapeHtml,
  extractSearchSnippet,
  formatDate,
  getDayDiffFromToday,
  renderAccordion,
} from './utils.js';

export function renderTodayHeader() {
  const now = new Date();
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  document.getElementById('todayText').textContent =
    `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일 (${days[now.getDay()]})`;
}

export function renderRoutines(store) {
  const container = document.getElementById('routineList');
  const dateLabel = document.getElementById('routineDateLabel');
  const summaryEl = document.getElementById('routineSummary');
  if (!container) return;

  const { routineDateStr } = store.ui;
  const todayStr = formatDate(new Date());
  dateLabel.textContent = routineDateStr === todayStr ? `오늘 (${routineDateStr.slice(5)})` : routineDateStr;

  const routines = store.state.routines || [];
  const dayLogs = (store.state.routineLogs && store.state.routineLogs[routineDateStr]) || {};
  const stats = computeRoutineStats(store.state.routineLogs, routines, routineDateStr);
  const doneCount = stats.activeDateCount;
  const allDone = routines.length > 0 && doneCount === routines.length;

  summaryEl.textContent = `${doneCount} / ${routines.length} 완료`;
  summaryEl.classList.toggle('all-done', allDone);

  const progressBar = document.getElementById('routineProgressBar');
  if (progressBar) {
    const ratio = routines.length > 0 ? doneCount / routines.length : 0;
    progressBar.style.transform = `scaleX(${ratio.toFixed(3)})`;
    progressBar.classList.toggle('all-done', allDone);
  }

  const pointsBar = document.getElementById('routinePointsBar');
  if (pointsBar) {
    const balanceHtml = stats.paidPoints > 0
      ? ` · 잔여 <strong class="routine-points-accent">${formatWon(stats.remainingPoints)}</strong>`
      : '';
    pointsBar.innerHTML = `
      <div class="routine-points-info">
        <div class="routine-points-main">
          <span>총 누적 <strong>${stats.totalCount}개</strong> · <strong class="routine-points-amount">${formatWon(stats.totalPoints)}</strong>${balanceHtml}</span>
          <span class="routine-points-goal">10,000원이 되면 아빠에게 용돈을 받을 수 있어요</span>
        </div>
      </div>
      <button type="button" class="btn btn-sm btn-outline" data-action="open-routine-ledger">누적 관리</button>
    `;
  }

  container.style.setProperty('--routine-cols', String(Math.min(Math.max(routines.length, 1), 3)));

  if (routines.length === 0) {
    container.innerHTML = '<div class="empty-state">설정에서 루틴 항목을 추가해 주세요</div>';
    return;
  }

  container.innerHTML = routines
    .map((name) => {
      const checked = Boolean(dayLogs[name]);
      const itemCount = stats.byItem[name]?.count || 0;
      const countHtml = itemCount > 0 ? `<span class="routine-item-count">${itemCount}회</span>` : '';
      return `
        <button
          type="button"
          class="routine-item ${checked ? 'checked' : ''}"
          data-action="toggle-routine"
          data-name="${escapeHtml(name)}"
        >
          <span class="routine-check-box" aria-hidden="true">${checked ? ICONS.check : ''}</span>
          <span class="routine-item-name">${escapeHtml(name)}</span>
          ${countHtml}
        </button>
      `;
    })
    .join('');
}

function renderDdayCard(item) {
  const { diff } = item;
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
    ? `<button type="button" class="card-delete-btn" data-action="delete-item" data-key="ddays" data-id="${escapeHtml(item.id)}" title="삭제" aria-label="삭제">${ICONS.close}</button>`
    : '';
  const sourceTag = item.source === 'events' ? '<span class="dday-source-tag">달력</span>' : '';

  return `
    <div class="dday-card">
      <div class="dday-badge ${badgeClass}">${badgeText}</div>
      <div class="dday-main">
        <div class="dday-title">${escapeHtml(item.title)}</div>
        <div class="dday-meta">
          ${sourceTag}
          <span class="dday-date">${escapeHtml(item.date)}</span>
        </div>
      </div>
      ${deleteBtn}
    </div>
  `;
}

export function renderDdays(store) {
  const container = document.getElementById('ddayList');
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const manualItems = store.state.ddays.map((item) => ({
    ...item,
    diff: getDayDiffFromToday(item.date, today),
    source: 'ddays',
  }));
  const seenKeys = new Set(manualItems.map((item) => `${item.date}__${item.title}`));

  const upcomingEvents = (store.state.events || [])
    .map((ev) => ({
      ...ev,
      diff: getDayDiffFromToday(ev.date, today),
      source: 'events',
    }))
    .filter(
      (ev) =>
        ev.diff >= 0 &&
        ev.diff <= UPCOMING_EVENT_WINDOW_DAYS &&
        !seenKeys.has(`${ev.date}__${ev.title}`)
    );

  const { searchQuery, ddayExpanded } = store.ui;
  const items = [...manualItems, ...upcomingEvents]
    .filter((item) => !searchQuery || item.title.toLowerCase().includes(searchQuery))
    .sort((a, b) => a.diff - b.diff);

  if (items.length === 0) {
    container.innerHTML = '<div class="empty-state">표시할 D-Day가 없습니다</div>';
    return;
  }

  const visibleItems = items.slice(0, DEFAULT_VISIBLE_COUNT);
  const hiddenItems = items.slice(DEFAULT_VISIBLE_COUNT);

  let html = visibleItems.map(renderDdayCard).join('');
  if (hiddenItems.length > 0) {
    html += renderAccordion({
      containerClass: 'dday-accordion',
      panelId: 'ddayAccordionPanel',
      expanded: ddayExpanded,
      hiddenHtml: hiddenItems.map(renderDdayCard).join(''),
      toggleLabel: ddayExpanded ? `접기 (${hiddenItems.length}개)` : `나머지 ${hiddenItems.length}개 더보기`,
      action: 'toggle-dday-accordion',
    });
  }

  container.innerHTML = html;
}

function renderDocItem(doc, effectiveQuery, docContentCache) {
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
        ${doc.isBuiltinSummary ? '<button type="button" class="btn btn-sm btn-outline" data-action="open-builtin-summary">핵심 요약</button>' : ''}
        <button type="button" class="btn btn-sm btn-outline" data-action="open-doc-preview" data-id="${escapeHtml(doc.id)}">미리보기</button>
        <a class="btn btn-sm btn-outline" href="${escapeHtml(doc.url)}" target="_blank" rel="noopener noreferrer"><span>열기</span>${ICONS.external}</a>
        <button type="button" class="btn btn-icon-sm" data-action="delete-item" data-key="docs" data-id="${escapeHtml(doc.id)}" title="삭제" aria-label="삭제">${ICONS.close}</button>
      </div>
    </div>
  `;
}

export function renderDocs(store) {
  const container = document.getElementById('docList');
  const { currentCategory, docSearchQuery, searchQuery, docsExpanded, docContentCache } = store.ui;
  const effectiveQuery = docSearchQuery || searchQuery;

  const items = store.state.docs.filter((doc) => {
    const matchCat = currentCategory === 'all' || doc.category === currentCategory;
    if (!matchCat) return false;
    if (!effectiveQuery) return true;

    const bodyText = (docContentCache[doc.id] || '').toLowerCase();
    return (
      doc.title.toLowerCase().includes(effectiveQuery) ||
      (doc.desc || '').toLowerCase().includes(effectiveQuery) ||
      (doc.sourcePages || '').toLowerCase().includes(effectiveQuery) ||
      doc.category.toLowerCase().includes(effectiveQuery) ||
      bodyText.includes(effectiveQuery)
    );
  });

  if (items.length === 0) {
    container.innerHTML = '<div class="empty-state">조건에 맞는 문서가 없습니다</div>';
    return;
  }

  const visibleItems = items.slice(0, DEFAULT_VISIBLE_COUNT);
  const hiddenItems = items.slice(DEFAULT_VISIBLE_COUNT);

  let html = visibleItems.map((doc) => renderDocItem(doc, effectiveQuery, docContentCache)).join('');
  if (hiddenItems.length > 0) {
    html += renderAccordion({
      containerClass: 'doc-accordion',
      panelId: 'docAccordionPanel',
      expanded: docsExpanded,
      hiddenHtml: hiddenItems.map((doc) => renderDocItem(doc, effectiveQuery, docContentCache)).join(''),
      toggleLabel: docsExpanded ? `접기 (${hiddenItems.length}개)` : `나머지 ${hiddenItems.length}개 문서 더보기`,
      action: 'toggle-docs-accordion',
    });
  }

  container.innerHTML = html;
}

export function renderBookmarks(store) {
  const container = document.getElementById('bookmarkList');
  const { searchQuery } = store.ui;
  const items = store.state.bookmarks.filter(
    (b) =>
      !searchQuery ||
      b.title.toLowerCase().includes(searchQuery) ||
      (b.desc || '').toLowerCase().includes(searchQuery)
  );

  if (items.length === 0) {
    container.innerHTML = '<div class="empty-state">등록된 북마크가 없습니다</div>';
    return;
  }

  container.innerHTML = items
    .map(
      (b) => `
      <div class="bookmark-card">
        <button type="button" class="card-delete-btn" data-action="delete-item" data-key="bookmarks" data-id="${escapeHtml(b.id)}" title="삭제" aria-label="삭제">${ICONS.close}</button>
        <a href="${escapeHtml(b.url)}" target="_blank" rel="noopener noreferrer" class="bookmark-link">
          <div class="bookmark-title">${ICONS.link}<span>${escapeHtml(b.title)}</span></div>
          ${b.desc ? `<div class="bookmark-desc">${escapeHtml(b.desc)}</div>` : ''}
        </a>
      </div>
    `
    )
    .join('');
}

export function renderCalendar(store) {
  const { calDate, selectedDateStr } = store.ui;
  const year = calDate.getFullYear();
  const month = calDate.getMonth();
  document.getElementById('calendarMonthLabel').textContent = `${year}년 ${month + 1}월`;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr = formatDate(new Date());
  const eventDateSet = new Set(store.state.events.map((e) => e.date));

  let html = '<div class="cal-day empty" aria-hidden="true"></div>'.repeat(firstDay);
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const isToday = dateStr === todayStr ? 'today' : '';
    const isSelected = dateStr === selectedDateStr ? 'selected' : '';
    const hasEvent = eventDateSet.has(dateStr);

    html += `
      <button type="button" class="cal-day ${isToday} ${isSelected}" data-action="select-date" data-date="${dateStr}" aria-pressed="${Boolean(isSelected)}" aria-label="${dateStr}${hasEvent ? ' (일정 있음)' : ''}">
        <span>${day}</span>
        ${hasEvent ? '<span class="cal-dot" aria-hidden="true"></span>' : ''}
      </button>
    `;
  }

  document.getElementById('calendarDays').innerHTML = html;
}

export function renderSelectedEvents(store) {
  const { selectedDateStr, searchQuery } = store.ui;
  document.getElementById('selectedDateTitle').textContent = `${selectedDateStr} 일정`;
  const container = document.getElementById('eventList');

  const items = store.state.events.filter(
    (e) => e.date === selectedDateStr && (!searchQuery || e.title.toLowerCase().includes(searchQuery))
  );

  if (items.length === 0) {
    container.innerHTML = '<div class="empty-state">등록된 일정이 없습니다</div>';
    return;
  }

  container.innerHTML = items
    .map(
      (ev) => `
      <div class="event-item">
        <span class="event-title-wrap">${ICONS.dot}<span>${escapeHtml(ev.title)}</span></span>
        <div class="event-actions">
          <button type="button" class="btn btn-icon-sm" data-action="edit-event" data-id="${escapeHtml(ev.id)}" title="수정" aria-label="수정">${ICONS.edit}</button>
          <button type="button" class="btn btn-icon-sm" data-action="delete-item" data-key="events" data-id="${escapeHtml(ev.id)}" title="삭제" aria-label="삭제">${ICONS.close}</button>
        </div>
      </div>
    `
    )
    .join('');
}

export function renderMemos(store) {
  const container = document.getElementById('memoList');
  const { searchQuery } = store.ui;
  const items = store.state.memos.filter(
    (m) =>
      !searchQuery ||
      m.text.toLowerCase().includes(searchQuery) ||
      m.author.toLowerCase().includes(searchQuery)
  );

  if (items.length === 0) {
    container.innerHTML = '<div class="empty-state">작성된 메모가 없습니다</div>';
    return;
  }

  container.innerHTML = items
    .map(
      (m) => `
      <div class="memo-card ${escapeHtml(m.color || 'yellow')}">
        <div class="memo-header">
          <div class="memo-meta-left">
            <span class="memo-author-wrap"><span class="memo-marker" aria-hidden="true"></span><span class="memo-author">${escapeHtml(m.author)}</span></span>
            <span class="memo-date">${escapeHtml(m.date)}</span>
          </div>
          <div class="memo-actions">
            <button type="button" class="card-action-btn" data-action="edit-memo" data-id="${escapeHtml(m.id)}" title="수정" aria-label="수정">${ICONS.edit}</button>
            <button type="button" class="card-action-btn delete" data-action="delete-item" data-key="memos" data-id="${escapeHtml(m.id)}" title="삭제" aria-label="삭제">${ICONS.close}</button>
          </div>
        </div>
        <div class="memo-body">${escapeHtml(m.text)}</div>
      </div>
    `
    )
    .join('');
}

export function renderAll(store) {
  renderDdays(store);
  renderMemos(store);
  renderRoutines(store);
  renderDocs(store);
  renderBookmarks(store);
  renderCalendar(store);
  renderSelectedEvents(store);
}
