import * as THREE from 'three';
import { BUILDING_STAMPS } from './interiors.js';

const STORAGE_KEY = 'dimigo_campus_rpg_v1';

export const DAILY_QUESTS = [
  { id: 'checkin', title: '08:50 1-1반 등교 출석', place: '본관동 3층 1-1반', reward: 30 },
  { id: 'coding', title: '전공 보안·코딩 실습', place: '본관동 2층 정보보호실습실', reward: 50 },
  { id: 'meal', title: '12:50 점심 급식 먹기', place: '본관동 B1층 급식실', reward: 30 },
  { id: 'canteen', title: '쉬는시간 매점 방문', place: '정보기술문화센터 1층 매점', reward: 25 },
  { id: 'activity', title: '방과후 체육·스마트팜 활동', place: '실내체육관 또는 스마트팜', reward: 50 },
  { id: 'nightStudy', title: '19:50 야간자기주도학습', place: '정보관 3층 열람실 / 디미온', reward: 45 },
  { id: 'dormSleep', title: '22:50 생활관 점호·취침', place: '우정학사 2층 6인실 숙실', reward: 100 },
];

export const SHOP_ITEMS = [
  { id: 'tie-1', slot: 'tieGrade', value: 1, name: '1학년 마젠타 넥타이', price: 0, desc: '디미고 상징 마젠타 스트라이프' },
  { id: 'tie-2', slot: 'tieGrade', value: 2, name: '2학년 블루 넥타이', price: 40, desc: '시원한 로열블루 스트라이프' },
  { id: 'tie-3', slot: 'tieGrade', value: 3, name: '3학년 그린 넥타이', price: 40, desc: '차분한 에메랄드 스트라이프' },
  { id: 'tie-4', slot: 'tieGrade', value: 4, name: '마스터 골드 넥타이', price: 120, desc: '일과 마스터 전용 황금 타이' },
  { id: 'head-none', slot: 'headItem', value: 'none', name: '기본 핑크 헤어핀', price: 0, desc: '깔끔한 단정 교복 스타일' },
  { id: 'head-catEars', slot: 'headItem', value: 'catEars', name: '고양이 귀 머리띠 🐱', price: 60, desc: '고양이상 매력을 살려주는 헤어밴드' },
  { id: 'head-headset', slot: 'headItem', value: 'headset', name: '사이버 네온 헤드셋 🎧', price: 80, desc: '해킹방어·코딩 동아리 필수템' },
  { id: 'head-crown', slot: 'headItem', value: 'crown', name: '디미고 미니 왕관 👑', price: 150, desc: '캠퍼스 투어 챔피언 왕관' },
  { id: 'charm-pink', slot: 'bagCharm', value: 'pink', name: '핑크 폼폼 키링', price: 0, desc: '가방에 달린 기본 핑크 키링' },
  { id: 'charm-atNeon', slot: 'bagCharm', value: 'atNeon', name: '디미고 @ 네온 참', price: 50, desc: '은은하게 빛나는 디미고 로고 참' },
  { id: 'charm-trophy', slot: 'bagCharm', value: 'trophy', name: '황금 트로피 키링', price: 90, desc: '점프맵 정복 기념 황금 참' },
  { id: 'snack-boost', slot: 'consumable', value: 'boost', name: '매점 초코우유·와플 세트 🍫', price: 20, desc: '60초간 달리기·점프력 22% 증가!' },
];

const OT_QUIZ_POOL = [
  {
    q: '평일 수업일 기준 디미고 아침 등교(담임 조회 시작) 기준 시각은?',
    choices: ['08:30', '08:50', '09:10', '09:30'],
    answer: 1,
    explain: '평일 등교 기준 시각은 08:50이며, 09:00부터 1교시 정규수업이 시작됩니다(일과시간 운영 안내).',
  },
  {
    q: '2025년 9월 본관 1층에 새롭게 개관한 디미고 도서관의 이름은?',
    choices: ['디미온(DIMION)', '학봉재', '비즈쿨관', '디미북스'],
    answer: 0,
    explain: '2025.09.25 본관 1층에 도서관 「디미온」이 개관했습니다(학교 연혁).',
  },
  {
    q: '한국디지털미디어고등학교의 4개 학과 구성으로 올바른 것은?',
    choices: [
      'e-비즈니스과 · 디지털콘텐츠과 · 웹프로그래밍과 · 해킹방어과',
      'AI융합과 · 게임개발과 · 정보보안과 · 빅데이터과',
      '소프트웨어과 · 네트워크과 · 디자인과 · 경영정보과',
      '로봇공학과 · 스마트팜과 · 미디어과 · 금융회계과',
    ],
    answer: 0,
    explain: '신입생은 e-비즈니스과, 디지털콘텐츠과, 웹프로그래밍과, 해킹방어과 4개 학과로 편성됩니다.',
  },
  {
    q: '주말 귀가 학생이 일요일 저녁 생활관에 입소해야 하는 기준 시간대는?',
    choices: ['16:00 ~ 17:30', '18:00 ~ 19:50', '20:30 ~ 22:00', '22:00 ~ 23:30'],
    answer: 1,
    explain: '일요일 생활관 입소는 18:00~19:50이며, 20:00부터는 후문이 폐쇄됩니다.',
  },
  {
    q: '정보기술문화센터 1층 매점의 평일 점심시간 운영 시각은?',
    choices: ['12:00 ~ 12:40', '12:50 ~ 13:40', '13:30 ~ 14:20', '상시 무인 운영'],
    answer: 1,
    explain: '매점은 점심시간(12:50~13:40)과 저녁시간(18:30~19:40)에 운영됩니다.',
  },
  {
    q: '우정학사(여학생 제2생활관) 바로 앞쪽에 나란히 조성된 야외 공간은?',
    choices: ['텃밭과 코스모스동산', '옥상 골프연습장', '정문 오르막길', '지하 스쿼시실'],
    answer: 0,
    explain: '우정학사 남쪽 앞편에는 텃밭과 코스모스동산, 농구장·족구장이 자리하고 있습니다.',
  },
];

function loadSavedState() {
  const fallback = {
    coins: 50, // 시작 환영 코인
    questsDone: [],
    stamps: [],
    claimedRewards: [],
    ownedItems: ['tie-1', 'head-none', 'charm-pink'],
    equipped: {
      tieGrade: 1,
      headItem: 'none',
      bagCharm: 'pink',
    },
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      ...fallback,
      ...parsed,
      equipped: { ...fallback.equipped, ...(parsed.equipped || {}) },
    };
  } catch {
    return fallback;
  }
}

export function createGameplayController({
  camera,
  student,
  onEnterBuilding,
  onExitBuilding,
  onTeleportInside,
  onToggleSit,
}) {
  const state = loadSavedState();
  let speedBuffTimer = 0;
  let activeModal = null;
  let activeAnimFrame = null;
  let activeBallShot = null; // 3D 농구공 포물선 애니메이션 상태

  // DOM 요소 참조
  const gameHudEl = document.getElementById('gameHudBar');
  const locBadgeEl = document.getElementById('hudLocationText');
  const exitIndoorBtnEl = document.getElementById('hudExitIndoorBtn');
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

  // 초기 저장된 커스터마이징 즉시 반영
  student.setCustomization(state.equipped);

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // 시크릿 모드 등 저장 제한 시 무시
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 3400);
  }

  function addCoins(amount, reason = '') {
    state.coins += amount;
    saveState();
    renderHUD();
    if (reason) {
      showToast(`${reason} (+${amount} 🪙 디미코인!)`);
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
    saveState();
    renderHUD();
    showToast(`🎉 일과 달성: ${q.title}! (+${q.reward} 🪙 디미코인)`);

    if (state.questsDone.length === DAILY_QUESTS.length && !state.claimedRewards.includes('all-quests-bonus')) {
      state.claimedRewards.push('all-quests-bonus');
      state.coins += 150;
      saveState();
      renderHUD();
      setTimeout(() => {
        showToast('🏆 축하합니다! 디미고 신입생 하루 일과 7단계를 모두 완주했습니다! (+150 보너스 코인)');
      }, 1600);
    }
    return true;
  }

  function recordBuildingStamp(buildingId, buildingTitle) {
    if (!state.stamps.includes(buildingId)) {
      state.stamps.push(buildingId);
      state.coins += 20;
      saveState();
      renderHUD();
      showToast(`💮 [${buildingTitle}] 첫 방문 스탬프 획득! (+20 🪙 디미코인)`);
    }
  }

  function renderHUD() {
    if (coinTextEl) coinTextEl.textContent = `${state.coins}`;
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

  function setLocationLabel(text, isIndoor = false) {
    if (locBadgeEl) locBadgeEl.textContent = text;
    if (exitIndoorBtnEl) exitIndoorBtnEl.classList.toggle('hidden', !isIndoor);
  }

  function setVisible(visible) {
    if (gameHudEl) gameHudEl.classList.toggle('hidden', !visible);
    if (!visible) {
      if (questDrawerEl) questDrawerEl.classList.add('hidden');
      if (promptBtnEl) promptBtnEl.classList.add('hidden');
      closeModal();
    } else {
      renderHUD();
    }
  }

  // ==========================================================================
  // 모달 관리 (상점 · 엘리베이터 · OT 퀴즈 · 코딩 미니게임 · 농구 자유투)
  // ==========================================================================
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

  if (modalCloseBtnEl) {
    modalCloseBtnEl.addEventListener('click', closeModal);
  }
  if (modalBackdropEl) {
    modalBackdropEl.addEventListener('click', (e) => {
      if (e.target === modalBackdropEl) closeModal();
    });
  }
  if (questBtnEl && questDrawerEl) {
    questBtnEl.addEventListener('click', () => {
      questDrawerEl.classList.toggle('hidden');
    });
  }
  if (shopBtnEl) {
    shopBtnEl.addEventListener('click', () => openWardrobeShop());
  }
  if (exitIndoorBtnEl) {
    exitIndoorBtnEl.addEventListener('click', () => onExitBuilding());
  }

  // 1) 매점 & 교복실 꾸미기 상점
  function openWardrobeShop() {
    openModal('🛍️ 디미고 꾸미기 옷장 & 매점 상점', (container) => {
      const renderItems = () => {
        container.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; font-size:13px;">
            <span>보유 코인: <strong style="color:#fbbf24;">🪙 ${state.coins} 디미코인</strong></span>
            <button type="button" class="btn" id="resetSaveBtn" style="font-size:11px; padding:4px 8px;">기록 초기화</button>
          </div>
          <div class="shop-grid">
            ${SHOP_ITEMS.map((item) => {
              const owned = item.slot !== 'consumable' && state.ownedItems.includes(item.id);
              const isEquipped =
                item.slot !== 'consumable' && state.equipped[item.slot] === item.value;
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
            if (!item) return;

            if (item.slot === 'consumable') {
              if (state.coins < item.price) {
                showToast('🪙 디미코인이 부족합니다! 퀘스트나 미니게임으로 코인을 모아보세요.');
                return;
              }
              state.coins -= item.price;
              saveState();
              grantSpeedBuff(60);
              showToast('🍫 매점 초코우유 & 와플 꿀맛! 60초간 이동·점프 속도가 빨라집니다!');
              renderItems();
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
            saveState();
            renderHUD();
            renderItems();
          });
        });

        const resetBtn = container.querySelector('#resetSaveBtn');
        if (resetBtn) {
          resetBtn.addEventListener('click', () => {
            localStorage.removeItem(STORAGE_KEY);
            const fresh = loadSavedState();
            Object.assign(state, fresh);
            student.setCustomization(state.equipped);
            renderHUD();
            renderItems();
            showToast('🔄 게임 진행 기록이 초기화되었습니다.');
          });
        }
      };

      renderItems();
    });
  }

  // 2) 엘리베이터 층 선택 모달
  function openElevatorModal(zone, currentFloorKey) {
    openModal(`🛗 ${zone.title} 엘리베이터`, (container) => {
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
        btn.addEventListener('click', () => {
          const targetKey = btn.dataset.evFloor;
          closeModal();
          if (targetKey !== currentFloorKey) {
            onTeleportInside(targetKey);
            showToast(`🛗 ${targetKey} 층에 도착했습니다.`);
          }
        });
      });
    });
  }

  // 3) 선배·선생님 NPC 대화 & OT 퀴즈 모달
  function openNPCQuizModal(target) {
    const quiz = OT_QUIZ_POOL[Math.floor(Math.random() * OT_QUIZ_POOL.length)];
    openModal(`💬 ${target.npcName}`, (container) => {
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
            addCoins(25, '🎓 OT 퀴즈 정답');
            if (target.questStep) completeQuest(target.questStep);
          } else {
            btn.style.background = '#dc2626';
            fb.innerHTML = `<strong style="color:#f87171;">아쉬워요!</strong> 정답은 <strong>${quiz.answer + 1}번</strong>입니다. ${quiz.explain}`;
          }
        });
      });
    });
  }

  // 4) 보안·코딩 타이밍 미니게임 (본관 2층 정보보호실습실)
  function openCodingMiniGame(target) {
    openModal('💻 NCS정보보호실습실 — 보안 패치 타이밍 디펜스', (container) => {
      let hits = 0;
      let cursor = 15;
      let dir = 1;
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

      let lastT = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;
        const speed = 105 + hits * 32;
        cursor += dir * speed * dt;
        if (cursor >= 95) { cursor = 95; dir = -1; }
        if (cursor <= 3) { cursor = 3; dir = 1; }
        if (cursorEl) cursorEl.style.left = `${cursor}%`;
        activeAnimFrame = requestAnimationFrame(tick);
      };
      activeAnimFrame = requestAnimationFrame(tick);

      hitBtn.addEventListener('click', () => {
        if (cursor >= zoneMin && cursor <= zoneMax) {
          hits += 1;
          stageEl.textContent = `진행도: ${hits} / 3 패치 완료 ✨`;
          stageEl.style.color = '#4ade80';
          if (hits >= 3) {
            closeModal();
            const firstClear = target.questStep ? completeQuest(target.questStep) : false;
            if (!firstClear) addCoins(25, '💻 보안 코딩 훈련 성공');
          }
        } else {
          stageEl.textContent = `타이밍 미스! 다시 초록 구간을 노리세요 (${hits} / 3)`;
          stageEl.style.color = '#f87171';
        }
      });
    });
  }

  // 5) 실내체육관 자유투 농구 슈팅 미니게임 (실제 3D 농구공 포물선 골인 연출!)
  function openBasketballMiniGame(target) {
    openModal('🏀 실내체육관 자유투 슈팅 챌린지', (container) => {
      let power = 10;
      let dir = 1;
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

      let lastT = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;
        power += dir * 125 * dt;
        if (power >= 98) { power = 98; dir = -1; }
        if (power <= 5) { power = 5; dir = 1; }
        if (fillEl) fillEl.style.width = `${power}%`;
        activeAnimFrame = requestAnimationFrame(tick);
      };
      activeAnimFrame = requestAnimationFrame(tick);

      shootBtn.addEventListener('click', () => {
        const isSwish = power >= sweetMin && power <= sweetMax;
        closeModal();

        // 3D 농구공 비행 시작
        if (target.ballMesh) {
          const endPos = isSwish
            ? target.hoopPos.clone()
            : target.hoopPos.clone().add(new THREE.Vector3(-0.35, 0.25, 0.55));
          activeBallShot = {
            mesh: target.ballMesh,
            start: target.startBallPos.clone(),
            end: endPos,
            t: 0,
            isSwish,
            questStep: target.questStep,
          };
        }
      });
    });
  }

  // ==========================================================================
  // 근접 상호작용 실행 및 매 프레임 프롬프트 투영 업데이트
  // ==========================================================================
  let currentInteractable = null;
  const projVec = new THREE.Vector3();

  function triggerInteract(zone) {
    if (activeModal) return false;
    if (!currentInteractable) return false;
    const item = currentInteractable;

    if (item.type === 'enterBuilding') {
      onEnterBuilding(item.buildingId, item.spawnKey);
      return true;
    }
    if (item.type === 'exitBuilding') {
      onExitBuilding();
      return true;
    }
    if (item.type === 'elevator' && zone) {
      openElevatorModal(zone, item.currentFloorKey);
      return true;
    }
    if (item.type === 'openShop') {
      if (item.questStep) completeQuest(item.questStep);
      openWardrobeShop();
      return true;
    }
    if (item.type === 'npcQuiz') {
      openNPCQuizModal(item);
      return true;
    }
    if (item.type === 'minigameCoding') {
      openCodingMiniGame(item);
      return true;
    }
    if (item.type === 'minigameBasketball') {
      openBasketballMiniGame(item);
      return true;
    }
    if (item.type === 'sitSpot') {
      onToggleSit(item.sitPos, item.sitYaw);
      return true;
    }
    if (item.type === 'questAction') {
      if (item.sitPos) {
        onToggleSit(item.sitPos, item.sitYaw, true);
      }
      if (item.questStep === 'meal') {
        grantSpeedBuff(60);
      }
      if (item.rewardOnceId && !state.claimedRewards.includes(item.rewardOnceId)) {
        state.claimedRewards.push(item.rewardOnceId);
        addCoins(item.extraCoins || 30, '🍓 스마트팜 수확 성공');
      }
      completeQuest(item.questStep);
      return true;
    }
    if (item.type === 'obbyTrophy') {
      if (!state.claimedRewards.includes(item.id)) {
        state.claimedRewards.push(item.id);
        addCoins(item.rewardCoins, `🏆 ${item.trophyTitle} 정복`);
      } else {
        showToast(`🏆 [${item.trophyTitle}] 이미 달성한 코스입니다! 멋져요!`);
      }
      return true;
    }
    if (item.type === 'flavorToast') {
      if (item.grantSpeedBuff) grantSpeedBuff(item.grantSpeedBuff);
      if (item.rewardOnceId && !state.claimedRewards.includes(item.rewardOnceId)) {
        state.claimedRewards.push(item.rewardOnceId);
        addCoins(item.rewardCoins || 15);
      }
      showToast(item.toastMessage);
      return true;
    }
    return false;
  }

  let activeZoneRef = null;
  if (promptBtnEl) {
    promptBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      triggerInteract(activeZoneRef);
    });
  }

  function update(dt, charMode, playerPos, interactables, currentZone) {
    activeZoneRef = currentZone;

    if (speedBuffTimer > 0) {
      const prevSec = Math.ceil(speedBuffTimer);
      speedBuffTimer = Math.max(0, speedBuffTimer - dt);
      if (Math.ceil(speedBuffTimer) !== prevSec) {
        renderHUD();
      }
    }

    // 3D 농구공 포물선 슛 업데이트
    if (activeBallShot) {
      activeBallShot.t = Math.min(1, activeBallShot.t + dt * 1.45);
      const u = activeBallShot.t;
      activeBallShot.mesh.position.lerpVectors(activeBallShot.start, activeBallShot.end, u);
      activeBallShot.mesh.position.y += Math.sin(u * Math.PI) * 2.15;
      if (u >= 1) {
        if (activeBallShot.isSwish) {
          activeBallShot.mesh.position.set(10.72, 0.16, 0);
          const first = activeBallShot.questStep ? completeQuest(activeBallShot.questStep) : false;
          if (!first) addCoins(30, '🏀 클린 슛 골인!');
        } else {
          activeBallShot.mesh.position.set(8.2, 0.16, 0.8);
          showToast('🏀 아깝게 림을 튕겼습니다! 다시 도전해 보세요!');
        }
        activeBallShot = null;
      }
    }

    if (!charMode || activeModal) {
      currentInteractable = null;
      if (promptBtnEl) promptBtnEl.classList.add('hidden');
      return;
    }

    // 가장 가까운 상호작용 대상 탐색
    let best = null;
    let bestDist = Infinity;
    for (const item of interactables) {
      const d = item.pos.distanceTo(playerPos);
      if (d <= (item.radius || 2.3) && d < bestDist) {
        best = item;
        bestDist = d;
      }
    }

    currentInteractable = best;
    if (!best || !promptBtnEl || !promptTextEl) {
      if (promptBtnEl) promptBtnEl.classList.add('hidden');
      return;
    }

    promptTextEl.textContent = best.prompt;
    promptBtnEl.classList.remove('hidden');

    // 대상의 3D 좌표를 화면 중앙 근처에 보기 좋게 투영 (화면 밖으로 밀리지 않도록 클램프)
    projVec.copy(best.pos);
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

  return {
    update,
    setVisible,
    setLocationLabel,
    recordBuildingStamp,
    triggerInteract,
    openWardrobeShop,
    showToast,
    isModalOpen: () => Boolean(activeModal),
    getSpeedMultiplier: () => (speedBuffTimer > 0 ? 1.24 : 1.0),
  };
}
