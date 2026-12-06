// 영어 단어 퀴즈 데이터
// 출처: 워드마스터 수능 2000 (Day 01~50 중 대표 단어 10개)
// 표제어·뜻은 원본 단어장 표기를 그대로 사용하고, 오답 보기는 같은 단어장의 다른 표제어 뜻에서 골랐습니다.
export const QUIZ_STORAGE_KEY = 'family_english_quiz_v1';

export const QUIZ_WORDS = [
  {
    id: 'q_provide',
    day: 'Day 01',
    word: 'provide',
    meaning: '공급하다, 준비하다',
    distractors: ['개발하다, 발달[발전]하다', '알리다, 통지하다', '필요로 하다, 요구하다'],
    answerIndex: 0,
  },
  {
    id: 'q_donate',
    day: 'Day 05',
    word: 'donate',
    meaning: '기부하다',
    distractors: ['결론짓다, 끝내다', '분석하다', '혼동하다, 혼란시키다'],
    answerIndex: 2,
  },
  {
    id: 'q_hesitate',
    day: 'Day 10',
    word: 'hesitate',
    meaning: '주저하다, 망설이다',
    distractors: ['거절하다', '설득하다', '제한하다, 한정하다'],
    answerIndex: 1,
  },
  {
    id: 'q_receipt',
    day: 'Day 15',
    word: 'receipt',
    meaning: '영수증',
    distractors: ['특성, 특징', '통근, 통근하다', '지진, (사회·정치적) 대변동'],
    answerIndex: 3,
  },
  {
    id: 'q_innovation',
    day: 'Day 20',
    word: 'innovation',
    meaning: '혁신',
    distractors: ['폐지하다', '황제', '집안일, 허드렛일'],
    answerIndex: 2,
  },
  {
    id: 'q_curriculum',
    day: 'Day 25',
    word: 'curriculum',
    meaning: '교육 과정, 커리큘럼',
    distractors: ['소책자, 브로셔', '중대한, 결정적인', '둥지, 보금자리, 둥지를 틀다, (둥지에서) 살다'],
    answerIndex: 0,
  },
  {
    id: 'q_symptom',
    day: 'Day 30',
    word: 'symptom',
    meaning: '증상',
    distractors: ['지름, 직경', '발명하다', '어색한, 서투른'],
    answerIndex: 1,
  },
  {
    id: 'q_literature',
    day: 'Day 35',
    word: 'literature',
    meaning: '문학, 문예, 문헌',
    distractors: ['기념물, 기념관', '익명의', '견디다'],
    answerIndex: 3,
  },
  {
    id: 'q_recipe',
    day: 'Day 40',
    word: 'recipe',
    meaning: '조리법, 비법',
    distractors: ['속이다', '철학', '감탄하다, 존경하다'],
    answerIndex: 2,
  },
  {
    id: 'q_penetrate',
    day: 'Day 50',
    word: 'penetrate',
    meaning: '침투하다, 꿰뚫다',
    distractors: ['방해하다, 침범하다', '주목할 만한', '위험, 위기'],
    answerIndex: 1,
  },
];

export const QUIZ_OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function getQuizWordById(id) {
  return QUIZ_WORDS.find((item) => item.id === id) || null;
}

/** 정답 위치는 데이터에 고정해 두고, 나머지 자리에 오답 보기를 순서대로 채웁니다. */
export function buildQuizOptions(item) {
  const options = new Array(4).fill('');
  options[item.answerIndex] = item.meaning;
  let cursor = 0;
  for (let i = 0; i < options.length; i += 1) {
    if (i === item.answerIndex) continue;
    options[i] = item.distractors[cursor];
    cursor += 1;
  }
  return options;
}
