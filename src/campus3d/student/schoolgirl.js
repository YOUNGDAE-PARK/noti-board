import * as THREE from 'three';
import {
  createCatGirlFaceTexture,
  createLoftedGeometry,
  createPlaidSkirtTexture,
  createRoundedRectShape,
  createStripedTieTexture,
  createVestTorsoTexture,
} from './geometryAndTextures.js';

function createStudentMaterials(grade) {
  return {
    skinMat: new THREE.MeshStandardMaterial({ color: 0xfde4cf, roughness: 0.7 }),
    faceMat: new THREE.MeshStandardMaterial({ map: createCatGirlFaceTexture(), roughness: 0.68 }),
    hairMat: new THREE.MeshStandardMaterial({ color: 0x221a18, roughness: 0.6 }),
    backCurtainMat: new THREE.MeshStandardMaterial({
      color: 0x221a18,
      roughness: 0.6,
      side: THREE.DoubleSide,
    }),
    shirtMat: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.58 }),
    vestMat: new THREE.MeshStandardMaterial({ map: createVestTorsoTexture(), roughness: 0.82 }),
    skirtMat: new THREE.MeshStandardMaterial({
      map: createPlaidSkirtTexture(),
      roughness: 0.78,
      side: THREE.DoubleSide,
    }),
    sockMat: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.76 }),
    shoeMat: new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.36, metalness: 0.16 }),
    soleMat: new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.85 }),
    goldBuckleMat: new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.75, roughness: 0.25 }),
    bagMat: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 }),
    bagPocketMat: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 }),
    ribbonMat: new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.52 }),
    tieMat: new THREE.MeshStandardMaterial({ map: createStripedTieTexture(grade), roughness: 0.55 }),
  };
}

function buildLoaferShoe(side, materials) {
  const ankle = new THREE.Group();
  ankle.position.set(0, -0.39, 0);

  const soleShape = createRoundedRectShape(0.086, 0.205, 0.038);
  const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 3,
  });
  soleGeo.rotateX(Math.PI / 2);
  const sole = new THREE.Mesh(soleGeo, materials.soleMat);
  sole.position.set(0, -0.018, 0.036);

  const heelShape = createRoundedRectShape(0.078, 0.068, 0.026);
  const heelGeo = new THREE.ExtrudeGeometry(heelShape, { depth: 0.014, bevelEnabled: false });
  heelGeo.rotateX(Math.PI / 2);
  const heel = new THREE.Mesh(heelGeo, materials.soleMat);
  heel.position.set(0, -0.026, -0.03);

  const vampGeo = new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const vamp = new THREE.Mesh(vampGeo, materials.shoeMat);
  vamp.scale.set(0.043, 0.044, 0.1);
  vamp.position.set(0, -0.018, 0.036);

  const ankleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.041, 0.034, 16), materials.shoeMat);
  ankleCollar.position.set(0, 0.004, -0.01);

  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.006, 8, 16, Math.PI), materials.shoeMat);
  strap.rotation.set(-0.45, 0, 0);
  strap.position.set(0, 0.002, 0.045);

  const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0025, 6, 12), materials.goldBuckleMat);
  buckle.position.set(side * 0.032, 0.008, 0.032);
  buckle.rotation.y = Math.PI / 2;

  ankle.add(sole, heel, vamp, ankleCollar, strap, buckle);
  return ankle;
}

function buildArticulatedLeg(side, legGeos, materials) {
  const hip = new THREE.Group();
  hip.position.set(side * 0.084, -0.04, 0);

  const hipJoint = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), materials.skinMat);
  const thigh = new THREE.Mesh(legGeos.thighGeo, materials.skinMat);

  const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 12), materials.skinMat);
  kneeCap.scale.set(0.96, 1.05, 1.02);
  kneeCap.position.set(0, -0.35, 0.003);

  const knee = new THREE.Group();
  knee.position.set(0, -0.35, 0);

  const calfSkin = new THREE.Mesh(legGeos.upperCalfSkinGeo, materials.skinMat);
  const sock = new THREE.Mesh(legGeos.sockGeo, materials.sockMat);

  const sockTopBand = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.0045, 8, 20), materials.sockMat);
  sockTopBand.rotation.x = Math.PI / 2;
  sockTopBand.position.set(0, -0.072, -0.003);

  const ankle = buildLoaferShoe(side, materials);
  knee.add(calfSkin, sock, sockTopBand, ankle);
  hip.add(hipJoint, thigh, kneeCap, knee);

  return { hip, knee, ankle };
}

function buildPleatedSkirt(materials) {
  const skirtPivot = new THREE.Group();
  skirtPivot.position.set(0, 0.09, 0);

  const skirtGeo = createLoftedGeometry(
    [
      { y: -0.255, rx: 0.208, rz: 0.176, zOff: -0.004, pleatAmp: 0.0095, pleatCount: 20 },
      { y: -0.15, rx: 0.178, rz: 0.148, zOff: -0.003, pleatAmp: 0.007, pleatCount: 20 },
      { y: -0.06, rx: 0.146, rz: 0.116, zOff: -0.002, pleatAmp: 0.0035, pleatCount: 20 },
      { y: 0.0, rx: 0.118, rz: 0.085, zOff: 0.0, pleatAmp: 0.001, pleatCount: 20 },
      { y: 0.032, rx: 0.115, rz: 0.082, zOff: 0.0, pleatAmp: 0.0, pleatCount: 0 },
    ],
    80,
    true
  );

  skirtPivot.add(new THREE.Mesh(skirtGeo, materials.skirtMat));
  return skirtPivot;
}

function buildBackpackAndCharms(materials) {
  const backpackGroup = new THREE.Group();

  const bagGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(0.22, 0.28, 0.065), {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.02,
    bevelSegments: 5,
  });
  const bagMain = new THREE.Mesh(bagGeo, materials.bagMat);
  bagMain.position.set(0, 0.215, -0.178);

  const pocketGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(0.165, 0.115, 0.035), {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 4,
  });
  const bagPocket = new THREE.Mesh(pocketGeo, materials.bagPocketMat);
  bagPocket.position.set(0, 0.15, -0.214);

  const bagCharmSlots = {};
  const charmAnchor = new THREE.Group();
  charmAnchor.position.set(0.065, 0.185, -0.232);

  const pinkCharm = new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 10), materials.ribbonMat);
  bagCharmSlots.pink = pinkCharm;

  const neonAtGroup = new THREE.Group();
  const neonMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xdb2777,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  neonAtGroup.add(
    new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.005, 8, 20, Math.PI * 1.75), neonMat),
    new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.004, 8, 16), neonMat)
  );
  neonAtGroup.visible = false;
  bagCharmSlots.atNeon = neonAtGroup;

  const trophyCharm = new THREE.Group();
  const cupCup = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.01, 0.028, 12), materials.goldBuckleMat);
  const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.008, 12), materials.goldBuckleMat);
  cupBase.position.y = -0.018;
  trophyCharm.add(cupCup, cupBase);
  trophyCharm.visible = false;
  bagCharmSlots.trophy = trophyCharm;

  charmAnchor.add(pinkCharm, neonAtGroup, trophyCharm);

  [-0.088, 0.088].forEach((sx) => {
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.385, -0.055),
      new THREE.Vector3(sx * 1.06, 0.392, 0.015),
      new THREE.Vector3(sx * 1.12, 0.32, 0.088),
      new THREE.Vector3(sx * 1.08, 0.195, 0.082),
      new THREE.Vector3(sx * 0.98, 0.12, -0.075),
    ]);
    backpackGroup.add(new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 18, 0.013, 8, false), materials.bagMat));
  });
  backpackGroup.add(bagMain, bagPocket, charmAnchor);

  return { backpackGroup, bagCharmSlots };
}

function buildTorso(materials) {
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.9, 0);

  const torsoGeo = createLoftedGeometry(
    [
      { y: -0.015, rx: 0.122, rz: 0.086, zOff: 0.0 },
      { y: 0.06, rx: 0.112, rz: 0.079, zOff: 0.002 },
      { y: 0.15, rx: 0.124, rz: 0.09, zOff: 0.006 },
      { y: 0.245, rx: 0.136, rz: 0.106, zOff: 0.014 },
      { y: 0.315, rx: 0.138, rz: 0.092, zOff: 0.006 },
      { y: 0.37, rx: 0.15, rz: 0.078, zOff: 0.0 },
      { y: 0.405, rx: 0.098, rz: 0.064, zOff: -0.002 },
      { y: 0.422, rx: 0.056, rz: 0.052, zOff: -0.002 },
    ],
    32,
    true
  );
  const vestMesh = new THREE.Mesh(torsoGeo, materials.vestMat);

  const collarShape = new THREE.Shape();
  collarShape.moveTo(0, 0);
  collarShape.lineTo(0.062, -0.018);
  collarShape.lineTo(0.044, -0.062);
  collarShape.lineTo(0.005, -0.036);
  collarShape.closePath();
  const collarGeo = new THREE.ExtrudeGeometry(collarShape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  });

  const collarL = new THREE.Mesh(collarGeo, materials.shirtMat);
  collarL.position.set(0.012, 0.418, 0.052);
  collarL.rotation.set(0.38, -0.32, -0.1);

  const collarR = new THREE.Mesh(collarGeo, materials.shirtMat);
  collarR.scale.x = -1;
  collarR.position.set(-0.012, 0.418, 0.052);
  collarR.rotation.set(0.38, 0.32, 0.1);

  const tieKnot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), materials.tieMat);
  tieKnot.scale.set(1.05, 1.1, 0.72);
  tieKnot.position.set(0, 0.372, 0.082);

  const tieShape = new THREE.Shape();
  tieShape.moveTo(-0.018, 0);
  tieShape.lineTo(0.018, 0);
  tieShape.lineTo(0.027, -0.145);
  tieShape.lineTo(0, -0.188);
  tieShape.lineTo(-0.027, -0.145);
  tieShape.closePath();
  const tieBladeGeo = new THREE.ExtrudeGeometry(tieShape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.002,
    bevelSegments: 2,
  });
  const tPos = tieBladeGeo.attributes.position;
  const tUv = tieBladeGeo.attributes.uv;
  for (let i = 0; i < tPos.count; i++) {
    const ty = tPos.getY(i);
    const curveZ = Math.sin((-ty / 0.19) * Math.PI * 0.78) * 0.026;
    tPos.setZ(i, tPos.getZ(i) + curveZ);
    tUv.setXY(i, (tPos.getX(i) + 0.03) / 0.06, (ty + 0.19) / 0.19);
  }
  tieBladeGeo.computeVertexNormals();
  const tieBlade = new THREE.Mesh(tieBladeGeo, materials.tieMat);
  tieBlade.position.set(0, 0.362, 0.082);

  const { backpackGroup, bagCharmSlots } = buildBackpackAndCharms(materials);
  torsoPivot.add(vestMesh, collarL, collarR, tieKnot, tieBlade, backpackGroup);

  return { torsoPivot, bagCharmSlots };
}

function buildDetailedHand(side, skinMat) {
  const wrist = new THREE.Group();
  wrist.position.set(0, -0.192, 0);

  const wristJoint = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), skinMat);
  const palmGeo = createLoftedGeometry(
    [
      { y: -0.044, rx: 0.011, rz: 0.021, zOff: 0.001 },
      { y: -0.024, rx: 0.013, rz: 0.022, zOff: 0.002 },
      { y: -0.006, rx: 0.013, rz: 0.018, zOff: 0.0 },
    ],
    16
  );
  const palm = new THREE.Mesh(palmGeo, skinMat);
  palm.userData.noSelfShadow = true;
  wristJoint.userData.noSelfShadow = true;
  wrist.add(wristJoint, palm);

  const thumbBase = new THREE.Group();
  thumbBase.position.set(-side * 0.005, -0.016, 0.016);
  thumbBase.rotation.set(0.52, 0, -side * 0.22);

  const thumbSeg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0062, 0.015, 5, 8), skinMat);
  thumbSeg1.position.y = -0.01;
  thumbSeg1.userData.noSelfShadow = true;

  const thumbDistal = new THREE.Group();
  thumbDistal.position.y = -0.019;
  thumbDistal.rotation.set(-0.18, 0, -side * 0.22);

  const thumbSeg2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0054, 0.013, 5, 8), skinMat);
  thumbSeg2.position.y = -0.008;
  thumbSeg2.userData.noSelfShadow = true;

  thumbDistal.add(thumbSeg2);
  thumbBase.add(thumbSeg1, thumbDistal);
  wrist.add(thumbBase);

  const fingerSpecs = [
    { z: 0.0145, r1: 0.0055, l1: 0.017, r2: 0.0047, l2: 0.014, curl: 0.24, spread: 0.06 },
    { z: 0.005, r1: 0.0057, l1: 0.019, r2: 0.0049, l2: 0.016, curl: 0.3, spread: 0.01 },
    { z: -0.0048, r1: 0.0054, l1: 0.017, r2: 0.0046, l2: 0.015, curl: 0.36, spread: -0.03 },
    { z: -0.014, r1: 0.0047, l1: 0.013, r2: 0.004, l2: 0.012, curl: 0.44, spread: -0.08 },
  ];

  const fingerPivots = fingerSpecs.map((f) => {
    const knuckle = new THREE.Group();
    knuckle.position.set(0, -0.042, f.z);
    knuckle.rotation.set(f.spread, 0, -side * f.curl);

    const seg1 = new THREE.Mesh(new THREE.CapsuleGeometry(f.r1, f.l1, 5, 8), skinMat);
    seg1.position.y = -(f.l1 * 0.5 + 0.003);
    seg1.userData.noSelfShadow = true;

    const midJoint = new THREE.Group();
    midJoint.position.y = -(f.l1 + 0.005);
    midJoint.rotation.z = -side * (f.curl * 1.15);

    const seg2 = new THREE.Mesh(new THREE.CapsuleGeometry(f.r2, f.l2, 5, 8), skinMat);
    seg2.position.y = -(f.l2 * 0.5 + 0.002);
    seg2.userData.noSelfShadow = true;

    midJoint.add(seg2);
    knuckle.add(seg1, midJoint);
    wrist.add(knuckle);
    return { knuckle, midJoint, baseCurl: f.curl };
  });

  return { wrist, fingerPivots };
}

function buildArticulatedArm(side, armGeos, materials) {
  const shoulder = new THREE.Group();
  shoulder.position.set(side * 0.15, 0.365, 0);

  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 12), materials.shirtMat);
  const upperArm = new THREE.Mesh(armGeos.upperArmGeo, materials.shirtMat);

  const elbowSphere = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), materials.shirtMat);
  elbowSphere.position.y = -0.205;

  const elbow = new THREE.Group();
  elbow.position.set(0, -0.205, 0);

  const forearm = new THREE.Mesh(armGeos.forearmGeo, materials.shirtMat);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.028, 16), materials.shirtMat);
  cuff.position.y = -0.182;

  const cuffButton = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 8), materials.bagMat);
  cuffButton.position.set(side * 0.036, -0.182, -0.012);

  const hand = buildDetailedHand(side, materials.skinMat);
  elbow.add(forearm, cuff, cuffButton, hand.wrist);
  shoulder.add(shoulderCap, upperArm, elbowSphere, elbow);

  return { shoulder, elbow, hand, side };
}

function buildHeadAccessories(materials) {
  const headItemSlots = {};

  const catEarsGroup = new THREE.Group();
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45 });
  const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.55 });
  const headBand = new THREE.Mesh(new THREE.TorusGeometry(0.146, 0.008, 8, 24, Math.PI * 1.05), bandMat);
  headBand.position.set(0, 0.182, 0.005);
  headBand.rotation.z = -Math.PI * 0.025;
  catEarsGroup.add(headBand);

  [-1, 1].forEach((side) => {
    const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.078, 4), bandMat);
    earOuter.position.set(side * 0.088, 0.328, 0.018);
    earOuter.rotation.set(0.12, side * 0.35, -side * 0.32);
    earOuter.userData.noSelfShadow = true;

    const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.052, 4), innerEarMat);
    earInner.position.set(side * 0.086, 0.324, 0.028);
    earInner.rotation.set(0.12, side * 0.35, -side * 0.32);
    earInner.userData.noSelfShadow = true;

    catEarsGroup.add(earOuter, earInner);
  });
  catEarsGroup.visible = false;
  headItemSlots.catEars = catEarsGroup;

  const headsetGroup = new THREE.Group();
  const cyberMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const hsBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.152, 0.012, 8, 24, Math.PI * 1.08),
    materials.bagPocketMat
  );
  hsBand.position.set(0, 0.182, 0.0);
  hsBand.rotation.z = -Math.PI * 0.04;
  headsetGroup.add(hsBand);

  [-1, 1].forEach((side) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.026, 16), materials.bagPocketMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(side * 0.146, 0.168, 0.002);
    cup.userData.noSelfShadow = true;

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.005, 8, 16), cyberMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(side * 0.16, 0.168, 0.002);
    ring.userData.noSelfShadow = true;

    headsetGroup.add(cup, ring);
  });
  const micBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.095, 8), materials.bagPocketMat);
  micBoom.position.set(-0.125, 0.132, 0.055);
  micBoom.rotation.set(1.15, 0.35, 0.2);
  headsetGroup.add(micBoom);
  headsetGroup.visible = false;
  headItemSlots.headset = headsetGroup;

  const crownGroup = new THREE.Group();
  const crownRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.048, 0.038, 12),
    materials.goldBuckleMat
  );
  crownRing.position.set(0, 0.338, 0.012);
  crownRing.userData.noSelfShadow = true;
  crownGroup.add(crownRing);

  for (let p = 0; p < 5; p++) {
    const ang = (p / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.032, 6), materials.goldBuckleMat);
    spike.position.set(Math.sin(ang) * 0.05, 0.368, 0.012 + Math.cos(ang) * 0.05);
    spike.userData.noSelfShadow = true;
    crownGroup.add(spike);
  }
  const crownGem = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), materials.ribbonMat);
  crownGem.position.set(0, 0.34, 0.064);
  crownGroup.add(crownGem);
  crownGroup.visible = false;
  headItemSlots.crown = crownGroup;

  return headItemSlots;
}

function buildHeadAndHair(materials) {
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.415, -0.002);

  const neckGeo = createLoftedGeometry(
    [
      { y: 0.0, rx: 0.05, rz: 0.048 },
      { y: 0.04, rx: 0.043, rz: 0.043 },
      { y: 0.08, rx: 0.045, rz: 0.045 },
    ],
    16
  );
  const neck = new THREE.Mesh(neckGeo, materials.skinMat);
  neck.userData.noSelfShadow = true;

  const headGeo = new THREE.SphereGeometry(1, 36, 28);
  headGeo.rotateY(-Math.PI / 2);
  const hPos = headGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    let vx = hPos.getX(i);
    const vy = hPos.getY(i);
    let vz = hPos.getZ(i);
    if (vy < 0) {
      const t = -vy;
      vx *= 1 - 0.25 * Math.pow(t, 1.35);
      vz *= 1 - 0.12 * Math.pow(t, 1.4);
      if (vz > 0) vz += 0.04 * (1 - t) * t;
    }
    hPos.setXYZ(i, vx * 0.134, vy * 0.142, vz * 0.128);
  }
  headGeo.computeVertexNormals();

  const head = new THREE.Mesh(headGeo, materials.faceMat);
  head.position.y = 0.172;
  head.userData.noSelfShadow = true;

  [-0.126, 0.126].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.023, 10, 10), materials.skinMat);
    ear.scale.set(0.55, 1.05, 0.75);
    ear.position.set(ex, 0.166, -0.006);
    ear.userData.noSelfShadow = true;
    headPivot.add(ear);
  });

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.144, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.54),
    materials.hairMat
  );
  hairCrown.scale.set(1.01, 1.03, 1.02);
  hairCrown.position.set(0, 0.182, -0.008);
  hairCrown.rotation.x = -0.44;
  hairCrown.userData.noSelfShadow = true;

  const bangsGroup = new THREE.Group();
  const bangSpecs = [
    { x: -0.07, y: 0.25, z: 0.088, rx: Math.PI - 0.48, ry: -0.36, rz: 0.2, len: 0.076, r: 0.019 },
    { x: -0.035, y: 0.256, z: 0.102, rx: Math.PI - 0.5, ry: -0.18, rz: 0.1, len: 0.076, r: 0.018 },
    { x: 0.004, y: 0.258, z: 0.106, rx: Math.PI - 0.5, ry: 0.02, rz: -0.04, len: 0.07, r: 0.016 },
    { x: 0.039, y: 0.256, z: 0.101, rx: Math.PI - 0.5, ry: 0.2, rz: -0.12, len: 0.076, r: 0.018 },
    { x: 0.072, y: 0.248, z: 0.087, rx: Math.PI - 0.48, ry: 0.38, rz: -0.22, len: 0.078, r: 0.019 },
  ];
  bangSpecs.forEach((b) => {
    const strand = new THREE.Mesh(new THREE.ConeGeometry(b.r, b.len, 10), materials.hairMat);
    strand.scale.set(1.15, 1.0, 0.5);
    strand.position.set(b.x, b.y, b.z);
    strand.rotation.set(b.rx, b.ry, b.rz);
    strand.userData.noSelfShadow = true;
    bangsGroup.add(strand);
  });

  [-1, 1].forEach((side) => {
    const cheekLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.023, 0.19, 6, 12), materials.hairMat);
    cheekLock.scale.set(0.76, 1.0, 1.05);
    cheekLock.position.set(side * 0.122, 0.116, 0.034);
    cheekLock.rotation.set(0.1, 0, side * 0.05);
    cheekLock.userData.noSelfShadow = true;

    const frontShoulderLock = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.25, 10), materials.hairMat);
    frontShoulderLock.scale.set(0.86, 1.0, 0.75);
    frontShoulderLock.position.set(side * 0.106, -0.012, 0.092);
    frontShoulderLock.rotation.set(Math.PI - 0.18, 0, -side * 0.07);
    frontShoulderLock.userData.noSelfShadow = true;

    headPivot.add(cheekLock, frontShoulderLock);
  });

  const longHairPivot = new THREE.Group();
  longHairPivot.position.set(0, 0.182, -0.022);

  const backCurtain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.136, 0.17, 0.36, 20, 1, true, Math.PI * 0.56, Math.PI * 0.88),
    materials.backCurtainMat
  );
  backCurtain.position.set(0, -0.145, -0.012);
  backCurtain.rotation.x = 0.08;
  backCurtain.userData.noSelfShadow = true;
  longHairPivot.add(backCurtain);

  for (let i = 0; i < 7; i++) {
    const ratio = i / 6;
    const theta = Math.PI * (0.6 + ratio * 0.8);
    const lx = Math.sin(theta) * 0.132;
    const lz = Math.cos(theta) * 0.13 - 0.01;
    const lockLen = 0.27 + (1 - Math.abs(ratio - 0.5) * 1.4) * 0.05;
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, lockLen, 6, 12), materials.hairMat);
    lock.scale.set(0.95, 1.0, 0.82);
    lock.position.set(lx, -0.14 - (1 - Math.abs(ratio - 0.5)) * 0.02, lz);
    lock.rotation.x = 0.1;
    lock.rotation.z = (ratio - 0.5) * 0.14;
    lock.userData.noSelfShadow = true;
    longHairPivot.add(lock);
  }

  const hairClip = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.009, 0.011), materials.ribbonMat);
  hairClip.position.set(-0.106, 0.212, 0.084);
  hairClip.rotation.set(0.15, -0.55, 0.28);
  hairClip.userData.noSelfShadow = true;

  const headItemSlots = buildHeadAccessories(materials);
  headPivot.add(
    neck,
    head,
    hairCrown,
    bangsGroup,
    longHairPivot,
    hairClip,
    headItemSlots.catEars,
    headItemSlots.headset,
    headItemSlots.crown
  );

  return { headPivot, longHairPivot, headItemSlots };
}

function setFingerCurl(armObj, extraCurl, damp) {
  const s = armObj.side;
  armObj.hand.fingerPivots.forEach((fp) => {
    const target = -s * (fp.baseCurl + extraCurl);
    fp.knuckle.rotation.z = THREE.MathUtils.lerp(fp.knuckle.rotation.z, target, damp);
    fp.midJoint.rotation.z = THREE.MathUtils.lerp(fp.midJoint.rotation.z, target * 1.15, damp);
  });
}

function createStudentPoseAnimator(rig) {
  let walkPhase = 0;
  let idleTime = 0;

  const { bodyRig, pelvisPivot, skirtPivot, torsoPivot, headPivot, longHairPivot, leftLeg, rightLeg, leftArm, rightArm } = rig;

  function applySittingPose(damp) {
    const breath = Math.sin(idleTime * 2.0);
    pelvisPivot.position.y = THREE.MathUtils.lerp(pelvisPivot.position.y, 0.5, damp);
    torsoPivot.position.y = THREE.MathUtils.lerp(torsoPivot.position.y, 0.58 + breath * 0.004, damp);
    bodyRig.position.y = THREE.MathUtils.lerp(bodyRig.position.y, 0, damp);

    leftLeg.hip.rotation.x = THREE.MathUtils.lerp(leftLeg.hip.rotation.x, -1.48, damp);
    rightLeg.hip.rotation.x = THREE.MathUtils.lerp(rightLeg.hip.rotation.x, -1.48, damp);
    leftLeg.knee.rotation.x = THREE.MathUtils.lerp(leftLeg.knee.rotation.x, 1.48, damp);
    rightLeg.knee.rotation.x = THREE.MathUtils.lerp(rightLeg.knee.rotation.x, 1.48, damp);
    leftLeg.ankle.rotation.x = THREE.MathUtils.lerp(leftLeg.ankle.rotation.x, 0, damp);
    rightLeg.ankle.rotation.x = THREE.MathUtils.lerp(rightLeg.ankle.rotation.x, 0, damp);

    leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, -0.45, damp);
    rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, -0.45, damp);
    leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, 0.08, damp);
    rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, -0.08, damp);
    leftArm.elbow.rotation.x = THREE.MathUtils.lerp(leftArm.elbow.rotation.x, -0.65, damp);
    rightArm.elbow.rotation.x = THREE.MathUtils.lerp(rightArm.elbow.rotation.x, -0.65, damp);

    skirtPivot.rotation.x = THREE.MathUtils.lerp(skirtPivot.rotation.x, -0.45, damp);
    torsoPivot.rotation.x = THREE.MathUtils.lerp(torsoPivot.rotation.x, -0.03, damp);
    headPivot.rotation.z = Math.sin(idleTime * 1.1) * 0.02;
  }

  function applyAirbornePose(dt, velY) {
    const airDamp = Math.min(1, dt * 14);
    const rising = velY > 0.2;
    leftLeg.hip.rotation.x = THREE.MathUtils.lerp(leftLeg.hip.rotation.x, rising ? -0.52 : -0.22, airDamp);
    rightLeg.hip.rotation.x = THREE.MathUtils.lerp(rightLeg.hip.rotation.x, rising ? 0.26 : -0.1, airDamp);
    leftLeg.knee.rotation.x = THREE.MathUtils.lerp(leftLeg.knee.rotation.x, rising ? 0.85 : 0.35, airDamp);
    rightLeg.knee.rotation.x = THREE.MathUtils.lerp(rightLeg.knee.rotation.x, rising ? 0.62 : 0.28, airDamp);
    leftLeg.ankle.rotation.x = THREE.MathUtils.lerp(leftLeg.ankle.rotation.x, 0.22, airDamp);
    rightLeg.ankle.rotation.x = THREE.MathUtils.lerp(rightLeg.ankle.rotation.x, 0.22, airDamp);

    leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, -0.35, airDamp);
    rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, -0.35, airDamp);
    leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, 0.48, airDamp);
    rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, -0.48, airDamp);
    leftArm.elbow.rotation.x = THREE.MathUtils.lerp(leftArm.elbow.rotation.x, -0.52, airDamp);
    rightArm.elbow.rotation.x = THREE.MathUtils.lerp(rightArm.elbow.rotation.x, -0.52, airDamp);

    torsoPivot.position.y = THREE.MathUtils.lerp(torsoPivot.position.y, 0.9, airDamp);
    torsoPivot.rotation.x = THREE.MathUtils.lerp(torsoPivot.rotation.x, rising ? -0.05 : 0.08, airDamp);
    longHairPivot.rotation.x = THREE.MathUtils.lerp(longHairPivot.rotation.x, rising ? 0.24 : 0.38, airDamp);
  }

  function applyWalkingPose(dt, damp, clampedStrength, isRunning) {
    const freq = (isRunning ? 11.2 : 7.4) * (0.48 + 0.52 * clampedStrength);
    walkPhase += dt * freq;

    const s = Math.sin(walkPhase);
    const c = Math.cos(walkPhase);
    const c2 = Math.abs(c);

    const hipAmp = (isRunning ? 0.68 : 0.42) * clampedStrength;
    leftLeg.hip.rotation.x = s * hipAmp;
    rightLeg.hip.rotation.x = -s * hipAmp;

    const kneeMax = (isRunning ? 1.08 : 0.56) * clampedStrength;
    const stanceCushion = 0.07 * clampedStrength;
    leftLeg.knee.rotation.x = stanceCushion + Math.pow(Math.max(0, -c), 1.2) * kneeMax;
    rightLeg.knee.rotation.x = stanceCushion + Math.pow(Math.max(0, c), 1.2) * kneeMax;

    leftLeg.ankle.rotation.x = -leftLeg.hip.rotation.x * 0.35 - leftLeg.knee.rotation.x * 0.25;
    rightLeg.ankle.rotation.x = -rightLeg.hip.rotation.x * 0.35 - rightLeg.knee.rotation.x * 0.25;

    const armAmp = (isRunning ? 0.64 : 0.36) * clampedStrength;
    leftArm.shoulder.rotation.x = -s * armAmp;
    rightArm.shoulder.rotation.x = s * armAmp;
    leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, 0.12, damp);
    rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, -0.12, damp);

    const baseElbow = isRunning ? -0.78 : -0.28;
    const elbowSwing = isRunning ? 0.28 : 0.16;
    leftArm.elbow.rotation.x = baseElbow - Math.max(0, s) * elbowSwing * clampedStrength;
    rightArm.elbow.rotation.x = baseElbow - Math.max(0, -s) * elbowSwing * clampedStrength;

    const extraCurl = isRunning ? 0.38 : 0.08;
    setFingerCurl(leftArm, extraCurl, damp);
    setFingerCurl(rightArm, extraCurl, damp);

    pelvisPivot.rotation.y = s * 0.08 * clampedStrength;
    pelvisPivot.rotation.z = -s * 0.035 * clampedStrength;
    skirtPivot.rotation.z = s * 0.045 * clampedStrength;

    bodyRig.position.y = (c2 - 0.35) * (isRunning ? 0.048 : 0.022) * clampedStrength;
    torsoPivot.position.y = THREE.MathUtils.lerp(torsoPivot.position.y, 0.9, damp);
    torsoPivot.rotation.x = THREE.MathUtils.lerp(torsoPivot.rotation.x, isRunning ? 0.12 : 0.03, damp);
    torsoPivot.rotation.y = -s * 0.085 * clampedStrength;
    torsoPivot.rotation.z = s * 0.025 * clampedStrength;

    headPivot.rotation.y = s * 0.04 * clampedStrength;
    headPivot.rotation.z = THREE.MathUtils.lerp(headPivot.rotation.z, 0, damp);
    longHairPivot.rotation.x = 0.07 + c2 * (isRunning ? 0.18 : 0.08);
    longHairPivot.rotation.z = s * 0.06 * clampedStrength;
  }

  function applyIdlePose(damp) {
    leftLeg.hip.rotation.x = THREE.MathUtils.lerp(leftLeg.hip.rotation.x, 0.02, damp);
    rightLeg.hip.rotation.x = THREE.MathUtils.lerp(rightLeg.hip.rotation.x, -0.02, damp);
    leftLeg.knee.rotation.x = THREE.MathUtils.lerp(leftLeg.knee.rotation.x, 0.04, damp);
    rightLeg.knee.rotation.x = THREE.MathUtils.lerp(rightLeg.knee.rotation.x, 0.03, damp);
    leftLeg.ankle.rotation.x = THREE.MathUtils.lerp(leftLeg.ankle.rotation.x, -0.04, damp);
    rightLeg.ankle.rotation.x = THREE.MathUtils.lerp(rightLeg.ankle.rotation.x, -0.01, damp);

    const breath = Math.sin(idleTime * 2.2);
    leftArm.shoulder.rotation.x = THREE.MathUtils.lerp(leftArm.shoulder.rotation.x, 0.05 + breath * 0.015, damp);
    rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(rightArm.shoulder.rotation.x, 0.05 - breath * 0.015, damp);
    leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, 0.115, damp);
    rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, -0.115, damp);

    leftArm.elbow.rotation.x = THREE.MathUtils.lerp(leftArm.elbow.rotation.x, -0.22, damp);
    rightArm.elbow.rotation.x = THREE.MathUtils.lerp(rightArm.elbow.rotation.x, -0.2, damp);

    setFingerCurl(leftArm, 0.02 * breath, damp);
    setFingerCurl(rightArm, -0.02 * breath, damp);

    pelvisPivot.rotation.y = THREE.MathUtils.lerp(pelvisPivot.rotation.y, 0.03, damp);
    pelvisPivot.rotation.z = THREE.MathUtils.lerp(pelvisPivot.rotation.z, -0.015, damp);
    skirtPivot.rotation.z = THREE.MathUtils.lerp(skirtPivot.rotation.z, 0, damp);

    bodyRig.position.y = THREE.MathUtils.lerp(bodyRig.position.y, 0, damp);
    torsoPivot.position.y = 0.9 + breath * 0.006;
    torsoPivot.rotation.x = THREE.MathUtils.lerp(torsoPivot.rotation.x, 0, damp);
    torsoPivot.rotation.y = THREE.MathUtils.lerp(torsoPivot.rotation.y, -0.02, damp);
    torsoPivot.rotation.z = THREE.MathUtils.lerp(torsoPivot.rotation.z, 0.01, damp);

    headPivot.rotation.y = THREE.MathUtils.lerp(headPivot.rotation.y, 0.02, damp);
    headPivot.rotation.z = Math.sin(idleTime * 1.2) * 0.022;
    longHairPivot.rotation.x = THREE.MathUtils.lerp(longHairPivot.rotation.x, 0.03 + breath * 0.012, damp);
    longHairPivot.rotation.z = THREE.MathUtils.lerp(longHairPivot.rotation.z, 0, damp);
  }

  return function updatePose(dt, moveStrength = 0, isRunning = false, extraState = {}) {
    const { airborne = false, velY = 0, sitting = false } = extraState;
    const clampedStrength = THREE.MathUtils.clamp(moveStrength, 0, 1);
    const damp = Math.min(1, dt * 11);
    idleTime += dt;

    if (sitting) {
      applySittingPose(damp);
      return;
    }

    pelvisPivot.position.y = THREE.MathUtils.lerp(pelvisPivot.position.y, 0.82, damp);
    skirtPivot.rotation.x = THREE.MathUtils.lerp(skirtPivot.rotation.x, 0, damp);

    if (airborne) {
      applyAirbornePose(dt, velY);
    } else if (clampedStrength > 0.02) {
      applyWalkingPose(dt, damp, clampedStrength, isRunning);
    } else {
      applyIdlePose(damp);
    }
  };
}

/**
 * 디미고 동복 여학생 캐릭터 생성 (총 키 ≈ 1.66m, 발바닥 = y:0, 정면 = +Z)
 */
export function createSchoolgirl({ grade = 1 } = {}) {
  const root = new THREE.Group();
  root.name = 'DimigoStudent';

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  const materials = createStudentMaterials(grade);

  const pelvisPivot = new THREE.Group();
  pelvisPivot.position.set(0, 0.82, 0);
  bodyRig.add(pelvisPivot);

  const legGeos = {
    thighGeo: createLoftedGeometry(
      [
        { y: -0.35, rx: 0.044, rz: 0.047, zOff: 0.002 },
        { y: -0.24, rx: 0.052, rz: 0.055, zOff: 0.004 },
        { y: -0.11, rx: 0.061, rz: 0.065, zOff: 0.003 },
        { y: 0.01, rx: 0.065, rz: 0.069, zOff: 0.0 },
      ],
      20
    ),
    upperCalfSkinGeo: createLoftedGeometry(
      [
        { y: -0.075, rx: 0.045, rz: 0.047, zOff: -0.003 },
        { y: -0.035, rx: 0.043, rz: 0.045, zOff: -0.001 },
        { y: 0.0, rx: 0.044, rz: 0.046, zOff: 0.001 },
      ],
      18
    ),
    sockGeo: createLoftedGeometry(
      [
        { y: -0.39, rx: 0.033, rz: 0.037, zOff: -0.002 },
        { y: -0.3, rx: 0.037, rz: 0.04, zOff: -0.004 },
        { y: -0.17, rx: 0.048, rz: 0.051, zOff: -0.008 },
        { y: -0.1, rx: 0.049, rz: 0.051, zOff: -0.006 },
        { y: -0.07, rx: 0.046, rz: 0.048, zOff: -0.003 },
      ],
      20
    ),
  };

  const leftLeg = buildArticulatedLeg(1, legGeos, materials);
  const rightLeg = buildArticulatedLeg(-1, legGeos, materials);
  const skirtPivot = buildPleatedSkirt(materials);
  pelvisPivot.add(leftLeg.hip, rightLeg.hip, skirtPivot);

  const { torsoPivot, bagCharmSlots } = buildTorso(materials);
  bodyRig.add(torsoPivot);

  const armGeos = {
    upperArmGeo: createLoftedGeometry(
      [
        { y: -0.205, rx: 0.039, rz: 0.04 },
        { y: -0.1, rx: 0.044, rz: 0.045 },
        { y: 0.005, rx: 0.047, rz: 0.048 },
      ],
      16
    ),
    forearmGeo: createLoftedGeometry(
      [
        { y: -0.175, rx: 0.034, rz: 0.036 },
        { y: -0.085, rx: 0.038, rz: 0.04 },
        { y: 0.0, rx: 0.039, rz: 0.04 },
      ],
      16
    ),
  };
  const leftArm = buildArticulatedArm(1, armGeos, materials);
  const rightArm = buildArticulatedArm(-1, armGeos, materials);
  torsoPivot.add(leftArm.shoulder, rightArm.shoulder);

  const { headPivot, longHairPivot, headItemSlots } = buildHeadAndHair(materials);
  torsoPivot.add(headPivot);

  const hitMeshes = [];
  bodyRig.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = !obj.userData.noSelfShadow;
      obj.userData.isStudent = true;
      hitMeshes.push(obj);
    }
  });

  const update = createStudentPoseAnimator({
    bodyRig,
    pelvisPivot,
    skirtPivot,
    torsoPivot,
    headPivot,
    longHairPivot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
  });

  function setYaw(targetYaw, dt) {
    let diff = targetYaw - root.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    root.rotation.y += diff * Math.min(1, dt * 12);
  }

  function setGrade(nextGrade) {
    const oldTex = materials.tieMat.map;
    materials.tieMat.map = createStripedTieTexture(nextGrade);
    materials.tieMat.needsUpdate = true;
    if (oldTex) oldTex.dispose();
  }

  function setCustomization({ tieGrade, headItem, bagCharm } = {}) {
    if (tieGrade !== undefined) {
      setGrade(tieGrade);
    }
    if (headItem !== undefined) {
      Object.entries(headItemSlots).forEach(([k, grp]) => {
        grp.visible = k === headItem;
      });
    }
    if (bagCharm !== undefined) {
      Object.entries(bagCharmSlots).forEach(([k, grp]) => {
        grp.visible = k === bagCharm;
      });
    }
  }

  return {
    root,
    hitMeshes,
    update,
    setYaw,
    setGrade,
    setCustomization,
  };
}
