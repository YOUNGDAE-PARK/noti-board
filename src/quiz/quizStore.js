import {
  QUIZ_BOOKS,
  QUIZ_QUESTIONS,
  QUIZ_SETS,
  QUIZ_STORAGE_KEY,
  QUIZ_TYPES,
  buildDeck,
  correctOptionIndex,
  getBook,
  getNextSet,
  getQuestion,
  getSet,
  getSetsForBook,
  shuffleOptions,
} from './data.js';
import { createLifetimeStore } from './lifetime.js';

const MODES = new Set(['all', ...QUIZ_TYPES.map((type) => type.id), 'review', 'lifetime']);

/** 오답 노트 기반 풀기 모드 — `오답풀기` 탭. */
export const LIFETIME_MODE = 'lifetime';

const defaultStorage = () => (typeof localStorage === 'undefined' ? null : localStorage);

function defaultBookId() {
  const available = QUIZ_BOOKS.find((book) => book.available && getSetsForBook(book.id).length > 0);
  return available ? available.id : QUIZ_BOOKS[0]?.id || 'wm';
}

function firstSetIdFor(bookId) {
  return getSetsForBook(bookId)[0]?.id || QUIZ_SETS[0]?.id || null;
}

function deckFor(state, lifetime) {
  if (state.mode === 'review') {
    return state.reviewIds.map((id) => getQuestion(id)).filter(Boolean);
  }
  if (state.mode === LIFETIME_MODE) {
    const ids = state.reviewIds.length
      ? state.reviewIds
      : lifetime
        ? lifetime.list().map((entry) => entry.questionId)
        : [];
    return ids.map((id) => getQuestion(id)).filter(Boolean);
  }
  return buildDeck({ bookId: state.bookId, setId: state.activeSetId, mode: state.mode });
}

function createEmptyState() {
  const bookId = defaultBookId();
  return {
    bookId,
    setId: null, // null = 순차 풀이 모드
    activeSetId: firstSetIdFor(bookId),
    mode: 'all',
    index: 0,
    answers: {},
    reviewIds: [],
    extendedIds: {},
  };
}

function sanitizeAnswer(value) {
  if (!value || typeof value !== 'object') return null;

  if (value.timedOut) {
    return {
      choiceIndex: null,
      correct: false,
      timedOut: true,
      extended: Boolean(value.extended),
      elapsedMs: Math.max(0, Math.round(Number(value.elapsedMs) || 0)),
    };
  }

  const choiceIndex = Number(value.choiceIndex);
  if (!Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex > 3) return null;
  return {
    choiceIndex,
    correct: Boolean(value.correct),
    extended: Boolean(value.extended),
    elapsedMs: Math.max(0, Math.round(Number(value.elapsedMs) || 0)),
  };
}

function sanitizeState(raw, lifetime) {
  const state = createEmptyState();
  if (!raw || typeof raw !== 'object') return state;

  const book = getBook(raw.bookId);
  if (book && book.available && getSetsForBook(book.id).length > 0) {
    state.bookId = book.id;
  }

  const sets = getSetsForBook(state.bookId);
  const validSetIds = new Set(sets.map((s) => s.id));

  if (raw.setId && validSetIds.has(raw.setId)) {
    state.setId = raw.setId;
    state.activeSetId = raw.setId;
  } else {
    state.setId = null;
    state.activeSetId =
      raw.activeSetId && validSetIds.has(raw.activeSetId) ? raw.activeSetId : firstSetIdFor(state.bookId);
  }

  const answers = raw.answers && typeof raw.answers === 'object' ? raw.answers : {};
  for (const [id, value] of Object.entries(answers)) {
    if (!getQuestion(id)) continue;
    const answer = sanitizeAnswer(value);
    if (answer) state.answers[id] = answer;
  }

  const extendedIds = raw.extendedIds && typeof raw.extendedIds === 'object' ? raw.extendedIds : {};
  for (const [id, flag] of Object.entries(extendedIds)) {
    if (flag && getQuestion(id)) state.extendedIds[id] = true;
  }

  if (Array.isArray(raw.reviewIds)) {
    state.reviewIds = raw.reviewIds.filter((id) => getQuestion(id));
  }

  state.mode = MODES.has(raw.mode) ? raw.mode : 'all';
  if (state.mode === 'review' && state.reviewIds.length === 0) state.mode = 'all';
  if (state.mode === LIFETIME_MODE && deckFor(state, lifetime).length === 0) {
    state.mode = 'all';
  }

  const questions = deckFor(state, lifetime);
  const index = Number(raw.index);
  state.index = Number.isInteger(index) ? Math.min(Math.max(index, 0), questions.length) : 0;

  if (state.index > 0 && state.index >= questions.length) {
    const hasUnanswered = questions.some((question) => !state.answers[question.id]);
    if (hasUnanswered) state.index = 0;
  }
  return state;
}

function loadState(storage, lifetime) {
  try {
    const raw = storage?.getItem(QUIZ_STORAGE_KEY);
    if (!raw) return createEmptyState();
    return sanitizeState(JSON.parse(raw), lifetime);
  } catch {
    return createEmptyState();
  }
}

export function createQuizController(options = {}) {
  const storage = options.storage || defaultStorage();
  const lifetime = options.lifetime || createLifetimeStore(storage);
  let state = loadState(storage, lifetime);

  const persist = () => {
    try {
      storage?.setItem(QUIZ_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // 저장소를 쓸 수 없는 환경에서는 현재 세션에서만 진행합니다.
    }
  };

  const deck = () => deckFor(state, lifetime);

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
    const scopeQuestions = buildDeck({ bookId: state.bookId, setId: state.activeSetId, mode: 'all' });
    const answered = answeredIn(scopeQuestions);
    const correct = answered.filter((question) => state.answers[question.id].correct).length;
    return { total: scopeQuestions.length, answered: answered.length, correct };
  };

  const setStats = (setId) => {
    const questions = buildDeck({ bookId: state.bookId, setId, mode: 'all' });
    const answered = answeredIn(questions);
    return {
      total: questions.length,
      answered: answered.length,
      correct: answered.filter((question) => state.answers[question.id].correct).length,
    };
  };

  const controller = {
    get state() {
      return state;
    },

    lifetime,

    bookId() {
      return state.bookId;
    },

    currentBook() {
      return getBook(state.bookId);
    },

    /** 선택된 고정 세트 ID (null이면 순차 풀이 모드). */
    selectedSetId() {
      return state.setId;
    },

    /** 현재 실제로 풀고 있는 1일치 세트 ID. */
    activeSetId() {
      return state.activeSetId;
    },

    currentSet() {
      return getSet(state.activeSetId);
    },

    isSequential() {
      return state.setId === null;
    },

    nextSet() {
      return getNextSet(state.bookId, state.activeSetId);
    },

    mode() {
      return state.mode;
    },

    deck,

    current,

    stats,

    summary,

    setStats,

    answerAt(questionId) {
      return state.answers[questionId] || null;
    },

    isExtended(questionId) {
      return Boolean(questionId && state.extendedIds[questionId]);
    },

    markExtended(questionId) {
      if (!questionId || state.extendedIds[questionId]) return false;
      state.extendedIds[questionId] = true;
      persist();
      return true;
    },

    isFinished() {
      const questions = deck();
      return questions.length > 0 && state.index >= questions.length;
    },

    selectBook(bookId) {
      const book = getBook(bookId);
      if (!book || !book.available) return false;
      const sets = getSetsForBook(book.id);
      if (!sets.length) return false;
      state.bookId = book.id;
      state.setId = null;
      state.activeSetId = sets[0].id;
      state.mode = 'all';
      state.index = 0;
      persist();
      return true;
    },

    /**
     * 세트를 선택하거나(`setId` 문자열), `null`을 넘겨 순차 풀이 모드로 전환합니다.
     */
    selectSet(setId) {
      if (setId === null) {
        state.setId = null;
        if (!getSet(state.activeSetId)) {
          state.activeSetId = firstSetIdFor(state.bookId);
        }
        if (state.mode === 'review' || state.mode === LIFETIME_MODE) state.mode = 'all';
        state.index = 0;
        persist();
        return true;
      }

      const target = getSet(setId);
      if (!target || target.bookId !== state.bookId) return false;
      state.setId = target.id;
      state.activeSetId = target.id;
      if (state.mode === 'review' || state.mode === LIFETIME_MODE) state.mode = 'all';
      state.index = 0;
      persist();
      return true;
    },

    advanceToNextSet() {
      const next = getNextSet(state.bookId, state.activeSetId);
      if (!next) return null;
      state.activeSetId = next.id;
      if (state.setId !== null) state.setId = next.id;
      state.mode = 'all';
      state.index = 0;
      persist();
      return next;
    },

    /**
     * 보기를 고르면 채점해 기록합니다. 틀린 답·시간 초과는 오답 노트에 자동 저장됩니다.
     */
    answer(choiceIndex, { timedOut = false, elapsedMs = 0, extended = false, timeLimitSec = 0 } = {}) {
      const question = current();
      if (!question || state.answers[question.id]) return null;
      if (!timedOut && (!Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex > 3)) return null;

      const usedExtension = Boolean(extended || state.extendedIds[question.id]);
      const correctIndex = correctOptionIndex(question);
      const shuffled = shuffleOptions(question);
      const picked = timedOut ? null : shuffled[choiceIndex] || null;
      const cleanElapsed = Math.max(0, Math.round(Number(elapsedMs) || 0));

      const record = timedOut
        ? { choiceIndex: null, correct: false, timedOut: true, extended: usedExtension, elapsedMs: cleanElapsed }
        : {
            choiceIndex,
            correct: choiceIndex === correctIndex,
            extended: usedExtension,
            elapsedMs: cleanElapsed,
          };

      state.answers[question.id] = record;

      if (!record.correct) {
        lifetime.recordWrong(question, {
          chosenText: picked?.text || null,
          chosenDistractorType: picked?.distractorType || null,
          timedOut,
          extended: usedExtension,
          elapsedMs: cleanElapsed,
          timeLimitSec,
        });
      }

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

    setMode(mode) {
      if (!MODES.has(mode) || mode === 'review' || mode === LIFETIME_MODE) return false;
      if (state.mode === mode) return false;
      state.mode = mode;
      state.index = 0;
      persist();
      return true;
    },

    restart() {
      const questions = deck();
      for (const question of questions) {
        delete state.answers[question.id];
        delete state.extendedIds[question.id];
      }
      if (state.mode === 'review' || state.mode === LIFETIME_MODE) {
        state.reviewIds = questions.map((question) => question.id);
      }
      state.index = 0;
      persist();
    },

    /** 활성 오답 노트를 많이 틀린 순으로 새 덱에 담습니다. */
    startLifetime() {
      const entries = lifetime.list();
      if (entries.length === 0) return 0;

      const ids = entries.map((entry) => entry.questionId);
      for (const id of ids) {
        delete state.answers[id];
        delete state.extendedIds[id];
      }
      state.reviewIds = ids;
      state.mode = LIFETIME_MODE;
      state.index = 0;
      persist();
      return ids.length;
    },

    /** 이번 세트에서 틀린 문제만 모아 새 덱을 만듭니다. */
    retryWrong() {
      const pool = buildDeck({ bookId: state.bookId, setId: state.activeSetId, mode: 'all' });
      const wrongIds = pool
        .filter((question) => state.answers[question.id] && !state.answers[question.id].correct)
        .map((question) => question.id);
      if (wrongIds.length === 0) return 0;

      for (const id of wrongIds) {
        delete state.answers[id];
        delete state.extendedIds[id];
      }
      state.reviewIds = wrongIds;
      state.mode = 'review';
      state.index = 0;
      persist();
      return wrongIds.length;
    },

    reviewList() {
      const pool =
        state.mode === LIFETIME_MODE
          ? QUIZ_QUESTIONS
          : buildDeck({ bookId: state.bookId, setId: state.activeSetId, mode: 'all' });
      return pool
        .filter((question) => state.answers[question.id] && !state.answers[question.id].correct)
        .map((question) => ({
          question,
          record: state.answers[question.id],
          correctIndex: correctOptionIndex(question),
        }));
    },

    /** 오답 노트에서 사용자가 문항을 삭제합니다(소프트 삭제). */
    dismissWrongNote(questionId) {
      const ok = lifetime.dismissNote(questionId);
      if (!ok) return false;
      if (state.mode === LIFETIME_MODE) {
        state.reviewIds = state.reviewIds.filter((id) => id !== questionId);
        if (state.index > state.reviewIds.length) {
          state.index = state.reviewIds.length;
        }
        if (state.reviewIds.length === 0) {
          state.mode = 'all';
          state.index = 0;
        }
        persist();
      }
      return true;
    },

    dismissWrongNotes(questionIds) {
      const count = lifetime.dismissNotes(questionIds);
      if (count <= 0) return 0;
      if (state.mode === LIFETIME_MODE) {
        const removed = new Set(questionIds);
        state.reviewIds = state.reviewIds.filter((id) => !removed.has(id));
        if (state.index > state.reviewIds.length) {
          state.index = state.reviewIds.length;
        }
        if (state.reviewIds.length === 0) {
          state.mode = 'all';
          state.index = 0;
        }
        persist();
      }
      return count;
    },

    lifetimeCount() {
      return lifetime.questionCount();
    },

    lifetimeCountFor(questionId) {
      return lifetime.countFor(questionId);
    },

    weakWords() {
      return lifetime.wordStats();
    },

    wrongNoteList() {
      return lifetime.list();
    },
  };

  return controller;
}
