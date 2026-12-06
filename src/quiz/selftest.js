// 퀴즈 배틀 셀프 테스트 — `quiz.html?selftest=1`로 열면 콘솔과 window.__quizSelftest에 결과를 남깁니다.
// 배포 화면에는 영향이 없고, 규칙·저장·화면 뼈대가 한 번에 검증됩니다.

import {
  BATTLE_RULES,
  accuracyOf,
  applyOutcome,
  comboMultiplier,
  createBattleSession,
  createBattleState,
  createRecordStore,
  loadBattleRun,
  rankFor,
  reviveState,
  saveBattleRun,
  timeLimitFor,
} from './battle.js';
import { createQuizController } from './quizStore.js';
import { QUIZ_STORAGE_KEY } from './data.js';
import { createCountdown } from './battleTimer.js';

function fakeStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key, value) {
      data[key] = String(value);
    },
    removeItem(key) {
      delete data[key];
    },
    dump() {
      return { ...data };
    },
  };
}

export function runQuizSelftest() {
  if (new URLSearchParams(window.location.search).get('selftest') !== '1') return null;

  const checks = [];
  const check = (name, ok, detail = '') => checks.push({ name, ok: Boolean(ok), detail });

  // 1) 콤보 배율
  check(
    'combo-multiplier',
    comboMultiplier(1) === 1 && comboMultiplier(2) === 1.2 && comboMultiplier(6) === 2 && comboMultiplier(20) === 3,
    `${comboMultiplier(1)} / ${comboMultiplier(2)} / ${comboMultiplier(6)} / ${comboMultiplier(20)}`
  );

  // 2) 정답 → 콤보·점수·스피드 보너스
  const base = createBattleState(10);
  const hit = applyOutcome(base, { correct: true, timeRatio: 0.5 });
  check(
    'hit-effects',
    hit.event.type === 'hit' &&
      hit.state.combo === 1 &&
      hit.state.score === hit.event.gained &&
      hit.event.speedBonus > 0 &&
      hit.state.hp === base.maxHp,
    `score=${hit.state.score}, speed=${hit.event.speedBonus}`
  );

  // 3) 빠른 정답이 더 높은 점수
  const slow = applyOutcome(base, { correct: true, timeRatio: 0 });
  const fast = applyOutcome(base, { correct: true, timeRatio: 1 });
  check('speed-bonus', fast.event.gained > slow.event.gained, `slow=${slow.event.gained}, fast=${fast.event.gained}`);

  // 4) 오답 → HP 감소·콤보 초기화
  const comboState = { ...base, combo: 4, maxCombo: 4 };
  const miss = applyOutcome(comboState, { correct: false, timeRatio: 0.3 });
  check(
    'miss-effects',
    miss.event.type === 'miss' && miss.state.hp === 80 && miss.state.combo === 0 && miss.state.maxCombo === 4,
    `hp=${miss.state.hp}, combo=${miss.state.combo}`
  );

  // 5) 시간 초과도 오답과 같은 처리
  const timeout = applyOutcome(base, { correct: false, timedOut: true, timeRatio: 0 });
  check(
    'timeout-effects',
    timeout.event.type === 'timeout' && timeout.event.hpLoss === BATTLE_RULES.playerHitDamage && timeout.state.hp === 80,
    `hp=${timeout.state.hp}`
  );

  // 6) HP 0 → 패배, 더 맞아도 음수로 내려가지 않음
  let dying = base;
  for (let i = 0; i < 5; i += 1) dying = applyOutcome(dying, { correct: false, timeRatio: 0 }).state;
  check('defeat', dying.hp === 0 && dying.defeated === true, `hp=${dying.hp}, defeated=${dying.defeated}`);
  const afterDefeat = applyOutcome(dying, { correct: false, timeRatio: 0 });
  check('hp-floor', afterDefeat.state.hp === 0, `hp=${afterDefeat.state.hp}`);

  // 7) 콤보가 길어져도 점수는 계속 오르고 배율은 3배에서 멈춤
  let rushing = base;
  for (let i = 0; i < 40; i += 1) rushing = applyOutcome(rushing, { correct: true, timeRatio: 1 }).state;
  check(
    'combo-cap-growth',
    rushing.combo === 40 &&
      comboMultiplier(rushing.combo) === 3 &&
      rushing.score > base.score &&
      rushing.maxCombo === 40,
    `combo=${rushing.combo}, score=${rushing.score}`
  );

  // 8) 재도전하면 HP 회복
  const revived = reviveState(dying);
  check('revive', revived.hp === revived.maxHp && revived.defeated === false, `hp=${revived.hp}`);

  // 9) 최고 기록은 더 좋은 값만 남김
  const storage = fakeStorage();
  const records = createRecordStore(storage);
  records.merge({ bestScore: 1200, maxCombo: 4, bestAccuracy: 70 });
  records.merge({ bestScore: 800, maxCombo: 6, bestAccuracy: 60 });
  const saved = records.read();
  check(
    'records-merge',
    saved.bestScore === 1200 && saved.maxCombo === 6 && saved.bestAccuracy === 70,
    JSON.stringify(saved)
  );

  // 9-1) 진행 중인 판 저장·복원 (새로고침 이어하기) + 깨진 값 보정
  const runStore = fakeStorage();
  saveBattleRun(runStore, { mode: 'all', total: 10, hp: 60, score: 500, combo: 2, maxCombo: 3, hits: 5, misses: 2 });
  const resumed = createBattleSession({ total: 10, records, run: loadBattleRun(runStore) }).snapshot();
  const clamped = createBattleSession({
    total: 10,
    records,
    run: { total: 10, hp: 900, score: -5, combo: 1, maxCombo: 2, hits: 1, misses: 0 },
  }).snapshot();
  check(
    'run-restore',
    resumed.hp === 60 && resumed.score === 500 && resumed.maxCombo === 3 && resumed.combo === 2,
    `hp=${resumed.hp}, score=${resumed.score}`
  );
  check(
    'run-clamp',
    clamped.hp === 100 && clamped.score === 0,
    `hp=${clamped.hp}, score=${clamped.score}`
  );

  // 10) 유형별 제한 시간
  const limits = {
    blank: timeLimitFor({ type: 'blank' }),
    synonym: timeLimitFor({ type: 'synonym' }),
    antonym: timeLimitFor({ type: 'antonym' }),
  };
  check(
    'time-limits',
    limits.blank === 20 && limits.synonym === 18 && limits.antonym === 15,
    JSON.stringify(limits)
  );

  // 11) 정답률·등급
  check(
    'accuracy-rank',
    accuracyOf(0, 0) === 0 && accuracyOf(3, 1) === 75 && rankFor({ accuracy: 100, cleared: true }) === 'S' && rankFor({ accuracy: 90, cleared: false }) === 'F',
    `${accuracyOf(3, 1)}, ${rankFor({ accuracy: 100, cleared: true })}`
  );

  // 12) 학습 기록: 시간 초과 저장·중복 채점 방지·복습 목록 (기존 키는 잠시 백업 후 복원)
  const rawBackup = window.localStorage.getItem(QUIZ_STORAGE_KEY);
  try {
    window.localStorage.removeItem(QUIZ_STORAGE_KEY);
    const testController = createQuizController();
    const question = testController.current();
    const first = testController.answer(null, { timedOut: true });
    const second = testController.answer(0);
    const stored = JSON.parse(window.localStorage.getItem(QUIZ_STORAGE_KEY) || '{}');

    const reloaded = createQuizController();
    const reloadedRecord = reloaded.answerAt(question.id);

    check(
      'store-timeout',
      Boolean(first) &&
        first.record.choiceIndex === null &&
        first.record.correct === false &&
        second === null &&
        stored.answers?.[question.id]?.timedOut === true,
      JSON.stringify(stored.answers?.[question.id] || null)
    );
    check(
      'store-reload',
      reloadedRecord?.timedOut === true && reloaded.reviewList().some((item) => item.question.id === question.id),
      `review=${reloaded.reviewList().length}`
    );
  } finally {
    if (rawBackup === null) window.localStorage.removeItem(QUIZ_STORAGE_KEY);
    else window.localStorage.setItem(QUIZ_STORAGE_KEY, rawBackup);
  }

  // 13) 카운트다운이 시작 상태를 올바르게 보고
  const countdown = createCountdown({});
  countdown.start(20);
  const timerSnap = countdown.snapshot();
  countdown.stop();
  check(
    'countdown-start',
    timerSnap.ratio === 1 && timerSnap.secondsLeft === 20 && timerSnap.duration === 20,
    JSON.stringify(timerSnap)
  );

  // 14) 화면 뼈대 — HUD·타이머·보기·복습 목록이 실제로 그려졌는지
  const playerFill = document.getElementById('playerHpFill');
  const stageFill = document.getElementById('stageFill');
  const options = document.querySelectorAll('[data-quiz-action="answer"]');
  const reviewList = document.querySelector('.review-list');
  const timerText = document.getElementById('timerText');
  check(
    'dom-arena',
    Boolean(playerFill?.style.transform) &&
      Boolean(stageFill?.style.transform) &&
      options.length === 4 &&
      Boolean(reviewList) &&
      /초|해설|일시정지/.test(timerText?.textContent || ''),
    `options=${options.length}, timer=${timerText?.textContent}`
  );

  const allPassed = checks.every((entry) => entry.ok);
  window.__quizSelftest = { allPassed, checks };
  console.log('[Quiz Battle Selftest]', JSON.stringify(window.__quizSelftest));
  return window.__quizSelftest;
}
