const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('audioBridge', {
  onCommand: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('audio:command', listener);
    return () => ipcRenderer.removeListener('audio:command', listener);
  },
  reportVoices: (voices) => ipcRenderer.send('audio:voices-report', voices),
  readLocalFile: (filePath) => ipcRenderer.invoke('audio:readLocalFile', filePath),
});
