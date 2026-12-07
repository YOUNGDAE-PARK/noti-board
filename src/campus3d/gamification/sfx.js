export const MUTE_STORAGE_KEY = 'dimigo_sfx_muted';

const defaultStorage = () => (typeof localStorage === 'undefined' ? null : localStorage);

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

/**
 * Web Audio API 기반 무에셋 프로시저럴 사운드 엔진
 */
export function createSFXEngine(storage = defaultStorage()) {
  let ctx = null;
  let muted = false;
  try {
    muted = storage?.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    muted = false;
  }

  function ensureCtx() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        try {
          ctx = new AudioCtx();
        } catch {
          return null;
        }
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration = 0.12, type = 'sine', gainVal = 0.14, delay = 0, freqEnd = null) {
    const c = ensureCtx();
    if (!c) return;
    try {
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // 오디오 재생 제한 환경 무시
    }
  }

  function playArpeggio(notes, { duration = 0.16, type = 'triangle', gain = 0.14, step = 0.07 } = {}) {
    notes.forEach((f, i) => tone(f, duration, type, gain, i * step));
  }

  return {
    playCoin(combo = 1) {
      const idx = Math.min(Math.max(0, combo - 1), PENTATONIC.length - 1);
      const f = PENTATONIC[idx];
      tone(f, 0.1, 'triangle', 0.14, 0, f * 1.18);
      tone(f * 1.5, 0.09, 'sine', 0.09, 0.045);
    },
    playGem: () => playArpeggio([659.25, 830.61, 987.77, 1318.51], { duration: 0.14, gain: 0.13, step: 0.055 }),
    playJump: () => tone(240, 0.11, 'sine', 0.1, 0, 520),
    playBounce: () => tone(180, 0.22, 'triangle', 0.16, 0, 760),
    playQuest: () => playArpeggio([523.25, 659.25, 783.99, 1046.5], { duration: 0.16, gain: 0.14, step: 0.07 }),
    playLevelUp: () =>
      playArpeggio([523.25, 659.25, 783.99, 1046.5, 1318.51], {
        duration: 0.22,
        type: 'sine',
        gain: 0.15,
        step: 0.08,
      }),
    playFinish: () => playArpeggio([587.33, 739.99, 880.0, 1174.66], { duration: 0.2, gain: 0.15, step: 0.08 }),
    playTick: (urgent = false) => tone(urgent ? 880 : 620, 0.07, 'sine', urgent ? 0.11 : 0.06),
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      try {
        storage?.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
      } catch {
        // 무시
      }
      if (!muted) {
        tone(659.25, 0.1, 'triangle', 0.12);
      }
      return muted;
    },
  };
}
