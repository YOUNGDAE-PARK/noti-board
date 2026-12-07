export const FIREBASE_SDK_VERSION = '11.6.1';

export function firebaseCdnUrl(moduleName) {
  return `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/firebase-${moduleName}.js`;
}

export const FAMILY_BOARD_ID = 'family';

/**
 * Firebase 웹 앱 설정값 (프로젝트: yunha-noti-board-app).
 */
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCkZOB3iNsmGiK_du8fRbrGV9h0eJuX7ls',
  authDomain: 'yunha-noti-board-app.firebaseapp.com',
  projectId: 'yunha-noti-board-app',
  storageBucket: 'yunha-noti-board-app.firebasestorage.app',
  messagingSenderId: '562818696187',
  appId: '1:562818696187:web:49ef4dca302914f69dc15e',
};

const REQUIRED_CONFIG_KEYS = ['apiKey', 'authDomain', 'projectId', 'appId'];

export function isFirebaseConfigured(config = FIREBASE_CONFIG) {
  if (!config || typeof config !== 'object') return false;
  return REQUIRED_CONFIG_KEYS.every((key) => {
    const val = config[key];
    return typeof val === 'string' && val.trim().length > 0 && !val.includes('YOUR_');
  });
}

export function isLocalSelftest() {
  if (typeof window === 'undefined') return false;
  const host = window.location?.hostname || '';
  if (host !== 'localhost' && host !== '127.0.0.1') return false;
  const params = new URLSearchParams(window.location?.search || '');
  return params.get('selftest') === '1';
}
