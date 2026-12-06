const path = require('path');
const { BrowserWindow, screen, ipcMain } = require('electron');

class ToastWindowService {
  constructor({ isDev, store, onNext, onReplay, onToggleMute, onOpenCategory }) {
    this.isDev = isDev;
    this.store = store;
    this.onNext = onNext;
    this.onReplay = onReplay;
    this.onToggleMute = onToggleMute;
    this.onOpenCategory = onOpenCategory;
    this.win = null;
    this.ready = false;
    this.currentWidth = 420;
    this.currentHeight = 230;
    this.pendingPayload = null;
    this.ipcRegistered = false;
  }

  registerIpc() {
    if (this.ipcRegistered) return;
    this.ipcRegistered = true;

    ipcMain.on('toast:dismiss', () => {
      this.hide();
    });

    ipcMain.on('toast:next', () => {
      if (this.onNext) this.onNext();
    });

    ipcMain.on('toast:replay', () => {
      if (this.onReplay) this.onReplay();
    });

    ipcMain.on('toast:toggleMute', () => {
      if (this.onToggleMute) this.onToggleMute();
    });

    ipcMain.on('toast:openCategory', (_event, category) => {
      this.hide();
      if (this.onOpenCategory) this.onOpenCategory(category);
    });

    ipcMain.on('toast:resize', (_event, height) => {
      const clamped = Math.max(130, Math.min(360, Math.ceil(Number(height) || 220)));
      if (clamped !== this.currentHeight) {
        this.currentHeight = clamped;
        this.positionWindow();
      }
    });
  }

  create() {
    this.registerIpc();
    if (this.win && !this.win.isDestroyed()) return this.win;

    this.win = new BrowserWindow({
      width: this.currentWidth,
      height: this.currentHeight,
      frame: false,
      transparent: true,
      alwaysOnTop: true,
      focusable: false,
      skipTaskbar: true,
      resizable: false,
      movable: false,
      hasShadow: false,
      show: false,
      webPreferences: {
        preload: path.join(__dirname, '../toastPreload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    this.win.setAlwaysOnTop(true, 'screen-saver');
    this.win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

    this.win.webContents.on('did-finish-load', () => {
      this.ready = true;
      if (this.pendingPayload) {
        const p = this.pendingPayload;
        this.pendingPayload = null;
        this.showToast(p);
      }
    });

    if (this.isDev) {
      this.win.loadURL('http://localhost:5173/toast.html');
    } else {
      this.win.loadFile(path.join(__dirname, '../../dist/toast.html'));
    }

    this.win.on('closed', () => {
      this.win = null;
      this.ready = false;
    });

    return this.win;
  }

  positionWindow() {
    if (!this.win || this.win.isDestroyed()) return;
    const settings = this.store.get('settings');
    const corner = (settings && settings.notifications && settings.notifications.corner) || 'bottom-right';
    const workArea = screen.getPrimaryDisplay().workArea;
    const margin = 18;

    let x = workArea.x + workArea.width - this.currentWidth - margin;
    let y = workArea.y + workArea.height - this.currentHeight - margin;

    if (corner === 'bottom-left') {
      x = workArea.x + margin;
      y = workArea.y + workArea.height - this.currentHeight - margin;
    } else if (corner === 'top-right') {
      x = workArea.x + workArea.width - this.currentWidth - margin;
      y = workArea.y + margin;
    } else if (corner === 'top-left') {
      x = workArea.x + margin;
      y = workArea.y + margin;
    }

    this.win.setBounds({
      x: Math.round(x),
      y: Math.round(y),
      width: this.currentWidth,
      height: this.currentHeight,
    });
  }

  showToast(payload) {
    if (!this.win || this.win.isDestroyed()) {
      this.create();
    }
    if (!this.ready) {
      this.pendingPayload = payload;
      return;
    }
    this.positionWindow();
    this.win.webContents.send('toast:data', payload);
    this.win.showInactive();
  }

  updateMuteState(muted) {
    if (this.win && !this.win.isDestroyed() && this.ready && this.win.isVisible()) {
      this.win.webContents.send('toast:data', { type: 'muteSync', muted });
    }
  }

  hide() {
    if (this.win && !this.win.isDestroyed() && this.win.isVisible()) {
      this.win.hide();
    }
  }

  destroy() {
    if (this.win && !this.win.isDestroyed()) {
      this.win.destroy();
      this.win = null;
    }
  }
}

module.exports = { ToastWindowService };
