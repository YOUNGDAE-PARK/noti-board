// 영어 퀴즈 데이터 — 워드마스터 수능 2000 대표 단어 10개
// 표제어·뜻·Day는 원본 단어장(downloads/Word_Master_수능2000.xlsx) 표기를 그대로 따랐습니다.
// 예문은 고1~2 모의고사 수준으로 직접 작성했고, 유의어·반의어·보기 해설도 직접 정리했습니다.
//
// 진행 기록은 공유 보드(`family_noti_board_v5`)와 Google Sheets 동기화에서 분리된
// 별도 localStorage 키(`yunha_english_quiz_v2`)에만 저장됩니다.

export const QUIZ_STORAGE_KEY = 'yunha_english_quiz_v2';

export const QUIZ_TYPES = [
  {
    id: 'blank',
    label: '문장 빈칸',
    short: '빈칸',
    hint: '빈칸에 들어갈 알맞은 단어를 고르세요.',
  },
  {
    id: 'synonym',
    label: '유의어·유사어',
    short: '유의어',
    hint: '밑줄 친 단어와 의미가 가장 가까운 것을 고르세요.',
  },
  {
    id: 'antonym',
    label: '반의어',
    short: '반의어',
    hint: '밑줄 친 단어와 반대 의미의 것을 고르세요.',
  },
];

export const QUIZ_WORDS = [
  {
    id: 'provide',
    day: 'Day 01',
    word: 'provide',
    meaning: '공급하다, 준비하다',
    pos: '동사',
    forms: 'provide - provided - provided',
    related: {
      synonyms: 'supply, offer, furnish',
      antonyms: 'withhold, deny',
    },
    blank: {
      sentence:
        'The city library will ___ free internet access and quiet study rooms for all students during the exam period.',
      translation:
        '시립 도서관은 시험 기간 동안 모든 학생에게 무료 인터넷과 조용한 학습실을 제공할 것이다.',
      answer: 'provide',
      options: [
        { text: 'provide', gloss: '공급하다, 준비하다' },
        { text: 'donate', gloss: '기부하다' },
        { text: 'hesitate', gloss: '주저하다, 망설이다' },
        { text: 'penetrate', gloss: '침투하다, 꿰뚫다' },
      ],
      tip: 'provide + 사람 + with + 사물 / provide + 사물 + for + 사람 형태로 씁니다.',
    },
    synonym: {
      sentence: 'The school decided to {{provide}} every freshman with a tablet.',
      translation: '학교는 모든 신입생에게 태블릿을 제공하기로 했다.',
      answer: 'supply',
      options: [
        { text: 'supply', gloss: '공급하다, 제공하다' },
        { text: 'receive', gloss: '받다' },
        { text: 'reduce', gloss: '줄이다' },
        { text: 'postpone', gloss: '연기하다' },
      ],
      tip: 'provide ≈ supply ≈ offer: 필요한 것을 주다.',
    },
    antonym: {
      sentence: 'The city decided to {{provide}} free meals for children from low-income families.',
      translation: '시는 저소득층 가정 아이들에게 무료 급식을 제공하기로 했다.',
      answer: 'withhold',
      options: [
        { text: 'withhold', gloss: '주지 않고 보류하다' },
        { text: 'supply', gloss: '공급하다' },
        { text: 'offer', gloss: '제공하다' },
        { text: 'donate', gloss: '기부하다' },
      ],
      tip: 'withhold = hold back, refuse to give. 주는 쪽(provide)의 반대는 주지 않고 쥐고 있는 쪽입니다.',
    },
  },
  {
    id: 'donate',
    day: 'Day 05',
    word: 'donate',
    meaning: '기부하다',
    pos: '동사',
    forms: 'donate - donated - donated',
    related: {
      synonyms: 'contribute, give, present',
      antonyms: 'receive, take',
    },
    blank: {
      sentence:
        'Instead of throwing them away, she decided to ___ her old books to the school library.',
      translation: '그녀는 낡은 책을 버리는 대신 학교 도서관에 기부하기로 했다.',
      answer: 'donate',
      options: [
        { text: 'donate', gloss: '기부하다' },
        { text: 'borrow', gloss: '빌리다' },
        { text: 'hide', gloss: '숨기다' },
        { text: 'refuse', gloss: '거절하다' },
      ],
      tip: 'donate + 사물 + to + 단체·사람: ~에게 …을 기부하다.',
    },
    synonym: {
      sentence: 'She has {{donated}} more than half of her salary to medical charities.',
      translation: '그녀는 월급의 절반 이상을 의료 자선 단체에 기부해 왔다.',
      answer: 'contributed',
      options: [
        { text: 'contributed', gloss: '기부했다, 기여했다' },
        { text: 'purchased', gloss: '구매했다' },
        { text: 'borrowed', gloss: '빌렸다' },
        { text: 'refused', gloss: '거절했다' },
      ],
      tip: 'donate ≈ contribute to: 돈이나 물건을 내놓다. contribute는 "기여하다"로도 쓰입니다.',
    },
    antonym: {
      sentence: 'He {{donated}} all the prize money to a local orphanage.',
      translation: '그는 상금 전부를 지역 보육원에 기부했다.',
      answer: 'receive',
      options: [
        { text: 'receive', gloss: '받다' },
        { text: 'contribute', gloss: '기부하다' },
        { text: 'give', gloss: '주다' },
        { text: 'present', gloss: '증정하다' },
      ],
      tip: '주는 donate·give의 반대는 받는 receive·take입니다.',
    },
  },
  {
    id: 'hesitate',
    day: 'Day 10',
    word: 'hesitate',
    meaning: '주저하다, 망설이다',
    pos: '동사',
    forms: 'hesitate - hesitated - hesitated',
    related: {
      synonyms: 'waver, pause, falter',
      antonyms: 'decide, act',
    },
    blank: {
      sentence:
        'If you are not sure which course to take, do not ___ to ask your teacher for advice.',
      translation: '어떤 과목을 들을지 확실하지 않다면, 주저하지 말고 선생님께 조언을 구하세요.',
      answer: 'hesitate',
      options: [
        { text: 'hesitate', gloss: '주저하다, 망설이다' },
        { text: 'penetrate', gloss: '침투하다, 꿰뚫다' },
        { text: 'donate', gloss: '기부하다' },
        { text: 'refuse', gloss: '거절하다' },
      ],
      tip: "don't hesitate to + 동사원형: 주저하지 말고 ~하세요 (권유 표현).",
    },
    synonym: {
      sentence: 'He {{hesitated}} for a moment before he signed the contract.',
      translation: '그는 계약서에 서명하기 전에 잠시 망설였다.',
      answer: 'wavered',
      options: [
        { text: 'wavered', gloss: '망설였다, 흔들렸다' },
        { text: 'decided', gloss: '결정했다' },
        { text: 'encouraged', gloss: '격려했다' },
        { text: 'supplied', gloss: '공급했다' },
      ],
      tip: 'hesitate ≈ waver ≈ pause: 결정을 미루며 머뭇거리다.',
    },
    antonym: {
      sentence: 'She {{hesitated}} before answering the difficult question.',
      translation: '그녀는 그 어려운 질문에 답하기 전에 망설였다.',
      answer: 'decide',
      options: [
        { text: 'decide', gloss: '결정하다' },
        { text: 'waver', gloss: '망설이다' },
        { text: 'pause', gloss: '잠시 멈추다' },
        { text: 'delay', gloss: '미루다' },
      ],
      tip: '망설이다(hesitate)의 반대는 곧바로 결정하다(decide)입니다.',
    },
  },
  {
    id: 'receipt',
    day: 'Day 15',
    word: 'receipt',
    meaning: '영수증',
    pos: '명사',
    forms: 'receipt - receipts (복수)',
    related: {
      synonyms: 'proof of purchase, voucher',
      antonyms: '없음 (혼동 주의: invoice 청구서)',
    },
    blank: {
      sentence:
        'Keep the ___ in case you need to return the shoes or exchange them for a different size.',
      translation: '신발을 반품하거나 다른 사이즈로 교환할 경우를 대비해 영수증을 보관하세요.',
      answer: 'receipt',
      options: [
        { text: 'receipt', gloss: '영수증' },
        { text: 'recipe', gloss: '조리법, 비법' },
        { text: 'curriculum', gloss: '교육 과정' },
        { text: 'symptom', gloss: '증상' },
      ],
      tip: 'receipt(영수증)와 recipe(조리법)는 철자가 비슷해 시험에서 자주 혼동됩니다. receipt의 p는 소리 내지 않습니다.',
    },
    synonym: {
      sentence: 'The clerk handed me a {{receipt}} for the payment.',
      translation: '점원이 결제에 대한 영수증을 나에게 건넸다.',
      answer: 'proof of payment',
      options: [
        { text: 'proof of payment', gloss: '결제 증명' },
        { text: 'invoice', gloss: '청구서' },
        { text: 'refund', gloss: '환불' },
        { text: 'recipe', gloss: '조리법' },
      ],
      tip: '영수증은 돈을 "냈다"는 증거, 청구서(invoice)는 돈을 "내야 한다"는 요청입니다.',
    },
  },
  {
    id: 'innovation',
    day: 'Day 20',
    word: 'innovation',
    meaning: '혁신',
    pos: '명사',
    forms: 'innovation - innovations (복수) / innovate(동사)',
    related: {
      synonyms: 'breakthrough, novelty',
      antonyms: 'tradition, stagnation',
    },
    blank: {
      sentence:
        "The company's latest ___ — a battery that charges in just three minutes — surprised the whole industry.",
      translation: '3분 만에 충전되는 배터리라는 그 회사의 최신 혁신은 업계 전체를 놀라게 했다.',
      answer: 'innovation',
      options: [
        { text: 'innovation', gloss: '혁신' },
        { text: 'literature', gloss: '문학, 문헌' },
        { text: 'curriculum', gloss: '교육 과정' },
        { text: 'recipe', gloss: '조리법, 비법' },
      ],
      tip: 'innovation은 innovate(혁신하다)의 명사형입니다.',
    },
    synonym: {
      sentence: 'The new teaching method was a real {{innovation}} in language education.',
      translation: '그 새로운 교수법은 언어 교육에서 진정한 혁신이었다.',
      answer: 'breakthrough',
      options: [
        { text: 'breakthrough', gloss: '획기적인 발전' },
        { text: 'tradition', gloss: '전통' },
        { text: 'routine', gloss: '일상적인 일과' },
        { text: 'failure', gloss: '실패' },
      ],
      tip: 'innovation ≈ breakthrough: 기존 방식을 뛰어넘는 새로움.',
    },
    antonym: {
      sentence: 'The company is famous for its bold {{innovation}} in design.',
      translation: '그 회사는 디자인에서 과감한 혁신으로 유명하다.',
      answer: 'tradition',
      options: [
        { text: 'tradition', gloss: '전통' },
        { text: 'breakthrough', gloss: '획기적인 발전' },
        { text: 'novelty', gloss: '새로움' },
        { text: 'invention', gloss: '발명' },
      ],
      tip: '혁신(innovation)의 반대편에는 전통·답습(tradition)이 있습니다.',
    },
  },
  {
    id: 'curriculum',
    day: 'Day 25',
    word: 'curriculum',
    meaning: '교육 과정, 커리큘럼',
    pos: '명사',
    forms: 'curriculum - curriculums / curricula (복수)',
    related: {
      synonyms: 'course of study, syllabus',
      antonyms: '없음',
    },
    blank: {
      sentence:
        'The school revised its ___ to include coding and artificial intelligence classes for first-year students.',
      translation: '그 학교는 1학년 학생들을 위해 코딩과 인공지능 수업을 포함하도록 교육 과정을 개정했다.',
      answer: 'curriculum',
      options: [
        { text: 'curriculum', gloss: '교육 과정' },
        { text: 'receipt', gloss: '영수증' },
        { text: 'recipe', gloss: '조리법, 비법' },
        { text: 'literature', gloss: '문학, 문헌' },
      ],
      tip: '복수형은 curriculums 또는 curricula입니다.',
    },
    synonym: {
      sentence: 'Critical thinking is now a key part of the national {{curriculum}}.',
      translation: '비판적 사고는 이제 국가 교육 과정의 핵심 요소이다.',
      answer: 'course of study',
      options: [
        { text: 'course of study', gloss: '교육 과정' },
        { text: 'extracurricular activity', gloss: '교과 외 활동' },
        { text: 'tuition fee', gloss: '수업료' },
        { text: 'school uniform', gloss: '교복' },
      ],
      tip: 'curriculum은 학교가 가르치기로 정한 "과목 전체의 틀"입니다. 교과 외 활동(extracurricular)과 구분하세요.',
    },
  },
  {
    id: 'symptom',
    day: 'Day 30',
    word: 'symptom',
    meaning: '증상',
    pos: '명사',
    forms: 'symptom - symptoms (복수)',
    related: {
      synonyms: 'sign, indication',
      antonyms: 'cause (원인)',
    },
    blank: {
      sentence: 'A persistent headache and poor sleep can be an early ___ of too much stress.',
      translation: '지속되는 두통과 수면 부족은 과도한 스트레스의 초기 증상일 수 있다.',
      answer: 'symptom',
      options: [
        { text: 'symptom', gloss: '증상' },
        { text: 'recipe', gloss: '조리법, 비법' },
        { text: 'receipt', gloss: '영수증' },
        { text: 'innovation', gloss: '혁신' },
      ],
      tip: 'symptom of ~: ~의 증상. 증상이 여러 개일 때는 symptoms로 씁니다.',
    },
    synonym: {
      sentence: 'Fatigue is one of the most common {{symptoms}} of this illness.',
      translation: '피로는 이 병의 가장 흔한 증상 중 하나이다.',
      answer: 'signs',
      options: [
        { text: 'signs', gloss: '징후, 신호' },
        { text: 'cures', gloss: '치료법' },
        { text: 'causes', gloss: '원인' },
        { text: 'treatments', gloss: '치료' },
      ],
      tip: 'symptom ≈ sign: 몸에 나타난 이상 신호. 원인(cause)이나 치료(cure/treatment)와 구분하세요.',
    },
  },
  {
    id: 'literature',
    day: 'Day 35',
    word: 'literature',
    meaning: '문학, 문예, 문헌',
    pos: '명사',
    forms: 'literature (불가산) / literary(형용사)',
    related: {
      synonyms: 'literary works, writings',
      antonyms: '없음',
    },
    blank: {
      sentence:
        'She studied English ___ at university and now translates novels and poems for a living.',
      translation: '그녀는 대학에서 영문학을 공부했고, 지금은 소설과 시를 번역하며 산다.',
      answer: 'literature',
      options: [
        { text: 'literature', gloss: '문학, 문헌' },
        { text: 'curriculum', gloss: '교육 과정' },
        { text: 'receipt', gloss: '영수증' },
        { text: 'recipe', gloss: '조리법, 비법' },
      ],
      tip: 'English literature(영문학), literature review(문헌 검토)처럼 씁니다.',
    },
    synonym: {
      sentence: 'He spends most of his free time reading classic {{literature}}.',
      translation: '그는 여가 시간 대부분을 고전 문학을 읽으며 보낸다.',
      answer: 'literary works',
      options: [
        { text: 'literary works', gloss: '문학 작품' },
        { text: 'journalism', gloss: '언론, 저널리즘' },
        { text: 'recipes', gloss: '조리법' },
        { text: 'receipts', gloss: '영수증' },
      ],
      tip: 'literature는 소설·시·희곡 같은 문학 작품 전체를 가리킵니다.',
    },
  },
  {
    id: 'recipe',
    day: 'Day 40',
    word: 'recipe',
    meaning: '조리법, 비법',
    pos: '명사',
    forms: 'recipe - recipes (복수)',
    related: {
      synonyms: 'formula, method',
      antonyms: '없음 (혼동 주의: receipt 영수증)',
    },
    blank: {
      sentence: 'There is no simple ___ for success; it takes years of practice and patience.',
      translation: '성공에 대한 간단한 비법은 없다. 그것은 수년의 연습과 인내를 필요로 한다.',
      answer: 'recipe',
      options: [
        { text: 'recipe', gloss: '조리법, 비법' },
        { text: 'receipt', gloss: '영수증' },
        { text: 'symptom', gloss: '증상' },
        { text: 'curriculum', gloss: '교육 과정' },
      ],
      tip: 'a recipe for success = 성공 비법. 요리 문장이 아니어도 "비법"이라는 뜻으로 자주 쓰입니다.',
    },
    synonym: {
      sentence: 'My grandmother never measures anything; she follows her own {{recipe}}.',
      translation: '할머니는 무엇도 계량하지 않으신다. 그녀는 자신만의 비법을 따른다.',
      answer: 'formula',
      options: [
        { text: 'formula', gloss: '공식, 방법' },
        { text: 'receipt', gloss: '영수증' },
        { text: 'curriculum', gloss: '교육 과정' },
        { text: 'symptom', gloss: '증상' },
      ],
      tip: 'recipe ≈ formula: 어떤 결과를 얻는 정해진 방법.',
    },
  },
  {
    id: 'penetrate',
    day: 'Day 50',
    word: 'penetrate',
    meaning: '침투하다, 꿰뚫다',
    pos: '동사',
    forms: 'penetrate - penetrated - penetrated',
    related: {
      synonyms: 'pierce, go through',
      antonyms: 'withdraw, retreat',
    },
    blank: {
      sentence:
        'The morning sunlight could not ___ the thick curtains, so the room stayed dark until noon.',
      translation: '아침 햇빛이 두꺼운 커튼을 뚫지 못해서 방은 정오까지 어두웠다.',
      answer: 'penetrate',
      options: [
        { text: 'penetrate', gloss: '침투하다, 꿰뚫다' },
        { text: 'hesitate', gloss: '주저하다, 망설이다' },
        { text: 'donate', gloss: '기부하다' },
        { text: 'provide', gloss: '공급하다' },
      ],
      tip: '빛·소리·물이 벽이나 틈을 뚫고 들어갈 때도 penetrate를 씁니다.',
    },
    synonym: {
      sentence: 'The bullet {{penetrated}} the metal door.',
      translation: '총알이 금속 문을 꿰뚫었다.',
      answer: 'pierced',
      options: [
        { text: 'pierced', gloss: '꿰뚫었다' },
        { text: 'donated', gloss: '기부했다' },
        { text: 'hesitated', gloss: '주저했다' },
        { text: 'preserved', gloss: '보존했다' },
      ],
      tip: 'penetrate ≈ pierce ≈ go through: 뚫고 지나가다.',
    },
    antonym: {
      sentence: 'Heavy rain {{penetrated}} the roof and damaged the ceiling.',
      translation: '폭우가 지붕을 뚫고 스며들어 천장을 망가뜨렸다.',
      answer: 'withdraw',
      options: [
        { text: 'withdraw', gloss: '물러나다, 철수하다' },
        { text: 'pierce', gloss: '꿰뚫다' },
        { text: 'enter', gloss: '들어가다' },
        { text: 'invade', gloss: '침입하다' },
      ],
      tip: '안으로 파고드는 penetrate의 반대는 밖으로 물러나는 withdraw·retreat입니다.',
    },
  },
];

export const QUIZ_OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const TYPE_BY_ID = new Map(QUIZ_TYPES.map((type) => [type.id, type]));

export function getQuizType(typeId) {
  return TYPE_BY_ID.get(typeId) || null;
}

function buildQuestion(word, type) {
  const payload = word[type.id];
  if (!payload) return null;

  const answerOption = payload.options.find((option) => option.text === payload.answer);
  if (!answerOption) {
    throw new Error(`[quiz] ${word.id}:${type.id} 정답 보기가 options에 없습니다`);
  }

  return {
    id: `${word.id}:${type.id}`,
    wordId: word.id,
    type: type.id,
    typeLabel: type.label,
    typeShort: type.short,
    day: word.day,
    word: word.word,
    meaning: word.meaning,
    pos: word.pos,
    forms: word.forms,
    related: word.related,
    sentence: payload.sentence,
    translation: payload.translation,
    answer: payload.answer,
    options: payload.options,
    tip: payload.tip,
  };
}

/** 단어 × 유형 조합으로 문제 목록을 만듭니다. (빈칸 10 + 유의어 10 + 반의어 5 = 25) */
export const QUIZ_QUESTIONS = QUIZ_WORDS.flatMap((word) =>
  QUIZ_TYPES.map((type) => buildQuestion(word, type)).filter(Boolean)
);

const QUESTION_BY_ID = new Map(QUIZ_QUESTIONS.map((question) => [question.id, question]));

export function getQuestion(id) {
  return QUESTION_BY_ID.get(id) || null;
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

/** 혼합 모드에서 유형이 고르게 섞이도록 한 번 섞은 뒤, 그 순서를 계속 사용합니다. */
export function buildDeck(mode) {
  if (mode === 'all') {
    const deck = QUIZ_QUESTIONS.slice();
    const random = makeRandom(hashString('yunha-quiz-mixed-deck'));
    for (let i = deck.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }
  return QUIZ_QUESTIONS.filter((question) => question.type === mode);
}
