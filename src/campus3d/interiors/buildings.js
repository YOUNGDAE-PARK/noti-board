import * as THREE from 'three';
import {
  createFloorTileTexture,
  createWoodCourtTexture,
  createZoneContext,
} from './zoneBuilder.js';

function buildMainInterior() {
  const ctx = createZoneContext('main', '본관동');
  const tileHall = new THREE.MeshStandardMaterial({
    map: createFloorTileTexture('#8ea0b5', '#5b6e84', 14),
    roughness: 0.72,
  });
  const tileCafe = new THREE.MeshStandardMaterial({
    map: createFloorTileTexture('#c9a273', '#967149', 12),
    roughness: 0.7,
  });
  const woodFloor = new THREE.MeshStandardMaterial({
    map: createFloorTileTexture('#b8895a', '#855e38', 14),
    roughness: 0.74,
  });
  const roofTurf = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.88 });

  ctx.addStandardFloorShell({
    floorDefs: [
      { key: 'B1', label: 'B1F 급식실·휴게실', y: -5.2, mat: tileCafe },
      { key: '1F', label: '1F 중앙홀·디미온 도서관·교무실', y: 0.0, mat: tileHall },
      { key: '2F', label: '2F NCS정보보호·회계실습실·2학년', y: 5.2, mat: woodFloor },
      { key: '3F', label: '3F 1-1반·창업동아리·교복실', y: 10.4, mat: tileHall },
      { key: 'RF', label: '옥상 골프연습장 & 스카이 점프맵', y: 15.6, mat: roofTurf, wallH: 1.3 },
    ],
    slabX: 2.5,
    slabW: 39.0,
    slabD: 26.0,
    westX: -17.0,
    eastX: 22.0,
    northZ: -13.0,
    southZ: 13.0,
    elevatorX: -13.5,
    elevatorZ: -12.6,
    spawnX: -13.5,
    spawnZ: 0.5,
  });

  ctx.spawns.lobby1F = { x: 0, y: 0, z: 9.2, yaw: Math.PI };

  // [B1F: 급식실 & 휴게실]
  ctx.addWallWithDoor('z', -3.0, -16.8, 21.8, -5.2, 5.0, 0.0, '🍱 학생 급식실 · 조리배식대', '#f59e0b');
  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(14.0, 1.05, 1.4),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5, roughness: 0.3 })
  );
  counter.position.set(4.0, -5.2 + 0.52, -9.2);
  ctx.group.add(counter);
  ctx.addCol(counter, false);

  ctx.interactables.push({
    id: 'quest-cafeteria-meal',
    type: 'questAction',
    questStep: 'meal',
    prompt: '🍱 오늘의 디미고 급식 받기 (일과 미션 · 스피드 버프)',
    pos: new THREE.Vector3(4.0, -4.1, -8.0),
    radius: 2.6,
  });

  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const tbl = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.76, 1.2),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
      );
      tbl.position.set(-4.0 + c * 6.5, -5.2 + 0.38, 3.2 + r * 4.8);
      ctx.group.add(tbl);
      ctx.addWalk(tbl);
    }
  }
  ctx.interactables.push({
    id: 'sit-cafeteria',
    type: 'sitSpot',
    prompt: '🪑 급식실 식탁 의자에 앉기 / 일어서기',
    pos: new THREE.Vector3(2.5, -4.6, 4.1),
    sitPos: new THREE.Vector3(2.5, -5.2, 4.2),
    sitYaw: Math.PI,
    radius: 2.0,
  });

  // [1F: 중앙홀 · 디미온 도서관 · 제1교무실/교장실 · 보건실]
  ctx.addPortalExit(0, 0.01, 11.2, 'lobby1F', '🚪 본관 정문 밖(안마당)으로 나가기');

  const mediaWall = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 2.6, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.75 })
  );
  mediaWall.position.set(0, 1.8, -2.6);
  const goldPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 2.2, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.22 })
  );
  goldPlaque.position.set(-6.5, 1.7, -2.6);
  ctx.group.add(mediaWall, goldPlaque);

  ctx.addWallWithDoor('x', 6.5, -12.8, 12.8, 0, 5.0, 1.5, '📚 도서관 디미온 (DIMION)', '#34d399');
  for (let s = 0; s < 4; s++) {
    const shelf = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 2.5, 7.5),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 })
    );
    shelf.position.set(10.5 + s * 3.0, 1.25, -5.5);
    ctx.group.add(shelf);
    ctx.addCol(shelf, false);
  }
  ctx.addDeskCluster(14.5, 0, 6.2, 2, 2, false);
  ctx.addNPC(
    { name: '도서부 2학년 선배', badgeText: '📚 OT 퀴즈', preset: 'senior', grade: 2 },
    11.5,
    0,
    2.2,
    -Math.PI / 2,
    {
      id: 'npc-dimion-quiz',
      type: 'npcQuiz',
      npcName: '도서부 2학년 선배 (디미온)',
      greeting:
        '2025년 9월에 새로 개관한 우리 학교 자랑 도서관 [디미온]에 온 걸 환영해! 신입생 OT 퀴즈 하나 풀어볼래?',
      questStep: 'nightStudy',
      prompt: '💬 도서부 선배와 대화 & OT 퀴즈 풀기',
    }
  );

  ctx.addWallWithDoor('z', -3.0, -16.8, 6.5, 0, 5.0, -4.0, '🏫 제1교무실 · 교장실 · 보건실', '#fbbf24');
  ctx.addDeskCluster(-3.5, 0, -8.5, 2, 3, true);
  ctx.addNPC(
    { name: '1학년 부장 선생님', badgeText: '❗ 신입생 안내', preset: 'teacher', grade: 4 },
    -4.0,
    0,
    -5.6,
    0,
    {
      id: 'npc-teacher-main',
      type: 'npcQuiz',
      npcName: '1학년 부장 선생님',
      greeting: '반갑다 신입생! 평일 등교 기준 시각은 08:50이란다. 먼저 3층 1-1반 교실로 올라가 출석체크를 해 보렴!',
      prompt: '💬 1학년 부장 선생님께 학교생활 안내 & 퀴즈 듣기',
    }
  );

  // [2F: NCS정보보호관리실습실 · 회계실습실 · Wee클래스]
  ctx.addWallWithDoor('x', 5.0, -12.8, 12.8, 5.2, 5.0, 0.0, '🔐 NCS정보보호관리실습실', '#a78bfa');
  ctx.addDeskCluster(13.5, 5.2, -1.5, 3, 3, true);

  const serverRack = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 2.6, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x1d4ed8, emissiveIntensity: 0.45 })
  );
  serverRack.position.set(18.5, 5.2 + 1.3, -10.8);
  ctx.group.add(serverRack);
  ctx.addCol(serverRack, false);

  ctx.interactables.push({
    id: 'minigame-coding-lab',
    type: 'minigameCoding',
    questStep: 'coding',
    prompt: '💻 보안 실습 터미널: 코딩·해킹 디펜스 시작!',
    pos: new THREE.Vector3(11.4, 6.2, -1.5),
    radius: 2.5,
  });

  ctx.addNPC(
    { name: '해킹방어과 3학년 선배', badgeText: '💻 전공 멘토', preset: 'senior', grade: 3 },
    8.5,
    5.2,
    4.5,
    -Math.PI * 0.4,
    {
      id: 'npc-hacker-senior',
      type: 'npcQuiz',
      npcName: '해킹방어과 3학년 선배',
      greeting: '여긴 2층 정보보호 실습실이야! 옆에 있는 실습 PC에서 타이밍 코딩 미션을 깨면 디미코인을 받을 수 있어.',
      prompt: '💬 해킹방어과 선배에게 전공 팁 & 퀴즈 듣기',
    }
  );

  ctx.addWallWithDoor('z', -3.5, -16.8, 5.0, 5.2, 5.0, -5.5, '💛 Wee 클래스 · 2학년 교실', '#60a5fa');
  ctx.addDeskCluster(-5.5, 5.2, -8.5, 2, 3, false);

  // [3F: 1-1반 신입생 홈룸 · 교복실(꾸미기 상점)]
  ctx.addWallWithDoor('x', 4.5, -12.8, 12.8, 10.4, 5.0, -2.0, '🎒 1학년 1반 교실 (출석 미션)', '#ec4899');
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.8, 6.4),
    new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.75 })
  );
  board.position.set(21.6, 10.4 + 2.1, -2.0);
  const podium = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 1.05, 1.5),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 })
  );
  podium.position.set(19.6, 10.4 + 0.52, -2.0);
  ctx.group.add(board, podium);
  ctx.addCol(podium, false);
  ctx.addDeskCluster(13.2, 10.4, -2.0, 3, 3, false);

  ctx.interactables.push({
    id: 'quest-homeroom-checkin',
    type: 'questAction',
    questStep: 'checkin',
    sitPos: new THREE.Vector3(11.1, 10.4, -1.38),
    sitYaw: Math.PI / 2,
    prompt: '✍️ 08:50 1-1반 내 자리 출석체크 & 착석하기',
    pos: new THREE.Vector3(11.1, 11.2, -1.5),
    radius: 2.5,
  });

  ctx.addWallWithDoor('z', 4.5, -16.8, 4.5, 10.4, 5.0, -5.0, '👔 교복실 · 아바타 꾸미기 옷장', '#f472b6');
  ctx.interactables.push({
    id: 'shop-uniform-room',
    type: 'openShop',
    prompt: '🎒 교복실 아바타 꾸미기 옷장 열기 (넥타이·머리띠·헤드셋)',
    pos: new THREE.Vector3(-5.0, 11.4, 8.8),
    radius: 2.6,
  });

  // [RF 옥상: 골프연습장 + 스카이 점프맵(Obby)]
  const golfCage = new THREE.Mesh(
    new THREE.BoxGeometry(12.0, 4.2, 8.0),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, wireframe: true, transparent: true, opacity: 0.65 })
  );
  golfCage.position.set(-4.0, 15.6 + 2.1, -6.5);
  ctx.group.add(golfCage);

  ctx.addJumpPad(4.5, 15.6, 6.5, 10.8);
  ctx.addObbyPlatform(8.5, 17.6, 6.5, 2.6, 2.6, 0x38bdf8);
  ctx.addObbyPlatform(12.2, 18.6, 4.2, 2.4, 2.4, 0xa855f7);
  ctx.addObbyPlatform(15.5, 19.6, 0.0, 2.6, 2.6, 0xf472b6, { axis: 'z', amp: 2.6, speed: 1.7 });
  ctx.addObbyPlatform(15.5, 20.6, -5.8, 2.4, 2.4, 0x34d399);
  ctx.addObbyPlatform(11.2, 21.5, -8.5, 3.4, 3.4, 0xfbbf24);
  ctx.addTrophyInteractable('trophy-main-roof', '본관 옥상 스카이 마스터 트로피', 11.2, 21.5, -8.5, 80);

  return ctx.finalize();
}

function buildITCenterInterior() {
  const ctx = createZoneContext('itcenter', '정보기술문화센터');
  const hallMat = new THREE.MeshStandardMaterial({
    map: createFloorTileTexture('#7e9ab8', '#526c87', 14),
    roughness: 0.7,
  });
  const studyMat = new THREE.MeshStandardMaterial({
    map: createFloorTileTexture('#a67c52', '#755333', 14),
    roughness: 0.78,
  });
  const audFloorMat = new THREE.MeshStandardMaterial({ color: 0x4a2538, roughness: 0.85 });

  ctx.addStandardFloorShell({
    floorDefs: [
      { key: '1F', label: '1F 매점 · 휴머노이드실 · 시청각실', y: 0.0, mat: hallMat },
      { key: '2F', label: '2F 3학년 교실 · 음악실 · 방송제작실', y: 5.2, mat: hallMat },
      { key: '3F', label: '3F 대형 열람실 · 애니메이션/DB실', y: 10.4, mat: studyMat },
      { key: '4F', label: '4~5F 대강당 & 조명 트러스 점프맵', y: 15.6, mat: audFloorMat, wallH: 8.8 },
    ],
    slabX: 2.5,
    slabW: 39.0,
    slabD: 26.0,
    westX: -17.0,
    eastX: 22.0,
    northZ: -13.0,
    southZ: 13.0,
    elevatorX: -13.5,
    elevatorZ: -12.6,
    spawnX: -13.5,
    spawnZ: 0.5,
  });

  ctx.spawns.lobby1F = { x: 0, y: 0, z: 9.2, yaw: Math.PI };
  ctx.addPortalExit(0, 0.01, 11.2, 'lobby1F', '🚪 정보기술문화센터 밖으로 나가기');

  // [1F: 디미고 매점 & 휴머노이드실]
  ctx.addWallWithDoor('x', 6.0, -12.8, 12.8, 0, 5.0, 4.5, '🥐 디미고 매점 (12:50 / 18:30 오픈)', '#f472b6');
  const snackCounter = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.1, 7.5),
    new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.45 })
  );
  snackCounter.position.set(16.5, 0.55, 5.5);
  ctx.group.add(snackCounter);
  ctx.addCol(snackCounter, false);

  ctx.interactables.push({
    id: 'shop-canteen',
    type: 'openShop',
    questStep: 'canteen',
    prompt: '🍫 디미고 매점 열기 (초코우유 버프 · 꾸미기 아이템 구매)',
    pos: new THREE.Vector3(14.5, 1.1, 5.5),
    radius: 2.7,
  });

  ctx.addWallWithDoor('z', -1.5, 6.0, 21.8, 0, 5.0, 12.0, '🤖 휴머노이드 로봇 연구실', '#38bdf8');
  ctx.addNPC(
    { name: '디미봇 MK-II', badgeText: '🤖 휴머노이드', preset: 'robot' },
    14.0,
    0,
    -7.2,
    0,
    {
      id: 'npc-humanoid-bot',
      type: 'npcQuiz',
      npcName: '디미봇 MK-II (휴머노이드실)',
      greeting: '삐빅! 안녕하세요 신입생님! 한국디지털미디어고등학교 IT 교육 프로그램 데이터 퀴즈를 시작할까요?',
      prompt: '🤖 휴머노이드 로봇과 인사 & IT 퀴즈 풀기',
    }
  );

  // [2F: 음악실 & 방송콘텐츠실습실 & 3학년 교실]
  ctx.addWallWithDoor('x', 6.5, -12.8, 12.8, 5.2, 5.0, 0.0, '🎹 음악실 · 방송콘텐츠실습실', '#fbbf24');
  const pianoBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.95, 1.8),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.2, metalness: 0.3 })
  );
  pianoBody.position.set(15.5, 5.2 + 0.48, 4.5);
  ctx.group.add(pianoBody);
  ctx.addCol(pianoBody, false);

  ctx.interactables.push({
    id: 'play-piano',
    type: 'flavorToast',
    toastMessage: '🎹 맑은 그랜드 피아노 선율이 정보기술문화센터 2층 복도에 울려 퍼집니다! (+15 디미코인)',
    rewardOnceId: 'piano-bonus',
    rewardCoins: 15,
    prompt: '🎹 음악실 그랜드 피아노 연주하기',
    pos: new THREE.Vector3(14.0, 6.2, 4.5),
    radius: 2.4,
  });

  const greenScreen = new THREE.Mesh(
    new THREE.BoxGeometry(6.5, 3.4, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.35 })
  );
  greenScreen.position.set(-4.0, 5.2 + 1.7, -12.4);
  ctx.group.add(greenScreen);
  ctx.addDeskCluster(-4.0, 5.2, 4.0, 2, 3, false);

  // [3F: 대형 열람실]
  ctx.addWallWithDoor('x', 2.0, -12.8, 12.8, 10.4, 5.0, 0.0, '📖 3층 대형 열람실 (야자 집중구역)', '#34d399');
  ctx.addDeskCluster(12.5, 10.4, -4.0, 2, 4, false);
  ctx.addDeskCluster(12.5, 10.4, 4.5, 2, 4, false);

  ctx.interactables.push({
    id: 'quest-studyhall-yaja',
    type: 'questAction',
    questStep: 'nightStudy',
    sitPos: new THREE.Vector3(9.35, 10.4, 4.08),
    sitYaw: Math.PI,
    prompt: '📖 열람실 내 좌석에서 야간자기주도학습 집중하기 (일과 미션)',
    pos: new THREE.Vector3(9.35, 11.3, 4.2),
    radius: 2.5,
  });

  // [4~5F: 복층 대강당 + 점프맵]
  const stage = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 1.0, 18.0),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.55 })
  );
  stage.position.set(17.5, 15.6 + 0.5, 0);
  const curtainBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 6.5, 17.6),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85 })
  );
  curtainBack.position.set(21.4, 15.6 + 4.2, 0);
  ctx.group.add(stage, curtainBack);
  ctx.addWalk(stage);

  for (let s = 0; s < 3; s++) {
    const st = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.34 * (s + 1), 4.0),
      new THREE.MeshStandardMaterial({ color: 0x92400e })
    );
    st.position.set(12.4 + s * 0.6, 15.6 + 0.17 * (s + 1), 0);
    ctx.group.add(st);
    ctx.addWalk(st);
  }

  for (let r = 0; r < 4; r++) {
    const row = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.55, 14.0),
      new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.75 })
    );
    row.position.set(-1.5 + r * 2.8, 15.6 + 0.28, 0);
    ctx.group.add(row);
    ctx.addWalk(row);
  }

  const balcony5F = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 0.4, 12.0),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 })
  );
  balcony5F.position.set(-8.5, 19.8, -5.5);
  ctx.group.add(balcony5F);
  ctx.addWalk(balcony5F);

  ctx.addJumpPad(15.5, 16.6, 7.2, 11.4);
  ctx.addObbyPlatform(10.5, 18.8, 7.2, 2.8, 2.6, 0x38bdf8);
  ctx.addObbyPlatform(5.0, 19.4, 6.0, 2.6, 2.6, 0xf472b6, { axis: 'z', amp: 2.8, speed: 1.8 });
  ctx.addObbyPlatform(-0.5, 19.8, 1.5, 2.6, 2.6, 0xa855f7);
  ctx.addObbyPlatform(-4.2, 20.0, -3.5, 2.6, 2.6, 0x22c55e);
  ctx.addTrophyInteractable('trophy-itc-auditorium', '대강당 5층 발코니 스타 트로피', -8.5, 20.0, -5.5, 80);

  return ctx.finalize();
}

function buildGymInterior() {
  const ctx = createZoneContext('gym', '지하 1층 실내체육관');
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
  ctx.floors.push({ key: 'B1', label: '지하 1층 종합체육관·피트니스·파쿠르', y: 0.0, spawn: [0, 0, 13.5] });

  ctx.addSlab(0, 0, 0, 52.0, 34.0, floorMat);
  ctx.addSolidWall(-26.0, -17.0, 26.0, -17.0, 0, 8.5);
  ctx.addSolidWall(-26.0, 17.0, 26.0, 17.0, 0, 8.5);
  ctx.addSolidWall(-26.0, -17.0, -26.0, 17.0, 0, 8.5);
  ctx.addSolidWall(26.0, -17.0, 26.0, 17.0, 0, 8.5);

  ctx.spawns.southDoor = { x: 0, y: 0, z: 13.2, yaw: Math.PI };
  ctx.spawns.northStairDoor = { x: -8.0, y: 0, z: -13.2, yaw: 0 };
  ctx.spawns.lobby1F = ctx.spawns.southDoor;

  ctx.addPortalExit(0, 0.01, 15.2, 'southDoor', '🚪 주차장 전면 출구로 나가기');
  ctx.addPortalExit(-8.0, 0.01, -15.2, 'northStairDoor', '🚪 운동장 스탠드 계단실로 올라가기');

  const courtPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(24.0, 15.0),
    new THREE.MeshStandardMaterial({ map: createWoodCourtTexture(), roughness: 0.45 })
  );
  courtPlane.rotation.x = -Math.PI / 2;
  courtPlane.position.set(0, 0.02, 0);
  ctx.group.add(courtPlane);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.16, 3.6, 12),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5 })
  );
  pole.position.set(11.6, 1.8, 0);
  const backboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 1.25, 1.85),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
  );
  backboard.position.set(11.1, 3.35, 0);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.03, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0xea580c, emissive: 0xc2410c, emissiveIntensity: 0.4 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(10.72, 3.05, 0);
  ctx.group.add(pole, backboard, rim);

  const basketball = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 14),
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.6 })
  );
  basketball.position.set(6.2, 0.16, 0);
  ctx.group.add(basketball);

  ctx.interactables.push({
    id: 'minigame-basketball',
    type: 'minigameBasketball',
    questStep: 'activity',
    ballMesh: basketball,
    startBallPos: new THREE.Vector3(6.2, 1.35, 0),
    hoopPos: new THREE.Vector3(10.72, 3.05, 0),
    prompt: '🏀 자유투 농구 슈팅 챌린지 도전! (방과후 체육 미션)',
    pos: new THREE.Vector3(6.2, 1.1, 0),
    radius: 2.8,
  });

  const pingpong = new THREE.Mesh(
    new THREE.BoxGeometry(2.7, 0.76, 1.52),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 })
  );
  pingpong.position.set(18.5, 0.38, -7.5);
  const billiard = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.8, 1.55),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 })
  );
  billiard.position.set(18.5, 0.4, -2.0);
  const treadmill = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.25, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 })
  );
  treadmill.position.set(19.0, 0.13, 6.5);
  ctx.group.add(pingpong, billiard, treadmill);
  ctx.addWalk(pingpong);
  ctx.addWalk(billiard);
  ctx.addWalk(treadmill);

  ctx.interactables.push({
    id: 'gym-treadmill-boost',
    type: 'flavorToast',
    toastMessage: '🏃 헬스장 러닝머신 워밍업 완료! 60초간 이동·점프 속도가 향상됩니다!',
    grantSpeedBuff: 60,
    prompt: '🏃 헬스장 러닝머신 워밍업 (스피드 업 버프)',
    pos: new THREE.Vector3(19.0, 1.0, 6.5),
    radius: 2.2,
  });

  ctx.checkpoints.push({ x: -18.5, y: 0, z: 12.0, r: 2.5, spawn: [-18.5, 0.05, 12.5] });

  const foamMat = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 0.16, 20.0),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.35 })
  );
  foamMat.position.set(-19.5, 0.08, -0.5);
  ctx.group.add(foamMat);
  ctx.hazardBoxes.push(
    new THREE.Box3(new THREE.Vector3(-23.6, -0.2, -10.5), new THREE.Vector3(-15.4, 0.3, 9.5))
  );

  ctx.addObbyPlatform(-19.5, 0.85, 10.6, 3.2, 2.2, 0x22c55e);
  ctx.addObbyPlatform(-21.2, 1.45, 7.2, 2.2, 2.2, 0x38bdf8);
  ctx.addObbyPlatform(-17.8, 2.05, 3.8, 2.2, 2.2, 0xf472b6);
  ctx.addObbyPlatform(-19.5, 2.65, 0.0, 2.4, 2.4, 0xa855f7, { axis: 'x', amp: 2.1, speed: 2.0 });
  ctx.addObbyPlatform(-19.5, 3.25, -4.2, 2.2, 2.2, 0xfbbf24);
  ctx.addJumpPad(-19.5, 3.25, -4.2, 10.6);
  ctx.addObbyPlatform(-19.5, 5.2, -9.8, 4.2, 3.6, 0x10b981);
  ctx.addTrophyInteractable('trophy-gym-obby', '실내체육관 파쿠르 챔피언 트로피', -19.5, 5.2, -9.8, 70);

  return ctx.finalize();
}

function buildWoojungInterior() {
  const ctx = createZoneContext('woojung', '우정학사 (여학생 생활관)');
  const warmFloor = new THREE.MeshStandardMaterial({
    map: createFloorTileTexture('#c295a6', '#8f6576', 10),
    roughness: 0.74,
  });
  const roomWood = new THREE.MeshStandardMaterial({
    map: createFloorTileTexture('#bc8e60', '#8a6038', 10),
    roughness: 0.72,
  });

  ctx.addStandardFloorShell({
    floorDefs: [
      { key: '1F', label: '1F 사감실 로비 · 휴게라운지', y: 0.0, mat: warmFloor, floorSpawn: [-10, 0, 5] },
      { key: '2F', label: '2F 여학생 6인실 숙실 A·B', y: 5.2, mat: roomWood, floorSpawn: [-13.5, 5.2, 0.5] },
    ],
    slabX: -2.5,
    slabW: 29.0,
    slabD: 22.0,
    westX: -17.0,
    eastX: 12.0,
    northZ: -11.0,
    southZ: 11.0,
    elevatorX: -13.5,
    elevatorZ: -10.6,
    spawnX: -12.5,
    spawnZ: 0.5,
  });

  ctx.spawns.lobby1F = { x: -2.0, y: 0, z: 7.8, yaw: Math.PI };
  ctx.addPortalExit(-2.0, 0.01, 9.4, 'lobby1F', '🚪 우정학사 밖으로 나가기');

  ctx.addNPC(
    { name: '우정학사 생활관 선생님', badgeText: '🌙 점호 안내', preset: 'dormTeacher', grade: 3 },
    0.0,
    0,
    -3.5,
    0,
    {
      id: 'npc-woojung-teacher',
      type: 'npcQuiz',
      npcName: '우정학사 생활관 선생님',
      greeting:
        '오늘 하루도 수고 많았어요! 2층 201호 숙실 침대에서 점호 및 취침을 하면 오늘의 디미고 하루 일과가 완주됩니다!',
      prompt: '💬 생활관 사감 선생님과 대화 & 기숙사 퀴즈 풀기',
    }
  );

  ctx.addWallWithDoor('x', -3.0, -10.8, 10.8, 5.2, 5.0, 0.0, '🛏️ 201호 여학생 6인실 숙실', '#ec4899');
  const bunkWood = new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.65 });
  const mattressMat = new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.8 });

  [-6.5, 0.0, 6.5].forEach((bz) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.0, 1.25), bunkWood);
    frame.position.set(8.8, 5.2 + 1.0, bz);
    const bedLow = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.22, 1.15), mattressMat);
    bedLow.position.set(8.8, 5.2 + 0.48, bz);
    const bedHigh = bedLow.clone();
    bedHigh.position.y = 5.2 + 1.62;
    ctx.group.add(frame, bedLow, bedHigh);
    ctx.addCol(frame, false);
  });

  ctx.addDeskCluster(2.2, 5.2, -5.0, 1, 3, false);

  ctx.interactables.push({
    id: 'quest-dorm-sleep',
    type: 'questAction',
    questStep: 'dormSleep',
    sitPos: new THREE.Vector3(7.35, 5.2, 0.0),
    sitYaw: -Math.PI / 2,
    prompt: '🌙 22:50 내 침대에서 점호·취침하기 (하루 일과 최종 완주!)',
    pos: new THREE.Vector3(7.2, 6.1, 0.0),
    radius: 2.6,
  });

  return ctx.finalize();
}

function buildHakbongInterior() {
  const ctx = createZoneContext('hakbong', '학봉관 (남학생 생활관 · 오픈하우스)');
  const floorMat1 = new THREE.MeshStandardMaterial({
    map: createFloorTileTexture('#8a98a8', '#5b6878', 10),
    roughness: 0.75,
  });
  const floorMat2 = new THREE.MeshStandardMaterial({
    map: createFloorTileTexture('#a87e54', '#755333', 10),
    roughness: 0.75,
  });

  ctx.addStandardFloorShell({
    floorDefs: [
      { key: '1F', label: '1F 오픈하우스 로비 · 미술실', y: 0.0, mat: floorMat1, floorSpawn: [-10, 0, 5] },
      { key: '2F', label: '2F 6인실 숙실 · 생활관 독서실', y: 5.2, mat: floorMat2, floorSpawn: [-13.5, 5.2, 0.5] },
    ],
    slabX: -2.5,
    slabW: 29.0,
    slabD: 22.0,
    westX: -17.0,
    eastX: 12.0,
    northZ: -11.0,
    southZ: 11.0,
    elevatorX: -13.5,
    elevatorZ: -10.6,
    spawnX: -12.5,
    spawnZ: 0.5,
  });

  ctx.spawns.lobby1F = { x: -2.0, y: 0, z: 7.8, yaw: Math.PI };
  ctx.addPortalExit(-2.0, 0.01, 9.4, 'lobby1F', '🚪 학봉관 밖(오르막길)으로 나가기');

  ctx.addWallWithDoor('x', 1.0, -10.8, 10.8, 0, 5.0, 0.0, '🎨 학봉관 미술실 전시존', '#f97316');
  [-4.5, 0, 4.5].forEach((ez, i) => {
    const canvasBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 1.35, 1.65),
      new THREE.MeshStandardMaterial({ color: [0x38bdf8, 0xf472b6, 0xfbbf24][i], roughness: 0.5 })
    );
    canvasBoard.position.set(7.5, 1.45, ez);
    ctx.group.add(canvasBoard);
  });

  ctx.interactables.push({
    id: 'hakbong-art-appreciate',
    type: 'flavorToast',
    toastMessage: '🎨 디지털콘텐츠과 학생들의 멋진 창작 일러스트 작품을 감상했습니다! (+20 디미코인)',
    rewardOnceId: 'hakbong-art',
    rewardCoins: 20,
    prompt: '🎨 미술실 창작 전시 작품 감상하기',
    pos: new THREE.Vector3(6.2, 1.2, 0),
    radius: 2.5,
  });

  ctx.addWallWithDoor('x', 0.0, -10.8, 10.8, 5.2, 5.0, -3.5, '📚 학봉관 독서실 · 6인실', '#60a5fa');
  ctx.addDeskCluster(6.5, 5.2, -4.0, 2, 3, false);

  return ctx.finalize();
}

function buildSmartFarmInterior() {
  const ctx = createZoneContext('smartfarm', '스마트팜 (첨단유리온실)');
  const floorMat = new THREE.MeshStandardMaterial({
    map: createFloorTileTexture('#7eb595', '#4c8062', 10),
    roughness: 0.72,
  });
  const glassWallMat = new THREE.MeshPhysicalMaterial({
    color: 0xdcfce7,
    transparent: true,
    opacity: 0.42,
    roughness: 0.15,
  });

  ctx.floors.push({ key: '1F', label: '1F 환경제어실 · 첨단 수경재배 1~3실', y: 0.0, spawn: [0, 0, 8.5] });
  ctx.spawns.lobby1F = { x: 0, y: 0, z: 8.2, yaw: Math.PI };

  ctx.addSlab(0, 0, 0, 24.0, 22.0, floorMat);
  ctx.addSolidWall(-12.0, -11.0, 12.0, -11.0, 0, 5.5, 0.25, glassWallMat);
  ctx.addSolidWall(-12.0, 11.0, 12.0, 11.0, 0, 5.5, 0.25, glassWallMat);
  ctx.addSolidWall(-12.0, -11.0, -12.0, 11.0, 0, 5.5, 0.25, glassWallMat);
  ctx.addSolidWall(12.0, -11.0, 12.0, 11.0, 0, 5.5, 0.25, glassWallMat);

  ctx.addPortalExit(0, 0.01, 9.6, 'lobby1F', '🚪 스마트팜 온실 밖으로 나가기');

  const bedMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 });
  const berryMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.3 });

  [-6.5, 0.0, 6.5].forEach((bx) => {
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 12.0), bedMat);
    table.position.set(bx, 0.45, -1.8);
    ctx.group.add(table);
    ctx.addCol(table, false);

    for (let pz = -6.8; pz <= 3.2; pz += 1.6) {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), leafMat);
      bush.position.set(bx, 1.15, pz);
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), berryMat);
      berry.position.set(bx + 0.28, 1.12, pz + 0.15);
      ctx.group.add(bush, berry);
    }
  });

  ctx.interactables.push({
    id: 'quest-smartfarm-harvest',
    type: 'questAction',
    questStep: 'activity',
    rewardOnceId: 'smartfarm-harvest',
    extraCoins: 40,
    prompt: '🍓 스마트팜 수경재배 딸기·방울토마토 수확하기 (+40 코인 · 활동 미션)',
    pos: new THREE.Vector3(0.0, 1.2, 4.8),
    radius: 2.7,
  });

  ctx.addNPC(
    { name: '스마트팜 동아리 선배', badgeText: '🌱 IoT 농업', preset: 'senior', grade: 2 },
    -4.0,
    0,
    6.2,
    Math.PI * 0.2,
    {
      id: 'npc-smartfarm',
      type: 'npcQuiz',
      npcName: '스마트팜 동아리 선배',
      greeting: '2018년에 준공된 첨단유리온실 스마트팜이야! IoT 센서로 온습도와 양액을 자동 제어하고 있어.',
      prompt: '💬 스마트팜 선배와 대화 & 학교 연혁 퀴즈 풀기',
    }
  );

  return ctx.finalize();
}

const BUILDERS = {
  main: buildMainInterior,
  itcenter: buildITCenterInterior,
  gym: buildGymInterior,
  woojung: buildWoojungInterior,
  hakbong: buildHakbongInterior,
  smartfarm: buildSmartFarmInterior,
};

export function createInteriorManager(scene) {
  const cache = new Map();

  function getOrBuild(buildingId) {
    if (!cache.has(buildingId)) {
      const builder = BUILDERS[buildingId];
      if (!builder) return null;
      const zone = builder();
      zone.group.visible = false;
      scene.add(zone.group);
      cache.set(buildingId, zone);
    }
    return cache.get(buildingId);
  }

  return {
    getOrBuild,
    cache,
  };
}
