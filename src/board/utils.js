import { MS_PER_DAY } from './defaultData.js';

export const ICONS = {
  check: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
  edit: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  link: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="inline-icon" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
  external: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
  dot: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="inline-icon" aria-hidden="true"><circle cx="12" cy="12" r="3"/></svg>',
  chevronDown: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>',
};

export function formatDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function shiftDateString(dateStr, deltaDays) {
  const date = new Date(`${dateStr}T00:00:00`);
  date.setDate(date.getDate() + deltaDays);
  return formatDate(date);
}

export function getDayDiffFromToday(dateStr, today) {
  const target = new Date(`${dateStr}T00:00:00`);
  return Math.round((target - today) / MS_PER_DAY);
}

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function toGooglePreviewUrl(url) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('docs.google.com') || parsed.hostname.includes('drive.google.com')) {
      return url.replace(/\/(edit|view).*$/, '/preview');
    }
    return url;
  } catch {
    return url;
  }
}

export function extractSearchSnippet(content, query) {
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

export function renderAccordion({
  containerClass,
  panelId,
  expanded,
  hiddenHtml,
  toggleLabel,
  action,
}) {
  return `
    <div class="${containerClass}">
      <div class="dday-accordion-panel ${expanded ? 'open' : ''}" id="${panelId}">
        <div class="dday-accordion-inner">
          ${hiddenHtml}
        </div>
      </div>
      <button
        type="button"
        class="dday-accordion-toggle"
        aria-expanded="${expanded}"
        aria-controls="${panelId}"
        data-action="${action}"
      >
        <span>${escapeHtml(toggleLabel)}</span>
        ${ICONS.chevronDown}
      </button>
    </div>
  `;
}
