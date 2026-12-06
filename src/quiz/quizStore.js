import {
  QUIZ_QUESTIONS,
  QUIZ_STORAGE_KEY,
  QUIZ_TYPES,
  buildDeck,
  correctOptionIndex,
  getQuestion,
} from './data.js';

// 공유 보드 상태(`family_noti_board_v5`)와 Google Sheets 동기화는 건드리지 않습니다.
// 이 퀴즈의 진행 기록은 이 브라우저의 이 키에만 남습니다.
const MODES = new Set(['all', ...QUIZ_TYPES.map((type) => type.id), 'review']);
const MAX_INDEX = QUIZ_QUESTIONS.length;

function deckFor(mode, reviewIds) {
  if (mode === 'review') {
    return reviewIds.map((id) => getQuestion(id)).filter(Boolean);
  }
  return buildDeck(mode);
}

function createEmptyState() {
  return { mode: 'all', index: 0, answers: {}, reviewIds: [] };
}

function sanitizeAnswer(value) {
  if (!value || typeof value !== 'object') return null;

  // 시간 초과는 고른 답이 없습니다. choiceIndex를 비우고 timedOut으로 구분합니다.
  if (value.timedOut) return { choiceIndex: null, correct: false, timedOut: true };

  const choiceIndex = Number(value.choiceIndex);
  if (!Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex > 3) return null;
  return { choiceIndex, correct: Boolean(value.correct) };
}

function sanitizeState(raw) {
  const state = createEmptyState();
  if (!raw || typeof raw !== 'object') return state;

  const answers = raw.answers && typeof raw.answers === 'object' ? raw.answers : {};
  for (const [id, value] of Object.entries(answers)) {
    if (!getQuestion(id)) continue;
    const answer = sanitizeAnswer(value);
    if (answer) state.answers[id] = answer;
  }

  if (Array.isArray(raw.reviewIds)) {
    state.reviewIds = raw.reviewIds.filter((id) => getQuestion(id));
  }

  state.mode = MODES.has(raw.mode) ? raw.mode : 'all';
  if (state.mode === 'review' && state.reviewIds.length === 0) state.mode = 'all';

  const index = Number(raw.index);
  state.index = Number.isInteger(index) ? Math.min(Math.max(index, 0), MAX_INDEX) : 0;

  // 저장된 위치가 지금 덱 범위를 넘는데 아직 안 푼 문제가 남아 있으면 처음으로 되돌립니다.
  const questions = deckFor(state.mode, state.reviewIds);
  if (state.index > 0 && state.index >= questions.length) {
    const hasUnanswered = questions.some((question) => !state.answers[question.id]);
    if (hasUnanswered) state.index = 0;
  }
  return state;
}

function loadState() {  try {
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

  const deck = () => deckFor(state.mode, state.reviewIds);

  const current = () => deck()[state.index] || null;

  const answeredIn = (questions, answers = state.answers) =>
    questions.filter((question) => answers[question.id]);

  const stats = () => {
    const questions = deck();
    const answered = answeredIn(questions);
    return {
      total: questions.length,
      answered: answered.length,
      correct: answered.filter((question) => state.answers[question.id].correct).length,
    };
  };

  const summary = () => {
    const answered = answeredIn(QUIZ_QUESTIONS);
    const correct = answered.filter((question) => state.answers[question.id].correct).length;
    return { total: QUIZ_QUESTIONS.length, answered: answered.length, correct };
  };

  const controller = {
    get state() {
      return state;
    },

    mode() {
      return state.mode;
    },

    deck,

    current,

    stats,

    summary,

    answerAt(questionId) {
      return state.answers[questionId] || null;
    },

    isFinished() {
      const questions = deck();
      return questions.length > 0 && state.index >= questions.length;
    },

    /**
     * 보기를 고르면 채점해 기록합니다. 이미 푼 문제는 다시 채점하지 않습니다.
     * 제한 시간을 넘기면 timedOut으로 기록해 오답과 같은 무게로 복습에 쌓습니다.
     */
    answer(choiceIndex, { timedOut = false } = {}) {
      const question = current();
      if (!question || state.answers[question.id]) return null;
      if (!timedOut && (!Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex > 3)) return null;

      const correctIndex = correctOptionIndex(question);
      const record = timedOut
        ? { choiceIndex: null, correct: false, timedOut: true }
        : { choiceIndex, correct: choiceIndex === correctIndex };
      state.answers[question.id] = record;
      persist();
      return { question, record, correctIndex };
    },

    next() {
      const questions = deck();
      if (state.index < questions.length) {
        state.index += 1;
        persist();
        return true;
      }
      return false;
    },

    /** 유형 탭을 바꾸면 그 유형의 첫 문제로 이동합니다. 이미 푼 기록은 유지됩니다. */
    setMode(mode) {
      if (!MODES.has(mode) || mode === 'review') return false;
      if (state.mode === mode) return false;
      state.mode = mode;
      state.index = 0;
      persist();
      return true;
    },

    restart() {
      const questions = deck();
      for (const question of questions) delete state.answers[question.id];
      if (state.mode === 'review') {
        state.reviewIds = questions.map((question) => question.id);
      }
      state.index = 0;
      persist();
    },

    /** 틀린 문제만 모아 새 덱을 만듭니다. 해당 기록을 지워 다시 풀 수 있게 합니다. */
    retryWrong() {
      const wrongIds = QUIZ_QUESTIONS.filter(
        (question) => state.answers[question.id] && !state.answers[question.id].correct
      ).map((question) => question.id);
      if (wrongIds.length === 0) return 0;

      for (const id of wrongIds) delete state.answers[id];
      state.reviewIds = wrongIds;
      state.mode = 'review';
      state.index = 0;
      persist();
      return wrongIds.length;
    },

    reviewList() {
      return QUIZ_QUESTIONS.filter(
        (question) => state.answers[question.id] && !state.answers[question.id].correct
      ).map((question) => ({
        question,
        record: state.answers[question.id],
        correctIndex: correctOptionIndex(question),
      }));
    },
  };

  return controller;
}
