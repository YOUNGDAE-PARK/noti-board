import * as THREE from 'three';
import { GYM_FLOORS } from '../data/campusData.js';
import { createRoomMesh } from './floorplanBuilder.js';

function buildTerracesAndRoads(scene, assets, registry) {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(340, 260),
    new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  ground.receiveShadow = true;
  scene.add(ground);

  const lowerPlaza = new THREE.Mesh(
    new THREE.BoxGeometry(170, 0.1, 20),
    new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.9 })
  );
  lowerPlaza.position.set(2, 0, 35);
  lowerPlaza.receiveShadow = true;
  scene.add(lowerPlaza);
  registry.addWalkable(lowerPlaza);

  const upperTerrace = new THREE.Mesh(
    new THREE.BoxGeometry(142, 7.0, 52.8),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })
  );
  upperTerrace.position.set(4, 3.5, -27.6);
  upperTerrace.receiveShadow = true;
  scene.add(upperTerrace);
  registry.addWalkable(upperTerrace);

  const frontRoad = new THREE.Mesh(
    new THREE.BoxGeometry(200, 0.12, 10),
    new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.9 })
  );
  frontRoad.position.set(0, 0.02, 41);
  frontRoad.receiveShadow = true;
  scene.add(frontRoad);
  registry.addWalkable(frontRoad);

  const midRoad = new THREE.Mesh(
    new THREE.BoxGeometry(126, 0.12, 4.5),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 })
  );
  midRoad.position.set(2, 7.03, -3.5);
  midRoad.receiveShadow = true;
  scene.add(midRoad);
  registry.addWalkable(midRoad);

  const rampLen = Math.hypot(37, 7.0);
  const uphillRoad = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 0.35, rampLen),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 })
  );
  uphillRoad.position.set(-28, 3.5, 16);
  uphillRoad.rotation.x = Math.atan2(7.0, 37);
  uphillRoad.receiveShadow = true;
  scene.add(uphillRoad);
  registry.addWalkable(uphillRoad);

  const uphillLbl = assets.createLabelSprite('본관동 오르막길', 'rgba(30,41,59,0.85)', '#fde68a', 0.72);
  uphillLbl.position.set(-28, 6.2, 16);
  scene.add(uphillLbl);
}

function buildParkingMarkings(scene, assets) {
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });

  for (let px = -20; px <= 26; px += 3.2) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 3.6), stripeMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(px, 0.08, 32.8);
    scene.add(line);
  }
  const parkLbl = assets.createLabelSprite('체육관 앞 주차장', 'rgba(30,41,59,0.88)', '#e2e8f0', 0.78);
  parkLbl.position.set(3, 2.4, 33.5);
  scene.add(parkLbl);

  for (let pz = -34; pz <= -10; pz += 3.0) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.14), stripeMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(57, 7.06, pz);
    scene.add(line);
  }

  for (let px = -14; px <= 24; px += 2.8) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 3.2), stripeMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(px, 7.06, -4.8);
    scene.add(line);
  }
}

function placeTrees(scene, registry, coords, { baseRadius = 2.1, radiusStep = 0.4, crownY = 3.4, getY }) {
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x2f6e2b, roughness: 0.85 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x3f8236, roughness: 0.85 });

  coords.forEach(([tx, tz], idx) => {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 2.2, 6), trunkMat);
    trunk.position.y = 1.1;
    trunk.castShadow = true;
    const crown = new THREE.Mesh(
      new THREE.DodecahedronGeometry(baseRadius + (idx % 3) * radiusStep, 0),
      idx % 2 === 0 ? leafMat1 : leafMat2
    );
    crown.position.y = crownY;
    crown.castShadow = true;
    g.add(trunk, crown);
    g.position.set(tx, getY(tx, tz), tz);
    scene.add(g);
    registry.addColliderCircle(tx, tz, 0.6);
  });
}

function buildHillsAndTrees(scene, registry) {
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

  const outerTreeCoords = [
    [-75, -28], [-64, -46], [-52, -48], [-38, -48], [-22, -46], [-8, -43], [12, -42], [26, -42],
    [64, -42], [70, -24], [-72, 34], [-36, 34], [-18, 34], [42, 34], [68, 32], [-64, 14],
  ];
  placeTrees(scene, registry, outerTreeCoords, {
    baseRadius: 2.1,
    radiusStep: 0.4,
    crownY: 3.4,
    getY: (tx, tz) => (tx >= -66 && tx <= 74 && tz <= -2 ? 7.0 : 0),
  });
}

function createCampusGate(scene, assets, registry, { x, y = 0, z, labelText, rotY = 0, isMainGate = false }) {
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
  registry.addColliderMesh(p1, p2);

  if (isMainGate) {
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 1.35, 0.95),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
    );
    signBoard.position.set(0, 4.45, 0);
    signBoard.castShadow = true;
    const signFront = new THREE.Mesh(
      new THREE.PlaneGeometry(6.2, 1.25),
      new THREE.MeshBasicMaterial({ map: assets.sharedGateSignTex })
    );
    signFront.position.set(0, 4.45, 0.49);
    const signBack = signFront.clone();
    signBack.rotation.y = Math.PI;
    signBack.position.z = -0.49;

    const sculptMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.65, roughness: 0.25 });
    const atGroup = new THREE.Group();
    atGroup.position.set(2.2, 6.7, 0);
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.36, 12, 28, Math.PI * 1.75), sculptMat);
    outerRing.rotation.z = Math.PI * 0.2;
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.34, 12, 24), sculptMat);
    const atStem = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.65, 0.68), sculptMat);
    atStem.position.set(0.82, 0.1, 0);
    atGroup.add(outerRing, innerRing, atStem);

    const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.34, 0.42), sculptMat);
    sideBeam.position.set(6.2, 6.7, 0);

    gate.add(signBoard, signFront, signBack, atGroup, sideBeam);
  } else {
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(6.6, 0.6, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x1e293b })
    );
    beam.position.set(0, 3.8, 0);
    beam.castShadow = true;
    gate.add(beam);
  }

  const lbl = assets.createLabelSprite(labelText, 'rgba(30,41,59,0.9)', '#fde047', 0.85);
  lbl.position.set(0, isMainGate ? 9.4 : 5.4, 0);
  gate.add(lbl);
  gate.position.set(x, y, z);
  gate.rotation.y = rotY;
  scene.add(gate);
}

function buildFieldAndGym(scene, assets, registry, floorSystem) {
  const fieldGroup = new THREE.Group();
  fieldGroup.position.set(2, 0, 15);

  const gymBody = new THREE.Mesh(
    new THREE.BoxGeometry(54, 4.9, 30),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 })
  );
  gymBody.position.y = 2.45;
  gymBody.castShadow = gymBody.receiveShadow = true;
  fieldGroup.add(gymBody);
  registry.addColliderMesh(gymBody);

  const gymGlassBand = new THREE.Mesh(new THREE.BoxGeometry(44, 1.8, 0.3), assets.makeWindowMat(0x7dd3fc));
  gymGlassBand.position.set(0, 2.8, 15.05);
  fieldGroup.add(gymGlassBand);

  const track = new THREE.Mesh(
    new THREE.BoxGeometry(56, 0.22, 32),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.85 })
  );
  track.position.y = 5.02;
  track.receiveShadow = true;
  fieldGroup.add(track);
  registry.addWalkable(track);

  const bleacherMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(52, 0.42, 0.85), bleacherMat);
    step.position.set(0, 5.22 + s * 0.4, -13.8 - s * 0.75);
    step.receiveShadow = true;
    fieldGroup.add(step);
    registry.addWalkable(step);
  }

  const gymGateBox = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 2.1, 2.8),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
  );
  gymGateBox.position.set(-10, 6.2, -15.6);
  registry.addColliderMesh(gymGateBox);
  const gymGateBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 1.4),
    new THREE.MeshBasicMaterial({ color: 0xe11d74 })
  );
  gymGateBadge.position.set(-10, 6.4, -14.18);
  fieldGroup.add(gymGateBox, gymGateBadge);

  const eastApronBase = new THREE.Mesh(
    new THREE.BoxGeometry(11, 5.0, 32),
    new THREE.MeshStandardMaterial({ color: 0xc2b29b, roughness: 0.92 })
  );
  eastApronBase.position.set(33.5, 2.5, 0);
  eastApronBase.receiveShadow = true;
  fieldGroup.add(eastApronBase);
  registry.addWalkable(eastApronBase);

  [-6.5, 6.5].forEach((cz) => {
    const cLine = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(8.5, 0.05, 10)),
      new THREE.LineBasicMaterial({ color: 0xffffff })
    );
    cLine.position.set(33.5, 5.03, cz);
    fieldGroup.add(cLine);
  });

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
  registry.addColliderMesh(westFence, eastFence, southFence);

  const turf = new THREE.Mesh(
    new THREE.PlaneGeometry(50, 26),
    new THREE.MeshStandardMaterial({ map: assets.createTurfTexture(), roughness: 0.85 })
  );
  turf.rotation.x = -Math.PI / 2;
  turf.position.y = 5.15;
  turf.receiveShadow = true;
  fieldGroup.add(turf);
  registry.addWalkable(turf);

  const goalMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
  [-22.8, 22.8].forEach((gx) => {
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 5), goalMat);
    crossbar.position.set(gx, 7.35, 0);
    const post1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), goalMat);
    post1.position.set(gx, 6.25, -2.5);
    const post2 = post1.clone();
    post2.position.set(gx, 6.25, 2.5);
    fieldGroup.add(crossbar, post1, post2);
    registry.addColliderCircle(2 + gx, 15 - 2.5, 0.25);
    registry.addColliderCircle(2 + gx, 15 + 2.5, 0.25);
  });

  const fieldLbl = assets.createLabelSprite('(지상) 인조잔디구장', 'rgba(20,83,45,0.88)', '#ecfdf5', 0.95);
  fieldLbl.position.set(0, 9.2, 0);
  const gymLbl = assets.createLabelSprite('(지하 1층) 실내 체육관 · 스쿼시 · 헬스', 'rgba(15,23,42,0.9)', '#bae6fd', 0.85);
  gymLbl.position.set(0, 3.2, 16.5);
  fieldGroup.add(fieldLbl, gymLbl);

  gymBody.userData = { focusKey: 'field' };
  track.userData = { focusKey: 'field' };
  turf.userData = { focusKey: 'field' };
  registry.clickableTargets.push(gymBody, track, turf);

  const gymExtGroup = new THREE.Group();
  gymExtGroup.add(gymBody, gymGlassBand, track, turf, fieldLbl, gymLbl);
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
    const { mesh, group: roomGroup, lbl } = createRoomMesh(r, GYM_FLOORS.B1.y, assets.createLabelSprite, 2.4);
    mesh.userData.focusKey = 'field';
    mesh.userData.floorKey = 'B1';
    gymB1.add(roomGroup, lbl);
  });
  floorSystem.field.floorGroups.B1 = gymB1;
  fieldGroup.add(gymB1);

  scene.add(fieldGroup);
}

function buildCourtsAndGardens(scene, assets, registry) {
  const groveMound = new THREE.Mesh(
    new THREE.SphereGeometry(1, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x36682c, roughness: 0.95 })
  );
  groveMound.scale.set(15, 4.2, 11);
  groveMound.position.set(17, 6.6, -28);
  groveMound.receiveShadow = true;
  scene.add(groveMound);
  registry.addWalkable(groveMound);

  const groveCoords = [
    [4, -22], [8, -20], [12, -21], [18, -20], [24, -21], [29, -22],
    [3, -27], [9, -26], [15, -26], [21, -25], [27, -27], [32, -26],
    [6, -32], [12, -33], [18, -32], [24, -33], [30, -32], [15, -37], [22, -37],
  ];
  placeTrees(scene, registry, groveCoords, {
    baseRadius: 2.3,
    radiusStep: 0.45,
    crownY: 3.5,
    getY: () => 7.0,
  });

  const courtGroup = new THREE.Group();
  courtGroup.position.set(14, 7.1, -11);
  const court = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.14, 10),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.85 })
  );
  court.receiveShadow = true;
  court.userData = { focusKey: 'cosmos' };
  registry.clickableTargets.push(court);
  registry.addWalkable(court);
  const courtLbl = assets.createLabelSprite('농구장 / 족구장', 'rgba(30,58,138,0.88)', '#eff6ff', 0.85);
  courtLbl.position.set(0, 3.2, 0);
  courtGroup.add(court, courtLbl);
  scene.add(courtGroup);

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

  const cLbl = assets.createLabelSprite('코스모스동산', 'rgba(131,24,67,0.88)', '#fdf2f8', 0.8);
  cLbl.position.set(46, 2.8, -10);
  const fLbl = assets.createLabelSprite('텃밭', 'rgba(54,83,20,0.88)', '#f7fee7', 0.85);
  fLbl.position.set(46, 3.0, -18);
  gardenGroup.add(cosmosBed, farmBed, cLbl, fLbl);
  scene.add(gardenGroup);
  registry.addWalkable(cosmosBed, farmBed);
}

export function buildEnvironment({ scene, assets, registry, floorSystem }) {
  buildTerracesAndRoads(scene, assets, registry);
  buildParkingMarkings(scene, assets);
  buildHillsAndTrees(scene, registry);
  createCampusGate(scene, assets, registry, { x: -28, y: 0, z: 35.0, labelText: '교문 (정문)', rotY: 0, isMainGate: true });
  createCampusGate(scene, assets, registry, { x: -60, y: 7.0, z: -2.5, labelText: '교문 (후문)', rotY: Math.PI / 2, isMainGate: false });
  buildFieldAndGym(scene, assets, registry, floorSystem);
  buildCourtsAndGardens(scene, assets, registry);
}
