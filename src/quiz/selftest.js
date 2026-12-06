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
import { QUIZ_STORAGE_KEY, correctOptionIndex } from './data.js';
import { LIFETIME_WRONG_KEY } from './lifetime.js';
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

  // 12) 학습 기록: 시간 초과 저장·중복 채점 방지·복습 목록
  //     (셀프테스트는 실제 사용자 기록을 건드리지 않도록 가짜 저장소를 씁니다.)
  const studyStorage = fakeStorage();
  {
    const testController = createQuizController({ storage: studyStorage });
    const question = testController.current();
    const first = testController.answer(null, { timedOut: true });
    const second = testController.answer(0);
    const stored = JSON.parse(studyStorage.getItem(QUIZ_STORAGE_KEY) || '{}');

    const reloaded = createQuizController({ storage: studyStorage });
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
  }

  // 12-1) 누적 오답: 오답마다 +1 · 기록을 지워도 유지(non-erasable) · 오답풀기는 많은 순
  {
    const storage = fakeStorage();
    const controller = createQuizController({ storage });
    controller.setMode('blank');

    const wrongChoice = (question) => (correctOptionIndex(question) + 1) % 4;
    const q1 = controller.current();
    controller.answer(wrongChoice(q1));
    controller.next();
    const q2 = controller.current();
    controller.answer(wrongChoice(q2));

    // "기록 지우고 새 배틀"과 같은 초기화 후 한 번 더 틀리면 q1은 2회
    controller.restart();
    controller.answer(wrongChoice(controller.current()));

    const lifetimeRaw = JSON.parse(storage.getItem(LIFETIME_WRONG_KEY) || '{}');
    check(
      'lifetime-record',
      controller.lifetimeCountFor(q1.id) === 2 &&
        controller.lifetimeCountFor(q2.id) === 1 &&
        controller.lifetimeCount() === 2 &&
        lifetimeRaw.wrong?.[q1.id]?.wrongCount === 2 &&
        Number.isFinite(lifetimeRaw.wrong?.[q1.id]?.lastWrongAt),
      JSON.stringify(lifetimeRaw.wrong || null)
    );

    // 기록 지우기 → 진행 기록은 비고 누적 오답은 그대로
    controller.restart();
    check(
      'lifetime-survives-restart',
      controller.answerAt(q1.id) === null &&
        controller.lifetimeCountFor(q1.id) === 2 &&
        controller.lifetimeCount() === 2 &&
        Boolean(storage.getItem(LIFETIME_WRONG_KEY)),
      `answers=${Object.keys(controller.state.answers).length}, lifetime=${controller.lifetimeCount()}`
    );

    // 오답풀기: 많이 틀린 순(내림차순) 정렬 + 풀 수 있게 푼 기록만 지움
    const opened = controller.startLifetime();
    const order = controller.deck().map((question) => question.id);
    check(
      'lifetime-deck-order',
      opened === 2 &&
        controller.mode() === 'lifetime' &&
        order.length === 2 &&
        order[0] === q1.id &&
        order[1] === q2.id &&
        controller.answerAt(q1.id) === null,
      JSON.stringify(order)
    );

    // 오답풀기에서 맞혀도 누적 횟수는 지워지지 않음
    controller.answer(correctOptionIndex(controller.current()));
    check(
      'lifetime-kept-after-correct',
      controller.answerAt(q1.id)?.correct === true && controller.lifetimeCountFor(q1.id) === 2,
      `count=${controller.lifetimeCountFor(q1.id)}`
    );

    // 시간 초과도 같은 무게로 누적되고, 새로 만든 컨트롤러(새로고침)에서도 유지
    controller.next();
    controller.answer(null, { timedOut: true });
    const reloaded = createQuizController({ storage });
    check(
      'lifetime-timeout-reload',
      reloaded.lifetimeCountFor(q2.id) === 2 &&
        reloaded.lifetimeCount() === 2 &&
        reloaded.mode() === 'lifetime' &&
        reloaded.deck().map((question) => question.id).join() === order.join(),
      `q2=${reloaded.lifetimeCountFor(q2.id)}, mode=${reloaded.mode()}`
    );

    // 누적 오답이 0이면 오답풀기를 열지 않음 (빈 상태 안내)
    const empty = createQuizController({ storage: fakeStorage() });
    check(
      'lifetime-empty',
      empty.lifetimeCount() === 0 && empty.startLifetime() === 0 && empty.mode() === 'all',
      `mode=${empty.mode()}`
    );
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

  // 14-1) 누적 오답 UI — 오답풀기 탭과 취약 단어 패널
  const lifetimeTab = document.querySelector('.mode-tab[data-mode="lifetime"]');
  const weakBlock = document.querySelector('.weak-block');
  const weakList = document.querySelector('.weak-list');
  check(
    'dom-lifetime',
    Boolean(lifetimeTab) &&
      /오답풀기/.test(lifetimeTab.textContent) &&
      /^\(\d+\)$/.test((lifetimeTab.querySelector('.mode-count')?.textContent || '').trim()) &&
      Boolean(weakBlock) &&
      Boolean(weakList),
    `tab=${lifetimeTab?.textContent?.trim()}, weak=${Boolean(weakBlock)}`
  );

  const allPassed = checks.every((entry) => entry.ok);
  window.__quizSelftest = { allPassed, checks };
  console.log('[Quiz Battle Selftest]', JSON.stringify(window.__quizSelftest));
  return window.__quizSelftest;
}
