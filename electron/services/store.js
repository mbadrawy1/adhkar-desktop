const fs = require('fs');
const path = require('path');
const { app } = require('electron');

function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function createDefaults() {
  return {
    settings: {
      theme: 'light',
      fontSize: 21,
      notifications: {
        enabled: true,
        intervalMinutes: 15,
        order: 'random',
        quietHoursEnabled: false,
        quietStart: '23:00',
        quietEnd: '06:00',
        corner: 'bottom-right',
        durationSeconds: 12,
        opacity: 0.96,
      },
      audio: {
        mode: 'tts',
        muted: false,
        voiceURI: '',
        rate: 0.95,
        volume: 0.85,
        customAudioPath: '',
      },
      prayer: {
        cityId: 'cairo',
        useManualCoords: false,
        latitude: 30.0444,
        longitude: 31.2357,
        method: 'Egyptian',
        madhab: 'Shafi',
        enabledPrayers: {
          fajr: true,
          dhuhr: true,
          asr: true,
          maghrib: true,
          isha: true,
        },
        prePrayerEnabled: true,
        prePrayerMinutes: 10,
        soundMode: 'tts',
        customAdhanPath: '',
        smartMorningEnabled: true,
        smartMorningDelayMinutes: 15,
        smartEveningEnabled: true,
        smartEveningDelayMinutes: 15,
      },
      window: {
        minimizeToTray: true,
        openAtLogin: false,
      },
    },
    customAdhkar: [],
    favorites: [],
    popupOverrides: {},
    dailyProgress: {
      date: getLocalDateKey(),
      counts: {},
    },
    schedulerState: {
      sequentialIndex: 0,
      pausedUntil: null,
    },
  };
}

function deepMerge(target, source) {
  if (!source || typeof source !== 'object' || Array.isArray(source)) {
    return target;
  }
  const result = { ...target };
  for (const key of Object.keys(source)) {
    const srcVal = source[key];
    const tgtVal = target[key];
    if (
      srcVal &&
      typeof srcVal === 'object' &&
      !Array.isArray(srcVal) &&
      tgtVal &&
      typeof tgtVal === 'object' &&
      !Array.isArray(tgtVal)
    ) {
      result[key] = deepMerge(tgtVal, srcVal);
    } else if (srcVal !== undefined) {
      result[key] = srcVal;
    }
  }
  return result;
}

class Store {
  constructor(customPath = null) {
    this.customPath = customPath;
    this.data = null;
  }

  getFilePath() {
    if (this.customPath) return this.customPath;
    return path.join(app.getPath('userData'), 'adhkar-data.json');
  }

  load() {
    const defaults = createDefaults();
    const filePath = this.getFilePath();
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf8');
        const parsed = JSON.parse(raw);
        this.data = deepMerge(defaults, parsed);
      } else {
        this.data = defaults;
        this.save();
      }
    } catch (err) {
      console.error('Failed to read store, restoring defaults:', err);
      this.data = defaults;
    }
    this.ensureDailyRollover();
    return this.data;
  }

  save() {
    if (!this.data) return;
    const filePath = this.getFilePath();
    const dir = path.dirname(filePath);
    fs.mkdirSync(dir, { recursive: true });
    const tmpPath = `${filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmpPath, filePath);
  }

  ensureDailyRollover() {
    if (!this.data) this.load();
    const today = getLocalDateKey();
    if (!this.data.dailyProgress || this.data.dailyProgress.date !== today) {
      this.data.dailyProgress = {
        date: today,
        counts: {},
      };
      this.save();
      return true;
    }
    return false;
  }

  getData() {
    if (!this.data) this.load();
    this.ensureDailyRollover();
    return this.data;
  }

  get(key) {
    return this.getData()[key];
  }

  set(key, value) {
    const data = this.getData();
    data[key] = value;
    this.save();
    return data[key];
  }

  updateSettings(partial) {
    const data = this.getData();
    data.settings = deepMerge(data.settings, partial);
    this.save();
    return data.settings;
  }
}

module.exports = {
  Store,
  getLocalDateKey,
  createDefaults,
};
