import { createQuizController } from './quizStore.js';
import { renderQuiz, toggleTranslation } from './quizView.js';

function focusFirst(container, selector) {
  const target = container.querySelector(selector);
  if (target) target.focus({ preventScroll: true });
}

function refresh(controller, container, focusSelector) {
  renderQuiz(controller);
  if (focusSelector) focusFirst(container, focusSelector);
}

function updateTranslationBlock(questionId) {
  const block = document.querySelector('.quiz-translation');
  const toggle = document.querySelector('.quiz-translation-toggle');
  if (!block || !toggle) return;
  const open = toggleTranslation(questionId);
  block.classList.toggle('hidden', !open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? '해석 숨기기' : '해석 보기';
}

function bindQuizPage(page, controller) {
  page.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-quiz-action]');
    if (!trigger || trigger.disabled) return;

    const { quizAction } = trigger.dataset;

    if (quizAction === 'answer') {
      const choiceIndex = Number(trigger.dataset.choice);
      if (!Number.isInteger(choiceIndex)) return;
      controller.answer(choiceIndex);
      refresh(controller, page, '[data-quiz-action="next"]:not(:disabled)');
      return;
    }

    if (quizAction === 'next') {
      controller.next();
      refresh(controller, page, '.quiz-option:not(:disabled)');
      return;
    }

    if (quizAction === 'translation') {
      const question = controller.current();
      if (question) updateTranslationBlock(question.id);
      return;
    }

    if (quizAction === 'mode') {
      const { mode } = trigger.dataset;
      if (mode === 'review') return;
      if (controller.setMode(mode)) refresh(controller, page, '.quiz-option:not(:disabled)');
      return;
    }

    if (quizAction === 'restart') {
      const stats = controller.stats();
      const label = controller.mode() === 'review' ? '복습 문제' : '현재 유형';
      if (stats.answered > 0 && !confirm(`${label}의 푼 기록을 지우고 처음부터 다시 풀까요?`)) return;
      controller.restart();
      refresh(controller, page, '.quiz-option:not(:disabled)');
      return;
    }

    if (quizAction === 'retry-wrong') {
      const count = controller.retryWrong();
      if (!count) return;
      refresh(controller, page, '.quiz-option:not(:disabled)');
    }
  });

  // 키보드: 1~4 또는 A~D로 답 고르기, Enter·→로 다음 문제
  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = event.target instanceof Element ? event.target.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const key = event.key.toLowerCase();
    const choiceByKey = { 1: 0, 2: 1, 3: 2, 4: 3, a: 0, b: 1, c: 2, d: 3 };
    if (key in choiceByKey && !controller.isFinished()) {
      const question = controller.current();
      if (question && !controller.answerAt(question.id)) {
        event.preventDefault();
        controller.answer(choiceByKey[key]);
        refresh(controller, page, '[data-quiz-action="next"]:not(:disabled)');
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

  const controller = createQuizController();
  renderQuiz(controller);
  bindQuizPage(page, controller);
});
