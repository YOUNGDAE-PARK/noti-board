// 영어 퀴즈 데이터 v2 — 문제 은행(`src/quiz/bank/index.js`)을 화면용 문항으로 빌드합니다.
//
// 진행 기록은 공유 보드(`family_noti_board_v5`)와 Google Sheets 동기화에서 분리된
// 별도 localStorage 키(`yunha_english_quiz_v3`)에만 저장됩니다.

import { QUIZ_BOOKS, QUIZ_SETS, QUIZ_WORDS } from './bank/index.js';

export { QUIZ_BOOKS, QUIZ_SETS, QUIZ_WORDS };

export const QUIZ_STORAGE_KEY = 'yunha_english_quiz_v3';

export const DIFFICULTY_LABELS = Object.freeze({
  easy: '하',
  medium: '중',
  hard: '상',
});

export const SYNTAX_CATALOG = Object.freeze({
  A1: { code: 'A1', category: '어순 변형', name: '부정어·준부정어 도치' },
  A2: { code: 'A2', category: '어순 변형', name: '보어·부사구 도치' },
  A3: { code: 'A3', category: '어순 변형', name: 'It ~ that 강조구문' },
  A4: { code: 'A4', category: '어순 변형', name: '삽입절 (이중 쉼표/대시)' },
  B1: { code: 'B1', category: '논리 역전', name: '대조 구문' },
  B2: { code: 'B2', category: '논리 역전', name: '원인·부분 부정' },
  B3: { code: 'B3', category: '논리 역전', name: '이중·관용 부정' },
  B4: { code: 'B4', category: '논리 역전', name: '비교급 관용 표현' },
  C1: { code: 'C1', category: '후치 수식', name: '과거분사(p.p.) vs 본동사' },
  C2: { code: 'C2', category: '후치 수식', name: '독립분사구문·부대상황' },
  C3: { code: 'C3', category: '후치 수식', name: '전치사 + 관계대명사' },
  C4: { code: 'C4', category: '후치 수식', name: '관계사 what vs 접속사 that' },
  D1: { code: 'D1', category: '병렬 연결', name: '원거리 병렬 구조' },
  D2: { code: 'D2', category: '병렬 연결', name: '상관접속사 짝짓기' },
  E1: { code: 'E1', category: '시제·가정', name: '가정법 도치' },
  E2: { code: 'E2', category: '시제·가정', name: '시제 대조 (통념 반박)' },
  E3: { code: 'E3', category: '시제·가정', name: '조동사 + have p.p.' },
  F1: { code: 'F1', category: '지칭 추론', name: '절 전체를 받는 지시어' },
  F2: { code: 'F2', category: '지칭 추론', name: '부정대명사 대조' },
});

export const QUIZ_TYPES = [
  {
    id: 'blank',
    label: '문장 빈칸',
    short: '빈칸',
    hint: '문맥과 구문을 빠르게 파악해 빈칸에 들어갈 알맞은 단어를 고르세요.',
    hintHighlight: '빈칸에 들어갈 알맞은 단어',
  },
  {
    id: 'synonym',
    label: '유의어·구문',
    short: '유의어',
    hint: '밑줄 친 단어·구문과 문맥상 의미가 가장 가까운 유의어를 고르세요.',
    hintHighlight: '의미가 가장 가까운 유의어',
  },
  {
    id: 'antonym',
    label: '반의어',
    short: '반의어',
    hint: '밑줄 친 말과 문맥상 반대 의미(반의어)의 것을 고르세요.',
    hintHighlight: '반대 의미(반의어)',
  },
];

export const QUIZ_OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const BOOK_BY_ID = new Map(QUIZ_BOOKS.map((book) => [book.id, book]));
const SET_BY_ID = new Map(QUIZ_SETS.map((set) => [set.id, set]));
const TYPE_BY_ID = new Map(QUIZ_TYPES.map((type) => [type.id, type]));

export function getBook(bookId) {
  return BOOK_BY_ID.get(bookId) || null;
}

export function getSet(setId) {
  return SET_BY_ID.get(setId) || null;
}

export function getSetsForBook(bookId) {
  return QUIZ_SETS.filter((set) => set.bookId === bookId).sort((a, b) => a.order - b.order);
}

export function getNextSet(bookId, currentSetId) {
  const sets = getSetsForBook(bookId);
  if (!sets.length) return null;
  const idx = sets.findIndex((set) => set.id === currentSetId);
  if (idx < 0 || idx >= sets.length - 1) return null;
  return sets[idx + 1];
}

export function getQuizType(typeId) {
  return TYPE_BY_ID.get(typeId) || null;
}

export function countSentenceWords(sentence, answer = '') {
  return String(sentence || '')
    .replace('___', answer)
    .replace(/\{\{|\}\}/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function buildQuestion(word, payload, type, variantIndex = null) {
  if (!payload || !type) return null;

  const isVariant = Number.isInteger(variantIndex) && variantIndex >= 2;
  const id = isVariant ? `${word.id}:${type.id}:v${variantIndex}` : `${word.id}:${type.id}`;

  if (!Array.isArray(payload.options) || payload.options.length !== 4) {
    throw new Error(`[quiz] ${id} 보기는 정확히 4개여야 합니다`);
  }
  const answerOption = payload.options.find((option) => option.text === payload.answer);
  if (!answerOption) {
    throw new Error(`[quiz] ${id} 정답 보기가 options에 없습니다`);
  }
  if (payload.sentenceCount < 1 || payload.sentenceCount > 3) {
    throw new Error(`[quiz] ${id} 문장 수는 1~3문장이어야 합니다`);
  }

  return {
    id,
    wordId: word.id,
    bookId: word.bookId,
    setId: word.setId,
    type: type.id,
    typeLabel: type.label,
    typeShort: type.short,
    day: word.day,
    word: word.word,
    meaning: word.meaning,
    meaningShort: word.meaningShort || word.meaning,
    pos: word.pos,
    forms: word.forms,
    etymology: word.etymology || null,
    derivatives: Array.isArray(word.derivatives) ? word.derivatives : [],
    related: word.related,
    tags: Array.isArray(word.tags) ? word.tags : [],
    difficulty: payload.difficulty || 'medium',
    gradeLevel: payload.gradeLevel || 'G2',
    sentenceCount: payload.sentenceCount,
    targetKind: payload.targetKind || 'word',
    clueType: payload.clueType || 'restatement',
    syntaxCodes: Array.isArray(payload.syntaxCodes) ? payload.syntaxCodes : [],
    syntaxNote: payload.syntaxNote || '',
    sentence: payload.sentence,
    translation: payload.translation,
    answer: payload.answer,
    options: payload.options,
    tip: payload.tip,
    source: isVariant ? 'variant' : payload.source || 'core',
    variantOf: isVariant ? `${word.id}:${type.id}` : payload.variantOf || null,
    wordCount: countSentenceWords(payload.sentence, payload.answer),
  };
}

/** 단어 × 유형(+변형문제) 조합으로 전체 문항 목록을 만듭니다. */
export const QUIZ_QUESTIONS = QUIZ_WORDS.flatMap((word) => {
  const core = QUIZ_TYPES.map((type) => buildQuestion(word, word[type.id], type)).filter(Boolean);
  const variants = Array.isArray(word.variants)
    ? word.variants
        .map((variant, idx) =>
          buildQuestion(word, variant, getQuizType(variant.type), variant.variantIndex || idx + 2)
        )
        .filter(Boolean)
    : [];
  return [...core, ...variants];
});

const QUESTION_BY_ID = new Map(QUIZ_QUESTIONS.map((question) => [question.id, question]));

export function getQuestion(id) {
  return QUESTION_BY_ID.get(id) || null;
}

export function getQuestionsForSet(setId) {
  return QUIZ_QUESTIONS.filter((question) => question.setId === setId);
}

/** 같은 문항은 항상 같은 순서가 되도록 id에서 뽑은 값으로 섞습니다(새로고침해도 보기 순서 유지). */
function hashString(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function makeRandom(seed) {
  let state = seed || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

/** 보기 순서를 문항별로 고정해 섞습니다. 정답 위치를 매번 바꾸기 위한 장치입니다. */
export function shuffleOptions(question) {
  const random = makeRandom(hashString(question.id));
  const options = question.options.slice();
  for (let i = options.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}

export function correctOptionIndex(question) {
  return shuffleOptions(question).findIndex((option) => option.text === question.answer);
}

/**
 * 책·세트·유형에 맞는 덱을 만듭니다.
 * 혼합 모드('all')는 세트별로 고정 시드를 사용해 유형과 단어가 고르게 섞입니다.
 */
export function buildDeck(options = 'all') {
  const { bookId = null, setId = null, mode = 'all' } =
    typeof options === 'string' ? { mode: options } : options || {};

  let pool = QUIZ_QUESTIONS;
  if (setId) {
    pool = pool.filter((question) => question.setId === setId);
  } else if (bookId) {
    pool = pool.filter((question) => question.bookId === bookId);
  }

  if (mode === 'all') {
    const deck = pool.slice();
    const seedKey = `yunha-quiz-v2:${bookId || 'all'}:${setId || 'all'}`;
    const random = makeRandom(hashString(seedKey));
    for (let i = deck.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  return pool.filter((question) => question.type === mode);
}
