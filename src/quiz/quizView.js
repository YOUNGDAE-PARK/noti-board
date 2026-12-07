import { escapeHtml } from '../board/utils.js';
import {
  DIFFICULTY_LABELS,
  QUIZ_BOOKS,
  QUIZ_TYPES,
  SYNTAX_CATALOG,
  buildDeck,
  correctOptionIndex,
  getQuestion,
  getSetsForBook,
  shuffleOptions,
} from './data.js';
import { BATTLE_RULES, accuracyOf, comboMultiplier, rankFor, timeLimitFor } from './battle.js';
import { lookupWord } from './glossary.js';
import { isSpeechSupported } from './speech.js';

const revealedTranslations = new Set();

const MODE_LABELS = {
  all: '전체 혼합',
  blank: '문장 빈칸',
  synonym: '유의어·구문',
  antonym: '반의어',
  review: '오답풀기',
  lifetime: '누적오답풀기',
};

const DISTRACTOR_LABELS = {
  antonym: '반대 의미 함정',
  confusable: '혼동어 함정',
  'pos-trap': '품사·어형 함정',
  'context-mismatch': '문맥 불일치',
  'near-synonym': '유의어 방향 함정',
  'syntax-trap': '구문 오독 함정',
};

function wrongBadgeHtml(count, extraClass = '') {
  const value = Number(count) || 0;
  if (value <= 0) return '';
  return `<span class="wrong-badge ${extraClass}" title="오답 노트에 자동 저장된 횟수">오답 ${value}회</span>`;
}

function difficultyBadgeHtml(difficulty) {
  const label = DIFFICULTY_LABELS[difficulty] || '중';
  const seconds = BATTLE_RULES.timeLimitsByDifficulty[difficulty] ?? BATTLE_RULES.fallbackTimeLimit;
  return `<span class="diff-badge diff-${escapeHtml(difficulty || 'medium')}" title="고1~고3 난이도별 제한 시간">난이도 ${escapeHtml(label)} · ${seconds}초</span>`;
}

const numberFormat = new Intl.NumberFormat('ko-KR');

function formatNumber(value) {
  return numberFormat.format(Math.max(0, Math.round(Number(value) || 0)));
}

function percent(value) {
  return `${Math.round(Math.min(Math.max(Number(value) || 0, 0), 100))}%`;
}

function safeDomId(value) {
  return String(value).replace(/[^a-zA-Z0-9_-]/g, '_');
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
  if (stage) {
    const set = controller.currentSet();
    const book = controller.currentBook();
    const modeLabel = MODE_LABELS[controller.mode()] || MODE_LABELS.all;
    if (controller.mode() === 'lifetime' || controller.mode() === 'review') {
      stage.textContent = `${book?.shortTitle || ''} · ${modeLabel}`;
    } else {
      const seqLabel = controller.isSequential() ? '순차' : '선택';
      stage.textContent = `${book?.shortTitle || ''} · ${set?.label || 'Day 01'} (${seqLabel}) · ${modeLabel}`;
    }
  }

  const round = document.getElementById('roundBadge');
  if (round) {
    const total = controller.deck().length;
    const index = Math.min(controller.state.index + 1, total);
    round.textContent = total > 0 ? `Q ${index} / ${total}` : 'Q 0 / 0';
  }

  const score = document.getElementById('scoreValue');
  if (score) score.textContent = formatNumber(battle.score);
  const best = document.getElementById('bestScore');
  if (best) best.textContent = formatNumber(battle.records?.bestScore || 0);
}

/* ───────────────────────── 단어장 · 세트 · 유형 ───────────────────────── */

function renderBookAndSetBar(controller) {
  const bookEl = document.getElementById('quizBookTabs');
  const setEl = document.getElementById('quizSetBar');
  if (bookEl) {
    const activeBookId = controller.bookId();
    bookEl.innerHTML = QUIZ_BOOKS.map((book) => {
      const isActive = book.id === activeBookId;
      return `
        <button
          type="button"
          class="book-tab ${isActive ? 'is-active' : ''} ${book.available ? '' : 'is-upcoming'}"
          aria-pressed="${isActive}"
          data-quiz-action="book"
          data-book-id="${escapeHtml(book.id)}"
          ${book.available ? '' : 'disabled'}
          title="${escapeHtml(book.description)}"
        >
          <span class="book-title">${escapeHtml(book.title)}</span>
          <span class="book-meta">${book.available ? `${getSetsForBook(book.id).length}세트 활성` : '구축 예정'}</span>
        </button>
      `;
    }).join('');
  }

  if (setEl) {
    const sets = getSetsForBook(controller.bookId());
    const isSeq = controller.isSequential();
    const activeSetId = controller.activeSetId();

    const seqButton = `
      <button
        type="button"
        class="set-pill set-seq ${isSeq ? 'is-active' : ''}"
        aria-pressed="${isSeq}"
        data-quiz-action="set"
        data-set-id=""
        title="세트를 고르지 않으면 Day 01부터 순차적으로 풀이합니다"
      >순차 풀이</button>
    `;

    const setButtons = sets
      .map((set) => {
        const isSelected = !isSeq && controller.selectedSetId() === set.id;
        const isCurrent = activeSetId === set.id;
        const st = controller.setStats(set.id);
        const done = st.total > 0 && st.answered >= st.total;
        return `
          <button
            type="button"
            class="set-pill ${isSelected ? 'is-active' : ''} ${isCurrent ? 'is-current' : ''} ${done ? 'is-done' : ''}"
            aria-pressed="${isSelected}"
            data-quiz-action="set"
            data-set-id="${escapeHtml(set.id)}"
            title="${escapeHtml(set.label)} (${set.wordCount}단어 · ${st.answered}/${st.total}문항)"
          >
            <span>${escapeHtml(set.label)}</span>
            <span class="set-progress">${st.answered}/${st.total}</span>
          </button>
        `;
      })
      .join('');

    setEl.innerHTML = `<span class="set-bar-label">1일치 세트</span>${seqButton}${setButtons}`;
  }
}

function renderModeTabs(controller) {
  const tabsEl = document.getElementById('quizModeTabs');
  if (!tabsEl) return;

  const activeMode = controller.mode();
  const lifetimeCount = controller.lifetimeCount();
  const setPool = buildDeck({ bookId: controller.bookId(), setId: controller.activeSetId(), mode: 'all' });

  const modes = [
    { id: 'all', label: '전체 혼합', count: setPool.length },
    {
      id: 'lifetime',
      label: '누적오답풀기',
      count: lifetimeCount,
      text: `(${lifetimeCount})`,
      tone: 'is-wrongbook',
      title: '오답 노트에 저장된 문제 다시 풀기 · 리스트에서 직접 삭제할 수 있습니다',
    },
    ...QUIZ_TYPES.map((type) => ({
      id: type.id,
      label: type.label,
      count: setPool.filter((question) => question.type === type.id).length,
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

function renderInteractiveText(rawText) {
  const parts = String(rawText || '').split(/([A-Za-z]+(?:-[A-Za-z]+)*)/);
  return parts
    .map((part, idx) => {
      if (idx % 2 === 1 && lookupWord(part)) {
        return `<button type="button" class="q-word-token" data-quiz-word="${escapeHtml(part)}">${escapeHtml(part)}</button>`;
      }
      return escapeHtml(part);
    })
    .join('');
}

function renderQuestionHint(type) {
  if (!type) return '';
  const text = type.hint || '';
  const key = type.hintHighlight || '';
  const idx = key ? text.indexOf(key) : -1;
  if (idx < 0) return `<p class="question-hint">${escapeHtml(text)}</p>`;
  const before = text.slice(0, idx);
  const after = text.slice(idx + key.length);
  return `<p class="question-hint">${escapeHtml(before)}<mark class="hint-key is-${escapeHtml(type.id)}">${escapeHtml(key)}</mark>${escapeHtml(after)}</p>`;
}

function renderSentence(question, answered) {
  if (question.type === 'blank') {
    const [before = '', after = ''] = question.sentence.split('___');
    const blank = answered
      ? `<span class="q-blank is-filled">${escapeHtml(question.answer)}</span>`
      : '<span class="q-blank" aria-label="빈칸"></span>';
    return `<p class="q-sentence" lang="en">${renderInteractiveText(before)}${blank}${renderInteractiveText(after)}</p>`;
  }

  const segments = String(question.sentence || '').split(/(\{\{.+?\}\})/g);
  const html = segments
    .map((seg) => {
      if (seg.startsWith('{{') && seg.endsWith('}}')) {
        const inner = seg.slice(2, -2);
        return `<span class="q-target">${answered ? renderInteractiveText(inner) : escapeHtml(inner)}</span>`;
      }
      return renderInteractiveText(seg);
    })
    .join('');
  return `<p class="q-sentence" lang="en">${html}</p>`;
}

function translationHtml(question, { speechRate = 1, speaking = false } = {}) {
  const open = revealedTranslations.has(question.id);
  const supported = isSpeechSupported();
  const speakerIcon =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';

  return `
    <div class="translation-row">
      <div class="card-tools">
        <button type="button" class="translation-toggle" data-quiz-action="translation" aria-expanded="${open}">
          ${open ? '해석 숨기기' : '해석 보기'}
        </button>
        <div class="speech-controls">
          <button
            type="button"
            id="speakSentenceBtn"
            class="card-tool-btn speech-btn ${speaking ? 'is-speaking' : ''}"
            data-quiz-action="speak-sentence"
            aria-pressed="${speaking}"
            ${supported ? '' : 'disabled'}
            title="${supported ? '영어 문장 듣기 (단축키 S)' : '이 브라우저는 음성 합성을 지원하지 않습니다'}"
          >
            ${speakerIcon}
            <span class="speech-label">${speaking ? '읽기 정지' : '문장 듣기'}</span>
          </button>
          <button
            type="button"
            id="speechRateBtn"
            class="card-tool-btn speech-rate-btn"
            data-quiz-action="cycle-speech-rate"
            aria-label="음성 속도 변경 (현재 ${speechRate}배속)"
            ${supported ? '' : 'disabled'}
            title="음성 속도 전환 (0.85x / 1x / 1.15x)"
          >${speechRate}x</button>
        </div>
      </div>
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
          <span class="skill-text" lang="en">${escapeHtml(option.text)}</span>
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
      const trapLabel = option.distractorType ? DISTRACTOR_LABELS[option.distractorType] || option.distractorType : '';
      return `
        <li class="${isAnswer ? 'is-answer' : ''}">
          <span class="gloss-letter">${index + 1}</span>
          <span class="gloss-text" lang="en">${escapeHtml(option.text)}</span>
          <span class="gloss-meaning">${escapeHtml(option.gloss)}${trapLabel ? ` <em>(${escapeHtml(trapLabel)})</em>` : ''}</span>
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
      note: `시간 초과 · 집중력 −${BATTLE_RULES.playerHitDamage}${wrongCount > 0 ? ` · 오답노트 ${wrongCount}회` : ''}`,
      detail: `정답은 ‘${escapeHtml(question.answer)}’`,
    };
  }
  if (record.correct) {
    const combo = event?.combo ?? 0;
    const bond = combo >= 2 ? ` · ${combo} COMBO` : '';
    const extNote = record.extended ? ' · 연장 사용(스피드 보너스 제외)' : '';
    return {
      verdict: 'HIT!',
      tone: 'correct',
      note: `${event ? `+${formatNumber(event.gained)} SCORE` : '정답'}${bond}${extNote}`,
      detail: `정답은 ‘${escapeHtml(question.answer)}’`,
    };
  }
  const picked = shuffleOptions(question)[record.choiceIndex];
  return {
    verdict: 'MISS',
    tone: 'wrong',
    note: `집중력 −${BATTLE_RULES.playerHitDamage}${wrongCount > 0 ? ` · 오답노트 ${wrongCount}회` : ''}`,
    detail: picked
      ? `고른 답 ‘${escapeHtml(picked.text)}’ · 정답은 ‘${escapeHtml(question.answer)}’`
      : `정답은 ‘${escapeHtml(question.answer)}’`,
  };
}

function syntaxBadgesHtml(syntaxCodes) {
  if (!Array.isArray(syntaxCodes) || syntaxCodes.length === 0) return '';
  return syntaxCodes
    .map((code) => {
      const info = SYNTAX_CATALOG[code];
      const title = info ? `${info.category}: ${info.name}` : code;
      return `<span class="syntax-chip" title="${escapeHtml(title)}">${escapeHtml(code)}${info ? ` ${escapeHtml(info.name)}` : ''}</span>`;
    })
    .join('');
}

function formatRelated(list) {
  if (Array.isArray(list)) return list.length ? list.join(', ') : '없음';
  return list || '없음';
}

function feedbackHtml(question, record, event, wrongCount = 0) {
  if (!record) return '<div class="feedback-panel hidden" aria-live="polite"></div>';
  const head = feedbackHead(question, record, event, wrongCount);
  const syntaxBadges = syntaxBadgesHtml(question.syntaxCodes);

  return `
    <div class="feedback-panel ${head.tone}" aria-live="polite">
      <div class="feedback-banner">
        <span class="feedback-verdict">${head.verdict}</span>
        <span class="feedback-score">${head.note}</span>
      </div>
      <p class="feedback-detail">${head.detail}</p>
      <ul class="feedback-meta">
        <li><span class="meta-label">뜻</span><span><span lang="en">${escapeHtml(question.word)}</span> · ${escapeHtml(question.meaning)}</span></li>
        <li><span class="meta-label">예문</span><span lang="en">${escapeHtml(
          question.sentence.replace('___', question.answer).replace(/\{\{|\}\}/g, '')
        )}</span></li>
        <li><span class="meta-label">해석</span><span>${escapeHtml(question.translation)}</span></li>
        ${
          syntaxBadges || question.syntaxNote
            ? `<li><span class="meta-label">구문</span><span>${syntaxBadges} ${escapeHtml(question.syntaxNote)}</span></li>`
            : ''
        }
        ${
          question.etymology
            ? `<li><span class="meta-label">어원</span><span>${escapeHtml(question.etymology.breakdown)} — ${escapeHtml(question.etymology.note)}</span></li>`
            : ''
        }
        <li><span class="meta-label">유의어</span><span lang="en">${escapeHtml(formatRelated(question.related?.synonyms))}</span></li>
        <li><span class="meta-label">반의어</span><span lang="en">${escapeHtml(formatRelated(question.related?.antonyms))}</span></li>
      </ul>
      <p class="feedback-tip"><span class="meta-label">POINT</span><span>${escapeHtml(question.tip)}</span></p>
      ${glossListHtml(question)}
    </div>
  `;
}

function renderTopTimerControls(controller, battle, { started = true, defeat = false, lifetimeEmpty = false } = {}) {
  const bar = document.getElementById('topTimerBar');
  const extendBtn = document.getElementById('extendBtn');
  const question = controller.current();
  const record = question ? controller.answerAt(question.id) : null;
  const extended = question ? controller.isExtended(question.id) : false;
  const isActiveQuestion =
    started && !lifetimeEmpty && !defeat && !controller.isFinished() && Boolean(question) && !record;

  if (bar) {
    bar.classList.toggle('is-active', isActiveQuestion);
  }
  if (!extendBtn) return;

  const canExtend = isActiveQuestion && !extended && battle.extensionsLeft > 0;
  extendBtn.disabled = !canExtend;
  extendBtn.classList.toggle('is-used', Boolean(isActiveQuestion && extended));
  const countEl = extendBtn.querySelector('.extend-count');
  if (countEl) {
    countEl.textContent = `(${battle.extensionsLeft}/${BATTLE_RULES.maxExtensionsPerSet})`;
  }
}

function renderQuestion(controller, battle, event, { defeat = false, speechRate = 1, speaking = false } = {}) {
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
        ${difficultyBadgeHtml(question.difficulty)}
        <span class="round-day">${escapeHtml(question.day)}</span>
        ${wrongBadgeHtml(wrongCount)}
      </div>
    </div>
    <div class="question-card ${record ? 'is-locked' : ''}">
      <span class="q-watermark" aria-hidden="true">Q${index + 1}</span>
      ${renderQuestionHint(type)}
      ${question.type === 'blank' ? '' : `<div class="q-word" lang="en">${escapeHtml(question.word)}</div>`}
      ${renderSentence(question, Boolean(record))}
      ${translationHtml(question, { speechRate, speaking })}
    </div>
    <div class="skill-grid" role="group" aria-label="보기 선택">
      ${optionsHtml(question, record)}
    </div>
    ${feedbackHtml(question, record, event, wrongCount)}
    <div class="arena-actions">
      <span class="action-hint">${record ? '해설과 구문 포인트를 확인하고 다음 문제로' : '제한 시간 안에 정답을 고르세요 (연장 키: E)'}</span>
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
  const nextSet = controller.nextSet();
  const remaining = total - answered;

  const tone = defeat ? 'defeat' : perfect ? 'perfect' : 'clear';
  const title = defeat ? 'GAME OVER' : perfect ? 'PERFECT CLEAR' : cleared ? 'STAGE CLEAR' : 'PAUSED';
  const subtitle = defeat
    ? `집중력이 모두 소모됐습니다. ${remaining}문제가 남아 있어요.`
    : perfect
      ? '한 문제도 놓치지 않고 1일치 세트를 모두 통과했습니다.'
      : cleared
        ? `${total - correct}문제는 오답 노트에서 다시 점검해 볼까요?`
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
        ${statCard('남은 연장', `${battle.extensionsLeft} / ${BATTLE_RULES.maxExtensionsPerSet}`, `집중력 ${formatNumber(battle.hp)}`)}
      </dl>
      <div class="arena-actions result-actions">
        ${
          defeat
            ? '<button type="button" class="arena-btn btn-attack" data-quiz-action="revive">집중력 회복하고 이어서 도전</button>'
            : nextSet && controller.mode() !== 'lifetime' && controller.mode() !== 'review'
              ? `<button type="button" class="arena-btn btn-attack" data-quiz-action="next-set">다음 세트 풀기 (${escapeHtml(nextSet.label)})</button>`
              : `<button type="button" class="arena-btn btn-attack" data-quiz-action="restart">${
                  isReviewMode ? '복습 문제 다시 풀기' : '이 세트 다시 풀기'
                }</button>`
        }
        <button type="button" class="arena-btn btn-ghost" data-quiz-action="retry-wrong" ${reviewCount ? '' : 'disabled'}>
          오답풀기 (${reviewCount})
        </button>
        <button type="button" class="arena-btn btn-ghost" data-quiz-action="lifetime" ${lifetimeCount ? '' : 'disabled'}>
          누적오답풀기 (${lifetimeCount})
        </button>
        <button type="button" class="arena-btn btn-quiet" data-quiz-action="restart">기록 지우고 새 배틀</button>
      </div>
    </div>
  `;
}

/* ───────────────────────── 사이드 (배틀 기록 + 삭제 가능한 오답 노트) ───────────────────────── */

function reviewItemHtml({ question, record, correctIndex }, wrongCount = 0) {
  const picked = record.timedOut ? null : shuffleOptions(question)[record.choiceIndex];
  const answerOption = shuffleOptions(question)[correctIndex];
  return `
    <li class="review-item">
      <span class="round-type type-${question.type}">${escapeHtml(question.typeShort)}</span>
      <div class="review-body">
        <span class="review-word" lang="en">${escapeHtml(question.word)}</span>
        <span class="review-line">
          내 답 <s>${escapeHtml(record.timedOut ? '시간 초과' : picked ? picked.text : '-')}</s>
          <span class="review-answer">→ <span lang="en">${escapeHtml(answerOption ? answerOption.text : '-')}</span></span>
        </span>
        ${wrongBadgeHtml(wrongCount, 'is-inline')}
      </div>
    </li>
  `;
}

function wrongNoteListHtml(entries, selectedIds) {
  if (!entries.length) {
    return '<li class="weak-empty">저장된 오답이 없습니다.<br />틀린 문제·시간 초과가 자동으로 쌓이며 직접 삭제할 수 있습니다.</li>';
  }

  return entries
    .map((entry) => {
      const q = getQuestion(entry.questionId);
      if (!q) return '';
      const domId = `wn-${safeDomId(entry.questionId)}`;
      const checked = selectedIds.has(entry.questionId);
      const diffLabel = DIFFICULTY_LABELS[q.difficulty] || '중';
      const syntaxText = q.syntaxCodes?.length ? q.syntaxCodes.join('·') : '기본';
      return `
        <li class="weak-item">
          <input
            type="checkbox"
            class="weak-check"
            id="${domId}"
            data-quiz-action="toggle-note-select"
            data-question-id="${escapeHtml(entry.questionId)}"
            ${checked ? 'checked' : ''}
          />
          <label class="weak-label" for="${domId}">
            <span class="weak-word" lang="en">${escapeHtml(q.word)}</span>
            <span class="weak-meta">${escapeHtml(q.day)} · ${escapeHtml(q.typeShort)} · 난이도 ${escapeHtml(diffLabel)} · ${escapeHtml(syntaxText)}</span>
          </label>
          ${wrongBadgeHtml(entry.wrongCount)}
          <button
            type="button"
            class="weak-del-btn"
            data-quiz-action="dismiss-note"
            data-question-id="${escapeHtml(entry.questionId)}"
            aria-label="${escapeHtml(`${q.word} ${q.typeShort} 오답 삭제`)}"
            title="오답 목록에서 삭제"
          >삭제</button>
        </li>
      `;
    })
    .join('');
}

function renderSide(controller, battle, selectedNoteIds = new Set()) {
  const sideEl = document.getElementById('quizSide');
  if (!sideEl) return;

  const { total, answered, correct } = controller.summary();
  const accuracy = accuracyOf(correct, answered - correct);
  const review = controller.reviewList();
  const wrongNotes = controller.wrongNoteList();
  const lifetimeCount = wrongNotes.length;
  const analytics = controller.lifetime.analyticsSummary();
  const selectedCount = wrongNotes.filter((e) => selectedNoteIds.has(e.questionId)).length;

  const clearLabel =
    controller.mode() === 'review'
      ? '복습 기록 지우기'
      : controller.mode() === 'lifetime'
        ? '이번 판 기록 지우기'
        : '현재 세트 기록 지우기';

  const reviewItems = review.length
    ? review.map((item) => reviewItemHtml(item, controller.lifetimeCountFor(item.question.id))).join('')
    : '<li class="review-empty">이번 세트에서 틀린 문제가 아직 없습니다.</li>';

  sideEl.innerHTML = `
    <div class="side-head">
      <h2>배틀 기록</h2>
      <span class="side-sub">이번 세트 오답 ${review.length}</span>
    </div>
    <dl class="side-stats">
      <div><dt>SCORE</dt><dd>${formatNumber(battle.score)}</dd></div>
      <div><dt>MAX COMBO</dt><dd>${battle.maxCombo}</dd></div>
      <div><dt>정답률</dt><dd>${percent(accuracy)}</dd></div>
    </dl>
    <p class="side-progress"><span>세트 진행</span><b>${answered} / ${total}</b></p>
    <p class="side-record">최고 <b>${formatNumber(battle.records?.bestScore || 0)}</b><span>·</span>연장 남음 <b>${battle.extensionsLeft}/${BATTLE_RULES.maxExtensionsPerSet}</b></p>
    <ul class="review-list">${reviewItems}</ul>
    <section class="weak-block" aria-label="저장된 오답 노트">
      <div class="weak-head">
        <h3>오답 노트 (자동 저장)</h3>
        <span class="weak-total">활성 ${lifetimeCount}문항</span>
      </div>
      <div class="weak-toolbar">
        <button type="button" class="arena-btn btn-quiet arena-btn-xs" data-quiz-action="dismiss-selected" ${selectedCount ? '' : 'disabled'}>
          선택 삭제${selectedCount ? ` (${selectedCount})` : ''}
        </button>
        <button type="button" class="arena-btn btn-quiet arena-btn-xs" data-quiz-action="export-analytics" ${analytics.totalErrorEvents ? '' : 'disabled'}>
          분석 JSON 복사
        </button>
      </div>
      <ul class="weak-list">${wrongNoteListHtml(wrongNotes, selectedNoteIds)}</ul>
      <p class="weak-note">삭제해도 과거 학습 분석 로그(${analytics.totalErrorEvents}건${analytics.avgReadingWpm ? ` · 평균 ${analytics.avgReadingWpm} WPM` : ''})는 유지됩니다.</p>
    </section>
    <div class="side-actions">
      <button type="button" class="arena-btn btn-ghost arena-btn-sm" data-quiz-action="retry-wrong" ${review.length ? '' : 'disabled'}>
        오답풀기 (${review.length})
      </button>
      <button type="button" class="arena-btn btn-ghost arena-btn-sm" data-quiz-action="lifetime" title="오답 노트에 저장된 문제부터 풀기">
        누적오답풀기 (${lifetimeCount})
      </button>
      <button type="button" class="arena-btn btn-quiet arena-btn-sm" data-quiz-action="restart">${clearLabel}</button>
    </div>
  `;
}

/* ───────────────────────── 오답 없음 안내 ───────────────────────── */

function renderReadyScreen(controller, battle) {
  const container = document.getElementById('quizMain');
  if (!container) return;

  const book = controller.currentBook();
  const set = controller.currentSet();
  const mode = controller.mode();
  const modeLabel = MODE_LABELS[mode] || MODE_LABELS.all;
  const { total, answered } = controller.stats();
  const isResume = answered > 0 && answered < total;

  const stageTitle =
    mode === 'lifetime' || mode === 'review'
      ? `${book?.shortTitle || '단어장'} · ${modeLabel}`
      : `${book?.shortTitle || '단어장'} · ${set?.label || 'Day 01'} (${modeLabel})`;

  const progressPill = isResume
    ? `진행 중 ${answered} / ${total}문항`
    : `총 ${total}문항`;

  const focusPill =
    battle.hp < battle.maxHp
      ? `<span class="ready-pill is-focus">집중력 ${formatNumber(battle.hp)} / ${formatNumber(battle.maxHp)}</span>`
      : '';

  container.innerHTML = `
    <div class="ready-screen">
      <p class="ready-kicker">READY TO BATTLE</p>
      <h2 class="ready-title">${escapeHtml(stageTitle)}</h2>
      <div class="ready-meta">
        <span class="ready-pill">${escapeHtml(progressPill)}</span>
        <span class="ready-pill">하 30초 · 중 35초 · 상 40초</span>
        <span class="ready-pill">+10초 연장 최대 ${BATTLE_RULES.maxExtensionsPerSet}회</span>
        ${focusPill}
      </div>
      <div class="ready-actions">
        <button type="button" class="arena-btn btn-attack ready-start-btn" data-quiz-action="start-quiz">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>
          <span>${isResume ? '이어서 시작하기' : '배틀 시작하기'}</span>
        </button>
      </div>
    </div>
  `;
}

function renderLifetimeEmpty(controller) {
  const container = document.getElementById('quizMain');
  if (!container) return;

  container.innerHTML = `
    <div class="empty-notice">
      <p class="empty-kicker">WRONG NOTE</p>
      <h2 class="empty-title">활성 오답 노트가 비어 있어요</h2>
      <p class="empty-body">
        문제를 틀리거나 시간이 초과되면 자동으로 오답 노트에 저장됩니다.<br />
        다 외운 문제는 오답 리스트에서 직접 삭제해 정리할 수 있어요.
      </p>
      <div class="empty-actions">
        <button type="button" class="arena-btn btn-attack" data-quiz-action="close-lifetime-empty">세트로 돌아가기</button>
      </div>
      <p class="empty-note">현재 세트: ${escapeHtml(controller.currentSet()?.label || 'Day 01')}</p>
    </div>
  `;
}

/* ───────────────────────── 공개 API ──────────────────────── */

export function renderQuiz(controller, battle, context = {}) {
  renderBookAndSetBar(controller);
  renderModeTabs(controller);
  const progress = controller.stats();
  renderStageHead(controller, battle);
  renderHud(battle, progress);

  const started = context.started !== false;
  renderTopTimerControls(controller, battle, {
    started,
    defeat: Boolean(context.defeat),
    lifetimeEmpty: Boolean(context.lifetimeEmpty),
  });
  if (context.lifetimeEmpty) {
    renderLifetimeEmpty(controller);
  } else if (controller.isFinished() || context.defeat) {
    renderResult(controller, battle, context);
  } else if (!started) {
    renderReadyScreen(controller, battle);
  } else {
    renderQuestion(controller, battle, context.event, {
      defeat: battle.hp === 0,
      speechRate: context.speechRate ?? 1,
      speaking: Boolean(context.speaking),
    });
  }
  renderSide(controller, battle, context.selectedNoteIds);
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
