export const GAMEPLAY_STORAGE_KEY = 'dimigo_campus_rpg_v1';

const defaultStorage = () => (typeof localStorage === 'undefined' ? null : localStorage);

export const DAILY_QUESTS = [
  { id: 'checkin', title: '08:50 1-1반 등교 출석', place: '본관동 3층 1-1반', reward: 30 },
  { id: 'coding', title: '전공 보안·코딩 실습', place: '본관동 2층 정보보호실습실', reward: 50 },
  { id: 'meal', title: '12:50 점심 급식 먹기', place: '본관동 B1층 급식실', reward: 30 },
  { id: 'canteen', title: '쉬는시간 매점 방문', place: '정보기술문화센터 1층 매점', reward: 25 },
  { id: 'activity', title: '방과후 체육·스마트팜 활동', place: '실내체육관 또는 스마트팜', reward: 50 },
  { id: 'nightStudy', title: '19:50 야간자기주도학습', place: '정보관 3층 열람실 / 디미온', reward: 45 },
  { id: 'dormSleep', title: '22:50 생활관 점호·취침', place: '우정학사 2층 6인실 숙실', reward: 100 },
];

export const SHOP_ITEMS = [
  { id: 'tie-1', slot: 'tieGrade', value: 1, name: '1학년 마젠타 넥타이', price: 0, desc: '디미고 상징 마젠타 스트라이프' },
  { id: 'tie-2', slot: 'tieGrade', value: 2, name: '2학년 블루 넥타이', price: 40, desc: '시원한 로열블루 스트라이프' },
  { id: 'tie-3', slot: 'tieGrade', value: 3, name: '3학년 그린 넥타이', price: 40, desc: '차분한 에메랄드 스트라이프' },
  { id: 'tie-4', slot: 'tieGrade', value: 4, name: '마스터 골드 넥타이', price: 120, desc: '일과 마스터 전용 황금 타이' },
  { id: 'head-none', slot: 'headItem', value: 'none', name: '기본 핑크 헤어핀', price: 0, desc: '깔끔한 단정 교복 스타일' },
  { id: 'head-catEars', slot: 'headItem', value: 'catEars', name: '고양이 귀 머리띠 🐱', price: 60, desc: '고양이상 매력을 살려주는 헤어밴드' },
  { id: 'head-headset', slot: 'headItem', value: 'headset', name: '사이버 네온 헤드셋 🎧', price: 80, desc: '해킹방어·코딩 동아리 필수템' },
  { id: 'head-crown', slot: 'headItem', value: 'crown', name: '디미고 미니 왕관 👑', price: 150, desc: '캠퍼스 투어 챔피언 왕관' },
  { id: 'charm-pink', slot: 'bagCharm', value: 'pink', name: '핑크 폼폼 키링', price: 0, desc: '가방에 달린 기본 핑크 키링' },
  { id: 'charm-atNeon', slot: 'bagCharm', value: 'atNeon', name: '디미고 @ 네온 참', price: 50, desc: '은은하게 빛나는 디미고 로고 참' },
  { id: 'charm-trophy', slot: 'bagCharm', value: 'trophy', name: '황금 트로피 키링', price: 90, desc: '점프맵 정복 기념 황금 참' },
  { id: 'snack-boost', slot: 'consumable', value: 'boost', name: '매점 초코우유·와플 세트 🍫', price: 20, desc: '60초간 달리기·점프력 22% 증가!' },
];

export const DIMIGO_MAJORS = [
  { id: 'ebiz', name: 'e-비즈니스과', icon: '💼', color: '#f59e0b', perk: '코인 획득량 +20%' },
  { id: 'dc', name: '디지털콘텐츠과', icon: '🎨', color: '#ec4899', perk: '점프력 +10% · 콤보 유지 +1.5초' },
  { id: 'wp', name: '웹프로그래밍과', icon: '🌐', color: '#38bdf8', perk: '경험치(XP) 획득 +25%' },
  { id: 'hd', name: '해킹방어과', icon: '🛡️', color: '#a855f7', perk: '이동속도 +10% · 코인 자석 +1.5m' },
];

export const UPGRADE_DEFS = [
  {
    id: 'speed',
    name: '러닝 스파이크 ⚡',
    desc: '기본 걷기·달리기 속도 단계별 +10% 증가',
    costs: [50, 110, 200],
  },
  {
    id: 'jump',
    name: '에어 쿠션 슈즈 🦘',
    desc: '점프 높이와 체공 기동력 단계별 +8% 증가',
    costs: [50, 110, 200],
  },
  {
    id: 'magnet',
    name: '마그넷 뱃지 🧲',
    desc: '주변 3D 코인·젬 자동 흡입 반경 단계별 +1.2m 증가',
    costs: [45, 100, 185],
  },
];

export const LEVEL_TITLES = [
  '새내기 예비 디미고인',
  '정문 첫 등교 신입생',
  '오르막길 정복자',
  '디미온 탐험가',
  '인조잔디 스프린터',
  '창의 IT 챌린저',
  '생활관 모범생',
  '전공 마스터 루키',
  '디미고 올라운더',
  '전설의 이산 앰배서더',
];

export const ACHIEVEMENTS = [
  { id: 'ach-coin-1', title: '반짝이는 첫 수익', desc: '3D 코인·젬 누적 10개 수집', rewardCoins: 25, rewardXP: 30, check: (s) => s.stats.coinsCollected >= 10 },
  { id: 'ach-coin-2', title: '캠퍼스 보물사냥꾼', desc: '3D 코인·젬 누적 40개 수집', rewardCoins: 70, rewardXP: 60, check: (s) => s.stats.coinsCollected >= 40 },
  { id: 'ach-combo', title: '리듬 타는 손맛', desc: '코인 수집 6연속 콤보 달성', rewardCoins: 45, rewardXP: 40, check: (s) => s.stats.maxCombo >= 6 },
  { id: 'ach-stamps-all', title: '6대 건물 정복', desc: '6개 캠퍼스 건물 스탬프 모두 획득', rewardCoins: 90, rewardXP: 80, check: (s) => s.stamps.length >= 6 },
  { id: 'ach-quests-3', title: '모범적인 하루', desc: '신입생 일과 퀘스트 3개 이상 완료', rewardCoins: 40, rewardXP: 45, check: (s) => s.questsDone.length >= 3 },
  { id: 'ach-quests-all', title: '완벽한 디미고의 하루', desc: '신입생 일과 퀘스트 7개 모두 완주', rewardCoins: 120, rewardXP: 120, check: (s) => s.questsDone.length >= 7 },
  { id: 'ach-quiz', title: 'OT 박사', desc: '선배·선생님 OT 퀴즈 3회 정답', rewardCoins: 50, rewardXP: 50, check: (s) => s.stats.quizzesRight >= 3 },
  { id: 'ach-obby', title: '파쿠르 마스터', desc: '실내 점프맵(Obby) 트로피 1개 이상 획득', rewardCoins: 60, rewardXP: 60, check: (s) => s.stats.obbyTrophies >= 1 },
  { id: 'ach-speedrun', title: '오르막길 질주왕', desc: '정문→본관 스피드런 25초 이내 완주', rewardCoins: 80, rewardXP: 70, check: (s) => s.stats.speedrunBest !== null && s.stats.speedrunBest <= 25 },
  { id: 'ach-rush', title: '코인 러시 광풍', desc: '60초 코인 러시에서 90🪙 이상 획득', rewardCoins: 80, rewardXP: 70, check: (s) => s.stats.coinRushBest >= 90 },
  { id: 'ach-upgrade', title: '장비 풀강 준비', desc: '능력치 업그레이드 합계 Lv.3 달성', rewardCoins: 55, rewardXP: 50, check: (s) => (s.upgrades.speed + s.upgrades.jump + s.upgrades.magnet) >= 3 },
  { id: 'ach-lv5', title: '빛나는 5레벨 학생', desc: '캐릭터 성장 Lv.5 도달', rewardCoins: 100, rewardXP: 0, check: (s) => s.level >= 5 },
];

export const OT_QUIZ_POOL = [
  {
    q: '평일 수업일 기준 디미고 아침 등교(담임 조회 시작) 기준 시각은?',
    choices: ['08:30', '08:50', '09:10', '09:30'],
    answer: 1,
    explain: '평일 등교 기준 시각은 08:50이며, 09:00부터 1교시 정규수업이 시작됩니다(일과시간 운영 안내).',
  },
  {
    q: '2025년 9월 본관 1층에 새롭게 개관한 디미고 도서관의 이름은?',
    choices: ['디미온(DIMION)', '학봉재', '비즈쿨관', '디미북스'],
    answer: 0,
    explain: '2025.09.25 본관 1층에 도서관 「디미온」이 개관했습니다(학교 연혁).',
  },
  {
    q: '한국디지털미디어고등학교의 4개 학과 구성으로 올바른 것은?',
    choices: [
      'e-비즈니스과 · 디지털콘텐츠과 · 웹프로그래밍과 · 해킹방어과',
      'AI융합과 · 게임개발과 · 정보보안과 · 빅데이터과',
      '소프트웨어과 · 네트워크과 · 디자인과 · 경영정보과',
      '로봇공학과 · 스마트팜과 · 미디어과 · 금융회계과',
    ],
    answer: 0,
    explain: '신입생은 e-비즈니스과, 디지털콘텐츠과, 웹프로그래밍과, 해킹방어과 4개 학과로 편성됩니다.',
  },
  {
    q: '주말 귀가 학생이 일요일 저녁 생활관에 입소해야 하는 기준 시간대는?',
    choices: ['16:00 ~ 17:30', '18:00 ~ 19:50', '20:30 ~ 22:00', '22:00 ~ 23:30'],
    answer: 1,
    explain: '일요일 생활관 입소는 18:00~19:50이며, 20:00부터는 후문이 폐쇄됩니다.',
  },
  {
    q: '정보기술문화센터 1층 매점의 평일 점심시간 운영 시각은?',
    choices: ['12:00 ~ 12:40', '12:50 ~ 13:40', '13:30 ~ 14:20', '상시 무인 운영'],
    answer: 1,
    explain: '매점은 점심시간(12:50~13:40)과 저녁시간(18:30~19:40)에 운영됩니다.',
  },
  {
    q: '우정학사(여학생 제2생활관) 바로 앞쪽에 나란히 조성된 야외 공간은?',
    choices: ['텃밭과 코스모스동산', '옥상 골프연습장', '정문 오르막길', '지하 스쿼시실'],
    answer: 0,
    explain: '우정학사 남쪽 앞편에는 텃밭과 코스모스동산, 농구장·족구장이 자리하고 있습니다.',
  },
];

export function xpForNextLevel(level) {
  return 60 + (Math.max(1, level) - 1) * 45;
}

function createDefaultGameplayState() {
  return {
    coins: 50,
    xp: 0,
    level: 1,
    major: 'ebiz',
    upgrades: {
      speed: 0,
      jump: 0,
      magnet: 0,
    },
    stats: {
      coinsCollected: 0,
      maxCombo: 0,
      jumps: 0,
      quizzesRight: 0,
      speedrunBest: null,
      coinRushBest: 0,
      obbyTrophies: 0,
      goldMedals: 0,
    },
    achievements: [],
    questsDone: [],
    stamps: [],
    claimedRewards: [],
    ownedItems: ['tie-1', 'head-none', 'charm-pink'],
    equipped: {
      tieGrade: 1,
      headItem: 'none',
      bagCharm: 'pink',
    },
  };
}

export function loadGameplayState(storage = defaultStorage()) {
  const fallback = createDefaultGameplayState();
  try {
    const raw = storage?.getItem(GAMEPLAY_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      ...fallback,
      ...parsed,
      upgrades: { ...fallback.upgrades, ...(parsed.upgrades || {}) },
      stats: { ...fallback.stats, ...(parsed.stats || {}) },
      equipped: { ...fallback.equipped, ...(parsed.equipped || {}) },
    };
  } catch {
    return fallback;
  }
}

export function saveGameplayState(state, storage = defaultStorage()) {
  try {
    storage?.setItem(GAMEPLAY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 시크릿 모드 등 저장 제한 시 무시
  }
}

export function resetGameplayState(storage = defaultStorage()) {
  try {
    storage?.removeItem(GAMEPLAY_STORAGE_KEY);
  } catch {
    // 무시
  }
  return createDefaultGameplayState();
}
