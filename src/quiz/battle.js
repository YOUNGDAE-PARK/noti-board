// 배틀 스터디 규칙 v2 — 혼자 하는 학습 챌린지의 집중력·콤보·스코어·난이도 타이머·시간 연장 계산.

export const BATTLE_RECORDS_KEY = 'yunha_english_quiz_battle_v2';
/** 진행 중인 한 판의 집중력·점수·남은 시간 연장 횟수 — 새로고침해도 이어서 도전할 수 있게 저장합니다. */
export const BATTLE_RUN_KEY = 'yunha_english_quiz_battle_run_v2';

export const BATTLE_RULES = Object.freeze({
  playerMaxHp: 100,
  /** 오답·시간 초과 1회당 잃는 집중력. 5번 놓치면 게임 오버입니다. */
  playerHitDamage: 20,
  /** 정답 기본 점수와 남은 시간 비율만큼의 스피드 보너스. */
  baseScore: 100,
  speedBonus: 100,
  /** 콤보 1칸마다 곱해지는 배율 (콤보 1 = ×1.0). */
  comboStep: 0.2,
  maxComboMultiplier: 3,
  /** 난이도(하/중/상)별 제한 시간(초). */
  timeLimitsByDifficulty: Object.freeze({ easy: 30, medium: 35, hard: 40 }),
  fallbackTimeLimit: 35,
  warningSeconds: 5,
  /** 시간 연장: 세트당 최대 3회, 문항당 최대 1회, 1회당 +10초. */
  extensionSeconds: 10,
  maxExtensionsPerSet: 3,
  maxExtensionsPerQuestion: 1,
});

/** 난이도(하=30초 / 중=35초 / 상=40초) 기준 제한 시간. */
export function timeLimitFor(question) {
  return BATTLE_RULES.timeLimitsByDifficulty[question?.difficulty] ?? BATTLE_RULES.fallbackTimeLimit;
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

/** 새 챌린지 상태. 집중력은 가득, 점수·콤보는 0, 시간 연장은 세트당 3회에서 시작합니다. */
export function createBattleState(total) {
  return {
    total: positiveInt(total, 1),
    hp: BATTLE_RULES.playerMaxHp,
    maxHp: BATTLE_RULES.playerMaxHp,
    score: 0,
    combo: 0,
    maxCombo: 0,
    hits: 0,
    misses: 0,
    extensionsLeft: BATTLE_RULES.maxExtensionsPerSet,
    extensionsUsed: 0,
    defeated: false,
  };
}

/** 세트당 시간 연장(+10초)을 1회 소모합니다. 남은 횟수가 없으면 실패를 돌려줍니다. */
export function useExtension(state) {
  if (!state || state.extensionsLeft <= 0 || state.defeated) {
    return { state, ok: false };
  }
  return {
    state: {
      ...state,
      extensionsLeft: state.extensionsLeft - 1,
      extensionsUsed: (state.extensionsUsed || 0) + 1,
    },
    ok: true,
  };
}

/**
 * 한 문제의 결과를 상태에 반영합니다. 상태는 새 객체로 돌려주고(불변),
 * 시간 연장을 사용한 문항은 공정성을 위해 스피드 보너스를 제외(0점)합니다.
 *
 * @param {object} state createBattleState가 만든 상태
 * @param {{correct: boolean, timeRatio?: number, timedOut?: boolean, extended?: boolean}} outcome
 */
export function applyOutcome(state, outcome) {
  const correct = Boolean(outcome?.correct);
  const extended = Boolean(outcome?.extended);
  const rawRatio = clampRatio(outcome?.timeRatio);
  const effectiveRatio = extended ? 0 : rawRatio;

  if (correct) {
    const combo = state.combo + 1;
    const multiplier = comboMultiplier(combo);
    const speedBonus = Math.round(BATTLE_RULES.speedBonus * effectiveRatio * multiplier);
    const gained = Math.round((BATTLE_RULES.baseScore + BATTLE_RULES.speedBonus * effectiveRatio) * multiplier);

    return {
      state: {
        ...state,
        score: state.score + gained,
        combo,
        maxCombo: Math.max(state.maxCombo, combo),
        hits: state.hits + 1,
      },
      event: {
        type: 'hit',
        correct: true,
        gained,
        multiplier,
        combo,
        timeRatio: rawRatio,
        speedBonus,
        extended,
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
      timeRatio: rawRatio,
      extended,
      defeated,
    },
  };
}

/** 게임 오버 후 재도전 — 집중력을 가득 채우고 같은 스테이지에 다시 섭니다. */
export function reviveState(state) {
  return { ...state, hp: state.maxHp, defeated: false, combo: 0 };
}

/** 정답률(%) — 0으로 나누지 않습니다. */
export function accuracyOf(hits, misses) {
  const answered = hits + misses;
  return answered ? Math.round((hits / answered) * 100) : 0;
}

/** 결과 화면 등급. 정답률과 완주 여부로 나눕니다. */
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

/** localStorage를 감싼 개인 최고 기록 저장소. 저장소가 없어도 조용히 동작합니다. */
export function createRecordStore(storage) {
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

/** 저장된 한 판을 지금 상태에 맞게 다듬습니다. 숫자가 깨졌으면 새 판으로 시작합니다. */
function sanitizeRun(raw, base) {
  const number = (value, fallback = 0) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  };
  const hp = Math.min(Math.max(Math.round(number(raw.hp, base.hp)), 0), base.maxHp);
  const extensionsLeft = Math.min(
    Math.max(Math.round(number(raw.extensionsLeft, base.extensionsLeft)), 0),
    BATTLE_RULES.maxExtensionsPerSet
  );
  const extensionsUsed = Math.min(
    Math.max(Math.round(number(raw.extensionsUsed, BATTLE_RULES.maxExtensionsPerSet - extensionsLeft)), 0),
    BATTLE_RULES.maxExtensionsPerSet
  );
  return {
    ...base,
    hp,
    score: Math.max(0, Math.round(number(raw.score))),
    combo: Math.max(0, Math.round(number(raw.combo))),
    maxCombo: Math.max(0, Math.round(number(raw.maxCombo))),
    hits: Math.max(0, Math.round(number(raw.hits))),
    misses: Math.max(0, Math.round(number(raw.misses))),
    extensionsLeft,
    extensionsUsed,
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
 * 한 판의 챌린지를 진행하는 세션. 상태 변경과 최고 기록 저장을 함께 처리합니다.
 */
export function createBattleSession({ total, records = emptyRecords(), run = null, onChange } = {}) {
  const fresh = createBattleState(total);
  const restored = run && Number(run.total) === fresh.total ? sanitizeRun(run, fresh) : null;
  let state = restored || fresh;

  const notify = () => {
    if (typeof onChange === 'function') onChange(state);
  };

  return {
    snapshot() {
      return { ...state, records };
    },

    reset(nextTotal = state.total) {
      state = createBattleState(nextTotal);
      notify();
      return state;
    },

    extend() {
      const { state: next, ok } = useExtension(state);
      if (!ok) return false;
      state = next;
      notify();
      return true;
    },

    answer({ correct, timeRatio = 0, timedOut = false, extended = false }) {
      const { state: next, event } = applyOutcome(state, { correct, timeRatio, timedOut, extended });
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
