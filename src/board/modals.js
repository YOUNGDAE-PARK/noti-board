import {
  DOC_CATEGORIES,
  MEMO_COLOR_OPTIONS,
  UNLOCK_SESSION_KEY,
} from './defaultData.js';
import { setSyncStatus } from './store.js';
import { escapeHtml, formatDate, toGooglePreviewUrl } from './utils.js';

export async function openDocPreview(doc) {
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

  previewBody.innerHTML = `<iframe src="${escapeHtml(toGooglePreviewUrl(doc.url))}" title="문서 미리보기"></iframe>`;
}

export function openBuiltinSummary(state) {
  const primaryUrl = state.docs[0]?.url || state.settings.driveFolderUrl;
  document.getElementById('previewTitle').textContent = '디미고 e-비즈니스과 2027 신입생 핵심 요약';
  document.getElementById('previewExternalLink').href = primaryUrl;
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
}

export function openFormModal({ title, fieldsHtml, submitLabel = '추가하기', onSubmit, onSaved }) {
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
    if (onSaved) onSaved();
    modal.classList.add('hidden');
  };
  modal.classList.remove('hidden');
}

export function openAddDdayModal(store, onSaved) {
  openFormModal({
    title: '새 D-Day 추가',
    fieldsHtml: `
      <div class="form-group">
        <label>제목</label>
        <input name="title" placeholder="예: 디미고 원서 접수" required />
      </div>
      <div class="form-group">
        <label>목표 날짜</label>
        <input type="date" name="date" required />
      </div>
    `,
    onSubmit: (fd) => {
      store.state.ddays.push({
        id: `d_${Date.now()}`,
        title: fd.get('title').trim(),
        date: fd.get('date'),
      });
    },
    onSaved,
  });
}

export function openAddDocModal(store, onSaved) {
  const categoryOptions = DOC_CATEGORIES.map(
    (cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`
  ).join('');

  openFormModal({
    title: '공유 문서 추가',
    fieldsHtml: `
      <div class="form-group">
        <label>문서 제목</label>
        <input name="title" placeholder="예: 2027 기숙사 준비물 체크리스트" required />
      </div>
      <div class="form-group">
        <label>카테고리</label>
        <select name="category">${categoryOptions}</select>
      </div>
      <div class="form-group">
        <label>Google Drive / 웹 문서 URL</label>
        <input type="url" name="url" placeholder="https://docs.google.com/..." required />
      </div>
      <div class="form-group">
        <label>간단 설명 (선택)</label>
        <input name="desc" placeholder="문서에 대한 간단한 메모" />
      </div>
    `,
    onSubmit: (fd) => {
      store.state.docs.unshift({
        id: `doc_${Date.now()}`,
        title: fd.get('title').trim(),
        category: fd.get('category'),
        url: fd.get('url').trim(),
        desc: fd.get('desc').trim(),
      });
    },
    onSaved,
  });
}

export function openAddBookmarkModal(store, onSaved) {
  openFormModal({
    title: '새 북마크 추가',
    fieldsHtml: `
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
    `,
    onSubmit: (fd) => {
      store.state.bookmarks.push({
        id: `b_${Date.now()}`,
        title: fd.get('title').trim(),
        url: fd.get('url').trim(),
        desc: fd.get('desc').trim(),
      });
    },
    onSaved,
  });
}

export function openEventModal({ store, event = null, onSaved }) {
  const isEdit = Boolean(event);
  const initialDate = isEdit ? event.date : store.ui.selectedDateStr;
  const initialTitle = isEdit ? event.title : '';

  openFormModal({
    title: isEdit ? '일정 수정' : '새 일정 추가',
    submitLabel: isEdit ? '수정 완료' : '추가하기',
    fieldsHtml: `
      <div class="form-group">
        <label>날짜</label>
        <input type="date" name="date" value="${escapeHtml(initialDate)}" required />
      </div>
      <div class="form-group">
        <label>일정 내용</label>
        <input name="title" value="${escapeHtml(initialTitle)}" placeholder="예: 가족 외식 / 학교 설명회" required />
      </div>
    `,
    onSubmit: (fd) => {
      const date = fd.get('date');
      const title = fd.get('title').trim();
      if (isEdit) {
        event.date = date;
        event.title = title;
      } else {
        store.state.events.push({ id: `e_${Date.now()}`, date, title });
      }
      store.ui.selectedDateStr = date;
    },
    onSaved,
  });
}

export function openMemoModal({ store, memo = null, onSaved, defaultAuthor = '' }) {
  const isEdit = Boolean(memo);
  const selectedColor = memo?.color || 'yellow';
  const colorOptions = MEMO_COLOR_OPTIONS.map(
    ([val, label]) =>
      `<option value="${val}" ${selectedColor === val ? 'selected' : ''}>${label}</option>`
  ).join('');
  const initialAuthor = memo?.author || defaultAuthor;

  openFormModal({
    title: isEdit ? '가족 메모 수정' : '가족 메모 작성',
    submitLabel: isEdit ? '수정 완료' : '추가하기',
    fieldsHtml: `
      <div class="form-group">
        <label>작성자</label>
        <input name="author" value="${escapeHtml(initialAuthor)}" placeholder="예: 엄마 / 아빠 / 민수" required />
      </div>
      <div class="form-group">
        <label>메모 색상</label>
        <select name="color">${colorOptions}</select>
      </div>
      <div class="form-group">
        <label>내용</label>
        <textarea name="text" rows="4" placeholder="가족에게 남길 메모를 입력하세요" required>${escapeHtml(memo?.text || '')}</textarea>
      </div>
    `,
    onSubmit: (fd) => {
      const author = fd.get('author').trim();
      const color = fd.get('color');
      const text = fd.get('text').trim();
      if (isEdit) {
        memo.author = author;
        memo.color = color;
        memo.text = text;
        memo.date = `${formatDate(new Date())} (수정)`;
      } else {
        store.state.memos.unshift({
          id: `m_${Date.now()}`,
          author,
          color,
          date: formatDate(new Date()),
          text,
        });
      }
    },
    onSaved,
  });
}

export function openSettingsModal(store) {
  document.getElementById('enableLockCheckbox').checked = store.state.settings.lockEnabled;
  document.getElementById('newPinInput').value = '';
  document.getElementById('routineItemsInput').value = (store.state.routines || []).join(', ');
  document.getElementById('syncUrlInput').value = store.state.settings.syncUrl || '';
  document.getElementById('driveFolderInput').value = store.state.settings.driveFolderUrl;
  document.getElementById('settingsModal').classList.remove('hidden');
}

export function submitSettingsForm(store, { onApplyLock, onRenderAll, onPullRemote }) {
  const { settings } = store.state;
  const wasLockEnabled = settings.lockEnabled;
  settings.lockEnabled = document.getElementById('enableLockCheckbox').checked;

  const newPin = document.getElementById('newPinInput').value.trim();
  if (newPin) settings.pin = newPin;

  const parsedRoutines = document
    .getElementById('routineItemsInput')
    .value.split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (parsedRoutines.length > 0) {
    store.state.routines = [...new Set(parsedRoutines)];
  }

  const prevSyncUrl = settings.syncUrl;
  settings.syncUrl = document.getElementById('syncUrlInput').value.trim();
  const folderUrl = document.getElementById('driveFolderInput').value.trim();
  if (folderUrl) settings.driveFolderUrl = folderUrl;

  if (store.hasCloudSync) {
    store.saveState(true);
  } else if (settings.syncUrl && settings.syncUrl !== prevSyncUrl) {
    store.saveState(false);
    onPullRemote(false);
  } else {
    store.saveState(true);
  }

  onRenderAll();
  document.getElementById('settingsModal').classList.add('hidden');
  if (!store.hasCloudSync && !settings.syncUrl) setSyncStatus('로컬');

  if (settings.lockEnabled && (!wasLockEnabled || newPin)) {
    sessionStorage.removeItem(UNLOCK_SESSION_KEY);
    onApplyLock();
  } else {
    alert('설정이 저장되었습니다.');
  }
}
