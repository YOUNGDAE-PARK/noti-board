// 문제당 카운트다운 v2. 화면 갱신은 콜백으로 넘기고, 여기서는 시간과 +10초 연장을 셉니다.
//
// - start(seconds): 새 문제의 제한 시간으로 처음부터 시작
// - extend(extraSeconds = 10): 진행 중 남은 시간과 기준 시간에 연장 시간 가산
// - pause()/resume(): 탭이 가려졌을 때 멈춤·재개
// - stop(): 다음 문제·채점 시 정지
// - elapsedMs(): 일시정지 시간을 제외한 실제 문제 풀이 경과 시간(ms)

export function createCountdown({ onTick, onExpire } = {}) {
  let durationMs = 0;
  let remainingMs = 0;
  let activeElapsedMs = 0;
  let running = false;
  let rafId = null;
  let previous = 0;
  let expired = false;

  const tick = (ratio, secondsLeft) => {
    if (typeof onTick === 'function') onTick(ratio, secondsLeft);
  };

  const frame = (timestamp) => {
    if (!running) return;
    const delta = previous ? Math.max(0, timestamp - previous) : 0;
    previous = timestamp;
    activeElapsedMs += delta;
    remainingMs = Math.max(0, remainingMs - delta);

    const ratio = durationMs > 0 ? remainingMs / durationMs : 0;
    tick(ratio, Math.ceil(remainingMs / 1000));

    if (remainingMs <= 0) {
      running = false;
      rafId = null;
      if (!expired) {
        expired = true;
        if (typeof onExpire === 'function') onExpire();
      }
      return;
    }
    rafId = requestAnimationFrame(frame);
  };

  const loop = () => {
    if (rafId === null) rafId = requestAnimationFrame(frame);
  };

  return {
    start(seconds) {
      this.stop();
      durationMs = Math.max(1, Number(seconds) || 1) * 1000;
      remainingMs = durationMs;
      activeElapsedMs = 0;
      expired = false;
      running = true;
      previous = 0;
      tick(1, Math.ceil(durationMs / 1000));
      loop();
    },

    extend(extraSeconds = 10) {
      if (!running || expired || remainingMs <= 0) return { ok: false };
      const extraMs = Math.max(1, Number(extraSeconds) || 10) * 1000;
      durationMs += extraMs;
      remainingMs += extraMs;
      const ratio = this.ratio();
      const secondsLeft = this.secondsLeft();
      tick(ratio, secondsLeft);
      return {
        ok: true,
        duration: Math.round(durationMs / 1000),
        secondsLeft,
        ratio,
      };
    },

    pause() {
      if (!running) return false;
      running = false;
      previous = 0;
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
      return true;
    },

    resume() {
      if (running || expired || remainingMs <= 0) return false;
      running = true;
      previous = 0;
      loop();
      return true;
    },

    stop() {
      running = false;
      previous = 0;
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
      return remainingMs;
    },

    isRunning() {
      return running;
    },

    elapsedMs() {
      return Math.round(activeElapsedMs);
    },

    ratio() {
      return durationMs > 0 ? Math.min(Math.max(remainingMs / durationMs, 0), 1) : 0;
    },

    secondsLeft() {
      return Math.ceil(remainingMs / 1000);
    },

    /** 화면을 다시 그린 뒤 현재 남은 시간을 그대로 표시할 때 씁니다. */
    snapshot() {
      return {
        ratio: this.ratio(),
        secondsLeft: Math.ceil(remainingMs / 1000),
        duration: Math.round(durationMs / 1000),
        elapsedMs: this.elapsedMs(),
        running,
        expired,
      };
    },
  };
}
