import { escapeHtml } from '../board/utils.js';
import {
  QUIZ_QUESTIONS,
  QUIZ_TYPES,
  correctOptionIndex,
  shuffleOptions,
} from './data.js';
import { BATTLE_RULES, accuracyOf, comboMultiplier, rankFor, timeLimitFor } from './battle.js';

// 해석 토글은 화면 상태일 뿐이라 저장하지 않습니다.
const revealedTranslations = new Set();

const STAGES = {
  all: 'STAGE 1 · 전체 혼합',
  blank: 'STAGE 2 · 문장 빈칸',
  synonym: 'STAGE 3 · 유의어·유사어',
  antonym: 'STAGE 4 · 반의어',
  review: 'STAGE 0 · 오답 복습',
  lifetime: 'STAGE 0 · 오답풀기 (누적 많은 순)',
};

/** 누적 오답 배지 — 0회는 표시하지 않습니다. */
function wrongBadgeHtml(count, extraClass = '') {
  const value = Number(count) || 0;
  if (value <= 0) return '';
  return `<span class="wrong-badge ${extraClass}" title="기록을 지워도 남는 누적 오답">누적 오답 ${value}회</span>`;
}

const numberFormat = new Intl.NumberFormat('ko-KR');

function formatNumber(value) {
  return numberFormat.format(Math.max(0, Math.round(Number(value) || 0)));
}

function percent(value) {
  return `${Math.round(Math.min(Math.max(Number(value) || 0, 0), 100))}%`;
}

/* ───────────────────────── 상단 HUD ───────────────────────── */

function hpRatio(current, max) {
  return max > 0 ? Math.min(Math.max(current / max, 0), 1) : 0;
}

function renderHud(battle, progress) {
  const focusBlock = document.getElementById('focusBlock');
  const playerFill = document.getElementById('playerHpFill');
  const playerText = document.getElementById('playerHpText');
  const stageFill = document.getElementById('stageFill');
  const stageText = document.getElementById('stageProgressText');
  if (!playerFill || !stageFill) return;

  const ratio = hpRatio(battle.hp, battle.maxHp);
  playerFill.style.transform = `scaleX(${ratio.toFixed(3)})`;
  playerText.textContent = `${formatNumber(battle.hp)} / ${formatNumber(battle.maxHp)}`;
  focusBlock?.classList.toggle('is-low', ratio <= 0.4);
  focusBlock?.classList.toggle('is-down', battle.hp === 0);

  const stageRatio = hpRatio(progress.answered, progress.total);
  stageFill.style.transform = `scaleX(${stageRatio.toFixed(3)})`;
  stageText.textContent = `${formatNumber(progress.answered)} / ${formatNumber(progress.total)}`;
  stageFill.classList.toggle('is-complete', progress.total > 0 && progress.answered >= progress.total);

  const combo = document.getElementById('comboChip');
  if (combo) {
    const active = battle.combo >= 2;
    combo.hidden = !active;
    if (active) {
      const value = document.getElementById('comboValue');
      const mult = document.getElementById('comboMult');
      if (value) value.textContent = `${battle.combo} COMBO`;
      if (mult) mult.textContent = `×${comboMultiplier(battle.combo)}`;
    }
  }
}

function renderStageHead(controller, battle) {
  const stage = document.getElementById('stageName');
  if (stage) stage.textContent = STAGES[controller.mode()] || STAGES.all;

  const round = document.getElementById('roundBadge');
  if (round) {
    const total = controller.deck().length;
    const index = Math.min(controller.state.index + 1, total);
    round.textContent = `Q ${index} / ${total}`;
  }

  const score = document.getElementById('scoreValue');
  if (score) score.textContent = formatNumber(battle.score);
  const best = document.getElementById('bestScore');
  if (best) best.textContent = formatNumber(battle.records?.bestScore || 0);
}

/* ───────────────────────── 유형 탭 ───────────────────────── */

function renderModeTabs(controller) {
  const tabsEl = document.getElementById('quizModeTabs');
  if (!tabsEl) return;

  const activeMode = controller.mode();
  const lifetimeCount = controller.lifetimeCount();
  const modes = [
    { id: 'all', label: '전체 혼합', count: QUIZ_QUESTIONS.length },
    {
      id: 'lifetime',
      label: '오답풀기',
      count: lifetimeCount,
      text: `(${lifetimeCount})`,
      tone: 'is-wrongbook',
      title: '누적 오답이 많은 문제부터 다시 풀기 · 누적 기록은 지워지지 않습니다',
    },
    ...QUIZ_TYPES.map((type) => ({
      id: type.id,
      label: type.label,
      count: QUIZ_QUESTIONS.filter((question) => question.type === type.id).length,
    })),
  ];
  if (activeMode === 'review') {
    modes.push({ id: 'review', label: '복습 중', count: controller.deck().length, disabled: true });
  }

  tabsEl.innerHTML = modes
    .map((mode) => {
      const isActive = activeMode === mode.id;
      return `
        <button
          type="button"
          class="mode-tab ${mode.tone || ''} ${isActive ? 'is-active' : ''}"
          aria-pressed="${isActive}"
          data-quiz-action="mode"
          data-mode="${mode.id}"
          ${mode.title ? `title="${escapeHtml(mode.title)}"` : ''}
          ${mode.disabled ? 'disabled' : ''}
        >${escapeHtml(mode.label)}<span class="mode-count">${escapeHtml(
          mode.text ?? String(mode.count)
        )}</span></button>
      `;
    })
    .join('');
}

/* ───────────────────────── 문제 ───────────────────────── */

function renderSentence(question, answered) {
  if (question.type === 'blank') {
    const [before = '', after = ''] = question.sentence.split('___');
    const blank = answered
      ? `<span class="q-blank is-filled">${escapeHtml(question.answer)}</span>`
      : '<span class="q-blank" aria-label="빈칸"></span>';
    return `<p class="q-sentence">${escapeHtml(before)}${blank}${escapeHtml(after)}</p>`;
  }

  const sentence = escapeHtml(question.sentence).replace(/\{\{(.+?)\}\}/g, '<span class="q-target">$1</span>');
  return `<p class="q-sentence">${sentence}</p>`;
}

function translationHtml(question) {
  const open = revealedTranslations.has(question.id);
  return `
    <div class="translation-row">
      <button type="button" class="translation-toggle" data-quiz-action="translation" aria-expanded="${open}">
        ${open ? '해석 숨기기' : '해석 보기'}
      </button>
      <p class="translation ${open ? '' : 'hidden'}">${escapeHtml(question.translation)}</p>
    </div>
  `;
}

function optionStateClass(index, correctIndex, record) {
  if (!record) return '';
  if (index === correctIndex) return 'is-correct';
  if (index === record.choiceIndex) return 'is-wrong';
  return 'is-dim';
}

function skillMarkClass(index, correctIndex, record) {
  if (!record) return '';
  if (index === correctIndex) return 'mark-correct';
  if (index === record.choiceIndex) return 'mark-wrong';
  return '';
}

function optionsHtml(question, record) {
  const correctIndex = correctOptionIndex(question);
  return shuffleOptions(question)
    .map((option, index) => {
      const stateClass = optionStateClass(index, correctIndex, record);
      const markClass = skillMarkClass(index, correctIndex, record);
      return `
        <button
          type="button"
          class="skill-option ${stateClass}"
          data-quiz-action="answer"
          data-choice="${index}"
          ${record ? 'disabled' : ''}
        >
          <span class="skill-key" aria-hidden="true">${index + 1}</span>
          <span class="skill-text">${escapeHtml(option.text)}</span>
          <span class="skill-mark ${markClass}" aria-hidden="true"></span>
        </button>
      `;
    })
    .join('');
}

function glossListHtml(question) {
  const correctIndex = correctOptionIndex(question);
  const items = shuffleOptions(question)
    .map((option, index) => {
      const isAnswer = index === correctIndex;
      return `
        <li class="${isAnswer ? 'is-answer' : ''}">
          <span class="gloss-letter">${index + 1}</span>
          <span class="gloss-text">${escapeHtml(option.text)}</span>
          <span class="gloss-meaning">${escapeHtml(option.gloss)}</span>
          ${isAnswer ? '<span class="gloss-badge">정답</span>' : ''}
        </li>
      `;
    })
    .join('');
  return `<ul class="gloss-list">${items}</ul>`;
}

function feedbackHead(question, record, event, wrongCount = 0) {
  if (record?.timedOut) {
    return {
      verdict: 'TIME UP!',
      tone: 'wrong',
      note: `시간 초과 · 집중력 −${BATTLE_RULES.playerHitDamage}`,
      detail: `정답은 ‘${escapeHtml(question.answer)}’`,
    };
  }
  if (record.correct) {
    const combo = event?.combo ?? 0;
    const bond = combo >= 2 ? ` · ${combo} COMBO` : '';
    return {
      verdict: 'HIT!',
      tone: 'correct',
      note: `${event ? `+${formatNumber(event.gained)} SCORE` : '정답'}${bond}`,
      detail: `정답은 ‘${escapeHtml(question.answer)}’`,
    };
  }
  const picked = shuffleOptions(question)[record.choiceIndex];
  return {
    verdict: 'MISS',
    tone: 'wrong',
    note: `집중력 −${BATTLE_RULES.playerHitDamage}${wrongCount > 0 ? ` · 누적 오답 ${wrongCount}회` : ''}`,
    detail: picked ? `고른 답 ‘${escapeHtml(picked.text)}’ · 정답은 ‘${escapeHtml(question.answer)}’` : `정답은 ‘${escapeHtml(question.answer)}’`,
  };
}

function feedbackHtml(question, record, event, wrongCount = 0) {
  if (!record) return '<div class="feedback-panel hidden" aria-live="polite"></div>';
  const head = feedbackHead(question, record, event, wrongCount);

  return `
    <div class="feedback-panel ${head.tone}" aria-live="polite">
      <div class="feedback-banner">
        <span class="feedback-verdict">${head.verdict}</span>
        <span class="feedback-score">${head.note}</span>
      </div>
      <p class="feedback-detail">${head.detail}</p>
      <ul class="feedback-meta">
        <li><span class="meta-label">뜻</span><span>${escapeHtml(question.word)} · ${escapeHtml(question.meaning)}</span></li>
        <li><span class="meta-label">예문</span><span>${escapeHtml(
          question.sentence.replace('___', question.answer).replace(/\{\{|\}\}/g, '')
        )}</span></li>
        <li><span class="meta-label">해석</span><span>${escapeHtml(question.translation)}</span></li>
        <li><span class="meta-label">유의어</span><span>${escapeHtml(question.related.synonyms)}</span></li>
        <li><span class="meta-label">반의어</span><span>${escapeHtml(question.related.antonyms)}</span></li>
      </ul>
      <p class="feedback-tip"><span class="meta-label">POINT</span><span>${escapeHtml(question.tip)}</span></p>
      ${glossListHtml(question)}
    </div>
  `;
}

function timerHtml(question) {
  const limit = timeLimitFor(question);
  return `
    <div class="timer-track" aria-hidden="true"><span class="timer-fill" id="timerFill"></span></div>
    <div class="timer-pill" id="timerPill">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
      <span id="timerText">${limit}초 / ${limit}초</span>
    </div>
  `;
}

function renderQuestion(controller, event, { defeat = false } = {}) {
  const container = document.getElementById('quizMain');
  if (!container) return;

  const question = controller.current();
  const record = controller.answerAt(question.id);
  const wrongCount = controller.lifetimeCountFor(question.id);
  const { total } = controller.stats();
  const { index } = controller.state;
  const isLast = index >= total - 1;
  const type = QUIZ_TYPES.find((entry) => entry.id === question.type);

  container.innerHTML = `
    <div class="round-row">
      <div class="round-left">
        <span class="round-pill">ROUND <b>${index + 1}</b><span> / ${total}</span></span>
        <span class="round-type type-${question.type}">${escapeHtml(question.typeLabel)}</span>
        <span class="round-day">${escapeHtml(question.day)}</span>
        ${wrongBadgeHtml(wrongCount)}
      </div>
      ${timerHtml(question)}
    </div>
    <div class="question-card ${record ? 'is-locked' : ''}">
      <span class="q-watermark" aria-hidden="true">Q${index + 1}</span>
      <p class="question-hint">${escapeHtml(type.hint)}</p>
      ${question.type === 'blank' ? '' : `<div class="q-word">${escapeHtml(question.word)}</div>`}
      ${renderSentence(question, Boolean(record))}
      ${translationHtml(question)}
    </div>
    <div class="skill-grid" role="group" aria-label="보기 선택">
      ${optionsHtml(question, record)}
    </div>
    ${feedbackHtml(question, record, event, wrongCount)}
    <div class="arena-actions">
      <span class="action-hint">${record ? '해설을 읽고 다음 문제로' : '제한 시간 안에 정답을 고르세요'}</span>
      <button type="button" class="arena-btn btn-attack" data-quiz-action="next" ${record ? '' : 'disabled'}>
        ${defeat ? '패배 결과 보기' : isLast ? '결과 보기' : '다음 문제'}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>
      </button>
    </div>
  `;
}

/* ───────────────────────── 결과 ───────────────────────── */

function statCard(label, value, hint = '') {
  return `
    <div class="result-stat">
      <dt>${escapeHtml(label)}</dt>
      <dd>${escapeHtml(value)}</dd>
      ${hint ? `<span class="result-hint">${escapeHtml(hint)}</span>` : ''}
    </div>
  `;
}

function renderResult(controller, battle, meta) {
  const container = document.getElementById('quizMain');
  if (!container) return;

  const { total, answered, correct } = controller.stats();
  const accuracy = accuracyOf(correct, answered - correct);
  const allDone = answered === total;
  const perfect = allDone && correct === total && battle.hp > 0;
  const defeat = battle.hp === 0 && !allDone;
  const cleared = allDone;
  const rank = rankFor({ accuracy, cleared });
  const reviewCount = controller.reviewList().length;
  const lifetimeCount = controller.lifetimeCount();
  const isReviewMode = controller.mode() === 'review';
  const remaining = total - answered;

  const tone = defeat ? 'defeat' : perfect ? 'perfect' : 'clear';
  const title = defeat ? 'GAME OVER' : perfect ? 'PERFECT CLEAR' : cleared ? 'STAGE CLEAR' : 'PAUSED';
  const subtitle = defeat
    ? `집중력이 모두 소모됐습니다. ${remaining}문제가 남아 있어요.`
    : perfect
      ? '한 문제도 놓치지 않고 스테이지를 모두 통과했습니다.'
      : cleared
        ? `${total - correct}문제는 다시 한 번 볼까요?`
        : '아직 풀지 않은 문제가 있습니다.';

  container.innerHTML = `
    <div class="result-screen ${tone}">
      <p class="result-kicker">${defeat ? 'CHALLENGE FAILED' : cleared ? 'CHALLENGE COMPLETE' : 'CHALLENGE PAUSED'}</p>
      <h2 class="result-title"><span>${title}</span></h2>
      <p class="result-subtitle">${escapeHtml(subtitle)}</p>
      ${meta?.newBest ? '<span class="result-record">NEW BEST</span>' : ''}
      <div class="result-rank" aria-label="등급 ${rank}"><span>RANK</span><strong>${rank}</strong></div>
      <dl class="result-stats">
        ${statCard('SCORE', formatNumber(battle.score), meta?.previousBest ? `BEST ${formatNumber(battle.records.bestScore)}` : '')}
        ${statCard('정답', `${correct} / ${total}`, `정답률 ${percent(accuracy)}`)}
        ${statCard('MAX COMBO', `${battle.maxCombo}`, '연속 정답')}
        ${statCard('집중력', `${formatNumber(battle.hp)}`, `${formatNumber(battle.maxHp)} 중`)}
      </dl>
      <div class="arena-actions result-actions">
        ${
          defeat
            ? '<button type="button" class="arena-btn btn-attack" data-quiz-action="revive">집중력 회복하고 이어서 도전</button>'
            : `<button type="button" class="arena-btn btn-attack" data-quiz-action="restart">${
                isReviewMode ? '복습 문제 다시 풀기' : '이 유형 다시 풀기'
              }</button>`
        }
        <button type="button" class="arena-btn btn-ghost" data-quiz-action="retry-wrong" ${reviewCount ? '' : 'disabled'}>
          틀린 문제만 다시 풀기${reviewCount ? ` (${reviewCount})` : ''}
        </button>
        <button type="button" class="arena-btn btn-ghost" data-quiz-action="lifetime" ${lifetimeCount ? '' : 'disabled'}>
          누적 오답풀기${lifetimeCount ? ` (${lifetimeCount})` : ''}
        </button>
        <button type="button" class="arena-btn btn-quiet" data-quiz-action="restart">기록 지우고 새 배틀</button>
      </div>
    </div>
  `;
}

/* ───────────────────────── 사이드 ───────────────────────── */

function reviewItemHtml({ question, record, correctIndex }, wrongCount = 0) {
  const picked = record.timedOut ? null : shuffleOptions(question)[record.choiceIndex];
  const answerOption = shuffleOptions(question)[correctIndex];
  return `
    <li class="review-item">
      <span class="round-type type-${question.type}">${escapeHtml(question.typeShort)}</span>
      <div class="review-body">
        <span class="review-word">${escapeHtml(question.word)}</span>
        <span class="review-line">
          내 답 <s>${escapeHtml(record.timedOut ? '시간 초과' : picked ? picked.text : '-')}</s>
          <span class="review-answer">→ ${escapeHtml(answerOption ? answerOption.text : '-')}</span>
        </span>
        ${wrongBadgeHtml(wrongCount, 'is-inline')}
      </div>
    </li>
  `;
}

function weakListHtml(words) {
  if (!words.length) {
    return '<li class="weak-empty">아직 누적 오답이 없습니다.<br />틀린 문제·시간 초과가 여기에 영구로 쌓입니다.</li>';
  }

  return words
    .slice(0, 6)
    .map((word) => {
      const types = [
        word.types.blank ? `빈칸 ${word.types.blank}` : '',
        word.types.synonym ? `유의어 ${word.types.synonym}` : '',
        word.types.antonym ? `반의어 ${word.types.antonym}` : '',
      ]
        .filter(Boolean)
        .join(' · ');
      return `
        <li class="weak-item">
          <span class="weak-word">${escapeHtml(word.word)}</span>
          <span class="weak-meta">${escapeHtml(types || word.meaning)}</span>
          ${wrongBadgeHtml(word.wrongCount)}
        </li>
      `;
    })
    .join('');
}

function renderSide(controller, battle) {
  const sideEl = document.getElementById('quizSide');
  if (!sideEl) return;

  const { total, answered, correct } = controller.summary();
  const accuracy = accuracyOf(correct, answered - correct);
  const review = controller.reviewList();
  const lifetimeCount = controller.lifetimeCount();
  const weakWords = controller.weakWords();
  const clearLabel =
    controller.mode() === 'review'
      ? '복습 기록 지우기'
      : controller.mode() === 'lifetime'
        ? '이번 판 기록 지우기'
        : '현재 유형 기록 지우기';

  const reviewItems = review.length
    ? review
        .map((item) => reviewItemHtml(item, controller.lifetimeCountFor(item.question.id)))
        .join('')
    : '<li class="review-empty">아직 틀린 문제가 없습니다.<br />틀린 문제는 여기에 모아 둡니다.</li>';

  sideEl.innerHTML = `
    <div class="side-head">
      <h2>배틀 기록</h2>
      <span class="side-sub">틀린 문제 ${review.length}</span>
    </div>
    <dl class="side-stats">
      <div><dt>SCORE</dt><dd>${formatNumber(battle.score)}</dd></div>
      <div><dt>MAX COMBO</dt><dd>${battle.maxCombo}</dd></div>
      <div><dt>정답률</dt><dd>${percent(accuracy)}</dd></div>
    </dl>
    <p class="side-progress"><span>진행</span><b>${answered} / ${total}</b></p>
    <p class="side-record">최고 기록 <b>${formatNumber(battle.records?.bestScore || 0)}</b><span>·</span>최대 콤보 <b>${battle.records?.maxCombo || 0}</b></p>
    <ul class="review-list">${reviewItems}</ul>
    <section class="weak-block" aria-label="누적 오답 취약 단어">
      <div class="weak-head">
        <h3>누적 오답 · 취약 단어</h3>
        <span class="weak-total">문항 ${lifetimeCount}개</span>
      </div>
      <ul class="weak-list">${weakListHtml(weakWords)}</ul>
      <p class="weak-note">누적 오답은 ‘기록 지우기’로도 사라지지 않습니다.</p>
    </section>
    <div class="side-actions">
      <button type="button" class="arena-btn btn-ghost arena-btn-sm" data-quiz-action="lifetime" title="누적 오답이 많은 문제부터 풀기">
        오답풀기 (${lifetimeCount})
      </button>
      <button type="button" class="arena-btn btn-ghost arena-btn-sm" data-quiz-action="retry-wrong" ${review.length ? '' : 'disabled'}>
        틀린 문제만 다시 풀기${review.length ? ` (${review.length})` : ''}
      </button>
      <button type="button" class="arena-btn btn-quiet arena-btn-sm" data-quiz-action="restart">${clearLabel}</button>
    </div>
  `;
}

/* ───────────────────────── 누적 오답 없음 안내 ───────────────────────── */

function renderLifetimeEmpty(controller) {
  const container = document.getElementById('quizMain');
  if (!container) return;

  container.innerHTML = `
    <div class="empty-notice">
      <p class="empty-kicker">WRONG NOTE</p>
      <h2 class="empty-title">아직 누적된 오답이 없어요</h2>
      <p class="empty-body">
        문제를 틀리거나 시간이 초과되면 그 횟수가 이 브라우저에 영구로 쌓입니다.<br />
        한 번 쌓인 누적 오답은 ‘기록 지우고 새 배틀’로도 지워지지 않아요.
      </p>
      <div class="empty-actions">
        <button type="button" class="arena-btn btn-attack" data-quiz-action="close-lifetime-empty">일반 모드로 돌아가기</button>
      </div>
      <p class="empty-note">현재 모드: ${escapeHtml(STAGES[controller.mode()] || STAGES.all)}</p>
    </div>
  `;
}

/* ───────────────────────── 공개 API ──────────────────────── */

export function renderQuiz(controller, battle, context = {}) {
  renderModeTabs(controller);
  const progress = controller.stats();
  renderStageHead(controller, battle);
  renderHud(battle, progress);

  if (context.lifetimeEmpty) {
    renderLifetimeEmpty(controller);
  } else if (controller.isFinished() || context.defeat) {
    renderResult(controller, battle, context);
  } else {
    renderQuestion(controller, context.event, { defeat: battle.hp === 0 });
  }
  renderSide(controller, battle);
}

export function toggleTranslation(questionId) {
  if (revealedTranslations.has(questionId)) {
    revealedTranslations.delete(questionId);
    return false;
  }
  revealedTranslations.add(questionId);
  return true;
}

export function resetTranslations() {
  revealedTranslations.clear();
}
