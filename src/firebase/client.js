import { FIREBASE_CONFIG, firebaseCdnUrl, isFirebaseConfigured } from './config.js';

let servicesPromise = null;

async function initFirebaseServices() {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase 설정(src/firebase/config.js)이 아직 입력되지 않았습니다.');
  }

  const [appMod, authMod, fsMod] = await Promise.all([
    import(firebaseCdnUrl('app')),
    import(firebaseCdnUrl('auth')),
    import(firebaseCdnUrl('firestore')),
  ]);

  const app = appMod.getApps().length > 0 ? appMod.getApp() : appMod.initializeApp(FIREBASE_CONFIG);
  const auth = authMod.getAuth(app);

  if (authMod.setPersistence && authMod.browserLocalPersistence) {
    try {
      await authMod.setPersistence(auth, authMod.browserLocalPersistence);
    } catch {
      // 사생활 보호 모드 등 저장소 제한 환경에서는 기본 세션 지속성으로 진행
    }
  }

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

  const provider = new authMod.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  return {
    app,
    auth,
    db,
    provider,
    sdk: {
      signInWithPopup: authMod.signInWithPopup,
      signInWithRedirect: authMod.signInWithRedirect,
      getRedirectResult: authMod.getRedirectResult,
      onAuthStateChanged: authMod.onAuthStateChanged,
      signOut: authMod.signOut,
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
 * 로그인한 사용자의 기본 프로필을 users/{uid}에 기록합니다.
 */
export async function upsertUserProfile(services, user) {
  if (!services || !user?.uid) return;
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
  } catch {
    // 프로필 기록 실패가 앱 진입을 막지 않도록 무시
  }
}
