// 오답 노트 & 사용자 취약 분석 저장소 v2.
//
// - 틀린 문제·시간 초과 시 풀이 맥락(고른 오답, 함정 유형, 구문 코드, 소요 시간 등)과 함께 자동 저장됩니다.
// - "세트 다시 풀기" / "기록 지우고 새 배틀"로는 지워지지 않습니다.
// - 사용자가 오답 리스트에서 직접 삭제하면 `status: 'dismissed'`(소프트 삭제)로 전환되어
//   목록과 오답풀기(N)에서는 즉시 사라지지만, 향후 분석·유사문제 추천용 이력은 보존됩니다.

import { QUIZ_WORDS, getQuestion } from './data.js';

export const WRONG_NOTES_KEY = 'yunha_english_quiz_wrong_notes_v2';
export const LIFETIME_WRONG_KEY = WRONG_NOTES_KEY;

const MAX_WRONG_COUNT = 9999;
const MAX_RECENT_CHOICES = 5;
const MAX_ERROR_LOG = 2000;

export function emptyWrongNotes() {
  return { schemaVersion: 2, notes: {}, errorLog: [] };
}

export const emptyLifetime = emptyWrongNotes;

function sanitizeChoices(rawChoices) {
  if (!Array.isArray(rawChoices)) return [];
  return rawChoices
    .filter((entry) => entry && typeof entry === 'object')
    .slice(0, MAX_RECENT_CHOICES)
    .map((entry) => ({
      chosenText: entry.chosenText ? String(entry.chosenText) : null,
      distractorType: entry.distractorType ? String(entry.distractorType) : null,
      timedOut: Boolean(entry.timedOut),
      at: Number.isFinite(Number(entry.at)) ? Math.round(Number(entry.at)) : null,
    }));
}

function sanitizeNote(id, value) {
  const question = getQuestion(id);
  if (!question || !value || typeof value !== 'object') return null;

  const wrongCount = Math.floor(Number(value.wrongCount));
  if (!Number.isFinite(wrongCount) || wrongCount <= 0) return null;

  const timeoutCount = Math.max(0, Math.floor(Number(value.timeoutCount) || 0));
  const extensionUsedCount = Math.max(0, Math.floor(Number(value.extensionUsedCount) || 0));
  const lastWrongAt = Number(value.lastWrongAt);
  const dismissedAt = Number(value.dismissedAt);
  const status = value.status === 'dismissed' ? 'dismissed' : 'active';

  return {
    bookId: question.bookId,
    setId: question.setId,
    wordId: question.wordId,
    type: question.type,
    difficulty: question.difficulty,
    clueType: question.clueType,
    syntaxCodes: question.syntaxCodes.slice(),
    tags: question.tags.slice(),
    wrongCount: Math.min(wrongCount, MAX_WRONG_COUNT),
    timeoutCount: Math.min(timeoutCount, MAX_WRONG_COUNT),
    extensionUsedCount: Math.min(extensionUsedCount, MAX_WRONG_COUNT),
    lastWrongAt: Number.isFinite(lastWrongAt) && lastWrongAt > 0 ? Math.round(lastWrongAt) : null,
    status,
    dismissedAt:
      status === 'dismissed' && Number.isFinite(dismissedAt) && dismissedAt > 0 ? Math.round(dismissedAt) : null,
    recentChoices: sanitizeChoices(value.recentChoices),
  };
}

function sanitizeErrorLog(rawLog) {
  if (!Array.isArray(rawLog)) return [];
  return rawLog
    .filter((entry) => entry && typeof entry === 'object' && typeof entry.questionId === 'string')
    .slice(-MAX_ERROR_LOG)
    .map((entry) => ({
      eventId: String(entry.eventId || `evt_${entry.at || 0}`),
      questionId: entry.questionId,
      variantOf: entry.variantOf || null,
      bookId: entry.bookId || null,
      setId: entry.setId || null,
      type: entry.type || null,
      difficulty: entry.difficulty || null,
      syntaxCodes: Array.isArray(entry.syntaxCodes) ? entry.syntaxCodes.slice() : [],
      clueType: entry.clueType || null,
      chosenText: entry.chosenText ? String(entry.chosenText) : null,
      chosenDistractorType: entry.chosenDistractorType ? String(entry.chosenDistractorType) : null,
      timedOut: Boolean(entry.timedOut),
      extended: Boolean(entry.extended),
      elapsedMs: Math.max(0, Math.round(Number(entry.elapsedMs) || 0)),
      timeLimitSec: Math.max(0, Math.round(Number(entry.timeLimitSec) || 0)),
      wordCount: Math.max(0, Math.round(Number(entry.wordCount) || 0)),
      at: Number.isFinite(Number(entry.at)) ? Math.round(Number(entry.at)) : null,
    }));
}

function sanitizeWrongNotes(raw) {
  const data = emptyWrongNotes();
  if (!raw || typeof raw !== 'object') return data;

  const notes = raw.notes && typeof raw.notes === 'object' ? raw.notes : {};
  for (const [id, value] of Object.entries(notes)) {
    const clean = sanitizeNote(id, value);
    if (clean) data.notes[id] = clean;
  }
  data.errorLog = sanitizeErrorLog(raw.errorLog);
  return data;
}

const WORD_BY_ID = new Map(QUIZ_WORDS.map((word) => [word.id, word]));

/** 많이 틀린 순 → 최근에 틀린 순 → 문항 id 순. */
function bySeverity(a, b) {
  if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
  const aAt = a.lastWrongAt || 0;
  const bAt = b.lastWrongAt || 0;
  if (bAt !== aAt) return bAt - aAt;
  return a.questionId.localeCompare(b.questionId);
}

/**
 * localStorage를 감싼 v2 오답 노트 및 취약 분석 저장소.
 */
export function createLifetimeStore(storage) {
  const read = () => {
    try {
      const raw = storage?.getItem(WRONG_NOTES_KEY);
      return raw ? sanitizeWrongNotes(JSON.parse(raw)) : emptyWrongNotes();
    } catch {
      return emptyWrongNotes();
    }
  };

  const write = (data) => {
    try {
      storage?.setItem(WRONG_NOTES_KEY, JSON.stringify(data));
    } catch {
      // 저장소를 쓸 수 없는 환경에서는 현재 세션에서만 유지합니다.
    }
    return data;
  };

  /**
   * 오답·시간 초과를 자동 저장합니다.
   * 이미 사용자가 삭제(dismissed)했던 문항이라도 다시 틀리면 active 상태로 복귀시킵니다.
   */
  const recordWrong = (questionOrId, meta = {}) => {
    const question = typeof questionOrId === 'string' ? getQuestion(questionOrId) : questionOrId;
    if (!question || !getQuestion(question.id)) return 0;

    const when = Math.round(Number(meta.when ?? Date.now()) || Date.now());
    const timedOut = Boolean(meta.timedOut);
    const extended = Boolean(meta.extended);
    const chosenText = meta.chosenText ? String(meta.chosenText) : null;
    const chosenDistractorType = meta.chosenDistractorType ? String(meta.chosenDistractorType) : null;
    const elapsedMs = Math.max(0, Math.round(Number(meta.elapsedMs) || 0));
    const timeLimitSec = Math.max(0, Math.round(Number(meta.timeLimitSec) || 0));

    const data = read();
    const prev = data.notes[question.id];
    const wrongCount = Math.min((prev?.wrongCount || 0) + 1, MAX_WRONG_COUNT);
    const timeoutCount = Math.min((prev?.timeoutCount || 0) + (timedOut ? 1 : 0), MAX_WRONG_COUNT);
    const extensionUsedCount = Math.min((prev?.extensionUsedCount || 0) + (extended ? 1 : 0), MAX_WRONG_COUNT);
    const recentChoices = [
      { chosenText, distractorType: chosenDistractorType, timedOut, at: when },
      ...(prev?.recentChoices || []),
    ].slice(0, MAX_RECENT_CHOICES);

    data.notes[question.id] = {
      bookId: question.bookId,
      setId: question.setId,
      wordId: question.wordId,
      type: question.type,
      difficulty: question.difficulty,
      clueType: question.clueType,
      syntaxCodes: question.syntaxCodes.slice(),
      tags: question.tags.slice(),
      wrongCount,
      timeoutCount,
      extensionUsedCount,
      lastWrongAt: when,
      status: 'active',
      dismissedAt: null,
      recentChoices,
    };

    data.errorLog.push({
      eventId: `evt_${when}_${data.errorLog.length + 1}`,
      questionId: question.id,
      variantOf: question.variantOf || null,
      bookId: question.bookId,
      setId: question.setId,
      type: question.type,
      difficulty: question.difficulty,
      syntaxCodes: question.syntaxCodes.slice(),
      clueType: question.clueType,
      chosenText,
      chosenDistractorType,
      timedOut,
      extended,
      elapsedMs,
      timeLimitSec,
      wordCount: question.wordCount || 0,
      at: when,
    });
    if (data.errorLog.length > MAX_ERROR_LOG) {
      data.errorLog = data.errorLog.slice(-MAX_ERROR_LOG);
    }

    write(data);
    return wrongCount;
  };

  /** 사용자가 오답 리스트에서 문항을 삭제(소프트 삭제)합니다. 분석 이력은 보존됩니다. */
  const dismissNote = (questionId, when = Date.now()) => {
    const data = read();
    const note = data.notes[questionId];
    if (!note || note.status === 'dismissed') return false;
    note.status = 'dismissed';
    note.dismissedAt = Math.round(Number(when) || Date.now());
    write(data);
    return true;
  };

  const dismissNotes = (questionIds, when = Date.now()) => {
    const ids = Array.isArray(questionIds) ? questionIds : [];
    if (!ids.length) return 0;
    const data = read();
    const at = Math.round(Number(when) || Date.now());
    let changed = 0;
    for (const id of ids) {
      const note = data.notes[id];
      if (note && note.status !== 'dismissed') {
        note.status = 'dismissed';
        note.dismissedAt = at;
        changed += 1;
      }
    }
    if (changed > 0) write(data);
    return changed;
  };

  const clearAllIncludingHistory = () => {
    const empty = emptyWrongNotes();
    write(empty);
    return empty;
  };

  /** 기본은 active 오답만 많이 틀린 순으로 돌려줍니다. */
  const list = ({ includeDismissed = false } = {}) =>
    Object.entries(read().notes)
      .filter(([, entry]) => includeDismissed || entry.status !== 'dismissed')
      .map(([questionId, entry]) => ({ questionId, ...entry }))
      .sort(bySeverity);

  const wordStats = ({ includeDismissed = false } = {}) => {
    const byWord = new Map();
    for (const entry of list({ includeDismissed })) {
      const question = getQuestion(entry.questionId);
      const word = question && WORD_BY_ID.get(question.wordId);
      if (!question || !word) continue;

      const current = byWord.get(word.id) || {
        wordId: word.id,
        word: word.word,
        meaning: word.meaning,
        day: word.day,
        setId: word.setId,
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

  /** 향후 사용자 취약 분석 & 오답 기반 유사문제 출제를 위한 요약 통계. */
  const analyticsSummary = () => {
    const data = read();
    const allNotes = Object.values(data.notes);
    const activeNotes = allNotes.filter((n) => n.status !== 'dismissed');
    const dismissedNotes = allNotes.filter((n) => n.status === 'dismissed');

    const bySyntax = {};
    const byDistractor = {};
    const byDifficulty = { easy: 0, medium: 0, hard: 0 };
    const byClue = {};
    const bySet = {};
    let wpmSum = 0;
    let wpmCount = 0;

    for (const evt of data.errorLog) {
      if (evt.difficulty && evt.difficulty in byDifficulty) byDifficulty[evt.difficulty] += 1;
      if (evt.clueType) byClue[evt.clueType] = (byClue[evt.clueType] || 0) + 1;
      if (evt.setId) bySet[evt.setId] = (bySet[evt.setId] || 0) + 1;
      const distKey = evt.timedOut ? 'timeout' : evt.chosenDistractorType || 'unknown';
      byDistractor[distKey] = (byDistractor[distKey] || 0) + 1;
      for (const code of evt.syntaxCodes || []) {
        bySyntax[code] = (bySyntax[code] || 0) + 1;
      }
      if (evt.elapsedMs > 0 && evt.wordCount > 0) {
        wpmSum += evt.wordCount / (evt.elapsedMs / 60000);
        wpmCount += 1;
      }
    }

    return {
      schemaVersion: 2,
      activeNoteCount: activeNotes.length,
      dismissedNoteCount: dismissedNotes.length,
      totalErrorEvents: data.errorLog.length,
      avgReadingWpm: wpmCount ? Math.round(wpmSum / wpmCount) : 0,
      bySyntax,
      byDistractor,
      byDifficulty,
      byClue,
      bySet,
    };
  };

  const exportJson = () => {
    const data = read();
    return JSON.stringify(
      {
        ...data,
        summary: analyticsSummary(),
        exportedAt: new Date().toISOString(),
      },
      null,
      2
    );
  };

  return {
    read,
    recordWrong,
    dismissNote,
    dismissNotes,
    clearAllIncludingHistory,
    list,
    wordStats,
    analyticsSummary,
    exportJson,
    countFor(questionId) {
      const note = read().notes[questionId];
      return note && note.status !== 'dismissed' ? note.wrongCount : 0;
    },
    entryFor(questionId) {
      return read().notes[questionId] || null;
    },
    /** 활성 오답 문항 수 — `오답풀기 (N)`의 N입니다. */
    questionCount() {
      return list().length;
    },
    totalWrong() {
      return list().reduce((sum, entry) => sum + entry.wrongCount, 0);
    },
  };
}
