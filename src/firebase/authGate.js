import {
  clearProfileSyncFlag,
  getFirebaseAuthServices,
  getFirebaseServices,
  upsertUserProfile,
} from './client.js';
import { isFirebaseConfigured, isLocalSelftest } from './config.js';
import { escapeHtml } from '../board/utils.js';

const AUTH_HINT_KEY = 'noti_auth_signed_in_hint_v1';
const REDIRECT_PENDING_KEY = 'noti_auth_redirect_pending_v1';

function hasSignedInHint() {
  try {
    return localStorage.getItem(AUTH_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

function setSignedInHint(flag) {
  try {
    if (flag) {
      localStorage.setItem(AUTH_HINT_KEY, '1');
    } else {
      localStorage.removeItem(AUTH_HINT_KEY);
    }
  } catch {
    // 저장소 제한 환경 무시
  }
}

function markRedirectPending() {
  try {
    sessionStorage.setItem(REDIRECT_PENDING_KEY, '1');
  } catch {
    // 저장소 제한 환경 무시
  }
}

function consumeRedirectPending() {
  try {
    const pending = sessionStorage.getItem(REDIRECT_PENDING_KEY) === '1';
    if (pending) sessionStorage.removeItem(REDIRECT_PENDING_KEY);
    return pending;
  } catch {
    return false;
  }
}

const GOOGLE_G_SVG = `
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"/>
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"/>
    <path fill="#FBBC05" d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.29V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"/>
    <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.96 6.72-4.96z"/>
  </svg>
`;

const SYNC_STATUS_MAP = {
  synced: { label: '동기화됨', dotClass: 'is-synced' },
  saving: { label: '저장 중...', dotClass: 'is-saving' },
  offline: { label: '오프라인', dotClass: 'is-offline' },
  error: { label: '동기화 오류', dotClass: 'is-error' },
};

function mapAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return '로그인 창이 닫혔습니다. 다시 시도해 주세요.';
  }
  if (code === 'auth/unauthorized-domain') {
    return '현재 도메인이 Firebase 승인된 도메인에 등록되어 있지 않습니다. Firebase Console > Authentication > Settings에서 도메인을 추가해 주세요.';
  }
  if (code === 'auth/network-request-failed') {
    return '네트워크 연결을 확인한 뒤 다시 시도해 주세요.';
  }
  if (code === 'auth/popup-blocked') {
    return '팝업이 차단되어 리다이렉트 로그인으로 전환합니다...';
  }
  return `로그인에 실패했습니다. (${code || err?.message || '알 수 없는 오류'})`;
}

function createGateOverlay(theme) {
  let overlay = document.getElementById('authGateOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'authGateOverlay';
    document.body.appendChild(overlay);
  }
  overlay.className = 'auth-gate-overlay';
  overlay.dataset.authTheme = theme;
  return overlay;
}

function renderLoadingGate(overlay, appTitle) {
  overlay.innerHTML = `
    <div class="auth-gate-card" role="dialog" aria-modal="true" aria-label="${escapeHtml(appTitle)} 로그인 확인">
      <div class="auth-gate-spinner" aria-hidden="true"></div>
      <h2 class="auth-gate-title">${escapeHtml(appTitle)}</h2>
      <p class="auth-gate-desc">Google 계정 로그인 상태를 확인하고 있습니다...</p>
    </div>
  `;
}

function renderSetupRequiredGate(overlay, appTitle) {
  overlay.innerHTML = `
    <div class="auth-gate-card" role="dialog" aria-modal="true" aria-label="Firebase 설정 안내">
      <p class="auth-gate-kicker">FIREBASE SETUP REQUIRED</p>
      <h2 class="auth-gate-title">${escapeHtml(appTitle)}</h2>
      <p class="auth-gate-desc">Google 계정 로그인과 클라우드 저장을 사용하려면 먼저 Firebase 프로젝트 설정을 연결해야 합니다.</p>
      <ol class="auth-setup-list">
        <li>Firebase Console에서 무료 프로젝트를 생성합니다.</li>
        <li><strong>Authentication</strong>에서 Google 로그인을 활성화하고 승인된 도메인을 등록합니다.</li>
        <li><strong>Cloud Firestore</strong> 데이터베이스를 생성하고 <code>firestore.rules</code>를 적용합니다.</li>
        <li>웹 앱 설정값을 <code>src/firebase/config.js</code>의 <code>FIREBASE_CONFIG</code>에 붙여넣습니다.</li>
      </ol>
      <p class="auth-gate-footnote">자세한 절차는 저장소의 <code>docs/FIREBASE_SETUP.md</code> 문서를 참고하세요.</p>
    </div>
  `;
}

function renderSignInGate(overlay, { appTitle, appSubtitle, onSignIn }) {
  overlay.innerHTML = `
    <div class="auth-gate-card" role="dialog" aria-modal="true" aria-labelledby="authGateHeading">
      <p class="auth-gate-kicker">GOOGLE ACCOUNT SYNC</p>
      <h2 id="authGateHeading" class="auth-gate-title">${escapeHtml(appTitle)}</h2>
      <p class="auth-gate-desc">${escapeHtml(
        appSubtitle || 'Google 계정으로 로그인하면 기기가 바뀌어도 학습·보드 데이터가 자동 동기화됩니다.'
      )}</p>
      <button type="button" id="googleSignInBtn" class="auth-google-btn">
        ${GOOGLE_G_SVG}
        <span>Google 계정으로 로그인</span>
      </button>
      <p id="authGateError" class="auth-gate-error hidden" role="alert"></p>
      <p class="auth-gate-footnote">공유 보드는 로그인한 구성원과 함께 공유되며, 영어 단어 퀴즈와 3D 캠퍼스 기록은 내 Google 계정에만 저장됩니다.</p>
    </div>
  `;

  const btn = overlay.querySelector('#googleSignInBtn');
  const errEl = overlay.querySelector('#authGateError');
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    errEl.classList.add('hidden');
    errEl.textContent = '';
    try {
      await onSignIn();
    } catch (err) {
      errEl.textContent = mapAuthError(err);
      errEl.classList.remove('hidden');
      btn.disabled = false;
    }
  });
}

/**
 * 모든 페이지 진입 시 Google 로그인을 필수로 요구합니다.
 * localhost/127.0.0.1 의 ?selftest=1 실행 시에는 자동 테스트를 위해 우회합니다.
 */
export async function requireGoogleAuth({
  theme = 'light',
  appTitle = '윤하네 공유 보드',
  appSubtitle = '',
  requireFirestore = true,
} = {}) {
  if (isLocalSelftest()) {
    return {
      user: null,
      services: null,
      isSelftest: true,
      signOut: async () => {},
    };
  }

  let overlay = null;
  let loadingTimer = null;

  const ensureOverlay = () => {
    if (!overlay) {
      overlay = createGateOverlay(theme);
    }
    return overlay;
  };

  const clearLoadingTimer = () => {
    if (loadingTimer !== null) {
      clearTimeout(loadingTimer);
      loadingTimer = null;
    }
  };

  const removeOverlay = () => {
    clearLoadingTimer();
    if (overlay) {
      overlay.remove();
      overlay = null;
    }
  };

  if (!isFirebaseConfigured()) {
    renderSetupRequiredGate(ensureOverlay(), appTitle);
    return new Promise(() => {});
  }

  // 기존 로그인 이력이 있는 브라우저에서는 스피너 깜빡임을 줄이기 위해 지연 표시
  if (hasSignedInHint()) {
    loadingTimer = setTimeout(() => {
      loadingTimer = null;
      renderLoadingGate(ensureOverlay(), appTitle);
    }, 450);
  } else {
    renderLoadingGate(ensureOverlay(), appTitle);
  }

  let services;
  try {
    services = requireFirestore
      ? await getFirebaseServices()
      : await getFirebaseAuthServices();
  } catch (err) {
    clearLoadingTimer();
    const targetOverlay = ensureOverlay();
    renderSignInGate(targetOverlay, {
      appTitle,
      appSubtitle,
      onSignIn: async () => {
        window.location.reload();
      },
    });
    const errEl = targetOverlay.querySelector('#authGateError');
    if (errEl) {
      errEl.textContent = `Firebase 초기화 실패: ${err?.message || err}`;
      errEl.classList.remove('hidden');
    }
    return new Promise(() => {});
  }

  const { auth, provider, sdk } = services;

  // 모바일 리다이렉트 로그인을 실제로 시작한 복귀 시점에만 결과 처리
  if (consumeRedirectPending()) {
    try {
      await sdk.getRedirectResult(auth);
    } catch (err) {
      console.warn('Redirect sign-in error:', err);
    }
  }

  const handleSignIn = async () => {
    try {
      await sdk.signInWithPopup(auth, provider);
    } catch (err) {
      if (
        err?.code === 'auth/popup-blocked' ||
        err?.code === 'auth/operation-not-supported-in-this-browser'
      ) {
        markRedirectPending();
        await sdk.signInWithRedirect(auth, provider);
        return;
      }
      throw err;
    }
  };

  return new Promise((resolve) => {
    let resolved = false;
    sdk.onAuthStateChanged(auth, (user) => {
      if (user) {
        clearLoadingTimer();
        setSignedInHint(true);
        if (!resolved) {
          resolved = true;
          upsertUserProfile(services, user);
          removeOverlay();
          resolve({
            user,
            services,
            isSelftest: false,
            signOut: async () => {
              setSignedInHint(false);
              clearProfileSyncFlag();
              return sdk.signOut(auth);
            },
          });
        }
        return;
      }

      clearLoadingTimer();
      setSignedInHint(false);
      clearProfileSyncFlag();

      if (resolved) {
        // 세션이 만료되거나 다른 탭에서 로그아웃한 경우 화면을 새로고침해 이전 계정 데이터 노출 차단
        window.location.reload();
        return;
      }

      renderSignInGate(ensureOverlay(), {
        appTitle,
        appSubtitle,
        onSignIn: handleSignIn,
      });
    });
  });
}

/**
 * 상단 헤더에 Google 계정 정보, 동기화 상태, 로그아웃 버튼을 렌더링합니다.
 */
export function mountAccountBar(containerSelector, { user, onBeforeSignOut, signOut } = {}) {
  const container =
    typeof containerSelector === 'string'
      ? document.querySelector(containerSelector)
      : containerSelector;

  if (!container || !user) {
    return { setSyncStatus: () => {} };
  }

  const rawName = user.displayName || user.email?.split('@')[0] || '사용자';
  const initial = rawName.trim().charAt(0).toUpperCase() || 'G';
  const safeName = escapeHtml(rawName);
  const safeEmail = escapeHtml(user.email || '');
  const avatarHtml = user.photoURL
    ? `<img class="account-avatar" src="${escapeHtml(user.photoURL)}" alt="" referrerpolicy="no-referrer" />`
    : `<span class="account-avatar account-avatar-fallback" aria-hidden="true">${escapeHtml(initial)}</span>`;

  container.innerHTML = `
    <div class="account-chip" title="${safeEmail}">
      ${avatarHtml}
      <span class="account-name">${safeName}</span>
      <span class="sync-badge" id="cloudSyncBadge" title="클라우드 동기화 상태">
        <span class="sync-dot is-synced" id="cloudSyncDot" aria-hidden="true"></span>
        <span class="sync-label" id="syncStatusText">동기화됨</span>
      </span>
      <button type="button" class="account-logout-btn" id="accountLogoutBtn" title="로그아웃">로그아웃</button>
    </div>
  `;

  const img = container.querySelector('img.account-avatar');
  if (img) {
    img.addEventListener('error', () => {
      const fallback = document.createElement('span');
      fallback.className = 'account-avatar account-avatar-fallback';
      fallback.setAttribute('aria-hidden', 'true');
      fallback.textContent = initial;
      img.replaceWith(fallback);
    });
  }

  const logoutBtn = container.querySelector('#accountLogoutBtn');
  logoutBtn?.addEventListener('click', async () => {
    logoutBtn.disabled = true;
    logoutBtn.textContent = '저장 중...';
    try {
      if (typeof onBeforeSignOut === 'function') {
        await Promise.race([
          onBeforeSignOut(),
          new Promise((r) => setTimeout(r, 2500)),
        ]);
      }
    } catch {
      // 로그아웃 진행 우선
    }
    try {
      if (typeof signOut === 'function') {
        await signOut();
      }
    } finally {
      window.location.reload();
    }
  });

  const dotEl = container.querySelector('#cloudSyncDot');
  const textEl = container.querySelector('#syncStatusText');

  return {
    setSyncStatus(status) {
      const meta = SYNC_STATUS_MAP[status] || { label: String(status || '동기화됨'), dotClass: 'is-synced' };
      if (dotEl) {
        dotEl.className = `sync-dot ${meta.dotClass}`;
      }
      if (textEl) {
        textEl.textContent = meta.label;
      }
    },
  };
}

/**
 * 기존 브라우저 localStorage 데이터를 현재 Google 계정으로 1회 이관할지 확인하는 모달을 띄웁니다.
 */
export function promptLegacyMigration({
  theme = 'light',
  user,
  title = '기존 브라우저 기록 가져오기',
  description = '이 브라우저에 저장되어 있던 기존 기록이 있습니다.',
  items = [],
} = {}) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'auth-migrate-overlay';
    overlay.dataset.authTheme = theme;

    const listHtml = items.length
      ? `<ul class="auth-migrate-list">${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
      : '';

    overlay.innerHTML = `
      <div class="auth-migrate-card" role="dialog" aria-modal="true" aria-labelledby="migrateModalTitle">
        <p class="auth-gate-kicker">DATA MIGRATION</p>
        <h3 id="migrateModalTitle" class="auth-gate-title">${escapeHtml(title)}</h3>
        <p class="auth-gate-desc">${escapeHtml(description)}</p>
        ${listHtml}
        <p class="auth-migrate-account">대상 계정: <strong>${escapeHtml(user?.email || user?.displayName || '')}</strong></p>
        <div class="auth-migrate-actions">
          <button type="button" class="auth-btn-secondary" id="migrateSkipBtn">새로 시작하기</button>
          <button type="button" class="auth-btn-primary" id="migrateImportBtn">현재 계정으로 가져오기</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    const finish = (choice) => {
      overlay.remove();
      resolve(choice);
    };

    overlay.querySelector('#migrateImportBtn')?.addEventListener('click', () => finish(true));
    overlay.querySelector('#migrateSkipBtn')?.addEventListener('click', () => finish(false));
  });
}
