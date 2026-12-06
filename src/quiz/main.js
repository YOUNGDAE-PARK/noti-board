import { createQuizController } from './quizStore.js';
import { renderQuiz, resetTranslations, toggleTranslation } from './quizView.js';
import { createBattleSession, createRecordStore, comboLabel, loadBattleRun, saveBattleRun, timeLimitFor } from './battle.js';
import { createCountdown } from './battleTimer.js';
import { runQuizSelftest } from './selftest.js';

const recordStore = createRecordStore(typeof localStorage === 'undefined' ? null : localStorage);
const controller = createQuizController();

const savedRun = loadBattleRun(typeof localStorage === 'undefined' ? null : localStorage);

const battle = createBattleSession({
  total: controller.deck().length,
  records: recordStore.read(),
  run: savedRun && savedRun.mode === controller.mode() ? savedRun : null,
});

/** 진행 중인 판을 저장해 새로고침·다시 방문에도 HP와 점수가 이어지게 합니다. */
function persistRun() {
  const snapshot = battle.snapshot();
  saveBattleRun(typeof localStorage === 'undefined' ? null : localStorage, {
    mode: controller.mode(),
    total: controller.deck().length,
    hp: snapshot.hp,
    score: snapshot.score,
    combo: snapshot.combo,
    maxCombo: snapshot.maxCombo,
    hits: snapshot.hits,
    misses: snapshot.misses,
  });
}

// 이번 배틀을 시작할 때의 최고 점수 — 결과 화면의 NEW BEST 판정 기준입니다.
let baselineBest = battle.snapshot().records.bestScore;

const timer = createCountdown({
  onTick: (ratio, seconds) => {
    if (timerView.mode === 'running') {
      timerView = { ...timerView, ratio, seconds };
    }
    paintTimer();
  },
  onExpire: handleTimeout,
});

// 타이머 표시 상태: running | paused | explain | idle
let timerView = { mode: 'idle', ratio: 1, seconds: 0, duration: 20 };

// 패배 결과 화면을 이미 열었는지 — 마지막 오답의 해설을 먼저 보여 주고 나서 엽니다.
let defeatScreen = battle.snapshot().hp === 0;

// 누적 오답이 하나도 없는데 `오답풀기`를 눌렀을 때 보여 주는 안내 화면.
let lifetimeNotice = false;

/* ───────────────────────── 타이머 ───────────────────────── */

function paintTimer() {
  const pill = document.getElementById('timerPill');
  const fill = document.getElementById('timerFill');
  const text = document.getElementById('timerText');
  if (!pill || !fill || !text) return;

  const duration = timerView.duration;
  const ratio = Math.min(Math.max(timerView.ratio, 0), 1);
  const warning = timerView.mode === 'running' && timerView.seconds <= 5;

  pill.classList.toggle('is-warning', warning);
  pill.classList.toggle('is-paused', timerView.mode === 'paused');
  fill.style.transform = `scaleX(${ratio.toFixed(3)})`;
  fill.classList.toggle('is-warning', warning);
  fill.classList.toggle('is-paused', timerView.mode === 'paused');

  if (timerView.mode === 'explain') {
    text.textContent = '해설 중';
  } else if (timerView.mode === 'paused') {
    text.textContent = `일시정지 · ${timerView.seconds}초`;
  } else if (timerView.mode === 'notice') {
    text.textContent = '대기 중';
  } else {
    text.textContent = `${timerView.seconds}초 / ${duration}초`;
  }
}

function beginQuestion() {
  const question = controller.current();
  if (!question || controller.isFinished() || battle.snapshot().hp === 0) {
    timer.stop();
    timerView = { ...timerView, mode: 'idle' };
    paintTimer();
    return;
  }

  const duration = timeLimitFor(question);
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
  settleAnswer(null, { timeRatio: 0, timedOut: true });
}

/* ───────────────────────── 채점 ───────────────────────── */

function settleAnswer(choiceIndex, { timeRatio, timedOut = false }) {
  const result = timedOut ? controller.answer(null, { timedOut: true }) : controller.answer(choiceIndex);
  if (!result) return;

  timer.stop();
  const event = battle.answer({ correct: result.record.correct, timeRatio, timedOut });

  const snapshot = battle.snapshot();
  if (snapshot.records.bestScore > baselineBest || snapshot.records.maxCombo > 0) {
    recordStore.merge({ bestScore: snapshot.records.bestScore, maxCombo: snapshot.records.maxCombo });
  }
  persistRun();

  timerView = { mode: 'explain', ratio: Math.max(timeRatio, 0), seconds: 0, duration: timeLimitFor(result.question) };
  refresh({ event });
  playEffects(event);
  scrollToFeedback();
}

/* ───────────────────────── 화면 ───────────────────────── */

function refresh({ event = null, restartTimer = false, focusSelector = null, scrollTop = false } = {}) {
  const snapshot = battle.snapshot();
  const showingResult = controller.isFinished() || defeatScreen;
  renderQuiz(controller, snapshot, {
    event,
    newBest: snapshot.score > 0 && snapshot.score > baselineBest,
    previousBest: baselineBest,
    defeat: defeatScreen,
    lifetimeEmpty: lifetimeNotice,
  });

  if (showingResult) hideToast();

  if (restartTimer) {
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
    recordStore.merge({ bestScore: snapshot.score, maxCombo: snapshot.maxCombo, bestAccuracy: Math.round((correct / Math.max(answered, 1)) * 100) });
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
const STICKY_HEADER = 64;

/** 다음 문제·새 배틀에서 문제 카드 상단으로 돌아갑니다(좁은 화면). */
function scrollToPanelTop() {
  if (!window.matchMedia(COMPACT_QUERY).matches) return;
  const panel = document.querySelector('.arena-panel');
  if (!panel) return;
  const top = panel.getBoundingClientRect().top + window.scrollY - STICKY_HEADER;
  window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
}

/** 답을 고르면 해설이 화면에 들어오게 합니다(좁은 화면). */
function scrollToFeedback() {
  if (!window.matchMedia(COMPACT_QUERY).matches) return;
  const panel = document.querySelector('.feedback-panel:not(.hidden)');
  if (!panel) return;
  const top = panel.getBoundingClientRect().top + window.scrollY - STICKY_HEADER - 6;
  window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
}

/* ───────────────────────── 연출 ───────────────────────── */

let toastTimer = null;
const bodyFlashTimers = new Map();
const scoreFormat = new Intl.NumberFormat('ko-KR');

function showToast(text, tone = 'combo') {
  // 결과 화면에서는 배틀 토스트를 띄우지 않습니다. (지연된 연출 포함)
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
  // 애니메이션을 다시 시작하려면 레이아웃을 한 번 읽어야 합니다.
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
  // 애니메이션을 다시 시작하려면 레이아웃을 한 번 읽어야 합니다.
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

/** 누적 오답이 많은 문제부터 새 배틀을 시작합니다. */
function startLifetimeBattle() {
  const count = controller.startLifetime();
  if (!count) {
    openLifetimeNotice();
    return;
  }
  lifetimeNotice = false;
  resetTranslations();
  startNewBattle();
  refresh({ restartTimer: true, focusSelector: '.skill-option:not(:disabled)' });
  scrollToPanelTop();
}

function bindQuizPage(page) {
  page.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-quiz-action]');
    if (!trigger || trigger.disabled) return;

    const { quizAction } = trigger.dataset;

    if (quizAction === 'answer') {
      const choiceIndex = Number(trigger.dataset.choice);
      if (!Number.isInteger(choiceIndex)) return;
      if (controller.answerAt(controller.current()?.id)) return;
      const timeRatio = timer.isRunning() ? timer.snapshot().ratio : 0;
      settleAnswer(choiceIndex, { timeRatio });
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

    if (quizAction === 'translation') {
      const question = controller.current();
      if (question) updateTranslationBlock(question.id);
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
      resetTranslations();
      startNewBattle();
      refresh({ restartTimer: true, focusSelector: '.skill-option:not(:disabled)' });
      scrollToPanelTop();
      return;
    }

    if (quizAction === 'lifetime') {
      startLifetimeBattle();
      return;
    }

    if (quizAction === 'close-lifetime-empty') {
      lifetimeNotice = false;
      refresh({ restartTimer: true, focusSelector: '.skill-option:not(:disabled)' });
      scrollToPanelTop();
      return;
    }

    if (quizAction === 'restart') {
      const { answered } = controller.stats();
      const label =
        controller.mode() === 'review' ? '복습 문제' : controller.mode() === 'lifetime' ? '오답풀기 문제' : '현재 유형';
      if (answered > 0 && !window.confirm(`${label}의 푼 기록을 지우고 새 배틀을 시작할까요?\n\n누적 오답 통계는 그대로 유지됩니다.`)) return;
      lifetimeNotice = false;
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
      resetTranslations();
      startNewBattle();
      refresh({ restartTimer: true, focusSelector: '.skill-option:not(:disabled)' });
      scrollToPanelTop();
      return;
    }

    if (quizAction === 'revive') {
      battle.revive();
      defeatScreen = false;
      if (controller.answerAt(controller.current()?.id)) controller.next();
      persistRun();
      refresh({ restartTimer: true, focusSelector: '.skill-option:not(:disabled)' });
      scrollToPanelTop();
    }
  });

  // 탭이 가려지면 타이머를 멈춰 시간 공정성을 지킵니다.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (timer.pause()) {
        timerView = { ...timerView, mode: 'paused', ratio: timer.ratio(), seconds: timer.secondsLeft() };
        paintTimer();
      }
      return;
    }
    if (timerView.mode === 'paused') {
      timer.resume();
      timerView = { ...timerView, mode: 'running' };
      paintTimer();
    }
  });

  // 키보드: 1~4 또는 A~D로 답 고르기, Enter·→로 다음 문제
  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    // 누적 오답 안내 화면에서는 문제가 보이지 않으므로 키 입력을 받지 않습니다.
    if (lifetimeNotice) return;
    const tag = event.target instanceof Element ? event.target.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const key = event.key.toLowerCase();
    const choiceByKey = { 1: 0, 2: 1, 3: 2, 4: 3, a: 0, b: 1, c: 2, d: 3 };
    if (key in choiceByKey && !controller.isFinished()) {
      const question = controller.current();
      if (question && !controller.answerAt(question.id)) {
        event.preventDefault();
        const timeRatio = timer.isRunning() ? timer.snapshot().ratio : 0;
        settleAnswer(choiceByKey[key], { timeRatio });
      }
      return;
    }

    if (key === 'enter' || key === 'arrowright') {
      const nextBtn = page.querySelector('[data-quiz-action="next"]:not(:disabled)');
      if (nextBtn) {
        event.preventDefault();
        nextBtn.click();
      }
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const page = document.getElementById('quizPage');
  if (!page) return;

  refresh({ restartTimer: true });
  bindQuizPage(page);
  runQuizSelftest();
});
