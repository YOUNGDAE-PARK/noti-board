import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createSchoolgirl } from './student.js';
import { setupOutdoorPortals, createInteriorManager } from './interiors.js';
import { createGameplayController } from './gameplay.js';

// ============================================================================
// 1. 캠퍼스 & 평면도 데이터 (OT 자료집 건물 배치도 + 본관/정보기술문화센터 평면도)
// ============================================================================
const ROOM_COLORS = {
  class: 0x60a5fa,   // 교실
  lab: 0xa78bfa,     // IT·NCS 실습실 / 특별실
  office: 0xfbbf24,  // 교무·행정·지원실
  amenity: 0x34d399, // 도서관·열람실·휴게·매점·대강당
  service: 0x94a3b8, // 화장실·계단·기계실·탈의실
};

const BUILDING_INFO = {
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

// 본관동 평면도 (로컬 좌표: 원점 = 본관 원형 코너 중심)
// 좌측 상단 날개(-X -> -Z 방향) / 하단 날개(+X 방향)
const MAIN_FLOORS = {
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

// 정보기술문화센터 평면도 (로컬 좌표: 원점 = 중심부)
const ITC_FLOORS = {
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

// ============================================================================
// 2.5 지하 체육관 / 학봉관 / 우정학사 내부 평면도 데이터
// ============================================================================
const GYM_FLOORS = {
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

const HAKBONG_FLOORS = {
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

const WOOJUNG_FLOORS = {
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

// ============================================================================
// 2. Three.js 씬 초기화
// ============================================================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ec5e8);
const outdoorFog = new THREE.Fog(0x9ec5e8, 145, 360);
scene.fog = outdoorFog;

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 1200);
camera.position.set(...BUILDING_INFO.overview.camPos);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
container.appendChild(renderer.domElement);

// 물리 대기 산란 Sky 돔 + 노을 전용 반사 환경맵 생성
const sky = new Sky();
sky.scale.setScalar(900);
scene.add(sky);

function updateSkyShader(elevationDeg, azimuthDeg, turbidity, rayleigh, mieCoeff, mieG) {
  const u = sky.material.uniforms;
  u.turbidity.value = turbidity;
  u.rayleigh.value = rayleigh;
  u.mieCoefficient.value = mieCoeff;
  u.mieDirectionalG.value = mieG;
  const phi = THREE.MathUtils.degToRad(90 - elevationDeg);
  const theta = THREE.MathUtils.degToRad(azimuthDeg);
  const sunVec = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
  u.sunPosition.value.copy(sunVec);
  return sunVec;
}

function createSunsetEnvTexture(pmrem) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, '#1e1b4b');
  g.addColorStop(0.28, '#581c87');
  g.addColorStop(0.46, '#be185d');
  g.addColorStop(0.54, '#f97316');
  g.addColorStop(0.62, '#fbbf24');
  g.addColorStop(0.66, '#3b1d14');
  g.addColorStop(1.0, '#1c1917');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  const eqTex = new THREE.CanvasTexture(c);
  eqTex.colorSpace = THREE.SRGBColorSpace;
  eqTex.mapping = THREE.EquirectangularReflectionMapping;
  const rt = pmrem.fromEquirectangular(eqTex);
  eqTex.dispose();
  return rt.texture;
}

// PMREM 환경 반사광 (주간 / 노을 골든아워 / 야자 블루아워 환경맵)
function createTwilightEnvTexture(pmrem) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, '#0b1026');
  g.addColorStop(0.32, '#1e1b4b');
  g.addColorStop(0.50, '#3b1f47');
  g.addColorStop(0.58, '#7c2d12');
  g.addColorStop(0.64, '#1e1b2e');
  g.addColorStop(1.0, '#0f172a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  const eqTex = new THREE.CanvasTexture(c);
  eqTex.colorSpace = THREE.SRGBColorSpace;
  eqTex.mapping = THREE.EquirectangularReflectionMapping;
  const rt = pmrem.fromEquirectangular(eqTex);
  eqTex.dispose();
  return rt.texture;
}

const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();
const dayEnvTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
const sunsetEnvTexture = createSunsetEnvTexture(pmremGenerator);
const nightEnvTexture = createTwilightEnvTexture(pmremGenerator);
updateSkyShader(48, 145, 2.4, 1.15, 0.004, 0.8);
scene.environment = dayEnvTexture;
scene.environmentIntensity = 0.4;

// Post-Processing (MSAA RenderTarget + UnrealBloom + OutputPass)
const composer = new EffectComposer(
  renderer,
  new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
    type: THREE.HalfFloatType,
    samples: 4,
  })
);
composer.setSize(window.innerWidth, window.innerHeight);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.12,
  0.4,
  0.92
);
bloomPass.enabled = false; // 주간에는 블룸 블러 없이 선명하게 렌더링
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxPolarAngle = Math.PI / 2 - 0.04;
controls.minDistance = 12;
controls.maxDistance = 210;
controls.target.set(...BUILDING_INFO.overview.target);

// 조명
const hemiLight = new THREE.HemisphereLight(0xeef6ff, 0x4b5563, 0.75);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.65);
sunLight.position.set(55, 85, 50);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 260;
sunLight.shadow.camera.left = -95;
sunLight.shadow.camera.right = 95;
sunLight.shadow.camera.top = 95;
sunLight.shadow.camera.bottom = -95;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// 노을·야간 전용 캠퍼스 가로등/광장 포인트 라이트 (본관 대계단, 정보기술문화센터 앞, 정문 오르막길, 학봉관 앞)
const campusWarmLights = new THREE.Group();
campusWarmLights.visible = false;
[
  [-34, 11.5, -21, 220, 34], // 본관 안마당 & 대계단
  [-8, 10.5, -6, 180, 30],   // 정보기술문화센터 정문 앞
  [-28, 7.5, 18, 160, 30],   // 정문 오르막길 가로등
  [-28, 6.0, 34, 150, 26],   // 정문 문주 조명
  [44, 10.5, -18, 140, 26],  // 우정학사·텃밭 산책로
].forEach(([lx, ly, lz, candela, dist]) => {
  const pl = new THREE.PointLight(0xff9e44, candela, dist, 2);
  pl.position.set(lx, ly, lz);
  campusWarmLights.add(pl);
});
scene.add(campusWarmLights);

// ============================================================================
// 3. 공용 유틸 (텍스트 스프라이트 라벨, 텍스처 생성)
// ============================================================================
const allLabels = [];
const clickableTargets = [];
const windowMaterials = [];
let labelsVisible = true;

// 캐릭터 보행 가능 지면(레이캐스트 대상) 및 충돌체 레지스트리
const walkableMeshes = [];
const colliderMeshes = [];
const colliderBoxes = [];
const colliderCircles = [];

function addWalkable(...meshes) {
  meshes.forEach((m) => { if (m) walkableMeshes.push(m); });
}
function addColliderMesh(...meshes) {
  meshes.forEach((m) => { if (m) colliderMeshes.push(m); });
}
function addColliderCircle(x, z, r) {
  colliderCircles.push({ x, z, r });
}

function createLabelSprite(text, bgColor = 'rgba(15,23,42,0.82)', textColor = '#f8fafc', scale = 1) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 26px Pretendard, sans-serif';
  const paddingX = 18;
  const textWidth = ctx.measureText(text).width;
  canvas.width = Math.ceil(textWidth + paddingX * 2);
  canvas.height = 48;

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(0, 0, canvas.width, canvas.height, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = 'bold 26px Pretendard, sans-serif';
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set((canvas.width / 22) * scale, (canvas.height / 22) * scale, 1);
  sprite.renderOrder = 10;
  allLabels.push(sprite);
  return sprite;
}

function createTurfTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // 잔디 스트라이프
  const stripes = 14;
  const sw = canvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f855a' : '#277950';
    ctx.fillRect(i * sw, 0, sw + 1, canvas.height);
  }

  // 트랙 외곽 여백
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 5;
  const m = 42;
  ctx.strokeRect(m, m, canvas.width - m * 2, canvas.height - m * 2);

  // 하프라인 & 센터 서클
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, m);
  ctx.lineTo(canvas.width / 2, canvas.height - m);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 62, 0, Math.PI * 2);
  ctx.stroke();

  // 페널티 박스
  ctx.strokeRect(m, canvas.height / 2 - 110, 95, 220);
  ctx.strokeRect(canvas.width - m - 95, canvas.height / 2 - 110, 95, 220);
  ctx.strokeRect(m, canvas.height / 2 - 50, 36, 100);
  ctx.strokeRect(canvas.width - m - 36, canvas.height / 2 - 50, 36, 100);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWindowPaneTextures() {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 256;
  colorCanvas.height = 64;
  const cCtx = colorCanvas.getContext('2d');
  cCtx.fillStyle = '#1e293b';
  cCtx.fillRect(0, 0, 256, 64);

  const emitCanvas = document.createElement('canvas');
  emitCanvas.width = 256;
  emitCanvas.height = 64;
  const eCtx = emitCanvas.getContext('2d');
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 256, 64);

  // 개별 창문 칸(8칸) + 일부 소등된 창문 표현 (야간 야자 형광불빛)
  for (let i = 0; i < 8; i++) {
    const x = 4 + i * 32;
    const isLit = i !== 2 && i !== 6;
    cCtx.fillStyle = '#2563eb';
    cCtx.fillRect(x, 8, 24, 48);
    eCtx.fillStyle = isLit ? '#f0f9ff' : '#111827';
    eCtx.fillRect(x + 1, 9, 22, 46);
  }

  const mapTex = new THREE.CanvasTexture(colorCanvas);
  mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.wrapS = mapTex.wrapT = THREE.RepeatWrapping;
  mapTex.repeat.set(4, 1);

  const emitTex = new THREE.CanvasTexture(emitCanvas);
  emitTex.colorSpace = THREE.SRGBColorSpace;
  emitTex.wrapS = emitTex.wrapT = THREE.RepeatWrapping;
  emitTex.repeat.set(4, 1);

  return { mapTex, emitTex };
}

const sharedWinTex = createWindowPaneTextures();

function makeWindowMat(baseColor = 0x38bdf8, usePaneGrid = true) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: baseColor,
    map: usePaneGrid ? sharedWinTex.mapTex : null,
    emissiveMap: usePaneGrid ? sharedWinTex.emitTex : null,
    roughness: 0.14,
    metalness: 0.2,
    reflectivity: 0.85,
    clearcoat: 0.5,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
  windowMaterials.push(mat);
  return mat;
}

function createBrickTexture(baseHex = '#9c4a3b', mortarHex = '#7c382c') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, 256, 256);

  const rowH = 16;
  const colW = 32;
  for (let y = 0; y < 256; y += rowH) {
    const offset = ((y / rowH) % 2) * (colW / 2);
    for (let x = -colW; x < 256 + colW; x += colW) {
      ctx.fillStyle = baseHex;
      ctx.fillRect(x + offset + 1, y + 1, colW - 2, rowH - 2);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      if ((x + y) % 3 === 0) ctx.fillRect(x + offset + 1, y + 1, colW - 2, rowH - 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function createPanelTexture(baseHex = '#d6d3d1', lineHex = '#94a3b8') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = lineHex;
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

const sharedBrickTex = createBrickTexture('#c48466', '#a4674d');
const sharedHakbongBrickTex = createBrickTexture('#c78869', '#a6694e');
const sharedPanelTex = createPanelTexture('#e2ddd5', '#b8b2a8');
const sharedWoojungTex = createPanelTexture('#dce2ea', '#94a3b8');

function createCurtainWallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // 청록색 반사 유리 그라데이션
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#1b5e66');
  grad.addColorStop(0.45, '#2b8a92');
  grad.addColorStop(0.55, '#19545c');
  grad.addColorStop(1, '#23757e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // 수직·수평 알루미늄 멀리언 프레임
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  for (let x = 0; x <= 256; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 42) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
  }
  // 층간 스팬드럴 바
  ctx.fillStyle = 'rgba(203, 213, 225, 0.32)';
  ctx.fillRect(0, 122, 256, 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

const sharedCurtainWallTex = createCurtainWallTexture();

function createDimigoLogoTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  // 디미고 상징 마젠타/핑크 '@' 심볼 로고
  ctx.strokeStyle = '#db2777';
  ctx.lineCap = 'round';
  ctx.lineWidth = 22;
  // 외곽 원호
  ctx.beginPath();
  ctx.arc(128, 128, 84, Math.PI * 0.22, Math.PI * 1.92);
  ctx.stroke();
  // 내부 'd' / '@' 고리
  ctx.lineWidth = 20;
  ctx.beginPath();
  ctx.arc(122, 132, 42, 0, Math.PI * 2);
  ctx.stroke();
  // 우측 연결선
  ctx.beginPath();
  ctx.moveTo(164, 92);
  ctx.lineTo(164, 154);
  ctx.arc(184, 152, 20, Math.PI, 0, true);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const sharedDimigoLogoTex = createDimigoLogoTexture();

function createGateSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 124);

  // 좌측 핑크 '@' 심볼
  ctx.strokeStyle = '#e11d74';
  ctx.lineCap = 'round';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 64, 30, Math.PI * 0.2, Math.PI * 1.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(62, 66, 15, 0, Math.PI * 2);
  ctx.stroke();

  // 학교명 텍스트
  ctx.fillStyle = '#334155';
  ctx.font = '600 18px Pretendard, sans-serif';
  ctx.fillText('학교법인 이산학원', 118, 42);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px Pretendard, sans-serif';
  ctx.fillText('한국디지털미디어고등학교', 116, 80);
  ctx.fillStyle = '#475569';
  ctx.font = '600 14px Pretendard, sans-serif';
  ctx.fillText('KOREA DIGITAL MEDIA HIGH SCHOOL', 118, 106);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const sharedGateSignTex = createGateSignTexture();

// ============================================================================
// 4. 지형, 광덕산 자락, 도로, 교문, 운동장, 야외 시설
// ============================================================================
function buildEnvironment() {
  // 대지
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(340, 260),
    new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  ground.receiveShadow = true;
  scene.add(ground);

  // 아스팔트 캠퍼스 하단 전면부 (정문·지하 체육관 앞 주차장 레벨: y=0)
  const lowerPlaza = new THREE.Mesh(
    new THREE.BoxGeometry(170, 0.1, 20),
    new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.9 })
  );
  lowerPlaza.position.set(2, 0, 35);
  lowerPlaza.receiveShadow = true;
  scene.add(lowerPlaza);
  addWalkable(lowerPlaza);

  // 상단 캠퍼스 대지 (인조잔디구장 y=5.0보다 2m 높은 y=7.0 단차, Z: -54.0 ~ -1.2)
  const upperTerrace = new THREE.Mesh(
    new THREE.BoxGeometry(142, 7.0, 52.8),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })
  );
  upperTerrace.position.set(4, 3.5, -27.6);
  upperTerrace.receiveShadow = true;
  scene.add(upperTerrace);
  addWalkable(upperTerrace);

  // 남측 전면 도로 & 체육관 앞 주차장 구획선 (y=0.05)
  const frontRoad = new THREE.Mesh(
    new THREE.BoxGeometry(200, 0.12, 10),
    new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.9 })
  );
  frontRoad.position.set(0, 0.02, 41);
  frontRoad.receiveShadow = true;
  scene.add(frontRoad);
  addWalkable(frontRoad);

  // 체육관 앞 주차장(하단 y=0) 및 우정학사 서측 주차장(상단 y=5.0)
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  for (let px = -20; px <= 26; px += 3.2) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 3.6), stripeMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(px, 0.08, 32.8);
    scene.add(line);
  }
  const parkLbl = createLabelSprite('체육관 앞 주차장', 'rgba(30,41,59,0.88)', '#e2e8f0', 0.78);
  parkLbl.position.set(3, 2.4, 33.5);
  scene.add(parkLbl);

  // 우정학사·텃밭 동측 세로 주차장 구획선 (y=7.06)
  for (let pz = -34; pz <= -10; pz += 3.0) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.14), stripeMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(57, 7.06, pz);
    scene.add(line);
  }

  // 정보기술문화센터 남측 중앙도로변 주차 구획선 (y=7.06)
  for (let px = -14; px <= 24; px += 2.8) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 3.2), stripeMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(px, 7.06, -4.8);
    scene.add(line);
  }

  // 중앙 동서 캠퍼스 도로 (상단 y=7.0)
  const midRoad = new THREE.Mesh(
    new THREE.BoxGeometry(126, 0.12, 4.5),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 })
  );
  midRoad.position.set(2, 7.03, -3.5);
  midRoad.receiveShadow = true;
  scene.add(midRoad);
  addWalkable(midRoad);

  // 정문 -> 본관동 오르막길 (z=34.5, y=0 -> z=-2.5, y=7.0 경사 램프)
  const rampLen = Math.hypot(37, 7.0);
  const rampAngle = Math.atan2(7.0, 37);
  const uphillRoad = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 0.35, rampLen),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 })
  );
  uphillRoad.position.set(-28, 3.5, 16);
  uphillRoad.rotation.x = rampAngle;
  uphillRoad.receiveShadow = true;
  scene.add(uphillRoad);
  addWalkable(uphillRoad);
  const uphillLbl = createLabelSprite('본관동 오르막길', 'rgba(30,41,59,0.85)', '#fde68a', 0.72);
  uphillLbl.position.set(-28, 6.2, 16);
  scene.add(uphillLbl);

  // 광덕산 자락 (북측 산지 언덕 — 상단 대지 z=-54 뒤쪽으로 배치)
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x2d5a27, roughness: 0.95 });
  const hills = [
    [-65, 18, -98, 58, 36, 40],
    [-8, 24, -104, 74, 44, 42],
    [48, 20, -100, 62, 38, 40],
    [-108, 14, -30, 36, 24, 54],
    [108, 12, -28, 36, 20, 52],
  ];
  for (const [x, y, z, rx, ry, rz] of hills) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), hillMat);
    hill.scale.set(rx, ry, rz);
    hill.position.set(x, y - ry * 0.45, z);
    hill.receiveShadow = true;
    scene.add(hill);
  }

  // 나무 배치 (상단 대지 영역 나무는 y=7.0 지면 위에 배치, 본관 뒤편으로 여유 있게 이격)
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x2f6e2b, roughness: 0.85 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x3f8236, roughness: 0.85 });
  const treeCoords = [
    [-75, -28], [-64, -46], [-52, -48], [-38, -48], [-22, -46], [-8, -43], [12, -42], [26, -42],
    [64, -42], [70, -24], [-72, 34], [-36, 34], [-18, 34], [42, 34], [68, 32], [-64, 14],
  ];
  treeCoords.forEach(([tx, tz], idx) => {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 2.2, 6), trunkMat);
    trunk.position.y = 1.1;
    trunk.castShadow = true;
    const crown = new THREE.Mesh(
      new THREE.DodecahedronGeometry(2.1 + (idx % 3) * 0.4, 0),
      idx % 2 === 0 ? leafMat1 : leafMat2
    );
    crown.position.y = 3.4;
    crown.castShadow = true;
    g.add(trunk, crown);
    const ty = tx >= -66 && tx <= 74 && tz <= -2 ? 7.0 : 0;
    g.position.set(tx, ty, tz);
    scene.add(g);
    addColliderCircle(tx, tz, 0.6);
  });

  // 교문 (정문: 어두운 석재 문주 + 현판 + 거대 3D '@' 조형물 + 우측 스틸 빔 / 후문)
  const makeGate = (x, z, labelText, rotY = 0, isMainGate = false) => {
    const gate = new THREE.Group();
    const pillarMat = new THREE.MeshStandardMaterial({
      color: isMainGate ? 0x1e293b : 0xd6d3d1,
      roughness: 0.55,
    });
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 3.8, 1.0), pillarMat);
    p1.position.set(-2.6, 1.9, 0);
    const p2 = p1.clone();
    p2.position.set(2.6, 1.9, 0);
    p1.castShadow = p2.castShadow = true;
    gate.add(p1, p2);
    addColliderMesh(p1, p2);

    if (isMainGate) {
      // 흰색 학교 현판 보드
      const signBoard = new THREE.Mesh(
        new THREE.BoxGeometry(6.4, 1.35, 0.95),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
      );
      signBoard.position.set(0, 4.45, 0);
      signBoard.castShadow = true;
      const signFront = new THREE.Mesh(
        new THREE.PlaneGeometry(6.2, 1.25),
        new THREE.MeshBasicMaterial({ map: sharedGateSignTex })
      );
      signFront.position.set(0, 4.45, 0.49);
      const signBack = signFront.clone();
      signBack.rotation.y = Math.PI;
      signBack.position.z = -0.49;

      // 상단 거대 3D '@' 실버 조형물
      const sculptMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.65, roughness: 0.25 });
      const atGroup = new THREE.Group();
      atGroup.position.set(2.2, 6.7, 0);
      const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.36, 12, 28, Math.PI * 1.75), sculptMat);
      outerRing.rotation.z = Math.PI * 0.2;
      const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.34, 12, 24), sculptMat);
      const atStem = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.65, 0.68), sculptMat);
      atStem.position.set(0.82, 0.1, 0);
      atGroup.add(outerRing, innerRing, atStem);

      // 우측 체육관 옹벽 방면 수평 스틸 빔
      const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.34, 0.42), sculptMat);
      sideBeam.position.set(6.2, 6.7, 0);

      gate.add(signBoard, signFront, signBack, atGroup, sideBeam);
    } else {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.6, 1.2), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      beam.position.set(0, 3.8, 0);
      beam.castShadow = true;
      gate.add(beam);
    }

    const lbl = createLabelSprite(labelText, 'rgba(30,41,59,0.9)', '#fde047', 0.85);
    lbl.position.set(0, isMainGate ? 9.4 : 5.4, 0);
    gate.add(lbl);
    gate.position.set(x, 0, z);
    gate.rotation.y = rotY;
    scene.add(gate);
  };
  makeGate(-28, 35.0, '교문 (정문)', 0, true);
  makeGate(-60, -2.5, '교문 (후문)', Math.PI / 2, false);
  // 후문은 상단 도로 레벨(y=7.0)
  scene.children[scene.children.length - 1].position.y = 7.0;

  // (지상 y=5.0) 인조잔디구장 / (지하 1층 y=0~5.0) 체육관
  const fieldGroup = new THREE.Group();
  fieldGroup.position.set(2, 0, 15);

  // 지하 1층 체육관 외벽(주차장 쪽 전면 창/출입구 포함)
  const gymMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
  const gymBody = new THREE.Mesh(new THREE.BoxGeometry(54, 4.9, 30), gymMat);
  gymBody.position.y = 2.45;
  gymBody.castShadow = gymBody.receiveShadow = true;
  fieldGroup.add(gymBody);
  addColliderMesh(gymBody);

  // 주차장 방면(남측) 지하 체육관 유리창 띠 & 입구
  const gymWin = makeWindowMat(0x7dd3fc);
  const gymGlassBand = new THREE.Mesh(new THREE.BoxGeometry(44, 1.8, 0.3), gymWin);
  gymGlassBand.position.set(0, 2.8, 15.05);
  fieldGroup.add(gymGlassBand);

  const track = new THREE.Mesh(
    new THREE.BoxGeometry(56, 0.22, 32),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.85 }) // 실제 항공사진 파란색 우레탄 테두리
  );
  track.position.y = 5.02;
  track.receiveShadow = true;
  fieldGroup.add(track);
  addWalkable(track);

  // 북측 콘크리트 스탠드 계단 (인조잔디구장 y=5.0 → 중앙도로·정보기술문화센터 y=7.0 단차 연결)
  const bleacherMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(52, 0.42, 0.85), bleacherMat);
    step.position.set(0, 5.22 + s * 0.4, -13.8 - s * 0.75);
    step.receiveShadow = true;
    fieldGroup.add(step);
    addWalkable(step);
  }
  const gymGateBox = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 2.1, 2.8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
  );
  gymGateBox.position.set(-10, 6.2, -15.6);
  addColliderMesh(gymGateBox);
  const gymGateBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 1.4),
    new THREE.MeshBasicMaterial({ color: 0xe11d74 })
  );
  gymGateBadge.position.set(-10, 6.4, -14.18);
  fieldGroup.add(gymGateBox, gymGateBadge);

  // 인조잔디구장 ~ 스마트팜 사이 동측 다목적 마당/데크 (X: 30 ~ 41, 모래·코트 2면)
  const eastApronBase = new THREE.Mesh(
    new THREE.BoxGeometry(11, 5.0, 32),
    new THREE.MeshStandardMaterial({ color: 0xc2b29b, roughness: 0.92 })
  );
  eastApronBase.position.set(33.5, 2.5, 0);
  eastApronBase.receiveShadow = true;
  fieldGroup.add(eastApronBase);
  addWalkable(eastApronBase);

  [-6.5, 6.5].forEach((cz) => {
    const cLine = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(8.5, 0.05, 10)),
      new THREE.LineBasicMaterial({ color: 0xffffff })
    );
    cLine.position.set(33.5, 5.03, cz);
    fieldGroup.add(cLine);
  });

  // 운동장 서측·남측·동측 파란색 안전 펜스 (실제 홈페이지 전경 반영)
  const fenceMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    wireframe: true,
    transparent: true,
    opacity: 0.75,
  });
  const westFence = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.2, 32), fenceMat);
  westFence.position.set(-28, 6.2, 0);
  const eastFence = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.2, 32), fenceMat);
  eastFence.position.set(39, 6.2, 0);
  const southFence = new THREE.Mesh(new THREE.BoxGeometry(67, 2.2, 0.15), fenceMat);
  southFence.position.set(5.5, 6.2, 16);
  fieldGroup.add(westFence, eastFence, southFence);
  addColliderMesh(westFence, eastFence, southFence);

  const turf = new THREE.Mesh(
    new THREE.PlaneGeometry(50, 26),
    new THREE.MeshStandardMaterial({ map: createTurfTexture(), roughness: 0.85 })
  );
  turf.rotation.x = -Math.PI / 2;
  turf.position.y = 5.15;
  turf.receiveShadow = true;
  fieldGroup.add(turf);
  addWalkable(turf);

  // 골대 2개 (y=5.15 기준)
  const goalMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
  [-22.8, 22.8].forEach((gx) => {
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 5), goalMat);
    crossbar.position.set(gx, 7.35, 0);
    const post1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), goalMat);
    post1.position.set(gx, 6.25, -2.5);
    const post2 = post1.clone();
    post2.position.set(gx, 6.25, 2.5);
    fieldGroup.add(crossbar, post1, post2);
    addColliderCircle(2 + gx, 15 - 2.5, 0.25);
    addColliderCircle(2 + gx, 15 + 2.5, 0.25);
  });

  const fieldLbl = createLabelSprite('(지상) 인조잔디구장', 'rgba(20,83,45,0.88)', '#ecfdf5', 0.95);
  fieldLbl.position.set(0, 9.2, 0);
  const gymLbl = createLabelSprite('(지하 1층) 실내 체육관 · 스쿼시 · 헬스', 'rgba(15,23,42,0.9)', '#bae6fd', 0.85);
  gymLbl.position.set(0, 3.2, 16.5);
  fieldGroup.add(fieldLbl, gymLbl);
  gymBody.userData = { focusKey: 'field' };
  track.userData = { focusKey: 'field' };
  turf.userData = { focusKey: 'field' };
  clickableTargets.push(gymBody, track, turf);

  // 지하 1층 체육관 내부 평면도 그룹 (기본 숨김, 단면 보기 시 인조잔디 데크 숨기고 내부 표시)
  const gymExtGroup = new THREE.Group();
  gymExtGroup.add(gymBody, gymGlassBand, track, turf, fieldLbl, gymLbl);
  // 골대도 외관 그룹에 포함
  fieldGroup.children.filter((c) => !c.isGroup && c !== gymExtGroup).forEach((c) => gymExtGroup.add(c));
  fieldGroup.add(gymExtGroup);
  floorSystem.field = { group: fieldGroup, exterior: gymExtGroup, floorGroups: {}, activeFloor: 'EXT' };

  const gymB1 = new THREE.Group();
  gymB1.visible = false;
  const gymSlab = new THREE.Mesh(
    new THREE.BoxGeometry(54, 0.25, 30),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 })
  );
  gymSlab.position.y = 0;
  gymB1.add(gymSlab);
  GYM_FLOORS.B1.rooms.forEach((r) => {
    const { mesh, lbl } = createRoomMesh(r, GYM_FLOORS.B1.y, 2.4);
    mesh.userData.focusKey = 'field';
    mesh.userData.floorKey = 'B1';
    gymB1.add(mesh, lbl);
  });
  floorSystem.field.floorGroups.B1 = gymB1;
  fieldGroup.add(gymB1);

  scene.add(fieldGroup);

  // 정보기술문화센터 ↔ 우정학사 사이 울창한 숲/언덕 (농구장 뒤편 x: 4~34, z: -18~-36, y=7.0)
  const groveMound = new THREE.Mesh(
    new THREE.SphereGeometry(1, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x36682c, roughness: 0.95 })
  );
  groveMound.scale.set(15, 4.2, 11);
  groveMound.position.set(17, 6.6, -28);
  groveMound.receiveShadow = true;
  scene.add(groveMound);
  addWalkable(groveMound);

  const groveCoords = [
    [4, -22], [8, -20], [12, -21], [18, -20], [24, -21], [29, -22],
    [3, -27], [9, -26], [15, -26], [21, -25], [27, -27], [32, -26],
    [6, -32], [12, -33], [18, -32], [24, -33], [30, -32], [15, -37], [22, -37],
  ];
  groveCoords.forEach(([tx, tz], idx) => {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 2.2, 6), trunkMat);
    trunk.position.y = 1.1;
    trunk.castShadow = true;
    const crown = new THREE.Mesh(
      new THREE.DodecahedronGeometry(2.3 + (idx % 3) * 0.45, 0),
      idx % 2 === 0 ? leafMat1 : leafMat2
    );
    crown.position.y = 3.5;
    crown.castShadow = true;
    g.add(trunk, crown);
    g.position.set(tx, 7.0, tz);
    scene.add(g);
    addColliderCircle(tx, tz, 0.6);
  });

  // 농구장 / 족구장 (상단 y=7.0, 숲 앞쪽)
  const courtGroup = new THREE.Group();
  courtGroup.position.set(14, 7.1, -11);
  const court = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.14, 10),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.85 })
  );
  court.receiveShadow = true;
  court.userData = { focusKey: 'cosmos' };
  clickableTargets.push(court);
  addWalkable(court);
  const courtLbl = createLabelSprite('농구장 / 족구장', 'rgba(30,58,138,0.88)', '#eff6ff', 0.85);
  courtLbl.position.set(0, 3.2, 0);
  courtGroup.add(court, courtLbl);
  scene.add(courtGroup);

  // 아래 코스모스동산(z=-10) → 그 위에 텃밭(z=-18) → 그 위에 세로로 긴 우정학사(z=-33), 상단 y=7.1
  const gardenGroup = new THREE.Group();
  gardenGroup.position.set(0, 7.1, 0);

  const cosmosBed = new THREE.Mesh(
    new THREE.BoxGeometry(13, 0.25, 7),
    new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.95 })
  );
  cosmosBed.position.set(46, 0.05, -10);
  const flowerColors = [0xf472b6, 0xec4899, 0xfbcfe8, 0xffffff];
  for (let i = 0; i < 36; i++) {
    const fx = 46 + ((i % 6) - 2.5) * 1.9;
    const fz = -10 + (Math.floor(i / 6) - 2.5) * 1.05;
    const fl = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.4, 0),
      new THREE.MeshStandardMaterial({ color: flowerColors[i % flowerColors.length], roughness: 0.8 })
    );
    fl.position.set(fx, 0.45 + (i % 3) * 0.12, fz);
    gardenGroup.add(fl);
  }

  const farmBed = new THREE.Mesh(
    new THREE.BoxGeometry(13, 0.35, 7),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
  );
  farmBed.position.set(46, 0.1, -18);
  [-4.2, -1.4, 1.4, 4.2].forEach((rx) => {
    const row = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.3, 5.4),
      new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.85 })
    );
    row.position.set(46 + rx, 0.38, -18);
    gardenGroup.add(row);
  });
  const farmFence = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(13.2, 0.7, 7.2)),
    new THREE.LineBasicMaterial({ color: 0xd97706 })
  );
  farmFence.position.set(46, 0.35, -18);
  gardenGroup.add(farmFence);

  const cLbl = createLabelSprite('코스모스동산', 'rgba(131,24,67,0.88)', '#fdf2f8', 0.8);
  cLbl.position.set(46, 2.8, -10);
  const fLbl = createLabelSprite('텃밭', 'rgba(54,83,20,0.88)', '#f7fee7', 0.85);
  fLbl.position.set(46, 3.0, -18);
  gardenGroup.add(cosmosBed, farmBed, cLbl, fLbl);
  scene.add(gardenGroup);
  addWalkable(cosmosBed, farmBed);
}

// ============================================================================
// 5. 건물 생성: 본관동, 정보기술문화센터 (외관 + 층별 평면도), 학봉관, 우정학사, 스마트팜
// ============================================================================
const floorSystem = {
  main: { group: null, exterior: null, floorGroups: {}, activeFloor: 'EXT' },
  itcenter: { group: null, exterior: null, floorGroups: {}, activeFloor: 'EXT' },
  field: { group: null, exterior: null, floorGroups: {}, activeFloor: 'EXT' },
  hakbong: { group: null, exterior: null, floorGroups: {}, activeFloor: 'EXT' },
  woojung: { group: null, exterior: null, floorGroups: {}, activeFloor: 'EXT' },
};

function inferFurnitureType(room) {
  if (room.furn) return room.furn;
  const n = room.name;
  if (/^\d-\d반|^\d{3}호/.test(n)) return 'classroom';
  if (/실습실|컴퓨터|프로젝트|멀티미디어|방송실|과학실|휴머노이드|KT실/.test(n)) return 'lab';
  if (/도서관|열람실|독서실/.test(n)) return 'library';
  if (/급식실|매점|휴게실/.test(n)) return 'cafeteria';
  if (/대강당|시청각실|세미나실|음악실/.test(n)) return 'auditorium';
  if (/교무실|교장실|행정실|사무실|관리실|상담실|Wee/.test(n)) return 'office';
  return 'none';
}

function addRoomFurniture(container, room, floorY, furnType) {
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });
  const deskMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.7 });

  if (furnType === 'classroom' || furnType === 'lab') {
    const cols = Math.max(2, Math.floor((room.w - 1.2) / 1.4));
    const rows = Math.max(2, Math.floor((room.d - 1.4) / 1.2));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const dx = room.x - room.w / 2 + 1.0 + c * ((room.w - 2.0) / Math.max(1, cols - 1));
        const dz = room.z - room.d / 2 + 1.2 + r * ((room.d - 2.2) / Math.max(1, rows - 1));
        const desk = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.5), furnType === 'lab' ? deskMat : woodMat);
        desk.position.set(dx, floorY + 0.3, dz);
        container.add(desk);
        if (furnType === 'lab') {
          const mon = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.32, 0.08), darkMat);
          mon.position.set(dx, floorY + 0.72, dz - 0.12);
          container.add(mon);
        }
      }
    }
    const board = new THREE.Mesh(new THREE.BoxGeometry(Math.min(2.6, room.w * 0.55), 0.9, 0.12), new THREE.MeshStandardMaterial({ color: 0x14532d }));
    board.position.set(room.x, floorY + 1.1, room.z - room.d / 2 + 0.2);
    container.add(board);
  } else if (furnType === 'library') {
    const shelves = Math.max(2, Math.floor((room.w - 1.2) / 1.8));
    for (let i = 0; i < shelves; i++) {
      const sx = room.x - room.w / 2 + 1.1 + i * 1.7;
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.5, room.d * 0.55), woodMat);
      shelf.position.set(sx, floorY + 0.8, room.z);
      container.add(shelf);
    }
  } else if (furnType === 'cafeteria') {
    const rows = Math.max(2, Math.floor((room.d - 1) / 1.5));
    const cols = Math.max(2, Math.floor((room.w - 1.5) / 2.2));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tx = room.x - room.w / 2 + 1.2 + c * ((room.w - 2.4) / Math.max(1, cols - 1));
        const tz = room.z - room.d / 2 + 1.0 + r * ((room.d - 2.0) / Math.max(1, rows - 1));
        const tbl = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 0.75), deskMat);
        tbl.position.set(tx, floorY + 0.28, tz);
        container.add(tbl);
      }
    }
  } else if (furnType === 'auditorium') {
    const rows = Math.max(3, Math.floor((room.d - 1.5) / 1.2));
    for (let r = 0; r < rows; r++) {
      const rz = room.z - room.d / 2 + 1.0 + r * ((room.d - 2.0) / Math.max(1, rows - 1));
      const rowMesh = new THREE.Mesh(new THREE.BoxGeometry(room.w * 0.75, 0.4 + r * 0.08, 0.65), seatMat);
      rowMesh.position.set(room.x, floorY + 0.25 + r * 0.04, rz);
      container.add(rowMesh);
    }
  } else if (furnType === 'office') {
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(room.w * 0.55, 0.55, room.d * 0.45), woodMat);
    tbl.position.set(room.x, floorY + 0.3, room.z);
    container.add(tbl);
  } else if (furnType === 'dorm') {
    // 6인실 이층침대 3세트
    [-room.w * 0.28, 0, room.w * 0.28].forEach((ox) => {
      const bunk = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.5, 2.2), woodMat);
      bunk.position.set(room.x + ox, floorY + 0.8, room.z);
      container.add(bunk);
    });
  } else if (furnType === 'gym_court') {
    const courtFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(room.w * 0.85, room.d * 0.82),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 })
    );
    courtFloor.rotation.x = -Math.PI / 2;
    courtFloor.position.set(room.x, floorY + 0.12, room.z);
    container.add(courtFloor);
  } else if (furnType === 'pingpong' || furnType === 'billiard') {
    const tblColor = furnType === 'pingpong' ? 0x1d4ed8 : 0x15803d;
    [-1.4, 1.4].forEach((oz) => {
      const tbl = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.65, 1.3),
        new THREE.MeshStandardMaterial({ color: tblColor, roughness: 0.5 })
      );
      tbl.position.set(room.x, floorY + 0.36, room.z + oz);
      container.add(tbl);
    });
  } else if (furnType === 'squash' || furnType === 'fitness') {
    const matColor = furnType === 'squash' ? 0xf59e0b : 0x475569;
    [-1.6, 1.6].forEach((ox) => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.9, 2.2),
        new THREE.MeshStandardMaterial({ color: matColor, roughness: 0.6 })
      );
      box.position.set(room.x + ox, floorY + 0.5, room.z);
      container.add(box);
    });
  }
}

function createRoomMesh(room, floorY, height = 2.4) {
  const roomGroup = new THREE.Group();
  const baseColor = ROOM_COLORS[room.type] || 0x94a3b8;

  // 바닥 슬래브 (클릭 대상)
  const floorMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: 0.75,
    metalness: 0.05,
  });
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(room.w - 0.18, 0.14, room.d - 0.18), floorMat);
  floorMesh.position.set(room.x, floorY + 0.07, room.z);
  floorMesh.receiveShadow = true;
  floorMesh.userData = { roomName: room.name, roomType: room.type };

  // 반투명 외벽 박스 (오픈 탑 형태로 내부 가구·구조가 위에서 훤히 보이도록)
  const wallMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: 0.6,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  });
  const wallBox = new THREE.Mesh(new THREE.BoxGeometry(room.w - 0.18, height, room.d - 0.18), wallMat);
  wallBox.position.set(room.x, floorY + height / 2, room.z);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(wallBox.geometry),
    new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.55 })
  );
  wallBox.add(edges);

  addRoomFurniture(roomGroup, room, floorY, inferFurnitureType(room));
  roomGroup.add(floorMesh, wallBox);

  const lbl = createLabelSprite(room.name, 'rgba(15,23,42,0.86)', '#f8fafc', 0.62);
  lbl.position.set(room.x, floorY + height + 0.9, room.z);
  return { mesh: floorMesh, group: roomGroup, lbl };
}

function createGableRoofGeo(spanWidth, height, ridgeLength, ridgeAxis = 'z') {
  const sh = new THREE.Shape();
  sh.moveTo(-spanWidth / 2, 0);
  sh.lineTo(spanWidth / 2, 0);
  sh.lineTo(0, height);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: ridgeLength, bevelEnabled: false });
  geo.translate(0, 0, -ridgeLength / 2);
  if (ridgeAxis === 'x') {
    geo.rotateY(Math.PI / 2);
  }
  geo.computeVertexNormals();
  return geo;
}

function createHippedRoofGeo(width, depth, height, ridgeZ = 4.2) {
  const hw = width / 2;
  const hd = depth / 2;
  const hr = ridgeZ / 2;
  // 4 base corners + 2 ridge vertices (Z-axis ridge)
  const FL = [-hw, 0, hd];
  const FR = [hw, 0, hd];
  const BR = [hw, 0, -hd];
  const BL = [-hw, 0, -hd];
  const RF = [0, height, hr];
  const RB = [0, height, -hr];

  const positions = new Float32Array([
    // Front hip triangle
    ...FL, ...FR, ...RF,
    // Back hip triangle
    ...BR, ...BL, ...RB,
    // Left trapezoid (2 triangles)
    ...BL, ...FL, ...RF,
    ...BL, ...RF, ...RB,
    // Right trapezoid (2 triangles)
    ...FR, ...BR, ...RB,
    ...FR, ...RB, ...RF,
    // Bottom cap
    ...FL, ...BL, ...BR,
    ...FL, ...BR, ...FR,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

const MAIN_POS = { x: -46, y: 7.0, z: -33.5 };

function buildMainBuilding() {
  const group = new THREE.Group();
  // 중앙 동서 도로(Z: -5.75 ~ -1.25)를 침범하지 않도록 도로 북측 뒤편(z=-33.5)에 여유 있게 배치 (최남단 돌출부 z=-8.3)
  group.position.set(MAIN_POS.x, MAIN_POS.y, MAIN_POS.z);
  floorSystem.main.group = group;

  // 외관 그룹 (적갈색 벽돌 + 베이지 석재 + 원형 코너 로툰다 + 남동쪽 사선 대계단 + 옥상 골프연습장)
  const ext = new THREE.Group();
  floorSystem.main.exterior = ext;

  const brickMat = new THREE.MeshStandardMaterial({ map: sharedBrickTex, roughness: 0.8 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: sharedPanelTex, roughness: 0.72 });
  const retainMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.82 }); // 밝은 화강석/베이지 축대 벽돌
  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x5c3a2e, roughness: 0.75 });
  const winMat = makeWindowMat(0x1f6f78); // 실제 본관 청록색 반사 커튼월

  // 1. 기단부 단차(2m): 남동쪽 모서리를 45도로 모따기(chamfer)한 안마당 옹벽 + 노출된 45도 사선 대계단 + 좌우 경사 잔디 언덕
  const createCourtyardShape = (size = 16.5, chamferSum = 22.0) => {
    const c = size - (size * 2 - chamferSum); // 모따기 시작 좌표 (예: 22 - 16.5 = 5.5)
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.lineTo(size, 0);
    sh.lineTo(size, c);
    sh.lineTo(c, size);
    sh.lineTo(0, size);
    sh.closePath();
    return sh;
  };

  // 모따기된 기단 옹벽 (XZ 평면에 눕혀서 y: 0 ~ 2.0 생성)
  const baseGeo = new THREE.ExtrudeGeometry(createCourtyardShape(16.8, 22.2), {
    depth: 2.0,
    bevelEnabled: false,
  });
  baseGeo.rotateX(Math.PI / 2);
  baseGeo.translate(0, 2.0, 0);
  const courtyardBase = new THREE.Mesh(baseGeo, retainMat);
  courtyardBase.receiveShadow = true;
  courtyardBase.castShadow = true;
  ext.add(courtyardBase);
  addWalkable(courtyardBase);

  // 대계단 좌·우측 돌출 석축 + 경사 잔디 언덕 (대계단을 양옆에서 감싸는 형태)
  const makeFlankLawn = (cx, cz, rotY) => {
    const g = new THREE.Group();
    const stoneWall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.65, 4.6), retainMat);
    stoneWall.position.y = 0.325;
    // 경사 잔디면
    const slope = new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.35, 4.5), lawnMat);
    slope.position.set(0, 1.1, -0.15);
    slope.rotation.x = 0.26;
    g.add(stoneWall, slope);
    g.position.set(cx, 0, cz);
    g.rotation.y = rotY;
    return g;
  };
  ext.add(makeFlankLawn(15.2, 8.2, Math.PI / 4));
  ext.add(makeFlankLawn(8.2, 15.2, Math.PI / 4));
  addColliderCircle(MAIN_POS.x + 15.2, MAIN_POS.z + 8.2, 2.25);
  addColliderCircle(MAIN_POS.x + 8.2, MAIN_POS.z + 15.2, 2.25);

  // 잔디 언덕 위 소나무
  [[14.6, 7.6], [12.8, 5.8], [7.6, 14.6], [5.8, 12.8]].forEach(([px, pz]) => {
    const pTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.2, 6), new THREE.MeshStandardMaterial({ color: 0x5c4033 }));
    pTrunk.position.set(px, 2.3, pz);
    const pCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), new THREE.MeshStandardMaterial({ color: 0x2f6e2b, roughness: 0.85 }));
    pCrown.scale.set(1.25, 0.7, 1.25);
    pCrown.position.set(px, 3.1, pz);
    ext.add(pTrunk, pCrown);
  });

  // 중앙 45도 사선 화강석 대계단 (10단: 모따기 경계 (11.1, 11.1, y=2.0) 바깥쪽 (15.1, 15.1, y=0)으로 완전히 노출!)
  const stairStoneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 });
  for (let s = 0; s < 10; s++) {
    const stepH = 2.0 - s * 0.2;
    const dist = 11.25 + s * 0.42;
    const step = new THREE.Mesh(new THREE.BoxGeometry(9.6, stepH, 0.65), stairStoneMat);
    step.position.set(dist, stepH / 2, dist);
    step.rotation.y = Math.PI / 4;
    step.castShadow = true;
    step.receiveShadow = true;
    ext.add(step);
    addWalkable(step);
  }
  // 대계단 좌우 화강석 소맷돌(난간 턱)
  [-4.95, 4.95].forEach((offset) => {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.45, 6.2), stairStoneMat);
    const rad = Math.PI / 4;
    cheek.position.set(
      13.15 + offset * Math.cos(rad),
      1.15,
      13.15 - offset * Math.sin(rad)
    );
    cheek.rotation.y = rad;
    cheek.rotation.x = 0.32;
    ext.add(cheek);
  });

  // 2. 본관 건물 본체 그룹 (단차 y=2.0 위 배치, 하부 기단은 도로 y=0까지 밀착)
  const bldg = new THREE.Group();
  bldg.position.y = 2.0;

  // 커튼월 재질 (양 날개 전면 및 4층 계단탑 수직 통유리 공용)
  const curtainMat = new THREE.MeshPhysicalMaterial({
    map: sharedCurtainWallTex,
    emissiveMap: sharedCurtainWallTex,
    roughness: 0.08,
    metalness: 0.25,
    reflectivity: 0.95,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
  curtainMat.userData.isCurtain = true;
  windowMaterials.push(curtainMat);

  // 동쪽 날개 (+X 방향, 도로면 y=-2.0부터 밀착) + 4층 수직 통유리 계단탑 + 최외곽 3층 반원형 벽돌 동
  const wingN = new THREE.Mesh(new THREE.BoxGeometry(17.5, 12.6, 9.5), brickMat);
  wingN.position.set(8.8, 4.3, -1);
  wingN.castShadow = wingN.receiveShadow = true;
  wingN.userData = { focusKey: 'main' };

  const endTowerN = new THREE.Mesh(new THREE.BoxGeometry(4.0, 14.4, 9.8), brickMat);
  endTowerN.position.set(17.6, 5.2, -1);
  endTowerN.castShadow = true;
  const endTowerNGlass = new THREE.Mesh(new THREE.BoxGeometry(3.2, 10.2, 0.38), curtainMat);
  endTowerNGlass.position.set(17.6, 6.6, 3.85);
  const endTowerNDoor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.4, 0.38), winMat);
  endTowerNDoor.position.set(17.6, -0.7, 3.85);
  const endRoofN = new THREE.Mesh(createGableRoofGeo(4.4, 1.15, 10.2, 'z'), roofMat);
  endRoofN.position.set(17.6, 12.4, -1);
  endRoofN.castShadow = true;

  const endApseN = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 12.2, 20), brickMat);
  endApseN.position.set(20.8, 4.1, -1);
  endApseN.castShadow = true;
  [1.8, 5.2, 8.4].forEach((wy) => {
    const rw = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 1.2, 20), winMat);
    rw.position.set(20.8, wy, -1);
    bldg.add(rw);
  });
  bldg.add(wingN, endTowerN, endTowerNGlass, endTowerNDoor, endRoofN, endApseN);
  addColliderMesh(wingN, endTowerN);
  addColliderCircle(MAIN_POS.x + 20.8, MAIN_POS.z - 1, 4.6);

  // 남쪽 날개 (+Z 방향, 도로면 y=-2.0부터 밀착) + 4층 수직 통유리 계단탑 + 최외곽 3층 반원형 벽돌 동
  const wingE = new THREE.Mesh(new THREE.BoxGeometry(9.5, 12.6, 17.0), brickMat);
  wingE.position.set(-2, 4.3, 8.8);
  wingE.castShadow = wingE.receiveShadow = true;
  wingE.userData = { focusKey: 'main' };

  const endTowerE = new THREE.Mesh(new THREE.BoxGeometry(9.8, 14.4, 4.0), brickMat);
  endTowerE.position.set(-2, 5.2, 17.4);
  endTowerE.castShadow = true;
  const endTowerEGlass = new THREE.Mesh(new THREE.BoxGeometry(0.38, 10.2, 3.2), curtainMat);
  endTowerEGlass.position.set(2.85, 6.6, 17.4);
  const endTowerEDoor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 2.4, 2.8), winMat);
  endTowerEDoor.position.set(2.85, -0.7, 17.4);
  const endRoofE = new THREE.Mesh(createGableRoofGeo(4.4, 1.15, 10.2, 'x'), roofMat);
  endRoofE.position.set(-2, 12.4, 17.4);
  endRoofE.castShadow = true;

  const endApseE = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 12.2, 20), brickMat);
  endApseE.position.set(-2, 4.1, 20.6);
  endApseE.castShadow = true;
  [1.8, 5.2, 8.4].forEach((wy) => {
    const rw = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 1.2, 20), winMat);
    rw.position.set(-2, wy, 20.6);
    bldg.add(rw);
  });
  bldg.add(wingE, endTowerE, endTowerEGlass, endTowerEDoor, endRoofE, endApseE);
  addColliderMesh(wingE, endTowerE);
  addColliderCircle(MAIN_POS.x - 2, MAIN_POS.z + 20.6, 4.6);

  // 원형 코너 로툰다 + 실버 알루미늄 외장 + 글래스 커튼월 띠 + 상부 유리 돔
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.32, roughness: 0.32 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.78, roughness: 0.25 });

  const rotunda = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, 13.4, 24), brickMat);
  rotunda.position.set(-1.5, 4.7, -0.5);
  rotunda.castShadow = rotunda.receiveShadow = true;
  rotunda.userData = { focusKey: 'main' };

  const rotundaSilver = new THREE.Mesh(new THREE.CylinderGeometry(6.35, 6.35, 7.2, 24), silverMat);
  rotundaSilver.position.set(-1.5, 7.4, -0.5);
  const rotundaGoldBand = new THREE.Mesh(new THREE.CylinderGeometry(6.42, 6.42, 0.35, 24), goldMat);
  rotundaGoldBand.position.set(-1.5, 4.0, -0.5);
  const rotundaGoldTop = new THREE.Mesh(new THREE.CylinderGeometry(6.42, 6.42, 0.3, 24), goldMat);
  rotundaGoldTop.position.set(-1.5, 6.4, -0.5);
  const rotundaGlass = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.4, 2.0, 24), winMat);
  rotundaGlass.position.set(-1.5, 7.6, -0.5);
  const rotundaDome = new THREE.Mesh(
    new THREE.SphereGeometry(3.4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    winMat
  );
  rotundaDome.position.set(-1.5, 11.4, -0.5);
  bldg.add(rotunda, rotundaSilver, rotundaGoldBand, rotundaGoldTop, rotundaGlass, rotundaDome);
  addColliderCircle(MAIN_POS.x - 1.5, MAIN_POS.z - 0.5, 6.4);

  // 본관 정면 중앙 2층 디미고 '@' 로고 엠블럼
  const logoPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.9),
    new THREE.MeshBasicMaterial({ map: sharedDimigoLogoTex, transparent: true, side: THREE.DoubleSide })
  );
  logoPlane.position.set(3.65, 5.2, 4.65);
  logoPlane.rotation.y = Math.PI / 4;
  logoPlane.renderOrder = 2;
  bldg.add(logoPlane);

  // 정문 앞 적갈색 보도블록 안마당 테라스 광장 (대계단 위쪽을 덮지 않도록 동일하게 45도 모따기) + 바닥 '@' 모자이크 로고
  const terraceGeo = new THREE.ExtrudeGeometry(createCourtyardShape(16.6, 22.0), {
    depth: 0.14,
    bevelEnabled: false,
  });
  terraceGeo.rotateX(Math.PI / 2);
  terraceGeo.translate(0, 0.14, 0);
  const terrace = new THREE.Mesh(
    terraceGeo,
    new THREE.MeshStandardMaterial({ color: 0xb55d4c, roughness: 0.88 })
  );
  terrace.receiveShadow = true;
  const courtyardLogo = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 4.6),
    new THREE.MeshBasicMaterial({ map: sharedDimigoLogoTex, transparent: true, opacity: 0.72 })
  );
  courtyardLogo.rotation.x = -Math.PI / 2;
  courtyardLogo.position.set(7.6, 0.16, 7.6);
  bldg.add(terrace, courtyardLogo);
  addWalkable(terrace);

  const curtainN = new THREE.Mesh(new THREE.BoxGeometry(13.0, 6.8, 0.35), curtainMat);
  curtainN.position.set(9.2, 6.6, 3.8);
  const curtainE = new THREE.Mesh(new THREE.BoxGeometry(0.35, 6.8, 12.8), curtainMat);
  curtainE.position.set(2.8, 6.6, 9.4);

  // 1층 중앙 정문 유리 출입구 + 골드 캐노피 + 2층까지 솟은 황금 원기둥 2개
  const entranceGlass = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.0, 0.4), curtainMat);
  entranceGlass.position.set(2.6, 1.5, 3.8);
  entranceGlass.rotation.y = Math.PI / 4;
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.38, 3.4), goldMat);
  canopy.position.set(3.4, 3.0, 4.6);
  canopy.rotation.y = Math.PI / 4;
  const col1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 4.2, 14), goldMat);
  col1.position.set(2.5, 2.1, 5.6);
  const col2 = col1.clone();
  col2.position.set(5.0, 2.1, 3.1);
  bldg.add(curtainN, curtainE, entranceGlass, canopy, col1, col2);
  addColliderCircle(MAIN_POS.x + 2.5, MAIN_POS.z + 5.6, 0.35);
  addColliderCircle(MAIN_POS.x + 5.0, MAIN_POS.z + 3.1, 0.35);

  // 외측면 및 1층 창문 띠
  [2.0, 5.4, 8.6].forEach((wy) => {
    const wN = new THREE.Mesh(new THREE.BoxGeometry(16.5, 1.3, 9.2), winMat);
    wN.position.set(9.5, wy, -1.3);
    const wE = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.3, 15.5), winMat);
    wE.position.set(-2.3, wy, 9.5);
    bldg.add(wN, wE);
  });

  // 지붕 파라펫
  const roofN = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.7, 10.1), roofMat);
  roofN.position.set(9.5, 10.9, -1);
  const roofE = new THREE.Mesh(new THREE.BoxGeometry(10.1, 0.7, 18.6), roofMat);
  roofE.position.set(-2, 10.9, 9.5);
  bldg.add(roofN, roofE);

  // (옥상) 골프연습장 (남쪽/전면 지붕측 그린 네트 케이지)
  const golfCage = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 3.6, 9.5),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, wireframe: true, transparent: true, opacity: 0.75 })
  );
  golfCage.position.set(-2, 13.0, 11.5);
  const golfFloor = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 0.2, 9.5),
    new THREE.MeshStandardMaterial({ color: 0x15803d })
  );
  golfFloor.position.set(-2, 11.3, 11.5);
  const golfLbl = createLabelSprite('(옥상) 골프연습장', 'rgba(20,83,45,0.88)', '#dcfce7', 0.75);
  golfLbl.position.set(-2, 15.8, 11.5);
  bldg.add(golfCage, golfFloor, golfLbl);

  ext.add(bldg);
  clickableTargets.push(wingN, wingE, rotunda);
  group.add(ext);

  // 층별 평면도 그룹 생성 (단차 y=2.0 반영)
  Object.entries(MAIN_FLOORS).forEach(([key, fData]) => {
    const fg = new THREE.Group();
    fg.position.y = 2.0;
    fg.rotation.y = -Math.PI / 2;
    fg.visible = false;

    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(27, 0.25, 25),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 })
    );
    slab.position.set(4.5, fData.y - 0.15, -6.5);
    slab.receiveShadow = true;
    fg.add(slab);

    fData.rooms.forEach((r) => {
      const { mesh, group: roomGroup, lbl } = createRoomMesh(r, fData.y);
      mesh.userData.focusKey = 'main';
      mesh.userData.floorKey = key;
      fg.add(roomGroup, lbl);
    });

    // 1층 중앙홀 상징물: 미디어 월 & 졸업생 사진 금판
    if (key === '1F') {
      const plaque = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 2.1, 3.6),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.75, roughness: 0.25 })
      );
      plaque.position.set(-1.5, fData.y + 1.2, 0.5);
      const mediaWall = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 2.0, 0.25),
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.5 })
      );
      mediaWall.position.set(0.5, fData.y + 1.2, -1.8);
      const hallLbl = createLabelSprite('중앙홀 (미디어월·졸업생 금판)', 'rgba(180,83,9,0.9)', '#fef3c7', 0.6);
      hallLbl.position.set(-0.5, fData.y + 3.2, -0.5);
      fg.add(plaque, mediaWall, hallLbl);
    }

    floorSystem.main.floorGroups[key] = fg;
    group.add(fg);
  });

  const mainLbl = createLabelSprite('본관동 (B1~3F)', 'rgba(124,45,18,0.92)', '#fff7ed', 1.05);
  mainLbl.position.set(2, 16.5, -5);
  group.add(mainLbl);

  scene.add(group);
}

function buildITCenter() {
  const group = new THREE.Group();
  group.position.set(-8, 7.0, -18);
  floorSystem.itcenter.group = group;

  const ext = new THREE.Group();
  floorSystem.itcenter.exterior = ext;

  const wallMat = new THREE.MeshStandardMaterial({ map: sharedPanelTex, roughness: 0.72 });
  const brickItMat = new THREE.MeshStandardMaterial({ map: sharedBrickTex, roughness: 0.8 });
  const roofDarkMat = new THREE.MeshStandardMaterial({ color: 0x3f4752, roughness: 0.78 });
  const roofWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 });
  const itGoldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.25 });
  const itSilverMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.35, roughness: 0.3 });
  const winMat = makeWindowMat(0x1e3a5f);

  // 1. 서측 4~5층 대강당 블록 (하부 크림 스톤 + 상부 피치벽돌 + 모임지붕)
  const blockWLower = new THREE.Mesh(new THREE.BoxGeometry(13.5, 10.6, 17), wallMat);
  blockWLower.position.set(-6.5, 5.3, -1.5);
  blockWLower.castShadow = blockWLower.receiveShadow = true;
  blockWLower.userData = { focusKey: 'itcenter' };

  const blockWUpper = new THREE.Mesh(new THREE.BoxGeometry(13.5, 5.0, 17), brickItMat);
  blockWUpper.position.set(-6.5, 13.1, -1.5);
  blockWUpper.castShadow = blockWUpper.receiveShadow = true;
  blockWUpper.userData = { focusKey: 'itcenter' };

  // 4층 정면 중앙 크림 스톤 패널 & 5층 실버+골드 원기둥 4개 콜로네이드 (정면 사진 반영)
  const upperFrontStone = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.6, 0.4), wallMat);
  upperFrontStone.position.set(-6.5, 12.1, 7.1);
  const upperSilverBand = new THREE.Mesh(new THREE.BoxGeometry(12.8, 1.5, 0.35), itSilverMat);
  upperSilverBand.position.set(-6.5, 14.8, 7.05);
  const eavesWin = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.2, 17.2), winMat);
  eavesWin.position.set(-6.5, 14.8, -1.5);
  [-11.8, -8.3, -4.7, -1.2].forEach((gx) => {
    const gCol = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.8, 12), itGoldMat);
    gCol.position.set(gx, 14.8, 7.25);
    ext.add(gCol);
  });

  // 5층 상부 짙은 회색 직사각 모임지붕 (비균등 스케일 왜곡 없는 정밀 BufferGeometry)
  const audRoofOverhang = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.35, 18.0), roofDarkMat);
  audRoofOverhang.position.set(-6.5, 15.65, -1.5);
  const audRoof = new THREE.Mesh(createHippedRoofGeo(14.6, 18.0, 2.3, 4.4), roofDarkMat);
  audRoof.position.set(-6.5, 15.8, -1.5);
  audRoof.castShadow = true;
  ext.add(blockWLower, blockWUpper, upperFrontStone, upperSilverBand, eavesWin, audRoofOverhang, audRoof);

  // 2. 남동측 3층 벽돌 날개 (1층 필로티 기둥 + 2~3층 수평 유리띠 + 흰색 평지붕)
  const blockS = new THREE.Mesh(new THREE.BoxGeometry(15.2, 10.8, 9.5), brickItMat);
  blockS.position.set(1.6, 5.4, 7.5);
  blockS.castShadow = blockS.receiveShadow = true;
  blockS.userData = { focusKey: 'itcenter' };
  const blockSRoof = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.45, 9.7), roofWhiteMat);
  blockSRoof.position.set(1.6, 11.0, 7.5);
  ext.add(blockS, blockSRoof);

  [1.8, 5.3, 8.4].forEach((wy) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(14.6, 1.45, 9.7), winMat);
    band.position.set(1.6, wy, 7.5);
    ext.add(band);
  });
  // 1층 전면 크림 기둥 5개
  for (let cx = -4.5; cx <= 7.5; cx += 3.0) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 3.2, 10), wallMat);
    col.position.set(cx, 1.6, 12.25);
    ext.add(col);
  }

  // 3. 우측 수직 계단탑 (피치벽돌 + 수직 통유리 + 작은 박공 지붕)
  const stairTower = new THREE.Mesh(new THREE.BoxGeometry(2.6, 12.4, 9.8), brickItMat);
  stairTower.position.set(8.2, 6.2, 7.5);
  stairTower.castShadow = true;
  const stairGlass = new THREE.Mesh(new THREE.BoxGeometry(1.4, 10.8, 10.0), makeWindowMat(0x1f6f78));
  stairGlass.position.set(8.2, 6.0, 7.5);
  // 우측 계단탑 상단 평범한 삼각 박공 지붕 (남북 방향 용마루, 정면에 삼각형 박공 노출)
  const stairCapMat = new THREE.MeshStandardMaterial({ color: 0x5c3a2e, roughness: 0.75 });
  const stairCap = new THREE.Mesh(createGableRoofGeo(3.1, 0.95, 10.2, 'z'), stairCapMat);
  stairCap.position.set(8.2, 12.4, 7.5);
  stairCap.castShadow = true;
  ext.add(stairTower, stairGlass, stairCap);

  // 4. 좌측 전면 2층 반원형 애프스 (세미나실 + 3층 야외 테라스)
  const apseL = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 7.2, 22), brickItMat);
  apseL.position.set(-6.5, 3.6, 8.2);
  apseL.castShadow = apseL.receiveShadow = true;
  apseL.userData = { focusKey: 'itcenter' };
  [1.8, 5.2].forEach((wy) => {
    const rWin = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 1.4, 22), winMat);
    rWin.position.set(-6.5, wy, 8.2);
    ext.add(rWin);
  });
  const apseLTop = new THREE.Mesh(new THREE.CylinderGeometry(4.65, 4.65, 0.5, 22), roofWhiteMat);
  apseLTop.position.set(-6.5, 7.4, 8.2);

  // 5. 우측 끝 2층 반원형 애프스 (음악실 + 3층 테라스)
  const apseR = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 7.2, 22), brickItMat);
  apseR.position.set(9.6, 3.6, 7.5);
  apseR.castShadow = apseR.receiveShadow = true;
  apseR.userData = { focusKey: 'itcenter' };
  [1.8, 5.2].forEach((wy) => {
    const rWin = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 1.4, 22), winMat);
    rWin.position.set(9.6, wy, 7.5);
    ext.add(rWin);
  });
  const apseRTop = new THREE.Mesh(new THREE.CylinderGeometry(4.65, 4.65, 0.5, 22), roofWhiteMat);
  apseRTop.position.set(9.6, 7.4, 7.5);

  // 6. 정면 1층 출입구 골드 캐노피 (정면 사진 반영)
  const itCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.38, 2.4), itGoldMat);
  itCanopy.position.set(-2.5, 3.2, 12.2);

  ext.add(apseL, apseLTop, apseR, apseRTop, itCanopy);
  addColliderMesh(blockWLower, blockS, stairTower);
  addColliderCircle(-8 - 6.5, -18 + 8.2, 4.65);
  addColliderCircle(-8 + 9.6, -18 + 7.5, 4.65);
  clickableTargets.push(blockWLower, blockWUpper, blockS, apseL, apseR);
  group.add(ext);

  // 층별 평면도 그룹 생성
  Object.entries(ITC_FLOORS).forEach(([key, fData]) => {
    const fg = new THREE.Group();
    fg.visible = false;

    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(27, 0.25, 25),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 })
    );
    slab.position.set(-1.5, fData.y - 0.15, 1.5);
    slab.receiveShadow = true;
    fg.add(slab);

    fData.rooms.forEach((r) => {
      const { mesh, group: roomGroup, lbl } = createRoomMesh(r, fData.y);
      mesh.userData.focusKey = 'itcenter';
      mesh.userData.floorKey = key;
      fg.add(roomGroup, lbl);
    });

    floorSystem.itcenter.floorGroups[key] = fg;
    group.add(fg);
  });

  const itLbl = createLabelSprite('정보기술문화센터 (1~5F)', 'rgba(30,64,175,0.92)', '#eff6ff', 1.05);
  itLbl.position.set(-2, 18.2, 1);
  group.add(itLbl);

  scene.add(group);
}

function buildDormsAndSmartFarm() {
  // 1. 학봉관 (남학생 생활관) - 오르막길 서쪽 경사면(y=2.2), 남북 2동(z=-7, +7) + 동측(+X)을 향한 중앙 계단탑·시계 + 서측 반원 발코니
  const hakbong = new THREE.Group();
  hakbong.position.set(-46, 2.2, 14);
  const hBrick = new THREE.MeshStandardMaterial({ map: sharedHakbongBrickTex, roughness: 0.82 });
  const hBrown = new THREE.MeshStandardMaterial({ color: 0x4a3228, roughness: 0.75 });
  const hTrim = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.7 });
  const hWin = makeWindowMat(0x1e3a5f);

  const hWingN = new THREE.Mesh(new THREE.BoxGeometry(16, 14.5, 9.5), hBrick);
  hWingN.position.set(0, 7.25, -7);
  hWingN.castShadow = hWingN.receiveShadow = true;
  hWingN.userData = { focusKey: 'hakbong' };

  const hWingS = new THREE.Mesh(new THREE.BoxGeometry(16, 14.5, 9.5), hBrick);
  hWingS.position.set(0, 7.25, 7);
  hWingS.castShadow = hWingS.receiveShadow = true;
  hWingS.userData = { focusKey: 'hakbong' };

  const hCore = new THREE.Mesh(new THREE.BoxGeometry(12, 15.6, 5.2), hBrown);
  hCore.position.set(-1.5, 7.8, 0);
  hCore.castShadow = hCore.receiveShadow = true;
  hCore.userData = { focusKey: 'hakbong' };

  // 동측(오르막길 방향) 중앙 계단탑 수직 유리창 + 시계
  const hCoreGlass = new THREE.Mesh(new THREE.BoxGeometry(12.2, 11.5, 2.2), makeWindowMat(0x1f6f78));
  hCoreGlass.position.set(-1.5, 7.5, 0);
  const hClock = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.3, 16), hTrim);
  hClock.rotation.z = Math.PI / 2;
  hClock.position.set(4.6, 14.2, 0);

  // 남측 날개 서단(-X) 반원형 발코니 타워 (멀리서 찍은 사진 좌측 반영)
  const hBalconyTower = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 13.5, 16), hTrim);
  hBalconyTower.position.set(-8.2, 6.75, 7);
  const hPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(16.4, 2.3, 24.0),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })
  );
  hPlinth.position.set(0, -1.15, 0);
  hPlinth.receiveShadow = true;
  hakbong.add(hPlinth, hCoreGlass, hClock, hBalconyTower);
  addColliderMesh(hPlinth, hWingN, hWingS, hCore);
  addColliderCircle(-46 - 8.2, 14 + 7, 3.3);

  clickableTargets.push(hWingN, hWingS, hCore);

  [2.4, 5.4, 8.4, 11.4].forEach((wy) => {
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(16.2, 1.15, 8), hWin);
    b1.position.set(0, wy, -7);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(16.2, 1.15, 8), hWin);
    b2.position.set(0, wy, 7);
    hakbong.add(b1, b2);
  });

  // 양 날개 완만한 삼각형 박공 지붕 (평범한 삼각 지붕)
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-5.15, 0);
  gableShape.lineTo(5.15, 0);
  gableShape.lineTo(0, 1.85);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 16.6, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  gableGeo.translate(-8.3, 14.5, 0);

  [-7, 7].forEach((rz) => {
    const roof = new THREE.Mesh(gableGeo, hBrown);
    roof.position.set(0, 0, rz);
    roof.castShadow = true;
    hakbong.add(roof);
  });

  // 중앙 코어 상단 완만한 박공 지붕
  const coreRoof = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.7, 5.8), hBrown);
  coreRoof.position.set(-1.5, 15.9, 0);
  coreRoof.castShadow = true;
  hakbong.add(coreRoof);

  const hLbl = createLabelSprite('학봉관 (남 생활관 · 96실)', 'rgba(127,29,29,0.9)', '#fef2f2', 1);
  hLbl.position.set(0, 20.5, 0);
  const hExt = new THREE.Group();
  hExt.add(hWingN, hWingS, hCore, hLbl);
  hakbong.children.filter((c) => c !== hExt).forEach((c) => hExt.add(c));
  hakbong.add(hExt);
  floorSystem.hakbong = { group: hakbong, exterior: hExt, floorGroups: {}, activeFloor: 'EXT' };

  const hTyp = new THREE.Group();
  hTyp.visible = false;
  HAKBONG_FLOORS.TYP.rooms.forEach((r) => {
    const { mesh, group: roomGroup, lbl } = createRoomMesh(r, HAKBONG_FLOORS.TYP.y, 2.4);
    mesh.userData.focusKey = 'hakbong';
    mesh.userData.floorKey = 'TYP';
    hTyp.add(roomGroup, lbl);
  });
  floorSystem.hakbong.floorGroups.TYP = hTyp;
  hakbong.add(hTyp);
  scene.add(hakbong);

  // 2. 우정학사 (여학생 생활관) - 코스모스동산(z=-10) → 텃밭(z=-18) → 우정학사(z=-33), 상단 y=7.0
  const woojung = new THREE.Group();
  woojung.position.set(46, 7.0, -33);
  const wWall = new THREE.MeshStandardMaterial({ map: sharedWoojungTex, roughness: 0.72 });
  const wWin = makeWindowMat(0x93c5fd);

  const wBody = new THREE.Mesh(new THREE.BoxGeometry(11.5, 12.5, 21), wWall);
  wBody.position.y = 6.25;
  wBody.castShadow = wBody.receiveShadow = true;
  wBody.userData = { focusKey: 'woojung' };
  clickableTargets.push(wBody);
  addColliderMesh(wBody);

  [2.2, 5.2, 8.2, 11.0].forEach((wy) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(11.7, 1.2, 18.5), wWin);
    band.position.y = wy;
    woojung.add(band);
  });

  const wPent = new THREE.Mesh(new THREE.BoxGeometry(5, 2.2, 6.5), new THREE.MeshStandardMaterial({ color: 0x64748b }));
  wPent.position.set(0, 13.6, 0);
  const wLbl = createLabelSprite('우정학사 (여 생활관 · 50실)', 'rgba(88,28,135,0.9)', '#faf5ff', 1);
  wLbl.position.set(0, 17, 0);
  const wExt = new THREE.Group();
  wExt.add(wBody, wPent, wLbl);
  woojung.children.filter((c) => c !== wExt).forEach((c) => wExt.add(c));
  woojung.add(wExt);
  floorSystem.woojung = { group: woojung, exterior: wExt, floorGroups: {}, activeFloor: 'EXT' };

  const wTyp = new THREE.Group();
  wTyp.visible = false;
  WOOJUNG_FLOORS.TYP.rooms.forEach((r) => {
    const { mesh, group: roomGroup, lbl } = createRoomMesh(r, WOOJUNG_FLOORS.TYP.y, 2.4);
    mesh.userData.focusKey = 'woojung';
    mesh.userData.floorKey = 'TYP';
    wTyp.add(roomGroup, lbl);
  });
  floorSystem.woojung.floorGroups.TYP = wTyp;
  woojung.add(wTyp);
  scene.add(woojung);

  // 3. 스마트팜 (첨단유리온실) - 운동장 동측 콘크리트 마당 너머(x=53, y=4.5), 반투명 유리 박공 온실
  const farm = new THREE.Group();
  farm.position.set(53, 4.5, 14);
  const farmDeck = new THREE.Mesh(
    new THREE.BoxGeometry(21, 4.5, 24),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })
  );
  farmDeck.position.y = -2.25;
  farm.add(farmDeck);
  addWalkable(farmDeck);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.55,
    roughness: 0.15,
    metalness: 0.1,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x475569, wireframe: true });

  const farmBody = new THREE.Mesh(new THREE.BoxGeometry(20, 4.8, 22), glassMat);
  farmBody.position.y = 2.4;
  farmBody.userData = { focusKey: 'smartfarm' };
  clickableTargets.push(farmBody);
  addColliderMesh(farmBody);

  const farmFrame = new THREE.Mesh(new THREE.BoxGeometry(20.1, 4.85, 22.1), frameMat);
  farmFrame.position.y = 2.4;

  // 내부 초록 작물 재배 베드 3줄 (재배실 3실)
  const cropMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 });
  [-5.5, 0, 5.5].forEach((cx) => {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 18), cropMat);
    bed.position.set(cx, 0.8, 0);
    farm.add(bed);
  });

  // 3연동 박공 지붕
  [-6.6, 0, 6.6].forEach((rx) => {
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 22, 3), glassMat);
    ridge.rotation.x = Math.PI / 2;
    ridge.rotation.z = Math.PI;
    ridge.scale.set(1.15, 0.65, 1);
    ridge.position.set(rx, 5.8, 0);
    farm.add(ridge);
  });

  const sfLbl = createLabelSprite('스마트팜 (첨단유리온실 · 9실)', 'rgba(6,95,70,0.9)', '#ecfdf5', 1);
  sfLbl.position.set(0, 9.5, 0);
  farm.add(farmBody, farmFrame, sfLbl);
  scene.add(farm);
}

buildEnvironment();
buildMainBuilding();
buildITCenter();
buildDormsAndSmartFarm();

// 야외 6대 건물 현관 포털 & 연결 보행로(학봉관 보도교 · 스마트팜 경사로) 설치
const outdoorPortals = setupOutdoorPortals(scene, addWalkable);

// 모든 정적 건물·문주·펜스의 월드 행렬 확정 후 AABB 충돌 박스 생성
scene.updateMatrixWorld(true);
colliderMeshes.forEach((m) => {
  colliderBoxes.push(new THREE.Box3().setFromObject(m));
});

// 야외 씬 최상위 오브젝트 스냅샷 (student 및 실내 매니저 추가 전에 캡처!)
const outdoorSceneObjects = scene.children.slice();
const interiorManager = createInteriorManager(scene);

// ============================================================================
// 5.5 정문 디미고 여학생 캐릭터 & 지형 추종 · 점프 · 실내 물리 컨트롤러
// ============================================================================
let activeZoneId = 'outdoor';
let activeIndoorZone = null;
let activeWalkables = walkableMeshes;
let activeColliderBoxes = colliderBoxes;
let activeColliderCircles = colliderCircles;
let activeInteractables = outdoorPortals.interactables;
let activeCameraBlockers = [];
let lastReturnSpot = null;
const savedOutdoorVisibility = new Map();

const WALK = {
  speed: 3.6,
  run: 7.2,
  jump: 7.1,
  gravity: -19.0,
  radius: 0.38,
  maxStepUp: 0.65,
  maxDrop: 1.4,
};

let playerVelY = 0;
let isGrounded = true;
let isSitting = false;
let activeCheckpoint = null;
let lastIndoorFloorLabel = '';

const downRay = new THREE.Raycaster();
const rayOrigin = new THREE.Vector3();
const DOWN_DIR = new THREE.Vector3(0, -1, 0);

function groundAt(x, z, fromY = null, customFar = null) {
  if (typeof fromY === 'number') {
    rayOrigin.set(x, fromY + 1.5, z);
    downRay.far = customFar ?? 5.0;
  } else {
    rayOrigin.set(x, 30, z);
    downRay.far = customFar ?? 40.0;
  }
  downRay.set(rayOrigin, DOWN_DIR);
  const hits = downRay.intersectObjects(activeWalkables, false);
  return hits.length > 0 ? hits[0].point.y : null;
}

function blocked(x, z, y) {
  for (const b of activeColliderBoxes) {
    if (
      x > b.min.x - WALK.radius &&
      x < b.max.x + WALK.radius &&
      z > b.min.z - WALK.radius &&
      z < b.max.z + WALK.radius &&
      y + 1.4 > b.min.y &&
      y < b.max.y - 0.05
    ) {
      return true;
    }
  }
  for (const c of activeColliderCircles) {
    if (c.minY !== undefined && (y + 1.4 <= c.minY || y >= c.maxY)) {
      continue;
    }
    if (Math.hypot(x - c.x, z - c.z) < c.r + WALK.radius) {
      return true;
    }
  }
  return false;
}

function canStandAt(nx, nz, curY) {
  const gy = groundAt(nx, nz, curY);
  if (gy === null) return null;
  if (gy - curY > WALK.maxStepUp || curY - gy > WALK.maxDrop) return null;
  if (blocked(nx, nz, gy)) return null;
  return gy;
}

function tryAirMove(pos, dx, dz) {
  if (Math.abs(dx) < 1e-6 && Math.abs(dz) < 1e-6) return false;
  if (!blocked(pos.x + dx, pos.z + dz, pos.y)) {
    pos.x += dx;
    pos.z += dz;
    return true;
  }
  let moved = false;
  if (Math.abs(dx) > 1e-6 && !blocked(pos.x + dx, pos.z, pos.y)) {
    pos.x += dx;
    moved = true;
  }
  if (Math.abs(dz) > 1e-6 && !blocked(pos.x, pos.z + dz, pos.y)) {
    pos.z += dz;
    moved = true;
  }
  return moved;
}

function canStepOffIndoors(nx, nz, curY) {
  if (!activeIndoorZone) return false;
  if (blocked(nx, nz, curY)) return false;
  const deeperGround = groundAt(nx, nz, curY, 16.0);
  return deeperGround !== null && curY - deeperGround > WALK.maxDrop;
}

function tryMove(pos, dx, dz) {
  if (Math.abs(dx) < 1e-6 && Math.abs(dz) < 1e-6) return false;

  const bothY = canStandAt(pos.x + dx, pos.z + dz, pos.y);
  if (bothY !== null) {
    pos.set(pos.x + dx, bothY, pos.z + dz);
    return true;
  }
  if (canStepOffIndoors(pos.x + dx, pos.z + dz, pos.y)) {
    pos.x += dx;
    pos.z += dz;
    isGrounded = false;
    playerVelY = 0;
    return true;
  }

  let moved = false;
  if (Math.abs(dx) > 1e-6) {
    const gx = canStandAt(pos.x + dx, pos.z, pos.y);
    if (gx !== null) {
      pos.set(pos.x + dx, gx, pos.z);
      moved = true;
    } else if (canStepOffIndoors(pos.x + dx, pos.z, pos.y)) {
      pos.x += dx;
      isGrounded = false;
      playerVelY = 0;
      moved = true;
    }
  }
  if (Math.abs(dz) > 1e-6) {
    const gz = canStandAt(pos.x, pos.z + dz, pos.y);
    if (gz !== null) {
      pos.set(pos.x, gz, pos.z + dz);
      moved = true;
    } else if (canStepOffIndoors(pos.x, pos.z + dz, pos.y)) {
      pos.z += dz;
      isGrounded = false;
      playerVelY = 0;
      moved = true;
    }
  }
  return moved;
}

// 정문(x=-28, z=35.0) 바로 앞에 여학생 스폰
const STUDENT_SPAWN = { x: -28, z: 36.2 };
const spawnGroundY = groundAt(STUDENT_SPAWN.x, STUDENT_SPAWN.z) ?? 0.08;
const playerPos = new THREE.Vector3(STUDENT_SPAWN.x, spawnGroundY, STUDENT_SPAWN.z);

const student = createSchoolgirl({ grade: 1 });
student.root.position.copy(playerPos);
student.root.rotation.y = 0; // 초기에는 정문 정면(+Z)을 바라보고 서 있음
scene.add(student.root);
clickableTargets.push(...student.hitMeshes);

// ============================================================================
// 6. 카메라 애니메이션, 층별 단면 전환, 캐릭터 조작 모드, 실내/게임 전환, 조명 전환
// ============================================================================
let camAnim = null;
let charMode = false;
let currentTimeMode = 'day';

const keyState = new Set();
const joyState = { active: false, pointerId: null, x: 0, y: 0 };
let runLocked = false;
let runHeld = false;
let shiftPressed = false;
let runDownTime = 0;

const charModeBtn = document.getElementById('charModeBtn');
const joystickEl = document.getElementById('joystick');
const joystickKnobEl = document.getElementById('joystickKnob');
const runBtnEl = document.getElementById('runBtn');
const jumpBtnEl = document.getElementById('jumpBtn');
const hudBottomHintEl = document.getElementById('hudBottomHint');
const screenFadeEl = document.getElementById('screenFade');
const enterBuildingQuickBtnEl = document.getElementById('enterBuildingQuickBtn');

const DEFAULT_HINT_TEXT =
  '마우스 좌클릭 드래그: 회전 · 휠: 확대/축소 · 우클릭 드래그: 이동 · 건물/캐릭터 클릭 또는 C키: 상세·조작';
const CHAR_HINT_TEXT =
  'WASD / 방향키: 이동 · Space: 점프 · Shift: 달리기 · E: 출입/상호작용 · 마우스 드래그: 시점 · C: 종료';

function clearCharacterInputs() {
  keyState.clear();
  joyState.active = false;
  joyState.pointerId = null;
  joyState.x = 0;
  joyState.y = 0;
  runHeld = false;
  shiftPressed = false;
  if (joystickKnobEl) joystickKnobEl.style.transform = 'translate(0px, 0px)';
  if (runBtnEl) runBtnEl.classList.toggle('active', runLocked);
}

function triggerJump() {
  if (!charMode) return;
  if (isSitting) {
    isSitting = false;
  }
  if (!isGrounded) return;
  const speedMul = gameplay ? gameplay.getSpeedMultiplier() : 1.0;
  playerVelY = WALK.jump * (speedMul > 1.01 ? 1.12 : 1.0);
  isGrounded = false;
}

function runFadeTransition(fn) {
  if (!screenFadeEl) {
    fn();
    return;
  }
  screenFadeEl.classList.add('active');
  setTimeout(() => {
    try {
      fn();
    } finally {
      requestAnimationFrame(() => screenFadeEl.classList.remove('active'));
    }
  }, 180);
}

function snapCameraBehindPlayer(dist = 4.6, height = 2.3) {
  const yaw = student.root.rotation.y;
  const backX = -Math.sin(yaw);
  const backZ = -Math.cos(yaw);
  controls.target.set(playerPos.x, playerPos.y + 1.35, playerPos.z);
  camera.position.set(
    playerPos.x + backX * dist,
    playerPos.y + height,
    playerPos.z + backZ * dist
  );
  camAnim = null;
}

function enterBuilding(buildingId, spawnKey = 'lobby1F', { instant = false } = {}) {
  const zone = interiorManager.getOrBuild(buildingId);
  if (!zone) return false;

  if (!charMode) {
    enterCharMode({ skipAnim: true });
  }

  if (!activeIndoorZone) {
    savedOutdoorVisibility.clear();
    outdoorSceneObjects.forEach((obj) => {
      savedOutdoorVisibility.set(obj, obj.visible);
      obj.visible = false;
    });
  } else if (activeIndoorZone !== zone) {
    activeIndoorZone.group.visible = false;
  }

  zone.group.visible = true;
  sky.visible = false;
  scene.background = new THREE.Color(buildingId === 'smartfarm' ? 0xdbeafe : 0x1e293b);
  scene.fog = null;
  bloomPass.enabled = false;
  scene.environmentIntensity = 0.16;
  renderer.toneMappingExposure = 0.96;

  activeZoneId = buildingId;
  activeIndoorZone = zone;
  activeWalkables = zone.walkables;
  activeColliderBoxes = zone.colliderBoxes;
  activeColliderCircles = zone.colliderCircles;
  activeInteractables = zone.interactables;
  activeCameraBlockers = zone.cameraBlockers;
  lastReturnSpot =
    outdoorPortals.returnMap[`${buildingId}:${spawnKey}`] ||
    outdoorPortals.returnMap[buildingId] ||
    { pos: [STUDENT_SPAWN.x, spawnGroundY, STUDENT_SPAWN.z], yaw: 0 };

  const sp = zone.spawns[spawnKey] || zone.spawns.lobby1F || Object.values(zone.spawns)[0];
  playerPos.set(sp.x, sp.y, sp.z);
  student.root.position.copy(playerPos);
  student.root.rotation.y = sp.yaw ?? Math.PI;
  playerVelY = 0;
  isGrounded = true;
  isSitting = false;
  activeCheckpoint = [sp.x, sp.y, sp.z];

  controls.minDistance = 2.0;
  controls.maxDistance = 8.5;
  if (!instant) {
    snapCameraBehindPlayer(4.6, 2.3);
  }

  lastIndoorFloorLabel = zone.getFloorNameAtY(playerPos.y);
  gameplay.recordBuildingStamp(buildingId, zone.title);
  gameplay.setLocationLabel(`${zone.title} · ${lastIndoorFloorLabel}`, true);
  return true;
}

function exitBuilding({ skipCameraSnap = false } = {}) {
  if (!activeIndoorZone) return;
  activeIndoorZone.group.visible = false;

  outdoorSceneObjects.forEach((obj) => {
    const prevVis = savedOutdoorVisibility.has(obj) ? savedOutdoorVisibility.get(obj) : true;
    obj.visible = prevVis;
  });
  savedOutdoorVisibility.clear();

  activeIndoorZone = null;
  activeZoneId = 'outdoor';
  activeWalkables = walkableMeshes;
  activeColliderBoxes = colliderBoxes;
  activeColliderCircles = colliderCircles;
  activeInteractables = outdoorPortals.interactables;
  activeCameraBlockers = [];
  lastIndoorFloorLabel = '';

  applyTimeMode(currentTimeMode);

  const ret = lastReturnSpot || { pos: [STUDENT_SPAWN.x, spawnGroundY, STUDENT_SPAWN.z], yaw: 0 };
  const [rx, ry, rz] = ret.pos;
  const landedY = groundAt(rx, rz, ry) ?? ry;
  playerPos.set(rx, landedY, rz);
  student.root.position.copy(playerPos);
  student.root.rotation.y = ret.yaw ?? 0;
  playerVelY = 0;
  isGrounded = true;
  isSitting = false;
  activeCheckpoint = null;

  if (charMode) {
    controls.minDistance = 3.2;
    controls.maxDistance = 38;
    if (!skipCameraSnap) {
      snapCameraBehindPlayer(7.8, 3.5);
    }
  }
  gameplay.setLocationLabel('야외 캠퍼스', false);
}

function teleportInsideFloor(floorKey) {
  if (!activeIndoorZone) return;
  const sp = activeIndoorZone.spawns[floorKey];
  if (!sp) return;
  const prevPos = playerPos.clone();
  playerPos.set(sp.x, sp.y, sp.z);
  student.root.position.copy(playerPos);
  student.root.rotation.y = sp.yaw ?? Math.PI / 2;
  playerVelY = 0;
  isGrounded = true;
  isSitting = false;
  activeCheckpoint = [sp.x, sp.y, sp.z];

  const delta = new THREE.Vector3().subVectors(playerPos, prevPos);
  camera.position.add(delta);
  controls.target.add(delta);

  lastIndoorFloorLabel = activeIndoorZone.getFloorNameAtY(playerPos.y);
  gameplay.setLocationLabel(`${activeIndoorZone.title} · ${lastIndoorFloorLabel}`, true);
}

function toggleSit(sitPos, sitYaw = 0, forceSit = false) {
  if (!sitPos) return;
  isSitting = forceSit ? true : !isSitting;
  if (isSitting) {
    playerPos.copy(sitPos);
    student.root.position.copy(sitPos);
    student.root.rotation.y = sitYaw;
    playerVelY = 0;
    isGrounded = true;
  }
}

const gameplay = createGameplayController({
  camera,
  student,
  onEnterBuilding: (bId, sKey) => runFadeTransition(() => enterBuilding(bId, sKey)),
  onExitBuilding: () => runFadeTransition(() => exitBuilding()),
  onTeleportInside: teleportInsideFloor,
  onToggleSit: toggleSit,
});

function enterCharMode({ skipAnim = false } = {}) {
  if (charMode) return;
  charMode = true;
  clearCharacterInputs();

  // 단면 모드로 열려 있던 건물이 있으면 외관(EXT)으로 복원해 캠퍼스 보행 시 건물이 온전히 보이게 함
  Object.keys(floorSystem).forEach((bKey) => {
    if (floorSystem[bKey]?.activeFloor !== 'EXT') {
      setBuildingFloor(bKey, 'EXT');
    }
  });

  if (charModeBtn) {
    charModeBtn.classList.add('active');
    charModeBtn.setAttribute('aria-pressed', 'true');
  }
  if (joystickEl) joystickEl.classList.remove('hidden');
  if (runBtnEl) runBtnEl.classList.remove('hidden');
  if (jumpBtnEl) jumpBtnEl.classList.remove('hidden');
  if (enterBuildingQuickBtnEl) enterBuildingQuickBtnEl.classList.add('hidden');
  if (hudBottomHintEl) hudBottomHintEl.textContent = CHAR_HINT_TEXT;

  gameplay.setVisible(true);
  gameplay.setLocationLabel(
    activeIndoorZone ? `${activeIndoorZone.title} · ${activeIndoorZone.getFloorNameAtY(playerPos.y)}` : '야외 캠퍼스',
    Boolean(activeIndoorZone)
  );

  document.querySelectorAll('#buildingNav .nav-btn').forEach((b) => b.classList.remove('active'));
  document.getElementById('inspectorSubtitle').textContent = '3인칭 캐릭터 자유 이동 & 게임 모드';
  document.getElementById('inspectorTitle').textContent = '디미고 학생 (캠퍼스 · 건물 탐험)';
  document.getElementById('inspectorDesc').textContent =
    'WASD·방향키(모바일 조이스틱)로 이동하고 Space(점프 버튼)로 점프하세요. 각 건물 현관의 빛나는 포털 앞에서 E 키(또는 버튼 터치)를 누르면 건물 내부로 입장합니다!';
  document.getElementById('floorSection').style.display = 'none';

  if (window.innerWidth <= 820) {
    setInspectorCollapsed(true);
  }

  controls.minDistance = activeIndoorZone ? 2.0 : 3.2;
  controls.maxDistance = activeIndoorZone ? 8.5 : 38;

  if (!skipAnim) {
    camAnim = {
      startPos: camera.position.clone(),
      endPos: new THREE.Vector3(playerPos.x, playerPos.y + 3.5, playerPos.z + 7.8),
      startTarget: controls.target.clone(),
      endTarget: new THREE.Vector3(playerPos.x, playerPos.y + 1.35, playerPos.z),
      t: 0,
    };
  }
}

function exitCharMode({ skipFocus = false } = {}) {
  if (!charMode) return;
  if (activeIndoorZone) {
    exitBuilding({ skipCameraSnap: true });
  }
  charMode = false;
  runLocked = false;
  isSitting = false;
  clearCharacterInputs();
  gameplay.setVisible(false);

  if (charModeBtn) {
    charModeBtn.classList.remove('active');
    charModeBtn.setAttribute('aria-pressed', 'false');
  }
  if (joystickEl) joystickEl.classList.add('hidden');
  if (runBtnEl) {
    runBtnEl.classList.add('hidden');
    runBtnEl.classList.remove('active');
  }
  if (jumpBtnEl) jumpBtnEl.classList.add('hidden');
  if (hudBottomHintEl) hudBottomHintEl.textContent = DEFAULT_HINT_TEXT;

  controls.minDistance = 12;
  controls.maxDistance = 210;

  if (!skipFocus) {
    focusView('overview');
  }
}

function toggleCharMode() {
  if (charMode) exitCharMode();
  else enterCharMode();
}

if (charModeBtn) {
  charModeBtn.addEventListener('click', toggleCharMode);
}

// 키보드 입력 (입력창/드롭다운 포커스 중에는 무시)
function isFormElementFocused() {
  const tag = document.activeElement?.tagName;
  return tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
}

window.addEventListener('keydown', (e) => {
  if (isFormElementFocused()) return;
  if (e.key === 'Shift' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.shiftKey) {
    shiftPressed = true;
  }
  if (gameplay.isModalOpen()) {
    if (e.code === 'Escape') {
      document.getElementById('gameModalCloseBtn')?.click();
    }
    return;
  }
  if (!e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'KeyC') {
    e.preventDefault();
    toggleCharMode();
    return;
  }
  if (charMode && e.code === 'Escape') {
    exitCharMode();
    return;
  }
  if (!charMode) return;
  if (e.code === 'Space') {
    e.preventDefault();
    triggerJump();
    return;
  }
  if (e.code === 'KeyE') {
    e.preventDefault();
    gameplay.triggerInteract(activeIndoorZone);
    return;
  }
  if (
    e.code === 'KeyW' ||
    e.code === 'KeyA' ||
    e.code === 'KeyS' ||
    e.code === 'KeyD' ||
    e.code === 'ArrowUp' ||
    e.code === 'ArrowDown' ||
    e.code === 'ArrowLeft' ||
    e.code === 'ArrowRight' ||
    e.code === 'ShiftLeft' ||
    e.code === 'ShiftRight'
  ) {
    if (e.code.startsWith('Arrow')) e.preventDefault();
    keyState.add(e.code);
  }
});

window.addEventListener('keyup', (e) => {
  keyState.delete(e.code);
  shiftPressed = Boolean(e.shiftKey);
});

window.addEventListener('blur', clearCharacterInputs);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearCharacterInputs();
});

// 모바일 가상 조이스틱 & 달리기 버튼
if (joystickEl && joystickKnobEl) {
  const MAX_JOY_R = 32;
  const updateJoystickFromEvent = (e) => {
    const rect = joystickEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, MAX_JOY_R);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clamped;
    const ky = Math.sin(angle) * clamped;
    joystickKnobEl.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;
    joyState.x = kx / MAX_JOY_R;
    joyState.y = -ky / MAX_JOY_R;
  };

  joystickEl.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    joystickEl.setPointerCapture(e.pointerId);
    joyState.active = true;
    joyState.pointerId = e.pointerId;
    updateJoystickFromEvent(e);
  });

  joystickEl.addEventListener('pointermove', (e) => {
    if (!joyState.active || e.pointerId !== joyState.pointerId) return;
    e.stopPropagation();
    updateJoystickFromEvent(e);
  });

  const endJoy = (e) => {
    if (joyState.pointerId !== null && e.pointerId !== joyState.pointerId) return;
    joyState.active = false;
    joyState.pointerId = null;
    joyState.x = 0;
    joyState.y = 0;
    joystickKnobEl.style.transform = 'translate(0px, 0px)';
  };
  joystickEl.addEventListener('pointerup', endJoy);
  joystickEl.addEventListener('pointercancel', endJoy);
  joystickEl.addEventListener('lostpointercapture', endJoy);
}

if (runBtnEl) {
  runBtnEl.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    runHeld = true;
    runDownTime = performance.now();
    runBtnEl.classList.add('active');
  });
  const endRunTouch = (e) => {
    e.stopPropagation();
    const elapsed = performance.now() - runDownTime;
    runHeld = false;
    if (elapsed < 260) {
      runLocked = !runLocked; // 짧게 탭하면 달리기 토글, 길게 누르면 홀드 달리기
    }
    runBtnEl.classList.toggle('active', runLocked);
  };
  runBtnEl.addEventListener('pointerup', endRunTouch);
  runBtnEl.addEventListener('pointercancel', () => {
    runHeld = false;
    runBtnEl.classList.toggle('active', runLocked);
  });
}

if (jumpBtnEl) {
  jumpBtnEl.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    triggerJump();
  });
}

const FOCUS_TO_INTERIOR = {
  main: 'main',
  itcenter: 'itcenter',
  field: 'gym',
  woojung: 'woojung',
  hakbong: 'hakbong',
  smartfarm: 'smartfarm',
};

if (enterBuildingQuickBtnEl) {
  enterBuildingQuickBtnEl.addEventListener('click', () => {
    const bId = enterBuildingQuickBtnEl.dataset.buildingId;
    if (bId) {
      runFadeTransition(() => enterBuilding(bId, 'lobby1F'));
    }
  });
}

function focusView(key) {
  if (charMode) {
    exitCharMode({ skipFocus: true });
  }
  const info = BUILDING_INFO[key] || BUILDING_INFO.overview;
  document.getElementById('inspectorTitle').textContent = info.title;
  document.getElementById('inspectorSubtitle').textContent = info.subtitle;
  document.getElementById('inspectorDesc').textContent = info.desc;

  if (enterBuildingQuickBtnEl) {
    const mappedId = FOCUS_TO_INTERIOR[key];
    if (mappedId) {
      enterBuildingQuickBtnEl.dataset.buildingId = mappedId;
      enterBuildingQuickBtnEl.classList.remove('hidden');
    } else {
      enterBuildingQuickBtnEl.classList.add('hidden');
    }
  }

  document.querySelectorAll('#buildingNav .nav-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.focus === key);
  });
  const mobileZoneSelect = document.getElementById('mobileZoneSelect');
  if (mobileZoneSelect && mobileZoneSelect.value !== key) {
    mobileZoneSelect.value = key;
  }

  camAnim = {
    startPos: camera.position.clone(),
    endPos: new THREE.Vector3(...info.camPos),
    startTarget: controls.target.clone(),
    endTarget: new THREE.Vector3(...info.target),
    t: 0,
  };

  renderFloorPanel(key);
}

const FLOOR_MAP_BY_BUILDING = {
  main: MAIN_FLOORS,
  itcenter: ITC_FLOORS,
  field: GYM_FLOORS,
  hakbong: HAKBONG_FLOORS,
  woojung: WOOJUNG_FLOORS,
};

function setBuildingFloor(buildingKey, floorKey) {
  const sys = floorSystem[buildingKey];
  if (!sys) return;
  sys.activeFloor = floorKey;

  const isExt = floorKey === 'EXT';
  sys.exterior.visible = isExt;
  Object.entries(sys.floorGroups).forEach(([k, grp]) => {
    grp.visible = !isExt && k === floorKey;
  });

  document.querySelectorAll('#floorTabs .btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.floor === floorKey);
  });

  const pills = document.getElementById('roomPills');
  if (isExt) {
    pills.innerHTML = '<span style="font-size:11px; color:#94a3b8;">층 버튼을 누르면 해당 층 평면도 단면과 내부 가구·실별 배치를 볼 수 있습니다.</span>';
    return;
  }

  const floorData = FLOOR_MAP_BY_BUILDING[buildingKey]?.[floorKey];
  pills.innerHTML = (floorData?.rooms || [])
    .map((r) => `<button type="button" class="room-pill" data-room="${r.name}">${r.name}</button>`)
    .join('');

  pills.querySelectorAll('.room-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      pills.querySelectorAll('.room-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      highlightRoom(buildingKey, floorKey, pill.dataset.room);
    });
  });
}

function highlightRoom(buildingKey, floorKey, roomName) {
  const fg = floorSystem[buildingKey]?.floorGroups[floorKey];
  if (!fg) return;
  fg.traverse((child) => {
    if (child.isMesh && child.userData.roomName) {
      const isMatch = child.userData.roomName === roomName;
      child.material.emissive.setHex(isMatch ? 0x38bdf8 : 0x000000);
      child.material.emissiveIntensity = isMatch ? 0.55 : 0;
      if (isMatch) {
        const worldPos = new THREE.Vector3();
        child.getWorldPosition(worldPos);
        camAnim = {
          startPos: camera.position.clone(),
          endPos: new THREE.Vector3(worldPos.x + 14, worldPos.y + 16, worldPos.z + 18),
          startTarget: controls.target.clone(),
          endTarget: worldPos,
          t: 0,
        };
      }
    }
  });
}

function renderFloorPanel(buildingKey) {
  const floorSection = document.getElementById('floorSection');
  const floorTabs = document.getElementById('floorTabs');
  const floors = FLOOR_MAP_BY_BUILDING[buildingKey];
  if (!floors) {
    floorSection.style.display = 'none';
    return;
  }

  floorSection.style.display = 'block';
  const active = floorSystem[buildingKey].activeFloor;

  let html = `<button type="button" class="btn ${active === 'EXT' ? 'active' : ''}" data-floor="EXT">외관</button>`;
  Object.entries(floors).forEach(([k, v]) => {
    html += `<button type="button" class="btn ${active === k ? 'active' : ''}" data-floor="${k}">${v.label}</button>`;
  });
  floorTabs.innerHTML = html;

  floorTabs.querySelectorAll('.btn').forEach((btn) => {
    btn.addEventListener('click', () => setBuildingFloor(buildingKey, btn.dataset.floor));
  });
  setBuildingFloor(buildingKey, active);
}

// 건물 네비게이션 버튼 & 모바일 구역 선택
document.querySelectorAll('#buildingNav .nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => focusView(btn.dataset.focus));
});

const mobileZoneSelectEl = document.getElementById('mobileZoneSelect');
if (mobileZoneSelectEl) {
  mobileZoneSelectEl.addEventListener('change', (e) => focusView(e.target.value));
}

// 우측(모바일 하단) 상세 패널 접기/펼치기
const inspectorBodyEl = document.getElementById('inspectorBody');
const toggleInspectorBtn = document.getElementById('toggleInspectorBtn');
function setInspectorCollapsed(collapsed) {
  if (!inspectorBodyEl || !toggleInspectorBtn) return;
  inspectorBodyEl.classList.toggle('collapsed', collapsed);
  toggleInspectorBtn.setAttribute('aria-expanded', String(!collapsed));
  toggleInspectorBtn.textContent = collapsed ? '펼치기' : '접기';
}
if (toggleInspectorBtn) {
  toggleInspectorBtn.addEventListener('click', () => {
    const isCollapsed = inspectorBodyEl.classList.contains('collapsed');
    setInspectorCollapsed(!isCollapsed);
  });
  // 모바일에서는 기본 접힘 상태로 시작해 3D 화면 가림 최소화
  if (window.innerWidth <= 820) {
    setInspectorCollapsed(true);
  }
}

// 주간 / 노을 / 야자 조명 전환
function applyTimeMode(mode) {
  currentTimeMode = mode;
  if (activeIndoorZone) {
    sky.visible = false;
    return;
  }
  scene.fog = outdoorFog;
  if (mode === 'day') {
    sky.visible = true;
    updateSkyShader(48, 145, 2.4, 1.15, 0.004, 0.8);
    scene.background = new THREE.Color(0x9ec5e8);
    scene.fog.color.setHex(0x9ec5e8);
    scene.fog.near = 155;
    scene.fog.far = 400;
    scene.environment = dayEnvTexture;
    scene.environmentIntensity = 0.4;
    renderer.toneMappingExposure = 1.0;
    sunLight.color.setHex(0xfffbeb);
    sunLight.intensity = 1.65;
    sunLight.position.set(55, 85, 50);
    hemiLight.color.setHex(0xeef6ff);
    hemiLight.groundColor.setHex(0x4b5563);
    hemiLight.intensity = 0.75;
    campusWarmLights.visible = false;
    bloomPass.enabled = false;
    windowMaterials.forEach((m) => { m.emissive.setHex(0x000000); m.emissiveIntensity = 0; });
  } else if (mode === 'sunset') {
    // 물리 대기 산란 석양 하늘 + 골든아워 장그림자 + 보랏빛 황혼 그림자 대비 + 유리 커튼월 노을 반사 + 캠퍼스 가로등 점등
    sky.visible = true;
    updateSkyShader(2.4, -68, 10.5, 3.3, 0.012, 0.88);
    scene.background = new THREE.Color(0x3b1f47);
    scene.fog.color.setHex(0x7c4559);
    scene.fog.near = 165;
    scene.fog.far = 440;
    scene.environment = sunsetEnvTexture;
    scene.environmentIntensity = 0.68;
    renderer.toneMappingExposure = 1.08;
    sunLight.color.setHex(0xff7a2f);
    sunLight.intensity = 2.85;
    sunLight.position.set(-88, 19, 32);
    hemiLight.color.setHex(0x9f7aea);       // 황혼 보랏빛 천공광(차가운 그늘 대비)
    hemiLight.groundColor.setHex(0x451a03); // 따뜻한 지면 반사광
    hemiLight.intensity = 0.72;
    campusWarmLights.visible = true;
    bloomPass.enabled = true;
    bloomPass.strength = 0.24;
    bloomPass.radius = 0.42;
    bloomPass.threshold = 0.82;
    windowMaterials.forEach((m) => {
      m.emissive.setHex(0xffb35c);
      m.emissiveIntensity = m.userData.isCurtain ? 0.36 : 0.92;
    });
  } else {
    // 야자 모드: 노을 모드보다 살짝 더 어두운 블루아워/초저녁 여명 + 선명한 형광등 창문 불빛
    sky.visible = true;
    updateSkyShader(-1.2, -68, 9.0, 2.8, 0.01, 0.85);
    scene.background = new THREE.Color(0x181633);
    scene.fog.color.setHex(0x2d2442);
    scene.fog.near = 160;
    scene.fog.far = 430;
    scene.environment = nightEnvTexture;
    scene.environmentIntensity = 0.34;
    renderer.toneMappingExposure = 0.96;
    sunLight.color.setHex(0x818cf8);
    sunLight.intensity = 0.85;
    sunLight.position.set(-88, 16, 32);
    hemiLight.color.setHex(0x6366f1);
    hemiLight.groundColor.setHex(0x1e1b2e);
    hemiLight.intensity = 0.48;
    campusWarmLights.visible = true;
    bloomPass.enabled = true;
    bloomPass.strength = 0.32;
    bloomPass.radius = 0.34;
    bloomPass.threshold = 0.84;
    windowMaterials.forEach((m) => {
      m.emissive.setHex(0xe0f2fe);
      m.emissiveIntensity = m.userData.isCurtain ? 0.9 : 1.85;
    });
  }
}

document.querySelectorAll('[data-time]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-time]').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    applyTimeMode(btn.dataset.time);
  });
});

// 라벨 토글
const toggleLabelsBtn = document.getElementById('toggleLabelsBtn');
toggleLabelsBtn.addEventListener('click', () => {
  labelsVisible = !labelsVisible;
  allLabels.forEach((l) => { l.visible = labelsVisible; });
  toggleLabelsBtn.textContent = labelsVisible ? '라벨 ON' : '라벨 OFF';
});

// 3D 클릭 레이캐스팅
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});
renderer.domElement.addEventListener('pointerup', (e) => {
  const dx = e.clientX - downPos.x;
  const dy = e.clientY - downPos.y;
  if (Math.hypot(dx, dy) > 5) return; // 드래그 무시

  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(clickableTargets, false);
  if (hits.length > 0) {
    if (hits[0].object.userData.isStudent) {
      if (!charMode) enterCharMode();
      return;
    }
    if (!charMode && hits[0].object.userData.focusKey) {
      focusView(hits[0].object.userData.focusKey);
    }
  }
});

// 리사이즈 & 렌더 루프
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
});

const clock = new THREE.Clock();
const camForward = new THREE.Vector3();
const camRight = new THREE.Vector3();
const desiredTarget = new THREE.Vector3();
const camDelta = new THREE.Vector3();
const camOccludeRay = new THREE.Raycaster();
const camDirVec = new THREE.Vector3();

function stepVerticalPhysics(dt) {
  // 움직이는 Obby 발판 위에 서 있으면 발판 변위만큼 동반 이동
  if (isGrounded && activeIndoorZone) {
    for (const mp of activeIndoorZone.movingPlatforms) {
      const mx = mp.mesh.position.x;
      const my = mp.mesh.position.y + mp.topOffset;
      const mz = mp.mesh.position.z;
      if (
        Math.abs(playerPos.x - mx) <= mp.halfW &&
        Math.abs(playerPos.z - mz) <= mp.halfD &&
        Math.abs(playerPos.y - my) < 0.35
      ) {
        playerPos.add(mp.delta);
        break;
      }
    }
  }

  // 점프 패드 (트램펄린) 발동 체크
  if (activeIndoorZone && playerVelY <= 0.5) {
    for (const pad of activeIndoorZone.jumpPads) {
      if (
        Math.hypot(playerPos.x - pad.x, playerPos.z - pad.z) <= pad.r &&
        Math.abs(playerPos.y - pad.y) < 0.32
      ) {
        playerVelY = pad.boostVel;
        isGrounded = false;
        isSitting = false;
        break;
      }
    }
  }

  // 공중 중력 & 착지 판정
  if (!isGrounded) {
    const prevY = playerPos.y;
    playerVelY += WALK.gravity * dt;
    playerPos.y += playerVelY * dt;

    if (playerVelY <= 0) {
      const groundY = groundAt(playerPos.x, playerPos.z, prevY, 12.0);
      if (groundY !== null && playerPos.y <= groundY + 0.04 && prevY >= groundY - 0.55) {
        playerPos.y = groundY;
        playerVelY = 0;
        isGrounded = true;
      }
    }
  } else {
    // 서 있는 상태에서도 발밑 움직임·계단 미세 보정
    const gNow = groundAt(playerPos.x, playerPos.z, playerPos.y, 3.0);
    if (gNow === null || playerPos.y - gNow > WALK.maxDrop) {
      isGrounded = false;
    } else if (Math.abs(playerPos.y - gNow) <= WALK.maxStepUp) {
      playerPos.y = gNow;
    }
  }

  // 실내 Obby 체크포인트 & 위험 매트(추락 시 안전 복귀)
  if (activeIndoorZone) {
    for (const cp of activeIndoorZone.checkpoints) {
      if (
        Math.hypot(playerPos.x - cp.x, playerPos.z - cp.z) <= cp.r &&
        Math.abs(playerPos.y - cp.y) < 1.2
      ) {
        activeCheckpoint = cp.spawn;
      }
    }
    for (const hz of activeIndoorZone.hazardBoxes) {
      if (hz.containsPoint(playerPos) && activeCheckpoint) {
        playerPos.set(activeCheckpoint[0], activeCheckpoint[1], activeCheckpoint[2]);
        student.root.position.copy(playerPos);
        playerVelY = 0;
        isGrounded = true;
        gameplay.showToast('💫 매트로 떨어져 시작 지점으로 복귀했습니다!');
        break;
      }
    }
  }
}

function updateCharacterAndCamera(dt) {
  let inX = 0;
  let inY = 0;

  if (charMode && !gameplay.isModalOpen()) {
    if (keyState.has('KeyD') || keyState.has('ArrowRight')) inX += 1;
    if (keyState.has('KeyA') || keyState.has('ArrowLeft')) inX -= 1;
    if (keyState.has('KeyW') || keyState.has('ArrowUp')) inY += 1;
    if (keyState.has('KeyS') || keyState.has('ArrowDown')) inY -= 1;

    if (joyState.active) {
      inX += joyState.x;
      inY += joyState.y;
    }
  }

  const inputLen = Math.hypot(inX, inY);
  const moveStrength = Math.min(1, inputLen);
  if (inputLen > 1) {
    inX /= inputLen;
    inY /= inputLen;
  }

  const isRunning =
    charMode &&
    !gameplay.isModalOpen() &&
    (shiftPressed || keyState.has('ShiftLeft') || keyState.has('ShiftRight') || runHeld || runLocked);

  let actuallyMoved = false;
  if (moveStrength > 0.02) {
    if (isSitting) {
      isSitting = false;
    }
    camForward.subVectors(controls.target, camera.position);
    camForward.y = 0;
    if (camForward.lengthSq() < 1e-6) camForward.set(0, 0, -1);
    camForward.normalize();
    camRight.set(-camForward.z, 0, camForward.x);

    const dirX = camForward.x * inY + camRight.x * inX;
    const dirZ = camForward.z * inY + camRight.z * inX;
    const stepSpeed =
      (isRunning ? WALK.run : WALK.speed) * moveStrength * gameplay.getSpeedMultiplier();

    if (isGrounded) {
      actuallyMoved = tryMove(playerPos, dirX * stepSpeed * dt, dirZ * stepSpeed * dt);
    } else {
      actuallyMoved = tryAirMove(playerPos, dirX * stepSpeed * dt, dirZ * stepSpeed * dt);
    }
    student.setYaw(Math.atan2(dirX, dirZ), dt);
  }

  if (charMode) {
    stepVerticalPhysics(dt);
  }

  // 계단·경사로·점프 수직 위치 반영
  student.root.position.x = playerPos.x;
  student.root.position.z = playerPos.z;
  if (!isGrounded) {
    student.root.position.y = playerPos.y;
  } else {
    student.root.position.y = THREE.MathUtils.lerp(
      student.root.position.y,
      playerPos.y,
      Math.min(1, dt * 18)
    );
  }

  student.update(dt, actuallyMoved ? moveStrength : 0, isRunning, {
    airborne: !isGrounded,
    velY: playerVelY,
    sitting: isSitting,
  });

  if (charMode) {
    desiredTarget.set(playerPos.x, student.root.position.y + 1.35, playerPos.z);
    if (camAnim) {
      camDelta.subVectors(desiredTarget, camAnim.endTarget);
      camAnim.endTarget.copy(desiredTarget);
      camAnim.endPos.add(camDelta);
    } else {
      camDelta.subVectors(desiredTarget, controls.target);
      camera.position.add(camDelta);
      controls.target.copy(desiredTarget);

      // 실내 벽·천장 카메라 가림 방지 레이캐스트 보정 (로블록스 스타일)
      if (activeIndoorZone && activeCameraBlockers.length > 0) {
        camDirVec.subVectors(camera.position, controls.target);
        const desiredDist = camDirVec.length();
        if (desiredDist > 0.2) {
          camDirVec.normalize();
          camOccludeRay.set(controls.target, camDirVec);
          camOccludeRay.far = desiredDist;
          const occHits = camOccludeRay.intersectObjects(activeCameraBlockers, false);
          if (occHits.length > 0) {
            const safeDist = Math.max(1.2, occHits[0].distance - 0.35);
            camera.position.copy(controls.target).addScaledVector(camDirVec, safeDist);
          }
        }
      }
    }

    if (activeIndoorZone) {
      const flLabel = activeIndoorZone.getFloorNameAtY(playerPos.y);
      if (flLabel !== lastIndoorFloorLabel) {
        lastIndoorFloorLabel = flLabel;
        gameplay.setLocationLabel(`${activeIndoorZone.title} · ${flLabel}`, true);
      }
    }
  }
}

function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);

  if (activeIndoorZone) {
    activeIndoorZone.update(dt, playerPos);
  } else {
    outdoorPortals.update(dt);
  }

  updateCharacterAndCamera(dt);

  if (camAnim) {
    camAnim.t = Math.min(1, camAnim.t + Math.max(0.03, dt * 2.6));
    const ease = 1 - Math.pow(1 - camAnim.t, 3);
    camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
    controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
    if (camAnim.t >= 1) camAnim = null;
  }
  controls.update();
  gameplay.update(dt, charMode, playerPos, activeInteractables, activeIndoorZone);
  composer.render();
}

renderer.setAnimationLoop(animate);

// ============================================================================
// 7. 자체 검증 훅 (?selftest=1 호출 시 야외 + 6대 건물 실내 + 점프 물리 자동 검증)
// ============================================================================
if (new URLSearchParams(window.location.search).get('selftest') === '1') {
  const checks = [];
  const check = (name, ok, detail = '') => checks.push({ name, ok: Boolean(ok), detail });

  // 1) 정문 스폰 지면 높이 ≈ 0
  const gSpawn = groundAt(STUDENT_SPAWN.x, STUDENT_SPAWN.z);
  check('spawn-ground', gSpawn !== null && Math.abs(gSpawn) < 0.25, `y=${gSpawn?.toFixed(3)}`);

  // 2) 오르막길 중간(z=16 -> y≈3.5~3.7) 및 상단(z=-3 -> y≈7.0~7.2)
  const gMid = groundAt(-28, 16);
  const gTop = groundAt(-28, -3);
  check(
    'uphill-ramp',
    gMid !== null && gMid > 3.2 && gMid < 4.0 && gTop !== null && gTop > 6.8 && gTop < 7.3,
    `mid=${gMid?.toFixed(2)}, top=${gTop?.toFixed(2)}`
  );

  // 3) 건물 벽 내부 및 지하체육관 벽면 충돌 차단 + 중앙도로(z=-3.5) 개방 확인
  const bMain = blocked(MAIN_POS.x + 9, MAIN_POS.z - 1, 9.0);
  const bMainRoadClear = blocked(-48, -3.5, 7.1); // 기존 본관 남측 날개가 침범하던 중앙도로가 완전히 비워졌는지 검증
  const bItc = blocked(-14.5, -19.5, 7.0);
  const bGym = blocked(2, 28, 0.05);
  const bFieldTop = blocked(2, 15, 5.15); // 운동장 상부 잔디 위는 막히지 않아야 함
  check(
    'colliders',
    bMain === true && bMainRoadClear === false && bItc === true && bGym === true && bFieldTop === false,
    `main=${bMain}, roadClear=${!bMainRoadClear}, itc=${bItc}, gym=${bGym}, fieldTop=${bFieldTop}`
  );

  // 4) 상단 대지 남측 절벽(z=-1.2 너머 낙차 7m) 추락 방지
  const cliffProbe = new THREE.Vector3(-20, 7.0, -1.35);
  for (let i = 0; i < 8; i++) tryMove(cliffProbe, 0, 0.15);
  check('cliff-guard', cliffProbe.y >= 6.9 && cliffProbe.z <= -1.15, `pos=(${cliffProbe.x.toFixed(2)}, ${cliffProbe.y.toFixed(2)}, ${cliffProbe.z.toFixed(2)})`);

  // 5) 운동장(y≈5.15) -> 북측 스탠드 계단 5단 -> 상단 대지(y≈7.0) 연속 등반
  const stairProbe = new THREE.Vector3(2, groundAt(2, 2.2) ?? 5.13, 2.2);
  for (let i = 0; i < 45; i++) tryMove(stairProbe, 0, -0.12);
  check('bleacher-stairs-5', stairProbe.y >= 6.95 && stairProbe.z <= -2.0, `endY=${stairProbe.y.toFixed(2)}, endZ=${stairProbe.z.toFixed(2)}`);

  // 6) 상단 대지(y=7.0) -> 본관 45도 대계단 10단 -> 안마당 테라스(y≈9.14) 연속 등반
  const grandProbe = new THREE.Vector3(MAIN_POS.x + 15.8, 7.0, MAIN_POS.z + 15.8);
  for (let i = 0; i < 60; i++) tryMove(grandProbe, -0.10, -0.10);
  check('main-grand-stairs-10', grandProbe.y >= 9.0, `endY=${grandProbe.y.toFixed(2)}`);

  // 7) 6개 건물 실내 진입 & 스폰 바닥/비충돌 확인
  const indoorIds = ['main', 'itcenter', 'gym', 'woojung', 'hakbong', 'smartfarm'];
  const indoorDetails = [];
  let allInteriorsOk = true;
  for (const id of indoorIds) {
    enterBuilding(id, 'lobby1F', { instant: true });
    const gy = groundAt(playerPos.x, playerPos.z, playerPos.y);
    const blk = blocked(playerPos.x, playerPos.z, playerPos.y);
    if (gy === null || blk) allInteriorsOk = false;
    indoorDetails.push(`${id}:${gy !== null ? gy.toFixed(1) : 'null'}/${blk}`);
  }
  check('interiors-all-6', allInteriorsOk, indoorDetails.join(', '));

  // 8) 본관 실내 외벽 충돌 & 열린 복도/계단 이동 + 점프 물리 검증
  enterBuilding('main', 'lobby1F', { instant: true });
  const wallBlocked = blocked(22.0, 0, 0.5);
  const hallOpen = blocked(0, 0, 0.5);
  check('indoor-wall-block', wallBlocked === true && hallOpen === false, `wall=${wallBlocked}, hall=${hallOpen}`);

  const startJumpY = playerPos.y;
  triggerJump();
  let maxJumpY = startJumpY;
  for (let i = 0; i < 60; i++) {
    stepVerticalPhysics(0.02);
    if (playerPos.y > maxJumpY) maxJumpY = playerPos.y;
  }
  check('jump-physics', maxJumpY > startJumpY + 0.8 && isGrounded === true, `peak=${maxJumpY.toFixed(2)}, grounded=${isGrounded}`);

  // 검증 후 원래 야외 전경으로 깔끔하게 복귀
  exitBuilding({ skipCameraSnap: true });
  exitCharMode({ skipFocus: true });

  const allPassed = checks.every((c) => c.ok);
  window.__selftest = { allPassed, checks };
  document.title = `${allPassed ? '[SELFTEST PASS]' : '[SELFTEST FAIL]'} 디미고 3D 캠퍼스`;
  console.log('[Campus3D Selftest]', window.__selftest);
}
