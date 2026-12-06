import { createQuizController } from './quizStore.js';
import { renderQuiz } from './quizView.js';

function focusFirst(container, selector) {
  const target = container.querySelector(selector);
  if (target) target.focus({ preventScroll: true });
}

function bindQuizSection(section, controller) {
  section.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-quiz-action]');
    if (!trigger || trigger.disabled) return;

    const { quizAction } = trigger.dataset;

    if (quizAction === 'answer') {
      const choiceIndex = Number(trigger.dataset.choice);
      if (!Number.isInteger(choiceIndex)) return;
      controller.answer(choiceIndex);
      renderQuiz(controller);
      focusFirst(section, '[data-quiz-action="next"]:not(:disabled)');
      return;
    }

    if (quizAction === 'next') {
      controller.next();
      renderQuiz(controller);
      focusFirst(section, '.quiz-option:not(:disabled)');
      return;
    }

    if (quizAction === 'restart') {
      const needsConfirm =
        trigger.dataset.confirm === 'true' && controller.stats().answered > 0;
      if (needsConfirm && !confirm('푼 기록을 지우고 처음부터 다시 풀까요?')) return;
      controller.restart();
      renderQuiz(controller);
      focusFirst(section, '.quiz-option:not(:disabled)');
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const section = document.getElementById('quizSection');
  if (!section) return;

  const controller = createQuizController();
  renderQuiz(controller);
  bindQuizSection(section, controller);
});
