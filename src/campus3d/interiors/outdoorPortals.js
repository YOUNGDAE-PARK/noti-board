import * as THREE from 'three';
import { createPortalVisual } from './zoneBuilder.js';

export const BUILDING_STAMPS = [
  { id: 'main', label: '본관동' },
  { id: 'itcenter', label: '정보기술문화센터' },
  { id: 'gym', label: '실내체육관' },
  { id: 'woojung', label: '우정학사' },
  { id: 'hakbong', label: '학봉관' },
  { id: 'smartfarm', label: '스마트팜' },
];

export const OUTDOOR_PORTAL_DEFS = [
  {
    id: 'enter-main',
    buildingId: 'main',
    spawnKey: 'lobby1F',
    label: '🏛️ 본관동 입장',
    prompt: '본관동 실내 입장하기 (B1~3F·옥상)',
    x: -39.2,
    y: 9.15,
    z: -26.7,
    returnPos: [-38.2, 9.15, -25.7],
    returnYaw: Math.PI * 0.25,
    color: 0xec4899,
  },
  {
    id: 'enter-itcenter',
    buildingId: 'itcenter',
    spawnKey: 'lobby1F',
    label: '💻 정보기술문화센터 입장',
    prompt: '정보기술문화센터 입장하기 (매점·열람실·대강당)',
    x: -10.5,
    y: 7.1,
    z: -4.2,
    returnPos: [-10.5, 7.1, -3.2],
    returnYaw: 0,
    color: 0x38bdf8,
  },
  {
    id: 'enter-gym-south',
    buildingId: 'gym',
    spawnKey: 'southDoor',
    label: '🏀 실내체육관 입장 (주차장문)',
    prompt: '지하 1층 실내체육관 입장하기',
    x: 2.0,
    y: 0.06,
    z: 31.5,
    returnPos: [2.0, 0.06, 32.8],
    returnYaw: 0,
    color: 0x22c55e,
  },
  {
    id: 'enter-gym-north',
    buildingId: 'gym',
    spawnKey: 'northStairDoor',
    label: '🏀 실내체육관 계단실 입장',
    prompt: '지하 체육관 연결 계단실로 내려가기',
    x: -8.0,
    y: 7.1,
    z: -2.7,
    returnPos: [-8.0, 7.1, -3.6],
    returnYaw: Math.PI,
    color: 0x22c55e,
  },
  {
    id: 'enter-woojung',
    buildingId: 'woojung',
    spawnKey: 'lobby1F',
    label: '🛏️ 우정학사 입장 (여 생활관)',
    prompt: '우정학사 실내 입장하기 (사감실·6인실)',
    x: 46.0,
    y: 7.02,
    z: -21.0,
    returnPos: [46.0, 7.02, -19.8],
    returnYaw: 0,
    color: 0xa855f7,
  },
  {
    id: 'enter-hakbong',
    buildingId: 'hakbong',
    spawnKey: 'lobby1F',
    label: '🏠 학봉관 오픈하우스 입장',
    prompt: '학봉관(남 생활관·독서실·미술실) 견학 입장',
    x: -36.5,
    y: 3.96,
    z: 14.0,
    returnPos: [-35.0, 3.96, 14.0],
    returnYaw: Math.PI / 2,
    color: 0xf97316,
  },
  {
    id: 'enter-smartfarm',
    buildingId: 'smartfarm',
    spawnKey: 'lobby1F',
    label: '🌱 스마트팜 온실 입장',
    prompt: '첨단유리온실 스마트팜 입장하기',
    x: 53.0,
    y: 4.52,
    z: 2.3,
    returnPos: [53.0, 4.72, 1.8],
    returnYaw: 0,
    color: 0x10b981,
  },
];

/**
 * 야외 캠퍼스 6대 건물 출입 포털 및 연결 보행로(학봉관 진입로 · 스마트팜 경사로) 설치
 */
export function setupOutdoorPortals(scene, addWalkable) {
  const portalGroup = new THREE.Group();
  portalGroup.name = 'OutdoorBuildingPortals';
  const animatedRings = [];
  const interactables = [];

  const hakbongBridge = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 0.35, 5.2),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 })
  );
  hakbongBridge.position.set(-33.5, 3.78, 14.0);
  hakbongBridge.receiveShadow = true;
  portalGroup.add(hakbongBridge);
  addWalkable(hakbongBridge);

  const sfRampLen = Math.hypot(6.0, 2.5);
  const sfRampAngle = Math.atan2(2.5, 6.0);
  const smartfarmRamp = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.32, sfRampLen),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 })
  );
  smartfarmRamp.position.set(53.0, 5.59, -0.5);
  smartfarmRamp.rotation.x = sfRampAngle;
  smartfarmRamp.receiveShadow = true;
  portalGroup.add(smartfarmRamp);
  addWalkable(smartfarmRamp);

  const returnMap = {};

  OUTDOOR_PORTAL_DEFS.forEach((p) => {
    const vis = createPortalVisual(p.label, p.color);
    vis.position.set(p.x, p.y, p.z);
    portalGroup.add(vis);
    animatedRings.push(vis.userData.animRing);

    returnMap[`${p.buildingId}:${p.spawnKey}`] = { pos: p.returnPos, yaw: p.returnYaw };
    if (!returnMap[p.buildingId]) {
      returnMap[p.buildingId] = { pos: p.returnPos, yaw: p.returnYaw };
    }

    interactables.push({
      id: p.id,
      type: 'enterBuilding',
      prompt: p.prompt,
      pos: new THREE.Vector3(p.x, p.y + 1.0, p.z),
      radius: 2.35,
      buildingId: p.buildingId,
      spawnKey: p.spawnKey,
    });
  });

  scene.add(portalGroup);

  let elapsed = 0;
  return {
    portalGroup,
    interactables,
    returnMap,
    update(dt) {
      elapsed += dt;
      const pulse = 1 + Math.sin(elapsed * 3.5) * 0.06;
      animatedRings.forEach((r) => {
        r.scale.set(pulse, pulse, 1);
      });
    },
  };
}
