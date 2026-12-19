export const ROUTINE_POINT_UNIT = 1000;
export const PAYOUTS_LOG_KEY = '__payouts';
export const RESET_DATE_LOG_KEY = '__resetDate';
export const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function formatWon(amount) {
  return `${Number(amount || 0).toLocaleString('ko-KR')}원`;
}

export function getRoutineResetDate(routineLogs) {
  const raw = routineLogs && typeof routineLogs === 'object'
    ? String(routineLogs[RESET_DATE_LOG_KEY] || '').trim()
    : '';
  return DATE_KEY_RE.test(raw) ? raw : '';
}

export function getRoutinePayouts(routineLogs, resetDate = '') {
  const raw = routineLogs && Array.isArray(routineLogs[PAYOUTS_LOG_KEY])
    ? routineLogs[PAYOUTS_LOG_KEY]
    : [];

  return raw
    .map((entry, idx) => ({ entry, idx }))
    .filter(({ entry }) => {
      if (!entry || typeof entry !== 'object' || !(Number(entry.amount) > 0)) return false;
      const entryDate = String(entry.date || '').trim();
      if (resetDate && entryDate && entryDate < resetDate) return false;
      return true;
    })
    .sort((a, b) => {
      const dateCmp = String(b.entry.date || '').localeCompare(String(a.entry.date || ''));
      if (dateCmp !== 0) return dateCmp;
      return b.idx - a.idx;
    })
    .map(({ entry }) => ({
      id: String(entry.id || ''),
      date: String(entry.date || ''),
      amount: Math.round(Number(entry.amount) || 0),
      memo: String(entry.memo || '').trim(),
    }));
}

export function computeRoutineStats(routineLogs, routines = [], activeDateStr = '') {
  const logs = routineLogs && typeof routineLogs === 'object' ? routineLogs : {};
  const resetDate = getRoutineResetDate(logs);
  const byItem = {};

  for (const name of routines) {
    if (!byItem[name]) byItem[name] = { count: 0, points: 0 };
  }

  let totalCount = 0;
  const dailyHistory = [];

  for (const [dateKey, dayMap] of Object.entries(logs)) {
    if (!DATE_KEY_RE.test(dateKey) || !dayMap || typeof dayMap !== 'object' || Array.isArray(dayMap)) {
      continue;
    }
    if (resetDate && dateKey < resetDate) {
      continue;
    }

    const doneItems = [];
    for (const [name, done] of Object.entries(dayMap)) {
      if (!done) continue;
      doneItems.push(name);
      totalCount += 1;
      if (!byItem[name]) byItem[name] = { count: 0, points: 0 };
      byItem[name].count += 1;
      byItem[name].points = byItem[name].count * ROUTINE_POINT_UNIT;
    }

    if (doneItems.length > 0) {
      dailyHistory.push({
        date: dateKey,
        items: doneItems,
        count: doneItems.length,
        points: doneItems.length * ROUTINE_POINT_UNIT,
      });
    }
  }

  dailyHistory.sort((a, b) => b.date.localeCompare(a.date));

  const totalPoints = totalCount * ROUTINE_POINT_UNIT;
  const payouts = getRoutinePayouts(logs, resetDate);
  const paidPoints = payouts.reduce((sum, p) => sum + p.amount, 0);
  const remainingPoints = totalPoints - paidPoints;

  const activeDayMap = activeDateStr && logs[activeDateStr] && typeof logs[activeDateStr] === 'object'
    ? logs[activeDateStr]
    : {};
  const activeDateCount = routines.filter((name) => Boolean(activeDayMap[name])).length;
  const activeDatePoints = activeDateCount * ROUTINE_POINT_UNIT;

  return {
    totalCount,
    totalPoints,
    paidPoints,
    remainingPoints,
    activeDays: dailyHistory.length,
    activeDateCount,
    activeDatePoints,
    byItem,
    dailyHistory,
    payouts,
    resetDate,
  };
}
