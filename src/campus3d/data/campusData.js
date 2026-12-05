export const ROOM_COLORS = {
  class: 0x60a5fa,
  lab: 0xa78bfa,
  office: 0xfbbf24,
  amenity: 0x34d399,
  service: 0x94a3b8,
};

export const BUILDING_INFO = {
  overview: {
    title: '전체 캠퍼스 (광덕산 자락)',
    subtitle: '캠퍼스 전체 전경 (고저차 반영)',
    desc: '정문(하단 도로·주차장)에서 오르막길을 따라 본관·정보기술문화센터(상단 대지)로 올라가는 지형입니다. 인조잔디구장 아래(지하 1층)에 체육관이 위치합니다.',
    camPos: [-10, 72, 92],
    target: [0, 4, -2],
  },
  main: {
    title: '본관동 (B1F ~ 3F + 옥상 골프연습장)',
    subtitle: '본관동 · 총 52실 (상단 대지)',
    desc: '정문 오르막길과 상단 중앙도로 뒤편 북서쪽에 위치합니다. 원형 코너 로툰다와 남동쪽 사선 대계단 출입구, (옥상) 골프연습장이 특징입니다.',
    camPos: [-30, 39, 6],
    target: [-42, 9, -26],
  },
  itcenter: {
    title: '정보기술문화센터 (1F ~ 5F 대강당)',
    subtitle: '정보기술문화센터 · 총 27실 (상단 대지)',
    desc: '본관 동쪽에 위치하며 정면 출입구가 남쪽 인조잔디구장을 향합니다. 1층 시청각실·제2교무실·매점·휴머노이드실, 2층 3학년 교실·음악실, 3층 열람실, 4~5층 대강당으로 구성됩니다.',
    camPos: [-4, 39, 18],
    target: [-8, 11, -18],
  },
  hakbong: {
    title: '학봉관 (남학생 생활관)',
    subtitle: '제1생활관 · 총 96실',
    desc: '정문에서 본관으로 올라가는 오르막길 서쪽 옆에 위치하며 숙실 73실, 독서실 3실, 미술실, 샤워실 8실 등을 갖추고 있습니다.',
    camPos: [-46, 28, 48],
    target: [-46, 8, 14],
  },
  woojung: {
    title: '우정학사 (여학생 생활관)',
    subtitle: '제2생활관 · 총 50실',
    desc: '코스모스동산 → 텃밭 위쪽(북동쪽 최상단)에 세로로 길게 배치된 4층 건물로 숙실 33실, 세면실·샤워실·휴게실 등을 갖추고 있습니다.',
    camPos: [26, 30, -10],
    target: [46, 10, -33],
  },
  field: {
    title: '인조잔디구장 & 지하 1층 체육관',
    subtitle: '지상 인조잔디구장 / 지하 1층 체육관 (15실)',
    desc: '정문 앞 주차장 바로 위(지하 1층)에 종합경기장·헬스장·요가댄스실·스쿼시실(2)·탁구장·당구장이 있고, 그 상부(지상)에 인조잔디구장이 펼쳐져 있습니다.',
    camPos: [0, 24, 58],
    target: [2, 4, 16],
  },
  smartfarm: {
    title: '스마트팜 (첨단유리온실)',
    subtitle: '스마트팜 · 총 9실',
    desc: '인조잔디구장 동쪽 다목적 콘크리트 마당 너머에 위치한 첨단 유리온실로 환경제어실(1), 재배실(3), 양액실·보일러실(1), 전기실(1) 등으로 구성됩니다.',
    camPos: [54, 27, 46],
    target: [53, 8, 14],
  },
  cosmos: {
    title: '농구장·족구장 · 텃밭 · 코스모스동산',
    subtitle: '야외 체육·휴식 공간',
    desc: '정보기술문화센터와 우정학사 사이에 농구장·족구장, 코스모스동산, 텃밭이 나란히 배치되어 있습니다.',
    camPos: [22, 31, 14],
    target: [22, 6, -16],
  },
};

export const MAIN_POS = { x: -46, y: 7.0, z: -33.5 };
export const STUDENT_SPAWN = { x: -28, z: 36.2 };

export const FOCUS_TO_INTERIOR = {
  main: 'main',
  itcenter: 'itcenter',
  field: 'gym',
  woojung: 'woojung',
  hakbong: 'hakbong',
  smartfarm: 'smartfarm',
};

export const WALK_CONFIG = {
  speed: 3.6,
  run: 7.2,
  jump: 7.1,
  gravity: -19.0,
  radius: 0.38,
  maxStepUp: 0.65,
  maxDrop: 1.4,
};

export const DEFAULT_HINT_TEXT =
  '마우스 좌클릭 드래그: 회전 · 휠: 확대/축소 · 우클릭 드래그: 이동 · 건물/캐릭터 클릭 또는 C키: 상세·조작';
export const CHAR_HINT_TEXT =
  'WASD / 방향키: 이동 · Space: 점프 · Shift: 달리기 · E: 출입/상호작용 · 마우스 드래그: 시점 · C: 종료';

export const MAIN_FLOORS = {
  B1: {
    label: '지하 1층',
    y: -3.2,
    rooms: [
      { name: '물탱크', type: 'service', x: -5, z: -13, w: 6, d: 5 },
      { name: '기계실·보일러실', type: 'service', x: 1, z: -13, w: 5.5, d: 5 },
      { name: '전기배전실', type: 'service', x: 6.5, z: -13, w: 5, d: 4 },
      { name: '휴게실', type: 'amenity', x: 0, z: -8, w: 4, d: 2.5 },
      { name: '영양상담실', type: 'office', x: 1.5, z: 2.5, w: 3, d: 2.5 },
      { name: '조리실 (1~3)', type: 'service', x: 9.5, z: -1.5, w: 11, d: 4 },
      { name: '급식실 (식당 홀)', type: 'amenity', x: 10.5, z: 3, w: 14, d: 4.5 },
      { name: '창고', type: 'service', x: 16.5, z: -1.5, w: 3, d: 3.5 },
      { name: '화장실·계단', type: 'service', x: -5, z: -3, w: 4.5, d: 6 },
    ],
  },
  '1F': {
    label: '1층',
    y: 0,
    rooms: [
      { name: '방송실', type: 'lab', x: -5.5, z: -16.5, w: 4.5, d: 3.5 },
      { name: '비즈쿨실(교무회의실)', type: 'office', x: -5.5, z: -12.5, w: 4.5, d: 4 },
      { name: '과학준비실', type: 'lab', x: -5.5, z: -8.8, w: 4.5, d: 3 },
      { name: '과학실', type: 'lab', x: -5.5, z: -5, w: 4.5, d: 4.2 },
      { name: '제1교무실', type: 'office', x: -0.5, z: -10.5, w: 4.5, d: 11 },
      { name: '교육행정실', type: 'office', x: 3.5, z: -0.5, w: 4.5, d: 4 },
      { name: '교장실', type: 'office', x: 8, z: -0.5, w: 4.2, d: 4 },
      { name: '시설관리사무실', type: 'office', x: 12.2, z: -0.5, w: 4, d: 4 },
      { name: '교무서고', type: 'service', x: 2.2, z: 3.8, w: 2.5, d: 3 },
      { name: '보건실·안정실', type: 'office', x: 5.5, z: 3.8, w: 4.2, d: 3 },
      { name: '도서관 (디미온)', type: 'amenity', x: 11.2, z: 3.8, w: 6.8, d: 3.4 },
      { name: '인쇄실', type: 'service', x: 16.2, z: 3.8, w: 3, d: 3 },
      { name: '화장실·계단', type: 'service', x: -4.5, z: 1, w: 4, d: 5 },
    ],
  },
  '2F': {
    label: '2층',
    y: 3.4,
    rooms: [
      { name: 'Wee 클래스', type: 'office', x: -5.5, z: -16.8, w: 4.5, d: 3 },
      { name: 'NCS회계실무실습실', type: 'lab', x: -5.5, z: -13.2, w: 4.5, d: 3.8 },
      { name: 'NCS정보보호관리실습실', type: 'lab', x: -5.5, z: -9.2, w: 4.5, d: 3.8 },
      { name: '교구관리실·서버룸', type: 'service', x: -5.5, z: -5.2, w: 4.5, d: 3.8 },
      { name: '2-6반', type: 'class', x: -0.5, z: -15, w: 4.5, d: 4.2 },
      { name: '2-5반', type: 'class', x: -0.5, z: -10.5, w: 4.5, d: 4.2 },
      { name: '2-2반', type: 'class', x: -0.5, z: -6, w: 4.5, d: 4.2 },
      { name: '2-1반', type: 'class', x: 4.5, z: -0.5, w: 4.2, d: 4 },
      { name: '2-3반', type: 'class', x: 9, z: -0.5, w: 4.2, d: 4 },
      { name: '2-4반', type: 'class', x: 13.5, z: -0.5, w: 4.2, d: 4 },
      { name: '203호', type: 'class', x: 4.5, z: 3.8, w: 4.2, d: 3.2 },
      { name: '202호(방과후교실)', type: 'class', x: 9, z: 3.8, w: 4.2, d: 3.2 },
      { name: '201호(방과후교실)', type: 'class', x: 13.5, z: 3.8, w: 4.2, d: 3.2 },
      { name: '법인사무실', type: 'office', x: 17.2, z: 1.6, w: 2.8, d: 6.5 },
      { name: '화장실·계단', type: 'service', x: -4.5, z: 1, w: 4, d: 5 },
    ],
  },
  '3F': {
    label: '3층',
    y: 6.8,
    rooms: [
      { name: '여학생 탈의실', type: 'service', x: -5.5, z: -16.8, w: 4.5, d: 2.6 },
      { name: '1-2반', type: 'class', x: -5.5, z: -13.5, w: 4.5, d: 3.8 },
      { name: '306호·307호', type: 'class', x: -5.5, z: -9.5, w: 4.5, d: 3.8 },
      { name: '구 샤워실·상담실', type: 'office', x: -5.5, z: -5.2, w: 4.5, d: 4 },
      { name: '1-6반', type: 'class', x: -0.5, z: -14.2, w: 4.5, d: 4.2 },
      { name: '1-5반', type: 'class', x: -0.5, z: -9.8, w: 4.5, d: 4.2 },
      { name: '제3교무실', type: 'office', x: -0.5, z: -5.5, w: 4.5, d: 4 },
      { name: '1-1반', type: 'class', x: 2.5, z: 3.8, w: 4.2, d: 3.4 },
      { name: '305호(방과후교실)', type: 'class', x: 4.5, z: -0.5, w: 4.2, d: 4 },
      { name: '1-3반', type: 'class', x: 9, z: -0.5, w: 4.2, d: 4 },
      { name: '1-4반', type: 'class', x: 13.5, z: -0.5, w: 4.2, d: 4 },
      { name: '304호·303호(동아리)', type: 'lab', x: 7.5, z: 3.8, w: 4.5, d: 3.2 },
      { name: '302호·301호(동아리)', type: 'lab', x: 12.2, z: 3.8, w: 4.5, d: 3.2 },
      { name: '교복실·남학생 탈의실', type: 'service', x: 16.5, z: 3.8, w: 3.5, d: 3.2 },
      { name: '화장실·계단', type: 'service', x: -4.5, z: 1, w: 4, d: 5 },
    ],
  },
};

export const ITC_FLOORS = {
  '1F': {
    label: '1층',
    y: 0,
    rooms: [
      { name: '시청각실', type: 'amenity', x: -10.5, z: -4, w: 6.5, d: 9 },
      { name: 'NCS 사물인터넷 기획실습실', type: 'lab', x: -4.5, z: -3.5, w: 4.8, d: 7 },
      { name: 'IT프로젝트실·기계실', type: 'lab', x: -4.5, z: 2.5, w: 4.8, d: 4 },
      { name: '세미나실 (반원형)', type: 'amenity', x: 2.5, z: -6.5, w: 6, d: 5 },
      { name: '제2교무실 (3학년부)', type: 'office', x: 2.5, z: 0.5, w: 6.5, d: 6 },
      { name: '서버룸', type: 'service', x: 2.5, z: 6, w: 6.5, d: 4 },
      { name: '휴머노이드실', type: 'lab', x: -2.5, z: 6, w: 3.2, d: 3.8 },
      { name: '매점', type: 'amenity', x: -2.5, z: 10, w: 3.2, d: 3.6 },
      { name: '야외 테라스', type: 'amenity', x: 3.5, z: 10.2, w: 5, d: 3.2 },
      { name: '화장실·E/V', type: 'service', x: -0.5, z: 2.5, w: 2.5, d: 4.5 },
    ],
  },
  '2F': {
    label: '2층',
    y: 3.6,
    rooms: [
      { name: '야외 테라스', type: 'amenity', x: -10, z: -6.5, w: 5.5, d: 4 },
      { name: 'NCS방송콘텐츠제작실습실', type: 'lab', x: -10, z: -1, w: 5.5, d: 6 },
      { name: '멀티미디어실', type: 'lab', x: -10, z: 5, w: 5.5, d: 5 },
      { name: '3-6반', type: 'class', x: -4.2, z: -5.5, w: 4.5, d: 4.5 },
      { name: '3-4반', type: 'class', x: -4.2, z: -0.5, w: 4.5, d: 4.5 },
      { name: '3-2반', type: 'class', x: -4.2, z: 4.5, w: 4.5, d: 4.5 },
      { name: 'KT실', type: 'lab', x: -9.5, z: 10, w: 5, d: 4 },
      { name: '3-1반', type: 'class', x: -3.5, z: 10, w: 4.8, d: 4.2 },
      { name: '3-3반', type: 'class', x: 2, z: 10, w: 4.8, d: 4.2 },
      { name: '3-5반', type: 'class', x: 2, z: 5, w: 4.8, d: 4.5 },
      { name: '음악실 (반원형)', type: 'amenity', x: 7.5, z: 7.5, w: 5, d: 7 },
      { name: '화장실·E/V', type: 'service', x: -0.5, z: 4.5, w: 2.8, d: 5 },
    ],
  },
  '3F': {
    label: '3층',
    y: 7.2,
    rooms: [
      { name: '열람실', type: 'amenity', x: -7.5, z: -2.5, w: 11, d: 11 },
      { name: '야외 테라스', type: 'amenity', x: -9.5, z: 9.5, w: 5, d: 4.5 },
      { name: '관리실', type: 'office', x: -3.5, z: 9.5, w: 4.5, d: 4.5 },
      { name: 'NCS애니메이션콘텐츠제작실습실', type: 'lab', x: 2.2, z: 9.5, w: 5.5, d: 4.5 },
      { name: 'NCS데이터베이스프로그래밍실습실', type: 'lab', x: 2.2, z: 4.2, w: 5.5, d: 4.5 },
      { name: '테라스 (미개방)', type: 'service', x: 7.5, z: 7, w: 4.5, d: 6.5 },
      { name: '화장실·E/V', type: 'service', x: -0.5, z: 4.2, w: 2.8, d: 5 },
    ],
  },
  '4F': {
    label: '4층 대강당',
    y: 10.8,
    rooms: [
      { name: '대강당 무대', type: 'amenity', x: -10.5, z: -2.5, w: 4.5, d: 9 },
      { name: '대강당 관람석', type: 'amenity', x: -4.2, z: -2.5, w: 7.5, d: 9 },
      { name: '영사실', type: 'lab', x: 1, z: -2.5, w: 2.4, d: 4 },
      { name: '테라스 (미개방)', type: 'service', x: 5.5, z: 6, w: 7, d: 7 },
      { name: '화장실·E/V', type: 'service', x: 2.2, z: 2.5, w: 3, d: 5 },
    ],
  },
  '5F': {
    label: '5층 관람석',
    y: 14.4,
    rooms: [
      { name: '5층 상부 관람석 (대강당 발코니)', type: 'amenity', x: 0.5, z: -2.5, w: 4, d: 8.5 },
    ],
  },
};

export const GYM_FLOORS = {
  B1: {
    label: '지하 1층 체육관 내부',
    y: 0.1,
    rooms: [
      { name: '종합경기장 (실내 코트)', type: 'amenity', furn: 'gym_court', x: -4, z: 0, w: 26, d: 18 },
      { name: '스쿼시실 1·2', type: 'lab', furn: 'squash', x: 14, z: -6, w: 8, d: 8 },
      { name: '탁구장', type: 'lab', furn: 'pingpong', x: 14, z: 4, w: 8, d: 8 },
      { name: '당구장', type: 'lab', furn: 'billiard', x: 22.5, z: 4, w: 7, d: 8 },
      { name: '헬스장', type: 'lab', furn: 'fitness', x: 22.5, z: -6, w: 7, d: 8 },
      { name: '요가댄스실', type: 'amenity', x: -21, z: -6, w: 7, d: 8 },
      { name: '다목적실·운동기구실', type: 'service', x: -21, z: 4, w: 7, d: 8 },
      { name: '선수대기실·샤워실·관리실', type: 'service', x: -4, z: 12, w: 26, d: 4.5 },
    ],
  },
};

export const HAKBONG_FLOORS = {
  TYP: {
    label: '기준층 내부 (6인실·독서실)',
    y: 2.4,
    rooms: [
      { name: '남학생 숙실 (북동 6인실)', type: 'class', furn: 'dorm', x: 0, z: -7, w: 13.5, d: 7.5 },
      { name: '남학생 숙실 (남동 6인실)', type: 'class', furn: 'dorm', x: -3.5, z: 7, w: 7.5, d: 7.5 },
      { name: '독서실 (3실 중 1실)', type: 'amenity', furn: 'library', x: 4.5, z: 7, w: 6.5, d: 7.5 },
      { name: '중앙 계단·샤워실(8)·관리실', type: 'service', x: -1, z: 0, w: 10, d: 4.2 },
    ],
  },
};

export const WOOJUNG_FLOORS = {
  TYP: {
    label: '기준층 내부 (6인실·휴게실)',
    y: 7.2,
    rooms: [
      { name: '여학생 숙실 (6인실 A)', type: 'class', furn: 'dorm', x: 0, z: -6.5, w: 9.5, d: 6.5 },
      { name: '여학생 숙실 (6인실 B)', type: 'class', furn: 'dorm', x: 0, z: 0.5, w: 9.5, d: 6.5 },
      { name: '휴게실·세면실·샤워실', type: 'amenity', furn: 'cafeteria', x: 0, z: 7.2, w: 9.5, d: 5.5 },
    ],
  },
};

export const FLOOR_MAP_BY_BUILDING = {
  main: MAIN_FLOORS,
  itcenter: ITC_FLOORS,
  field: GYM_FLOORS,
  hakbong: HAKBONG_FLOORS,
  woojung: WOOJUNG_FLOORS,
};
