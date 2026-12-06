// Hidden Audio & TTS Engine running inside persistent BrowserWindow

let audioCtx = null;
let currentAudioEl = null;
let currentObjectUrl = null;
const blobCache = new Map();

function getAudioContext() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function collectAndReportVoices() {
  if (!('speechSynthesis' in window)) {
    window.audioBridge.reportVoices([]);
    return [];
  }
  const raw = window.speechSynthesis.getVoices() || [];
  const mapped = raw.map((v) => ({
    name: v.name,
    lang: v.lang,
    voiceURI: v.voiceURI,
    localService: Boolean(v.localService),
    default: Boolean(v.default),
    isArabic: /^ar\b/i.test(v.lang || ''),
  }));

  mapped.sort((a, b) => {
    if (a.isArabic !== b.isArabic) return a.isArabic ? -1 : 1;
    if (a.localService !== b.localService) return a.localService ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  window.audioBridge.reportVoices(mapped);
  return mapped;
}

function stopAllAudio() {
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
  if (currentAudioEl) {
    try {
      currentAudioEl.pause();
      currentAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
    currentAudioEl = null;
  }
  if (currentObjectUrl) {
    try {
      URL.revokeObjectURL(currentObjectUrl);
    } catch {
      // ignore
    }
    currentObjectUrl = null;
  }
}

function speakText({ text, voiceURI, rate = 0.95, volume = 0.85 }) {
  if (!('speechSynthesis' in window) || !text) return;
  stopAllAudio();

  const cleanText = String(text)
    .replace(/[﴿﴾*]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const utterance = new SpeechSynthesisUtterance(cleanText);
  const voices = window.speechSynthesis.getVoices() || [];

  let chosen = null;
  if (voiceURI) {
    chosen = voices.find((v) => v.voiceURI === voiceURI);
  }
  if (!chosen) {
    chosen = voices.find((v) => /^ar\b/i.test(v.lang || ''));
  }
  if (chosen) {
    utterance.voice = chosen;
    utterance.lang = chosen.lang;
  } else {
    utterance.lang = 'ar-EG';
  }

  utterance.rate = Math.max(0.5, Math.min(2, Number(rate) || 0.95));
  utterance.volume = Math.max(0, Math.min(1, Number(volume) ?? 0.85));

  window.speechSynthesis.speak(utterance);
}

function playTone(ctx, freq, startOffset, duration, gainPeak, type = 'sine') {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.05);
}

function playSynthesizedChime(kind = 'dhikr', volume = 0.85) {
  stopAllAudio();
  const ctx = getAudioContext();
  if (!ctx) return;

  const vol = Math.max(0.05, Math.min(1, Number(volume) ?? 0.85)) * 0.28;
  if (kind === 'prayer') {
    // Gentle ascending three-note chime: C5 -> E5 -> G5
    playTone(ctx, 523.25, 0.0, 1.1, vol, 'sine');
    playTone(ctx, 659.25, 0.22, 1.2, vol * 0.9, 'sine');
    playTone(ctx, 783.99, 0.45, 1.5, vol * 0.95, 'triangle');
  } else {
    // Soft two-note bell: D5 -> A5
    playTone(ctx, 587.33, 0.0, 0.9, vol, 'sine');
    playTone(ctx, 880.0, 0.16, 1.1, vol * 0.7, 'sine');
  }
}

async function playCustomFile(filePath, volume = 0.85) {
  stopAllAudio();
  if (!filePath) return;

  let url = blobCache.get(filePath);
  if (!url) {
    const res = await window.audioBridge.readLocalFile(filePath);
    if (!res || !res.ok || !res.bytes) {
      playSynthesizedChime('dhikr', volume);
      return;
    }
    const blob = new Blob([res.bytes], { type: res.mimeType || 'audio/mpeg' });
    url = URL.createObjectURL(blob);
    blobCache.set(filePath, url);
  }

  const audio = new Audio(url);
  audio.volume = Math.max(0, Math.min(1, Number(volume) ?? 0.85));
  currentAudioEl = audio;
  audio.play().catch(() => {
    playSynthesizedChime('dhikr', volume);
  });
}

function playWavBytes(bytes, mimeType = 'audio/wav', volume = 0.85) {
  stopAllAudio();
  if (!bytes || bytes.length === 0) return;

  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  const url = URL.createObjectURL(blob);
  currentObjectUrl = url;

  const audio = new Audio(url);
  audio.volume = Math.max(0, Math.min(1, Number(volume) ?? 0.85));
  currentAudioEl = audio;

  const cleanup = () => {
    if (currentObjectUrl === url) {
      currentObjectUrl = null;
    }
    try {
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    }
  };

  audio.addEventListener('ended', cleanup, { once: true });
  audio.addEventListener('error', cleanup, { once: true });
  audio.play().catch(() => {
    cleanup();
    playSynthesizedChime('dhikr', volume);
  });
}

if ('speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    collectAndReportVoices();
  };
}

// Initial + staggered voice discovery for Windows SAPI reliability
collectAndReportVoices();
setTimeout(collectAndReportVoices, 250);
setTimeout(collectAndReportVoices, 900);
setTimeout(collectAndReportVoices, 2000);

window.audioBridge.onCommand((cmd) => {
  if (!cmd || !cmd.type) return;
  switch (cmd.type) {
    case 'refreshVoices':
      collectAndReportVoices();
      break;
    case 'speak':
      speakText(cmd);
      break;
    case 'chime':
      playSynthesizedChime(cmd.kind, cmd.volume);
      break;
    case 'customFile':
      playCustomFile(cmd.filePath, cmd.volume);
      break;
    case 'playWavBytes':
      playWavBytes(cmd.bytes, cmd.mimeType, cmd.volume);
      break;
    case 'stop':
      stopAllAudio();
      break;
    default:
      break;
  }
});
