const DEFAULT_DEBOUNCE_MS = 600;
const MIGRATION_MARKER_PREFIX = 'nb_migrated_v1::';

export function namespacedCacheKey(uid, key) {
  return `nb_u_${uid}::${key}`;
}

export function createFirestoreAppIo(services, uid) {
  const { db, sdk } = services;
  return {
    async readDoc(docId) {
      const ref = sdk.doc(db, 'users', uid, 'apps', docId);
      const snap = await sdk.getDoc(ref);
      return snap.exists() ? snap.data() : null;
    },
    async writeDoc(docId, payload) {
      const ref = sdk.doc(db, 'users', uid, 'apps', docId);
      await sdk.setDoc(ref, {
        ...payload,
        updatedAt: sdk.serverTimestamp(),
      });
    },
  };
}

/**
 * Browser Storage(getItem / setItem / removeItem) 호환 클라우드 동기화 어댑터.
 * - 읽기는 메모리/계정별 로컬 캐시에서 즉시 동기식으로 반환합니다.
 * - 쓰기는 계정별 로컬 캐시에 즉시 반영하고, Firestore 문서 단위로 디바운스 저장합니다.
 */
export async function createSyncedStorage({
  uid,
  docMappings,
  io,
  localCache = typeof localStorage !== 'undefined' ? localStorage : null,
  onStatusChange = () => {},
  autoBindLifecycle = true,
} = {}) {
  if (!uid) throw new Error('createSyncedStorage requires uid');
  if (!docMappings || typeof docMappings !== 'object') {
    throw new Error('createSyncedStorage requires docMappings');
  }

  const keyToDocId = new Map();
  const docConfigMap = new Map();
  for (const [docId, cfg] of Object.entries(docMappings)) {
    const keys = Array.isArray(cfg?.keys) ? cfg.keys : [];
    const debounceMs = Number.isFinite(Number(cfg?.debounceMs))
      ? Math.max(0, Number(cfg.debounceMs))
      : DEFAULT_DEBOUNCE_MS;
    docConfigMap.set(docId, { keys, debounceMs });
    for (const key of keys) {
      keyToDocId.set(key, docId);
    }
  }

  const memoryMap = new Map();
  const timers = new Map();
  const dirtyDocs = new Set();
  const inflightWrites = new Map();
  let remoteExistsAny = false;
  let currentStatus = 'synced';
  let destroyed = false;

  const emitStatus = (status) => {
    currentStatus = status;
    try {
      onStatusChange(status);
    } catch {
      // 상태 콜백 오류 무시
    }
  };

  const readCache = (key) => {
    try {
      return localCache ? localCache.getItem(namespacedCacheKey(uid, key)) : null;
    } catch {
      return null;
    }
  };

  const writeCache = (key, value) => {
    if (!localCache) return;
    try {
      if (value === null || value === undefined) {
        localCache.removeItem(namespacedCacheKey(uid, key));
      } else {
        localCache.setItem(namespacedCacheKey(uid, key), String(value));
      }
    } catch {
      // 저장소 제한 환경 무시
    }
  };

  // 초기 수화: 모든 Firestore 문서를 병렬로 읽어 메모리와 uid 네임스페이스 캐시를 채움
  let hadReadError = false;
  await Promise.all(
    Array.from(docConfigMap.entries()).map(async ([docId, { keys }]) => {
      try {
        const remote = await io.readDoc(docId);
        const entries = remote && typeof remote.entries === 'object' ? remote.entries : null;
        if (entries && Object.keys(entries).length > 0) {
          remoteExistsAny = true;
        }
        for (const key of keys) {
          if (entries && typeof entries[key] === 'string') {
            memoryMap.set(key, entries[key]);
            writeCache(key, entries[key]);
          } else if (remote) {
            // 원격 문서가 존재하지만 해당 키가 없으면 빈 상태로 동기화
            memoryMap.delete(key);
            writeCache(key, null);
          } else {
            // 원격 문서가 없으면 오프라인 캐시 복원 시도(있다면 유지)
            const cached = readCache(key);
            if (cached !== null) memoryMap.set(key, cached);
          }
        }
      } catch {
        hadReadError = true;
        for (const key of keys) {
          const cached = readCache(key);
          if (cached !== null) memoryMap.set(key, cached);
        }
      }
    })
  );

  emitStatus(hadReadError ? 'offline' : 'synced');

  const buildDocPayload = (docId) => {
    const cfg = docConfigMap.get(docId);
    const entries = {};
    if (cfg) {
      for (const key of cfg.keys) {
        if (memoryMap.has(key)) {
          entries[key] = memoryMap.get(key);
        }
      }
    }
    return { schemaVersion: 1, entries };
  };

  const commitDoc = async (docId) => {
    if (destroyed) return;
    const prev = inflightWrites.get(docId) || Promise.resolve();
    const run = prev
      .catch(() => {})
      .then(async () => {
        if (destroyed) return;
        dirtyDocs.delete(docId);
        const payload = buildDocPayload(docId);
        await io.writeDoc(docId, payload);
        if (Object.keys(payload.entries).length > 0) {
          remoteExistsAny = true;
        }
      });

    inflightWrites.set(docId, run);
    try {
      await run;
      if (dirtyDocs.size === 0 && timers.size === 0) {
        emitStatus('synced');
      }
    } catch (err) {
      dirtyDocs.add(docId);
      emitStatus(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'error');
      throw err;
    } finally {
      if (inflightWrites.get(docId) === run) {
        inflightWrites.delete(docId);
      }
    }
  };

  const scheduleDocWrite = (docId) => {
    if (destroyed) return;
    dirtyDocs.add(docId);
    emitStatus('saving');
    if (timers.has(docId)) {
      clearTimeout(timers.get(docId));
    }
    const debounceMs = docConfigMap.get(docId)?.debounceMs ?? DEFAULT_DEBOUNCE_MS;
    const timerId = setTimeout(() => {
      timers.delete(docId);
      commitDoc(docId).catch(() => {});
    }, debounceMs);
    timers.set(docId, timerId);
  };

  const flush = async () => {
    for (const [docId, timerId] of timers.entries()) {
      clearTimeout(timerId);
      timers.delete(docId);
      dirtyDocs.add(docId);
    }
    const targets = Array.from(dirtyDocs);
    if (targets.length === 0) {
      if (inflightWrites.size > 0) {
        await Promise.allSettled(Array.from(inflightWrites.values()));
      }
      return;
    }
    emitStatus('saving');
    const results = await Promise.allSettled(targets.map((docId) => commitDoc(docId)));
    const failed = results.some((r) => r.status === 'rejected');
    if (!failed) {
      emitStatus('synced');
    }
  };

  const handleVisibility = () => {
    if (typeof document !== 'undefined' && document.hidden) {
      flush().catch(() => {});
    }
  };
  const handlePageHide = () => {
    flush().catch(() => {});
  };

  if (autoBindLifecycle && typeof window !== 'undefined' && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
  }

  return {
    getItem(key) {
      return memoryMap.has(key) ? memoryMap.get(key) : null;
    },

    setItem(key, value) {
      const strValue = String(value);
      memoryMap.set(key, strValue);
      writeCache(key, strValue);
      const docId = keyToDocId.get(key);
      if (docId) {
        scheduleDocWrite(docId);
      }
    },

    removeItem(key) {
      memoryMap.delete(key);
      writeCache(key, null);
      const docId = keyToDocId.get(key);
      if (docId) {
        scheduleDocWrite(docId);
      }
    },

    flush,

    destroy() {
      destroyed = true;
      for (const timerId of timers.values()) {
        clearTimeout(timerId);
      }
      timers.clear();
      if (autoBindLifecycle && typeof window !== 'undefined' && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
        window.removeEventListener('pagehide', handlePageHide);
      }
    },

    hasRemoteData() {
      return remoteExistsAny;
    },

    getStatus() {
      return currentStatus;
    },

    wasMigrationHandled(appTag, legacyStorage = localCache) {
      try {
        return legacyStorage?.getItem(`${MIGRATION_MARKER_PREFIX}${uid}::${appTag}`) === '1';
      } catch {
        return false;
      }
    },

    markMigrationHandled(appTag, legacyStorage = localCache) {
      try {
        legacyStorage?.setItem(`${MIGRATION_MARKER_PREFIX}${uid}::${appTag}`, '1');
      } catch {
        // 무시
      }
    },

    detectLegacyKeys(legacyStorage = localCache) {
      if (remoteExistsAny || !legacyStorage) return [];
      const found = [];
      for (const key of keyToDocId.keys()) {
        try {
          const raw = legacyStorage.getItem(key);
          if (typeof raw === 'string' && raw.length > 0 && !memoryMap.has(key)) {
            found.push(key);
          }
        } catch {
          // 무시
        }
      }
      return found;
    },

    async importFromLegacy(legacyStorage = localCache, { clearLegacy = false } = {}) {
      if (!legacyStorage) return 0;
      let count = 0;
      for (const key of keyToDocId.keys()) {
        try {
          const raw = legacyStorage.getItem(key);
          if (typeof raw === 'string' && raw.length > 0) {
            this.setItem(key, raw);
            count += 1;
          }
        } catch {
          // 무시
        }
      }
      if (count > 0) {
        await flush();
        if (clearLegacy) {
          for (const key of keyToDocId.keys()) {
            try {
              legacyStorage.removeItem(key);
            } catch {
              // 무시
            }
          }
        }
      }
      return count;
    },
  };
}
