// 문제당 카운트다운. 화면 갱신은 콜백으로 넘기고, 여기서는 시간만 셉니다.
//
// - start(seconds): 새 문제의 제한 시간으로 처음부터 시작
// - pause()/resume(): 해설을 읽는 동안·탭이 가려졌을 때 멈춤
// - stop(): 다음 문제로 넘어갈 때 정지
// - onTick(ratio, secondsLeft): 매 프레임 남은 비율(0~1)과 올림한 초
// - onExpire(): 0초가 되는 순간 한 번만 호출

export function createCountdown({ onTick, onExpire, now = () => performance.now() } = {}) {
  let durationMs = 0;
  let remainingMs = 0;
  let running = false;
  let rafId = null;
  let previous = 0;
  let expired = false;

  const tick = (ratio, secondsLeft) => {
    if (typeof onTick === 'function') onTick(ratio, secondsLeft);
  };

  const frame = (timestamp) => {
    if (!running) return;
    const delta = previous ? timestamp - previous : 0;
    previous = timestamp;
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
      expired = false;
      running = true;
      previous = 0;
      tick(1, Math.ceil(durationMs / 1000));
      loop();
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
        running,
        expired,
      };
    },
  };
}
