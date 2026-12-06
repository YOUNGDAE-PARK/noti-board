// 브라우저 내장 Web Speech API(`window.speechSynthesis`)를 이용한 영어 문장·단어 읽기.
// 외부 API 키나 서버 없이 동작하며, 자연스러운 영어 음성을 우선 선택하고 빈칸 스포일러를 방지합니다.

export const SPEECH_RATES = Object.freeze([0.85, 1, 1.15]);
export const SPEECH_RATE_KEY = 'yunha_english_quiz_tts_rate_v1';

export function isSpeechSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.speechSynthesis?.speak === 'function' &&
    typeof window.SpeechSynthesisUtterance === 'function'
  );
}

function voiceScore(voice) {
  const lang = String(voice?.lang || '').toLowerCase();
  if (!lang.startsWith('en')) return -1;

  const name = String(voice?.name || '');
  let score = 10;
  if (lang === 'en-us' || lang === 'en_us') score += 20;
  if (/natural/i.test(name)) score += 60;
  if (/online/i.test(name)) score += 20;
  if (/google us english/i.test(name)) score += 55;
  else if (/google uk english/i.test(name)) score += 45;
  else if (/\b(samantha|ava|allison|daniel|karen|moira|aria|jenny|guy)\b/i.test(name)) score += 35;
  if (voice?.localService === false) score += 5;
  return score;
}

/** 사용 가능한 음성 목록 중 가장 자연스러운 영어 음성을 고릅니다. */
export function pickBestEnglishVoice(voices) {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  let best = null;
  let bestScore = -1;
  for (const voice of voices) {
    const score = voiceScore(voice);
    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }
  return bestScore >= 0 ? best : null;
}

/**
 * 문제 유형·정답 여부에 맞춰 읽을 영어 텍스트를 만듭니다.
 * 빈칸 문제는 정답을 고르기 전에는 `___`를 `blank`로 읽어 스포일러를 막습니다.
 */
export function speechTextForQuestion(question, answered = false) {
  if (!question?.sentence) return '';
  if (question.type === 'blank') {
    const fill = answered ? question.answer : 'blank';
    return question.sentence.replace(/___/g, fill);
  }
  return question.sentence.replace(/\{\{|\}\}/g, '');
}

function loadRate(storage) {
  try {
    const saved = Number(storage?.getItem(SPEECH_RATE_KEY));
    return SPEECH_RATES.includes(saved) ? saved : 1;
  } catch {
    return 1;
  }
}

function saveRate(storage, rate) {
  try {
    storage?.setItem(SPEECH_RATE_KEY, String(rate));
  } catch {
    // 저장소 제한 환경에서는 메모리에서만 유지합니다.
  }
}

export function createSpeechController({ storage } = {}) {
  let rate = loadRate(storage);
  let active = false;
  let cachedVoice = null;
  let currentUtterance = null;

  const refreshVoice = () => {
    if (!isSpeechSupported()) return null;
    try {
      cachedVoice = pickBestEnglishVoice(window.speechSynthesis.getVoices());
    } catch {
      cachedVoice = null;
    }
    return cachedVoice;
  };

  if (isSpeechSupported()) {
    refreshVoice();
    try {
      window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoice);
    } catch {
      // 구형 브라우저 무시
    }
  }

  const stop = () => {
    active = false;
    currentUtterance = null;
    if (!isSpeechSupported()) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // 무시
    }
  };

  const setRate = (nextRate) => {
    if (!SPEECH_RATES.includes(nextRate)) return rate;
    rate = nextRate;
    saveRate(storage, rate);
    return rate;
  };

  const cycleRate = () => {
    const idx = SPEECH_RATES.indexOf(rate);
    const next = SPEECH_RATES[(idx + 1) % SPEECH_RATES.length];
    return setRate(next);
  };

  const speak = (text, { onStart, onEnd, onError } = {}) => {
    const clean = String(text || '').trim();
    if (!clean || !isSpeechSupported()) return false;

    stop();

    try {
      const utterance = new window.SpeechSynthesisUtterance(clean);
      const voice = cachedVoice || refreshVoice();
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang || 'en-US';
      } else {
        utterance.lang = 'en-US';
      }
      utterance.rate = rate;
      utterance.pitch = 1;

      currentUtterance = utterance;
      active = true;

      utterance.onstart = () => {
        if (currentUtterance !== utterance) return;
        active = true;
        if (typeof onStart === 'function') onStart();
      };
      utterance.onend = () => {
        if (currentUtterance !== utterance) return;
        active = false;
        currentUtterance = null;
        if (typeof onEnd === 'function') onEnd();
      };
      utterance.onerror = () => {
        if (currentUtterance !== utterance) return;
        active = false;
        currentUtterance = null;
        if (typeof onError === 'function') onError();
      };

      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      active = false;
      currentUtterance = null;
      if (typeof onError === 'function') onError();
      return false;
    }
  };

  return {
    isSupported: isSpeechSupported,
    getRate: () => rate,
    setRate,
    cycleRate,
    isSpeaking: () => active,
    speak,
    stop,
  };
}
