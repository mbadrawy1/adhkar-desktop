const path = require('path');
const { app, BrowserWindow, ipcMain, dialog, shell, powerMonitor } = require('electron');

const { Store } = require('./services/store');
const { AdhkarRepo } = require('./services/adhkarRepo');
const { AudioWindowService } = require('./services/audioWindow');
const { ToastWindowService } = require('./services/toastWindow');
const { DhikrScheduler } = require('./services/scheduler');
const { PrayerService } = require('./services/prayerService');
const { TrayService } = require('./services/tray');

const isDev = process.env.NODE_ENV === 'development';
const isSmokeTest = process.argv.includes('--smoke-test');
const startHidden = process.argv.includes('--hidden');

let mainWindow = null;
let isQuitting = false;

let store;
let repo;
let audioService;
let toastService;
let scheduler;
let prayerService;
let trayService;

const gotLock = isSmokeTest ? true : app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

function buildPublicState() {
  const data = store.getData();
  return {
    settings: data.settings,
    favorites: data.favorites,
    dailyProgress: data.dailyProgress,
    schedulerState: data.schedulerState,
    adhkar: repo.getAllAdhkar(),
    prayerSchedule: prayerService.getPrayerSchedule(),
    voices: audioService ? audioService.getVoices() : [],
  };
}

function broadcastState() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('app:stateUpdated', buildPublicState());
  }
  if (trayService) {
    trayService.rebuildMenu();
  }
}

function applyAutoLaunch(openAtLogin) {
  if (isDev || isSmokeTest) return;
  try {
    app.setLoginItemSettings({
      openAtLogin: Boolean(openAtLogin),
      path: process.execPath,
      args: ['--hidden'],
    });
  } catch (err) {
    console.warn('Could not update login item settings:', err.message);
  }
}

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createMainWindow(true);
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function createMainWindow(showImmediately = !startHidden) {
  const iconPath = path.join(__dirname, '../assets/icon.png');
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 780,
    minWidth: 940,
    minHeight: 640,
    show: false,
    title: 'أذكار — Adhkar Desktop',
    icon: iconPath,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (showImmediately && !isSmokeTest) {
      mainWindow.show();
    }
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173/index.html');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('close', (event) => {
    const settings = store.get('settings');
    const minimizeToTray = settings && settings.window ? settings.window.minimizeToTray : true;
    if (!isQuitting && minimizeToTray && !isSmokeTest) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  return mainWindow;
}

function toggleMuteGlobal() {
  const settings = store.get('settings');
  const nextMuted = !(settings.audio && settings.audio.muted);
  store.updateSettings({ audio: { muted: nextMuted } });
  if (nextMuted && audioService) {
    audioService.stopAudio();
  }
  if (toastService) {
    toastService.updateMuteState(nextMuted);
  }
  broadcastState();
}

function registerIpcHandlers() {
  ipcMain.handle('app:getInitialState', () => buildPublicState());

  ipcMain.handle('settings:update', (_event, partial) => {
    const prev = store.get('settings');
    const updated = store.updateSettings(partial);

    if (partial && partial.notifications) {
      scheduler.reschedule(false);
      if (toastService) toastService.positionWindow();
    }
    if (partial && partial.audio && partial.audio.muted) {
      audioService.stopAudio();
    }
    if (partial && partial.window && partial.window.openAtLogin !== undefined) {
      if (prev.window.openAtLogin !== updated.window.openAtLogin) {
        applyAutoLaunch(updated.window.openAtLogin);
      }
    }
    broadcastState();
    return updated;
  });

  ipcMain.handle('adhkar:getAll', () => repo.getAllAdhkar());

  ipcMain.handle('adhkar:setPopupSelection', (_event, { ids, enabled }) => {
    const all = repo.setPopupEnabled(Array.isArray(ids) ? ids : [], Boolean(enabled));
    broadcastState();
    return all;
  });

  ipcMain.handle('adhkar:quickSelection', (_event, mode) => {
    const all = repo.applyQuickSelection(mode);
    broadcastState();
    return all;
  });

  ipcMain.handle('progress:decrement', (_event, dhikrId) => {
    const data = store.getData();
    const all = repo.getAllAdhkar();
    const item = all.find((x) => x.id === dhikrId);
    if (!item) return data.dailyProgress;

    const currentDone = Number(data.dailyProgress.counts[dhikrId]) || 0;
    const nextDone = Math.min(item.count, currentDone + 1);
    data.dailyProgress.counts[dhikrId] = nextDone;
    store.save();
    return data.dailyProgress;
  });

  ipcMain.handle('progress:resetOne', (_event, dhikrId) => {
    const data = store.getData();
    delete data.dailyProgress.counts[dhikrId];
    store.save();
    return data.dailyProgress;
  });

  ipcMain.handle('progress:resetToday', () => {
    const data = store.getData();
    data.dailyProgress.counts = {};
    store.save();
    broadcastState();
    return data.dailyProgress;
  });

  ipcMain.handle('favorites:toggle', (_event, dhikrId) => {
    const data = store.getData();
    const favs = new Set(data.favorites || []);
    if (favs.has(dhikrId)) {
      favs.delete(dhikrId);
    } else {
      favs.add(dhikrId);
    }
    data.favorites = Array.from(favs);
    store.save();
    return data.favorites;
  });

  ipcMain.handle('custom:add', (_event, item) => {
    const created = repo.addCustomDhikr(item);
    broadcastState();
    return created;
  });

  ipcMain.handle('custom:update', (_event, item) => {
    const updated = repo.updateCustomDhikr(item);
    broadcastState();
    return updated;
  });

  ipcMain.handle('custom:delete', (_event, id) => {
    repo.deleteCustomDhikr(id);
    broadcastState();
    return true;
  });

  ipcMain.handle('scheduler:showNow', () => scheduler.triggerDhikrNow(true));
  ipcMain.handle('scheduler:test', () => scheduler.triggerDhikrNow(true));
  ipcMain.handle('scheduler:pause', (_event, duration) => {
    scheduler.pauseFor(duration);
    return store.get('schedulerState');
  });
  ipcMain.handle('scheduler:resume', () => {
    scheduler.resume();
    return store.get('schedulerState');
  });

  ipcMain.handle('audio:getVoices', () => audioService.getVoices());
  ipcMain.handle('audio:refreshVoices', async () => {
    await audioService.requestVoicesRefresh();
    return audioService.getVoices();
  });
  ipcMain.handle('audio:testVoice', (_event, opts) => {
    const settings = store.get('settings');
    audioService.testVoice(opts && opts.text, {
      ...settings.audio,
      ...(opts || {}),
    });
    return true;
  });
  ipcMain.handle('audio:playDhikr', (_event, text) => {
    const settings = store.get('settings');
    audioService.playDhikrAudio(text, {
      ...settings.audio,
      mode: 'tts',
      muted: false,
    });
    return true;
  });
  ipcMain.handle('audio:stop', () => {
    audioService.stopAudio();
    return true;
  });

  ipcMain.handle('audio:selectFile', async () => {
    const win = mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined;
    const res = await dialog.showOpenDialog(win, {
      title: 'اختيار ملف صوتي',
      filters: [{ name: 'ملفات صوتية', extensions: ['mp3', 'wav', 'ogg', 'm4a'] }],
      properties: ['openFile'],
    });
    if (res.canceled || !res.filePaths || res.filePaths.length === 0) {
      return null;
    }
    return res.filePaths[0];
  });

  ipcMain.handle('system:openSpeechSettings', () => {
    shell.openExternal('ms-settings:speech').catch(() => {
      shell.openExternal('ms-settings:regionlanguage');
    });
    return true;
  });

  ipcMain.handle('prayer:getSchedule', () => prayerService.getPrayerSchedule());
  ipcMain.handle('prayer:getCities', () => prayerService.getCities());
  ipcMain.handle('prayer:testAlert', (_event, prayerKey) => {
    prayerService.triggerPrayerAlert(prayerKey || 'dhuhr', false, 0);
    return true;
  });
}

app.on('second-instance', () => {
  showMainWindow();
});

app.whenReady().then(() => {
  app.setAppUserModelId('com.adhkar.desktop');

  store = new Store();
  store.load();
  repo = new AdhkarRepo(store);

  audioService = new AudioWindowService({
    isDev,
    getMainWindow: () => mainWindow,
  });

  toastService = new ToastWindowService({
    isDev,
    store,
    onNext: () => scheduler.triggerDhikrNow(true),
    onReplay: () => scheduler.replayLast(),
    onToggleMute: () => toggleMuteGlobal(),
    onOpenCategory: (category) => {
      showMainWindow();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('app:navigateCategory', category);
      }
    },
  });

  scheduler = new DhikrScheduler({
    store,
    repo,
    toastService,
    audioService,
    onStateChanged: () => broadcastState(),
    onMidnightReset: () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('progress:reset', store.get('dailyProgress'));
      }
      broadcastState();
    },
  });

  prayerService = new PrayerService({
    store,
    toastService,
    audioService,
    scheduler,
  });

  trayService = new TrayService({
    store,
    scheduler,
    onOpenApp: () => showMainWindow(),
    onShowDhikrNow: () => scheduler.triggerDhikrNow(true),
    onToggleMute: () => toggleMuteGlobal(),
    onQuit: () => {
      isQuitting = true;
      app.quit();
    },
  });

  registerIpcHandlers();
  createMainWindow(!startHidden);
  audioService.create();
  toastService.create();
  trayService.create();
  scheduler.start();
  prayerService.start();

  const handleSystemResume = () => {
    if (toastService) toastService.positionWindow();
    if (scheduler) scheduler.onSystemResume();
    if (prayerService) prayerService.checkAlerts();
  };
  powerMonitor.on('resume', handleSystemResume);
  powerMonitor.on('unlock-screen', handleSystemResume);

  if (isSmokeTest) {
    setTimeout(async () => {
      await audioService.requestVoicesRefresh().catch(() => {});
      const state = buildPublicState();
      const triggered = scheduler.triggerDhikrNow(true);
      const voices = audioService.getVoices();
      const summary = {
        ok: true,
        adhkarCount: state.adhkar.length,
        enabledPopupCount: repo.getEnabledPopupAdhkar().length,
        cityName: state.prayerSchedule.cityName,
        nextPrayer: state.prayerSchedule.nextPrayer ? state.prayerSchedule.nextPrayer.key : null,
        voicesDetected: voices.length,
        arabicVoicesDetected: voices.filter((v) => v.isArabic).length,
        triggeredDhikrId: triggered ? triggered.id : null,
      };
      console.log('SMOKE_TEST_OK', JSON.stringify(summary));
      isQuitting = true;
      app.quit();
    }, 3500);
  }
});

app.on('window-all-closed', (event) => {
  // Keep app running in System Tray on Windows unless explicitly quitting
  if (!isQuitting && !isSmokeTest) {
    event.preventDefault();
  }
});

app.on('before-quit', () => {
  isQuitting = true;
  if (scheduler) scheduler.stop();
  if (prayerService) prayerService.stop();
  if (trayService) trayService.destroy();
  if (toastService) toastService.destroy();
  if (audioService) audioService.destroy();
});
