import { escapeHtml } from '../board/utils.js';
import {
  QUIZ_OPTION_LETTERS,
  QUIZ_QUESTIONS,
  QUIZ_TYPES,
  correctOptionIndex,
  shuffleOptions,
} from './data.js';

// 해석 토글은 화면 상태일 뿐이라 저장하지 않습니다.
const revealedTranslations = new Set();

function progressBarHtml(ratio, allDone) {
  const safeRatio = Math.min(Math.max(ratio, 0), 1);
  return `
    <div class="quiz-progress-track" aria-hidden="true">
      <div class="quiz-progress-fill ${allDone ? 'all-done' : ''}" style="transform: scaleX(${safeRatio.toFixed(3)})"></div>
    </div>
  `;
}

function renderSentence(question, answered) {
  if (question.type === 'blank') {
    const [before = '', after = ''] = question.sentence.split('___');
    const blank = answered
      ? `<span class="quiz-blank filled">${escapeHtml(question.answer)}</span>`
      : '<span class="quiz-blank" aria-label="빈칸"></span>';
    return `<p class="quiz-sentence">${escapeHtml(before)}${blank}${escapeHtml(after)}</p>`;
  }

  const sentence = escapeHtml(question.sentence).replace(
    /\{\{(.+?)\}\}/g,
    '<span class="quiz-target">$1</span>'
  );
  return `<p class="quiz-sentence">${sentence}</p>`;
}

function translationHtml(question) {
  const open = revealedTranslations.has(question.id);
  return `
    <div class="quiz-translation-row">
      <button type="button" class="quiz-translation-toggle" data-quiz-action="translation" aria-expanded="${open}">
        ${open ? '해석 숨기기' : '해석 보기'}
      </button>
      <p class="quiz-translation ${open ? '' : 'hidden'}">${escapeHtml(question.translation)}</p>
    </div>
  `;
}

function optionClassList(index, correctIndex, record) {
  if (!record) return 'quiz-option';
  if (index === correctIndex) return 'quiz-option correct';
  if (index === record.choiceIndex) return 'quiz-option wrong';
  return 'quiz-option dimmed';
}

function optionsHtml(question, record) {
  const correctIndex = correctOptionIndex(question);
  return shuffleOptions(question)
    .map(
      (option, index) => `
        <button
          type="button"
          class="${optionClassList(index, correctIndex, record)}"
          data-quiz-action="answer"
          data-choice="${index}"
          ${record ? 'disabled' : ''}
        >
          <span class="quiz-option-index" aria-hidden="true">${QUIZ_OPTION_LETTERS[index]}</span>
          <span class="quiz-option-text">${escapeHtml(option.text)}</span>
        </button>
      `
    )
    .join('');
}

function glossListHtml(question) {
  const correctIndex = correctOptionIndex(question);
  const items = shuffleOptions(question)
    .map((option, index) => {
      const mark = index === correctIndex ? 'quiz-gloss-correct' : '';
      const badge = index === correctIndex ? '정답' : '오답';
      return `
        <li class="${mark}">
          <span class="quiz-gloss-letter">${QUIZ_OPTION_LETTERS[index]}</span>
          <span class="quiz-gloss-text">${escapeHtml(option.text)}</span>
          <span class="quiz-gloss-meaning">${escapeHtml(option.gloss)}</span>
          <span class="visually-hidden">${badge}</span>
        </li>
      `;
    })
    .join('');
  return `<ul class="quiz-gloss-list">${items}</ul>`;
}

function feedbackHtml(question, record) {
  if (!record) return '<div class="quiz-feedback-panel hidden" aria-live="polite"></div>';

  const picked = shuffleOptions(question)[record.choiceIndex];
  const head = record.correct
    ? `<span class="quiz-feedback-mark correct">정답입니다</span>`
    : `<span class="quiz-feedback-mark wrong">아쉬워요</span> <span class="quiz-feedback-note">정답은 ‘${escapeHtml(question.answer)}’입니다${
        picked ? ` (고른 답: ${escapeHtml(picked.text)})` : ''
      }</span>`;

  return `
    <div class="quiz-feedback-panel ${record.correct ? 'correct' : 'wrong'}" aria-live="polite">
      <p class="quiz-feedback-head">${head}</p>
      <ul class="quiz-feedback-meta">
        <li><span class="quiz-meta-label">뜻</span> ${escapeHtml(question.word)} · ${escapeHtml(question.meaning)}</li>
        <li><span class="quiz-meta-label">예문</span> ${escapeHtml(question.sentence.replace('___', question.answer).replace(/\{\{|\}\}/g, ''))}</li>
        <li><span class="quiz-meta-label">해석</span> ${escapeHtml(question.translation)}</li>
        <li><span class="quiz-meta-label">유의어</span> ${escapeHtml(question.related.synonyms)}</li>
        <li><span class="quiz-meta-label">반의어</span> ${escapeHtml(question.related.antonyms)}</li>
      </ul>
      <p class="quiz-tip"><span class="quiz-meta-label">포인트</span> ${escapeHtml(question.tip)}</p>
      ${glossListHtml(question)}
    </div>
  `;
}

function renderQuestion(controller, container) {
  const question = controller.current();
  const record = controller.answerAt(question.id);
  const { total } = controller.stats();
  const { index } = controller.state;
  const isLast = index >= total - 1;

  container.innerHTML = `
    ${progressBarHtml((index + (record ? 1 : 0)) / total, false)}
    <div class="quiz-question">
      <div class="quiz-meta">
        <span class="quiz-type-tag type-${question.type}">${escapeHtml(question.typeLabel)}</span>
        <span class="quiz-day-tag">${escapeHtml(question.day)}</span>
        <span class="quiz-count">${index + 1} / ${total}</span>
      </div>
      <p class="quiz-prompt">${escapeHtml(QUIZ_TYPES.find((type) => type.id === question.type).hint)}</p>
      ${question.type === 'blank' ? '' : `<div class="quiz-word">${escapeHtml(question.word)}</div>`}
      ${renderSentence(question, Boolean(record))}
      ${translationHtml(question)}
      <div class="quiz-options" role="group" aria-label="보기 선택">
        ${optionsHtml(question, record)}
      </div>
      ${feedbackHtml(question, record)}
      <div class="quiz-actions">
        <button type="button" class="btn btn-primary" data-quiz-action="next" ${record ? '' : 'disabled'}>
          ${isLast ? '결과 보기' : '다음 문제'}
        </button>
      </div>
    </div>
  `;
}

function renderFinished(controller, container) {
  const { total, answered, correct } = controller.stats();
  const allDone = answered === total;
  const allCorrect = answered > 0 && correct === total;
  const rate = answered ? Math.round((correct / answered) * 100) : 0;
  const reviewCount = controller.reviewList().length;
  const isReviewMode = controller.mode() === 'review';

  const title = allCorrect
    ? '틀린 문제 없이 모두 맞혔습니다'
    : `${total - correct}문제는 다시 한 번 볼까요?`;
  const desc = allCorrect
    ? '이 유형은 완벽하게 정리했습니다. 다른 유형도 이어서 풀어 보세요.'
    : '오른쪽 복습 목록에서 틀린 문제를 확인하고 다시 풀 수 있습니다.';

  container.innerHTML = `
    ${progressBarHtml(1, allCorrect)}
    <div class="quiz-result">
      <div class="quiz-result-head">
        <span class="quiz-result-score">${correct} / ${total}</span>
        <div>
          <p class="quiz-result-title">${escapeHtml(allDone ? title : '아직 풀지 않은 문제가 있습니다')}</p>
          <p class="quiz-result-desc">${escapeHtml(desc)} (정답률 ${rate}%)</p>
        </div>
      </div>
      <div class="quiz-actions">
        <button type="button" class="btn btn-primary" data-quiz-action="restart">${
          isReviewMode ? '복습 문제 다시 풀기' : '이 유형 다시 풀기'
        }</button>
        <button type="button" class="btn btn-outline" data-quiz-action="retry-wrong" ${reviewCount ? '' : 'disabled'}>
          틀린 문제만 다시 풀기${reviewCount ? ` (${reviewCount})` : ''}
        </button>
      </div>
    </div>
  `;
}

function renderModeTabs(controller) {
  const tabsEl = document.getElementById('quizModeTabs');
  if (!tabsEl) return;

  const activeMode = controller.mode();
  const modes = [
    { id: 'all', label: '전체 혼합', count: QUIZ_QUESTIONS.length },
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
          class="tab ${isActive ? 'active' : ''}"
          aria-pressed="${isActive}"
          data-quiz-action="mode"
          data-mode="${mode.id}"
          ${mode.disabled ? 'disabled' : ''}
        >${escapeHtml(mode.label)}<span class="tab-count">${mode.count}</span></button>
      `;
    })
    .join('');
}

function renderSide(controller) {
  const sideEl = document.getElementById('quizSide');
  if (!sideEl) return;

  const { total, answered, correct } = controller.summary();
  const rate = answered ? Math.round((correct / answered) * 100) : 0;
  const review = controller.reviewList();
  const clearLabel = controller.mode() === 'review' ? '복습 기록 지우기' : '현재 유형 기록 지우기';

  const reviewItems = review.length
    ? review
        .map(({ question, record, correctIndex }) => {
          const picked = shuffleOptions(question)[record.choiceIndex];
          const answerOption = shuffleOptions(question)[correctIndex];
          return `
            <li class="quiz-review-item">
              <span class="quiz-type-tag type-${question.type}">${escapeHtml(question.typeShort)}</span>
              <div class="quiz-review-body">
                <span class="quiz-review-word">${escapeHtml(question.word)}</span>
                <span class="quiz-review-line">
                  내 답 <s>${escapeHtml(picked ? picked.text : '-')}</s>
                  <span class="quiz-review-answer">→ ${escapeHtml(answerOption ? answerOption.text : '-')}</span>
                </span>
              </div>
            </li>
          `;
        })
        .join('')
    : `<li class="quiz-review-empty">아직 틀린 문제가 없습니다.<br />문제를 풀면 여기에 모아 둡니다.</li>`;

  sideEl.innerHTML = `
    <div class="quiz-side-head">
      <h2 class="quiz-side-title">복습 목록 <span class="quiz-side-hint">틀린 문제 ${review.length}개</span></h2>
    </div>
    <dl class="quiz-stat-row">
      <div><dt>푼 문제</dt><dd>${answered} / ${total}</dd></div>
      <div><dt>맞힌 문제</dt><dd>${correct}</dd></div>
      <div><dt>정답률</dt><dd>${rate}%</dd></div>
    </dl>
    <ul class="quiz-review-list">${reviewItems}</ul>
    <div class="quiz-side-actions">
      <button type="button" class="btn btn-sm btn-outline" data-quiz-action="retry-wrong" ${review.length ? '' : 'disabled'}>
        틀린 문제만 다시 풀기${review.length ? ` (${review.length})` : ''}
      </button>
      <button type="button" class="btn btn-sm btn-outline" data-quiz-action="restart">${clearLabel}</button>
    </div>
  `;
}

function renderSummary(controller) {
  const summaryEl = document.getElementById('quizSummary');
  if (!summaryEl) return;
  const { total, correct } = controller.stats();
  summaryEl.textContent = `${correct} / ${total} 정답`;
  summaryEl.classList.toggle('all-done', total > 0 && correct === total);
}

export function renderQuiz(controller) {
  const container = document.getElementById('quizMain');
  if (!container) return;

  renderModeTabs(controller);
  renderSummary(controller);
  if (controller.isFinished()) {
    renderFinished(controller, container);
  } else {
    renderQuestion(controller, container);
  }
  renderSide(controller);
}

export function toggleTranslation(questionId) {
  if (revealedTranslations.has(questionId)) {
    revealedTranslations.delete(questionId);
    return false;
  }
  revealedTranslations.add(questionId);
  return true;
}
