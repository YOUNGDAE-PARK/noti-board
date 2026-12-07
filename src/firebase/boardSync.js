import { FAMILY_BOARD_ID } from './config.js';

function createClientId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `client_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function sanitizeForFirestore(value) {
  return JSON.parse(JSON.stringify(value));
}

export async function fetchLegacySheetsData(syncUrl) {
  if (!syncUrl) throw new Error('Google Sheets URL이 비어 있습니다.');
  const res = await fetch(syncUrl, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || 'Sheets fetch failed');
  return json.data || null;
}

/**
 * sharedBoards/{boardId} 실시간 Firestore 동기화 컨트롤러.
 */
export function createBoardSync({
  services,
  user,
  boardId = FAMILY_BOARD_ID,
  onRemoteData,
  onStatusChange = () => {},
} = {}) {
  const { db, sdk } = services;
  const boardRef = sdk.doc(db, 'sharedBoards', boardId);
  const clientId = createClientId();

  let unsubscribe = null;
  let saveTimer = null;
  let pendingPayload = null;
  let inflightWrite = null;
  let seededAttempted = false;
  let stopped = false;

  const emitStatus = (status) => {
    try {
      onStatusChange(status);
    } catch {
      // 무시
    }
  };

  const writePayload = async (payload) => {
    if (stopped || !payload) return;
    const clean = sanitizeForFirestore(payload);
    emitStatus('saving');
    const writePromise = sdk.setDoc(boardRef, {
      ...clean,
      updatedAt: sdk.serverTimestamp(),
      updatedBy: {
        uid: user?.uid || '',
        email: String(user?.email || '').slice(0, 320),
        displayName: String(user?.displayName || '').slice(0, 120),
      },
      clientId,
    });
    inflightWrite = writePromise;
    try {
      await writePromise;
      if (!pendingPayload) {
        emitStatus('synced');
      }
    } catch (err) {
      console.error('Firestore board save error:', err);
      emitStatus(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'error');
      throw err;
    } finally {
      if (inflightWrite === writePromise) {
        inflightWrite = null;
      }
    }
  };

  const flush = async () => {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    if (pendingPayload) {
      const toSave = pendingPayload;
      pendingPayload = null;
      await writePayload(toSave);
    } else if (inflightWrite) {
      await inflightWrite.catch(() => {});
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

  return {
    start(initialFallbackPayload, legacySyncUrl) {
      if (unsubscribe) return;
      stopped = false;
      emitStatus('saving');

      if (typeof window !== 'undefined' && typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('pagehide', handlePageHide);
      }

      unsubscribe = sdk.onSnapshot(
        boardRef,
        async (snap) => {
          if (stopped) return;
          if (snap.exists()) {
            const data = snap.data();
            // 자신이 방금 보낸 에코이고 아직 추가 로컬 저장이 대기 중이면 덮어쓰지 않음
            if (data?.clientId === clientId && pendingPayload) {
              return;
            }
            if (onRemoteData) {
              onRemoteData(data);
            }
            emitStatus(snap.metadata?.fromCache ? 'offline' : 'synced');
            return;
          }

          // Firestore 문서가 아직 없으면 최초 1회 기존 Google Sheets 또는 기본/로컬 데이터로 시드
          if (seededAttempted) return;
          seededAttempted = true;
          let seedData = initialFallbackPayload;
          if (legacySyncUrl) {
            try {
              const sheetsData = await fetchLegacySheetsData(legacySyncUrl);
              if (sheetsData && typeof sheetsData === 'object') {
                seedData = sheetsData;
              }
            } catch (err) {
              console.warn('Legacy Google Sheets initial seed skipped:', err);
            }
          }
          try {
            await writePayload(seedData);
            if (onRemoteData) onRemoteData(seedData);
          } catch {
            // 쓰기 실패 시 상태는 writePayload에서 error/offline 처리
          }
        },
        (err) => {
          console.error('Firestore board snapshot error:', err);
          emitStatus('error');
        }
      );
    },

    save(payload) {
      if (stopped) return;
      pendingPayload = payload;
      emitStatus('saving');
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        saveTimer = null;
        const toSave = pendingPayload;
        pendingPayload = null;
        if (toSave) {
          writePayload(toSave).catch(() => {});
        }
      }, 400);
    },

    flush,

    async importFromSheets(syncUrl) {
      const sheetsData = await fetchLegacySheetsData(syncUrl);
      if (!sheetsData || typeof sheetsData !== 'object') {
        throw new Error('Google Sheets에 저장된 보드 데이터가 없습니다.');
      }
      return sheetsData;
    },

    stop() {
      stopped = true;
      if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      if (unsubscribe) {
        unsubscribe();
        unsubscribe = null;
      }
      if (typeof window !== 'undefined' && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
        window.removeEventListener('pagehide', handlePageHide);
      }
    },
  };
}
