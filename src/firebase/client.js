import { FIREBASE_CONFIG, firebaseCdnUrl, isFirebaseConfigured } from './config.js';

const PROFILE_SYNC_KEY = 'noti_auth_profile_synced_uid_v1';

let authServicesPromise = null;
let servicesPromise = null;

async function initFirebaseAuthServices() {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase 설정(src/firebase/config.js)이 아직 입력되지 않았습니다.');
  }

  const [appMod, authMod] = await Promise.all([
    import(firebaseCdnUrl('app')),
    import(firebaseCdnUrl('auth')),
  ]);

  const app = appMod.getApps().length > 0 ? appMod.getApp() : appMod.initializeApp(FIREBASE_CONFIG);
  const auth = authMod.getAuth(app);

  const provider = new authMod.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  return {
    app,
    auth,
    provider,
    sdk: {
      signInWithPopup: authMod.signInWithPopup,
      signInWithRedirect: authMod.signInWithRedirect,
      getRedirectResult: authMod.getRedirectResult,
      onAuthStateChanged: authMod.onAuthStateChanged,
      signOut: authMod.signOut,
    },
  };
}

/**
 * Firebase App / Auth 싱글턴을 반환합니다 (Firestore 미포함 경량 초기화).
 */
export function getFirebaseAuthServices() {
  if (!authServicesPromise) {
    authServicesPromise = initFirebaseAuthServices().catch((err) => {
      authServicesPromise = null;
      throw err;
    });
  }
  return authServicesPromise;
}

async function initFirebaseServices() {
  const [authServices, fsMod] = await Promise.all([
    getFirebaseAuthServices(),
    import(firebaseCdnUrl('firestore')),
  ]);

  const { app } = authServices;
  let db;
  try {
    db = fsMod.initializeFirestore(app, {
      localCache: fsMod.persistentLocalCache({
        tabManager: fsMod.persistentMultipleTabManager(),
      }),
    });
  } catch {
    db = fsMod.getFirestore(app);
  }

  return {
    ...authServices,
    db,
    sdk: {
      ...authServices.sdk,
      doc: fsMod.doc,
      getDoc: fsMod.getDoc,
      setDoc: fsMod.setDoc,
      onSnapshot: fsMod.onSnapshot,
      serverTimestamp: fsMod.serverTimestamp,
    },
  };
}

/**
 * Firebase App / Auth / Firestore 싱글턴을 반환합니다.
 * CDN 모듈은 최초 호출 시에만 동적으로 불러옵니다.
 */
export function getFirebaseServices() {
  if (!servicesPromise) {
    servicesPromise = initFirebaseServices().catch((err) => {
      servicesPromise = null;
      throw err;
    });
  }
  return servicesPromise;
}

/**
 * 로그아웃 시 세션 단위 프로필 동기화 플래그를 초기화합니다.
 */
export function clearProfileSyncFlag() {
  try {
    sessionStorage.removeItem(PROFILE_SYNC_KEY);
  } catch {
    // 저장소 제한 환경 무시
  }
}

/**
 * 로그인한 사용자의 기본 프로필을 users/{uid}에 기록합니다 (세션당 1회).
 */
export async function upsertUserProfile(services, user) {
  if (!services?.db || !user?.uid) return;
  try {
    if (sessionStorage.getItem(PROFILE_SYNC_KEY) === user.uid) return;
  } catch {
    // 저장소 제한 환경에서는 그냥 진행
  }
  const { db, sdk } = services;
  const ref = sdk.doc(db, 'users', user.uid);
  try {
    const snap = await sdk.getDoc(ref);
    const payload = {
      email: String(user.email || '').slice(0, 320),
      displayName: String(user.displayName || '').slice(0, 120),
      photoURL: String(user.photoURL || '').slice(0, 500),
      lastLoginAt: sdk.serverTimestamp(),
    };
    if (!snap.exists()) {
      payload.createdAt = sdk.serverTimestamp();
    }
    await sdk.setDoc(ref, payload, { merge: true });
    try {
      sessionStorage.setItem(PROFILE_SYNC_KEY, user.uid);
    } catch {
      // 저장소 제한 환경 무시
    }
  } catch {
    // 프로필 기록 실패가 앱 진입을 막지 않도록 무시
  }
}
