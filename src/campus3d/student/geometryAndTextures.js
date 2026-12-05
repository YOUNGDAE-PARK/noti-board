import * as THREE from 'three';

export const GRADE_TIE_PALETTES = {
  1: { base: '#be185d', stripe1: '#f472b6', stripe2: '#fdf2f8' }, // 1학년: 디미고 마젠타 계열
  2: { base: '#1d4ed8', stripe1: '#60a5fa', stripe2: '#eff6ff' }, // 2학년: 블루 계열
  3: { base: '#15803d', stripe1: '#4ade80', stripe2: '#f0fdf4' }, // 3학년: 그린 계열
  4: { base: '#b45309', stripe1: '#fbbf24', stripe2: '#fef9c3' }, // 마스터: 황금 스트라이프
};

/**
 * 단면 링 배열을 부드럽게 연결해 레고/각진 박스 느낌 없는 유기적 곡면 메시를 생성하는 로프트 빌더
 * rings: [{ y, rx, rz, zOff=0, xOff=0, pleatAmp=0, pleatCount=0 }]
 */
export function createLoftedGeometry(rings, radialSegments = 28, capEnds = true) {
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
    const bCenterIdx = positions.length / 3;
    positions.push(rings[0].xOff || 0, rings[0].y, rings[0].zOff || 0);
    uvs.push(0.5, 0);
    for (let s = 0; s < radialSegments; s++) {
      indices.push(bCenterIdx, s, s + 1);
    }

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

export function createRoundedRectShape(w, h, r) {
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

export function createPlaidSkirtTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 256);

  for (let x = 0; x < 512; x += 25.6) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
    ctx.fillRect(x, 0, 7, 256);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.fillRect(x + 12, 0, 3, 256);
    ctx.fillStyle = 'rgba(219, 39, 119, 0.36)';
    ctx.fillRect(x + 18, 0, 2, 256);
  }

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

export function createVestTorsoTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2d3748';
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  for (let x = 0; x < 512; x += 6) {
    ctx.fillRect(x, 0, 2, 512);
  }

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 456, 512, 56);
  ctx.fillStyle = 'rgba(248, 250, 252, 0.55)';
  ctx.fillRect(0, 462, 512, 4);

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(206, 0);
  ctx.lineTo(306, 0);
  ctx.lineTo(256, 215);
  ctx.closePath();
  ctx.fill();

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

  ctx.strokeStyle = '#ec4899';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(294, 178, 9, 0.2, Math.PI * 1.85);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStripedTieTexture(grade = 1) {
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

function drawCatEye(ctx, side) {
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
  ctx.bezierCurveTo(cx - side * 12, cy - 21, cx + side * 12, cy - 24, outerX, outerY);
  ctx.bezierCurveTo(cx + side * 14, cy + 16, cx - side * 10, cy + 17, innerX, innerY);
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
  ctx.bezierCurveTo(cx - side * 12, cy - 22, cx + side * 12, cy - 25, outerX, outerY);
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
}

export function createCatGirlFaceTexture() {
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

  drawCatEye(ctx, -1);
  drawCatEye(ctx, 1);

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
