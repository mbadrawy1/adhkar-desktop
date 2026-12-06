const fs = require('fs');
const path = require('path');
const { BrowserWindow, ipcMain } = require('electron');
const { WindowsTtsService } = require('./windowsTts');

const ALLOWED_EXTENSIONS = new Set(['.mp3', '.wav', '.ogg', '.m4a']);
const MIME_MAP = {
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
};

function cleanSpokenText(text) {
  return String(text || '')
    .replace(/[﴿﴾*]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeVoiceKey(voice) {
  const name = String(voice.name || '')
    .replace(/\bDesktop\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  const lang = String(voice.lang || '').trim().toLowerCase();
  return `${name}|${lang}`;
}

class AudioWindowService {
  constructor({ isDev, getMainWindow }) {
    this.isDev = isDev;
    this.getMainWindow = getMainWindow;
    this.win = null;
    this.ready = false;
    this.voices = [];
    this.winrtVoices = [];
    this.webSpeechVoices = [];
    this.pendingCommands = [];
    this.ipcRegistered = false;
    this.playbackSeq = 0;
    this.winrtTts = process.platform === 'win32' ? new WindowsTtsService() : null;
  }

  mergeVoices() {
    const merged = [];
    const seen = new Set();

    // Put WinRT voices first so OneCore voices (including Arabic) take priority over legacy SAPI5 duplicates
    for (const v of this.winrtVoices) {
      const key = normalizeVoiceKey(v);
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(v);
      }
    }
    for (const v of this.webSpeechVoices) {
      const key = normalizeVoiceKey(v);
      if (!seen.has(key)) {
        seen.add(key);
        merged.push({ ...v, engine: v.engine || 'webspeech' });
      }
    }

    merged.sort((a, b) => {
      if (a.isArabic !== b.isArabic) return a.isArabic ? -1 : 1;
      if ((a.engine === 'winrt') !== (b.engine === 'winrt')) {
        return a.engine === 'winrt' ? -1 : 1;
      }
      if (a.localService !== b.localService) return a.localService ? -1 : 1;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });

    this.voices = merged;
    const mainWin = this.getMainWindow ? this.getMainWindow() : null;
    if (mainWin && !mainWin.isDestroyed()) {
      mainWin.webContents.send('audio:voices-updated', this.voices);
    }
  }

  async refreshWinrtVoices() {
    if (!this.winrtTts) return [];
    try {
      const list = await this.winrtTts.listVoices();
      this.winrtVoices = Array.isArray(list) ? list : [];
      this.mergeVoices();
      return this.winrtVoices;
    } catch (err) {
      console.warn('Could not list WinRT voices:', err.message);
      return this.winrtVoices;
    }
  }

  registerIpc() {
    if (this.ipcRegistered) return;
    this.ipcRegistered = true;

    ipcMain.on('audio:voices-report', (_event, voices) => {
      if (Array.isArray(voices)) {
        this.webSpeechVoices = voices;
        this.mergeVoices();
      }
    });

    ipcMain.handle('audio:readLocalFile', (_event, filePath) => {
      try {
        if (!filePath || typeof filePath !== 'string') {
          return { ok: false, error: 'مسار الملف غير صالح.' };
        }
        const ext = path.extname(filePath).toLowerCase();
        if (!ALLOWED_EXTENSIONS.has(ext)) {
          return { ok: false, error: 'صيغة الملف غير مدعومة.' };
        }
        if (!fs.existsSync(filePath)) {
          return { ok: false, error: 'الملف غير موجود.' };
        }
        const stats = fs.statSync(filePath);
        if (!stats.isFile() || stats.size > 30 * 1024 * 1024) {
          return { ok: false, error: 'حجم الملف كبير جداً أو غير صالح.' };
        }
        const bytes = fs.readFileSync(filePath);
        return {
          ok: true,
          mimeType: MIME_MAP[ext] || 'audio/mpeg',
          bytes: Uint8Array.from(bytes),
        };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    });
  }

  create() {
    this.registerIpc();
    if (this.win && !this.win.isDestroyed()) return this.win;

    this.win = new BrowserWindow({
      width: 320,
      height: 200,
      show: false,
      skipTaskbar: true,
      webPreferences: {
        preload: path.join(__dirname, '../audioPreload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        backgroundThrottling: false,
      },
    });

    this.win.webContents.on('did-finish-load', () => {
      this.ready = true;
      while (this.pendingCommands.length > 0) {
        const cmd = this.pendingCommands.shift();
        this.sendCommand(cmd);
      }
    });

    this.win.webContents.on('render-process-gone', () => {
      this.ready = false;
      if (this.win && !this.win.isDestroyed()) {
        this.win.destroy();
      }
      this.win = null;
      this.create();
    });

    if (this.isDev) {
      this.win.loadURL('http://localhost:5173/audio.html');
    } else {
      this.win.loadFile(path.join(__dirname, '../../dist/audio.html'));
    }

    this.win.on('closed', () => {
      this.win = null;
      this.ready = false;
    });

    this.refreshWinrtVoices().catch(() => {});
    return this.win;
  }

  sendCommand(payload) {
    if (!this.win || this.win.isDestroyed()) {
      this.create();
    }
    if (!this.ready) {
      this.pendingCommands.push(payload);
      return;
    }
    this.win.webContents.send('audio:command', payload);
  }

  getVoices() {
    return this.voices;
  }

  async requestVoicesRefresh() {
    this.sendCommand({ type: 'refreshVoices' });
    await this.refreshWinrtVoices();
    return this.voices;
  }

  resolveVoice(voiceURI) {
    if (voiceURI) {
      const explicit = this.voices.find((v) => v.voiceURI === voiceURI);
      if (explicit) return explicit;
      if (String(voiceURI).startsWith('winrt:')) {
        return {
          voiceURI,
          nativeId: String(voiceURI).slice('winrt:'.length),
          engine: 'winrt',
          isArabic: true,
        };
      }
      return { voiceURI, engine: 'webspeech' };
    }

    const arWinrt = this.winrtVoices.find((v) => v.isArabic);
    if (arWinrt) return arWinrt;

    const arWeb = this.webSpeechVoices.find((v) => v.isArabic);
    if (arWeb) return { ...arWeb, engine: 'webspeech' };

    if (this.winrtVoices.length > 0) return this.winrtVoices[0];
    return null;
  }

  async speak(text, audioSettings = {}) {
    const cleanText = cleanSpokenText(text);
    if (!cleanText) return;

    const seq = ++this.playbackSeq;
    this.sendCommand({ type: 'stop' });

    const rate = audioSettings.rate ?? 0.95;
    const volume = audioSettings.volume ?? 0.85;
    const voiceURI = audioSettings.voiceURI || '';

    if (this.winrtTts && this.winrtVoices.length === 0) {
      await this.refreshWinrtVoices();
      if (seq !== this.playbackSeq) return;
    }

    const chosen = this.resolveVoice(voiceURI);
    const useWinrt =
      Boolean(this.winrtTts) &&
      ((chosen && chosen.engine === 'winrt') || String(voiceURI).startsWith('winrt:'));

    if (useWinrt) {
      try {
        const nativeId = chosen && chosen.nativeId
          ? chosen.nativeId
          : String(voiceURI).startsWith('winrt:')
            ? String(voiceURI).slice('winrt:'.length)
            : '';
        const wavBuffer = await this.winrtTts.synthesize({
          text: cleanText,
          voiceId: nativeId,
          rate,
        });
        if (seq !== this.playbackSeq) return;
        this.sendCommand({
          type: 'playWavBytes',
          mimeType: 'audio/wav',
          bytes: Uint8Array.from(wavBuffer),
          volume,
        });
        return;
      } catch (err) {
        console.warn('WinRT TTS synthesis failed, falling back:', err.message);
        if (seq !== this.playbackSeq) return;
      }
    }

    const hasArabicWebSpeech = this.webSpeechVoices.some((v) => v.isArabic);
    if (voiceURI && !String(voiceURI).startsWith('winrt:')) {
      this.sendCommand({
        type: 'speak',
        text: cleanText,
        voiceURI,
        rate,
        volume,
      });
      return;
    }

    if (hasArabicWebSpeech) {
      this.sendCommand({
        type: 'speak',
        text: cleanText,
        voiceURI: '',
        rate,
        volume,
      });
      return;
    }

    // Last-resort gentle chime if no Arabic voice is available on either engine
    this.sendCommand({
      type: 'chime',
      kind: 'dhikr',
      volume,
    });
  }

  playDhikrAudio(text, audioSettings) {
    if (!audioSettings || audioSettings.muted || audioSettings.mode === 'silent') {
      return;
    }
    if (audioSettings.mode === 'chime') {
      this.playbackSeq += 1;
      this.sendCommand({
        type: 'chime',
        kind: 'dhikr',
        volume: audioSettings.volume ?? 0.85,
      });
      return;
    }
    if (audioSettings.mode === 'custom' && audioSettings.customAudioPath) {
      this.playbackSeq += 1;
      this.sendCommand({
        type: 'customFile',
        filePath: audioSettings.customAudioPath,
        volume: audioSettings.volume ?? 0.85,
      });
      return;
    }
    this.speak(text, audioSettings).catch((err) => {
      console.warn('playDhikrAudio failed:', err.message);
    });
  }

  playPrayerAudio(prayerNameAr, isPreReminder, minutesLeft, prayerSettings, audioSettings) {
    if (audioSettings && audioSettings.muted) return;
    const soundMode = (prayerSettings && prayerSettings.soundMode) || 'tts';
    if (soundMode === 'silent') return;

    const volume = audioSettings ? audioSettings.volume ?? 0.85 : 0.85;
    if (soundMode === 'chime') {
      this.playbackSeq += 1;
      this.sendCommand({ type: 'chime', kind: 'prayer', volume });
      return;
    }
    if (!isPreReminder && soundMode === 'custom' && prayerSettings && prayerSettings.customAdhanPath) {
      this.playbackSeq += 1;
      this.sendCommand({
        type: 'customFile',
        filePath: prayerSettings.customAdhanPath,
        volume,
      });
      return;
    }

    const spokenText = isPreReminder
      ? `تذكير: متبقي ${minutesLeft} دقائق على أذان ${prayerNameAr}`
      : `حان الآن موعد أذان ${prayerNameAr}`;

    this.speak(spokenText, {
      ...(audioSettings || {}),
      volume,
    }).catch((err) => {
      console.warn('playPrayerAudio failed:', err.message);
    });
  }

  testVoice(text, audioSettings = {}) {
    this.speak(
      text || 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
      audioSettings
    ).catch((err) => {
      console.warn('testVoice failed:', err.message);
    });
  }

  stopAudio() {
    this.playbackSeq += 1;
    this.sendCommand({ type: 'stop' });
  }

  destroy() {
    this.playbackSeq += 1;
    if (this.winrtTts) {
      this.winrtTts.destroy();
    }
    if (this.win && !this.win.isDestroyed()) {
      this.win.destroy();
      this.win = null;
    }
  }
}

module.exports = { AudioWindowService };
