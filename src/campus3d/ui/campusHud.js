import * as THREE from 'three';
import {
  BUILDING_INFO,
  CHAR_HINT_TEXT,
  DEFAULT_HINT_TEXT,
  FLOOR_MAP_BY_BUILDING,
  FOCUS_TO_INTERIOR,
} from '../data/campusData.js';

export function createCampusHud({
  floorSystem,
  camera,
  controls,
  onFocusView,
  onEnterBuildingQuick,
  onTimeModeChange,
  onToggleLabels,
  onToggleCharMode,
  onRequestCamAnim,
}) {
  const charModeBtn = document.getElementById('charModeBtn');
  const hudBottomHintEl = document.getElementById('hudBottomHint');
  const enterBuildingQuickBtnEl = document.getElementById('enterBuildingQuickBtn');
  const inspectorBodyEl = document.getElementById('inspectorBody');
  const toggleInspectorBtn = document.getElementById('toggleInspectorBtn');
  const mobileZoneSelectEl = document.getElementById('mobileZoneSelect');
  const toggleLabelsBtn = document.getElementById('toggleLabelsBtn');

  function setInspectorCollapsed(collapsed) {
    if (!inspectorBodyEl || !toggleInspectorBtn) return;
    inspectorBodyEl.classList.toggle('collapsed', collapsed);
    toggleInspectorBtn.setAttribute('aria-expanded', String(!collapsed));
    toggleInspectorBtn.textContent = collapsed ? '펼치기' : '접기';
  }

  if (toggleInspectorBtn) {
    toggleInspectorBtn.addEventListener('click', () => {
      setInspectorCollapsed(!inspectorBodyEl.classList.contains('collapsed'));
    });
    if (window.innerWidth <= 820) {
      setInspectorCollapsed(true);
    }
  }

  function highlightRoom(buildingKey, floorKey, roomName) {
    const fg = floorSystem[buildingKey]?.floorGroups[floorKey];
    if (!fg) return;
    fg.traverse((child) => {
      if (child.isMesh && child.userData.roomName) {
        const isMatch = child.userData.roomName === roomName;
        child.material.emissive.setHex(isMatch ? 0x38bdf8 : 0x000000);
        child.material.emissiveIntensity = isMatch ? 0.55 : 0;
        if (isMatch) {
          const worldPos = new THREE.Vector3();
          child.getWorldPosition(worldPos);
          onRequestCamAnim({
            startPos: camera.position.clone(),
            endPos: new THREE.Vector3(worldPos.x + 14, worldPos.y + 16, worldPos.z + 18),
            startTarget: controls.target.clone(),
            endTarget: worldPos,
            t: 0,
          });
        }
      }
    });
  }

  function setBuildingFloor(buildingKey, floorKey) {
    const sys = floorSystem[buildingKey];
    if (!sys) return;
    sys.activeFloor = floorKey;

    const isExt = floorKey === 'EXT';
    sys.exterior.visible = isExt;
    Object.entries(sys.floorGroups).forEach(([k, grp]) => {
      grp.visible = !isExt && k === floorKey;
    });

    document.querySelectorAll('#floorTabs .btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.floor === floorKey);
    });

    const pills = document.getElementById('roomPills');
    if (isExt) {
      pills.innerHTML =
        '<span style="font-size:11px; color:#94a3b8;">층 버튼을 누르면 해당 층 평면도 단면과 내부 가구·실별 배치를 볼 수 있습니다.</span>';
      return;
    }

    const floorData = FLOOR_MAP_BY_BUILDING[buildingKey]?.[floorKey];
    pills.innerHTML = (floorData?.rooms || [])
      .map((r) => `<button type="button" class="room-pill" data-room="${r.name}">${r.name}</button>`)
      .join('');

    pills.querySelectorAll('.room-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        pills.querySelectorAll('.room-pill').forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        highlightRoom(buildingKey, floorKey, pill.dataset.room);
      });
    });
  }

  function renderFloorPanel(buildingKey) {
    const floorSection = document.getElementById('floorSection');
    const floorTabs = document.getElementById('floorTabs');
    const floors = FLOOR_MAP_BY_BUILDING[buildingKey];
    if (!floors) {
      floorSection.style.display = 'none';
      return;
    }

    floorSection.style.display = 'block';
    const active = floorSystem[buildingKey].activeFloor;

    let html = `<button type="button" class="btn ${active === 'EXT' ? 'active' : ''}" data-floor="EXT">외관</button>`;
    Object.entries(floors).forEach(([k, v]) => {
      html += `<button type="button" class="btn ${active === k ? 'active' : ''}" data-floor="${k}">${v.label}</button>`;
    });
    floorTabs.innerHTML = html;

    floorTabs.querySelectorAll('.btn').forEach((btn) => {
      btn.addEventListener('click', () => setBuildingFloor(buildingKey, btn.dataset.floor));
    });
    setBuildingFloor(buildingKey, active);
  }

  function updateViewSelection(key) {
    const info = BUILDING_INFO[key] || BUILDING_INFO.overview;
    document.getElementById('inspectorTitle').textContent = info.title;
    document.getElementById('inspectorSubtitle').textContent = info.subtitle;
    document.getElementById('inspectorDesc').textContent = info.desc;

    if (enterBuildingQuickBtnEl) {
      const mappedId = FOCUS_TO_INTERIOR[key];
      if (mappedId) {
        enterBuildingQuickBtnEl.dataset.buildingId = mappedId;
        enterBuildingQuickBtnEl.classList.remove('hidden');
      } else {
        enterBuildingQuickBtnEl.classList.add('hidden');
      }
    }

    document.querySelectorAll('#buildingNav .nav-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.focus === key);
    });
    if (mobileZoneSelectEl && mobileZoneSelectEl.value !== key) {
      mobileZoneSelectEl.value = key;
    }

    renderFloorPanel(key);
    return info;
  }

  function setCharModeUI(enabled) {
    if (charModeBtn) {
      charModeBtn.classList.toggle('active', enabled);
      charModeBtn.setAttribute('aria-pressed', String(enabled));
    }
    if (hudBottomHintEl) {
      hudBottomHintEl.textContent = enabled ? CHAR_HINT_TEXT : DEFAULT_HINT_TEXT;
    }

    if (enabled) {
      if (enterBuildingQuickBtnEl) enterBuildingQuickBtnEl.classList.add('hidden');
      document.querySelectorAll('#buildingNav .nav-btn').forEach((b) => b.classList.remove('active'));
      document.getElementById('inspectorSubtitle').textContent = '3인칭 캐릭터 자유 이동 & 게임 모드';
      document.getElementById('inspectorTitle').textContent = '디미고 학생 (캠퍼스 · 건물 탐험)';
      document.getElementById('inspectorDesc').textContent =
        'WASD·방향키(모바일 조이스틱)로 이동하고 Space(점프 버튼)로 점프하세요. 각 건물 현관의 빛나는 포털 앞에서 E 키(또는 버튼 터치)를 누르면 건물 내부로 입장합니다!';
      document.getElementById('floorSection').style.display = 'none';

      if (window.innerWidth <= 820) {
        setInspectorCollapsed(true);
      }
    }
  }

  document.querySelectorAll('#buildingNav .nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => onFocusView(btn.dataset.focus));
  });
  if (mobileZoneSelectEl) {
    mobileZoneSelectEl.addEventListener('change', (e) => onFocusView(e.target.value));
  }
  if (enterBuildingQuickBtnEl) {
    enterBuildingQuickBtnEl.addEventListener('click', () => {
      const bId = enterBuildingQuickBtnEl.dataset.buildingId;
      if (bId) onEnterBuildingQuick(bId);
    });
  }
  if (charModeBtn) {
    charModeBtn.addEventListener('click', onToggleCharMode);
  }

  document.querySelectorAll('[data-time]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-time]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      onTimeModeChange(btn.dataset.time);
    });
  });

  if (toggleLabelsBtn) {
    toggleLabelsBtn.addEventListener('click', () => {
      const visible = onToggleLabels();
      toggleLabelsBtn.textContent = visible ? '라벨 ON' : '라벨 OFF';
    });
  }

  return {
    setBuildingFloor,
    updateViewSelection,
    setCharModeUI,
  };
}
