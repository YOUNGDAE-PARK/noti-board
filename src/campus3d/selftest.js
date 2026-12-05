import * as THREE from 'three';
import { MAIN_POS, STUDENT_SPAWN } from './data/campusData.js';
import { GAMEPLAY_STORAGE_KEY } from './gameplay/data.js';

export function runCampusSelftest({ physics, transitions, gameplay, playerPos }) {
  if (new URLSearchParams(window.location.search).get('selftest') !== '1') {
    return;
  }

  const checks = [];
  const check = (name, ok, detail = '') => checks.push({ name, ok: Boolean(ok), detail });

  // 1) 정문 스폰 지면 높이 ≈ 0
  const gSpawn = physics.groundAt(STUDENT_SPAWN.x, STUDENT_SPAWN.z);
  check('spawn-ground', gSpawn !== null && Math.abs(gSpawn) < 0.25, `y=${gSpawn?.toFixed(3)}`);

  // 2) 오르막길 중간 및 상단
  const gMid = physics.groundAt(-28, 16);
  const gTop = physics.groundAt(-28, -3);
  check(
    'uphill-ramp',
    gMid !== null && gMid > 3.2 && gMid < 4.0 && gTop !== null && gTop > 6.8 && gTop < 7.3,
    `mid=${gMid?.toFixed(2)}, top=${gTop?.toFixed(2)}`
  );

  // 3) 건물 벽 충돌 차단 + 중앙도로 개방 확인
  const bMain = physics.blocked(MAIN_POS.x + 9, MAIN_POS.z - 1, 9.0);
  const bMainRoadClear = physics.blocked(-48, -3.5, 7.1);
  const bItc = physics.blocked(-14.5, -19.5, 7.0);
  const bGym = physics.blocked(2, 28, 0.05);
  const bFieldTop = physics.blocked(2, 15, 5.15);
  check(
    'colliders',
    bMain === true && bMainRoadClear === false && bItc === true && bGym === true && bFieldTop === false,
    `main=${bMain}, roadClear=${!bMainRoadClear}, itc=${bItc}, gym=${bGym}, fieldTop=${bFieldTop}`
  );

  // 4) 상단 대지 남측 절벽 추락 방지
  const cliffProbe = new THREE.Vector3(-35, 7.0, -1.35);
  for (let i = 0; i < 8; i++) physics.tryMove(cliffProbe, 0, 0.15);
  check(
    'cliff-guard',
    cliffProbe.y >= 6.9 && cliffProbe.z <= -1.15,
    `pos=(${cliffProbe.x.toFixed(2)}, ${cliffProbe.y.toFixed(2)}, ${cliffProbe.z.toFixed(2)})`
  );

  // 5) 운동장 -> 북측 스탠드 계단 5단 -> 상단 대지 연속 등반
  const stairProbe = new THREE.Vector3(2, physics.groundAt(2, 2.2) ?? 5.13, 2.2);
  for (let i = 0; i < 45; i++) physics.tryMove(stairProbe, 0, -0.12);
  check(
    'bleacher-stairs-5',
    stairProbe.y >= 6.95 && stairProbe.z <= -2.0,
    `endY=${stairProbe.y.toFixed(2)}, endZ=${stairProbe.z.toFixed(2)}`
  );

  // 6) 상단 대지 -> 본관 45도 대계단 10단 -> 안마당 테라스 연속 등반
  const grandProbe = new THREE.Vector3(MAIN_POS.x + 15.8, 7.0, MAIN_POS.z + 15.8);
  for (let i = 0; i < 60; i++) physics.tryMove(grandProbe, -0.1, -0.1);
  check('main-grand-stairs-10', grandProbe.y >= 9.0, `endY=${grandProbe.y.toFixed(2)}`);

  // 7) 6개 건물 실내 진입 & 스폰 바닥/비충돌 확인
  const indoorIds = ['main', 'itcenter', 'gym', 'woojung', 'hakbong', 'smartfarm'];
  const indoorDetails = [];
  let allInteriorsOk = true;
  for (const id of indoorIds) {
    transitions.enterBuilding(id, 'lobby1F', { instant: true });
    const gy = physics.groundAt(playerPos.x, playerPos.z, playerPos.y);
    const blk = physics.blocked(playerPos.x, playerPos.z, playerPos.y);
    if (gy === null || blk) allInteriorsOk = false;
    indoorDetails.push(`${id}:${gy !== null ? gy.toFixed(1) : 'null'}/${blk}`);
  }
  check('interiors-all-6', allInteriorsOk, indoorDetails.join(', '));

  // 8) 본관 실내 외벽 충돌 & 열린 복도 이동 + 점프 물리 검증
  transitions.enterBuilding('main', 'lobby1F', { instant: true });
  const wallBlocked = physics.blocked(22.0, 0, 0.5);
  const hallOpen = physics.blocked(0, 0, 0.5);
  check('indoor-wall-block', wallBlocked === true && hallOpen === false, `wall=${wallBlocked}, hall=${hallOpen}`);

  const startJumpY = playerPos.y;
  physics.triggerJump(true);
  let maxJumpY = startJumpY;
  for (let i = 0; i < 60; i++) {
    physics.stepVerticalPhysics(0.02);
    if (playerPos.y > maxJumpY) maxJumpY = playerPos.y;
  }
  check(
    'jump-physics',
    maxJumpY > startJumpY + 0.8 && physics.getIsGrounded() === true,
    `peak=${maxJumpY.toFixed(2)}, grounded=${physics.getIsGrounded()}`
  );

  // 9) 게이미피케이션 시스템 검증 (기존 저장 상태 보존)
  const prevSaveRaw = localStorage.getItem(GAMEPLAY_STORAGE_KEY);
  const stBefore = gameplay.getState();
  const coinsBefore = stBefore.coins;
  const collected = gameplay.onCoinCollected(10, 15, 1.5, 4);
  const stAfter = gameplay.getState();
  check(
    'gamification-core',
    collected >= 15 && stAfter.coins === coinsBefore + collected && gameplay.getMagnetRadius() >= 1.6,
    `coins=${stAfter.coins}, lv=${stAfter.level}, xp=${stAfter.xp}, magnet=${gameplay.getMagnetRadius().toFixed(1)}`
  );
  if (prevSaveRaw === null) localStorage.removeItem(GAMEPLAY_STORAGE_KEY);
  else localStorage.setItem(GAMEPLAY_STORAGE_KEY, prevSaveRaw);

  transitions.exitBuilding({ skipCameraSnap: true });
  transitions.exitCharMode({ skipFocus: true });

  const allPassed = checks.every((c) => c.ok);
  window.__selftest = { allPassed, checks };
  document.title = `${allPassed ? '[SELFTEST PASS]' : '[SELFTEST FAIL]'} 디미고 3D 캠퍼스`;
  console.log('[Campus3D Selftest]', JSON.stringify(window.__selftest));
}
