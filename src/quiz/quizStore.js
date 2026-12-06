import { QUIZ_STORAGE_KEY, QUIZ_WORDS } from './words.js';

function createEmptyState() {
  return { index: 0, answers: {} };
}

function sanitizeState(raw) {
  const state = createEmptyState();
  if (!raw || typeof raw !== 'object') return state;

  const knownIds = new Set(QUIZ_WORDS.map((item) => item.id));
  const answers = raw.answers && typeof raw.answers === 'object' ? raw.answers : {};
  for (const [id, value] of Object.entries(answers)) {
    if (!knownIds.has(id) || !value || typeof value !== 'object') continue;
    const choiceIndex = Number(value.choiceIndex);
    if (!Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex > 3) continue;
    state.answers[id] = { choiceIndex, correct: Boolean(value.correct) };
  }

  const index = Number(raw.index);
  state.index = Number.isInteger(index) ? Math.min(Math.max(index, 0), QUIZ_WORDS.length) : 0;
  return state;
}

function loadState() {
  try {
    const raw = localStorage.getItem(QUIZ_STORAGE_KEY);
    if (!raw) return createEmptyState();
    return sanitizeState(JSON.parse(raw));
  } catch {
    return createEmptyState();
  }
}

export function createQuizController() {
  let state = loadState();

  const persist = () => {
    try {
      localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // 저장소를 쓸 수 없는 환경(사생활 보호 모드 등)에서는 현재 세션에서만 진행합니다.
    }
  };

  const stats = () => {
    const answers = Object.values(state.answers);
    return {
      total: QUIZ_WORDS.length,
      answered: answers.length,
      correct: answers.filter((answer) => answer.correct).length,
    };
  };

  return {
    get state() {
      return state;
    },

    stats,

    isFinished() {
      return state.index >= QUIZ_WORDS.length;
    },

    currentWord() {
      return QUIZ_WORDS[state.index] || null;
    },

    answeredEntry(wordId) {
      return state.answers[wordId] || null;
    },

    /** 보기를 고르면 정답 여부를 기록하고 결과를 돌려줍니다. 이미 푼 단어는 다시 채점하지 않습니다. */
    answer(choiceIndex) {
      const item = this.currentWord();
      if (!item || state.answers[item.id]) return null;
      const correct = choiceIndex === item.answerIndex;
      state.answers[item.id] = { choiceIndex, correct };
      persist();
      return { item, correct };
    },

    next() {
      if (state.index < QUIZ_WORDS.length) {
        state.index += 1;
        persist();
      }
    },

    restart() {
      state = createEmptyState();
      persist();
    },
  };
}
