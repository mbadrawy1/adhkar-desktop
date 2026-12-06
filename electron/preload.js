const { contextBridge, ipcRenderer } = require('electron');

function subscribe(channel, callback) {
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('adhkarAPI', {
  getInitialState: () => ipcRenderer.invoke('app:getInitialState'),
  updateSettings: (partial) => ipcRenderer.invoke('settings:update', partial),
  getAdhkar: () => ipcRenderer.invoke('adhkar:getAll'),
  setPopupSelection: (payload) => ipcRenderer.invoke('adhkar:setPopupSelection', payload),
  applyQuickSelection: (mode) => ipcRenderer.invoke('adhkar:quickSelection', mode),

  decrementProgress: (dhikrId) => ipcRenderer.invoke('progress:decrement', dhikrId),
  resetDhikrProgress: (dhikrId) => ipcRenderer.invoke('progress:resetOne', dhikrId),
  resetTodayProgress: () => ipcRenderer.invoke('progress:resetToday'),
  toggleFavorite: (dhikrId) => ipcRenderer.invoke('favorites:toggle', dhikrId),

  addCustomDhikr: (item) => ipcRenderer.invoke('custom:add', item),
  updateCustomDhikr: (item) => ipcRenderer.invoke('custom:update', item),
  deleteCustomDhikr: (id) => ipcRenderer.invoke('custom:delete', id),

  showDhikrNow: () => ipcRenderer.invoke('scheduler:showNow'),
  testNotification: () => ipcRenderer.invoke('scheduler:test'),
  pauseScheduler: (duration) => ipcRenderer.invoke('scheduler:pause', duration),
  resumeScheduler: () => ipcRenderer.invoke('scheduler:resume'),

  getVoices: () => ipcRenderer.invoke('audio:getVoices'),
  refreshVoices: () => ipcRenderer.invoke('audio:refreshVoices'),
  testVoice: (opts) => ipcRenderer.invoke('audio:testVoice', opts),
  playDhikrTTS: (text) => ipcRenderer.invoke('audio:playDhikr', text),
  stopAudio: () => ipcRenderer.invoke('audio:stop'),
  selectAudioFile: () => ipcRenderer.invoke('audio:selectFile'),
  openWindowsSpeechSettings: () => ipcRenderer.invoke('system:openSpeechSettings'),

  getPrayerSchedule: () => ipcRenderer.invoke('prayer:getSchedule'),
  getCities: () => ipcRenderer.invoke('prayer:getCities'),
  testPrayerAlert: (prayerKey) => ipcRenderer.invoke('prayer:testAlert', prayerKey),

  onStateUpdated: (cb) => subscribe('app:stateUpdated', cb),
  onVoicesUpdated: (cb) => subscribe('audio:voices-updated', cb),
  onNavigateCategory: (cb) => subscribe('app:navigateCategory', cb),
  onProgressReset: (cb) => subscribe('progress:reset', cb),
});
