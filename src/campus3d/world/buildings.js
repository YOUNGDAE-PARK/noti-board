import * as THREE from 'three';
import {
  HAKBONG_FLOORS,
  ITC_FLOORS,
  MAIN_FLOORS,
  MAIN_POS,
  WOOJUNG_FLOORS,
} from '../data/campusData.js';
import {
  createGableRoofGeo,
  createHippedRoofGeo,
  createRoomMesh,
} from './floorplanBuilder.js';

function createCourtyardShape(size = 16.5, chamferSum = 22.0) {
  const c = size - (size * 2 - chamferSum);
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.lineTo(size, 0);
  sh.lineTo(size, c);
  sh.lineTo(c, size);
  sh.lineTo(0, size);
  sh.closePath();
  return sh;
}

function addFloorRooms(fg, rooms, floorY, focusKey, floorKey, createLabelSprite) {
  rooms.forEach((r) => {
    const { mesh, group: roomGroup, lbl } = createRoomMesh(r, floorY, createLabelSprite);
    mesh.userData.focusKey = focusKey;
    mesh.userData.floorKey = floorKey;
    fg.add(roomGroup, lbl);
  });
}

function createApseWithWindows(parent, { x, y, z, radius, height, windowYs, bodyMat, winMat, focusKey }) {
  const apse = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 20), bodyMat);
  apse.position.set(x, y, z);
  apse.castShadow = true;
  if (focusKey) {
    apse.receiveShadow = true;
    apse.userData = { focusKey };
  }
  parent.add(apse);

  windowYs.forEach((wy) => {
    const rw = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.1, radius + 0.1, 1.2, 20), winMat);
    rw.position.set(x, wy, z);
    parent.add(rw);
  });
  return apse;
}

export function buildMainBuilding({ scene, assets, registry, floorSystem }) {
  const group = new THREE.Group();
  group.position.set(MAIN_POS.x, MAIN_POS.y, MAIN_POS.z);
  floorSystem.main.group = group;

  const ext = new THREE.Group();
  floorSystem.main.exterior = ext;

  const brickMat = new THREE.MeshStandardMaterial({ map: assets.sharedBrickTex, roughness: 0.8 });
  const retainMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.82 });
  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x5c3a2e, roughness: 0.75 });
  const winMat = assets.makeWindowMat(0x1f6f78);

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
  registry.addWalkable(courtyardBase);

  const makeFlankLawn = (cx, cz, rotY) => {
    const g = new THREE.Group();
    const stoneWall = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.65, 4.6), retainMat);
    stoneWall.position.y = 0.325;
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
  registry.addColliderCircle(MAIN_POS.x + 15.2, MAIN_POS.z + 8.2, 2.25);
  registry.addColliderCircle(MAIN_POS.x + 8.2, MAIN_POS.z + 15.2, 2.25);

  const pineTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033 });
  const pineCrownMat = new THREE.MeshStandardMaterial({ color: 0x2f6e2b, roughness: 0.85 });
  [[14.6, 7.6], [12.8, 5.8], [7.6, 14.6], [5.8, 12.8]].forEach(([px, pz]) => {
    const pTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.2, 6), pineTrunkMat);
    pTrunk.position.set(px, 2.3, pz);
    const pCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), pineCrownMat);
    pCrown.scale.set(1.25, 0.7, 1.25);
    pCrown.position.set(px, 3.1, pz);
    ext.add(pTrunk, pCrown);
  });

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
    registry.addWalkable(step);
  }
  [-4.95, 4.95].forEach((offset) => {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.45, 6.2), stairStoneMat);
    const rad = Math.PI / 4;
    cheek.position.set(13.15 + offset * Math.cos(rad), 1.15, 13.15 - offset * Math.sin(rad));
    cheek.rotation.y = rad;
    cheek.rotation.x = 0.32;
    ext.add(cheek);
  });

  const bldg = new THREE.Group();
  bldg.position.y = 2.0;

  const curtainMat = new THREE.MeshPhysicalMaterial({
    map: assets.sharedCurtainWallTex,
    emissiveMap: assets.sharedCurtainWallTex,
    roughness: 0.08,
    metalness: 0.25,
    reflectivity: 0.95,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
  curtainMat.userData.isCurtain = true;
  assets.windowMaterials.push(curtainMat);

  // 동쪽 날개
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

  createApseWithWindows(bldg, {
    x: 20.8,
    y: 4.1,
    z: -1,
    radius: 4.5,
    height: 12.2,
    windowYs: [1.8, 5.2, 8.4],
    bodyMat: brickMat,
    winMat,
  });
  bldg.add(wingN, endTowerN, endTowerNGlass, endTowerNDoor, endRoofN);
  registry.addColliderMesh(wingN, endTowerN);
  registry.addColliderCircle(MAIN_POS.x + 20.8, MAIN_POS.z - 1, 4.6);

  // 남쪽 날개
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

  createApseWithWindows(bldg, {
    x: -2,
    y: 4.1,
    z: 20.6,
    radius: 4.5,
    height: 12.2,
    windowYs: [1.8, 5.2, 8.4],
    bodyMat: brickMat,
    winMat,
  });
  bldg.add(wingE, endTowerE, endTowerEGlass, endTowerEDoor, endRoofE);
  registry.addColliderMesh(wingE, endTowerE);
  registry.addColliderCircle(MAIN_POS.x - 2, MAIN_POS.z + 20.6, 4.6);

  // 로툰다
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
  registry.addColliderCircle(MAIN_POS.x - 1.5, MAIN_POS.z - 0.5, 6.4);

  const logoPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.9),
    new THREE.MeshBasicMaterial({ map: assets.sharedDimigoLogoTex, transparent: true, side: THREE.DoubleSide })
  );
  logoPlane.position.set(3.65, 5.2, 4.65);
  logoPlane.rotation.y = Math.PI / 4;
  logoPlane.renderOrder = 2;
  bldg.add(logoPlane);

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
    new THREE.MeshBasicMaterial({ map: assets.sharedDimigoLogoTex, transparent: true, opacity: 0.72 })
  );
  courtyardLogo.rotation.x = -Math.PI / 2;
  courtyardLogo.position.set(7.6, 0.16, 7.6);
  bldg.add(terrace, courtyardLogo);
  registry.addWalkable(terrace);

  const curtainN = new THREE.Mesh(new THREE.BoxGeometry(13.0, 6.8, 0.35), curtainMat);
  curtainN.position.set(9.2, 6.6, 3.8);
  const curtainE = new THREE.Mesh(new THREE.BoxGeometry(0.35, 6.8, 12.8), curtainMat);
  curtainE.position.set(2.8, 6.6, 9.4);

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
  registry.addColliderCircle(MAIN_POS.x + 2.5, MAIN_POS.z + 5.6, 0.35);
  registry.addColliderCircle(MAIN_POS.x + 5.0, MAIN_POS.z + 3.1, 0.35);

  [2.0, 5.4, 8.6].forEach((wy) => {
    const wN = new THREE.Mesh(new THREE.BoxGeometry(16.5, 1.3, 9.2), winMat);
    wN.position.set(9.5, wy, -1.3);
    const wE = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.3, 15.5), winMat);
    wE.position.set(-2.3, wy, 9.5);
    bldg.add(wN, wE);
  });

  const roofN = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.7, 10.1), roofMat);
  roofN.position.set(9.5, 10.9, -1);
  const roofE = new THREE.Mesh(new THREE.BoxGeometry(10.1, 0.7, 18.6), roofMat);
  roofE.position.set(-2, 10.9, 9.5);
  bldg.add(roofN, roofE);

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
  const golfLbl = assets.createLabelSprite('(옥상) 골프연습장', 'rgba(20,83,45,0.88)', '#dcfce7', 0.75);
  golfLbl.position.set(-2, 15.8, 11.5);
  bldg.add(golfCage, golfFloor, golfLbl);

  ext.add(bldg);
  registry.clickableTargets.push(wingN, wingE, rotunda);
  group.add(ext);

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

    addFloorRooms(fg, fData.rooms, fData.y, 'main', key, assets.createLabelSprite);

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
      const hallLbl = assets.createLabelSprite('중앙홀 (미디어월·졸업생 금판)', 'rgba(180,83,9,0.9)', '#fef3c7', 0.6);
      hallLbl.position.set(-0.5, fData.y + 3.2, -0.5);
      fg.add(plaque, mediaWall, hallLbl);
    }

    floorSystem.main.floorGroups[key] = fg;
    group.add(fg);
  });

  const mainLbl = assets.createLabelSprite('본관동 (B1~3F)', 'rgba(124,45,18,0.92)', '#fff7ed', 1.05);
  mainLbl.position.set(2, 16.5, -5);
  group.add(mainLbl);

  scene.add(group);
}

export function buildITCenter({ scene, assets, registry, floorSystem }) {
  const group = new THREE.Group();
  group.position.set(-8, 7.0, -18);
  floorSystem.itcenter.group = group;

  const ext = new THREE.Group();
  floorSystem.itcenter.exterior = ext;

  const wallMat = new THREE.MeshStandardMaterial({ map: assets.sharedPanelTex, roughness: 0.72 });
  const brickItMat = new THREE.MeshStandardMaterial({ map: assets.sharedBrickTex, roughness: 0.8 });
  const roofDarkMat = new THREE.MeshStandardMaterial({ color: 0x3f4752, roughness: 0.78 });
  const roofWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 });
  const itGoldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.25 });
  const itSilverMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.35, roughness: 0.3 });
  const winMat = assets.makeWindowMat(0x1e3a5f);

  const blockWLower = new THREE.Mesh(new THREE.BoxGeometry(13.5, 10.6, 17), wallMat);
  blockWLower.position.set(-6.5, 5.3, -1.5);
  blockWLower.castShadow = blockWLower.receiveShadow = true;
  blockWLower.userData = { focusKey: 'itcenter' };

  const blockWUpper = new THREE.Mesh(new THREE.BoxGeometry(13.5, 5.0, 17), brickItMat);
  blockWUpper.position.set(-6.5, 13.1, -1.5);
  blockWUpper.castShadow = blockWUpper.receiveShadow = true;
  blockWUpper.userData = { focusKey: 'itcenter' };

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

  const audRoofOverhang = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.35, 18.0), roofDarkMat);
  audRoofOverhang.position.set(-6.5, 15.65, -1.5);
  const audRoof = new THREE.Mesh(createHippedRoofGeo(14.6, 18.0, 2.3, 4.4), roofDarkMat);
  audRoof.position.set(-6.5, 15.8, -1.5);
  audRoof.castShadow = true;
  ext.add(blockWLower, blockWUpper, upperFrontStone, upperSilverBand, eavesWin, audRoofOverhang, audRoof);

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
  for (let cx = -4.5; cx <= 7.5; cx += 3.0) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 3.2, 10), wallMat);
    col.position.set(cx, 1.6, 12.25);
    ext.add(col);
  }

  const stairTower = new THREE.Mesh(new THREE.BoxGeometry(2.6, 12.4, 9.8), brickItMat);
  stairTower.position.set(8.2, 6.2, 7.5);
  stairTower.castShadow = true;
  const stairGlass = new THREE.Mesh(new THREE.BoxGeometry(1.4, 10.8, 10.0), assets.makeWindowMat(0x1f6f78));
  stairGlass.position.set(8.2, 6.0, 7.5);
  const stairCap = new THREE.Mesh(
    createGableRoofGeo(3.1, 0.95, 10.2, 'z'),
    new THREE.MeshStandardMaterial({ color: 0x5c3a2e, roughness: 0.75 })
  );
  stairCap.position.set(8.2, 12.4, 7.5);
  stairCap.castShadow = true;
  ext.add(stairTower, stairGlass, stairCap);

  const apseL = createApseWithWindows(ext, {
    x: -6.5,
    y: 3.6,
    z: 8.2,
    radius: 4.5,
    height: 7.2,
    windowYs: [1.8, 5.2],
    bodyMat: brickItMat,
    winMat,
    focusKey: 'itcenter',
  });
  const apseLTop = new THREE.Mesh(new THREE.CylinderGeometry(4.65, 4.65, 0.5, 22), roofWhiteMat);
  apseLTop.position.set(-6.5, 7.4, 8.2);

  const apseR = createApseWithWindows(ext, {
    x: 9.6,
    y: 3.6,
    z: 7.5,
    radius: 4.5,
    height: 7.2,
    windowYs: [1.8, 5.2],
    bodyMat: brickItMat,
    winMat,
    focusKey: 'itcenter',
  });
  const apseRTop = new THREE.Mesh(new THREE.CylinderGeometry(4.65, 4.65, 0.5, 22), roofWhiteMat);
  apseRTop.position.set(9.6, 7.4, 7.5);

  const itCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.38, 2.4), itGoldMat);
  itCanopy.position.set(-2.5, 3.2, 12.2);

  ext.add(apseLTop, apseRTop, itCanopy);
  registry.addColliderMesh(blockWLower, blockS, stairTower);
  registry.addColliderCircle(-8 - 6.5, -18 + 8.2, 4.65);
  registry.addColliderCircle(-8 + 9.6, -18 + 7.5, 4.65);
  registry.clickableTargets.push(blockWLower, blockWUpper, blockS, apseL, apseR);
  group.add(ext);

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

    addFloorRooms(fg, fData.rooms, fData.y, 'itcenter', key, assets.createLabelSprite);
    floorSystem.itcenter.floorGroups[key] = fg;
    group.add(fg);
  });

  const itLbl = assets.createLabelSprite('정보기술문화센터 (1~5F)', 'rgba(30,64,175,0.92)', '#eff6ff', 1.05);
  itLbl.position.set(-2, 18.2, 1);
  group.add(itLbl);

  scene.add(group);
}

function buildHakbong({ scene, assets, registry, floorSystem }) {
  const hakbong = new THREE.Group();
  hakbong.position.set(-46, 2.2, 14);
  const hBrick = new THREE.MeshStandardMaterial({ map: assets.sharedHakbongBrickTex, roughness: 0.82 });
  const hBrown = new THREE.MeshStandardMaterial({ color: 0x4a3228, roughness: 0.75 });
  const hTrim = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.7 });
  const hWin = assets.makeWindowMat(0x1e3a5f);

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

  const hCoreGlass = new THREE.Mesh(new THREE.BoxGeometry(12.2, 11.5, 2.2), assets.makeWindowMat(0x1f6f78));
  hCoreGlass.position.set(-1.5, 7.5, 0);
  const hClock = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.3, 16), hTrim);
  hClock.rotation.z = Math.PI / 2;
  hClock.position.set(4.6, 14.2, 0);

  const hBalconyTower = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 13.5, 16), hTrim);
  hBalconyTower.position.set(-8.2, 6.75, 7);
  const hPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(16.4, 2.3, 24.0),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })
  );
  hPlinth.position.set(0, -1.15, 0);
  hPlinth.receiveShadow = true;

  hakbong.add(hPlinth, hCoreGlass, hClock, hBalconyTower);
  registry.addColliderMesh(hPlinth, hWingN, hWingS, hCore);
  registry.addColliderCircle(-46 - 8.2, 14 + 7, 3.3);
  registry.clickableTargets.push(hWingN, hWingS, hCore);

  [2.4, 5.4, 8.4, 11.4].forEach((wy) => {
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(16.2, 1.15, 8), hWin);
    b1.position.set(0, wy, -7);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(16.2, 1.15, 8), hWin);
    b2.position.set(0, wy, 7);
    hakbong.add(b1, b2);
  });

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

  const coreRoof = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.7, 5.8), hBrown);
  coreRoof.position.set(-1.5, 15.9, 0);
  coreRoof.castShadow = true;
  hakbong.add(coreRoof);

  const hLbl = assets.createLabelSprite('학봉관 (남 생활관 · 96실)', 'rgba(127,29,29,0.9)', '#fef2f2', 1);
  hLbl.position.set(0, 20.5, 0);
  const hExt = new THREE.Group();
  hExt.add(hWingN, hWingS, hCore, hLbl);
  hakbong.children.filter((c) => c !== hExt).forEach((c) => hExt.add(c));
  hakbong.add(hExt);
  floorSystem.hakbong = { group: hakbong, exterior: hExt, floorGroups: {}, activeFloor: 'EXT' };

  const hTyp = new THREE.Group();
  hTyp.visible = false;
  addFloorRooms(hTyp, HAKBONG_FLOORS.TYP.rooms, HAKBONG_FLOORS.TYP.y, 'hakbong', 'TYP', assets.createLabelSprite);
  floorSystem.hakbong.floorGroups.TYP = hTyp;
  hakbong.add(hTyp);
  scene.add(hakbong);
}

function buildWoojung({ scene, assets, registry, floorSystem }) {
  const woojung = new THREE.Group();
  woojung.position.set(46, 7.0, -33);
  const wWall = new THREE.MeshStandardMaterial({ map: assets.sharedWoojungTex, roughness: 0.72 });
  const wWin = assets.makeWindowMat(0x93c5fd);

  const wBody = new THREE.Mesh(new THREE.BoxGeometry(11.5, 12.5, 21), wWall);
  wBody.position.y = 6.25;
  wBody.castShadow = wBody.receiveShadow = true;
  wBody.userData = { focusKey: 'woojung' };
  registry.clickableTargets.push(wBody);
  registry.addColliderMesh(wBody);

  [2.2, 5.2, 8.2, 11.0].forEach((wy) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(11.7, 1.2, 18.5), wWin);
    band.position.y = wy;
    woojung.add(band);
  });

  const wPent = new THREE.Mesh(
    new THREE.BoxGeometry(5, 2.2, 6.5),
    new THREE.MeshStandardMaterial({ color: 0x64748b })
  );
  wPent.position.set(0, 13.6, 0);
  const wLbl = assets.createLabelSprite('우정학사 (여 생활관 · 50실)', 'rgba(88,28,135,0.9)', '#faf5ff', 1);
  wLbl.position.set(0, 17, 0);
  const wExt = new THREE.Group();
  wExt.add(wBody, wPent, wLbl);
  woojung.children.filter((c) => c !== wExt).forEach((c) => wExt.add(c));
  woojung.add(wExt);
  floorSystem.woojung = { group: woojung, exterior: wExt, floorGroups: {}, activeFloor: 'EXT' };

  const wTyp = new THREE.Group();
  wTyp.visible = false;
  addFloorRooms(wTyp, WOOJUNG_FLOORS.TYP.rooms, WOOJUNG_FLOORS.TYP.y, 'woojung', 'TYP', assets.createLabelSprite);
  floorSystem.woojung.floorGroups.TYP = wTyp;
  woojung.add(wTyp);
  scene.add(woojung);
}

function buildSmartFarm({ scene, assets, registry }) {
  const farm = new THREE.Group();
  farm.position.set(53, 4.5, 14);
  const farmDeck = new THREE.Mesh(
    new THREE.BoxGeometry(21, 4.5, 24),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })
  );
  farmDeck.position.y = -2.25;
  farm.add(farmDeck);
  registry.addWalkable(farmDeck);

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
  registry.clickableTargets.push(farmBody);
  registry.addColliderMesh(farmBody);

  const farmFrame = new THREE.Mesh(new THREE.BoxGeometry(20.1, 4.85, 22.1), frameMat);
  farmFrame.position.y = 2.4;

  const cropMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 });
  [-5.5, 0, 5.5].forEach((cx) => {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 18), cropMat);
    bed.position.set(cx, 0.8, 0);
    farm.add(bed);
  });

  [-6.6, 0, 6.6].forEach((rx) => {
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 22, 3), glassMat);
    ridge.rotation.x = Math.PI / 2;
    ridge.rotation.z = Math.PI;
    ridge.scale.set(1.15, 0.65, 1);
    ridge.position.set(rx, 5.8, 0);
    farm.add(ridge);
  });

  const sfLbl = assets.createLabelSprite('스마트팜 (첨단유리온실 · 9실)', 'rgba(6,95,70,0.9)', '#ecfdf5', 1);
  sfLbl.position.set(0, 9.5, 0);
  farm.add(farmBody, farmFrame, sfLbl);
  scene.add(farm);
}

export function buildDormsAndSmartFarm(ctx) {
  buildHakbong(ctx);
  buildWoojung(ctx);
  buildSmartFarm(ctx);
}
