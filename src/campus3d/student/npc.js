import * as THREE from 'three';
import { createSchoolgirl } from './schoolgirl.js';

function buildRobotNPC(root) {
  const whiteMetal = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.45, roughness: 0.25 });
  const darkJoint = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 });
  const cyanGlow = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.2,
  });

  [-0.11, 0.11].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.52, 8, 12), whiteMetal);
    leg.position.set(lx, 0.36, 0);
    leg.castShadow = true;
    root.add(leg);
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
  armL.add(armRMesh.clone());

  root.add(body, core, head, visor, eyeL, eyeR, armR, armL);

  let t = Math.random() * 5;
  return {
    root,
    update(dt, isNear = false) {
      t += dt;
      head.position.y = 1.34 + Math.sin(t * 2.6) * 0.015;
      armR.rotation.z = isNear ? -2.35 + Math.sin(t * 8) * 0.25 : -0.18;
    },
  };
}

function createNpcNameplateSprite(name, badgeText, isTeacher) {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 76;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = isTeacher ? 'rgba(30, 58, 138, 0.90)' : 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.roundRect(8, 6, 304, 64, 16);
  ctx.fill();
  ctx.strokeStyle = isTeacher ? '#fbbf24' : '#f472b6';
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
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
  );
  sprite.scale.set(1.55, 0.37, 1);
  sprite.position.set(0, 1.98, 0);
  sprite.renderOrder = 12;
  return sprite;
}

const NPC_PRESET_CONFIG = {
  teacher: { scale: 1.05, custom: { tieGrade: 4, headItem: 'none', bagCharm: 'trophy' } },
  dormTeacher: { scale: 1.03, custom: { tieGrade: 3, headItem: 'none', bagCharm: 'pink' } },
};

/**
 * 실내 각 층에 배치할 선배·선생님·휴머노이드 로봇 NPC 생성기
 */
export function createCampusNPC({
  name = '디미고 선배',
  badgeText = '💬 대화',
  preset = 'senior',
  grade = 2,
} = {}) {
  const root = new THREE.Group();

  if (preset === 'robot') {
    return buildRobotNPC(root);
  }

  const baseChar = createSchoolgirl({ grade });
  root.add(baseChar.root);

  const presetSpec = NPC_PRESET_CONFIG[preset];
  if (presetSpec) {
    baseChar.setCustomization(presetSpec.custom);
    root.scale.setScalar(presetSpec.scale);
  } else {
    baseChar.setCustomization({
      tieGrade: grade,
      headItem: grade === 3 ? 'headset' : 'none',
      bagCharm: 'atNeon',
    });
  }

  root.add(createNpcNameplateSprite(name, badgeText, preset === 'teacher'));

  return {
    root,
    update(dt) {
      baseChar.update(dt, 0, false);
    },
  };
}
