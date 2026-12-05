import * as THREE from 'three';

function createTurfTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const stripes = 14;
  const sw = canvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f855a' : '#277950';
    ctx.fillRect(i * sw, 0, sw + 1, canvas.height);
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 5;
  const m = 42;
  ctx.strokeRect(m, m, canvas.width - m * 2, canvas.height - m * 2);

  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, m);
  ctx.lineTo(canvas.width / 2, canvas.height - m);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 62, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeRect(m, canvas.height / 2 - 110, 95, 220);
  ctx.strokeRect(canvas.width - m - 95, canvas.height / 2 - 110, 95, 220);
  ctx.strokeRect(m, canvas.height / 2 - 50, 36, 100);
  ctx.strokeRect(canvas.width - m - 36, canvas.height / 2 - 50, 36, 100);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWindowPaneTextures() {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 256;
  colorCanvas.height = 64;
  const cCtx = colorCanvas.getContext('2d');
  cCtx.fillStyle = '#1e293b';
  cCtx.fillRect(0, 0, 256, 64);

  const emitCanvas = document.createElement('canvas');
  emitCanvas.width = 256;
  emitCanvas.height = 64;
  const eCtx = emitCanvas.getContext('2d');
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 256, 64);

  for (let i = 0; i < 8; i++) {
    const x = 4 + i * 32;
    const isLit = i !== 2 && i !== 6;
    cCtx.fillStyle = '#2563eb';
    cCtx.fillRect(x, 8, 24, 48);
    eCtx.fillStyle = isLit ? '#f0f9ff' : '#111827';
    eCtx.fillRect(x + 1, 9, 22, 46);
  }

  const mapTex = new THREE.CanvasTexture(colorCanvas);
  mapTex.colorSpace = THREE.SRGBColorSpace;
  mapTex.wrapS = mapTex.wrapT = THREE.RepeatWrapping;
  mapTex.repeat.set(4, 1);

  const emitTex = new THREE.CanvasTexture(emitCanvas);
  emitTex.colorSpace = THREE.SRGBColorSpace;
  emitTex.wrapS = emitTex.wrapT = THREE.RepeatWrapping;
  emitTex.repeat.set(4, 1);

  return { mapTex, emitTex };
}

function createBrickTexture(renderer, baseHex = '#9c4a3b', mortarHex = '#7c382c') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, 256, 256);

  const rowH = 16;
  const colW = 32;
  for (let y = 0; y < 256; y += rowH) {
    const offset = ((y / rowH) % 2) * (colW / 2);
    for (let x = -colW; x < 256 + colW; x += colW) {
      ctx.fillStyle = baseHex;
      ctx.fillRect(x + offset + 1, y + 1, colW - 2, rowH - 2);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      if ((x + y) % 3 === 0) ctx.fillRect(x + offset + 1, y + 1, colW - 2, rowH - 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function createPanelTexture(renderer, baseHex = '#d6d3d1', lineHex = '#94a3b8') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = lineHex;
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function createCurtainWallTexture(renderer) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#1b5e66');
  grad.addColorStop(0.45, '#2b8a92');
  grad.addColorStop(0.55, '#19545c');
  grad.addColorStop(1, '#23757e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  for (let x = 0; x <= 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 42) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(203, 213, 225, 0.32)';
  ctx.fillRect(0, 122, 256, 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function createDimigoLogoTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  ctx.strokeStyle = '#db2777';
  ctx.lineCap = 'round';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(128, 128, 84, Math.PI * 0.22, Math.PI * 1.92);
  ctx.stroke();

  ctx.lineWidth = 20;
  ctx.beginPath();
  ctx.arc(122, 132, 42, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(164, 92);
  ctx.lineTo(164, 154);
  ctx.arc(184, 152, 20, Math.PI, 0, true);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGateSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 124);

  ctx.strokeStyle = '#e11d74';
  ctx.lineCap = 'round';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 64, 30, Math.PI * 0.2, Math.PI * 1.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(62, 66, 15, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.font = '600 18px Pretendard, sans-serif';
  ctx.fillText('학교법인 이산학원', 118, 42);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px Pretendard, sans-serif';
  ctx.fillText('한국디지털미디어고등학교', 116, 80);
  ctx.fillStyle = '#475569';
  ctx.font = '600 14px Pretendard, sans-serif';
  ctx.fillText('KOREA DIGITAL MEDIA HIGH SCHOOL', 118, 106);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCampusAssets(renderer) {
  const allLabels = [];
  const windowMaterials = [];
  const sharedWinTex = createWindowPaneTextures();

  function createLabelSprite(text, bgColor = 'rgba(15,23,42,0.82)', textColor = '#f8fafc', scale = 1) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    ctx.font = 'bold 26px Pretendard, sans-serif';
    const paddingX = 18;
    const textWidth = ctx.measureText(text).width;
    canvas.width = Math.ceil(textWidth + paddingX * 2);
    canvas.height = 48;

    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(0, 0, canvas.width, canvas.height, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = 'bold 26px Pretendard, sans-serif';
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set((canvas.width / 22) * scale, (canvas.height / 22) * scale, 1);
    sprite.renderOrder = 10;
    allLabels.push(sprite);
    return sprite;
  }

  function makeWindowMat(baseColor = 0x38bdf8, usePaneGrid = true) {
    const mat = new THREE.MeshPhysicalMaterial({
      color: baseColor,
      map: usePaneGrid ? sharedWinTex.mapTex : null,
      emissiveMap: usePaneGrid ? sharedWinTex.emitTex : null,
      roughness: 0.14,
      metalness: 0.2,
      reflectivity: 0.85,
      clearcoat: 0.5,
      emissive: 0x000000,
      emissiveIntensity: 0,
    });
    windowMaterials.push(mat);
    return mat;
  }

  return {
    allLabels,
    windowMaterials,
    createLabelSprite,
    makeWindowMat,
    createTurfTexture,
    sharedBrickTex: createBrickTexture(renderer, '#c48466', '#a4674d'),
    sharedHakbongBrickTex: createBrickTexture(renderer, '#c78869', '#a6694e'),
    sharedPanelTex: createPanelTexture(renderer, '#e2ddd5', '#b8b2a8'),
    sharedWoojungTex: createPanelTexture(renderer, '#dce2ea', '#94a3b8'),
    sharedCurtainWallTex: createCurtainWallTexture(renderer),
    sharedDimigoLogoTex: createDimigoLogoTexture(),
    sharedGateSignTex: createGateSignTexture(),
  };
}
