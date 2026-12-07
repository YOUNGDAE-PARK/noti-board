import * as THREE from 'three';
import {
  INDOOR_COLLECTIBLES,
  OUTDOOR_COIN_COORDS,
  QUEST_TARGET_MAP,
  SPEEDRUN_RINGS,
  computeComboMultiplier,
} from './data.js';
import { createSFXEngine } from './sfx.js';

function createBannerSign(text, accent = '#fbbf24') {
  const canvas = document.createElement('canvas');
  canvas.width = 420;
  canvas.height = 88;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.beginPath();
  ctx.roundRect(4, 4, 412, 80, 16);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 30px Pretendard, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 210, 45);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
  );
  sp.scale.set(2.4, 0.5, 1);
  sp.renderOrder = 15;
  return sp;
}

function createParticleSystem(scene) {
  const particleGroup = new THREE.Group();
  particleGroup.name = 'GamificationParticles';
  scene.add(particleGroup);

  const pGeo = new THREE.OctahedronGeometry(0.11, 0);
  const particlePool = Array.from({ length: 64 }, () => {
    const mat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.95 });
    const mesh = new THREE.Mesh(pGeo, mat);
    mesh.visible = false;
    particleGroup.add(mesh);
    return { mesh, vel: new THREE.Vector3(), life: 0, maxLife: 0.55 };
  });
  let poolCursor = 0;

  function burst(worldPos, colorHex = 0xfbbf24, count = 14) {
    for (let i = 0; i < count; i++) {
      const p = particlePool[poolCursor];
      poolCursor = (poolCursor + 1) % particlePool.length;
      const angle = Math.random() * Math.PI * 2;
      const spd = 2.0 + Math.random() * 3.4;
      p.mesh.position.set(worldPos.x, worldPos.y + 0.85, worldPos.z);
      p.mesh.material.color.setHex(colorHex);
      p.mesh.material.opacity = 1;
      p.mesh.scale.setScalar(1);
      p.mesh.visible = true;
      p.vel.set(Math.cos(angle) * spd, 2.8 + Math.random() * 3.2, Math.sin(angle) * spd);
      p.life = 0.52;
      p.maxLife = 0.52;
    }
  }

  function update(dt) {
    for (const p of particlePool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= 9.8 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const tNorm = p.life / p.maxLife;
      p.mesh.scale.setScalar(tNorm);
      p.mesh.material.opacity = tNorm;
      p.mesh.rotation.x += dt * 7;
      p.mesh.rotation.y += dt * 9;
    }
  }

  return { burst, update };
}

function createFloatingPopupSpawner(camera) {
  const popupsLayerEl = document.getElementById('floatingPopups');
  const projPos = new THREE.Vector3();

  return function spawnPopup(worldPos, text, color = '#fde047') {
    if (!popupsLayerEl) return;
    projPos.copy(worldPos);
    projPos.y += 1.65;
    projPos.project(camera);
    if (projPos.z > 1) return;

    const sx = THREE.MathUtils.clamp((projPos.x * 0.5 + 0.5) * window.innerWidth, 70, window.innerWidth - 70);
    const sy = THREE.MathUtils.clamp((-projPos.y * 0.5 + 0.5) * window.innerHeight, 75, window.innerHeight - 75);

    const el = document.createElement('div');
    el.className = 'float-popup';
    el.textContent = text;
    el.style.left = `${sx}px`;
    el.style.top = `${sy}px`;
    el.style.color = color;
    popupsLayerEl.appendChild(el);
    setTimeout(() => el.remove(), 950);
  };
}

function createCollectibleManager({ scene, groundAt, gameplay, sfx, burst, spawnPopup }) {
  const coinGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16);
  coinGeo.rotateZ(Math.PI / 2);
  const coinMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.72,
    metalness: 0.82,
    roughness: 0.22,
  });

  const gemGeo = new THREE.OctahedronGeometry(0.36, 0);
  const gemMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xdb2777,
    emissiveIntensity: 0.95,
    metalness: 0.35,
    roughness: 0.15,
  });

  const zoneCoins = new Map();

  function createGroup(zoneId, coords, useGroundRaycast = false) {
    const grp = new THREE.Group();
    grp.name = `Coins_${zoneId}`;
    const items = coords.map((c, idx) => {
      const gy = useGroundRaycast ? (groundAt(c.x, c.z) ?? c.y ?? 0) : c.y;
      const basePos = new THREE.Vector3(c.x, gy + 0.82, c.z);
      const isGem = Boolean(c.gem);
      const mesh = new THREE.Mesh(isGem ? gemGeo : coinGeo, isGem ? gemMat : coinMat);
      mesh.position.copy(basePos);
      grp.add(mesh);
      return {
        mesh,
        basePos,
        isGem,
        coinVal: isGem ? 20 : 5,
        xpVal: isGem ? 25 : 8,
        cooldown: 0,
        phase: idx * 0.55,
      };
    });

    scene.add(grp);
    zoneCoins.set(zoneId, { group: grp, items });
  }

  createGroup('outdoor', OUTDOOR_COIN_COORDS, true);

  function ensureZone(zoneId) {
    if (!zoneCoins.has(zoneId) && INDOOR_COLLECTIBLES[zoneId]) {
      createGroup(zoneId, INDOOR_COLLECTIBLES[zoneId], false);
    }
    zoneCoins.forEach((entry, key) => {
      entry.group.visible = key === zoneId;
    });
  }

  function respawnOutdoor() {
    const entry = zoneCoins.get('outdoor');
    if (!entry) return;
    entry.items.forEach((it) => {
      it.cooldown = 0;
      it.mesh.visible = true;
      it.mesh.position.copy(it.basePos);
    });
  }

  let comboCount = 0;
  let comboTimer = 0;
  const comboBadgeEl = document.getElementById('comboBadge');

  function updateComboHUD(dt) {
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) {
        comboCount = 0;
        comboTimer = 0;
      }
    }
    if (!comboBadgeEl) return;
    if (comboCount >= 2 && comboTimer > 0) {
      const mult = computeComboMultiplier(comboCount);
      comboBadgeEl.textContent = `🔥 ${comboCount} COMBO! ${mult > 1 ? `×${mult}` : ''}`;
      comboBadgeEl.classList.remove('hidden');
    } else {
      comboBadgeEl.classList.add('hidden');
    }
  }

  function update(dt, animTime, { charMode, playerPos, activeZoneId, activeChallenge }) {
    const activePool = zoneCoins.get(activeZoneId);
    const magnetR = charMode ? gameplay.getMagnetRadius() : 0;
    const isRush = activeChallenge?.type === 'coinRush';

    if (activePool) {
      for (const it of activePool.items) {
        if (it.cooldown > 0) {
          it.cooldown -= dt;
          if (it.cooldown <= 0) {
            it.cooldown = 0;
            it.mesh.visible = true;
            it.mesh.position.copy(it.basePos);
          }
          continue;
        }

        it.mesh.rotation.y = animTime * (it.isGem ? 2.4 : 3.0) + it.phase;
        const bobY = it.basePos.y + Math.sin(animTime * 2.8 + it.phase) * 0.14;

        if (!charMode) {
          it.mesh.position.y = bobY;
          continue;
        }

        const dx = playerPos.x - it.mesh.position.x;
        const dy = playerPos.y + 0.85 - it.mesh.position.y;
        const dz = playerPos.z - it.mesh.position.z;
        const dist = Math.hypot(dx, dy, dz);

        if (dist < magnetR && dist > 0.01) {
          const pull = Math.min(dist, dt * 13.5);
          it.mesh.position.x += (dx / dist) * pull;
          it.mesh.position.y += (dy / dist) * pull;
          it.mesh.position.z += (dz / dist) * pull;
        } else {
          it.mesh.position.y = bobY;
        }

        if (dist < 1.15) {
          it.cooldown = 45.0;
          it.mesh.visible = false;

          comboCount += 1;
          comboTimer = gameplay.getComboDuration();
          const mult = computeComboMultiplier(comboCount) * (isRush ? 2.0 : 1.0);
          const earnedCoins = gameplay.onCoinCollected(it.coinVal, it.xpVal, mult, comboCount);
          if (isRush) {
            activeChallenge.rushCoins += earnedCoins;
          }

          if (it.isGem) {
            sfx.playGem();
            burst(playerPos, 0xf472b6, 18);
            spawnPopup(playerPos, `+${earnedCoins}🪙 GEM!`, '#f472b6');
          } else {
            sfx.playCoin(comboCount);
            burst(playerPos, 0xfacc15, 10);
            const tag = mult > 1.0 ? `+${earnedCoins}🪙 ×${mult}` : `+${earnedCoins}🪙`;
            spawnPopup(playerPos, tag, '#fde047');
          }
        }
      }
    }

    if (charMode) {
      updateComboHUD(dt);
    }
  }

  function hideComboBadge() {
    if (comboBadgeEl) comboBadgeEl.classList.add('hidden');
  }

  return { ensureZone, respawnOutdoor, update, hideComboBadge };
}

function createObjectiveNavigator(scene) {
  const objectiveBarEl = document.getElementById('objectiveBar');
  const objectiveTextEl = document.getElementById('objectiveText');

  const navArrowGroup = new THREE.Group();
  navArrowGroup.name = 'ObjectiveNavArrow';
  const navArrowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const arrowShaft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.36), navArrowMat);
  arrowShaft.position.z = -0.1;
  const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 4), navArrowMat);
  arrowHead.rotation.x = Math.PI / 2;
  arrowHead.rotation.y = Math.PI / 4;
  arrowHead.position.z = 0.22;
  navArrowGroup.add(arrowShaft, arrowHead);
  navArrowGroup.visible = false;
  scene.add(navArrowGroup);

  function resolveTarget(playerPos, activeZoneId, activeInteractables, nextQuestId, activeChallenge) {
    if (activeChallenge?.type === 'speedrun') {
      const ring = SPEEDRUN_RINGS[activeChallenge.ringIdx];
      return { pos: ring.pos, label: `⏱️ ${ring.label}`, isGold: true };
    }
    if (!nextQuestId) return null;
    const spec = QUEST_TARGET_MAP[nextQuestId];
    if (!spec) return null;

    if (activeZoneId === 'outdoor') {
      return { pos: spec.portalPos, label: `🎯 ${spec.outLabel}`, isGold: false };
    }
    if (activeZoneId !== spec.buildingId) {
      const exitItem = activeInteractables.find((it) => it.type === 'exitBuilding');
      return exitItem ? { pos: exitItem.pos, label: `🎯 야외로 이동 후 ${spec.outLabel}`, isGold: false } : null;
    }

    if (Math.abs(playerPos.y - spec.floorY) > 2.6) {
      let bestEv = null;
      let bestD = Infinity;
      for (const it of activeInteractables) {
        if (it.type === 'elevator' && Math.abs(it.pos.y - (playerPos.y + 1.0)) < 3.0) {
          const d = it.pos.distanceTo(playerPos);
          if (d < bestD) {
            bestD = d;
            bestEv = it;
          }
        }
      }
      if (bestEv) {
        return { pos: bestEv.pos, label: `🛗 E/V 타고 목표 층 이동 (${spec.inLabel})`, isGold: false };
      }
    }

    const targetItem = activeInteractables.find((it) => it.id === spec.interactableId);
    return targetItem ? { pos: targetItem.pos, label: `🎯 ${spec.inLabel}`, isGold: false } : null;
  }

  function update(animTime, { playerPos, activeZoneId, activeInteractables, nextQuestId, activeChallenge }) {
    const target = resolveTarget(playerPos, activeZoneId, activeInteractables, nextQuestId, activeChallenge);
    if (target) {
      const dx = target.pos.x - playerPos.x;
      const dz = target.pos.z - playerPos.z;
      const dist2D = Math.hypot(dx, dz);

      navArrowGroup.visible = dist2D > 2.2;
      navArrowGroup.position.set(
        playerPos.x,
        playerPos.y + 2.35 + Math.sin(animTime * 4.2) * 0.08,
        playerPos.z
      );
      navArrowGroup.rotation.y = Math.atan2(dx, dz);
      navArrowMat.color.setHex(target.isGold ? 0xfacc15 : 0x38bdf8);
      navArrowMat.emissive.setHex(target.isGold ? 0xd97706 : 0x0284c7);

      if (objectiveBarEl && objectiveTextEl) {
        objectiveBarEl.classList.remove('hidden');
        objectiveTextEl.textContent = `${target.label} · ${Math.round(dist2D)}m`;
      }
    } else {
      navArrowGroup.visible = false;
      if (objectiveBarEl) {
        if (nextQuestId === null && activeZoneId === 'outdoor' && objectiveTextEl) {
          objectiveBarEl.classList.remove('hidden');
          objectiveTextEl.textContent = '🏆 오늘의 일과 완주! 타임어택·업적·점프맵에 도전해 보세요!';
        } else {
          objectiveBarEl.classList.add('hidden');
        }
      }
    }
  }

  function hide() {
    navArrowGroup.visible = false;
    if (objectiveBarEl) objectiveBarEl.classList.add('hidden');
  }

  return { update, hide };
}

function createTimeAttackController({
  scene,
  groundAt,
  gameplay,
  outdoorInteractables,
  onTeleportOutdoor,
  sfx,
  burst,
  spawnPopup,
  respawnOutdoorCoins,
}) {
  const timerBannerEl = document.getElementById('timerBanner');
  const timerTitleEl = document.getElementById('timerChallengeTitle');
  const timerValueEl = document.getElementById('timerChallengeValue');
  const cancelChallengeBtnEl = document.getElementById('cancelChallengeBtn');

  const speedrunGroup = new THREE.Group();
  speedrunGroup.name = 'SpeedrunVisuals';
  scene.add(speedrunGroup);

  const gateY = groundAt(-23.8, 35.8) ?? 0.08;
  const startPadGroup = new THREE.Group();
  startPadGroup.position.set(-23.8, gateY, 35.8);
  const startRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.0, 0.08, 10, 28),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 1.0 })
  );
  startRing.rotation.x = Math.PI / 2;
  startRing.position.y = 0.08;
  const startSign = createBannerSign('⏱️ 타임어택 챌린지', '#facc15');
  startSign.position.set(0, 2.35, 0);
  startPadGroup.add(startRing, startSign);
  scene.add(startPadGroup);

  if (Array.isArray(outdoorInteractables)) {
    outdoorInteractables.push({
      id: 'outdoor-time-attack-hub',
      type: 'openTimeAttack',
      prompt: '⏱️ 타임어택 챌린지 열기 (오르막 스피드런 · 60초 코인 러시)',
      pos: new THREE.Vector3(-23.8, gateY + 1.0, 35.8),
      radius: 2.35,
    });
  }

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.15,
    roughness: 0.2,
  });
  const speedrunRingMeshes = SPEEDRUN_RINGS.map((r, i) => {
    const torus = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.14, 12, 32), ringMat);
    torus.position.copy(r.pos);
    torus.visible = false;
    speedrunGroup.add(torus);
    return { torus, def: r, idx: i };
  });

  let activeChallenge = null;

  function updateHUD() {
    if (!timerBannerEl || !timerTitleEl || !timerValueEl) return;
    if (!activeChallenge) {
      timerBannerEl.classList.add('hidden');
      return;
    }
    timerBannerEl.classList.remove('hidden');
    if (activeChallenge.type === 'speedrun') {
      timerTitleEl.textContent = `🏃 오르막 스피드런 (${activeChallenge.ringIdx + 1}/${SPEEDRUN_RINGS.length})`;
      timerValueEl.textContent = `${activeChallenge.elapsed.toFixed(2)}s`;
    } else {
      timerTitleEl.textContent = `🪙 코인 러시 ×2 (수집 ${activeChallenge.rushCoins}🪙)`;
      timerValueEl.textContent = `${Math.max(0, activeChallenge.remaining).toFixed(1)}s`;
    }
  }

  function cancel(silent = false) {
    activeChallenge = null;
    speedrunRingMeshes.forEach((m) => {
      m.torus.visible = false;
    });
    updateHUD();
    if (!silent) {
      gameplay.showToast('⏱️ 타임어택 도전을 종료했습니다.');
    }
  }

  if (cancelChallengeBtnEl) {
    cancelChallengeBtnEl.addEventListener('click', () => cancel(false));
  }

  function startSpeedrun() {
    cancel(true);
    if (typeof onTeleportOutdoor === 'function') {
      onTeleportOutdoor(new THREE.Vector3(-28, groundAt(-28, 35.2) ?? 0.08, 35.2), Math.PI);
    }
    activeChallenge = { type: 'speedrun', elapsed: 0, ringIdx: 0 };
    speedrunRingMeshes.forEach((m, i) => {
      m.torus.visible = i === 0;
    });
    sfx.playTick(true);
    updateHUD();
    gameplay.showToast('🏃 오르막 스피드런 시작! 황금 링을 통과해 본관 안마당까지 질주하세요!');
  }

  function startCoinRush(activeZoneId) {
    cancel(true);
    if (activeZoneId !== 'outdoor' && typeof onTeleportOutdoor === 'function') {
      onTeleportOutdoor(new THREE.Vector3(-28, groundAt(-28, 35.2) ?? 0.08, 35.2), Math.PI);
    }
    respawnOutdoorCoins();
    activeChallenge = { type: 'coinRush', remaining: 60.0, rushCoins: 0, lastTickSec: 60 };
    sfx.playTick(true);
    updateHUD();
    gameplay.showToast('🪙 60초 캠퍼스 코인 러시 시작! 모든 코인·젬 획득량이 2배(×2)가 됩니다!');
  }

  function update(dt, animTime, charMode, playerPos) {
    startRing.rotation.z = animTime * 1.6;
    if (!charMode || !activeChallenge) return;

    if (activeChallenge.type === 'speedrun') {
      activeChallenge.elapsed += dt;
      const curRing = speedrunRingMeshes[activeChallenge.ringIdx];
      if (curRing) {
        curRing.torus.rotation.y += dt * 2.5;
        const d = Math.hypot(
          playerPos.x - curRing.def.pos.x,
          playerPos.y + 0.9 - curRing.def.pos.y,
          playerPos.z - curRing.def.pos.z
        );
        if (d < 2.65) {
          curRing.torus.visible = false;
          burst(curRing.def.pos, 0xfbbf24, 18);
          if (activeChallenge.ringIdx + 1 < SPEEDRUN_RINGS.length) {
            activeChallenge.ringIdx += 1;
            speedrunRingMeshes[activeChallenge.ringIdx].torus.visible = true;
            sfx.playCoin(activeChallenge.ringIdx + 3);
            spawnPopup(playerPos, `체크포인트 ${activeChallenge.ringIdx}/5!`, '#fbbf24');
          } else {
            const finalTime = activeChallenge.elapsed;
            cancel(true);
            sfx.playFinish();
            burst(playerPos, 0xfbbf24, 28);
            gameplay.recordTimeAttackResult('speedrun', finalTime);
          }
        }
      }
      updateHUD();
    } else if (activeChallenge.type === 'coinRush') {
      activeChallenge.remaining -= dt;
      const secCeil = Math.ceil(activeChallenge.remaining);
      if (secCeil !== activeChallenge.lastTickSec && secCeil <= 5 && secCeil >= 1) {
        activeChallenge.lastTickSec = secCeil;
        sfx.playTick(true);
      }
      if (activeChallenge.remaining <= 0) {
        const totalRush = activeChallenge.rushCoins;
        cancel(true);
        sfx.playFinish();
        burst(playerPos, 0x38bdf8, 28);
        gameplay.recordTimeAttackResult('coinRush', totalRush);
      } else {
        updateHUD();
      }
    }
  }

  function setOutdoorVisible(isOutdoor) {
    startPadGroup.visible = isOutdoor;
    speedrunGroup.visible = isOutdoor;
    if (!isOutdoor && activeChallenge) {
      cancel(true);
    }
  }

  return {
    startSpeedrun,
    startCoinRush,
    cancel,
    update,
    setOutdoorVisible,
    getActiveChallenge: () => activeChallenge,
  };
}

export function createGamificationWorld({
  scene,
  camera,
  groundAt,
  gameplay,
  outdoorInteractables,
  onTeleportOutdoor,
  storage = undefined,
}) {
  const sfx = createSFXEngine(storage);
  const particles = createParticleSystem(scene);
  const spawnPopup = createFloatingPopupSpawner(camera);
  const collectibles = createCollectibleManager({
    scene,
    groundAt,
    gameplay,
    sfx,
    burst: particles.burst,
    spawnPopup,
  });
  const navigator = createObjectiveNavigator(scene);
  const timeAttack = createTimeAttackController({
    scene,
    groundAt,
    gameplay,
    outdoorInteractables,
    onTeleportOutdoor,
    sfx,
    burst: particles.burst,
    spawnPopup,
    respawnOutdoorCoins: collectibles.respawnOutdoor,
  });

  let activeZoneRef = 'outdoor';
  let animTime = 0;

  collectibles.ensureZone('outdoor');

  return {
    sfx,
    burst: particles.burst,
    spawnPopup,
    setActiveZone(zoneId) {
      activeZoneRef = zoneId;
      timeAttack.setOutdoorVisible(zoneId === 'outdoor');
      collectibles.ensureZone(zoneId);
    },
    setCharMode(enabled) {
      if (!enabled) {
        navigator.hide();
        collectibles.hideComboBadge();
        if (timeAttack.getActiveChallenge()) {
          timeAttack.cancel(true);
        }
      }
    },
    startSpeedrun: () => timeAttack.startSpeedrun(),
    startCoinRush: () => timeAttack.startCoinRush(activeZoneRef),
    cancelChallenge: (silent) => timeAttack.cancel(silent),
    update(dt, { charMode, playerPos, activeZoneId, activeInteractables, nextQuestId }) {
      animTime += dt;
      particles.update(dt);

      const activeChallenge = timeAttack.getActiveChallenge();
      collectibles.update(dt, animTime, { charMode, playerPos, activeZoneId, activeChallenge });

      if (!charMode) return;

      timeAttack.update(dt, animTime, charMode, playerPos);
      navigator.update(animTime, {
        playerPos,
        activeZoneId,
        activeInteractables,
        nextQuestId,
        activeChallenge: timeAttack.getActiveChallenge(),
      });
    },
  };
}
