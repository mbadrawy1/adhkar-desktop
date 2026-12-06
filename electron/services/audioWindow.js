const fs = require('fs');
const path = require('path');
const { BrowserWindow, ipcMain } = require('electron');

const ALLOWED_EXTENSIONS = new Set(['.mp3', '.wav', '.ogg', '.m4a']);
const MIME_MAP = {
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
};

class AudioWindowService {
  constructor({ isDev, getMainWindow }) {
    this.isDev = isDev;
    this.getMainWindow = getMainWindow;
    this.win = null;
    this.ready = false;
    this.voices = [];
    this.pendingCommands = [];
    this.ipcRegistered = false;
  }

  registerIpc() {
    if (this.ipcRegistered) return;
    this.ipcRegistered = true;

    ipcMain.on('audio:voices-report', (_event, voices) => {
      if (Array.isArray(voices)) {
        this.voices = voices;
        const mainWin = this.getMainWindow ? this.getMainWindow() : null;
        if (mainWin && !mainWin.isDestroyed()) {
          mainWin.webContents.send('audio:voices-updated', this.voices);
        }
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

    if (this.isDev) {
      this.win.loadURL('http://localhost:5173/audio.html');
    } else {
      this.win.loadFile(path.join(__dirname, '../../dist/audio.html'));
    }

    this.win.on('closed', () => {
      this.win = null;
      this.ready = false;
    });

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

  requestVoicesRefresh() {
    this.sendCommand({ type: 'refreshVoices' });
  }

  playDhikrAudio(text, audioSettings) {
    if (!audioSettings || audioSettings.muted || audioSettings.mode === 'silent') {
      return;
    }
    if (audioSettings.mode === 'chime') {
      this.sendCommand({
        type: 'chime',
        kind: 'dhikr',
        volume: audioSettings.volume ?? 0.85,
      });
      return;
    }
    if (audioSettings.mode === 'custom' && audioSettings.customAudioPath) {
      this.sendCommand({
        type: 'customFile',
        filePath: audioSettings.customAudioPath,
        volume: audioSettings.volume ?? 0.85,
      });
      return;
    }
    this.sendCommand({
      type: 'speak',
      text,
      voiceURI: audioSettings.voiceURI || '',
      rate: audioSettings.rate ?? 0.95,
      volume: audioSettings.volume ?? 0.85,
    });
  }

  playPrayerAudio(prayerNameAr, isPreReminder, minutesLeft, prayerSettings, audioSettings) {
    if (audioSettings && audioSettings.muted) return;
    const soundMode = (prayerSettings && prayerSettings.soundMode) || 'tts';
    if (soundMode === 'silent') return;

    const volume = audioSettings ? audioSettings.volume ?? 0.85 : 0.85;
    if (soundMode === 'chime') {
      this.sendCommand({ type: 'chime', kind: 'prayer', volume });
      return;
    }
    if (!isPreReminder && soundMode === 'custom' && prayerSettings && prayerSettings.customAdhanPath) {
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

    this.sendCommand({
      type: 'speak',
      text: spokenText,
      voiceURI: audioSettings ? audioSettings.voiceURI || '' : '',
      rate: audioSettings ? audioSettings.rate ?? 0.95 : 0.95,
      volume,
    });
  }

  testVoice(text, audioSettings) {
    this.sendCommand({
      type: 'speak',
      text: text || 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
      voiceURI: audioSettings.voiceURI || '',
      rate: audioSettings.rate ?? 0.95,
      volume: audioSettings.volume ?? 0.85,
    });
  }

  stopAudio() {
    this.sendCommand({ type: 'stop' });
  }

  destroy() {
    if (this.win && !this.win.isDestroyed()) {
      this.win.destroy();
      this.win = null;
    }
  }
}

module.exports = { AudioWindowService };
