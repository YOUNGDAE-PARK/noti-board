import * as THREE from 'three';
import { createCampusNPC } from '../student/npc.js';

/**
 * 실내 호실 명패 / 네온 간판 캔버스 텍스처 생성
 */
export function createSignTexture(
  text,
  bg = '#0f172a',
  fg = '#f8fafc',
  accent = '#38bdf8',
  width = 384,
  height = 96
) {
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
  ctx.font = `bold ${Math.floor(height * 0.4)}px Pretendard, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFloorTileTexture(base = '#8ea0b5', line = '#5b6e84', repeat = 12) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
  ctx.fillRect(64, 0, 64, 64);
  ctx.fillRect(0, 64, 64, 64);

  ctx.strokeStyle = line;
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, 128, 128);
  ctx.beginPath();
  ctx.moveTo(64, 0);
  ctx.lineTo(64, 128);
  ctx.moveTo(0, 64);
  ctx.lineTo(128, 64);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

export function createWoodCourtTexture() {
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
  ctx.moveTo(256, 20);
  ctx.lineTo(256, 236);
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
export function createPortalVisual(label, colorHex = 0xec4899, subColor = '#fbcfe8') {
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

  const pad = new THREE.Mesh(
    new THREE.CircleGeometry(1.0, 28),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
    })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.04;

  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.02, 2.2, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.13,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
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
 * 공통 풀스케일 실내 건축 빌더 컨텍스트
 */
export function createZoneContext(id, title) {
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

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2dfd8, roughness: 0.9 });
  const baseboardMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 });
  const topTrimMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const woodDoorMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.68 });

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

  function addSlab(x, y, z, w, d, mat) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), mat);
    slab.position.set(x, y - 0.15, z);
    slab.receiveShadow = true;
    group.add(slab);
    addWalk(slab);
    cameraBlockers.push(slab);
    return slab;
  }

  function addSolidWall(x1, z1, x2, z2, y, h = 5.0, thickness = 0.3, mat = wallMat) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(x2 - x1, z2 - z1);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(thickness, h, len), mat);
    wall.position.set(cx, y + h / 2, cz);
    wall.rotation.y = angle;
    wall.receiveShadow = true;
    group.add(wall);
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

    const lintelH = Math.max(0.3, h - doorH);
    const lintelGeo =
      axis === 'z'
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

  function addSwitchbackStairFlight(y0) {
    const stairMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 });

    const landLow = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 3.8), stairMat);
    landLow.position.set(-19.8, y0 - 0.14, 6.1);
    group.add(landLow);
    addWalk(landLow);

    const stepsHalf = 13;
    for (let i = 0; i < stepsHalf; i++) {
      const sy = y0 + (i + 1) * 0.2;
      const sz = 4.0 - i * 0.65;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.24, 0.76), stairMat);
      tread.position.set(-21.2, sy - 0.12, sz);
      group.add(tread);
      addWalk(tread);
    }

    const landMid = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 3.8), stairMat);
    landMid.position.set(-19.8, y0 + 2.6 - 0.14, -6.2);
    group.add(landMid);
    addWalk(landMid);

    for (let i = 0; i < stepsHalf; i++) {
      const sy = y0 + 2.6 + (i + 1) * 0.2;
      const sz = -4.0 + i * 0.65;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.24, 0.76), stairMat);
      tread.position.set(-18.4, sy - 0.12, sz);
      group.add(tread);
      addWalk(tread);
    }

    const landHigh = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.28, 3.8), stairMat);
    landHigh.position.set(-18.4, y0 + 5.2 - 0.14, 6.1);
    group.add(landHigh);
    addWalk(landHigh);

    addSolidWall(-22.65, -8.2, -22.65, 8.2, y0, 5.2, 0.25, railMat);
    addSolidWall(-22.65, -8.2, -17.0, -8.2, y0, 5.2, 0.25, railMat);
    addSolidWall(-22.65, 8.2, -17.0, 8.2, y0, 5.2, 0.25, railMat);
  }

  function addElevatorStop(x, y, z, currentFloorKey) {
    const evFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 3.1, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.3 })
    );
    evFrame.position.set(x, y + 1.55, z);
    const evDoor = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 2.6, 0.4),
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

  /**
   * 다층 건물의 공통 바닥 슬래브·외벽(서측 계단실 통로 개방)·엘리베이터·층간 계단 일괄 생성
   */
  function addStandardFloorShell({
    floorDefs,
    slabX,
    slabW,
    slabD,
    westX,
    eastX,
    northZ,
    southZ,
    elevatorX,
    elevatorZ,
    spawnX,
    spawnZ,
  }) {
    floorDefs.forEach((f, idx) => {
      floors.push({
        key: f.key,
        label: f.label,
        y: f.y,
        spawn: f.floorSpawn || [spawnX, f.y, spawnZ],
      });
      spawns[f.key] = { x: spawnX, y: f.y, z: spawnZ, yaw: Math.PI / 2 };

      const wallH = f.wallH ?? 5.2;
      addSlab(slabX, f.y, 0, slabW, slabD, f.mat);

      addSolidWall(westX, northZ, eastX, northZ, f.y, wallH);
      addSolidWall(westX, southZ, eastX, southZ, f.y, wallH);
      addSolidWall(eastX, northZ, eastX, southZ, f.y, wallH);
      addSolidWall(westX, northZ, westX, -8.2, f.y, wallH);
      addSolidWall(westX, -4.2, westX, 4.2, f.y, wallH);
      addSolidWall(westX, 8.2, westX, southZ, f.y, wallH);

      addElevatorStop(elevatorX, f.y, elevatorZ, f.key);
      if (idx < floorDefs.length - 1) {
        addSwitchbackStairFlight(f.y);
      }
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
        addWalk(top);
        colliderBoxes.push(
          new THREE.Box3().setFromCenterAndSize(
            new THREE.Vector3(dx, y + 0.35, dz),
            new THREE.Vector3(1.15, 0.68, 0.65)
          )
        );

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
    addStandardFloorShell,
    addPortalExit,
    addNPC,
    addDeskCluster,
    addJumpPad,
    addObbyPlatform,
    addTrophyInteractable,
    finalize,
  };
}
