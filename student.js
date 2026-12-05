import * as THREE from 'three';

const GRADE_TIE_PALETTES = {
  1: { base: '#be185d', stripe1: '#f472b6', stripe2: '#fdf2f8' }, // 1학년: 디미고 마젠타 계열
  2: { base: '#1d4ed8', stripe1: '#60a5fa', stripe2: '#eff6ff' }, // 2학년: 블루 계열
  3: { base: '#15803d', stripe1: '#4ade80', stripe2: '#f0fdf4' }, // 3학년: 그린 계열
  4: { base: '#b45309', stripe1: '#fbbf24', stripe2: '#fef9c3' }, // 마스터: 황금 스트라이프
};

/**
 * 단면 링 배열을 부드럽게 연결해 레고/각진 박스 느낌 없는 유기적 곡면 메시를 생성하는 로프트 빌더
 * rings: [{ y, rx, rz, zOff=0, xOff=0, pleatAmp=0, pleatCount=0 }]
 */
function createLoftedGeometry(rings, radialSegments = 28, capEnds = true) {
  const ringCount = rings.length;
  const cols = radialSegments + 1;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let r = 0; r < ringCount; r++) {
    const {
      y,
      rx,
      rz,
      zOff = 0,
      xOff = 0,
      pleatAmp = 0,
      pleatCount = 0,
    } = rings[r];
    const v = ringCount > 1 ? r / (ringCount - 1) : 0;

    for (let s = 0; s <= radialSegments; s++) {
      const u = s / radialSegments;
      // u = 0.5가 정면(+Z)이 되도록 각도 설정 (이음매 u=0/1은 등 뒤 -Z에 위치)
      const theta = (u - 0.5) * Math.PI * 2;
      const pleat = pleatCount > 0 ? Math.cos(theta * pleatCount) * pleatAmp : 0;
      const px = xOff + Math.sin(theta) * (rx + pleat);
      const pz = zOff + Math.cos(theta) * (rz + pleat);

      positions.push(px, y, pz);
      uvs.push(u, v);
    }
  }

  for (let r = 0; r < ringCount - 1; r++) {
    for (let s = 0; s < radialSegments; s++) {
      const a = r * cols + s;
      const b = (r + 1) * cols + s;
      const c = (r + 1) * cols + (s + 1);
      const d = r * cols + (s + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  if (capEnds && ringCount >= 2) {
    // 하단 캡
    const bCenterIdx = positions.length / 3;
    positions.push(rings[0].xOff || 0, rings[0].y, rings[0].zOff || 0);
    uvs.push(0.5, 0);
    for (let s = 0; s < radialSegments; s++) {
      indices.push(bCenterIdx, s, s + 1);
    }
    // 상단 캡
    const topR = ringCount - 1;
    const tCenterIdx = positions.length / 3;
    positions.push(rings[topR].xOff || 0, rings[topR].y, rings[topR].zOff || 0);
    uvs.push(0.5, 1);
    const base = topR * cols;
    for (let s = 0; s < radialSegments; s++) {
      indices.push(tCenterIdx, base + s + 1, base + s);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createPlaidSkirtTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 256);

  // 세로 타탄 패턴 & 플리츠 골 음영
  for (let x = 0; x < 512; x += 25.6) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
    ctx.fillRect(x, 0, 7, 256);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.fillRect(x + 12, 0, 3, 256);
    ctx.fillStyle = 'rgba(219, 39, 119, 0.36)';
    ctx.fillRect(x + 18, 0, 2, 256);
  }

  // 가로 체크 라인 + 상단 허리 벨트단
  [54, 118, 182].forEach((y, idx) => {
    ctx.fillStyle = idx === 0 ? 'rgba(244, 114, 182, 0.45)' : 'rgba(203, 213, 225, 0.22)';
    ctx.fillRect(0, y, 512, idx === 0 ? 4 : 2.5);
  });
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 24);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * 차콜 니트 조끼 + V넥 화이트 블라우스 + 시보리 라인을 자연스럽게 결합한 상체 텍스처 (u=0.5가 가슴 정중앙)
 */
function createVestTorsoTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // 차콜 그레이 니트 베이스
  ctx.fillStyle = '#2d3748';
  ctx.fillRect(0, 0, 512, 512);

  // 미세한 니트 세로 골 조직감
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  for (let x = 0; x < 512; x += 6) {
    ctx.fillRect(x, 0, 2, 512);
  }

  // 하단 허리 시보리 밴드 (canvas 하단 = v:0)
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 456, 512, 56);
  ctx.fillStyle = 'rgba(248, 250, 252, 0.55)';
  ctx.fillRect(0, 462, 512, 4);

  // 정면(x=256) V넥 화이트 셔츠 오픈 영역 (canvas 상단 = v:1 어깨·목)
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(206, 0);
  ctx.lineTo(306, 0);
  ctx.lineTo(256, 215);
  ctx.closePath();
  ctx.fill();

  // V넥 시보리 화이트&마젠타 포인트 테두리
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(204, 0);
  ctx.lineTo(256, 218);
  ctx.lineTo(308, 0);
  ctx.stroke();

  ctx.strokeStyle = '#f472b6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(208, 0);
  ctx.lineTo(256, 208);
  ctx.lineTo(304, 0);
  ctx.stroke();

  // 왼쪽 가슴 작은 디미고 핑크 엠블럼 자수 포인트
  ctx.strokeStyle = '#ec4899';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(294, 178, 9, 0.2, Math.PI * 1.85);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStripedTieTexture(grade = 1) {
  const pal = GRADE_TIE_PALETTES[grade] || GRADE_TIE_PALETTES[1];
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = pal.base;
  ctx.fillRect(0, 0, 64, 128);

  for (let y = -64; y < 192; y += 22) {
    ctx.strokeStyle = pal.stripe1;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-8, y);
    ctx.lineTo(72, y + 48);
    ctx.stroke();

    ctx.strokeStyle = pal.stripe2;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, y + 7);
    ctx.lineTo(72, y + 55);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 고양이상(눈꼬리가 살짝 올라간 아몬드형 눈매 + 윙 아이라인 + 은은한 볼터치 + 귀여운 미소) 얼굴 텍스처
 */
function createCatGirlFaceTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#fde4cf';
  ctx.fillRect(0, 0, 1024, 512);

  const topShade = ctx.createLinearGradient(0, 120, 0, 215);
  topShade.addColorStop(0, 'rgba(180, 118, 96, 0.22)');
  topShade.addColorStop(1, 'rgba(253, 228, 207, 0)');
  ctx.fillStyle = topShade;
  ctx.fillRect(360, 120, 304, 95);

  [-74, 74].forEach((ox) => {
    const bx = 512 + ox;
    const by = 292;
    const grad = ctx.createRadialGradient(bx, by, 3, bx, by, 36);
    grad.addColorStop(0, 'rgba(251, 113, 133, 0.42)');
    grad.addColorStop(0.55, 'rgba(253, 164, 175, 0.20)');
    grad.addColorStop(1, 'rgba(253, 228, 207, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(bx, by, 38, 25, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  const drawCatEye = (side) => {
    const cx = 512 + side * 56;
    const cy = 258;
    const innerX = cx - side * 26;
    const innerY = cy + 5;
    const outerX = cx + side * 28;
    const outerY = cy - 6;

    ctx.save();

    ctx.strokeStyle = 'rgba(124, 77, 62, 0.45)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(innerX + side * 4, innerY - 14);
    ctx.quadraticCurveTo(cx + side * 2, cy - 28, outerX - side * 2, outerY - 12);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(innerX, innerY);
    ctx.bezierCurveTo(
      cx - side * 12, cy - 21,
      cx + side * 12, cy - 24,
      outerX, outerY
    );
    ctx.bezierCurveTo(
      cx + side * 14, cy + 16,
      cx - side * 10, cy + 17,
      innerX, innerY
    );
    ctx.closePath();

    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
    ctx.fillRect(cx - 36, cy - 28, 72, 13);

    const irisX = cx - side * 1.5;
    const irisY = cy + 1;
    const irisGrad = ctx.createLinearGradient(irisX, irisY - 19, irisX, irisY + 19);
    irisGrad.addColorStop(0.0, '#181110');
    irisGrad.addColorStop(0.45, '#432822');
    irisGrad.addColorStop(0.82, '#8b4c42');
    irisGrad.addColorStop(1.0, '#d48c84');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(irisX, irisY, 16.5, 18.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#140e0d';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = '#0f0a09';
    ctx.beginPath();
    ctx.ellipse(irisX, irisY + 1, 6.8, 8.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(253, 224, 215, 0.55)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(irisX, irisY + 2, 11.5, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(irisX - 6.5, irisY - 7.5, 5.2, 4.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(irisX + 6.5, irisY + 6.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#181110';
    ctx.lineWidth = 5.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(innerX - side * 1, innerY + 1);
    ctx.bezierCurveTo(
      cx - side * 12, cy - 22,
      cx + side * 12, cy - 25,
      outerX, outerY
    );
    ctx.stroke();

    ctx.fillStyle = '#181110';
    ctx.beginPath();
    ctx.moveTo(outerX - side * 4, outerY - 2);
    ctx.quadraticCurveTo(outerX + side * 5, outerY - 5, outerX + side * 12, outerY - 11);
    ctx.quadraticCurveTo(outerX + side * 6, outerY + 1, outerX - side * 2, outerY + 3);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(92, 54, 44, 0.50)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16);
    ctx.quadraticCurveTo(cx + side * 14, cy + 15, outerX - side * 2, outerY + 3);
    ctx.stroke();

    ctx.strokeStyle = '#291f1d';
    ctx.lineWidth = 4.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(innerX + side * 2, cy - 32);
    ctx.quadraticCurveTo(cx + side * 4, cy - 41, outerX + side * 7, cy - 36);
    ctx.stroke();

    ctx.restore();
  };

  drawCatEye(-1);
  drawCatEye(1);

  ctx.fillStyle = 'rgba(186, 112, 90, 0.58)';
  ctx.beginPath();
  ctx.ellipse(512, 286, 2.4, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(244, 114, 148, 0.34)';
  ctx.beginPath();
  ctx.ellipse(512, 315, 12, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#be4b62';
  ctx.lineWidth = 3.0;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(496, 311);
  ctx.quadraticCurveTo(504, 318, 512, 313.5);
  ctx.quadraticCurveTo(520, 318, 528, 311);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createRoundedRectShape(w, h, r) {
  const sh = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  sh.moveTo(-hw + r, -hh);
  sh.lineTo(hw - r, -hh);
  sh.quadraticCurveTo(hw, -hh, hw, -hh + r);
  sh.lineTo(hw, hh - r);
  sh.quadraticCurveTo(hw, hh, hw - r, hh);
  sh.lineTo(-hw + r, hh);
  sh.quadraticCurveTo(-hw, hh, -hw, hh - r);
  sh.lineTo(-hw, -hh + r);
  sh.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return sh;
}

/**
 * 디미고 동복 여학생 캐릭터 생성 (유기적 인체 곡선 · 무릎/팔꿈치/발목 관절 · 손바닥+다섯 손가락 구현)
 * 총 키 ≈ 1.66m, 발바닥 = y:0, 정면 = +Z
 */
export function createSchoolgirl({ grade = 1 } = {}) {
  const root = new THREE.Group();
  root.name = 'DimigoStudent';

  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  // 재질
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde4cf, roughness: 0.70 });
  const faceMat = new THREE.MeshStandardMaterial({
    map: createCatGirlFaceTexture(),
    roughness: 0.68,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x221a18, roughness: 0.60 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.58 });
  const vestMat = new THREE.MeshStandardMaterial({
    map: createVestTorsoTexture(),
    roughness: 0.82,
  });
  const skirtMat = new THREE.MeshStandardMaterial({
    map: createPlaidSkirtTexture(),
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const sockMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.76 }); // 단정한 네이비 니삭스
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.36, metalness: 0.16 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.85 });
  const goldBuckleMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.75, roughness: 0.25 });
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
  const bagPocketMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.52 });
  const tieMat = new THREE.MeshStandardMaterial({
    map: createStripedTieTexture(grade),
    roughness: 0.55,
  });

  // -------------------------------------------------------------------------
  // 1. 골반 & 2단 관절 다리 (고관절 hip -> 허벅지 -> 무릎관절 knee -> 종아리·니삭스 -> 발목·로퍼)
  // -------------------------------------------------------------------------
  const pelvisPivot = new THREE.Group();
  pelvisPivot.position.set(0, 0.82, 0);
  bodyRig.add(pelvisPivot);

  const thighGeo = createLoftedGeometry([
    { y: -0.35, rx: 0.044, rz: 0.047, zOff: 0.002 },
    { y: -0.24, rx: 0.052, rz: 0.055, zOff: 0.004 },
    { y: -0.11, rx: 0.061, rz: 0.065, zOff: 0.003 },
    { y: 0.01, rx: 0.065, rz: 0.069, zOff: 0.000 },
  ], 20);

  const upperCalfSkinGeo = createLoftedGeometry([
    { y: -0.075, rx: 0.045, rz: 0.047, zOff: -0.003 },
    { y: -0.035, rx: 0.043, rz: 0.045, zOff: -0.001 },
    { y: 0.00, rx: 0.044, rz: 0.046, zOff: 0.001 },
  ], 18);

  // 종아리 알 곡선에서 발목으로 가늘어지는 니삭스 실루엣
  const sockGeo = createLoftedGeometry([
    { y: -0.39, rx: 0.033, rz: 0.037, zOff: -0.002 },
    { y: -0.30, rx: 0.037, rz: 0.040, zOff: -0.004 },
    { y: -0.17, rx: 0.048, rz: 0.051, zOff: -0.008 },
    { y: -0.10, rx: 0.049, rz: 0.051, zOff: -0.006 },
    { y: -0.07, rx: 0.046, rz: 0.048, zOff: -0.003 },
  ], 20);

  function makeArticulatedLeg(side) {
    // 고관절 (월드 y = 0.82 - 0.04 = 0.78)
    const hip = new THREE.Group();
    hip.position.set(side * 0.084, -0.04, 0);

    const hipJoint = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), skinMat);
    const thigh = new THREE.Mesh(thighGeo, skinMat);

    // 무릎 구체 캡 & 무릎 관절 피벗 (y = -0.35 -> 월드 0.43)
    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 12), skinMat);
    kneeCap.scale.set(0.96, 1.05, 1.02);
    kneeCap.position.set(0, -0.35, 0.003);

    const knee = new THREE.Group();
    knee.position.set(0, -0.35, 0);

    const calfSkin = new THREE.Mesh(upperCalfSkinGeo, skinMat);
    const sock = new THREE.Mesh(sockGeo, sockMat);

    // 니삭스 상단 시보리 밴드
    const sockTopBand = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.0045, 8, 20), sockMat);
    sockTopBand.rotation.x = Math.PI / 2;
    sockTopBand.position.set(0, -0.072, -0.003);

    // 발목 피벗 (y = -0.39 -> 월드 0.04, 구두 밑창 바닥이 정확히 y = 0.00!)
    const ankle = new THREE.Group();
    ankle.position.set(0, -0.39, 0);

    // 둥글고 입체적인 학생용 페니 로퍼 구두 (각진 박스 없음)
    const soleShape = createRoundedRectShape(0.086, 0.205, 0.038);
    const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 3,
    });
    soleGeo.rotateX(Math.PI / 2);
    const sole = new THREE.Mesh(soleGeo, soleMat);
    sole.position.set(0, -0.018, 0.036);

    // 로퍼 굽
    const heelShape = createRoundedRectShape(0.078, 0.068, 0.026);
    const heelGeo = new THREE.ExtrudeGeometry(heelShape, { depth: 0.014, bevelEnabled: false });
    heelGeo.rotateX(Math.PI / 2);
    const heel = new THREE.Mesh(heelGeo, soleMat);
    heel.position.set(0, -0.026, -0.030);

    // 로퍼 가죽 갑피 (둥근 곡면 조형)
    const vampGeo = new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58);
    const vamp = new THREE.Mesh(vampGeo, shoeMat);
    vamp.scale.set(0.043, 0.044, 0.100);
    vamp.position.set(0, -0.018, 0.036);

    // 발목 뒤 카운터 감싸기 + 스트랩 장식
    const ankleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.041, 0.034, 16), shoeMat);
    ankleCollar.position.set(0, 0.004, -0.010);

    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.006, 8, 16, Math.PI), shoeMat);
    strap.rotation.set(-0.45, 0, 0);
    strap.position.set(0, 0.002, 0.045);

    const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0025, 6, 12), goldBuckleMat);
    buckle.position.set(side * 0.032, 0.008, 0.032);
    buckle.rotation.y = Math.PI / 2;

    ankle.add(sole, heel, vamp, ankleCollar, strap, buckle);
    knee.add(calfSkin, sock, sockTopBand, ankle);
    hip.add(hipJoint, thigh, kneeCap, knee);

    return { hip, knee, ankle };
  }

  const leftLeg = makeArticulatedLeg(1);
  const rightLeg = makeArticulatedLeg(-1);
  pelvisPivot.add(leftLeg.hip, rightLeg.hip);

  // -------------------------------------------------------------------------
  // 2. 입체 주름(20단 플리츠) 체크 치마
  // -------------------------------------------------------------------------
  const skirtPivot = new THREE.Group();
  skirtPivot.position.set(0, 0.09, 0); // pelvis 기준 y=0.09 -> 월드 y=0.91

  const skirtGeo = createLoftedGeometry([
    { y: -0.255, rx: 0.208, rz: 0.176, zOff: -0.004, pleatAmp: 0.0095, pleatCount: 20 },
    { y: -0.150, rx: 0.178, rz: 0.148, zOff: -0.003, pleatAmp: 0.0070, pleatCount: 20 },
    { y: -0.060, rx: 0.146, rz: 0.116, zOff: -0.002, pleatAmp: 0.0035, pleatCount: 20 },
    { y: 0.000, rx: 0.118, rz: 0.085, zOff: 0.000, pleatAmp: 0.0010, pleatCount: 20 },
    { y: 0.032, rx: 0.115, rz: 0.082, zOff: 0.000, pleatAmp: 0.0000, pleatCount: 0 },
  ], 80, true);

  const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
  skirtPivot.add(skirtMesh);
  pelvisPivot.add(skirtPivot);

  // -------------------------------------------------------------------------
  // 3. 유기적 여성 체형 상체 (잘록한 허리 -> 자연스러운 가슴/흉곽 곡선 -> 둥근 어깨)
  // -------------------------------------------------------------------------
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.90, 0);

  const torsoGeo = createLoftedGeometry([
    { y: -0.015, rx: 0.122, rz: 0.086, zOff: 0.000 },
    { y: 0.060, rx: 0.112, rz: 0.079, zOff: 0.002 }, // 허리 잘록한 라인
    { y: 0.150, rx: 0.124, rz: 0.090, zOff: 0.006 },
    { y: 0.245, rx: 0.136, rz: 0.106, zOff: 0.014 }, // 자연스러운 바스트 볼륨 곡선
    { y: 0.315, rx: 0.138, rz: 0.092, zOff: 0.006 },
    { y: 0.370, rx: 0.150, rz: 0.078, zOff: 0.000 }, // 부드러운 어깨 라인
    { y: 0.405, rx: 0.098, rz: 0.064, zOff: -0.002 },
    { y: 0.422, rx: 0.056, rz: 0.052, zOff: -0.002 }, // 목 연결부
  ], 32, true);

  const vestMesh = new THREE.Mesh(torsoGeo, vestMat);

  // 입체 셔츠 깃 (좌·우 뾰족 카라)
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

  const collarL = new THREE.Mesh(collarGeo, shirtMat);
  collarL.position.set(0.012, 0.418, 0.052);
  collarL.rotation.set(0.38, -0.32, -0.10);

  const collarR = new THREE.Mesh(collarGeo, shirtMat);
  collarR.scale.x = -1;
  collarR.position.set(-0.012, 0.418, 0.052);
  collarR.rotation.set(0.38, 0.32, 0.10);

  // 입체 스트라이프 넥타이 (둥근 매듭 + 가슴 곡선을 따라 살짝 휘어 내려오는 타이 블레이드)
  const tieKnot = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), tieMat);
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
    // 가슴 볼륨 곡선을 따라 자연스럽게 앞으로 살짝 감기도록 커브 부여
    const curveZ = Math.sin((-ty / 0.19) * Math.PI * 0.78) * 0.026;
    tPos.setZ(i, tPos.getZ(i) + curveZ);
    tUv.setXY(i, (tPos.getX(i) + 0.03) / 0.06, (ty + 0.19) / 0.19);
  }
  tieBladeGeo.computeVertexNormals();
  const tieBlade = new THREE.Mesh(tieBladeGeo, tieMat);
  tieBlade.position.set(0, 0.362, 0.082);

  // 부드럽게 라운딩된 패브릭 학생 백팩 (베벨 곡면 적용 — 각진 레고 박스 제거)
  const backpackGroup = new THREE.Group();
  const bagShape = createRoundedRectShape(0.22, 0.28, 0.065);
  const bagGeo = new THREE.ExtrudeGeometry(bagShape, {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.020,
    bevelSegments: 5,
  });
  const bagMain = new THREE.Mesh(bagGeo, bagMat);
  bagMain.position.set(0, 0.215, -0.178);

  const pocketShape = createRoundedRectShape(0.165, 0.115, 0.035);
  const pocketGeo = new THREE.ExtrudeGeometry(pocketShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.010,
    bevelSegments: 4,
  });
  const bagPocket = new THREE.Mesh(pocketGeo, bagPocketMat);
  bagPocket.position.set(0, 0.150, -0.214);

  // 가방 키링 장착 슬롯 (pink 기본 / atNeon / trophy 교체 가능)
  const bagCharmSlots = {};
  const charmAnchor = new THREE.Group();
  charmAnchor.position.set(0.065, 0.185, -0.232);

  const pinkCharm = new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 10), ribbonMat);
  bagCharmSlots.pink = pinkCharm;

  const neonAtGroup = new THREE.Group();
  const neonMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xdb2777,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const atOuter = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.005, 8, 20, Math.PI * 1.75), neonMat);
  const atInner = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.004, 8, 16), neonMat);
  neonAtGroup.add(atOuter, atInner);
  neonAtGroup.visible = false;
  bagCharmSlots.atNeon = neonAtGroup;

  const trophyCharm = new THREE.Group();
  const cupCup = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.010, 0.028, 12), goldBuckleMat);
  const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.008, 12), goldBuckleMat);
  cupBase.position.y = -0.018;
  trophyCharm.add(cupCup, cupBase);
  trophyCharm.visible = false;
  bagCharmSlots.trophy = trophyCharm;

  charmAnchor.add(pinkCharm, neonAtGroup, trophyCharm);

  // 어깨 곡면을 감싸는 부드러운 튜브형 가방끈
  [-0.088, 0.088].forEach((sx) => {
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.385, -0.055),
      new THREE.Vector3(sx * 1.06, 0.392, 0.015),
      new THREE.Vector3(sx * 1.12, 0.320, 0.088),
      new THREE.Vector3(sx * 1.08, 0.195, 0.082),
      new THREE.Vector3(sx * 0.98, 0.120, -0.075),
    ]);
    const strapTube = new THREE.Mesh(
      new THREE.TubeGeometry(strapCurve, 18, 0.013, 8, false),
      bagMat
    );
    backpackGroup.add(strapTube);
  });
  backpackGroup.add(bagMain, bagPocket, charmAnchor);

  torsoPivot.add(vestMesh, collarL, collarR, tieKnot, tieBlade, backpackGroup);
  bodyRig.add(torsoPivot);

  // -------------------------------------------------------------------------
  // 4. 2단 관절 양팔 (어깨 -> 상완 -> 팔꿈치 관절 -> 전완·셔츠 커프스 -> 손바닥 + 다섯 손가락!)
  // -------------------------------------------------------------------------
  const upperArmGeo = createLoftedGeometry([
    { y: -0.205, rx: 0.039, rz: 0.040 },
    { y: -0.100, rx: 0.044, rz: 0.045 },
    { y: 0.005, rx: 0.047, rz: 0.048 },
  ], 16);

  const forearmGeo = createLoftedGeometry([
    { y: -0.175, rx: 0.034, rz: 0.036 },
    { y: -0.085, rx: 0.038, rz: 0.040 },
    { y: 0.000, rx: 0.039, rz: 0.040 },
  ], 16);

  /**
   * 손바닥이 몸통 안쪽(-side*X)을 향하고 엄지가 앞쪽(+Z), 검지~소지 4손가락이 자연스럽게 살짝 말린 정교한 손 생성
   */
  function makeDetailedHand(side) {
    const wrist = new THREE.Group();
    wrist.position.set(0, -0.192, 0);

    // 둥근 손목 볼
    const wristJoint = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), skinMat);

    // 손바닥·손등 (유기적 타원 조형: 두께 X, 길이 Y, 너비 Z)
    const palmGeo = createLoftedGeometry([
      { y: -0.044, rx: 0.011, rz: 0.021, zOff: 0.001 }, // 손가락 관절(너클) 라인
      { y: -0.024, rx: 0.013, rz: 0.022, zOff: 0.002 }, // 손바닥 중심
      { y: -0.006, rx: 0.013, rz: 0.018, zOff: 0.000 }, // 손목 연결부
    ], 16);
    const palm = new THREE.Mesh(palmGeo, skinMat);
    palm.userData.noSelfShadow = true;
    wristJoint.userData.noSelfShadow = true;
    wrist.add(wristJoint, palm);

    // 엄지손가락 (앞쪽 +Z 모서리에서 2마디로 자연스럽게 뻗음)
    const thumbBase = new THREE.Group();
    thumbBase.position.set(-side * 0.005, -0.016, 0.016);
    thumbBase.rotation.set(0.52, 0, -side * 0.22);

    const thumbSeg1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.0062, 0.015, 5, 8), skinMat);
    thumbSeg1.position.y = -0.010;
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

    // 검지 · 중지 · 약지 · 소지 (4개의 개별 2마디 손가락 + 자연스러운 계단식 곡률!)
    const fingerSpecs = [
      { name: 'index', z: 0.0145, r1: 0.0055, l1: 0.017, r2: 0.0047, l2: 0.014, curl: 0.24, spread: 0.06 },
      { name: 'middle', z: 0.0050, r1: 0.0057, l1: 0.019, r2: 0.0049, l2: 0.016, curl: 0.30, spread: 0.01 },
      { name: 'ring', z: -0.0048, r1: 0.0054, l1: 0.017, r2: 0.0046, l2: 0.015, curl: 0.36, spread: -0.03 },
      { name: 'pinky', z: -0.0140, r1: 0.0047, l1: 0.013, r2: 0.0040, l2: 0.012, curl: 0.44, spread: -0.08 },
    ];

    const fingerPivots = [];
    fingerSpecs.forEach((f) => {
      const knuckle = new THREE.Group();
      knuckle.position.set(0, -0.042, f.z);
      // 손바닥 안쪽(-side*X)으로 부드럽게 말리는 기본 각도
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
      fingerPivots.push({ knuckle, midJoint, baseCurl: f.curl });
    });

    return { wrist, fingerPivots };
  }

  function makeArticulatedArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.150, 0.365, 0);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 12), shirtMat);
    const upperArm = new THREE.Mesh(upperArmGeo, shirtMat);

    // 팔꿈치 구체 & 관절 피벗
    const elbowSphere = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), shirtMat);
    elbowSphere.position.y = -0.205;

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.205, 0);

    const forearm = new THREE.Mesh(forearmGeo, shirtMat);

    // 단정한 흰색 셔츠 소매 커프스 & 작은 단추
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.028, 16), shirtMat);
    cuff.position.y = -0.182;
    const cuffButton = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 8), bagMat);
    cuffButton.position.set(side * 0.036, -0.182, -0.012);

    const hand = makeDetailedHand(side);

    elbow.add(forearm, cuff, cuffButton, hand.wrist);
    shoulder.add(shoulderCap, upperArm, elbowSphere, elbow);

    return { shoulder, elbow, hand, side };
  }

  const leftArm = makeArticulatedArm(1);
  const rightArm = makeArticulatedArm(-1);
  torsoPivot.add(leftArm.shoulder, rightArm.shoulder);

  // -------------------------------------------------------------------------
  // 5. 목 · V라인 고양이상 얼굴 · 세미롱 생머리
  // -------------------------------------------------------------------------
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.415, -0.002);

  const neckGeo = createLoftedGeometry([
    { y: 0.00, rx: 0.050, rz: 0.048 },
    { y: 0.04, rx: 0.043, rz: 0.043 },
    { y: 0.08, rx: 0.045, rz: 0.045 },
  ], 16);
  const neck = new THREE.Mesh(neckGeo, skinMat);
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
      const jawNarrow = 1 - 0.25 * Math.pow(t, 1.35);
      vx *= jawNarrow;
      vz *= 1 - 0.12 * Math.pow(t, 1.4);
      if (vz > 0) vz += 0.04 * (1 - t) * t;
    }
    hPos.setXYZ(i, vx * 0.134, vy * 0.142, vz * 0.128);
  }
  headGeo.computeVertexNormals();

  const head = new THREE.Mesh(headGeo, faceMat);
  head.position.y = 0.172;
  head.userData.noSelfShadow = true;

  [-0.126, 0.126].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.023, 10, 10), skinMat);
    ear.scale.set(0.55, 1.05, 0.75);
    ear.position.set(ex, 0.166, -0.006);
    ear.userData.noSelfShadow = true;
    headPivot.add(ear);
  });

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.144, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.54),
    hairMat
  );
  hairCrown.scale.set(1.01, 1.03, 1.02);
  hairCrown.position.set(0, 0.182, -0.008);
  hairCrown.rotation.x = -0.44;
  hairCrown.userData.noSelfShadow = true;

  const bangsGroup = new THREE.Group();
  const bangSpecs = [
    { x: -0.070, y: 0.250, z: 0.088, rx: Math.PI - 0.48, ry: -0.36, rz: 0.20, len: 0.076, r: 0.019 },
    { x: -0.035, y: 0.256, z: 0.102, rx: Math.PI - 0.50, ry: -0.18, rz: 0.10, len: 0.076, r: 0.018 },
    { x: 0.004, y: 0.258, z: 0.106, rx: Math.PI - 0.50, ry: 0.02, rz: -0.04, len: 0.070, r: 0.016 },
    { x: 0.039, y: 0.256, z: 0.101, rx: Math.PI - 0.50, ry: 0.20, rz: -0.12, len: 0.076, r: 0.018 },
    { x: 0.072, y: 0.248, z: 0.087, rx: Math.PI - 0.48, ry: 0.38, rz: -0.22, len: 0.078, r: 0.019 },
  ];
  bangSpecs.forEach((b) => {
    const strand = new THREE.Mesh(new THREE.ConeGeometry(b.r, b.len, 10), hairMat);
    strand.scale.set(1.15, 1.0, 0.50);
    strand.position.set(b.x, b.y, b.z);
    strand.rotation.set(b.rx, b.ry, b.rz);
    strand.userData.noSelfShadow = true;
    bangsGroup.add(strand);
  });

  [-1, 1].forEach((side) => {
    const cheekLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.023, 0.19, 6, 12), hairMat);
    cheekLock.scale.set(0.76, 1.0, 1.05);
    cheekLock.position.set(side * 0.122, 0.116, 0.034);
    cheekLock.rotation.set(0.10, 0, side * 0.05);
    cheekLock.userData.noSelfShadow = true;

    const frontShoulderLock = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.25, 10), hairMat);
    frontShoulderLock.scale.set(0.86, 1.0, 0.75);
    frontShoulderLock.position.set(side * 0.106, -0.012, 0.092);
    frontShoulderLock.rotation.set(Math.PI - 0.18, 0, -side * 0.07);
    frontShoulderLock.userData.noSelfShadow = true;

    headPivot.add(cheekLock, frontShoulderLock);
  });

  const longHairPivot = new THREE.Group();
  longHairPivot.position.set(0, 0.182, -0.022);

  const backCurtainMat = new THREE.MeshStandardMaterial({
    color: 0x221a18,
    roughness: 0.60,
    side: THREE.DoubleSide,
  });
  const backCurtain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.136, 0.170, 0.36, 20, 1, true, Math.PI * 0.56, Math.PI * 0.88),
    backCurtainMat
  );
  backCurtain.position.set(0, -0.145, -0.012);
  backCurtain.rotation.x = 0.08;
  backCurtain.userData.noSelfShadow = true;
  longHairPivot.add(backCurtain);

  for (let i = 0; i < 7; i++) {
    const ratio = i / 6;
    const theta = Math.PI * (0.60 + ratio * 0.80);
    const lx = Math.sin(theta) * 0.132;
    const lz = Math.cos(theta) * 0.130 - 0.01;
    const lockLen = 0.27 + (1 - Math.abs(ratio - 0.5) * 1.4) * 0.05;
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, lockLen, 6, 12), hairMat);
    lock.scale.set(0.95, 1.0, 0.82);
    lock.position.set(lx, -0.14 - (1 - Math.abs(ratio - 0.5)) * 0.02, lz);
    lock.rotation.x = 0.10;
    lock.rotation.z = (ratio - 0.5) * 0.14;
    lock.userData.noSelfShadow = true;
    longHairPivot.add(lock);
  }

  const hairClip = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.009, 0.011), ribbonMat);
  hairClip.position.set(-0.106, 0.212, 0.084);
  hairClip.rotation.set(0.15, -0.55, 0.28);
  hairClip.userData.noSelfShadow = true;

  // 머리 꾸미기 액세서리 장착 슬롯 (catEars / headset / crown)
  const headItemSlots = {};

  // 1) 고양이 귀 머리띠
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

  // 2) 해킹방어 사이버 네온 헤드셋
  const headsetGroup = new THREE.Group();
  const cyberMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const hsBand = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.012, 8, 24, Math.PI * 1.08), bagPocketMat);
  hsBand.position.set(0, 0.182, 0.0);
  hsBand.rotation.z = -Math.PI * 0.04;
  headsetGroup.add(hsBand);
  [-1, 1].forEach((side) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.026, 16), bagPocketMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(side * 0.146, 0.168, 0.002);
    cup.userData.noSelfShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.005, 8, 16), cyberMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(side * 0.160, 0.168, 0.002);
    ring.userData.noSelfShadow = true;
    headsetGroup.add(cup, ring);
  });
  const micBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.095, 8), bagPocketMat);
  micBoom.position.set(-0.125, 0.132, 0.055);
  micBoom.rotation.set(1.15, 0.35, 0.2);
  headsetGroup.add(micBoom);
  headsetGroup.visible = false;
  headItemSlots.headset = headsetGroup;

  // 3) 디미고 마스터 미니 왕관
  const crownGroup = new THREE.Group();
  const crownRing = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.038, 12), goldBuckleMat);
  crownRing.position.set(0, 0.338, 0.012);
  crownRing.userData.noSelfShadow = true;
  crownGroup.add(crownRing);
  for (let p = 0; p < 5; p++) {
    const ang = (p / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.032, 6), goldBuckleMat);
    spike.position.set(Math.sin(ang) * 0.050, 0.368, 0.012 + Math.cos(ang) * 0.050);
    spike.userData.noSelfShadow = true;
    crownGroup.add(spike);
  }
  const crownGem = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 8), ribbonMat);
  crownGem.position.set(0, 0.340, 0.064);
  crownGroup.add(crownGem);
  crownGroup.visible = false;
  headItemSlots.crown = crownGroup;

  headPivot.add(neck, head, hairCrown, bangsGroup, longHairPivot, hairClip, catEarsGroup, headsetGroup, crownGroup);
  torsoPivot.add(headPivot);

  // 그림자 활성화 & 클릭 식별
  const hitMeshes = [];
  bodyRig.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = !obj.userData.noSelfShadow;
      obj.userData.isStudent = true;
      hitMeshes.push(obj);
    }
  });

  // -------------------------------------------------------------------------
  // 6. 생체역학적 걷기/달리기/대기 애니메이션 (무릎 굽힘 · 팔꿈치 굽힘 · 골반 스웨이 · 손가락 컬)
  // -------------------------------------------------------------------------
  let walkPhase = 0;
  let idleTime = 0;

  function setFingerCurl(armObj, extraCurl, damp) {
    const s = armObj.side;
    armObj.hand.fingerPivots.forEach((fp) => {
      const target = -s * (fp.baseCurl + extraCurl);
      fp.knuckle.rotation.z = THREE.MathUtils.lerp(fp.knuckle.rotation.z, target, damp);
      fp.midJoint.rotation.z = THREE.MathUtils.lerp(fp.midJoint.rotation.z, target * 1.15, damp);
    });
  }

  function update(dt, moveStrength = 0, isRunning = false, extraState = {}) {
    const { airborne = false, velY = 0, sitting = false } = extraState;
    const clampedStrength = THREE.MathUtils.clamp(moveStrength, 0, 1);
    const damp = Math.min(1, dt * 11);
    idleTime += dt;

    // 1) 의자/침대 착석 포즈
    if (sitting) {
      const breath = Math.sin(idleTime * 2.0);
      pelvisPivot.position.y = THREE.MathUtils.lerp(pelvisPivot.position.y, 0.50, damp);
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
      return;
    }

    pelvisPivot.position.y = THREE.MathUtils.lerp(pelvisPivot.position.y, 0.82, damp);
    skirtPivot.rotation.x = THREE.MathUtils.lerp(skirtPivot.rotation.x, 0, damp);

    // 2) 로블록스 스타일 체공(점프 상승/낙하) 포즈
    if (airborne) {
      const airDamp = Math.min(1, dt * 14);
      const rising = velY > 0.2;
      leftLeg.hip.rotation.x = THREE.MathUtils.lerp(leftLeg.hip.rotation.x, rising ? -0.52 : -0.22, airDamp);
      rightLeg.hip.rotation.x = THREE.MathUtils.lerp(rightLeg.hip.rotation.x, rising ? 0.26 : -0.10, airDamp);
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

      torsoPivot.position.y = THREE.MathUtils.lerp(torsoPivot.position.y, 0.90, airDamp);
      torsoPivot.rotation.x = THREE.MathUtils.lerp(torsoPivot.rotation.x, rising ? -0.05 : 0.08, airDamp);
      longHairPivot.rotation.x = THREE.MathUtils.lerp(longHairPivot.rotation.x, rising ? 0.24 : 0.38, airDamp);
      return;
    }

    if (clampedStrength > 0.02) {
      const freq = (isRunning ? 11.2 : 7.4) * (0.48 + 0.52 * clampedStrength);
      walkPhase += dt * freq;

      const s = Math.sin(walkPhase);
      const c = Math.cos(walkPhase);
      const c2 = Math.abs(c);

      // 고관절 스윙 (음수 = 다리가 앞 +Z로 뻗음, 양수 = 뒤 -Z로 밀어냄)
      const hipAmp = (isRunning ? 0.68 : 0.42) * clampedStrength;
      leftLeg.hip.rotation.x = s * hipAmp;
      rightLeg.hip.rotation.x = -s * hipAmp;

      // 무릎 관절 굽힘 (항상 뒤쪽 -Z 즉 양수 방향으로만 자연스럽게 접힘!)
      const kneeMax = (isRunning ? 1.08 : 0.56) * clampedStrength;
      const leftSwingLift = Math.max(0, -c);  // 왼다리가 뒤에서 앞으로 넘어올 때 무릎 들림
      const rightSwingLift = Math.max(0, c);  // 오른다리가 뒤에서 앞으로 넘어올 때 무릎 들림
      const stanceCushion = 0.07 * clampedStrength;
      leftLeg.knee.rotation.x = stanceCushion + Math.pow(leftSwingLift, 1.2) * kneeMax;
      rightLeg.knee.rotation.x = stanceCushion + Math.pow(rightSwingLift, 1.2) * kneeMax;

      // 발목 롤링 (발 디딜 때와 차고 나갈 때 자연스러운 발끝 각도)
      leftLeg.ankle.rotation.x = -leftLeg.hip.rotation.x * 0.35 - leftLeg.knee.rotation.x * 0.25;
      rightLeg.ankle.rotation.x = -rightLeg.hip.rotation.x * 0.35 - rightLeg.knee.rotation.x * 0.25;

      // 반대쪽 교차 팔 스윙 + 팔꿈치 자연스러운 굽힘
      const armAmp = (isRunning ? 0.64 : 0.36) * clampedStrength;
      leftArm.shoulder.rotation.x = -s * armAmp;
      rightArm.shoulder.rotation.x = s * armAmp;
      leftArm.shoulder.rotation.z = THREE.MathUtils.lerp(leftArm.shoulder.rotation.z, 0.12, damp);
      rightArm.shoulder.rotation.z = THREE.MathUtils.lerp(rightArm.shoulder.rotation.z, -0.12, damp);

      // 팔이 앞으로 나갈 때(shoulder.rotation.x < 0) 팔꿈치가 더 많이 접힘(음수)
      const baseElbow = isRunning ? -0.78 : -0.28;
      const elbowSwing = isRunning ? 0.28 : 0.16;
      leftArm.elbow.rotation.x = baseElbow - Math.max(0, s) * elbowSwing * clampedStrength;
      rightArm.elbow.rotation.x = baseElbow - Math.max(0, -s) * elbowSwing * clampedStrength;

      // 달릴 때 손가락을 살짝 더 쥐고 걸을 때는 부드럽게 폄
      const extraCurl = isRunning ? 0.38 : 0.08;
      setFingerCurl(leftArm, extraCurl, damp);
      setFingerCurl(rightArm, extraCurl, damp);

      // 골반 좌우 웨이트 시프트 & 상체 반대 회전 (뻣뻣한 막대기 느낌 완전 해소)
      pelvisPivot.rotation.y = s * 0.08 * clampedStrength;
      pelvisPivot.rotation.z = -s * 0.035 * clampedStrength;
      skirtPivot.rotation.z = s * 0.045 * clampedStrength;

      bodyRig.position.y = (c2 - 0.35) * (isRunning ? 0.048 : 0.022) * clampedStrength;
      torsoPivot.position.y = THREE.MathUtils.lerp(torsoPivot.position.y, 0.90, damp);
      torsoPivot.rotation.x = THREE.MathUtils.lerp(torsoPivot.rotation.x, isRunning ? 0.12 : 0.03, damp);
      torsoPivot.rotation.y = -s * 0.085 * clampedStrength;
      torsoPivot.rotation.z = s * 0.025 * clampedStrength;

      headPivot.rotation.y = s * 0.04 * clampedStrength;
      headPivot.rotation.z = THREE.MathUtils.lerp(headPivot.rotation.z, 0, damp);
      longHairPivot.rotation.x = 0.07 + c2 * (isRunning ? 0.18 : 0.08);
      longHairPivot.rotation.z = s * 0.06 * clampedStrength;
    } else {
      // 자연스러운 여성 대기 포즈 (살짝 굽힌 팔꿈치, 부드러운 호흡, 손가락 릴렉스)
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
      rightArm.elbow.rotation.x = THREE.MathUtils.lerp(rightArm.elbow.rotation.x, -0.20, damp);

      setFingerCurl(leftArm, 0.02 * breath, damp);
      setFingerCurl(rightArm, -0.02 * breath, damp);

      pelvisPivot.rotation.y = THREE.MathUtils.lerp(pelvisPivot.rotation.y, 0.03, damp);
      pelvisPivot.rotation.z = THREE.MathUtils.lerp(pelvisPivot.rotation.z, -0.015, damp);
      skirtPivot.rotation.z = THREE.MathUtils.lerp(skirtPivot.rotation.z, 0, damp);

      bodyRig.position.y = THREE.MathUtils.lerp(bodyRig.position.y, 0, damp);
      torsoPivot.position.y = 0.90 + breath * 0.006;
      torsoPivot.rotation.x = THREE.MathUtils.lerp(torsoPivot.rotation.x, 0, damp);
      torsoPivot.rotation.y = THREE.MathUtils.lerp(torsoPivot.rotation.y, -0.02, damp);
      torsoPivot.rotation.z = THREE.MathUtils.lerp(torsoPivot.rotation.z, 0.01, damp);

      headPivot.rotation.y = THREE.MathUtils.lerp(headPivot.rotation.y, 0.02, damp);
      headPivot.rotation.z = Math.sin(idleTime * 1.2) * 0.022;
      longHairPivot.rotation.x = THREE.MathUtils.lerp(
        longHairPivot.rotation.x,
        0.03 + breath * 0.012,
        damp
      );
      longHairPivot.rotation.z = THREE.MathUtils.lerp(longHairPivot.rotation.z, 0, damp);
    }
  }

  function setYaw(targetYaw, dt) {
    let diff = targetYaw - root.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    root.rotation.y += diff * Math.min(1, dt * 12);
  }

  function setGrade(nextGrade) {
    const oldTex = tieMat.map;
    tieMat.map = createStripedTieTexture(nextGrade);
    tieMat.needsUpdate = true;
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

/**
 * 실내 각 층에 배치할 선배·선생님·휴머노이드 로봇 NPC 생성기
 */
export function createCampusNPC({
  name = '디미고 선배',
  badgeText = '💬 대화',
  preset = 'senior', // 'senior' | 'teacher' | 'dormTeacher' | 'robot'
  grade = 2,
} = {}) {
  const root = new THREE.Group();

  if (preset === 'robot') {
    // 정보기술문화센터 1층 휴머노이드실 전용 귀여운 휴머노이드 로봇
    const whiteMetal = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.45, roughness: 0.25 });
    const darkJoint = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 });
    const cyanGlow = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.2,
    });

    const legs = [-0.11, 0.11].map((lx) => {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.52, 8, 12), whiteMetal);
      leg.position.set(lx, 0.36, 0);
      leg.castShadow = true;
      root.add(leg);
      return leg;
    });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.32, 10, 16), whiteMetal);
    body.position.y = 0.92;
    body.castShadow = true;
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), cyanGlow);
    core.position.set(0, 0.96, 0.145);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), whiteMetal);
    head.scale.set(1.1, 0.92, 0.95);
    head.position.y = 1.34;
    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), darkJoint);
    visor.position.set(0, 1.34, 0.045);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), cyanGlow);
    eyeL.position.set(-0.045, 1.35, 0.152);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.045;

    const armR = new THREE.Group();
    armR.position.set(-0.22, 1.08, 0);
    const armRMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.34, 8, 10), whiteMetal);
    armRMesh.position.y = -0.16;
    armR.add(armRMesh);

    const armL = new THREE.Group();
    armL.position.set(0.22, 1.08, 0);
    const armLMesh = armRMesh.clone();
    armL.add(armLMesh);

    root.add(body, core, head, visor, eyeL, eyeR, armR, armL);
    let t = Math.random() * 5;
    return {
      root,
      update(dt, isNear = false) {
        t += dt;
        head.position.y = 1.34 + Math.sin(t * 2.6) * 0.015;
        armR.rotation.z = isNear ? -2.35 + Math.sin(t * 8) * 0.25 : -0.18;
        void legs;
      },
    };
  }

  // 선생님 / 사감 선생님 / 재학생 선배는 정교한 기본 캐릭터 리그 재활용 후 의상·헤어 변주
  const baseChar = createSchoolgirl({ grade });
  root.add(baseChar.root);

  if (preset === 'teacher') {
    baseChar.setCustomization({ tieGrade: 4, headItem: 'none', bagCharm: 'trophy' });
    root.scale.setScalar(1.05);
  } else if (preset === 'dormTeacher') {
    baseChar.setCustomization({ tieGrade: 3, headItem: 'none', bagCharm: 'pink' });
    root.scale.setScalar(1.03);
  } else {
    baseChar.setCustomization({ tieGrade: grade, headItem: grade === 3 ? 'headset' : 'none', bagCharm: 'atNeon' });
  }

  // NPC 머리 위 이름표 배지
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 76;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = preset === 'teacher' ? 'rgba(30, 58, 138, 0.90)' : 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.roundRect(8, 6, 304, 64, 16);
  ctx.fill();
  ctx.strokeStyle = preset === 'teacher' ? '#fbbf24' : '#f472b6';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 20px Pretendard, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, 160, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Pretendard, sans-serif';
  ctx.fillText(name, 160, 56);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sprite.scale.set(1.55, 0.37, 1);
  sprite.position.set(0, 1.98, 0);
  sprite.renderOrder = 12;
  root.add(sprite);

  return {
    root,
    update(dt) {
      baseChar.update(dt, 0, false);
    },
  };
}
