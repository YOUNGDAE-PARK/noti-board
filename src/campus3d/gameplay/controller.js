import * as THREE from 'three';
import { BUILDING_STAMPS } from '../interiors/outdoorPortals.js';
import {
  ACHIEVEMENTS,
  DAILY_QUESTS,
  DIMIGO_MAJORS,
  LEVEL_TITLES,
  loadGameplayState,
  resetGameplayState,
  saveGameplayState,
  xpForNextLevel,
} from './data.js';
import {
  renderBasketballMinigameModal,
  renderCodingMinigameModal,
  renderElevatorModal,
  renderGrowthModal,
  renderNpcQuizModal,
  renderWardrobeShopModal,
} from './modals.js';

export function createGameplayController({
  camera,
  student,
  onEnterBuilding,
  onExitBuilding,
  onTeleportInside,
  onToggleSit,
}) {
  const state = loadGameplayState();
  let speedBuffTimer = 0;
  let activeModal = null;
  let activeAnimFrame = null;
  let activeBallShot = null;
  let toastTimer = null;
  let checkingAchievements = false;
  let currentInteractable = null;
  let activeZoneRef = null;
  const projVec = new THREE.Vector3();

  let fxHook = null;
  let startSpeedrunHook = null;
  let startCoinRushHook = null;

  const gameHudEl = document.getElementById('gameHudBar');
  const locBadgeEl = document.getElementById('hudLocationText');
  const exitIndoorBtnEl = document.getElementById('hudExitIndoorBtn');
  const growthBtnEl = document.getElementById('hudGrowthBtn');
  const levelNumEl = document.getElementById('hudLevelNum');
  const xpFillEl = document.getElementById('hudXpFill');
  const coinTextEl = document.getElementById('hudCoinText');
  const questBtnEl = document.getElementById('hudQuestToggleBtn');
  const shopBtnEl = document.getElementById('hudWardrobeBtn');
  const questDrawerEl = document.getElementById('questDrawer');
  const questListEl = document.getElementById('questListBody');
  const stampListEl = document.getElementById('stampListBody');
  const buffBadgeEl = document.getElementById('hudBuffBadge');
  const promptBtnEl = document.getElementById('interactPromptBtn');
  const promptTextEl = document.getElementById('interactPromptText');
  const toastEl = document.getElementById('gameToast');
  const modalBackdropEl = document.getElementById('gameModalBackdrop');
  const modalTitleEl = document.getElementById('gameModalTitle');
  const modalBodyEl = document.getElementById('gameModalBody');
  const modalCloseBtnEl = document.getElementById('gameModalCloseBtn');

  student.setCustomization(state.equipped);

  function emitFX(payload) {
    if (typeof fxHook === 'function') fxHook(payload);
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 3400);
  }

  function renderHUD() {
    if (coinTextEl) coinTextEl.textContent = `${state.coins}`;
    if (levelNumEl) levelNumEl.textContent = `${state.level}`;
    if (xpFillEl) {
      const need = xpForNextLevel(state.level);
      const pct = state.level >= 10 ? 100 : Math.min(100, Math.round((state.xp / need) * 100));
      xpFillEl.style.width = `${pct}%`;
    }
    if (questBtnEl) {
      questBtnEl.textContent = `📋 일과 ${state.questsDone.length}/${DAILY_QUESTS.length}`;
    }
    if (buffBadgeEl) {
      if (speedBuffTimer > 0) {
        buffBadgeEl.classList.remove('hidden');
        buffBadgeEl.textContent = `⚡ 스피드UP ${Math.ceil(speedBuffTimer)}s`;
      } else {
        buffBadgeEl.classList.add('hidden');
      }
    }
    if (questListEl) {
      questListEl.innerHTML = DAILY_QUESTS.map((q) => {
        const done = state.questsDone.includes(q.id);
        return `<div class="quest-row ${done ? 'done' : ''}">
          <span>${done ? '✅' : '⬜'} <strong>${q.title}</strong> <small>(${q.place})</small></span>
          <span class="quest-coin">+${q.reward}🪙</span>
        </div>`;
      }).join('');
    }
    if (stampListEl) {
      stampListEl.innerHTML = BUILDING_STAMPS.map((s) => {
        const has = state.stamps.includes(s.id);
        return `<span class="stamp-pill ${has ? 'earned' : ''}">${has ? '💮' : '⚪'} ${s.label}</span>`;
      }).join('');
    }
  }

  function checkAchievements() {
    if (checkingAchievements) return;
    checkingAchievements = true;
    try {
      let unlockedAny = false;
      for (const ach of ACHIEVEMENTS) {
        if (!state.achievements.includes(ach.id) && ach.check(state)) {
          state.achievements.push(ach.id);
          state.coins += ach.rewardCoins;
          unlockedAny = true;
          showToast(`🏅 업적 달성: [${ach.title}]! (+${ach.rewardCoins}🪙, +${ach.rewardXP}XP)`);
          emitFX({ type: 'quest', text: `🏅 ${ach.title}` });
          if (ach.rewardXP > 0) {
            addXP(ach.rewardXP, true);
          }
        }
      }
      if (unlockedAny) {
        saveGameplayState(state);
        renderHUD();
      }
    } finally {
      checkingAchievements = false;
    }
  }

  function addXP(rawAmount, skipAchCheck = false) {
    const mult = state.major === 'wp' ? 1.25 : 1.0;
    const gained = Math.max(1, Math.round(rawAmount * mult));
    state.xp += gained;

    let leveledUp = false;
    while (state.level < 10 && state.xp >= xpForNextLevel(state.level)) {
      state.xp -= xpForNextLevel(state.level);
      state.level += 1;
      state.coins += 30;
      leveledUp = true;
    }
    if (state.level >= 10) {
      state.xp = Math.min(state.xp, xpForNextLevel(10));
    }

    saveGameplayState(state);
    renderHUD();

    if (leveledUp) {
      const title = LEVEL_TITLES[Math.min(state.level - 1, LEVEL_TITLES.length - 1)];
      showToast(`⭐ LEVEL UP! Lv.${state.level} [${title}] 달성! (+30 🪙 보너스)`);
      emitFX({ type: 'levelUp', level: state.level, text: `⭐ LEVEL ${state.level}!` });
    }
    if (!skipAchCheck) {
      checkAchievements();
    }
    return gained;
  }

  function addCoins(amount, reason = '', xpAmount = 0) {
    state.coins += amount;
    saveGameplayState(state);
    renderHUD();
    if (reason) {
      showToast(`${reason} (+${amount} 🪙 디미코인!)`);
    }
    if (xpAmount > 0) {
      addXP(xpAmount);
    } else {
      checkAchievements();
    }
  }

  function grantSpeedBuff(seconds = 60) {
    speedBuffTimer = Math.max(speedBuffTimer, seconds);
    renderHUD();
  }

  function completeQuest(stepId) {
    const q = DAILY_QUESTS.find((item) => item.id === stepId);
    if (!q) return false;
    if (state.questsDone.includes(stepId)) {
      showToast(`✅ [${q.title}] 이미 완료한 일과입니다!`);
      return false;
    }
    state.questsDone.push(stepId);
    state.coins += q.reward;
    saveGameplayState(state);
    renderHUD();
    showToast(`🎉 일과 달성: ${q.title}! (+${q.reward} 🪙, +40 XP)`);
    emitFX({ type: 'quest', text: `🎉 +${q.reward}🪙 +40XP` });
    addXP(40);

    if (state.questsDone.length === DAILY_QUESTS.length && !state.claimedRewards.includes('all-quests-bonus')) {
      state.claimedRewards.push('all-quests-bonus');
      state.coins += 150;
      saveGameplayState(state);
      renderHUD();
      addXP(120);
      setTimeout(() => {
        showToast('🏆 축하합니다! 디미고 신입생 하루 일과 7단계를 모두 완주했습니다! (+150 코인, +120 XP)');
      }, 1600);
    }
    checkAchievements();
    return true;
  }

  function recordBuildingStamp(buildingId, buildingTitle) {
    if (!state.stamps.includes(buildingId)) {
      state.stamps.push(buildingId);
      state.coins += 20;
      saveGameplayState(state);
      renderHUD();
      showToast(`💮 [${buildingTitle}] 첫 방문 스탬프 획득! (+20 🪙, +25 XP)`);
      emitFX({ type: 'quest', text: '💮 스탬프 +20🪙' });
      addXP(25);
      checkAchievements();
    }
  }

  function closeModal() {
    activeModal = null;
    if (activeAnimFrame) {
      cancelAnimationFrame(activeAnimFrame);
      activeAnimFrame = null;
    }
    if (modalBackdropEl) modalBackdropEl.classList.add('hidden');
  }

  function openModal(title, htmlBuilder) {
    closeModal();
    activeModal = title;
    if (!modalBackdropEl || !modalTitleEl || !modalBodyEl) return;
    modalTitleEl.textContent = title;
    modalBodyEl.innerHTML = '';
    htmlBuilder(modalBodyEl);
    modalBackdropEl.classList.remove('hidden');
  }

  function openGrowthModal(initialTab = 'upgrades') {
    openModal('⭐ 성장 · 학과 · 업적 · 타임어택', (container) => {
      renderGrowthModal(container, {
        state,
        initialTab,
        closeModal,
        onSelectMajor: (majorId) => {
          state.major = majorId;
          saveGameplayState(state);
          const m = DIMIGO_MAJORS.find((x) => x.id === state.major);
          showToast(`🎓 [${m?.name}] 학과 선택 완료! (${m?.perk})`);
        },
        onUpgrade: (def) => {
          const lv = state.upgrades[def.id] || 0;
          if (lv >= def.costs.length) return;
          const cost = def.costs[lv];
          if (state.coins < cost) {
            showToast(`🪙 코인이 부족합니다! (필요: ${cost}🪙)`);
            return;
          }
          state.coins -= cost;
          state.upgrades[def.id] = lv + 1;
          saveGameplayState(state);
          renderHUD();
          emitFX({ type: 'quest', text: `⚡ ${def.name} Lv.${lv + 1}!` });
          showToast(`⚡ [${def.name}] Lv.${lv + 1} 강화 완료!`);
          addXP(20);
          checkAchievements();
        },
        onStartSpeedrun: startSpeedrunHook,
        onStartCoinRush: startCoinRushHook,
      });
    });
  }

  function openWardrobeShop() {
    openModal('🛍️ 디미고 꾸미기 옷장 & 매점 상점', (container) => {
      renderWardrobeShopModal(container, {
        state,
        onPurchaseOrEquip: (item) => {
          if (item.slot === 'consumable') {
            if (state.coins < item.price) {
              showToast('🪙 디미코인이 부족합니다! 퀘스트나 미니게임으로 코인을 모아보세요.');
              return;
            }
            state.coins -= item.price;
            saveGameplayState(state);
            grantSpeedBuff(60);
            showToast('🍫 매점 초코우유 & 와플 꿀맛! 60초간 이동·점프 속도가 빨라집니다!');
            return;
          }

          if (!state.ownedItems.includes(item.id)) {
            if (state.coins < item.price) {
              showToast('🪙 디미코인이 부족합니다! 캠퍼스 스탬프나 일과 퀘스트를 수행해 보세요.');
              return;
            }
            state.coins -= item.price;
            state.ownedItems.push(item.id);
            showToast(`✨ [${item.name}] 구매 및 장착 완료!`);
          }

          state.equipped[item.slot] = item.value;
          student.setCustomization(state.equipped);
          saveGameplayState(state);
          renderHUD();
        },
        onResetSave: () => {
          Object.assign(state, resetGameplayState());
          student.setCustomization(state.equipped);
          renderHUD();
          showToast('🔄 게임 진행 기록이 초기화되었습니다.');
        },
      });
    });
  }

  function openElevatorModal(zone, currentFloorKey) {
    openModal(`🛗 ${zone.title} 엘리베이터`, (container) => {
      renderElevatorModal(container, {
        zone,
        currentFloorKey,
        onSelectFloor: (targetKey) => {
          closeModal();
          if (targetKey !== currentFloorKey) {
            onTeleportInside(targetKey);
            showToast(`🛗 ${targetKey} 층에 도착했습니다.`);
          }
        },
      });
    });
  }

  function openNPCQuizModal(target) {
    openModal(`💬 ${target.npcName}`, (container) => {
      renderNpcQuizModal(container, {
        target,
        onCorrect: () => {
          state.stats.quizzesRight += 1;
          addCoins(25, '🎓 OT 퀴즈 정답', 30);
          emitFX({ type: 'quest', text: '🎓 +25🪙 +30XP' });
          if (target.questStep) completeQuest(target.questStep);
        },
      });
    });
  }

  function openCodingMiniGame(target) {
    openModal('💻 NCS정보보호실습실 — 보안 패치 타이밍 디펜스', (container) => {
      renderCodingMinigameModal(container, {
        setFrameId: (id) => {
          activeAnimFrame = id;
        },
        onSuccess: () => {
          closeModal();
          const firstClear = target.questStep ? completeQuest(target.questStep) : false;
          if (!firstClear) addCoins(25, '💻 보안 코딩 훈련 성공', 30);
          emitFX({ type: 'quest', text: '💻 +30XP' });
        },
      });
    });
  }

  function openBasketballMiniGame(target) {
    openModal('🏀 실내체육관 자유투 슈팅 챌린지', (container) => {
      renderBasketballMinigameModal(container, {
        target,
        setFrameId: (id) => {
          activeAnimFrame = id;
        },
        onShoot: (shotData) => {
          closeModal();
          if (shotData) activeBallShot = shotData;
        },
      });
    });
  }

  const INTERACTION_HANDLERS = {
    enterBuilding: (item) => onEnterBuilding(item.buildingId, item.spawnKey),
    exitBuilding: () => onExitBuilding(),
    elevator: (item, zone) => {
      if (!zone) return false;
      openElevatorModal(zone, item.currentFloorKey);
      return true;
    },
    openShop: (item) => {
      if (item.questStep) completeQuest(item.questStep);
      openWardrobeShop();
      return true;
    },
    npcQuiz: (item) => {
      openNPCQuizModal(item);
      return true;
    },
    minigameCoding: (item) => {
      openCodingMiniGame(item);
      return true;
    },
    minigameBasketball: (item) => {
      openBasketballMiniGame(item);
      return true;
    },
    sitSpot: (item) => {
      onToggleSit(item.sitPos, item.sitYaw);
      return true;
    },
    questAction: (item) => {
      if (item.sitPos) onToggleSit(item.sitPos, item.sitYaw, true);
      if (item.questStep === 'meal') grantSpeedBuff(60);
      if (item.rewardOnceId && !state.claimedRewards.includes(item.rewardOnceId)) {
        state.claimedRewards.push(item.rewardOnceId);
        addCoins(item.extraCoins || 30, '🍓 스마트팜 수확 성공');
      }
      completeQuest(item.questStep);
      return true;
    },
    openTimeAttack: () => {
      openGrowthModal('timeattack');
      return true;
    },
    obbyTrophy: (item) => {
      if (!state.claimedRewards.includes(item.id)) {
        state.claimedRewards.push(item.id);
        state.stats.obbyTrophies += 1;
        addCoins(item.rewardCoins, `🏆 ${item.trophyTitle} 정복`, 65);
        emitFX({ type: 'levelUp', text: `🏆 +${item.rewardCoins}🪙` });
      } else {
        showToast(`🏆 [${item.trophyTitle}] 이미 달성한 코스입니다! 멋져요!`);
      }
      return true;
    },
    flavorToast: (item) => {
      if (item.grantSpeedBuff) grantSpeedBuff(item.grantSpeedBuff);
      if (item.rewardOnceId && !state.claimedRewards.includes(item.rewardOnceId)) {
        state.claimedRewards.push(item.rewardOnceId);
        addCoins(item.rewardCoins || 15);
      }
      showToast(item.toastMessage);
      return true;
    },
  };

  function triggerInteract(zone) {
    if (activeModal || !currentInteractable) return false;
    const handler = INTERACTION_HANDLERS[currentInteractable.type];
    return handler ? handler(currentInteractable, zone) !== false : false;
  }

  function tickSpeedBuff(dt) {
    if (speedBuffTimer <= 0) return;
    const prevSec = Math.ceil(speedBuffTimer);
    speedBuffTimer = Math.max(0, speedBuffTimer - dt);
    if (Math.ceil(speedBuffTimer) !== prevSec) {
      renderHUD();
    }
  }

  function tickBasketballShot(dt) {
    if (!activeBallShot) return;
    activeBallShot.t = Math.min(1, activeBallShot.t + dt * 1.45);
    const u = activeBallShot.t;
    activeBallShot.mesh.position.lerpVectors(activeBallShot.start, activeBallShot.end, u);
    activeBallShot.mesh.position.y += Math.sin(u * Math.PI) * 2.15;

    if (u < 1) return;
    if (activeBallShot.isSwish) {
      activeBallShot.mesh.position.set(10.72, 0.16, 0);
      const first = activeBallShot.questStep ? completeQuest(activeBallShot.questStep) : false;
      if (!first) addCoins(30, '🏀 클린 슛 골인!', 25);
      emitFX({ type: 'quest', text: '🏀 SWISH!' });
    } else {
      activeBallShot.mesh.position.set(8.2, 0.16, 0.8);
      showToast('🏀 아깝게 림을 튕겼습니다! 다시 도전해 보세요!');
    }
    activeBallShot = null;
  }

  function findNearestInteractable(playerPos, interactables) {
    let best = null;
    let bestDist = Infinity;
    for (const item of interactables) {
      const d = item.pos.distanceTo(playerPos);
      if (d <= (item.radius || 2.3) && d < bestDist) {
        best = item;
        bestDist = d;
      }
    }
    return best;
  }

  function updateInteractPromptPosition(target) {
    if (!target || !promptBtnEl || !promptTextEl) {
      if (promptBtnEl) promptBtnEl.classList.add('hidden');
      return;
    }

    promptTextEl.textContent = target.prompt;
    promptBtnEl.classList.remove('hidden');

    projVec.copy(target.pos);
    projVec.y += 0.65;
    projVec.project(camera);

    if (projVec.z < 1) {
      const sx = THREE.MathUtils.clamp((projVec.x * 0.5 + 0.5) * window.innerWidth, 130, window.innerWidth - 130);
      const sy = THREE.MathUtils.clamp((-projVec.y * 0.5 + 0.5) * window.innerHeight, 95, window.innerHeight - 135);
      promptBtnEl.style.left = `${sx}px`;
      promptBtnEl.style.top = `${sy}px`;
    } else {
      promptBtnEl.style.left = '50%';
      promptBtnEl.style.top = '72%';
    }
  }

  function update(dt, charMode, playerPos, interactables, currentZone) {
    activeZoneRef = currentZone;
    tickSpeedBuff(dt);
    tickBasketballShot(dt);

    if (!charMode || activeModal) {
      currentInteractable = null;
      if (promptBtnEl) promptBtnEl.classList.add('hidden');
      return;
    }

    currentInteractable = findNearestInteractable(playerPos, interactables);
    updateInteractPromptPosition(currentInteractable);
  }

  if (modalCloseBtnEl) modalCloseBtnEl.addEventListener('click', closeModal);
  if (modalBackdropEl) {
    modalBackdropEl.addEventListener('click', (e) => {
      if (e.target === modalBackdropEl) closeModal();
    });
  }
  if (questBtnEl && questDrawerEl) {
    questBtnEl.addEventListener('click', () => questDrawerEl.classList.toggle('hidden'));
  }
  if (shopBtnEl) shopBtnEl.addEventListener('click', () => openWardrobeShop());
  if (growthBtnEl) growthBtnEl.addEventListener('click', () => openGrowthModal('upgrades'));
  if (exitIndoorBtnEl) exitIndoorBtnEl.addEventListener('click', () => onExitBuilding());
  if (promptBtnEl) {
    promptBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      triggerInteract(activeZoneRef);
    });
  }

  return {
    update,
    setVisible(visible) {
      if (gameHudEl) gameHudEl.classList.toggle('hidden', !visible);
      if (!visible) {
        if (questDrawerEl) questDrawerEl.classList.add('hidden');
        if (promptBtnEl) promptBtnEl.classList.add('hidden');
        closeModal();
      } else {
        renderHUD();
      }
    },
    setLocationLabel(text, isIndoor = false) {
      if (locBadgeEl) locBadgeEl.textContent = text;
      if (exitIndoorBtnEl) exitIndoorBtnEl.classList.toggle('hidden', !isIndoor);
    },
    recordBuildingStamp,
    triggerInteract,
    openWardrobeShop,
    openGrowthModal,
    showToast,
    addXP,
    onCoinCollected(baseCoins, baseXP, multiplier = 1.0, comboCount = 1) {
      const majorCoinBonus = state.major === 'ebiz' ? 1.2 : 1.0;
      const earnedCoins = Math.max(1, Math.round(baseCoins * multiplier * majorCoinBonus));
      state.coins += earnedCoins;
      state.stats.coinsCollected += 1;
      if (comboCount > state.stats.maxCombo) state.stats.maxCombo = comboCount;
      addXP(Math.round(baseXP * Math.min(2.0, multiplier)));
      saveGameplayState(state);
      renderHUD();
      checkAchievements();
      return earnedCoins;
    },
    recordJump() {
      state.stats.jumps += 1;
      saveGameplayState(state);
    },
    recordTimeAttackResult(type, value) {
      if (type === 'speedrun') {
        const medal = value <= 18 ? '🥇 금메달' : value <= 26 ? '🥈 은메달' : '🥉 동메달';
        const reward = value <= 18 ? 75 : value <= 26 ? 50 : 30;
        const isNew = state.stats.speedrunBest === null || value < state.stats.speedrunBest;
        if (isNew) state.stats.speedrunBest = value;
        if (value <= 18) state.stats.goldMedals += 1;
        addCoins(reward, `⏱️ 스피드런 ${value.toFixed(2)}초 (${medal})${isNew ? ' ★신기록!' : ''}`, 50);
      } else if (type === 'coinRush') {
        const medal = value >= 150 ? '🥇 금메달' : value >= 90 ? '🥈 은메달' : '🥉 동메달';
        const bonus = value >= 150 ? 60 : value >= 90 ? 35 : 15;
        const isNew = value > state.stats.coinRushBest;
        if (isNew) state.stats.coinRushBest = value;
        if (value >= 150) state.stats.goldMedals += 1;
        addCoins(bonus, `🪙 코인 러시 ${value}🪙 (${medal}) 보너스!`, 50);
      }
    },
    setFeedbackHooks({ onFX, onStartSpeedrun, onStartCoinRush } = {}) {
      fxHook = onFX || null;
      startSpeedrunHook = onStartSpeedrun || null;
      startCoinRushHook = onStartCoinRush || null;
    },
    isModalOpen: () => Boolean(activeModal),
    getSpeedMultiplier() {
      const buff = speedBuffTimer > 0 ? 1.24 : 1.0;
      const major = state.major === 'hd' ? 1.1 : 1.0;
      const upg = 1.0 + (state.upgrades.speed || 0) * 0.1;
      return buff * major * upg;
    },
    getJumpMultiplier() {
      const buff = speedBuffTimer > 0 ? 1.1 : 1.0;
      const major = state.major === 'dc' ? 1.1 : 1.0;
      const upg = 1.0 + (state.upgrades.jump || 0) * 0.08;
      return buff * major * upg;
    },
    getMagnetRadius() {
      const major = state.major === 'hd' ? 1.5 : 0;
      return 1.6 + (state.upgrades.magnet || 0) * 1.2 + major;
    },
    getComboDuration: () => (state.major === 'dc' ? 5.5 : 4.0),
    getNextQuestId: () => DAILY_QUESTS.find((q) => !state.questsDone.includes(q.id))?.id || null,
    getState: () => state,
  };
}
