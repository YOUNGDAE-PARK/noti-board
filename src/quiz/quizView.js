import { ICONS, escapeHtml } from '../board/utils.js';
import { QUIZ_OPTION_LETTERS, QUIZ_WORDS, buildQuizOptions } from './words.js';

function progressBarHtml(ratio, allDone) {
  const safeRatio = Math.min(Math.max(ratio, 0), 1);
  return `
    <div class="quiz-progress-track" aria-hidden="true">
      <div class="quiz-progress-fill ${allDone ? 'all-done' : ''}" style="transform: scaleX(${safeRatio.toFixed(3)})"></div>
    </div>
  `;
}

function renderSummary(controller) {
  const summaryEl = document.getElementById('quizProgressSummary');
  if (!summaryEl) return;
  const { total, answered, correct } = controller.stats();
  summaryEl.textContent = `${correct} / ${total} 정답`;
  summaryEl.classList.toggle('all-done', answered === total && correct === total);
}

function renderFinished(controller, container) {
  const { total, correct } = controller.stats();
  const allCorrect = correct === total;
  const title = allCorrect ? '10문제를 모두 맞혔습니다' : `${total - correct}개 단어는 다시 한 번 볼까요?`;
  const desc = allCorrect
    ? 'Day 01~50 대표 단어를 완벽하게 정리했습니다'
    : '틀린 단어는 오른쪽 단어 목록에서 뜻을 확인할 수 있습니다';

  container.innerHTML = `
    ${progressBarHtml(1, allCorrect)}
    <div class="quiz-result">
      <div class="quiz-result-head">
        <span class="quiz-result-score">${correct} / ${total}</span>
        <div>
          <p class="quiz-result-title">${escapeHtml(title)}</p>
          <p class="quiz-result-desc">${escapeHtml(desc)}</p>
        </div>
      </div>
      <div class="quiz-actions">
        <button type="button" class="btn btn-primary" data-quiz-action="restart">다시 풀기</button>
      </div>
    </div>
  `;
}

function optionClassList(index, item, answer) {
  if (!answer) return 'quiz-option';
  if (index === item.answerIndex) return 'quiz-option correct';
  if (index === answer.choiceIndex) return 'quiz-option wrong';
  return 'quiz-option dimmed';
}

function renderQuestion(controller, container) {
  const { total } = controller.stats();
  const item = controller.currentWord();
  const answer = controller.answeredEntry(item.id);
  const options = buildQuizOptions(item);
  const isLast = controller.state.index === total - 1;

  const optionsHtml = options
    .map(
      (text, index) => `
        <button
          type="button"
          class="${optionClassList(index, item, answer)}"
          data-quiz-action="answer"
          data-choice="${index}"
          ${answer ? 'disabled' : ''}
        >
          <span class="quiz-option-index" aria-hidden="true">${QUIZ_OPTION_LETTERS[index]}</span>
          <span class="quiz-option-text">${escapeHtml(text)}</span>
        </button>
      `
    )
    .join('');

  let feedbackHtml = '';
  if (answer) {
    feedbackHtml = answer.correct
      ? `<p class="quiz-feedback correct" role="status">정답입니다 · ${escapeHtml(item.word)} = ${escapeHtml(item.meaning)}</p>`
      : `<p class="quiz-feedback wrong" role="status">아쉬워요 · 정답은 ‘${escapeHtml(item.meaning)}’입니다</p>`;
  } else {
    feedbackHtml = '<p class="quiz-feedback" role="status" aria-live="polite"></p>';
  }

  const nextLabel = isLast ? '결과 보기' : '다음 단어';

  container.innerHTML = `
    ${progressBarHtml((controller.state.index + (answer ? 1 : 0)) / total, false)}
    <div class="quiz-question">
      <div class="quiz-meta">
        <span class="quiz-day-tag">${escapeHtml(item.day)}</span>
        <span class="quiz-count">${controller.state.index + 1} / ${total}</span>
      </div>
      <p class="quiz-prompt">다음 단어의 뜻으로 알맞은 것을 고르세요</p>
      <div class="quiz-word">${escapeHtml(item.word)}</div>
      <div class="quiz-options" role="group" aria-label="${escapeHtml(item.word)} 뜻 고르기">
        ${optionsHtml}
      </div>
      ${feedbackHtml}
      <div class="quiz-actions">
        <button type="button" class="btn btn-primary" data-quiz-action="next" ${answer ? '' : 'disabled'}>
          ${escapeHtml(nextLabel)}
        </button>
      </div>
    </div>
  `;
}

function renderWordList(controller) {
  const listEl = document.getElementById('quizWordList');
  if (!listEl) return;

  const currentId = controller.isFinished() ? null : controller.currentWord().id;

  listEl.innerHTML = QUIZ_WORDS.map((item) => {
    const answer = controller.answeredEntry(item.id);
    const stateClass = answer ? (answer.correct ? 'correct' : 'wrong') : '';
    const currentClass = item.id === currentId ? 'current' : '';
    const statusLabel = answer ? (answer.correct ? '정답' : '오답') : '풀이 전';
    const statusIcon = answer ? (answer.correct ? ICONS.check : ICONS.close) : '<span aria-hidden="true">·</span>';
    const meaningText = answer ? `${item.day} · ${item.meaning}` : item.day;

    return `
      <li class="quiz-word-item ${stateClass} ${currentClass}">
        <span class="quiz-word-status" aria-hidden="true">${statusIcon}</span>
        <div class="quiz-word-body">
          <span class="quiz-word-term">${escapeHtml(item.word)}</span>
          <span class="quiz-word-meaning">${escapeHtml(meaningText)}</span>
        </div>
        <span class="visually-hidden">${escapeHtml(statusLabel)}</span>
      </li>
    `;
  }).join('');
}

export function renderQuiz(controller) {
  const container = document.getElementById('quizMain');
  if (!container) return;

  renderSummary(controller);
  if (controller.isFinished()) {
    renderFinished(controller, container);
  } else {
    renderQuestion(controller, container);
  }
  renderWordList(controller);
}
