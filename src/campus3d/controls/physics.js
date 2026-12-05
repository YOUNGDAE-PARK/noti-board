import * as THREE from 'three';
import { WALK_CONFIG } from '../data/campusData.js';

export function createPhysicsController({
  student,
  playerPos,
  worldState,
  getJumpMultiplier,
  onJump,
  onJumpPadBounce,
  onHazardRespawn,
}) {
  let playerVelY = 0;
  let isGrounded = true;
  let isSitting = false;
  let activeCheckpoint = null;

  const downRay = new THREE.Raycaster();
  const rayOrigin = new THREE.Vector3();
  const DOWN_DIR = new THREE.Vector3(0, -1, 0);

  function groundAt(x, z, fromY = null, customFar = null) {
    if (typeof fromY === 'number') {
      rayOrigin.set(x, fromY + 1.5, z);
      downRay.far = customFar ?? 5.0;
    } else {
      rayOrigin.set(x, 30, z);
      downRay.far = customFar ?? 40.0;
    }
    downRay.set(rayOrigin, DOWN_DIR);
    const hits = downRay.intersectObjects(worldState.activeWalkables, false);
    return hits.length > 0 ? hits[0].point.y : null;
  }

  function blocked(x, z, y) {
    for (const b of worldState.activeColliderBoxes) {
      if (
        x > b.min.x - WALK_CONFIG.radius &&
        x < b.max.x + WALK_CONFIG.radius &&
        z > b.min.z - WALK_CONFIG.radius &&
        z < b.max.z + WALK_CONFIG.radius &&
        y + 1.4 > b.min.y &&
        y < b.max.y - 0.05
      ) {
        return true;
      }
    }
    for (const c of worldState.activeColliderCircles) {
      if (c.minY !== undefined && (y + 1.4 <= c.minY || y >= c.maxY)) {
        continue;
      }
      if (Math.hypot(x - c.x, z - c.z) < c.r + WALK_CONFIG.radius) {
        return true;
      }
    }
    return false;
  }

  function canStandAt(nx, nz, curY) {
    const gy = groundAt(nx, nz, curY);
    if (gy === null) return null;
    if (gy - curY > WALK_CONFIG.maxStepUp || curY - gy > WALK_CONFIG.maxDrop) return null;
    if (blocked(nx, nz, gy)) return null;
    return gy;
  }

  function canStepOffIndoors(nx, nz, curY) {
    if (!worldState.activeIndoorZone) return false;
    if (blocked(nx, nz, curY)) return false;
    const deeperGround = groundAt(nx, nz, curY, 16.0);
    return deeperGround !== null && curY - deeperGround > WALK_CONFIG.maxDrop;
  }

  function tryStepOffset(pos, dx, dz) {
    const nx = pos.x + dx;
    const nz = pos.z + dz;
    const gy = canStandAt(nx, nz, pos.y);
    if (gy !== null) {
      pos.set(nx, gy, nz);
      return true;
    }
    if (canStepOffIndoors(nx, nz, pos.y)) {
      pos.x = nx;
      pos.z = nz;
      isGrounded = false;
      playerVelY = 0;
      return true;
    }
    return false;
  }

  function tryMove(pos, dx, dz) {
    if (Math.abs(dx) < 1e-6 && Math.abs(dz) < 1e-6) return false;
    if (tryStepOffset(pos, dx, dz)) return true;

    let moved = false;
    if (Math.abs(dx) > 1e-6 && tryStepOffset(pos, dx, 0)) moved = true;
    if (Math.abs(dz) > 1e-6 && tryStepOffset(pos, 0, dz)) moved = true;
    return moved;
  }

  function tryAirMove(pos, dx, dz) {
    if (Math.abs(dx) < 1e-6 && Math.abs(dz) < 1e-6) return false;
    if (!blocked(pos.x + dx, pos.z + dz, pos.y)) {
      pos.x += dx;
      pos.z += dz;
      return true;
    }
    let moved = false;
    if (Math.abs(dx) > 1e-6 && !blocked(pos.x + dx, pos.z, pos.y)) {
      pos.x += dx;
      moved = true;
    }
    if (Math.abs(dz) > 1e-6 && !blocked(pos.x, pos.z + dz, pos.y)) {
      pos.z += dz;
      moved = true;
    }
    return moved;
  }

  function triggerJump(charMode) {
    if (!charMode) return;
    if (isSitting) isSitting = false;
    if (!isGrounded) return;

    const jumpMul = getJumpMultiplier ? getJumpMultiplier() : 1.0;
    playerVelY = WALK_CONFIG.jump * jumpMul;
    isGrounded = false;
    if (onJump) onJump();
  }

  function applyMovingPlatformCarry() {
    if (!isGrounded || !worldState.activeIndoorZone) return;
    for (const mp of worldState.activeIndoorZone.movingPlatforms) {
      const mx = mp.mesh.position.x;
      const my = mp.mesh.position.y + mp.topOffset;
      const mz = mp.mesh.position.z;
      if (
        Math.abs(playerPos.x - mx) <= mp.halfW &&
        Math.abs(playerPos.z - mz) <= mp.halfD &&
        Math.abs(playerPos.y - my) < 0.35
      ) {
        playerPos.add(mp.delta);
        break;
      }
    }
  }

  function checkJumpPads() {
    if (!worldState.activeIndoorZone || playerVelY > 0.5) return;
    for (const pad of worldState.activeIndoorZone.jumpPads) {
      if (
        Math.hypot(playerPos.x - pad.x, playerPos.z - pad.z) <= pad.r &&
        Math.abs(playerPos.y - pad.y) < 0.32
      ) {
        playerVelY = pad.boostVel;
        isGrounded = false;
        isSitting = false;
        if (onJumpPadBounce) onJumpPadBounce();
        break;
      }
    }
  }

  function stepGravityAndLanding(dt) {
    if (!isGrounded) {
      const prevY = playerPos.y;
      playerVelY += WALK_CONFIG.gravity * dt;
      playerPos.y += playerVelY * dt;

      if (playerVelY <= 0) {
        const groundY = groundAt(playerPos.x, playerPos.z, prevY, 12.0);
        if (groundY !== null && playerPos.y <= groundY + 0.04 && prevY >= groundY - 0.55) {
          playerPos.y = groundY;
          playerVelY = 0;
          isGrounded = true;
        }
      }
      return;
    }

    const gNow = groundAt(playerPos.x, playerPos.z, playerPos.y, 3.0);
    if (gNow === null || playerPos.y - gNow > WALK_CONFIG.maxDrop) {
      isGrounded = false;
    } else if (Math.abs(playerPos.y - gNow) <= WALK_CONFIG.maxStepUp) {
      playerPos.y = gNow;
    }
  }

  function checkCheckpointsAndHazards() {
    const zone = worldState.activeIndoorZone;
    if (!zone) return;

    for (const cp of zone.checkpoints) {
      if (Math.hypot(playerPos.x - cp.x, playerPos.z - cp.z) <= cp.r && Math.abs(playerPos.y - cp.y) < 1.2) {
        activeCheckpoint = cp.spawn;
      }
    }
    for (const hz of zone.hazardBoxes) {
      if (hz.containsPoint(playerPos) && activeCheckpoint) {
        playerPos.set(activeCheckpoint[0], activeCheckpoint[1], activeCheckpoint[2]);
        student.root.position.copy(playerPos);
        playerVelY = 0;
        isGrounded = true;
        if (onHazardRespawn) onHazardRespawn();
        break;
      }
    }
  }

  function stepVerticalPhysics(dt) {
    applyMovingPlatformCarry();
    checkJumpPads();
    stepGravityAndLanding(dt);
    checkCheckpointsAndHazards();
  }

  function resetMovementState({ grounded = true, sitting = false, checkpoint = null } = {}) {
    playerVelY = 0;
    isGrounded = grounded;
    isSitting = sitting;
    activeCheckpoint = checkpoint;
  }

  return {
    groundAt,
    blocked,
    tryMove,
    tryAirMove,
    triggerJump,
    stepVerticalPhysics,
    resetMovementState,
    getPlayerVelY: () => playerVelY,
    getIsGrounded: () => isGrounded,
    getIsSitting: () => isSitting,
    setSitting(next) {
      isSitting = next;
    },
  };
}
