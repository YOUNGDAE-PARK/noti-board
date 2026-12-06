// 배틀 스터디 규칙 — HP·콤보·스코어·보스 데미지 계산을 한곳에 모읍니다.
//
// 학습 기록(`yunha_english_quiz_v2`)은 quizStore가 그대로 맡고, 이 파일은 배틀의
// 수치 규칙과 최고 기록(`yunha_english_quiz_battle_v1`)만 다룹니다. 두 키는 분리되어
// 있어서 배틀 기록을 지워도 푼 문제·복습 목록은 남습니다.

export const BATTLE_RECORDS_KEY = 'yunha_english_quiz_battle_v1';
/** 진행 중인 한 판의 HP·점수 — 새로고침해도 이어서 싸울 수 있게 저장합니다. */
export const BATTLE_RUN_KEY = 'yunha_english_quiz_battle_run_v1';

export const BATTLE_RULES = Object.freeze({
  playerMaxHp: 100,
  /** 오답·시간 초과 1회당 잃는 HP. 5번 맞으면 패배합니다. */
  playerHitDamage: 20,
  /** 정답 1회의 기본 공격력. */
  baseDamage: 100,
  /** 문제당 보스 HP. 25문항이면 4,000 — 콤보를 이어야 보스가 쓰러집니다. */
  bossHpPerQuestion: 160,
  /** 정답 기본 점수와 남은 시간 비율만큼의 스피드 보너스. */
  baseScore: 100,
  speedBonus: 100,
  /** 콤보 1칸마다 곱해지는 배율 (콤보 1 = ×1.0). */
  comboStep: 0.2,
  maxComboMultiplier: 3,
  /** 문제 유형별 제한 시간(초). */
  timeLimits: Object.freeze({ blank: 20, synonym: 18, antonym: 15 }),
  fallbackTimeLimit: 20,
  warningSeconds: 5,
});

/** 유형별 제한 시간. 알 수 없는 유형은 20초. */
export function timeLimitFor(question) {
  return BATTLE_RULES.timeLimits[question?.type] ?? BATTLE_RULES.fallbackTimeLimit;
}

export function comboMultiplier(combo) {
  const value = 1 + Math.max(0, combo - 1) * BATTLE_RULES.comboStep;
  return Math.round(Math.min(value, BATTLE_RULES.maxComboMultiplier) * 100) / 100;
}

/** 콤보 단계 이름 — 토스트와 배지에 씁니다. */
export function comboLabel(combo) {
  if (combo >= 7) return 'LEGENDARY';
  if (combo >= 5) return 'CRITICAL!';
  if (combo >= 3) return 'GREAT!';
  if (combo >= 2) return 'NICE!';
  return '';
}

export function emptyRecords() {
  return { bestScore: 0, maxCombo: 0, bestAccuracy: 0 };
}

function clampRatio(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.min(Math.max(number, 0), 1);
}

function positiveInt(value, fallback) {
  const number = Math.floor(Number(value));
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

/** 새 배틀 상태를 만듭니다. 보스 HP는 문항 수에 비례하고, 이미 푼 문항은 이미 깎인 것으로 봅니다. */
export function createBattleState(total, { remaining } = {}) {
  const questions = positiveInt(total, 1);
  const leftNumber = Number(remaining);
  const left = Number.isFinite(leftNumber) ? Math.min(Math.max(Math.floor(leftNumber), 0), questions) : questions;
  const bossMaxHp = questions * BATTLE_RULES.bossHpPerQuestion;
  const bossHp = Math.min(bossMaxHp, left * BATTLE_RULES.bossHpPerQuestion);
  return {
    total: questions,
    hp: BATTLE_RULES.playerMaxHp,
    maxHp: BATTLE_RULES.playerMaxHp,
    bossHp,
    bossMaxHp,
    score: 0,
    combo: 0,
    maxCombo: 0,
    hits: 0,
    misses: 0,
    defeated: false,
    bossDefeated: bossHp === 0,
  };
}

/**
 * 한 문제의 결과를 상태에 반영합니다. 상태는 새 객체로 돌려주고(불변),
 * 화면 연출에 필요한 값은 event로 따로 돌려줍니다.
 *
 * @param {object} state createBattleState가 만든 상태
 * @param {{correct: boolean, timeRatio?: number, timedOut?: boolean}} outcome
 */
export function applyOutcome(state, outcome) {
  const correct = Boolean(outcome?.correct);
  const timeRatio = clampRatio(outcome?.timeRatio);

  if (correct) {
    const combo = state.combo + 1;
    const multiplier = comboMultiplier(combo);
    const damage = Math.round(BATTLE_RULES.baseDamage * multiplier * (0.7 + 0.6 * timeRatio));
    const gained = Math.round((BATTLE_RULES.baseScore + BATTLE_RULES.speedBonus * timeRatio) * multiplier);
    const bossHp = Math.max(0, state.bossHp - damage);
    const bossDefeated = state.bossDefeated || bossHp === 0;

    return {
      state: {
        ...state,
        bossHp,
        bossDefeated,
        score: state.score + gained,
        combo,
        maxCombo: Math.max(state.maxCombo, combo),
        hits: state.hits + 1,
      },
      event: {
        type: 'hit',
        correct: true,
        damage,
        gained,
        multiplier,
        combo,
        timeRatio,
        bossDefeated: bossDefeated && !state.bossDefeated,
        defeated: false,
      },
    };
  }

  const hp = Math.max(0, state.hp - BATTLE_RULES.playerHitDamage);
  const defeated = hp === 0;

  return {
    state: {
      ...state,
      hp,
      combo: 0,
      misses: state.misses + 1,
      defeated: state.defeated || defeated,
    },
    event: {
      type: outcome?.timedOut ? 'timeout' : 'miss',
      correct: false,
      hpLoss: BATTLE_RULES.playerHitDamage,
      combo: 0,
      timeRatio,
      defeated,
      bossDefeated: false,
    },
  };
}

/** 패배 후 재도전 — HP를 가득 채우고 같은 무대에 다시 섭니다. */
export function reviveState(state) {
  return { ...state, hp: state.maxHp, defeated: false, combo: 0 };
}

/** 정답률(%) — 0으로 나누지 않습니다. */
export function accuracyOf(hits, misses) {
  const answered = hits + misses;
  return answered ? Math.round((hits / answered) * 100) : 0;
}

/** 결과 화면 등급. 정답률과 클리어 여부로 나눕니다. */
export function rankFor({ accuracy, cleared }) {
  if (!cleared) return 'F';
  if (accuracy >= 95) return 'S';
  if (accuracy >= 85) return 'A';
  if (accuracy >= 70) return 'B';
  if (accuracy >= 50) return 'C';
  return 'D';
}

function sanitizeRecords(raw) {
  const records = emptyRecords();
  if (!raw || typeof raw !== 'object') return records;
  const bestScore = Number(raw.bestScore);
  const maxCombo = Number(raw.maxCombo);
  const bestAccuracy = Number(raw.bestAccuracy);
  if (Number.isFinite(bestScore) && bestScore > 0) records.bestScore = Math.round(bestScore);
  if (Number.isFinite(maxCombo) && maxCombo > 0) records.maxCombo = Math.round(maxCombo);
  if (Number.isFinite(bestAccuracy) && bestAccuracy > 0) records.bestAccuracy = Math.min(100, Math.round(bestAccuracy));
  return records;
}

/** localStorage를 감싼 최고 기록 저장소. 저장소가 없어도 조용히 동작합니다. */export function createRecordStore(storage) {
  const read = () => {
    try {
      const raw = storage?.getItem(BATTLE_RECORDS_KEY);
      return raw ? sanitizeRecords(JSON.parse(raw)) : emptyRecords();
    } catch {
      return emptyRecords();
    }
  };

  const write = (records) => {
    try {
      storage?.setItem(BATTLE_RECORDS_KEY, JSON.stringify(records));
    } catch {
      // 저장할 수 없는 환경(사생활 보호 모드 등)에서는 이번 판 기록만 화면에 남깁니다.
    }
    return records;
  };

  return {
    read,
    /** 더 좋은 기록만 남깁니다. */
    merge(patch = {}) {
      const current = read();
      const next = {
        bestScore: Math.max(current.bestScore, Math.round(Number(patch.bestScore) || 0)),
        maxCombo: Math.max(current.maxCombo, Math.round(Number(patch.maxCombo) || 0)),
        bestAccuracy: Math.max(current.bestAccuracy, Math.min(100, Math.round(Number(patch.bestAccuracy) || 0))),
      };
      return write(next);
    },
    clear() {
      return write(emptyRecords());
    },
  };
}

/** 저장된 한 판을 지금 덱에 맞게 다듬습니다. 숫자가 깨졌으면 새 판으로 시작합니다. */
function sanitizeRun(raw, base) {
  const number = (value, fallback = 0) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  };
  const hp = Math.min(Math.max(Math.round(number(raw.hp, base.hp)), 0), base.maxHp);
  const bossHp = Math.min(Math.max(Math.round(number(raw.bossHp, base.bossHp)), 0), base.bossMaxHp);
  return {
    ...base,
    hp,
    bossHp,
    bossDefeated: bossHp === 0,
    score: Math.max(0, Math.round(number(raw.score))),
    combo: Math.max(0, Math.round(number(raw.combo))),
    maxCombo: Math.max(0, Math.round(number(raw.maxCombo))),
    hits: Math.max(0, Math.round(number(raw.hits))),
    misses: Math.max(0, Math.round(number(raw.misses))),
    defeated: hp === 0,
  };
}

export function loadBattleRun(storage) {
  try {
    const raw = storage?.getItem(BATTLE_RUN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function saveBattleRun(storage, run) {
  try {
    storage?.setItem(BATTLE_RUN_KEY, JSON.stringify(run));
  } catch {
    // 저장할 수 없는 환경에서는 새로고침 시 새 판으로 시작합니다.
  }
}

export function clearBattleRun(storage) {
  try {
    storage?.removeItem(BATTLE_RUN_KEY);
  } catch {
    // 무시
  }
}

/**
 * 한 판의 배틀을 진행하는 세션. 상태 변경과 최고 기록 저장을 함께 처리합니다.
 * 화면은 snapshot()만 읽고, 결과는 answer()가 돌려주는 event로 연출합니다.
 * run을 넘기면 같은 덱의 이전 판(새로고침 전)에서 HP·점수를 이어받습니다.
 */
export function createBattleSession({ total, remaining = total, records = emptyRecords(), run = null, onChange } = {}) {
  const fresh = createBattleState(total, { remaining });
  const restored = run && Number(run.total) === fresh.total ? sanitizeRun(run, fresh) : null;
  let state = restored || fresh;

  const notify = () => {
    if (typeof onChange === 'function') onChange(state);
  };

  return {
    snapshot() {
      return { ...state, records };
    },

    reset(nextTotal = state.total, nextRemaining = nextTotal) {
      state = createBattleState(nextTotal, { remaining: nextRemaining });
      notify();
      return state;
    },

    answer({ correct, timeRatio = 0, timedOut = false }) {
      const { state: next, event } = applyOutcome(state, { correct, timeRatio, timedOut });
      state = next;

      // 콤보·점수 최고 기록은 판이 끝나기 전에도 바로 남깁니다.
      if (event.type === 'hit') {
        records.bestScore = Math.max(records.bestScore, state.score);
        records.maxCombo = Math.max(records.maxCombo, state.maxCombo);
      }

      notify();
      return event;
    },

    finish(accuracy) {
      records.bestAccuracy = Math.max(records.bestAccuracy, Math.min(100, Math.round(Number(accuracy) || 0)));
      records.bestScore = Math.max(records.bestScore, state.score);
      records.maxCombo = Math.max(records.maxCombo, state.maxCombo);
      return records;
    },

    revive() {
      state = reviveState(state);
      notify();
      return state;
    },
  };
}
