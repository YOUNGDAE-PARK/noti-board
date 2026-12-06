// 퀴즈 배틀 v2 셀프 테스트 — `quiz.html?selftest=1`로 열면 콘솔과 window.__quizSelftest에 결과를 남깁니다.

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
  useExtension,
} from './battle.js';
import { createQuizController } from './quizStore.js';
import {
  QUIZ_QUESTIONS,
  QUIZ_SETS,
  QUIZ_STORAGE_KEY,
  QUIZ_WORDS,
  correctOptionIndex,
} from './data.js';
import { WRONG_NOTES_KEY } from './lifetime.js';
import { createCountdown } from './battleTimer.js';
import { lookupWord } from './glossary.js';
import { createSpeechController, pickBestEnglishVoice, speechTextForQuestion } from './speech.js';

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

  // 1) 문제 은행 규모 & 상한 검증 (세트별 wordCount 합계 일치, ≤3문장, ≤55단어)
  const expectedWordTotal = QUIZ_SETS.reduce((sum, set) => sum + (set.wordCount || 0), 0);
  const overSentence = QUIZ_QUESTIONS.filter((q) => q.sentenceCount > 3 || q.wordCount > 55);
  check(
    'bank-integrity',
    QUIZ_SETS.length >= 2 &&
      QUIZ_WORDS.length >= 80 &&
      QUIZ_WORDS.length === expectedWordTotal &&
      overSentence.length === 0,
    `sets=${QUIZ_SETS.length}, words=${QUIZ_WORDS.length}, questions=${QUIZ_QUESTIONS.length}, violations=${overSentence.length}`
  );

  // 2) 난이도별 제한 시간 (하 30 / 중 35 / 상 40)
  const limits = {
    easy: timeLimitFor({ difficulty: 'easy' }),
    medium: timeLimitFor({ difficulty: 'medium' }),
    hard: timeLimitFor({ difficulty: 'hard' }),
    fallback: timeLimitFor({}),
  };
  check(
    'difficulty-time-limits',
    limits.easy === 30 && limits.medium === 35 && limits.hard === 40 && limits.fallback === 35,
    JSON.stringify(limits)
  );

  // 3) 시간 연장 (+10초, 세트당 최대 3회) + 연장 시 스피드 보너스 제외
  let extState = createBattleState(10);
  const extResults = [1, 2, 3, 4].map(() => {
    const res = useExtension(extState);
    extState = res.state;
    return res.ok;
  });
  const extHit = applyOutcome(createBattleState(10), { correct: true, timeRatio: 0.9, extended: true });
  const normalHit = applyOutcome(createBattleState(10), { correct: true, timeRatio: 0.9, extended: false });
  check(
    'extension-rules',
    extResults.join(',') === 'true,true,true,false' &&
      extState.extensionsLeft === 0 &&
      extHit.event.speedBonus === 0 &&
      extHit.event.gained === BATTLE_RULES.baseScore &&
      normalHit.event.gained > extHit.event.gained,
    `ext=${extResults.join(',')}, extGained=${extHit.event.gained}, normalGained=${normalHit.event.gained}`
  );

  // 4) 콤보·오답·시간 초과·부활·최고 기록·실행 복원
  const base = createBattleState(10);
  const miss = applyOutcome({ ...base, combo: 4, maxCombo: 4 }, { correct: false, timeRatio: 0.3 });
  const timeout = applyOutcome(base, { correct: false, timedOut: true, timeRatio: 0 });
  let dying = base;
  for (let i = 0; i < 5; i += 1) dying = applyOutcome(dying, { correct: false, timeRatio: 0 }).state;
  const revived = reviveState(dying);
  check(
    'battle-core',
    comboMultiplier(6) === 2 &&
      comboMultiplier(20) === 3 &&
      miss.state.hp === 80 &&
      miss.state.combo === 0 &&
      timeout.event.type === 'timeout' &&
      dying.defeated === true &&
      revived.hp === revived.maxHp,
    `hp=${miss.state.hp}, revived=${revived.hp}`
  );

  const storage = fakeStorage();
  const records = createRecordStore(storage);
  records.merge({ bestScore: 1200, maxCombo: 4, bestAccuracy: 70 });
  records.merge({ bestScore: 800, maxCombo: 6, bestAccuracy: 60 });
  const runStore = fakeStorage();
  saveBattleRun(runStore, { total: 10, hp: 60, score: 500, combo: 2, maxCombo: 3, hits: 5, misses: 2, extensionsLeft: 1 });
  const resumed = createBattleSession({ total: 10, records: records.read(), run: loadBattleRun(runStore) }).snapshot();
  check(
    'run-restore-with-extensions',
    resumed.hp === 60 && resumed.score === 500 && resumed.extensionsLeft === 1 && resumed.records.bestScore === 1200,
    `hp=${resumed.hp}, extLeft=${resumed.extensionsLeft}`
  );

  // 5) 1일치 세트 순차 풀이 + 직접 선택
  {
    const seqStore = fakeStorage();
    const ctrl = createQuizController({ storage: seqStore });
    const startSeq = ctrl.isSequential() && ctrl.activeSetId() === 'WM-D01';
    const nextSet = ctrl.advanceToNextSet();
    const afterAdv = ctrl.isSequential() && ctrl.activeSetId() === 'WM-D02';
    ctrl.selectSet('WM-D01');
    const afterDirect = !ctrl.isSequential() && ctrl.activeSetId() === 'WM-D01';
    check(
      'set-selection-and-sequential',
      startSeq && nextSet?.id === 'WM-D02' && afterAdv && afterDirect,
      `startSeq=${startSeq}, afterAdv=${afterAdv}, afterDirect=${afterDirect}`
    );
  }

  // 6) 오답 자동 저장 · 분석 로그 · 사용자 삭제(소프트 삭제) · 재오답 복귀
  {
    const noteStore = fakeStorage();
    const ctrl = createQuizController({ storage: noteStore });
    ctrl.setMode('blank');
    const wrongChoice = (q) => (correctOptionIndex(q) + 1) % 4;
    const q1 = ctrl.current();
    ctrl.answer(wrongChoice(q1), { elapsedMs: 12000, timeLimitSec: timeLimitFor(q1) });
    ctrl.next();
    const q2 = ctrl.current();
    ctrl.answer(null, { timedOut: true, elapsedMs: timeLimitFor(q2) * 1000, timeLimitSec: timeLimitFor(q2) });

    // 재시작해도 오답 노트 유지
    ctrl.restart();
    const survived = ctrl.lifetimeCount() === 2 && ctrl.lifetimeCountFor(q1.id) === 1;

    // 사용자 직접 삭제(소프트 삭제): 목록에서는 사라지고 errorLog/분석은 보존
    const dismissed = ctrl.dismissWrongNote(q1.id);
    const afterDismiss = ctrl.lifetimeCount() === 1 && ctrl.lifetime.analyticsSummary().totalErrorEvents === 2;

    // 삭제했던 문항을 다시 틀리면 active 복귀
    ctrl.answer(wrongChoice(q1), { elapsedMs: 9000, timeLimitSec: timeLimitFor(q1) });
    const reactivated = ctrl.lifetimeCount() === 2 && ctrl.lifetimeCountFor(q1.id) === 2;
    const raw = JSON.parse(noteStore.getItem(WRONG_NOTES_KEY) || '{}');
    const storedQuiz = JSON.parse(noteStore.getItem(QUIZ_STORAGE_KEY) || '{}');

    check(
      'wrong-notes-lifecycle',
      survived &&
        dismissed &&
        afterDismiss &&
        reactivated &&
        raw.schemaVersion === 2 &&
        Array.isArray(raw.errorLog) &&
        Boolean(storedQuiz.bookId),
      `survived=${survived}, afterDismiss=${afterDismiss}, reactivated=${reactivated}, events=${raw.errorLog?.length}`
    );
  }

  // 7) 타이머 연장 API 확인
  const countdown = createCountdown({});
  countdown.start(15);
  const beforeExt = countdown.snapshot();
  const extApplied = countdown.extend(10);
  const afterExt = countdown.snapshot();
  countdown.stop();
  check(
    'countdown-extend',
    beforeExt.duration === 15 && extApplied.ok && afterExt.duration === 25 && afterExt.secondsLeft === 25,
    JSON.stringify({ beforeExt, afterExt })
  );

  // 8) 정답률·등급
  check(
    'accuracy-rank',
    accuracyOf(0, 0) === 0 && accuracyOf(3, 1) === 75 && rankFor({ accuracy: 100, cleared: true }) === 'S',
    `${accuracyOf(3, 1)}`
  );

  // 9) DOM 뼈대 · 단어 뜻 툴팁 · 제시어 하이라이트 확인
  const playerFill = document.getElementById('playerHpFill');
  const stageFill = document.getElementById('stageFill');
  const options = document.querySelectorAll('[data-quiz-action="answer"]');
  const extendBtn = document.getElementById('extendBtn');
  const setBar = document.getElementById('quizSetBar');
  const timerText = document.getElementById('timerText');
  const wordTokens = document.querySelectorAll('.q-word-token');
  const wordTooltip = document.getElementById('wordTooltip');
  const targetTokens = document.querySelectorAll('.q-target .q-word-token');
  const hintKey = document.querySelector('.question-hint .hint-key');

  const g1 = lookupWord('Upgrading');
  const g2 = lookupWord('policies');
  const g3 = lookupWord('built');
  const gStop = lookupWord('the');
  check(
    'glossary-coverage',
    Boolean(g1?.meaning) && Boolean(g2?.meaning) && g3?.lemma === 'build' && gStop === null,
    `upgrading=${g1?.lemma}, policies=${g2?.lemma}, built=${g3?.lemma}`
  );

  check(
    'dom-arena-v2',
    Boolean(playerFill?.style.transform) &&
      Boolean(stageFill?.style.transform) &&
      options.length === 4 &&
      Boolean(extendBtn) &&
      Boolean(setBar?.querySelector('.set-pill')) &&
      /초|해설|일시정지/.test(timerText?.textContent || ''),
    `options=${options.length}, extend=${extendBtn?.textContent?.trim()}, timer=${timerText?.textContent}`
  );

  check(
    'dom-word-tooltip-and-hint',
    wordTokens.length > 0 &&
      Boolean(wordTooltip) &&
      targetTokens.length === 0 &&
      Boolean(hintKey?.textContent?.trim()),
    `tokens=${wordTokens.length}, targetTokens=${targetTokens.length}, hintKey=${hintKey?.textContent?.trim()}`
  );

  // 10) 브라우저 음성 합성 헬퍼 및 DOM 버튼 확인
  const blankSample = QUIZ_QUESTIONS.find((q) => q.type === 'blank');
  const synSample = QUIZ_QUESTIONS.find((q) => q.type === 'synonym');
  const blankHiddenText = speechTextForQuestion(blankSample, false);
  const blankShownText = speechTextForQuestion(blankSample, true);
  const synText = speechTextForQuestion(synSample, false);
  const pickedVoice = pickBestEnglishVoice([
    { name: 'Korean Voice', lang: 'ko-KR' },
    { name: 'Microsoft David', lang: 'en-US' },
    { name: 'Microsoft Aria Online (Natural) - English (United States)', lang: 'en-US' },
  ]);
  const speechCtrl = createSpeechController({ storage: fakeStorage() });
  const r1 = speechCtrl.getRate();
  const r2 = speechCtrl.cycleRate();
  const r3 = speechCtrl.cycleRate();
  const r4 = speechCtrl.cycleRate();
  check(
    'speech-helpers',
    /\bblank\b/.test(blankHiddenText) &&
      !blankHiddenText.includes('___') &&
      blankShownText.includes(blankSample.answer) &&
      !synText.includes('{{') &&
      pickedVoice?.name?.includes('Aria') &&
      r1 === 1 &&
      r2 === 1.15 &&
      r3 === 0.85 &&
      r4 === 1,
    `voice=${pickedVoice?.name}, rates=${[r1, r2, r3, r4].join(',')}`
  );

  const speakBtn = document.getElementById('speakSentenceBtn');
  const rateBtn = document.getElementById('speechRateBtn');
  check(
    'dom-speech-controls',
    Boolean(speakBtn) && Boolean(rateBtn) && /\dx/.test(rateBtn?.textContent || ''),
    `speak=${Boolean(speakBtn)}, rate=${rateBtn?.textContent}`
  );

  const allPassed = checks.every((entry) => entry.ok);
  window.__quizSelftest = { allPassed, checks };
  console.log('[Quiz Battle Selftest]', JSON.stringify(window.__quizSelftest));
  return window.__quizSelftest;
}
