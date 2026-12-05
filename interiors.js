import * as THREE from 'three';
import { createCampusNPC } from './student.js';

/**
 * 실내 호실 명패 / 네온 간판 캔버스 텍스처 생성
 */
function createSignTexture(text, bg = '#0f172a', fg = '#f8fafc', accent = '#38bdf8', width = 384, height = 96) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(4, 4, width - 8, height - 8, 16);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.font = `bold ${Math.floor(height * 0.40)}px Pretendard, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorTileTexture(base = '#8ea0b5', line = '#5b6e84', repeat = 12) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);
  // 은은한 2x2 타일 명암 교차로 바닥 질감과 이동감 확보
  ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
  ctx.fillRect(64, 0, 64, 64);
  ctx.fillRect(0, 64, 64, 64);
  ctx.strokeStyle = line;
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, 128, 128);
  ctx.beginPath();
  ctx.moveTo(64, 0); ctx.lineTo(64, 128);
  ctx.moveTo(0, 64); ctx.lineTo(128, 64);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

function createWoodCourtTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d99b52';
  ctx.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = (y / 16) % 2 === 0 ? 'rgba(180,115,45,0.22)' : 'rgba(255,235,200,0.14)';
    ctx.fillRect(0, y, 512, 14);
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.strokeRect(26, 20, 460, 216);
  ctx.beginPath();
  ctx.moveTo(256, 20); ctx.lineTo(256, 236);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 128, 38, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 로블록스 스타일 빛나는 바닥 포털 링 + 안내 표지 생성
 */
function createPortalVisual(label, colorHex = 0xec4899, subColor = '#fbcfe8') {
  const g = new THREE.Group();

  const ringMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 1.15,
    roughness: 0.2,
  });
  const torus = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.075, 10, 32), ringMat);
  torus.rotation.x = Math.PI / 2;
  torus.position.y = 0.08;

  const padMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
  });
  const pad = new THREE.Mesh(new THREE.CircleGeometry(1.0, 28), padMat);
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.04;

  // 은은하게 솟아오르는 빛 기둥 실린더
  const beamMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.13,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.02, 2.2, 24, 1, true), beamMat);
  beam.position.y = 1.12;

  const signTex = createSignTexture(label, 'rgba(15,23,42,0.92)', '#ffffff', subColor, 420, 88);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: signTex, transparent: true, depthTest: false })
  );
  sprite.scale.set(2.3, 0.48, 1);
  sprite.position.set(0, 2.45, 0);
  sprite.renderOrder = 14;

  g.add(torus, pad, beam, sprite);
  g.userData.animRing = torus;
  return g;
}

/**
 * 야외 캠퍼스 6대 건물 출입 포털 및 연결 보행로(학봉관 진입로 · 스마트팜 경사로) 설치
 */
export function setupOutdoorPortals(scene, addWalkable) {
  const portalGroup = new THREE.Group();
  portalGroup.name = 'OutdoorBuildingPortals';
  const animatedRings = [];
  const interactables = [];

  // 1) 오르막길(x=-28, z=14, y≈3.9) -> 학봉관 정문(x=-37, z=14) 연결 보도교 설치
  const hakbongBridge = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 0.35, 5.2),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 })
  );
  hakbongBridge.position.set(-33.5, 3.78, 14.0);
  hakbongBridge.receiveShadow = true;
  portalGroup.add(hakbongBridge);
  addWalkable(hakbongBridge);

  // 2) 상단 동측 도로(x=53, z=-3.5, y=7.0) -> 스마트팜 데크 북단(x=53, z=2.5, y=4.5) 연결 경사로 설치
  const sfRampLen = Math.hypot(6.0, 2.5);
  const sfRampAngle = Math.atan2(2.5, 6.0);
  const smartfarmRamp = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.32, sfRampLen),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 })
  );
  smartfarmRamp.position.set(53.0, 5.59, -0.5);
  smartfarmRamp.rotation.x = sfRampAngle; // 북(-Z, y=7.0) 높고 남(+Z, y=4.5) 낮음!
  smartfarmRamp.receiveShadow = true;
  portalGroup.add(smartfarmRamp);
  addWalkable(smartfarmRamp);

  const PORTAL_DEFS = [
    {
      id: 'enter-main',
      buildingId: 'main',
      spawnKey: 'lobby1F',
      label: '🏛️ 본관동 입장',
      prompt: '본관동 실내 입장하기 (B1~3F·옥상)',
      x: -39.2, y: 9.15, z: -26.7,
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
      x: -10.5, y: 7.10, z: -4.2,
      returnPos: [-10.5, 7.10, -3.2],
      returnYaw: 0,
      color: 0x38bdf8,
    },
    {
      id: 'enter-gym-south',
      buildingId: 'gym',
      spawnKey: 'southDoor',
      label: '🏀 실내체육관 입장 (주차장문)',
      prompt: '지하 1층 실내체육관 입장하기',
      x: 2.0, y: 0.06, z: 31.5,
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
      x: -8.0, y: 7.10, z: -2.7,
      returnPos: [-8.0, 7.10, -3.6],
      returnYaw: Math.PI,
      color: 0x22c55e,
    },
    {
      id: 'enter-woojung',
      buildingId: 'woojung',
      spawnKey: 'lobby1F',
      label: '🛏️ 우정학사 입장 (여 생활관)',
      prompt: '우정학사 실내 입장하기 (사감실·6인실)',
      x: 46.0, y: 7.02, z: -21.0,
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
      x: -36.5, y: 3.96, z: 14.0,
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
      x: 53.0, y: 4.52, z: 2.3,
      returnPos: [53.0, 4.72, 1.8],
      returnYaw: 0,
      color: 0x10b981,
    },
  ];

  const returnMap = {};

  PORTAL_DEFS.forEach((p) => {
    const vis = createPortalVisual(p.label, p.color);
    vis.position.set(p.x, p.y, p.z);
    portalGroup.add(vis);
    animatedRings.push(vis.userData.animRing);

    returnMap[`${p.buildingId}:${p.spawnKey}`] = {
      pos: p.returnPos,
      yaw: p.returnYaw,
    };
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

// ============================================================================
// 공통 풀스케일 실내 건축 헬퍼 (벽 · 열린 문틀 · 층간 계단 · 책상 · Obby 발판)
// ============================================================================
function createZoneContext(id, title) {
  const group = new THREE.Group();
  group.name = `Interior_${id}`;

  const walkables = [];
  const colliderMeshes = [];
  const colliderBoxes = [];
  const colliderCircles = [];
  const cameraBlockers = [];
  const interactables = [];
  const jumpPads = [];
  const movingPlatforms = [];
  const checkpoints = [];
  const hazardBoxes = [];
  const npcs = [];
  const animRings = [];
  const spawns = {};
  const floors = [];

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2dfd8, roughness: 0.90 });
  const baseboardMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 });
  const topTrimMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const woodDoorMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.68 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.36,
    roughness: 0.12,
  });

  // 방향별 음영 대비가 살아나는 실내 조명 (백화 방지)
  const hemi = new THREE.HemisphereLight(0xeef4ff, 0x475569, 0.58);
  group.add(hemi);
  const dir = new THREE.DirectionalLight(0xfff7ed, 0.85);
  dir.position.set(24, 34, 16);
  group.add(dir);
  const fill = new THREE.DirectionalLight(0xbfdbfe, 0.28);
  fill.position.set(-22, 18, -18);
  group.add(fill);

  function addWalk(m) {
    walkables.push(m);
    return m;
  }
  function addCol(m, blockCam = true) {
    colliderMeshes.push(m);
    if (blockCam) cameraBlockers.push(m);
    return m;
  }

  /**
   * 바닥 슬래브 생성
   */
  function addSlab(x, y, z, w, d, mat) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.30, d), mat);
    slab.position.set(x, y - 0.15, z);
    slab.receiveShadow = true;
    group.add(slab);
    addWalk(slab);
    cameraBlockers.push(slab);
    return slab;
  }

  /**
   * 외벽 또는 막힌 벽 생성
   */
  function addSolidWall(x1, z1, x2, z2, y, h = 5.0, thickness = 0.30, mat = wallMat) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(x2 - x1, z2 - z1);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(thickness, h, len), mat);
    wall.position.set(cx, y + h / 2, cz);
    wall.rotation.y = angle;
    wall.receiveShadow = true;
    group.add(wall);
    // 축 정렬 벽은 정확한 AABB 충돌체로 등록
    addCol(wall, true);

    if (mat === wallMat && h >= 2.0) {
      const baseboard = new THREE.Mesh(new THREE.BoxGeometry(thickness + 0.04, 0.42, len), baseboardMat);
      baseboard.position.set(cx, y + 0.21, cz);
      baseboard.rotation.y = angle;
      const topTrim = new THREE.Mesh(new THREE.BoxGeometry(thickness + 0.03, 0.16, len), topTrimMat);
      topTrim.position.set(cx, y + h - 0.08, cz);
      topTrim.rotation.y = angle;
      group.add(baseboard, topTrim);
    }
    return wall;
  }

  /**
   * 열린 출입문(폭 2.5m, 높이 2.7m) + 상부 인방벽 + 문틀 + 호실 명패가 달린 실내 칸막이 벽 생성
   */
  function addWallWithDoor(axis, fixedCoord, startC, endC, y, h, doorCenter, roomTitle, accent = '#38bdf8') {
    const doorW = 2.5;
    const doorH = 2.75;
    const minC = Math.min(startC, endC);
    const maxC = Math.max(startC, endC);
    const dLeft = doorCenter - doorW / 2;
    const dRight = doorCenter + doorW / 2;

    if (dLeft > minC + 0.15) {
      if (axis === 'z') addSolidWall(minC, fixedCoord, dLeft, fixedCoord, y, h, 0.26);
      else addSolidWall(fixedCoord, minC, fixedCoord, dLeft, y, h, 0.26);
    }
    if (maxC > dRight + 0.15) {
      if (axis === 'z') addSolidWall(dRight, fixedCoord, maxC, fixedCoord, y, h, 0.26);
      else addSolidWall(fixedCoord, dRight, fixedCoord, maxC, y, h, 0.26);
    }

    // 문 위쪽 상부 벽(인방)
    const lintelH = Math.max(0.3, h - doorH);
    const lintelGeo = axis === 'z'
      ? new THREE.BoxGeometry(doorW, lintelH, 0.26)
      : new THREE.BoxGeometry(0.26, lintelH, doorW);
    const lintel = new THREE.Mesh(lintelGeo, wallMat);
    lintel.position.set(
      axis === 'z' ? doorCenter : fixedCoord,
      y + doorH + lintelH / 2,
      axis === 'z' ? fixedCoord : doorCenter
    );
    group.add(lintel);
    cameraBlockers.push(lintel);

    // 우드 문틀 기둥 2개
    [-doorW / 2, doorW / 2].forEach((off) => {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.14, doorH, 0.32), woodDoorMat);
      if (axis === 'x') jamb.rotation.y = Math.PI / 2;
      jamb.position.set(
        axis === 'z' ? doorCenter + off : fixedCoord,
        y + doorH / 2,
        axis === 'z' ? fixedCoord : doorCenter + off
      );
      group.add(jamb);
    });

    // 문 상단 호실 간판 (양면에서 잘 보이게)
    if (roomTitle) {
      const sTex = createSignTexture(roomTitle, '#0f172a', '#ffffff', accent, 360, 84);
      const signPlate = new THREE.Mesh(
        new THREE.BoxGeometry(axis === 'z' ? 1.85 : 0.34, 0.42, axis === 'z' ? 0.34 : 1.85),
        new THREE.MeshBasicMaterial({ map: sTex })
      );
      signPlate.position.set(
        axis === 'z' ? doorCenter : fixedCoord,
        y + doorH + 0.32,
        axis === 'z' ? fixedCoord : doorCenter
      );
      group.add(signPlate);
    }
  }

  /**
   * 층간 유턴(Switchback) 계단실 생성: 서측 계단 코어(X: -22.6 ~ -17.0)에서 y0 -> y0 + 5.2 연결
   */
  function addSwitchbackStairFlight(y0) {
    const stairMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 });

    // 출발 남측 랜딩 (y0)
    const landLow = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 3.8), stairMat);
    landLow.position.set(-19.8, y0 - 0.14, 6.1);
    group.add(landLow);
    addWalk(landLow);

    // 1단 상승(남 z=+4.2 -> 북 z=-4.2, 바깥 레인 x=-21.2, y: y0 -> y0+2.6)
    const stepsHalf = 13;
    for (let i = 0; i < stepsHalf; i++) {
      const sy = y0 + (i + 1) * 0.20;
      const sz = 4.0 - i * 0.65;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.24, 0.76), stairMat);
      tread.position.set(-21.2, sy - 0.12, sz);
      group.add(tread);
      addWalk(tread);
    }

    // 북측 중간 랜딩 (y0 + 2.6)
    const landMid = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 3.8), stairMat);
    landMid.position.set(-19.8, y0 + 2.6 - 0.14, -6.2);
    group.add(landMid);
    addWalk(landMid);

    // 2단 상승(북 z=-4.2 -> 남 z=+4.2, 안쪽 레인 x=-18.4, y: y0+2.6 -> y0+5.2)
    for (let i = 0; i < stepsHalf; i++) {
      const sy = y0 + 2.6 + (i + 1) * 0.20;
      const sz = -4.0 + i * 0.65;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.24, 0.76), stairMat);
      tread.position.set(-18.4, sy - 0.12, sz);
      group.add(tread);
      addWalk(tread);
    }

    // 상단 연결 랜딩 (y0 + 5.2, 바로 옆 층 슬래브 x=-17.0과 매끄럽게 연결)
    const landHigh = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.28, 3.8), stairMat);
    landHigh.position.set(-18.4, y0 + 5.2 - 0.14, 6.1);
    group.add(landHigh);
    addWalk(landHigh);

    // 계단실 외곽 안전 벽 (추락 방지)
    addSolidWall(-22.65, -8.2, -22.65, 8.2, y0, 5.2, 0.25, railMat);
    addSolidWall(-22.65, -8.2, -17.0, -8.2, y0, 5.2, 0.25, railMat);
    addSolidWall(-22.65, 8.2, -17.0, 8.2, y0, 5.2, 0.25, railMat);
  }

  /**
   * 엘리베이터(E/V) 부스 & 층 이동 상호작용 패드
   */
  function addElevatorStop(x, y, z, currentFloorKey) {
    const evFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 3.1, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.3 })
    );
    evFrame.position.set(x, y + 1.55, z);
    const evDoor = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 2.6, 0.40),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.25 })
    );
    evDoor.position.set(x, y + 1.32, z);
    const evSign = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: createSignTexture(`🛗 E/V (${currentFloorKey})`, '#0f172a', '#38bdf8', '#38bdf8', 260, 72),
        transparent: true,
        depthTest: false,
      })
    );
    evSign.scale.set(1.4, 0.38, 1);
    evSign.position.set(x, y + 3.4, z + 0.3);
    group.add(evFrame, evDoor, evSign);

    interactables.push({
      id: `ev-${id}-${currentFloorKey}`,
      type: 'elevator',
      prompt: `엘리베이터 층 선택 (현재 ${currentFloorKey})`,
      pos: new THREE.Vector3(x, y + 1.1, z + 1.1),
      radius: 2.2,
      buildingId: id,
      currentFloorKey,
    });
  }

  function addPortalExit(x, y, z, spawnKey, label = '🚪 캠퍼스로 나가기') {
    const vis = createPortalVisual(label, 0xf59e0b, '#fde68a');
    vis.position.set(x, y, z);
    group.add(vis);
    animRings.push(vis.userData.animRing);
    interactables.push({
      id: `exit-${id}-${spawnKey}`,
      type: 'exitBuilding',
      prompt: '야외 캠퍼스로 나가기',
      pos: new THREE.Vector3(x, y + 1.0, z),
      radius: 2.2,
      buildingId: id,
      spawnKey,
    });
  }

  function addNPC(opts, x, y, z, yaw = 0, interactPayload = null) {
    const npc = createCampusNPC(opts);
    npc.root.position.set(x, y, z);
    npc.root.rotation.y = yaw;
    group.add(npc.root);
    const pos = new THREE.Vector3(x, y + 1.2, z);
    npcs.push({ npc, pos });
    colliderCircles.push({ x, z, r: 0.42, minY: y, maxY: y + 1.8 });

    if (interactPayload) {
      interactables.push({
        pos: pos.clone(),
        radius: 2.4,
        ...interactPayload,
      });
    }
    return npc;
  }

  function addDeskCluster(cx, y, cz, rows = 2, cols = 3, isLab = false) {
    const deskMat = new THREE.MeshStandardMaterial({ color: isLab ? 0xe2e8f0 : 0xd99b52, roughness: 0.65 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 });
    const monitorMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: isLab ? 0x0284c7 : 0x000000,
      emissiveIntensity: isLab ? 0.55 : 0,
    });

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const dx = cx + (c - (cols - 1) / 2) * 2.1;
        const dz = cz + (r - (rows - 1) / 2) * 2.1;
        const top = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.74, 0.65), deskMat);
        top.position.set(dx, y + 0.37, dz);
        group.add(top);
        addWalk(top); // 점프로 책상 위에도 올라갈 수 있는 로블록스 감성!
        colliderBoxes.push(new THREE.Box3().setFromCenterAndSize(
          new THREE.Vector3(dx, y + 0.35, dz),
          new THREE.Vector3(1.15, 0.68, 0.65)
        ));

        const chair = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.48), legMat);
        chair.position.set(dx, y + 0.22, dz + 0.62);
        group.add(chair);
        addWalk(chair);

        if (isLab) {
          const mon = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.38, 0.06), monitorMat);
          mon.position.set(dx, y + 0.96, dz - 0.14);
          group.add(mon);
        }
      }
    }
  }

  function addJumpPad(x, y, z, boostVel = 11.8) {
    const padMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.95,
      roughness: 0.25,
    });
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 0.22, 20), padMat);
    pad.position.set(x, y + 0.11, z);
    group.add(pad);
    addWalk(pad);
    jumpPads.push({ x, y: y + 0.22, z, r: 1.05, boostVel });
  }

  function addObbyPlatform(x, y, z, w, d, color = 0xec4899, moveSpec = null) {
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.32, d), mat);
    mesh.position.set(x, y - 0.16, z);
    group.add(mesh);
    addWalk(mesh);

    if (moveSpec) {
      movingPlatforms.push({
        mesh,
        baseX: x,
        baseY: y - 0.16,
        baseZ: z,
        axis: moveSpec.axis || 'x',
        amp: moveSpec.amp || 2.5,
        speed: moveSpec.speed || 1.6,
        phase: moveSpec.phase || 0,
        halfW: w / 2 + 0.25,
        halfD: d / 2 + 0.25,
        topOffset: 0.16,
        delta: new THREE.Vector3(),
      });
    }
    return mesh;
  }

  function addTrophyInteractable(idKey, titleText, x, y, z, rewardCoins = 80) {
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.65,
      metalness: 0.8,
      roughness: 0.2,
    });
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.5, 16), trimMat);
    ped.position.set(x, y + 0.25, z);
    const cup = new THREE.Mesh(new THREE.TorusKnotGeometry(0.28, 0.08, 48, 10), goldMat);
    cup.position.set(x, y + 1.05, z);
    group.add(ped, cup);
    animRings.push(cup);

    interactables.push({
      id: idKey,
      type: 'obbyTrophy',
      prompt: `🏆 ${titleText} 획득하기 (+${rewardCoins} 코인)`,
      pos: new THREE.Vector3(x, y + 1.0, z),
      radius: 2.2,
      rewardCoins,
      trophyTitle: titleText,
    });
  }

  function finalize() {
    group.updateMatrixWorld(true);
    colliderMeshes.forEach((m) => {
      colliderBoxes.push(new THREE.Box3().setFromObject(m));
    });

    let t = 0;
    return {
      id,
      title,
      group,
      floors,
      spawns,
      walkables,
      colliderBoxes,
      colliderCircles,
      cameraBlockers,
      interactables,
      jumpPads,
      movingPlatforms,
      checkpoints,
      hazardBoxes,
      npcs,
      getFloorNameAtY(py) {
        let best = floors[0]?.label || '1F';
        let bestDist = Infinity;
        for (const f of floors) {
          const d = Math.abs(py - f.y);
          if (d < bestDist) {
            bestDist = d;
            best = f.label;
          }
        }
        return best;
      },
      update(dt, playerPos) {
        t += dt;
        animRings.forEach((r) => {
          r.rotation.z += dt * 1.4;
          if (r.geometry.type === 'TorusKnotGeometry') {
            r.rotation.y += dt * 1.8;
          }
        });
        movingPlatforms.forEach((mp) => {
          const prevX = mp.mesh.position.x;
          const prevY = mp.mesh.position.y;
          const prevZ = mp.mesh.position.z;
          const offset = Math.sin(t * mp.speed + mp.phase) * mp.amp;
          if (mp.axis === 'x') mp.mesh.position.x = mp.baseX + offset;
          else if (mp.axis === 'z') mp.mesh.position.z = mp.baseZ + offset;
          else if (mp.axis === 'y') mp.mesh.position.y = mp.baseY + offset;
          mp.mesh.updateMatrixWorld();
          mp.delta.set(
            mp.mesh.position.x - prevX,
            mp.mesh.position.y - prevY,
            mp.mesh.position.z - prevZ
          );
        });
        npcs.forEach((entry) => {
          const near = playerPos ? entry.pos.distanceTo(playerPos) < 3.5 : false;
          entry.npc.update(dt, near);
        });
      },
    };
  }

  return {
    group,
    floors,
    spawns,
    interactables,
    checkpoints,
    hazardBoxes,
    colliderBoxes,
    addWalk,
    addCol,
    addSlab,
    addSolidWall,
    addWallWithDoor,
    addSwitchbackStairFlight,
    addElevatorStop,
    addPortalExit,
    addNPC,
    addDeskCluster,
    addJumpPad,
    addObbyPlatform,
    addTrophyInteractable,
    finalize,
  };
}

// ============================================================================
// 1. 본관동 (B1 급식실 · 1F 중앙홀/디미온/교무실 · 2F 정보보호실습실 · 3F 1-1반/교복실 · 옥상 골프+Obby)
// ============================================================================
function buildMainInterior() {
  const ctx = createZoneContext('main', '본관동');
  const tileHall = new THREE.MeshStandardMaterial({ map: createFloorTileTexture('#8ea0b5', '#5b6e84', 14), roughness: 0.72 });
  const tileCafe = new THREE.MeshStandardMaterial({ map: createFloorTileTexture('#c9a273', '#967149', 12), roughness: 0.70 });
  const woodFloor = new THREE.MeshStandardMaterial({ map: createFloorTileTexture('#b8895a', '#855e38', 14), roughness: 0.74 });
  const roofTurf = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.88 });

  const floorDefs = [
    { key: 'B1', label: 'B1F 급식실·휴게실', y: -5.2 },
    { key: '1F', label: '1F 중앙홀·디미온 도서관·교무실', y: 0.0 },
    { key: '2F', label: '2F NCS정보보호·회계실습실·2학년', y: 5.2 },
    { key: '3F', label: '3F 1-1반·창업동아리·교복실', y: 10.4 },
    { key: 'RF', label: '옥상 골프연습장 & 스카이 점프맵', y: 15.6 },
  ];

  floorDefs.forEach((f, idx) => {
    ctx.floors.push({ ...f, spawn: [-13.5, f.y, 0.5] });
    ctx.spawns[f.key] = { x: -13.5, y: f.y, z: 0.5, yaw: Math.PI / 2 };

    const mat = f.key === 'B1' ? tileCafe : f.key === 'RF' ? roofTurf : idx % 2 === 1 ? tileHall : woodFloor;
    ctx.addSlab(2.5, f.y, 0, 39.0, 26.0, mat);

    // 외벽 (서측 계단실 통로 z: +4.2~+8.0 및 -8.0~-4.2 개방)
    const wallH = f.key === 'RF' ? 1.3 : 5.2;
    ctx.addSolidWall(-17.0, -13.0, 22.0, -13.0, f.y, wallH); // 북벽
    ctx.addSolidWall(-17.0, 13.0, 22.0, 13.0, f.y, wallH);   // 남벽
    ctx.addSolidWall(22.0, -13.0, 22.0, 13.0, f.y, wallH);   // 동벽
    ctx.addSolidWall(-17.0, -13.0, -17.0, -8.2, f.y, wallH);
    ctx.addSolidWall(-17.0, -4.2, -17.0, 4.2, f.y, wallH);
    ctx.addSolidWall(-17.0, 8.2, -17.0, 13.0, f.y, wallH);

    // 엘리베이터 정류장 (모든 층 동일 위치)
    ctx.addElevatorStop(-13.5, f.y, -12.6, f.key);
    if (idx < floorDefs.length - 1) {
      ctx.addSwitchbackStairFlight(f.y);
    }
  });

  ctx.spawns.lobby1F = { x: 0, y: 0, z: 9.2, yaw: Math.PI };

  // --- [B1F: 급식실 & 휴게실] ---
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

  // 급식실 식탁 6세트 + 착석 상호작용
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      const tx = -4.0 + c * 6.5;
      const tz = 3.2 + r * 4.8;
      const tbl = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.76, 1.2),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
      );
      tbl.position.set(tx, -5.2 + 0.38, tz);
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

  // --- [1F: 중앙홀 · 디미온 도서관 · 제1교무실/교장실 · 보건실] ---
  ctx.addPortalExit(0, 0.01, 11.2, 'lobby1F', '🚪 본관 정문 밖(안마당)으로 나가기');

  // 중앙홀 미디어월 & 졸업생 금판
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

  // 동측: 도서관 '디미온' (x: 6 ~ 22)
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
    11.5, 0, 2.2, -Math.PI / 2,
    {
      id: 'npc-dimion-quiz',
      type: 'npcQuiz',
      npcName: '도서부 2학년 선배 (디미온)',
      greeting: '2025년 9월에 새로 개관한 우리 학교 자랑 도서관 [디미온]에 온 걸 환영해! 신입생 OT 퀴즈 하나 풀어볼래?',
      questStep: 'nightStudy',
      prompt: '💬 도서부 선배와 대화 & OT 퀴즈 풀기',
    }
  );

  // 북서측: 제1교무실 & 교장실 (z: -13 ~ -3, x: -11 ~ 5)
  ctx.addWallWithDoor('z', -3.0, -16.8, 6.5, 0, 5.0, -4.0, '🏫 제1교무실 · 교장실 · 보건실', '#fbbf24');
  ctx.addDeskCluster(-3.5, 0, -8.5, 2, 3, true);
  ctx.addNPC(
    { name: '1학년 부장 선생님', badgeText: '❗ 신입생 안내', preset: 'teacher', grade: 4 },
    -4.0, 0, -5.6, 0,
    {
      id: 'npc-teacher-main',
      type: 'npcQuiz',
      npcName: '1학년 부장 선생님',
      greeting: '반갑다 신입생! 평일 등교 기준 시각은 08:50이란다. 먼저 3층 1-1반 교실로 올라가 출석체크를 해 보렴!',
      prompt: '💬 1학년 부장 선생님께 학교생활 안내 & 퀴즈 듣기',
    }
  );

  // --- [2F: NCS정보보호관리실습실(해킹방어) · 회계실습실 · Wee클래스] ---
  ctx.addWallWithDoor('x', 5.0, -12.8, 12.8, 5.2, 5.0, 0.0, '🔐 NCS정보보호관리실습실', '#a78bfa');
  ctx.addDeskCluster(13.5, 5.2, -1.5, 3, 3, true);

  // 사이버 서버 랙 & 해킹방어 미니게임 터미널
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
    8.5, 5.2, 4.5, -Math.PI * 0.4,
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

  // --- [3F: 1-1반 신입생 홈룸 · 창업동아리실 · 교복실(꾸미기 상점)] ---
  ctx.addWallWithDoor('x', 4.5, -12.8, 12.8, 10.4, 5.0, -2.0, '🎒 1학년 1반 교실 (출석 미션)', '#ec4899');
  // 칠판 & 교탁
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

  // 교복실(꾸미기 옷장 상점) & 창업동아리실
  ctx.addWallWithDoor('z', 4.5, -16.8, 4.5, 10.4, 5.0, -5.0, '👔 교복실 · 아바타 꾸미기 옷장', '#f472b6');
  ctx.interactables.push({
    id: 'shop-uniform-room',
    type: 'openShop',
    prompt: '🎒 교복실 아바타 꾸미기 옷장 열기 (넥타이·머리띠·헤드셋)',
    pos: new THREE.Vector3(-5.0, 11.4, 8.8),
    radius: 2.6,
  });

  // --- [RF 옥상: 골프연습장 + 스카이 점프맵(Obby) 보너스 코스] ---
  const golfCage = new THREE.Mesh(
    new THREE.BoxGeometry(12.0, 4.2, 8.0),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, wireframe: true, transparent: true, opacity: 0.65 })
  );
  golfCage.position.set(-4.0, 15.6 + 2.1, -6.5);
  ctx.group.add(golfCage);

  // 스카이 점프맵(Obby): 옥상 동쪽에서 공중 네온 발판을 점프로 건너 트로피 획득!
  ctx.addJumpPad(4.5, 15.6, 6.5, 10.8);
  ctx.addObbyPlatform(8.5, 17.6, 6.5, 2.6, 2.6, 0x38bdf8);
  ctx.addObbyPlatform(12.2, 18.6, 4.2, 2.4, 2.4, 0xa855f7);
  ctx.addObbyPlatform(15.5, 19.6, 0.0, 2.6, 2.6, 0xf472b6, { axis: 'z', amp: 2.6, speed: 1.7 });
  ctx.addObbyPlatform(15.5, 20.6, -5.8, 2.4, 2.4, 0x34d399);
  ctx.addObbyPlatform(11.2, 21.5, -8.5, 3.4, 3.4, 0xfbbf24);
  ctx.addTrophyInteractable('trophy-main-roof', '본관 옥상 스카이 마스터 트로피', 11.2, 21.5, -8.5, 80);

  return ctx.finalize();
}

// ============================================================================
// 2. 정보기술문화센터 (1F 매점·휴머노이드 · 2F 방송/음악실 · 3F 열람실 · 4~5F 대강당 Obby)
// ============================================================================
function buildITCenterInterior() {
  const ctx = createZoneContext('itcenter', '정보기술문화센터');
  const hallMat = new THREE.MeshStandardMaterial({ map: createFloorTileTexture('#7e9ab8', '#526c87', 14), roughness: 0.7 });
  const studyMat = new THREE.MeshStandardMaterial({ map: createFloorTileTexture('#a67c52', '#755333', 14), roughness: 0.78 });
  const audFloorMat = new THREE.MeshStandardMaterial({ color: 0x4a2538, roughness: 0.85 });

  const floorDefs = [
    { key: '1F', label: '1F 매점 · 휴머노이드실 · 시청각실', y: 0.0 },
    { key: '2F', label: '2F 3학년 교실 · 음악실 · 방송제작실', y: 5.2 },
    { key: '3F', label: '3F 대형 열람실 · 애니메이션/DB실', y: 10.4 },
    { key: '4F', label: '4~5F 대강당 & 조명 트러스 점프맵', y: 15.6 },
  ];

  floorDefs.forEach((f, idx) => {
    ctx.floors.push({ ...f, spawn: [-13.5, f.y, 0.5] });
    ctx.spawns[f.key] = { x: -13.5, y: f.y, z: 0.5, yaw: Math.PI / 2 };

    const wallH = f.key === '4F' ? 8.8 : 5.2;
    const mat = f.key === '4F' ? audFloorMat : f.key === '3F' ? studyMat : hallMat;
    ctx.addSlab(2.5, f.y, 0, 39.0, 26.0, mat);

    ctx.addSolidWall(-17.0, -13.0, 22.0, -13.0, f.y, wallH);
    ctx.addSolidWall(-17.0, 13.0, 22.0, 13.0, f.y, wallH);
    ctx.addSolidWall(22.0, -13.0, 22.0, 13.0, f.y, wallH);
    ctx.addSolidWall(-17.0, -13.0, -17.0, -8.2, f.y, wallH);
    ctx.addSolidWall(-17.0, -4.2, -17.0, 4.2, f.y, wallH);
    ctx.addSolidWall(-17.0, 8.2, -17.0, 13.0, f.y, wallH);

    ctx.addElevatorStop(-13.5, f.y, -12.6, f.key);
    if (idx < floorDefs.length - 1) {
      ctx.addSwitchbackStairFlight(f.y);
    }
  });

  ctx.spawns.lobby1F = { x: 0, y: 0, z: 9.2, yaw: Math.PI };
  ctx.addPortalExit(0, 0.01, 11.2, 'lobby1F', '🚪 정보기술문화센터 밖으로 나가기');

  // --- [1F: 디미고 매점 & 휴머노이드실] ---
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

  // 휴머노이드실 (1F 북동쪽)
  ctx.addWallWithDoor('z', -1.5, 6.0, 21.8, 0, 5.0, 12.0, '🤖 휴머노이드 로봇 연구실', '#38bdf8');
  ctx.addNPC(
    { name: '디미봇 MK-II', badgeText: '🤖 휴머노이드', preset: 'robot' },
    14.0, 0, -7.2, 0,
    {
      id: 'npc-humanoid-bot',
      type: 'npcQuiz',
      npcName: '디미봇 MK-II (휴머노이드실)',
      greeting: '삐빅! 안녕하세요 신입생님! 한국디지털미디어고등학교 IT 교육 프로그램 데이터 퀴즈를 시작할까요?',
      prompt: '🤖 휴머노이드 로봇과 인사 & IT 퀴즈 풀기',
    }
  );

  // --- [2F: 반원형 음악실 & 방송콘텐츠실습실 & 3학년 교실] ---
  ctx.addWallWithDoor('x', 6.5, -12.8, 12.8, 5.2, 5.0, 0.0, '🎹 음악실 · 방송콘텐츠실습실', '#fbbf24');
  // 그랜드 피아노 모형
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

  // 크로마키 그린스크린 스튜디오 (북서측)
  const greenScreen = new THREE.Mesh(
    new THREE.BoxGeometry(6.5, 3.4, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.35 })
  );
  greenScreen.position.set(-4.0, 5.2 + 1.7, -12.4);
  ctx.group.add(greenScreen);
  ctx.addDeskCluster(-4.0, 5.2, 4.0, 2, 3, false);

  // --- [3F: 대형 열람실 (야간자기주도학습)] ---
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

  // --- [4F~5F: 복층 대강당 + 무대~5층 발코니 공중 점프맵(Obby)] ---
  // 대형 무대 (동측 x: 13 ~ 21.5, 높이 +1.0m)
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

  // 무대 계단 3단
  for (let s = 0; s < 3; s++) {
    const st = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.34 * (s + 1), 4.0),
      new THREE.MeshStandardMaterial({ color: 0x92400e })
    );
    st.position.set(12.4 + s * 0.6, 15.6 + 0.17 * (s + 1), 0);
    ctx.group.add(st);
    ctx.addWalk(st);
  }

  // 관람석 레드 시트 4열
  for (let r = 0; r < 4; r++) {
    const row = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.55, 14.0),
      new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.75 })
    );
    row.position.set(-1.5 + r * 2.8, 15.6 + 0.28, 0);
    ctx.group.add(row);
    ctx.addWalk(row);
  }

  // 5층 상부 발코니 관람석 슬래브 (서북측 공중 y = 19.8)
  const balcony5F = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 0.4, 12.0),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 })
  );
  balcony5F.position.set(-8.5, 19.8, -5.5);
  ctx.group.add(balcony5F);
  ctx.addWalk(balcony5F);

  // 무대 남쪽 트램펄린 -> 공중 조명 트러스 발판 -> 5층 상부 발코니 트로피!
  ctx.addJumpPad(15.5, 16.6, 7.2, 11.4);
  ctx.addObbyPlatform(10.5, 18.8, 7.2, 2.8, 2.6, 0x38bdf8);
  ctx.addObbyPlatform(5.0, 19.4, 6.0, 2.6, 2.6, 0xf472b6, { axis: 'z', amp: 2.8, speed: 1.8 });
  ctx.addObbyPlatform(-0.5, 19.8, 1.5, 2.6, 2.6, 0xa855f7);
  ctx.addObbyPlatform(-4.2, 20.0, -3.5, 2.6, 2.6, 0x22c55e);
  ctx.addTrophyInteractable('trophy-itc-auditorium', '대강당 5층 발코니 스타 트로피', -8.5, 20.0, -5.5, 80);

  return ctx.finalize();
}

// ============================================================================
// 3. 지하 1층 실내체육관 (종합경기장 농구 미니게임 · 헬스/탁구/스쿼시 · 네온 파쿠르 Obby)
// ============================================================================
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

  // 1) 중앙 종합경기장 우드 농구 코트 + 골대 + 3D 농구공 슈팅 미니게임!
  const courtPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(24.0, 15.0),
    new THREE.MeshStandardMaterial({ map: createWoodCourtTexture(), roughness: 0.45 })
  );
  courtPlane.rotation.x = -Math.PI / 2;
  courtPlane.position.set(0, 0.02, 0);
  ctx.group.add(courtPlane);

  // 동측 메인 농구 골대 (x = 11.2, z = 0)
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 12), poleMat);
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

  // 슈팅 애니메이션용 3D 농구공 메시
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

  // 2) 동측 구역: 탁구장 · 당구장 · 스쿼시실 · 헬스장 러닝머신 (x: 15 ~ 24)
  const pingpong = new THREE.Mesh(
    new THREE.BoxGeometry(2.7, 0.76, 1.52),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 })
  );
  pingpong.position.set(18.5, 0.38, -7.5);
  const billiard = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.80, 1.55),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 })
  );
  billiard.position.set(18.5, 0.40, -2.0);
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

  // 3) 서측 구역: 체육관 네온 파쿠르(Obby) 챌린지 존! (x: -24 ~ -14, z: 12 -> -13)
  ctx.checkpoints.push({ x: -18.5, y: 0, z: 12.0, r: 2.5, spawn: [-18.5, 0.05, 12.5] });

  // 빨간 매트(바닥에 떨어지면 시작 매트로 안전 복귀)
  const foamMat = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 0.16, 20.0),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.35 })
  );
  foamMat.position.set(-19.5, 0.08, -0.5);
  ctx.group.add(foamMat);
  ctx.hazardBoxes.push(
    new THREE.Box3(new THREE.Vector3(-23.6, -0.2, -10.5), new THREE.Vector3(-15.4, 0.30, 9.5))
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

// ============================================================================
// 4. 우정학사 (여학생 제2생활관 — 사감실 로비 · 여학생 6인실 · 일과 완주 취침 미션)
// ============================================================================
function buildWoojungInterior() {
  const ctx = createZoneContext('woojung', '우정학사 (여학생 생활관)');
  const warmFloor = new THREE.MeshStandardMaterial({ map: createFloorTileTexture('#c295a6', '#8f6576', 10), roughness: 0.74 });
  const roomWood = new THREE.MeshStandardMaterial({ map: createFloorTileTexture('#bc8e60', '#8a6038', 10), roughness: 0.72 });

  ctx.floors.push(
    { key: '1F', label: '1F 사감실 로비 · 휴게라운지', y: 0.0, spawn: [-10, 0, 5] },
    { key: '2F', label: '2F 여학생 6인실 숙실 A·B', y: 5.2, spawn: [-13.5, 5.2, 0.5] }
  );

  [
    { key: '1F', y: 0.0, mat: warmFloor },
    { key: '2F', y: 5.2, mat: roomWood },
  ].forEach((f, idx) => {
    ctx.spawns[f.key] = { x: -12.5, y: f.y, z: 0.5, yaw: Math.PI / 2 };
    ctx.addSlab(-2.5, f.y, 0, 29.0, 22.0, f.mat);
    ctx.addSolidWall(-17.0, -11.0, 12.0, -11.0, f.y, 5.2);
    ctx.addSolidWall(-17.0, 11.0, 12.0, 11.0, f.y, 5.2);
    ctx.addSolidWall(12.0, -11.0, 12.0, 11.0, f.y, 5.2);
    ctx.addSolidWall(-17.0, -11.0, -17.0, -8.2, f.y, 5.2);
    ctx.addSolidWall(-17.0, -4.2, -17.0, 4.2, f.y, 5.2);
    ctx.addSolidWall(-17.0, 8.2, -17.0, 11.0, f.y, 5.2);
    ctx.addElevatorStop(-13.5, f.y, -10.6, f.key);
    if (idx === 0) ctx.addSwitchbackStairFlight(0);
  });

  ctx.spawns.lobby1F = { x: -2.0, y: 0, z: 7.8, yaw: Math.PI };
  ctx.addPortalExit(-2.0, 0.01, 9.4, 'lobby1F', '🚪 우정학사 밖으로 나가기');

  // 1F 사감 선생님 NPC
  ctx.addNPC(
    { name: '우정학사 생활관 선생님', badgeText: '🌙 점호 안내', preset: 'dormTeacher', grade: 3 },
    0.0, 0, -3.5, 0,
    {
      id: 'npc-woojung-teacher',
      type: 'npcQuiz',
      npcName: '우정학사 생활관 선생님',
      greeting: '오늘 하루도 수고 많았어요! 2층 201호 숙실 침대에서 점호 및 취침을 하면 오늘의 디미고 하루 일과가 완주됩니다!',
      prompt: '💬 생활관 사감 선생님과 대화 & 기숙사 퀴즈 풀기',
    }
  );

  // 2F 여학생 6인실 숙실 (2층침대 3세트 + 개인 책상)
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

// ============================================================================
// 5. 학봉관 (남학생 제1생활관 오픈하우스 — 1F 미술실 · 2F 6인실 & 독서실)
// ============================================================================
function buildHakbongInterior() {
  const ctx = createZoneContext('hakbong', '학봉관 (남학생 생활관 · 오픈하우스)');
  const floorMat1 = new THREE.MeshStandardMaterial({ map: createFloorTileTexture('#8a98a8', '#5b6878', 10), roughness: 0.75 });
  const floorMat2 = new THREE.MeshStandardMaterial({ map: createFloorTileTexture('#a87e54', '#755333', 10), roughness: 0.75 });

  ctx.floors.push(
    { key: '1F', label: '1F 오픈하우스 로비 · 미술실', y: 0.0, spawn: [-10, 0, 5] },
    { key: '2F', label: '2F 6인실 숙실 · 생활관 독서실', y: 5.2, spawn: [-13.5, 5.2, 0.5] }
  );

  [
    { key: '1F', y: 0.0, mat: floorMat1 },
    { key: '2F', y: 5.2, mat: floorMat2 },
  ].forEach((f, idx) => {
    ctx.spawns[f.key] = { x: -12.5, y: f.y, z: 0.5, yaw: Math.PI / 2 };
    ctx.addSlab(-2.5, f.y, 0, 29.0, 22.0, f.mat);
    ctx.addSolidWall(-17.0, -11.0, 12.0, -11.0, f.y, 5.2);
    ctx.addSolidWall(-17.0, 11.0, 12.0, 11.0, f.y, 5.2);
    ctx.addSolidWall(12.0, -11.0, 12.0, 11.0, f.y, 5.2);
    ctx.addSolidWall(-17.0, -11.0, -17.0, -8.2, f.y, 5.2);
    ctx.addSolidWall(-17.0, -4.2, -17.0, 4.2, f.y, 5.2);
    ctx.addSolidWall(-17.0, 8.2, -17.0, 11.0, f.y, 5.2);
    ctx.addElevatorStop(-13.5, f.y, -10.6, f.key);
    if (idx === 0) ctx.addSwitchbackStairFlight(0);
  });

  ctx.spawns.lobby1F = { x: -2.0, y: 0, z: 7.8, yaw: Math.PI };
  ctx.addPortalExit(-2.0, 0.01, 9.4, 'lobby1F', '🚪 학봉관 밖(오르막길)으로 나가기');

  // 1F 미술실 이젤 전시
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

  // 2F 생활관 독서실 & 숙실
  ctx.addWallWithDoor('x', 0.0, -10.8, 10.8, 5.2, 5.0, -3.5, '📚 학봉관 독서실 · 6인실', '#60a5fa');
  ctx.addDeskCluster(6.5, 5.2, -4.0, 2, 3, false);

  return ctx.finalize();
}

// ============================================================================
// 6. 스마트팜 (첨단유리온실 — 환경제어실 & 수경재배 딸기·토마토 수확 미션)
// ============================================================================
function buildSmartFarmInterior() {
  const ctx = createZoneContext('smartfarm', '스마트팜 (첨단유리온실)');
  const floorMat = new THREE.MeshStandardMaterial({ map: createFloorTileTexture('#7eb595', '#4c8062', 10), roughness: 0.72 });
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

  // 수경재배 하이베드 3열 (딸기·방울토마토 열매 오브젝트 포함)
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
    -4.0, 0, 6.2, Math.PI * 0.2,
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

export const BUILDING_STAMPS = [
  { id: 'main', label: '본관동' },
  { id: 'itcenter', label: '정보기술문화센터' },
  { id: 'gym', label: '실내체육관' },
  { id: 'woojung', label: '우정학사' },
  { id: 'hakbong', label: '학봉관' },
  { id: 'smartfarm', label: '스마트팜' },
];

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
