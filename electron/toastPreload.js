const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('toastBridge', {
  onData: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('toast:data', listener);
    return () => ipcRenderer.removeListener('toast:data', listener);
  },
  dismiss: (toastId) => ipcRenderer.send('toast:dismiss', toastId),
  next: () => ipcRenderer.send('toast:next'),
  replay: () => ipcRenderer.send('toast:replay'),
  toggleMute: () => ipcRenderer.send('toast:toggleMute'),
  openCategory: (category) => ipcRenderer.send('toast:openCategory', category),
  resize: (height) => ipcRenderer.send('toast:resize', height),
});
