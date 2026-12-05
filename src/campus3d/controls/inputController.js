import * as THREE from 'three';

const MOVEMENT_KEYS = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ShiftLeft',
  'ShiftRight',
]);

function isFormElementFocused() {
  const tag = document.activeElement?.tagName;
  return tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
}

export function createInputController({
  rendererDom,
  camera,
  clickableTargets,
  isCharMode,
  isModalOpen,
  onToggleCharMode,
  onExitCharMode,
  onEnterCharMode,
  onFocusView,
  onJump,
  onInteract,
}) {
  const keyState = new Set();
  const joyState = { active: false, pointerId: null, x: 0, y: 0 };
  let runLocked = false;
  let runHeld = false;
  let shiftPressed = false;
  let runDownTime = 0;

  const joystickEl = document.getElementById('joystick');
  const joystickKnobEl = document.getElementById('joystickKnob');
  const runBtnEl = document.getElementById('runBtn');
  const jumpBtnEl = document.getElementById('jumpBtn');

  function clearInputs() {
    keyState.clear();
    joyState.active = false;
    joyState.pointerId = null;
    joyState.x = 0;
    joyState.y = 0;
    runHeld = false;
    shiftPressed = false;
    if (joystickKnobEl) joystickKnobEl.style.transform = 'translate(0px, 0px)';
    if (runBtnEl) runBtnEl.classList.toggle('active', runLocked);
  }

  function resetAll() {
    runLocked = false;
    clearInputs();
  }

  window.addEventListener('keydown', (e) => {
    if (isFormElementFocused()) return;
    if (e.key === 'Shift' || e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.shiftKey) {
      shiftPressed = true;
    }
    if (isModalOpen()) {
      if (e.code === 'Escape') {
        document.getElementById('gameModalCloseBtn')?.click();
      }
      return;
    }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'KeyC') {
      e.preventDefault();
      onToggleCharMode();
      return;
    }
    if (isCharMode() && e.code === 'Escape') {
      onExitCharMode();
      return;
    }
    if (!isCharMode()) return;

    if (e.code === 'Space') {
      e.preventDefault();
      onJump();
      return;
    }
    if (e.code === 'KeyE') {
      e.preventDefault();
      onInteract();
      return;
    }
    if (MOVEMENT_KEYS.has(e.code)) {
      if (e.code.startsWith('Arrow')) e.preventDefault();
      keyState.add(e.code);
    }
  });

  window.addEventListener('keyup', (e) => {
    keyState.delete(e.code);
    shiftPressed = Boolean(e.shiftKey);
  });

  window.addEventListener('blur', clearInputs);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearInputs();
  });

  if (joystickEl && joystickKnobEl) {
    const MAX_JOY_R = 32;
    const updateJoystickFromEvent = (e) => {
      const rect = joystickEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const clamped = Math.min(Math.hypot(dx, dy), MAX_JOY_R);
      const angle = Math.atan2(dy, dx);
      const kx = Math.cos(angle) * clamped;
      const ky = Math.sin(angle) * clamped;
      joystickKnobEl.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;
      joyState.x = kx / MAX_JOY_R;
      joyState.y = -ky / MAX_JOY_R;
    };

    joystickEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      joystickEl.setPointerCapture(e.pointerId);
      joyState.active = true;
      joyState.pointerId = e.pointerId;
      updateJoystickFromEvent(e);
    });
    joystickEl.addEventListener('pointermove', (e) => {
      if (!joyState.active || e.pointerId !== joyState.pointerId) return;
      e.stopPropagation();
      updateJoystickFromEvent(e);
    });

    const endJoy = (e) => {
      if (joyState.pointerId !== null && e.pointerId !== joyState.pointerId) return;
      joyState.active = false;
      joyState.pointerId = null;
      joyState.x = 0;
      joyState.y = 0;
      joystickKnobEl.style.transform = 'translate(0px, 0px)';
    };
    joystickEl.addEventListener('pointerup', endJoy);
    joystickEl.addEventListener('pointercancel', endJoy);
    joystickEl.addEventListener('lostpointercapture', endJoy);
  }

  if (runBtnEl) {
    runBtnEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      runHeld = true;
      runDownTime = performance.now();
      runBtnEl.classList.add('active');
    });
    const endRunTouch = (e) => {
      e.stopPropagation();
      const elapsed = performance.now() - runDownTime;
      runHeld = false;
      if (elapsed < 260) {
        runLocked = !runLocked;
      }
      runBtnEl.classList.toggle('active', runLocked);
    };
    runBtnEl.addEventListener('pointerup', endRunTouch);
    runBtnEl.addEventListener('pointercancel', () => {
      runHeld = false;
      runBtnEl.classList.toggle('active', runLocked);
    });
  }

  if (jumpBtnEl) {
    jumpBtnEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      onJump();
    });
  }

  // 3D 클릭 레이캐스팅
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = { x: 0, y: 0 };

  rendererDom.addEventListener('pointerdown', (e) => {
    downPos = { x: e.clientX, y: e.clientY };
  });
  rendererDom.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 5) return;

    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(clickableTargets, false);
    if (hits.length === 0) return;

    if (hits[0].object.userData.isStudent) {
      if (!isCharMode()) onEnterCharMode();
      return;
    }
    if (!isCharMode() && hits[0].object.userData.focusKey) {
      onFocusView(hits[0].object.userData.focusKey);
    }
  });

  function getMovementInput() {
    let inX = 0;
    let inY = 0;
    const active = isCharMode() && !isModalOpen();

    if (active) {
      if (keyState.has('KeyD') || keyState.has('ArrowRight')) inX += 1;
      if (keyState.has('KeyA') || keyState.has('ArrowLeft')) inX -= 1;
      if (keyState.has('KeyW') || keyState.has('ArrowUp')) inY += 1;
      if (keyState.has('KeyS') || keyState.has('ArrowDown')) inY -= 1;

      if (joyState.active) {
        inX += joyState.x;
        inY += joyState.y;
      }
    }

    const inputLen = Math.hypot(inX, inY);
    const moveStrength = Math.min(1, inputLen);
    if (inputLen > 1) {
      inX /= inputLen;
      inY /= inputLen;
    }

    const isRunning =
      active &&
      (shiftPressed || keyState.has('ShiftLeft') || keyState.has('ShiftRight') || runHeld || runLocked);

    return { inX, inY, moveStrength, isRunning };
  }

  function setTouchControlsVisible(visible) {
    if (joystickEl) joystickEl.classList.toggle('hidden', !visible);
    if (runBtnEl) {
      runBtnEl.classList.toggle('hidden', !visible);
      if (!visible) runBtnEl.classList.remove('active');
    }
    if (jumpBtnEl) jumpBtnEl.classList.toggle('hidden', !visible);
  }

  return {
    clearInputs,
    resetAll,
    getMovementInput,
    setTouchControlsVisible,
  };
}
