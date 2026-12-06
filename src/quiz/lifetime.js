// 누적 오답 — 이 브라우저에 영구로 쌓이는 문항별 틀린 횟수.
//
// 진행 기록(`yunha_english_quiz_v2`)·배틀 기록·진행 중인 판과 완전히 분리된 키에
// 쌓기만 합니다. 사용자가 "기록 지우고 새 배틀"을 눌러도, 오답풀기에서 문제를
// 맞혀도 이 통계는 지워지지 않습니다. 그래서 이 파일에는 삭제·초기화 함수를
// 의도적으로 두지 않았습니다. (저장소를 비우는 것은 브라우저 설정의 몫입니다.)

import { QUIZ_WORDS, getQuestion } from './data.js';

export const LIFETIME_WRONG_KEY = 'yunha_english_quiz_lifetime_wrong_v1';

/** 문항 하나에 저장하는 최대 횟수 — 깨진 값이 들어와도 화면이 무너지지 않게 합니다. */
const MAX_WRONG_COUNT = 9999;

export function emptyLifetime() {
  return { version: 1, wrong: {} };
}

function sanitizeLifetime(raw) {
  const data = emptyLifetime();
  if (!raw || typeof raw !== 'object') return data;
  const wrong = raw.wrong && typeof raw.wrong === 'object' ? raw.wrong : {};

  for (const [id, value] of Object.entries(wrong)) {
    if (!getQuestion(id)) continue;
    const count = Math.floor(Number(value?.wrongCount));
    if (!Number.isFinite(count) || count <= 0) continue;
    const at = Number(value?.lastWrongAt);
    data.wrong[id] = {
      wrongCount: Math.min(count, MAX_WRONG_COUNT),
      // 마지막으로 틀린 시각 (epoch ms). 모르면 null.
      lastWrongAt: Number.isFinite(at) && at > 0 ? Math.round(at) : null,
    };
  }
  return data;
}

const WORD_BY_ID = new Map(QUIZ_WORDS.map((word) => [word.id, word]));

/** 많이 틀린 순 → 최근에 틀린 순 → 문항 id 순. 순서를 항상 같게 유지합니다. */
function bySeverity(a, b) {
  if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
  const aAt = a.lastWrongAt || 0;
  const bAt = b.lastWrongAt || 0;
  if (bAt !== aAt) return bAt - aAt;
  return a.questionId.localeCompare(b.questionId);
}

/**
 * localStorage를 감싼 누적 오답 저장소.
 * 저장소를 쓸 수 없는 환경(사생활 보호 모드 등)에서는 조용히 동작하지 않습니다.
 */
export function createLifetimeStore(storage) {
  const read = () => {
    try {
      const raw = storage?.getItem(LIFETIME_WRONG_KEY);
      return raw ? sanitizeLifetime(JSON.parse(raw)) : emptyLifetime();
    } catch {
      return emptyLifetime();
    }
  };

  const write = (data) => {
    try {
      storage?.setItem(LIFETIME_WRONG_KEY, JSON.stringify(data));
    } catch {
      // 저장할 수 없는 환경에서는 이번 세션의 통계만 화면에 남습니다.
    }
    return data;
  };

  /** 오답·시간 초과 1회를 누적합니다. 기록을 지우는 함수는 없습니다. */
  const recordWrong = (questionId, when = Date.now()) => {
    if (!getQuestion(questionId)) return 0;
    const data = read();
    const previous = data.wrong[questionId]?.wrongCount || 0;
    const wrongCount = Math.min(previous + 1, MAX_WRONG_COUNT);
    data.wrong[questionId] = { wrongCount, lastWrongAt: Math.round(Number(when) || Date.now()) };
    write(data);
    return wrongCount;
  };

  /** 누적 오답이 1회 이상인 문항을 많이 틀린 순으로 돌려줍니다. */
  const list = () =>
    Object.entries(read().wrong)
      .map(([questionId, entry]) => ({ questionId, ...entry }))
      .sort(bySeverity);

  const wordStats = () => {
    const byWord = new Map();
    for (const entry of list()) {
      const question = getQuestion(entry.questionId);
      const word = question && WORD_BY_ID.get(question.wordId);
      if (!question || !word) continue;

      const current = byWord.get(word.id) || {
        wordId: word.id,
        word: word.word,
        meaning: word.meaning,
        day: word.day,
        wrongCount: 0,
        lastWrongAt: null,
        types: { blank: 0, synonym: 0, antonym: 0 },
      };
      current.wrongCount += entry.wrongCount;
      current.types[question.type] = (current.types[question.type] || 0) + entry.wrongCount;
      if (entry.lastWrongAt && (!current.lastWrongAt || entry.lastWrongAt > current.lastWrongAt)) {
        current.lastWrongAt = entry.lastWrongAt;
      }
      byWord.set(word.id, current);
    }

    return Array.from(byWord.values()).sort((a, b) => {
      if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
      return (b.lastWrongAt || 0) - (a.lastWrongAt || 0);
    });
  };

  return {
    read,
    recordWrong,
    list,
    wordStats,
    countFor(questionId) {
      return read().wrong[questionId]?.wrongCount || 0;
    },
    entryFor(questionId) {
      return read().wrong[questionId] || null;
    },
    /** 누적 오답이 1회 이상인 문항 수 — `오답풀기 (N)`의 N입니다. */
    questionCount() {
      return Object.keys(read().wrong).length;
    },
    totalWrong() {
      return Object.values(read().wrong).reduce((sum, entry) => sum + entry.wrongCount, 0);
    },
  };
}
