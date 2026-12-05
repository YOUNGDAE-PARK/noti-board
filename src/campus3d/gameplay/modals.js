import * as THREE from 'three';
import {
  ACHIEVEMENTS,
  DIMIGO_MAJORS,
  LEVEL_TITLES,
  OT_QUIZ_POOL,
  SHOP_ITEMS,
  UPGRADE_DEFS,
  xpForNextLevel,
} from './data.js';

/**
 * 코딩·농구 미니게임 공용 왕복 게이지 루프
 */
export function startOscillatingValue({ initial, min, max, getSpeed, onUpdate, setFrameId }) {
  let value = initial;
  let dir = 1;
  let lastT = performance.now();

  const tick = (now) => {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    value += dir * getSpeed() * dt;
    if (value >= max) {
      value = max;
      dir = -1;
    } else if (value <= min) {
      value = min;
      dir = 1;
    }
    onUpdate(value);
    setFrameId(requestAnimationFrame(tick));
  };

  setFrameId(requestAnimationFrame(tick));
  return () => value;
}

function renderUpgradesTab(state) {
  return `
    <div style="font-size:12px; font-weight:700; color:#94a3b8; margin-bottom:6px;">🎓 디미고 4대 학과 선택 (고유 패시브 버프)</div>
    <div class="shop-grid" style="margin-bottom:12px;">
      ${DIMIGO_MAJORS.map((m) => {
        const active = state.major === m.id;
        return `<div class="shop-card ${active ? 'equipped' : ''}">
          <div>
            <div style="font-weight:700; font-size:13px; color:${m.color};">${m.icon} ${m.name}</div>
            <div style="font-size:11px; color:#cbd5e1; margin-top:2px;">${m.perk}</div>
          </div>
          <button type="button" class="btn ${active ? 'active' : ''}" data-major-id="${m.id}">
            ${active ? '소속 중 ✓' : '선택'}
          </button>
        </div>`;
      }).join('')}
    </div>

    <div style="font-size:12px; font-weight:700; color:#94a3b8; margin-bottom:6px;">⚡ 캐릭터 능력치 영구 업그레이드</div>
    <div class="shop-grid">
      ${UPGRADE_DEFS.map((u) => {
        const lv = state.upgrades[u.id] || 0;
        const isMax = lv >= u.costs.length;
        const cost = isMax ? 0 : u.costs[lv];
        return `<div class="shop-card ${isMax ? 'equipped' : ''}">
          <div>
            <div style="font-weight:700; font-size:13px;">${u.name} <span style="color:#38bdf8;">Lv.${lv}/${u.costs.length}</span></div>
            <div style="font-size:11px; color:#94a3b8; margin-top:2px;">${u.desc}</div>
          </div>
          <button type="button" class="btn ${isMax ? 'active' : ''}" data-upg-id="${u.id}" ${isMax ? 'disabled' : ''}>
            ${isMax ? 'MAX ✓' : `${cost}🪙 강화`}
          </button>
        </div>`;
      }).join('')}
    </div>
  `;
}

function renderAchievementsTab(state) {
  return `
    <div style="font-size:12px; color:#cbd5e1; margin-bottom:8px;">
      달성한 배지: <strong style="color:#fbbf24;">${state.achievements.length} / ${ACHIEVEMENTS.length}</strong>
    </div>
    <div class="badge-grid">
      ${ACHIEVEMENTS.map((a) => {
        const done = state.achievements.includes(a.id);
        return `<div class="badge-card ${done ? 'earned' : ''}">
          <div style="font-weight:700; font-size:12.5px;">${done ? '🏅' : '🔒'} ${a.title}</div>
          <div style="font-size:11px; color:#94a3b8; margin-top:2px;">${a.desc}</div>
          <div style="font-size:11px; color:#fde047; margin-top:4px;">보상: +${a.rewardCoins}🪙 ${a.rewardXP ? `+${a.rewardXP}XP` : ''}</div>
        </div>`;
      }).join('')}
    </div>
  `;
}

function renderTimeAttackTab(state) {
  const srBest = state.stats.speedrunBest !== null ? `${state.stats.speedrunBest.toFixed(2)}초` : '기록 없음';
  return `
    <div class="shop-grid">
      <div class="shop-card">
        <div>
          <div style="font-weight:700; font-size:13.5px;">🏃 정문 → 본관 오르막 스피드런</div>
          <div style="font-size:11.5px; color:#cbd5e1; margin-top:2px;">5개 황금 링을 통과해 최단 기록에 도전! (금 ≤18s · 은 ≤26s)</div>
          <div style="font-size:11.5px; color:#fde047; margin-top:4px;">최고 기록: <strong>${srBest}</strong></div>
        </div>
        <button type="button" class="btn active" id="launchSpeedrunBtn">도전 시작</button>
      </div>
      <div class="shop-card">
        <div>
          <div style="font-weight:700; font-size:13.5px;">🪙 60초 캠퍼스 코인 러시 (×2)</div>
          <div style="font-size:11.5px; color:#cbd5e1; margin-top:2px;">야외 코인 전체 리스폰 + 60초간 코인 2배 획득! (금 ≥150🪙)</div>
          <div style="font-size:11.5px; color:#fde047; margin-top:4px;">최고 점수: <strong>${state.stats.coinRushBest} 🪙</strong></div>
        </div>
        <button type="button" class="btn active" id="launchCoinRushBtn">러시 시작</button>
      </div>
    </div>
  `;
}

export function renderGrowthModal(container, {
  state,
  initialTab,
  onSelectMajor,
  onUpgrade,
  onStartSpeedrun,
  onStartCoinRush,
  closeModal,
}) {
  let tab = initialTab;

  const renderTab = () => {
    const levelTitle = LEVEL_TITLES[Math.min(state.level - 1, LEVEL_TITLES.length - 1)];
    const needXP = xpForNextLevel(state.level);
    const pctXP = state.level >= 10 ? 100 : Math.min(100, Math.round((state.xp / needXP) * 100));

    let bodyHtml = '';
    if (tab === 'upgrades') bodyHtml = renderUpgradesTab(state);
    else if (tab === 'achievements') bodyHtml = renderAchievementsTab(state);
    else bodyHtml = renderTimeAttackTab(state);

    container.innerHTML = `
      <div style="background:rgba(30,41,59,0.78); padding:10px 12px; border-radius:10px; margin-bottom:10px; border:1px solid rgba(56,189,248,0.28);">
        <div style="display:flex; justify-content:space-between; align-items:center; font-size:13px; margin-bottom:6px;">
          <span><strong style="color:#fde047;">⭐ Lv.${state.level}</strong> · ${levelTitle}</span>
          <span style="font-size:11.5px; color:#38bdf8;">${state.level >= 10 ? 'MAX' : `${state.xp} / ${needXP} XP`}</span>
        </div>
        <div style="height:8px; background:#0f172a; border-radius:999px; overflow:hidden;">
          <div style="height:100%; width:${pctXP}%; background:linear-gradient(90deg, #38bdf8, #ec4899);"></div>
        </div>
      </div>
      <div class="growth-tabs">
        <button type="button" class="btn ${tab === 'upgrades' ? 'active' : ''}" data-gtab="upgrades">⚡ 학과·강화</button>
        <button type="button" class="btn ${tab === 'achievements' ? 'active' : ''}" data-gtab="achievements">🏅 업적 (${state.achievements.length}/${ACHIEVEMENTS.length})</button>
        <button type="button" class="btn ${tab === 'timeattack' ? 'active' : ''}" data-gtab="timeattack">⏱️ 타임어택</button>
      </div>
      ${bodyHtml}
    `;

    container.querySelectorAll('[data-gtab]').forEach((b) => {
      b.addEventListener('click', () => {
        tab = b.dataset.gtab;
        renderTab();
      });
    });

    container.querySelectorAll('[data-major-id]').forEach((b) => {
      b.addEventListener('click', () => {
        onSelectMajor(b.dataset.majorId);
        renderTab();
      });
    });

    container.querySelectorAll('[data-upg-id]').forEach((b) => {
      b.addEventListener('click', () => {
        const def = UPGRADE_DEFS.find((u) => u.id === b.dataset.upgId);
        if (def) {
          onUpgrade(def);
          renderTab();
        }
      });
    });

    const srBtn = container.querySelector('#launchSpeedrunBtn');
    if (srBtn) {
      srBtn.addEventListener('click', () => {
        closeModal();
        if (typeof onStartSpeedrun === 'function') onStartSpeedrun();
      });
    }
    const crBtn = container.querySelector('#launchCoinRushBtn');
    if (crBtn) {
      crBtn.addEventListener('click', () => {
        closeModal();
        if (typeof onStartCoinRush === 'function') onStartCoinRush();
      });
    }
  };

  renderTab();
}

export function renderWardrobeShopModal(container, { state, onPurchaseOrEquip, onResetSave }) {
  const renderItems = () => {
    container.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; font-size:13px;">
        <span>보유 코인: <strong style="color:#fbbf24;">🪙 ${state.coins} 디미코인</strong></span>
        <button type="button" class="btn" id="resetSaveBtn" style="font-size:11px; padding:4px 8px;">기록 초기화</button>
      </div>
      <div class="shop-grid">
        ${SHOP_ITEMS.map((item) => {
          const owned = item.slot !== 'consumable' && state.ownedItems.includes(item.id);
          const isEquipped = item.slot !== 'consumable' && state.equipped[item.slot] === item.value;
          let btnLabel = `${item.price}🪙 구매`;
          if (item.slot === 'consumable') btnLabel = `${item.price}🪙 먹기`;
          else if (isEquipped) btnLabel = '장착 중 ✓';
          else if (owned) btnLabel = '장착하기';

          return `<div class="shop-card ${isEquipped ? 'equipped' : ''}">
            <div>
              <div style="font-weight:700; font-size:13px;">${item.name}</div>
              <div style="font-size:11px; color:#94a3b8; margin-top:2px;">${item.desc}</div>
            </div>
            <button type="button" class="btn ${isEquipped ? 'active' : ''}" data-shop-id="${item.id}">
              ${btnLabel}
            </button>
          </div>`;
        }).join('')}
      </div>
    `;

    container.querySelectorAll('[data-shop-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = SHOP_ITEMS.find((x) => x.id === btn.dataset.shopId);
        if (item) {
          onPurchaseOrEquip(item);
          renderItems();
        }
      });
    });

    const resetBtn = container.querySelector('#resetSaveBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        onResetSave();
        renderItems();
      });
    }
  };

  renderItems();
}

export function renderElevatorModal(container, { zone, currentFloorKey, onSelectFloor }) {
  container.innerHTML = `
    <p style="font-size:12.5px; color:#cbd5e1; margin-bottom:10px;">이동할 층 버튼을 눌러주세요.</p>
    <div style="display:flex; flex-direction:column; gap:7px;">
      ${zone.floors
        .slice()
        .reverse()
        .map(
          (f) => `<button type="button" class="btn ${f.key === currentFloorKey ? 'active' : ''}"
            data-ev-floor="${f.key}" style="justify-content:space-between; padding:10px 14px; font-size:13px;">
            <span><strong>${f.key}</strong> · ${f.label}</span>
            <span>${f.key === currentFloorKey ? '현재 층' : '이동 →'}</span>
          </button>`
        )
        .join('')}
    </div>
  `;

  container.querySelectorAll('[data-ev-floor]').forEach((btn) => {
    btn.addEventListener('click', () => onSelectFloor(btn.dataset.evFloor));
  });
}

export function renderNpcQuizModal(container, { target, onCorrect }) {
  const quiz = OT_QUIZ_POOL[Math.floor(Math.random() * OT_QUIZ_POOL.length)];
  container.innerHTML = `
    <div style="background:rgba(30,41,59,0.85); border-left:3px solid #f472b6; padding:10px 12px; border-radius:8px; font-size:13px; line-height:1.55; margin-bottom:12px;">
      “${target.greeting}”
    </div>
    <div style="font-size:12px; color:#fde047; font-weight:700; margin-bottom:6px;">🎓 깜짝 디미고 OT 퀴즈 (+25 🪙)</div>
    <div style="font-size:13.5px; font-weight:600; margin-bottom:10px;">Q. ${quiz.q}</div>
    <div style="display:flex; flex-direction:column; gap:6px;" id="quizChoices">
      ${quiz.choices
        .map(
          (c, idx) => `<button type="button" class="btn" data-ans="${idx}" style="justify-content:flex-start; padding:9px 12px; text-align:left;">
            ${idx + 1}. ${c}
          </button>`
        )
        .join('')}
    </div>
    <div id="quizFeedback" style="margin-top:10px; font-size:12.5px; color:#cbd5e1;"></div>
  `;

  let answered = false;
  container.querySelectorAll('[data-ans]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (answered) return;
      answered = true;
      const idx = Number(btn.dataset.ans);
      const fb = container.querySelector('#quizFeedback');
      if (idx === quiz.answer) {
        btn.style.background = '#16a34a';
        btn.style.borderColor = '#4ade80';
        fb.innerHTML = `<strong style="color:#4ade80;">정답입니다! 🎉</strong> ${quiz.explain}`;
        onCorrect();
      } else {
        btn.style.background = '#dc2626';
        fb.innerHTML = `<strong style="color:#f87171;">아쉬워요!</strong> 정답은 <strong>${quiz.answer + 1}번</strong>입니다. ${quiz.explain}`;
      }
    });
  });
}

export function renderCodingMinigameModal(container, { setFrameId, onSuccess }) {
  let hits = 0;
  const zoneMin = 38;
  const zoneMax = 64;

  container.innerHTML = `
    <p style="font-size:12.5px; color:#cbd5e1; margin-bottom:10px;">
      움직이는 네온 커서가 <strong>초록색 보안 타겟 구역</strong>에 들어왔을 때 버튼을 눌러 방화벽 패치를 <strong>3회</strong> 성공시키세요!
    </p>
    <div id="codingStageText" style="font-size:13px; font-weight:700; color:#38bdf8; margin-bottom:8px;">진행도: 0 / 3 패치 완료</div>
    <div style="position:relative; height:32px; background:#0f172a; border:1px solid #334155; border-radius:999px; overflow:hidden; margin-bottom:14px;">
      <div style="position:absolute; left:${zoneMin}%; width:${zoneMax - zoneMin}%; top:0; bottom:0; background:rgba(34,197,94,0.42); border-left:2px solid #4ade80; border-right:2px solid #4ade80;"></div>
      <div id="codingCursorBar" style="position:absolute; top:2px; bottom:2px; width:10px; border-radius:6px; background:#f472b6; box-shadow:0 0 10px #ec4899; left:15%;"></div>
    </div>
    <button type="button" class="btn active" id="codingHitBtn" style="width:100%; justify-content:center; padding:11px; font-size:14px;">
      ⚡ 지금 패치 컴파일! (클릭 / 터치)
    </button>
  `;

  const cursorEl = container.querySelector('#codingCursorBar');
  const stageEl = container.querySelector('#codingStageText');
  const hitBtn = container.querySelector('#codingHitBtn');

  const getCursor = startOscillatingValue({
    initial: 15,
    min: 3,
    max: 95,
    getSpeed: () => 105 + hits * 32,
    onUpdate: (val) => {
      if (cursorEl) cursorEl.style.left = `${val}%`;
    },
    setFrameId,
  });

  hitBtn.addEventListener('click', () => {
    const cursor = getCursor();
    if (cursor >= zoneMin && cursor <= zoneMax) {
      hits += 1;
      stageEl.textContent = `진행도: ${hits} / 3 패치 완료 ✨`;
      stageEl.style.color = '#4ade80';
      if (hits >= 3) onSuccess();
    } else {
      stageEl.textContent = `타이밍 미스! 다시 초록 구간을 노리세요 (${hits} / 3)`;
      stageEl.style.color = '#f87171';
    }
  });
}

export function renderBasketballMinigameModal(container, { target, setFrameId, onShoot }) {
  const sweetMin = 64;
  const sweetMax = 86;

  container.innerHTML = `
    <p style="font-size:12.5px; color:#cbd5e1; margin-bottom:10px;">
      파워 게이지가 <strong>오렌지 스위트 스팟(${sweetMin}~${sweetMax}%)</strong>에 왔을 때 슛을 던지세요!
    </p>
    <div style="position:relative; height:30px; background:#0f172a; border:1px solid #334155; border-radius:999px; overflow:hidden; margin-bottom:14px;">
      <div style="position:absolute; left:${sweetMin}%; width:${sweetMax - sweetMin}%; top:0; bottom:0; background:rgba(249,115,22,0.48); border-left:2px solid #fb923c; border-right:2px solid #fb923c;"></div>
      <div id="shotPowerFill" style="height:100%; width:10%; background:linear-gradient(90deg, #38bdf8, #f472b6);"></div>
    </div>
    <button type="button" class="btn active" id="shootBallBtn" style="width:100%; justify-content:center; padding:11px; font-size:14px;">
      🏀 자유투 슛 던지기!
    </button>
  `;

  const fillEl = container.querySelector('#shotPowerFill');
  const shootBtn = container.querySelector('#shootBallBtn');

  const getPower = startOscillatingValue({
    initial: 10,
    min: 5,
    max: 98,
    getSpeed: () => 125,
    onUpdate: (val) => {
      if (fillEl) fillEl.style.width = `${val}%`;
    },
    setFrameId,
  });

  shootBtn.addEventListener('click', () => {
    const power = getPower();
    const isSwish = power >= sweetMin && power <= sweetMax;
    const shotData = target.ballMesh
      ? {
          mesh: target.ballMesh,
          start: target.startBallPos.clone(),
          end: isSwish
            ? target.hoopPos.clone()
            : target.hoopPos.clone().add(new THREE.Vector3(-0.35, 0.25, 0.55)),
          t: 0,
          isSwish,
          questStep: target.questStep,
        }
      : null;
    onShoot(shotData);
  });
}
