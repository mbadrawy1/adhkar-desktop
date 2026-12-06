const path = require('path');
const { Tray, Menu, nativeImage } = require('electron');

class TrayService {
  constructor({ store, scheduler, onOpenApp, onShowDhikrNow, onToggleMute, onQuit }) {
    this.store = store;
    this.scheduler = scheduler;
    this.onOpenApp = onOpenApp;
    this.onShowDhikrNow = onShowDhikrNow;
    this.onToggleMute = onToggleMute;
    this.onQuit = onQuit;
    this.tray = null;
  }

  create() {
    if (this.tray) return this.tray;
    const iconPath = path.join(__dirname, '../../assets/tray-icon.png');
    const img = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
    this.tray = new Tray(img);
    this.tray.setToolTip('أذكار — Adhkar Desktop');

    this.tray.on('click', () => {
      if (this.onOpenApp) this.onOpenApp();
    });

    this.rebuildMenu();
    return this.tray;
  }

  rebuildMenu() {
    if (!this.tray) return;
    const settings = this.store.get('settings');
    const isMuted = Boolean(settings && settings.audio && settings.audio.muted);
    const isPaused = this.scheduler ? this.scheduler.isPaused() : false;

    const template = [
      {
        label: 'فتح التطبيق',
        click: () => {
          if (this.onOpenApp) this.onOpenApp();
        },
      },
      {
        label: 'إظهار ذكر الآن',
        click: () => {
          if (this.onShowDhikrNow) this.onShowDhikrNow();
        },
      },
      { type: 'separator' },
    ];

    if (isPaused) {
      template.push({
        label: 'استئناف الإشعارات',
        click: () => {
          if (this.scheduler) this.scheduler.resume();
        },
      });
    }

    template.push({
      label: 'إيقاف مؤقت',
      submenu: [
        {
          label: '30 دقيقة',
          click: () => this.scheduler && this.scheduler.pauseFor(30),
        },
        {
          label: 'ساعة واحدة',
          click: () => this.scheduler && this.scheduler.pauseFor(60),
        },
        {
          label: 'ساعتان',
          click: () => this.scheduler && this.scheduler.pauseFor(120),
        },
        { type: 'separator' },
        {
          label: 'حتى الاستئناف اليدوي',
          click: () => this.scheduler && this.scheduler.pauseFor('indefinite'),
        },
      ],
    });

    template.push(
      {
        label: 'كتم الصوت',
        type: 'checkbox',
        checked: isMuted,
        click: () => {
          if (this.onToggleMute) this.onToggleMute();
        },
      },
      { type: 'separator' },
      {
        label: 'خروج',
        click: () => {
          if (this.onQuit) this.onQuit();
        },
      }
    );

    const menu = Menu.buildFromTemplate(template);
    this.tray.setContextMenu(menu);
  }

  destroy() {
    if (this.tray) {
      this.tray.destroy();
      this.tray = null;
    }
  }
}

module.exports = { TrayService };
