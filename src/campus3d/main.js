import * as THREE from 'three';
import { STUDENT_SPAWN, WALK_CONFIG } from './data/campusData.js';
import { createSceneRig } from './scene/sceneSetup.js';
import { createCampusAssets } from './scene/textures.js';
import { buildEnvironment } from './world/environment.js';
import { buildDormsAndSmartFarm, buildITCenter, buildMainBuilding } from './world/buildings.js';
import { setupOutdoorPortals } from './interiors/outdoorPortals.js';
import { createInteriorManager } from './interiors/buildings.js';
import { createSchoolgirl } from './student/schoolgirl.js';
import { createGameplayController } from './gameplay/controller.js';
import { createGamificationWorld } from './gamification/world.js';
import { createPhysicsController } from './controls/physics.js';
import { createInputController } from './controls/inputController.js';
import { createCampusHud } from './ui/campusHud.js';
import { runCampusSelftest } from './selftest.js';
import { GAMEPLAY_STORAGE_KEY } from './gameplay/data.js';
import { MUTE_STORAGE_KEY } from './gamification/sfx.js';
import { isLocalSelftest } from '../firebase/config.js';
import { mountAccountBar, promptLegacyMigration, requireGoogleAuth } from '../firebase/authGate.js';
import { createFirestoreAppIo, createSyncedStorage } from '../firebase/syncedStorage.js';

const CAMPUS_DOC_MAPPINGS = {
  campus3d: { keys: [GAMEPLAY_STORAGE_KEY, MUTE_STORAGE_KEY], debounceMs: 1200 },
};

const CAMPUS_LEGACY_LABELS = {
  [GAMEPLAY_STORAGE_KEY]: '레벨 · 경험치 · 코인 · 업그레이드 · 일과 · 옷장 아이템',
  [MUTE_STORAGE_KEY]: '효과음 음소거 설정',
};

function bootCampus3d(storage) {
const container = document.getElementById('canvas-container');
const { scene, camera, renderer, composer, bloomPass, controls, sky, applyTimeMode } =
  createSceneRig(container);
const assets = createCampusAssets(renderer);

const walkableMeshes = [];
const colliderMeshes = [];
const colliderBoxes = [];
const colliderCircles = [];
const clickableTargets = [];

const registry = {
  clickableTargets,
  addWalkable: (...meshes) => meshes.forEach((m) => { if (m) walkableMeshes.push(m); }),
  addColliderMesh: (...meshes) => meshes.forEach((m) => { if (m) colliderMeshes.push(m); }),
  addColliderCircle: (x, z, r) => colliderCircles.push({ x, z, r }),
};

const floorSystem = {
  main: { group: null, exterior: null, floorGroups: {}, activeFloor: 'EXT' },
  itcenter: { group: null, exterior: null, floorGroups: {}, activeFloor: 'EXT' },
  field: { group: null, exterior: null, floorGroups: {}, activeFloor: 'EXT' },
  hakbong: { group: null, exterior: null, floorGroups: {}, activeFloor: 'EXT' },
  woojung: { group: null, exterior: null, floorGroups: {}, activeFloor: 'EXT' },
};

const worldCtx = { scene, assets, registry, floorSystem };
buildEnvironment(worldCtx);
buildMainBuilding(worldCtx);
buildITCenter(worldCtx);
buildDormsAndSmartFarm(worldCtx);

const outdoorPortals = setupOutdoorPortals(scene, registry.addWalkable);

scene.updateMatrixWorld(true);
colliderMeshes.forEach((m) => {
  colliderBoxes.push(new THREE.Box3().setFromObject(m));
});

// 야외 씬 오브젝트 스냅샷 (student, interiorManager, gamification 추가 전에 캡처!)
const outdoorSceneObjects = scene.children.slice();
const interiorManager = createInteriorManager(scene);

const worldState = {
  activeZoneId: 'outdoor',
  activeIndoorZone: null,
  activeWalkables: walkableMeshes,
  activeColliderBoxes: colliderBoxes,
  activeColliderCircles: colliderCircles,
  activeInteractables: outdoorPortals.interactables,
  activeCameraBlockers: [],
};

let lastReturnSpot = null;
let lastIndoorFloorLabel = '';
let labelsVisible = true;
let charMode = false;
let currentTimeMode = 'day';
let camAnim = null;
const savedOutdoorVisibility = new Map();

const student = createSchoolgirl({ grade: 1 });
const playerPos = new THREE.Vector3(STUDENT_SPAWN.x, 0.08, STUDENT_SPAWN.z);

let gameplay = null;
let gamification = null;

const physics = createPhysicsController({
  student,
  playerPos,
  worldState,
  getJumpMultiplier: () => (gameplay ? gameplay.getJumpMultiplier() : 1.0),
  onJump: () => {
    if (gameplay) gameplay.recordJump();
    if (gamification) gamification.sfx.playJump();
  },
  onJumpPadBounce: () => {
    if (gamification) {
      gamification.sfx.playBounce();
      gamification.burst(playerPos, 0xfacc15, 14);
    }
  },
  onHazardRespawn: () => {
    if (gameplay) gameplay.showToast('💫 매트로 떨어져 시작 지점으로 복귀했습니다!');
  },
});

const spawnGroundY = physics.groundAt(STUDENT_SPAWN.x, STUDENT_SPAWN.z) ?? 0.08;
playerPos.set(STUDENT_SPAWN.x, spawnGroundY, STUDENT_SPAWN.z);
student.root.position.copy(playerPos);
student.root.rotation.y = 0;
scene.add(student.root);
clickableTargets.push(...student.hitMeshes);

const screenFadeEl = document.getElementById('screenFade');

function runFadeTransition(fn) {
  if (!screenFadeEl) {
    fn();
    return;
  }
  screenFadeEl.classList.add('active');
  setTimeout(() => {
    try {
      fn();
    } finally {
      requestAnimationFrame(() => screenFadeEl.classList.remove('active'));
    }
  }, 180);
}

function snapCameraBehindPlayer(dist = 4.6, height = 2.3) {
  const yaw = student.root.rotation.y;
  controls.target.set(playerPos.x, playerPos.y + 1.35, playerPos.z);
  camera.position.set(
    playerPos.x - Math.sin(yaw) * dist,
    playerPos.y + height,
    playerPos.z - Math.cos(yaw) * dist
  );
  camAnim = null;
}

function enterBuilding(buildingId, spawnKey = 'lobby1F', { instant = false } = {}) {
  const zone = interiorManager.getOrBuild(buildingId);
  if (!zone) return false;

  if (!charMode) enterCharMode({ skipAnim: true });

  if (!worldState.activeIndoorZone) {
    savedOutdoorVisibility.clear();
    outdoorSceneObjects.forEach((obj) => {
      savedOutdoorVisibility.set(obj, obj.visible);
      obj.visible = false;
    });
  } else if (worldState.activeIndoorZone !== zone) {
    worldState.activeIndoorZone.group.visible = false;
  }

  zone.group.visible = true;
  sky.visible = false;
  scene.background = new THREE.Color(buildingId === 'smartfarm' ? 0xdbeafe : 0x1e293b);
  scene.fog = null;
  bloomPass.enabled = false;
  scene.environmentIntensity = 0.16;
  renderer.toneMappingExposure = 0.96;

  worldState.activeZoneId = buildingId;
  worldState.activeIndoorZone = zone;
  worldState.activeWalkables = zone.walkables;
  worldState.activeColliderBoxes = zone.colliderBoxes;
  worldState.activeColliderCircles = zone.colliderCircles;
  worldState.activeInteractables = zone.interactables;
  worldState.activeCameraBlockers = zone.cameraBlockers;

  lastReturnSpot =
    outdoorPortals.returnMap[`${buildingId}:${spawnKey}`] ||
    outdoorPortals.returnMap[buildingId] ||
    { pos: [STUDENT_SPAWN.x, spawnGroundY, STUDENT_SPAWN.z], yaw: 0 };

  const sp = zone.spawns[spawnKey] || zone.spawns.lobby1F || Object.values(zone.spawns)[0];
  playerPos.set(sp.x, sp.y, sp.z);
  student.root.position.copy(playerPos);
  student.root.rotation.y = sp.yaw ?? Math.PI;
  physics.resetMovementState({ grounded: true, sitting: false, checkpoint: [sp.x, sp.y, sp.z] });

  controls.minDistance = 2.0;
  controls.maxDistance = 8.5;
  if (!instant) snapCameraBehindPlayer(4.6, 2.3);

  lastIndoorFloorLabel = zone.getFloorNameAtY(playerPos.y);
  gamification.setActiveZone(buildingId);
  gameplay.recordBuildingStamp(buildingId, zone.title);
  gameplay.setLocationLabel(`${zone.title} · ${lastIndoorFloorLabel}`, true);
  return true;
}

function exitBuilding({ skipCameraSnap = false } = {}) {
  if (!worldState.activeIndoorZone) return;
  worldState.activeIndoorZone.group.visible = false;

  outdoorSceneObjects.forEach((obj) => {
    const prevVis = savedOutdoorVisibility.has(obj) ? savedOutdoorVisibility.get(obj) : true;
    obj.visible = prevVis;
  });
  savedOutdoorVisibility.clear();

  worldState.activeIndoorZone = null;
  worldState.activeZoneId = 'outdoor';
  worldState.activeWalkables = walkableMeshes;
  worldState.activeColliderBoxes = colliderBoxes;
  worldState.activeColliderCircles = colliderCircles;
  worldState.activeInteractables = outdoorPortals.interactables;
  worldState.activeCameraBlockers = [];
  lastIndoorFloorLabel = '';
  gamification.setActiveZone('outdoor');

  applyTimeMode(currentTimeMode, { isIndoor: false, windowMaterials: assets.windowMaterials });

  const ret = lastReturnSpot || { pos: [STUDENT_SPAWN.x, spawnGroundY, STUDENT_SPAWN.z], yaw: 0 };
  const [rx, ry, rz] = ret.pos;
  const landedY = physics.groundAt(rx, rz, ry) ?? ry;
  playerPos.set(rx, landedY, rz);
  student.root.position.copy(playerPos);
  student.root.rotation.y = ret.yaw ?? 0;
  physics.resetMovementState({ grounded: true, sitting: false, checkpoint: null });

  if (charMode) {
    controls.minDistance = 3.2;
    controls.maxDistance = 38;
    if (!skipCameraSnap) snapCameraBehindPlayer(7.8, 3.5);
  }
  gameplay.setLocationLabel('야외 캠퍼스', false);
}

function teleportInsideFloor(floorKey) {
  const zone = worldState.activeIndoorZone;
  if (!zone) return;
  const sp = zone.spawns[floorKey];
  if (!sp) return;

  const prevPos = playerPos.clone();
  playerPos.set(sp.x, sp.y, sp.z);
  student.root.position.copy(playerPos);
  student.root.rotation.y = sp.yaw ?? Math.PI / 2;
  physics.resetMovementState({ grounded: true, sitting: false, checkpoint: [sp.x, sp.y, sp.z] });

  const delta = new THREE.Vector3().subVectors(playerPos, prevPos);
  camera.position.add(delta);
  controls.target.add(delta);

  lastIndoorFloorLabel = zone.getFloorNameAtY(playerPos.y);
  gameplay.setLocationLabel(`${zone.title} · ${lastIndoorFloorLabel}`, true);
}

function toggleSit(sitPos, sitYaw = 0, forceSit = false) {
  if (!sitPos) return;
  const nextSit = forceSit ? true : !physics.getIsSitting();
  physics.setSitting(nextSit);
  if (nextSit) {
    playerPos.copy(sitPos);
    student.root.position.copy(sitPos);
    student.root.rotation.y = sitYaw;
    physics.resetMovementState({ grounded: true, sitting: true });
  }
}

gameplay = createGameplayController({
  camera,
  student,
  onEnterBuilding: (bId, sKey) => runFadeTransition(() => enterBuilding(bId, sKey)),
  onExitBuilding: () => runFadeTransition(() => exitBuilding()),
  onTeleportInside: teleportInsideFloor,
  onToggleSit: toggleSit,
  storage,
});

gamification = createGamificationWorld({
  scene,
  camera,
  groundAt: (x, z) => physics.groundAt(x, z),
  gameplay,
  outdoorInteractables: outdoorPortals.interactables,
  onTeleportOutdoor: (posVec, yaw = Math.PI) => {
    if (!charMode) enterCharMode({ skipAnim: true });
    if (worldState.activeIndoorZone) exitBuilding({ skipCameraSnap: true });
    const gy = physics.groundAt(posVec.x, posVec.z, posVec.y) ?? posVec.y;
    playerPos.set(posVec.x, gy, posVec.z);
    student.root.position.copy(playerPos);
    student.root.rotation.y = yaw;
    physics.resetMovementState({ grounded: true, sitting: false });
    gamification.setActiveZone('outdoor');
    snapCameraBehindPlayer(7.8, 3.5);
  },
  storage,
});

gameplay.setFeedbackHooks({
  onFX: ({ type, text }) => {
    if (type === 'levelUp') {
      gamification.sfx.playLevelUp();
      gamification.burst(playerPos, 0xfbbf24, 24);
      if (text) gamification.spawnPopup(playerPos, text, '#fbbf24');
    } else {
      gamification.sfx.playQuest();
      gamification.burst(playerPos, 0x38bdf8, 16);
      if (text) gamification.spawnPopup(playerPos, text, '#38bdf8');
    }
  },
  onStartSpeedrun: () => gamification.startSpeedrun(),
  onStartCoinRush: () => gamification.startCoinRush(),
});

const hudSoundBtnEl = document.getElementById('hudSoundBtn');
if (hudSoundBtnEl) {
  hudSoundBtnEl.textContent = gamification.sfx.isMuted() ? '🔇' : '🔊';
  hudSoundBtnEl.addEventListener('click', () => {
    hudSoundBtnEl.textContent = gamification.sfx.toggleMute() ? '🔇' : '🔊';
  });
}

let input = null;
let hud = null;

function enterCharMode({ skipAnim = false } = {}) {
  if (charMode) return;
  charMode = true;
  input.clearInputs();

  Object.keys(floorSystem).forEach((bKey) => {
    if (floorSystem[bKey]?.activeFloor !== 'EXT') {
      hud.setBuildingFloor(bKey, 'EXT');
    }
  });

  hud.setCharModeUI(true);
  input.setTouchControlsVisible(true);

  gameplay.setVisible(true);
  gamification.setCharMode(true);
  gamification.setActiveZone(worldState.activeZoneId);
  gameplay.setLocationLabel(
    worldState.activeIndoorZone
      ? `${worldState.activeIndoorZone.title} · ${worldState.activeIndoorZone.getFloorNameAtY(playerPos.y)}`
      : '야외 캠퍼스',
    Boolean(worldState.activeIndoorZone)
  );

  controls.minDistance = worldState.activeIndoorZone ? 2.0 : 3.2;
  controls.maxDistance = worldState.activeIndoorZone ? 8.5 : 38;

  if (!skipAnim) {
    camAnim = {
      startPos: camera.position.clone(),
      endPos: new THREE.Vector3(playerPos.x, playerPos.y + 3.5, playerPos.z + 7.8),
      startTarget: controls.target.clone(),
      endTarget: new THREE.Vector3(playerPos.x, playerPos.y + 1.35, playerPos.z),
      t: 0,
    };
  }
}

function exitCharMode({ skipFocus = false } = {}) {
  if (!charMode) return;
  if (worldState.activeIndoorZone) exitBuilding({ skipCameraSnap: true });

  charMode = false;
  physics.setSitting(false);
  input.resetAll();
  input.setTouchControlsVisible(false);
  gameplay.setVisible(false);
  gamification.setCharMode(false);
  hud.setCharModeUI(false);

  controls.minDistance = 12;
  controls.maxDistance = 210;

  if (!skipFocus) focusView('overview');
}

function toggleCharMode() {
  if (charMode) exitCharMode();
  else enterCharMode();
}

function focusView(key) {
  if (charMode) exitCharMode({ skipFocus: true });
  const info = hud.updateViewSelection(key);
  camAnim = {
    startPos: camera.position.clone(),
    endPos: new THREE.Vector3(...info.camPos),
    startTarget: controls.target.clone(),
    endTarget: new THREE.Vector3(...info.target),
    t: 0,
  };
}

hud = createCampusHud({
  floorSystem,
  camera,
  controls,
  onFocusView: focusView,
  onEnterBuildingQuick: (bId) => runFadeTransition(() => enterBuilding(bId, 'lobby1F')),
  onTimeModeChange: (mode) => {
    currentTimeMode = mode;
    applyTimeMode(mode, {
      isIndoor: Boolean(worldState.activeIndoorZone),
      windowMaterials: assets.windowMaterials,
    });
  },
  onToggleLabels: () => {
    labelsVisible = !labelsVisible;
    assets.allLabels.forEach((l) => { l.visible = labelsVisible; });
    return labelsVisible;
  },
  onToggleCharMode: toggleCharMode,
  onRequestCamAnim: (anim) => { camAnim = anim; },
});

input = createInputController({
  rendererDom: renderer.domElement,
  camera,
  clickableTargets,
  isCharMode: () => charMode,
  isModalOpen: () => gameplay.isModalOpen(),
  onToggleCharMode: toggleCharMode,
  onExitCharMode: () => exitCharMode(),
  onEnterCharMode: () => enterCharMode(),
  onFocusView: focusView,
  onJump: () => physics.triggerJump(charMode),
  onInteract: () => gameplay.triggerInteract(worldState.activeIndoorZone),
});

const clock = new THREE.Clock();
const camForward = new THREE.Vector3();
const camRight = new THREE.Vector3();
const desiredTarget = new THREE.Vector3();
const camDelta = new THREE.Vector3();
const camOccludeRay = new THREE.Raycaster();
const camDirVec = new THREE.Vector3();

function updateCharacterAndCamera(dt) {
  const { inX, inY, moveStrength, isRunning } = input.getMovementInput();

  let actuallyMoved = false;
  if (moveStrength > 0.02) {
    if (physics.getIsSitting()) physics.setSitting(false);

    camForward.subVectors(controls.target, camera.position);
    camForward.y = 0;
    if (camForward.lengthSq() < 1e-6) camForward.set(0, 0, -1);
    camForward.normalize();
    camRight.set(-camForward.z, 0, camForward.x);

    const dirX = camForward.x * inY + camRight.x * inX;
    const dirZ = camForward.z * inY + camRight.z * inX;
    const stepSpeed =
      (isRunning ? WALK_CONFIG.run : WALK_CONFIG.speed) * moveStrength * gameplay.getSpeedMultiplier();

    actuallyMoved = physics.getIsGrounded()
      ? physics.tryMove(playerPos, dirX * stepSpeed * dt, dirZ * stepSpeed * dt)
      : physics.tryAirMove(playerPos, dirX * stepSpeed * dt, dirZ * stepSpeed * dt);
    student.setYaw(Math.atan2(dirX, dirZ), dt);
  }

  if (charMode) physics.stepVerticalPhysics(dt);

  student.root.position.x = playerPos.x;
  student.root.position.z = playerPos.z;
  student.root.position.y = physics.getIsGrounded()
    ? THREE.MathUtils.lerp(student.root.position.y, playerPos.y, Math.min(1, dt * 18))
    : playerPos.y;

  student.update(dt, actuallyMoved ? moveStrength : 0, isRunning, {
    airborne: !physics.getIsGrounded(),
    velY: physics.getPlayerVelY(),
    sitting: physics.getIsSitting(),
  });

  if (!charMode) return;

  desiredTarget.set(playerPos.x, student.root.position.y + 1.35, playerPos.z);
  if (camAnim) {
    camDelta.subVectors(desiredTarget, camAnim.endTarget);
    camAnim.endTarget.copy(desiredTarget);
    camAnim.endPos.add(camDelta);
  } else {
    camDelta.subVectors(desiredTarget, controls.target);
    camera.position.add(camDelta);
    controls.target.copy(desiredTarget);

    if (worldState.activeIndoorZone && worldState.activeCameraBlockers.length > 0) {
      camDirVec.subVectors(camera.position, controls.target);
      const desiredDist = camDirVec.length();
      if (desiredDist > 0.2) {
        camDirVec.normalize();
        camOccludeRay.set(controls.target, camDirVec);
        camOccludeRay.far = desiredDist;
        const occHits = camOccludeRay.intersectObjects(worldState.activeCameraBlockers, false);
        if (occHits.length > 0) {
          const safeDist = Math.max(1.2, occHits[0].distance - 0.35);
          camera.position.copy(controls.target).addScaledVector(camDirVec, safeDist);
        }
      }
    }
  }

  if (worldState.activeIndoorZone) {
    const flLabel = worldState.activeIndoorZone.getFloorNameAtY(playerPos.y);
    if (flLabel !== lastIndoorFloorLabel) {
      lastIndoorFloorLabel = flLabel;
      gameplay.setLocationLabel(`${worldState.activeIndoorZone.title} · ${flLabel}`, true);
    }
  }
}

function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);

  if (worldState.activeIndoorZone) {
    worldState.activeIndoorZone.update(dt, playerPos);
  } else {
    outdoorPortals.update(dt);
  }

  updateCharacterAndCamera(dt);

  if (camAnim) {
    camAnim.t = Math.min(1, camAnim.t + Math.max(0.03, dt * 2.6));
    const ease = 1 - Math.pow(1 - camAnim.t, 3);
    camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
    controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
    if (camAnim.t >= 1) camAnim = null;
  }

  controls.update();
  gameplay.update(dt, charMode, playerPos, worldState.activeInteractables, worldState.activeIndoorZone);
  gamification.update(dt, {
    charMode,
    playerPos,
    activeZoneId: worldState.activeZoneId,
    activeIndoorZone: worldState.activeIndoorZone,
    activeInteractables: worldState.activeInteractables,
    nextQuestId: gameplay.getNextQuestId(),
  });
  composer.render();
}

renderer.setAnimationLoop(animate);

runCampusSelftest({
  physics,
  transitions: { enterBuilding, exitBuilding, exitCharMode },
  gameplay,
  playerPos,
});
}

async function startCampusApp() {
  if (isLocalSelftest()) {
    bootCampus3d(typeof localStorage === 'undefined' ? null : localStorage);
    return;
  }

  const authSession = await requireGoogleAuth({
    theme: 'dark',
    appTitle: '디미고 3D 캠퍼스',
    appSubtitle: '캐릭터 성장, 코인, 일과 퀘스트, 옷장 데이터를 Google 계정에 저장합니다.',
  });

  let syncedStorage = null;
  const accountBar = mountAccountBar('#accountBarSlot', {
    user: authSession.user,
    onBeforeSignOut: async () => {
      if (syncedStorage) {
        await syncedStorage.flush();
        syncedStorage.destroy();
      }
    },
    signOut: authSession.signOut,
  });

  const browserStorage = typeof localStorage === 'undefined' ? null : localStorage;
  syncedStorage = await createSyncedStorage({
    uid: authSession.user.uid,
    docMappings: CAMPUS_DOC_MAPPINGS,
    io: createFirestoreAppIo(authSession.services, authSession.user.uid),
    localCache: browserStorage,
    onStatusChange: accountBar.setSyncStatus,
  });

  if (!syncedStorage.wasMigrationHandled('campus3d', browserStorage)) {
    const legacyKeys = syncedStorage.detectLegacyKeys(browserStorage);
    if (legacyKeys.length > 0) {
      const shouldImport = await promptLegacyMigration({
        theme: 'dark',
        user: authSession.user,
        title: '기존 3D 캠퍼스 RPG 기록 가져오기',
        description: '이 브라우저에 저장되어 있던 기존 캐릭터 성장 기록이 있습니다. 현재 로그인한 Google 계정으로 가져올까요?',
        items: legacyKeys.map((k) => CAMPUS_LEGACY_LABELS[k] || k),
      });
      if (shouldImport) {
        await syncedStorage.importFromLegacy(browserStorage, { clearLegacy: false });
      }
      syncedStorage.markMigrationHandled('campus3d', browserStorage);
    }
  }

  bootCampus3d(syncedStorage);
}

startCampusApp();
