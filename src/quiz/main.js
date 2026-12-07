import { createQuizController } from './quizStore.js';
import { renderQuiz, resetTranslations, toggleTranslation } from './quizView.js';
import {
  BATTLE_RECORDS_KEY,
  BATTLE_RULES,
  BATTLE_RUN_KEY,
  comboLabel,
  createBattleSession,
  createRecordStore,
  loadBattleRun,
  saveBattleRun,
  timeLimitFor,
} from './battle.js';
import { QUIZ_STORAGE_KEY } from './data.js';
import { WRONG_NOTES_KEY } from './lifetime.js';
import { createCountdown } from './battleTimer.js';
import { lookupWord } from './glossary.js';
import { SPEECH_RATE_KEY, createSpeechController, speechTextForQuestion } from './speech.js';
import { runQuizSelftest } from './selftest.js';
import { escapeHtml } from '../board/utils.js';
import { isLocalSelftest } from '../firebase/config.js';
import { promptLegacyMigration, requireGoogleAuth } from '../firebase/authGate.js';
import { createFirestoreAppIo, createSyncedStorage } from '../firebase/syncedStorage.js';

const QUIZ_DOC_MAPPINGS = {
  quiz_progress: { keys: [QUIZ_STORAGE_KEY, SPEECH_RATE_KEY], debounceMs: 600 },
  quiz_battle: { keys: [BATTLE_RECORDS_KEY, BATTLE_RUN_KEY], debounceMs: 600 },
  quiz_wrong_notes: { keys: [WRONG_NOTES_KEY], debounceMs: 600 },
};

const LEGACY_KEY_LABELS = {
  [QUIZ_STORAGE_KEY]: '단어 세트 진행률 및 풀이 기록',
  [SPEECH_RATE_KEY]: '영어 문장 듣기 배속 설정',
  [BATTLE_RECORDS_KEY]: '배틀 최고 점수 · 최대 콤보 기록',
  [BATTLE_RUN_KEY]: '진행 중이던 배틀 상태',
  [WRONG_NOTES_KEY]: '누적 오답 노트 및 취약 분석 이력',
};

let activeStorage = null;
let speech = null;
let speaking = false;
let recordStore = null;
let controller = null;
let battle = null;
let baselineBest = 0;

function persistRun() {
  if (!battle || !controller) return;
  const snapshot = battle.snapshot();
  saveBattleRun(activeStorage, {
    bookId: controller.bookId(),
    setId: controller.activeSetId(),
    mode: controller.mode(),
    total: controller.deck().length,
    hp: snapshot.hp,
    score: snapshot.score,
    combo: snapshot.combo,
    maxCombo: snapshot.maxCombo,
    hits: snapshot.hits,
    misses: snapshot.misses,
    extensionsLeft: snapshot.extensionsLeft,
    extensionsUsed: snapshot.extensionsUsed,
  });
}

const timer = createCountdown({
  onTick: (ratio, seconds) => {
    if (timerView.mode === 'running') {
      timerView = { ...timerView, ratio, seconds };
    }
    paintTimer();
  },
  onExpire: handleTimeout,
});

let timerView = { mode: 'idle', ratio: 1, seconds: 0, duration: 35 };
let sessionStarted = false;
let defeatScreen = false;
let lifetimeNotice = false;
const selectedNoteIds = new Set();
let closeWordTooltip = () => {};

function initQuizApp(storage) {
  activeStorage = storage || null;
  speech = createSpeechController({ storage: activeStorage });
  speaking = false;
  recordStore = createRecordStore(activeStorage);
  controller = createQuizController({ storage: activeStorage });

  const savedRun = loadBattleRun(activeStorage);
  const sameRunScope =
    savedRun &&
    savedRun.mode === controller.mode() &&
    savedRun.setId === controller.activeSetId();

  battle = createBattleSession({
    total: controller.deck().length,
    records: recordStore.read(),
    run: sameRunScope ? savedRun : null,
  });

  baselineBest = battle.snapshot().records.bestScore;
  defeatScreen = battle.snapshot().hp === 0;
  sessionStarted = false;
}

/* ───────────────────────── 타이머 ───────────────────────── */

function paintTimer() {
  const pill = document.getElementById('timerPill');
  const fill = document.getElementById('timerFill');
  const text = document.getElementById('timerText');
  if (!pill || !fill || !text) return;

  const duration = timerView.duration;
  const ratio = Math.min(Math.max(timerView.ratio, 0), 1);
  const warning = timerView.mode === 'running' && timerView.seconds <= BATTLE_RULES.warningSeconds;

  pill.classList.toggle('is-warning', warning);
  pill.classList.toggle('is-paused', timerView.mode === 'paused');
  fill.style.transform = `scaleX(${ratio.toFixed(3)})`;
  fill.classList.toggle('is-warning', warning);
  fill.classList.toggle('is-paused', timerView.mode === 'paused');

  if (timerView.mode === 'explain') {
    text.textContent = '해설 중';
  } else if (timerView.mode === 'paused') {
    text.textContent = `일시정지 · ${timerView.seconds}초`;
  } else if (timerView.mode === 'notice' || timerView.mode === 'ready' || timerView.mode === 'idle') {
    text.textContent = '대기 중';
  } else {
    text.textContent = `${timerView.seconds}초 / ${duration}초`;
  }
}

function beginQuestion() {
  const question = controller.current();
  if (!sessionStarted || !question || controller.isFinished() || battle.snapshot().hp === 0) {
    timer.stop();
    timerView = { ...timerView, mode: sessionStarted ? 'idle' : 'ready', ratio: 1 };
    paintTimer();
    return;
  }

  const baseDuration = timeLimitFor(question);
  const extended = controller.isExtended(question.id);
  const duration = baseDuration + (extended ? BATTLE_RULES.extensionSeconds : 0);

  if (controller.answerAt(question.id)) {
    timer.stop();
    timerView = { mode: 'explain', ratio: 0, seconds: 0, duration };
    paintTimer();
    return;
  }

  timerView = { mode: 'running', ratio: 1, seconds: duration, duration };
  timer.start(duration);
  paintTimer();
}

function handleTimeout() {
  const question = controller.current();
  if (!question || controller.answerAt(question.id) || controller.isFinished()) return;
  settleAnswer(null, { timeRatio: 0, timedOut: true, elapsedMs: timer.elapsedMs() });
}

function handleExtend() {
  const question = controller.current();
  if (!question || controller.answerAt(question.id) || controller.isFinished()) return;
  if (controller.isExtended(question.id)) return;
  if (!timer.isRunning()) return;
  if (!battle.extend()) return;

  controller.markExtended(question.id);
  const res = timer.extend(BATTLE_RULES.extensionSeconds);
  if (res.ok) {
    timerView = {
      ...timerView,
      duration: res.duration,
      seconds: res.secondsLeft,
      ratio: res.ratio,
    };
  }
  persistRun();

  const btn = document.getElementById('extendBtn');
  if (btn) {
    btn.disabled = true;
    btn.classList.add('is-used');
    const countEl = btn.querySelector('.extend-count');
    if (countEl) countEl.textContent = `(${battle.snapshot().extensionsLeft}/${BATTLE_RULES.maxExtensionsPerSet})`;
  }
  paintTimer();
  showToast(`+${BATTLE_RULES.extensionSeconds}초 연장! (남은 ${battle.snapshot().extensionsLeft}회)`, 'combo');
}

/* ───────────────────────── 채점 ───────────────────────── */

function settleAnswer(choiceIndex, { timeRatio, timedOut = false, elapsedMs = null }) {
  const question = controller.current();
  if (!question) return;
  const usedExtension = controller.isExtended(question.id);
  const activeMs = elapsedMs ?? timer.elapsedMs();
  const timeLimitSec = timeLimitFor(question) + (usedExtension ? BATTLE_RULES.extensionSeconds : 0);

  const result = timedOut
    ? controller.answer(null, { timedOut: true, elapsedMs: activeMs, extended: usedExtension, timeLimitSec })
    : controller.answer(choiceIndex, { elapsedMs: activeMs, extended: usedExtension, timeLimitSec });
  if (!result) return;

  timer.stop();
  const event = battle.answer({
    correct: result.record.correct,
    timeRatio,
    timedOut,
    extended: usedExtension,
  });

  const snapshot = battle.snapshot();
  if (snapshot.records.bestScore > baselineBest || snapshot.records.maxCombo > 0) {
    recordStore.merge({ bestScore: snapshot.records.bestScore, maxCombo: snapshot.records.maxCombo });
  }
  persistRun();

  timerView = { mode: 'explain', ratio: Math.max(timeRatio, 0), seconds: 0, duration: timeLimitSec };
  refresh({ event });
  playEffects(event);
  scrollToFeedback();
}

/* ───────────────────────── 화면 ───────────────────────── */

function updateSpeechUi() {
  const btn = document.getElementById('speakSentenceBtn');
  if (btn) {
    btn.classList.toggle('is-speaking', speaking);
    btn.setAttribute('aria-pressed', String(speaking));
    const label = btn.querySelector('.speech-label');
    if (label) label.textContent = speaking ? '읽기 정지' : '문장 듣기';
  }
  const rateBtn = document.getElementById('speechRateBtn');
  if (rateBtn) {
    const rate = speech.getRate();
    rateBtn.textContent = `${rate}x`;
    rateBtn.setAttribute('aria-label', `음성 속도 변경 (현재 ${rate}배속)`);
  }
}

function toggleSentenceSpeech() {
  if (!speech.isSupported()) return;
  if (speech.isSpeaking() || speaking) {
    speech.stop();
    speaking = false;
    updateSpeechUi();
    return;
  }
  const question = controller.current();
  if (!question || controller.isFinished()) return;
  const text = speechTextForQuestion(question, Boolean(controller.answerAt(question.id)));
  speaking = speech.speak(text, {
    onStart: () => {
      speaking = true;
      updateSpeechUi();
    },
    onEnd: () => {
      speaking = false;
      updateSpeechUi();
    },
    onError: () => {
      speaking = false;
      updateSpeechUi();
    },
  });
  updateSpeechUi();
}

function refresh({ event = null, restartTimer = false, focusSelector = null, scrollTop = false } = {}) {
  closeWordTooltip();
  speech.stop();
  speaking = false;
  const snapshot = battle.snapshot();
  const showingResult = controller.isFinished() || defeatScreen;
  renderQuiz(controller, snapshot, {
    event,
    started: sessionStarted,
    newBest: snapshot.score > 0 && snapshot.score > baselineBest,
    previousBest: baselineBest,
    defeat: defeatScreen,
    lifetimeEmpty: lifetimeNotice,
    selectedNoteIds,
    speechRate: speech.getRate(),
    speaking,
  });

  if (showingResult) hideToast();

  if (!sessionStarted) {
    timer.stop();
    timerView = { ...timerView, mode: 'ready', ratio: 1 };
    paintTimer();
  } else if (restartTimer) {
    beginQuestion();
  } else {
    paintTimer();
  }

  if (focusSelector) {
    const target = document.querySelector(focusSelector);
    if (target) target.focus({ preventScroll: true });
  }

  if (scrollTop) window.scrollTo({ top: 0, behavior: 'auto' });

  if (controller.isFinished()) {
    const { answered, correct } = controller.stats();
    recordStore.merge({
      bestScore: snapshot.score,
      maxCombo: snapshot.maxCombo,
      bestAccuracy: Math.round((correct / Math.max(answered, 1)) * 100),
    });
  }
}

function startNewBattle() {
  baselineBest = battle.snapshot().records.bestScore;
  battle.reset(controller.deck().length);
  defeatScreen = false;
  persistRun();
}

/* ───────────────────────── 스크롤 ───────────────────────── */

const COMPACT_QUERY = '(max-width: 760px)';

function stickyHeaderHeight() {
  return document.querySelector('.arena-top')?.offsetHeight || 104;
}

function scrollToPanelTop() {
  if (!window.matchMedia(COMPACT_QUERY).matches) return;
  const panel = document.querySelector('.arena-panel');
  if (!panel) return;
  const top = panel.getBoundingClientRect().top + window.scrollY - stickyHeaderHeight() - 6;
  window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
}

function scrollToFeedback() {
  if (!window.matchMedia(COMPACT_QUERY).matches) return;
  const panel = document.querySelector('.feedback-panel:not(.hidden)');
  if (!panel) return;
  const top = panel.getBoundingClientRect().top + window.scrollY - stickyHeaderHeight() - 6;
  window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
}

/* ───────────────────────── 연출 ───────────────────────── */

let toastTimer = null;
const bodyFlashTimers = new Map();
const scoreFormat = new Intl.NumberFormat('ko-KR');

function showToast(text, tone = 'combo') {
  if (controller.isFinished() || defeatScreen) return;
  const toast = document.getElementById('battleToast');
  if (!toast) return;
  toast.textContent = text;
  toast.className = `battle-toast is-visible tone-${tone}`;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.className = `battle-toast tone-${tone}`;
  }, 1500);
}

function hideToast() {
  const toast = document.getElementById('battleToast');
  if (!toast) return;
  window.clearTimeout(toastTimer);
  toast.className = 'battle-toast';
}

function flashBody(className, duration = 480) {
  document.body.classList.remove(className);
  void document.body.offsetWidth;
  document.body.classList.add(className);
  window.clearTimeout(bodyFlashTimers.get(className));
  bodyFlashTimers.set(
    className,
    window.setTimeout(() => document.body.classList.remove(className), duration)
  );
}

function pulse(element) {
  if (!element) return;
  element.classList.remove('is-pulse');
  void element.offsetWidth;
  element.classList.add('is-pulse');
  window.setTimeout(() => element.classList.remove('is-pulse'), 520);
}

function shake(id) {
  const card = document.getElementById(id);
  if (!card) return;
  card.classList.remove('is-hit');
  void card.offsetWidth;
  card.classList.add('is-hit');
  window.setTimeout(() => card.classList.remove('is-hit'), 520);
}

function popDamage(id, text, kind) {
  const card = document.getElementById(id);
  if (!card) return;
  const pop = document.createElement('span');
  pop.className = `damage-pop is-${kind}`;
  pop.textContent = text;
  card.appendChild(pop);
  window.setTimeout(() => pop.remove(), 1200);
}

function drawSlash() {
  const panel = document.querySelector('.arena-panel');
  if (!panel) return;
  const slash = document.createElement('span');
  slash.className = 'fx-slash';
  panel.appendChild(slash);
  window.setTimeout(() => slash.remove(), 520);
}

function playEffects(event, { toast = true } = {}) {
  if (event.type === 'hit') {
    pulse(document.getElementById('stageFill'));
    popDamage('progressBlock', `+${scoreFormat.format(event.gained)}`, event.multiplier >= 2 ? 'crit' : 'hit');
    flashBody('fx-hit');
    drawSlash();
    if (event.combo >= 5) {
      if (toast) window.setTimeout(() => showToast(`${event.combo} COMBO! ${comboLabel(event.combo)}`, 'critical'), 180);
    } else if (event.combo >= 3) {
      if (toast) showToast(`${event.combo} COMBO! ${comboLabel(event.combo)}`, 'combo');
    }
    return;
  }

  shake('focusBlock');
  popDamage('focusBlock', `-${event.hpLoss}`, 'hurt');
  flashBody('fx-miss', 560);
  if (toast) showToast(event.type === 'timeout' ? 'TIME UP!' : 'MISS!', 'danger');
}

/* ───────────────────────── 이벤트 ───────────────────────── */

function updateTranslationBlock(questionId) {
  const block = document.querySelector('.translation');
  const toggle = document.querySelector('.translation-toggle');
  if (!block || !toggle) return;
  const open = toggleTranslation(questionId);
  block.classList.toggle('hidden', !open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? '해석 숨기기' : '해석 보기';
}

function openLifetimeNotice() {
  lifetimeNotice = true;
  timer.stop();
  timerView = { ...timerView, mode: 'notice' };
  refresh();
}

function startQuizSession({ focusSelector = '.skill-option:not(:disabled)' } = {}) {
  sessionStarted = true;
  refresh({ restartTimer: true, focusSelector });
  scrollToPanelTop();
}

function startLifetimeBattle() {
  const count = controller.startLifetime();
  if (!count) {
    openLifetimeNotice();
    return;
  }
  lifetimeNotice = false;
  sessionStarted = false;
  resetTranslations();
  startNewBattle();
  refresh({ restartTimer: false });
  scrollToPanelTop();
}

function initWordTooltip(page) {
  const tooltip = document.getElementById('wordTooltip');
  if (!tooltip) return () => {};

  const probe = document.createElement('div');
  probe.popover = 'hint';
  const supportsHint = probe.popover === 'hint';
  const supportsPopover = typeof tooltip.showPopover === 'function';

  if (supportsPopover && !supportsHint) {
    document.addEventListener(
      'beforetoggle',
      (evt) => {
        if (evt.target === tooltip && evt.newState === 'open') {
          tooltip.popover = 'auto';
        }
      },
      true
    );
  }

  let activeToken = null;
  let pinned = false;
  let openTimer = null;
  let closeTimer = null;

  const isOpen = () =>
    supportsPopover ? tooltip.matches(':popover-open') : tooltip.classList.contains('is-open');

  const positionTooltip = (token) => {
    const rect = token.getBoundingClientRect();
    const tipRect = tooltip.getBoundingClientRect();
    const pad = 12;
    const gap = 8;
    const maxLeft = Math.max(pad, window.innerWidth - tipRect.width - pad);
    const idealLeft = rect.left + rect.width / 2 - tipRect.width / 2;
    const left = Math.min(Math.max(idealLeft, pad), maxLeft);
    const fitsAbove = rect.top - tipRect.height - gap >= pad;
    const top = fitsAbove
      ? rect.top - tipRect.height - gap
      : Math.min(rect.bottom + gap, Math.max(pad, window.innerHeight - tipRect.height - pad));
    tooltip.style.left = `${Math.round(left)}px`;
    tooltip.style.top = `${Math.round(top)}px`;
  };

  const hide = () => {
    window.clearTimeout(openTimer);
    window.clearTimeout(closeTimer);
    if (activeToken) {
      activeToken.classList.remove('is-active-word');
      activeToken.removeAttribute('aria-describedby');
    }
    activeToken = null;
    pinned = false;
    if (supportsPopover) {
      if (tooltip.matches(':popover-open')) {
        try {
          tooltip.hidePopover();
        } catch {}
      }
    } else {
      tooltip.classList.remove('is-open');
    }
  };

  const show = (token, { pin = false } = {}) => {
    const entry = lookupWord(token.dataset.quizWord || token.textContent);
    if (!entry) return;

    window.clearTimeout(openTimer);
    window.clearTimeout(closeTimer);

    if (activeToken && activeToken !== token) {
      activeToken.classList.remove('is-active-word');
      activeToken.removeAttribute('aria-describedby');
    }
    activeToken = token;
    pinned = pin;
    token.classList.toggle('is-active-word', pin);
    token.setAttribute('aria-describedby', 'wordTooltip');

    const lemmaHtml =
      entry.lemma !== entry.word
        ? `<span class="word-tooltip-lemma" lang="en">(${escapeHtml(entry.lemma)})</span>`
        : '';
    const speakWordHtml = speech.isSupported()
      ? `<button type="button" class="word-tooltip-speak" data-quiz-action="speak-word" data-word="${escapeHtml(
          entry.word
        )}" aria-label="${escapeHtml(entry.word)} 발음 듣기" title="발음 듣기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg></button>`
      : '';
    tooltip.innerHTML = `
      <div class="word-tooltip-head">
        <strong lang="en">${escapeHtml(entry.word)}</strong>
        ${lemmaHtml}
        ${speakWordHtml}
      </div>
      <p class="word-tooltip-meaning">${escapeHtml(entry.meaning)}</p>
    `;

    if (supportsPopover) {
      if (!tooltip.matches(':popover-open')) {
        try {
          tooltip.showPopover();
        } catch {
          tooltip.classList.add('is-open');
        }
      }
    } else {
      tooltip.classList.add('is-open');
    }
    positionTooltip(token);
  };

  const scheduleClose = () => {
    if (pinned) return;
    window.clearTimeout(openTimer);
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => {
      if (!pinned) hide();
    }, 160);
  };

  page.addEventListener('pointerover', (event) => {
    if (event.pointerType === 'touch' || pinned) return;
    const token = event.target.closest('.q-word-token');
    if (!token) return;
    window.clearTimeout(closeTimer);
    window.clearTimeout(openTimer);
    if (isOpen()) {
      show(token, { pin: false });
    } else {
      openTimer = window.setTimeout(() => show(token, { pin: false }), 90);
    }
  });

  page.addEventListener('pointerout', (event) => {
    if (event.pointerType === 'touch' || pinned) return;
    const token = event.target.closest('.q-word-token');
    if (!token) return;
    const related = event.relatedTarget;
    if (related && (related === tooltip || tooltip.contains(related) || related.closest?.('.q-word-token') === token)) {
      return;
    }
    scheduleClose();
  });

  tooltip.addEventListener('pointerenter', () => {
    window.clearTimeout(closeTimer);
  });

  tooltip.addEventListener('pointerleave', () => {
    scheduleClose();
  });

  page.addEventListener('click', (event) => {
    const token = event.target.closest('.q-word-token');
    if (token) {
      event.stopPropagation();
      if (pinned && activeToken === token && isOpen()) {
        hide();
      } else {
        show(token, { pin: true });
      }
      return;
    }
    if (!tooltip.contains(event.target)) {
      hide();
    }
  });

  page.addEventListener('focusin', (event) => {
    const token = event.target.closest('.q-word-token');
    if (!token) return;
    show(token, { pin: false });
  });

  page.addEventListener('focusout', (event) => {
    const token = event.target.closest('.q-word-token');
    if (!token || pinned) return;
    const related = event.relatedTarget;
    if (related && (related === tooltip || tooltip.contains(related))) return;
    scheduleClose();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) {
      hide();
    }
  });

  window.addEventListener('resize', () => {
    if (activeToken && isOpen()) positionTooltip(activeToken);
  });

  return hide;
}

function bindQuizPage(page) {
  closeWordTooltip = initWordTooltip(page);
  document.getElementById('extendBtn')?.addEventListener('click', () => {
    handleExtend();
  });
  page.addEventListener('change', (event) => {
    const checkbox = event.target.closest('[data-quiz-action="toggle-note-select"]');
    if (!checkbox) return;
    const qid = checkbox.dataset.questionId;
    if (!qid) return;
    if (checkbox.checked) selectedNoteIds.add(qid);
    else selectedNoteIds.delete(qid);
    const bulkBtn = document.querySelector('[data-quiz-action="dismiss-selected"]');
    if (bulkBtn) {
      const count = selectedNoteIds.size;
      bulkBtn.disabled = count === 0;
      bulkBtn.textContent = count ? `선택 삭제 (${count})` : '선택 삭제';
    }
  });

  page.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-quiz-action]');
    if (!trigger || trigger.disabled) return;

    const { quizAction } = trigger.dataset;
    if (quizAction === 'toggle-note-select') return;

    if (quizAction === 'answer') {
      const choiceIndex = Number(trigger.dataset.choice);
      if (!Number.isInteger(choiceIndex)) return;
      if (controller.answerAt(controller.current()?.id)) return;
      const timeRatio = timer.isRunning() ? timer.snapshot().ratio : 0;
      settleAnswer(choiceIndex, { timeRatio, elapsedMs: timer.elapsedMs() });
      return;
    }

    if (quizAction === 'extend') {
      handleExtend();
      return;
    }

    if (quizAction === 'start-quiz') {
      startQuizSession();
      return;
    }

    if (quizAction === 'next') {
      if (battle.snapshot().hp === 0 && !controller.isFinished()) {
        defeatScreen = true;
        refresh({ focusSelector: '.result-actions .arena-btn', scrollTop: true });
        return;
      }
      controller.next();
      refresh({ restartTimer: true, focusSelector: '.skill-option:not(:disabled)', scrollTop: controller.isFinished() });
      scrollToPanelTop();
      return;
    }

    if (quizAction === 'next-set') {
      const next = controller.advanceToNextSet();
      if (!next) return;
      lifetimeNotice = false;
      sessionStarted = true;
      resetTranslations();
      startNewBattle();
      refresh({ restartTimer: true, focusSelector: '.skill-option:not(:disabled)', scrollTop: true });
      return;
    }

    if (quizAction === 'book') {
      const { bookId } = trigger.dataset;
      if (!controller.selectBook(bookId)) return;
      lifetimeNotice = false;
      sessionStarted = false;
      resetTranslations();
      startNewBattle();
      refresh({ restartTimer: false });
      scrollToPanelTop();
      return;
    }

    if (quizAction === 'set') {
      const rawSet = trigger.dataset.setId || '';
      const targetSet = rawSet === '' ? null : rawSet;
      if (!controller.selectSet(targetSet)) return;
      lifetimeNotice = false;
      sessionStarted = false;
      resetTranslations();
      startNewBattle();
      refresh({ restartTimer: false });
      scrollToPanelTop();
      return;
    }

    if (quizAction === 'translation') {
      const question = controller.current();
      if (question) updateTranslationBlock(question.id);
      return;
    }

    if (quizAction === 'speak-sentence') {
      toggleSentenceSpeech();
      return;
    }

    if (quizAction === 'cycle-speech-rate') {
      const nextRate = speech.cycleRate();
      updateSpeechUi();
      showToast(`음성 속도 ${nextRate}x`, 'combo');
      return;
    }

    if (quizAction === 'speak-word') {
      const word = trigger.dataset.word;
      if (word) {
        speaking = false;
        updateSpeechUi();
        speech.speak(word);
      }
      return;
    }

    if (quizAction === 'mode') {
      const { mode } = trigger.dataset;
      if (mode === 'lifetime') {
        startLifetimeBattle();
        return;
      }
      if (mode === 'review' || !controller.setMode(mode)) return;
      lifetimeNotice = false;
      sessionStarted = false;
      resetTranslations();
      startNewBattle();
      refresh({ restartTimer: false });
      scrollToPanelTop();
      return;
    }

    if (quizAction === 'lifetime') {
      startLifetimeBattle();
      return;
    }

    if (quizAction === 'close-lifetime-empty') {
      lifetimeNotice = false;
      sessionStarted = false;
      refresh({ restartTimer: false });
      scrollToPanelTop();
      return;
    }

    if (quizAction === 'dismiss-note') {
      const qid = trigger.dataset.questionId;
      if (!qid) return;
      selectedNoteIds.delete(qid);
      const wasLifetime = controller.mode() === 'lifetime';
      controller.dismissWrongNote(qid);
      if (wasLifetime && controller.lifetimeCount() === 0) {
        sessionStarted = false;
        startNewBattle();
      }
      refresh({ restartTimer: sessionStarted && wasLifetime });
      return;
    }

    if (quizAction === 'dismiss-selected') {
      if (!selectedNoteIds.size) return;
      const ids = [...selectedNoteIds];
      selectedNoteIds.clear();
      const wasLifetime = controller.mode() === 'lifetime';
      controller.dismissWrongNotes(ids);
      if (wasLifetime && controller.lifetimeCount() === 0) {
        sessionStarted = false;
        startNewBattle();
      }
      refresh({ restartTimer: sessionStarted && wasLifetime });
      return;
    }

    if (quizAction === 'export-analytics') {
      const json = controller.lifetime.exportJson();
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(json).then(
          () => showToast('오답 분석 JSON을 클립보드에 복사했어요', 'combo'),
          () => window.prompt('오답 분석 JSON (복사해서 사용하세요):', json)
        );
      } else {
        window.prompt('오답 분석 JSON (복사해서 사용하세요):', json);
      }
      return;
    }

    if (quizAction === 'restart') {
      const { answered } = controller.stats();
      const label =
        controller.mode() === 'review' ? '오답풀기 문제' : controller.mode() === 'lifetime' ? '누적오답풀기 문제' : '현재 세트';
      if (answered > 0 && !window.confirm(`${label}의 푼 기록을 지우고 새 배틀을 시작할까요?\n\n오답 노트는 그대로 유지됩니다.`)) return;
      lifetimeNotice = false;
      sessionStarted = true;
      controller.restart();
      resetTranslations();
      startNewBattle();
      refresh({ restartTimer: true, focusSelector: '.skill-option:not(:disabled)' });
      scrollToPanelTop();
      return;
    }

    if (quizAction === 'retry-wrong') {
      const count = controller.retryWrong();
      if (!count) return;
      lifetimeNotice = false;
      sessionStarted = true;
      resetTranslations();
      startNewBattle();
      refresh({ restartTimer: true, focusSelector: '.skill-option:not(:disabled)' });
      scrollToPanelTop();
      return;
    }

    if (quizAction === 'revive') {
      battle.revive();
      defeatScreen = false;
      sessionStarted = true;
      if (controller.answerAt(controller.current()?.id)) controller.next();
      persistRun();
      refresh({ restartTimer: true, focusSelector: '.skill-option:not(:disabled)' });
      scrollToPanelTop();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      speech.stop();
      speaking = false;
      updateSpeechUi();
      if (timer.pause()) {
        timerView = { ...timerView, mode: 'paused', ratio: timer.ratio(), seconds: timer.secondsLeft() };
        paintTimer();
      }
      return;
    }
    if (sessionStarted && timerView.mode === 'paused') {
      timer.resume();
      timerView = { ...timerView, mode: 'running' };
      paintTimer();
    }
  });

  window.addEventListener('beforeunload', () => speech.stop());

  // 키보드: Enter 시작, 1~4 또는 A~D 답 고르기, E 시간 연장, S 문장 듣기, Enter·→ 다음 문제
  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (lifetimeNotice) return;
    const tag = event.target instanceof Element ? event.target.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const key = event.key.toLowerCase();
    if (!sessionStarted) {
      if (key === 'enter' && tag !== 'BUTTON' && tag !== 'A') {
        const startBtn = page.querySelector('[data-quiz-action="start-quiz"]');
        if (startBtn) {
          event.preventDefault();
          startBtn.click();
        }
      }
      return;
    }
    if (key === 's' && !controller.isFinished()) {
      event.preventDefault();
      toggleSentenceSpeech();
      return;
    }
    if (key === 'e' && !controller.isFinished()) {
      event.preventDefault();
      handleExtend();
      return;
    }

    const choiceByKey = { 1: 0, 2: 1, 3: 2, 4: 3, a: 0, b: 1, c: 2, d: 3 };
    if (key in choiceByKey && !controller.isFinished()) {
      const question = controller.current();
      if (question && !controller.answerAt(question.id)) {
        event.preventDefault();
        const timeRatio = timer.isRunning() ? timer.snapshot().ratio : 0;
        settleAnswer(choiceByKey[key], { timeRatio, elapsedMs: timer.elapsedMs() });
      }
      return;
    }

    if (key === 'enter' || key === 'arrowright') {
      if (key === 'enter' && event.target instanceof Element && event.target.closest('.q-word-token')) {
        return;
      }
      const nextBtn = page.querySelector('[data-quiz-action="next"]:not(:disabled)');
      if (nextBtn) {
        event.preventDefault();
        nextBtn.click();
      }
    }
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  const page = document.getElementById('quizPage');
  if (!page) return;

  if (isLocalSelftest()) {
    const local = typeof localStorage === 'undefined' ? null : localStorage;
    initQuizApp(local);
    refresh({ restartTimer: false });
    window.__quizReadyCheck = {
      hasStartBtn: Boolean(document.querySelector('[data-quiz-action="start-quiz"]')),
      timerRunning: timer.isRunning(),
    };
    sessionStarted = true;
    refresh({ restartTimer: true });
    bindQuizPage(page);
    runQuizSelftest();
    return;
  }

  const authSession = await requireGoogleAuth({
    theme: 'dark',
    appTitle: '영어 단어 배틀',
    appSubtitle: '학습 진행률, 배틀 기록, 오답 노트를 Google 계정에 저장합니다.',
  });

  let syncedStorage = null;
  const browserStorage = typeof localStorage === 'undefined' ? null : localStorage;
  syncedStorage = await createSyncedStorage({
    uid: authSession.user.uid,
    docMappings: QUIZ_DOC_MAPPINGS,
    io: createFirestoreAppIo(authSession.services, authSession.user.uid),
    localCache: browserStorage,
    onStatusChange: () => {},
  });

  if (!syncedStorage.wasMigrationHandled('quiz', browserStorage)) {
    const legacyKeys = syncedStorage.detectLegacyKeys(browserStorage);
    if (legacyKeys.length > 0) {
      const shouldImport = await promptLegacyMigration({
        theme: 'dark',
        user: authSession.user,
        title: '기존 영어 단어 퀴즈 기록 가져오기',
        description: '이 브라우저에 저장되어 있던 기존 학습 기록이 발견되었습니다. 현재 로그인한 Google 계정으로 가져올까요?',
        items: legacyKeys.map((k) => LEGACY_KEY_LABELS[k] || k),
      });
      if (shouldImport) {
        await syncedStorage.importFromLegacy(browserStorage, { clearLegacy: false });
      }
      syncedStorage.markMigrationHandled('quiz', browserStorage);
    }
  }

  initQuizApp(syncedStorage);
  refresh({ restartTimer: false });
  bindQuizPage(page);
});
