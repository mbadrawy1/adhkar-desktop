function parseHHMM(str, fallbackMinutes) {
  if (typeof str !== 'string' || !str.includes(':')) return fallbackMinutes;
  const [hStr, mStr] = str.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return fallbackMinutes;
  return ((h % 24) + 24) % 24 * 60 + ((m % 60) + 60) % 60;
}

function isInQuietHours(now, notifSettings) {
  if (!notifSettings || !notifSettings.quietHoursEnabled) return false;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const startMin = parseHHMM(notifSettings.quietStart, 23 * 60);
  const endMin = parseHHMM(notifSettings.quietEnd, 6 * 60);

  if (startMin === endMin) return false;
  if (startMin < endMin) {
    return currentMinutes >= startMin && currentMinutes < endMin;
  }
  // Overnight window, e.g. 23:00 -> 06:00
  return currentMinutes >= startMin || currentMinutes < endMin;
}

class DhikrScheduler {
  constructor({ store, repo, toastService, audioService, onStateChanged, onMidnightReset }) {
    this.store = store;
    this.repo = repo;
    this.toastService = toastService;
    this.audioService = audioService;
    this.onStateChanged = onStateChanged;
    this.onMidnightReset = onMidnightReset;

    this.intervalHandle = null;
    this.pauseTimeoutHandle = null;
    this.midnightCheckHandle = null;
    this.resumeTimeoutHandle = null;
    this.nextRunAt = null;
    this.currentIntervalMs = null;
    this.lastShownId = null;
    this.lastShownPayload = null;
  }

  getIntervalMs() {
    const settings = this.store.get('settings');
    const notif = (settings && settings.notifications) || {};
    const mins = Math.max(1, Math.min(1440, Number(notif.intervalMinutes) || 15));
    return mins * 60 * 1000;
  }

  start() {
    this.reschedule(true);
    this.schedulePauseExpiration();
    this.startMidnightWatcher();
  }

  stop() {
    if (this.intervalHandle) {
      clearInterval(this.intervalHandle);
      this.intervalHandle = null;
    }
    if (this.pauseTimeoutHandle) {
      clearTimeout(this.pauseTimeoutHandle);
      this.pauseTimeoutHandle = null;
    }
    if (this.midnightCheckHandle) {
      clearInterval(this.midnightCheckHandle);
      this.midnightCheckHandle = null;
    }
    if (this.resumeTimeoutHandle) {
      clearTimeout(this.resumeTimeoutHandle);
      this.resumeTimeoutHandle = null;
    }
  }

  startMidnightWatcher() {
    if (this.midnightCheckHandle) clearInterval(this.midnightCheckHandle);
    this.midnightCheckHandle = setInterval(() => {
      const rolledOver = this.store.ensureDailyRollover();
      if (rolledOver && this.onMidnightReset) {
        this.onMidnightReset();
      }
    }, 30 * 1000);
  }

  reschedule(forceReset = false) {
    const settings = this.store.get('settings');
    const notif = (settings && settings.notifications) || {};
    if (!notif.enabled) {
      if (this.intervalHandle) {
        clearInterval(this.intervalHandle);
        this.intervalHandle = null;
      }
      this.nextRunAt = null;
      this.currentIntervalMs = null;
      return;
    }

    const intervalMs = this.getIntervalMs();
    if (forceReset || !this.nextRunAt || this.currentIntervalMs !== intervalMs) {
      this.currentIntervalMs = intervalMs;
      this.nextRunAt = Date.now() + intervalMs;
    }

    if (!this.intervalHandle) {
      this.intervalHandle = setInterval(() => {
        this.checkDue();
      }, 10 * 1000);
    }
  }

  checkDue() {
    const settings = this.store.get('settings');
    const notif = (settings && settings.notifications) || {};
    if (!notif.enabled) return;
    if (this.isPaused()) return;
    if (!this.nextRunAt) {
      this.nextRunAt = Date.now() + this.getIntervalMs();
      return;
    }
    if (Date.now() < this.nextRunAt) return;

    this.nextRunAt = Date.now() + this.getIntervalMs();
    if (isInQuietHours(new Date(), notif)) return;
    this.triggerDhikrNow(false);
  }

  onSystemResume() {
    if (this.resumeTimeoutHandle) {
      clearTimeout(this.resumeTimeoutHandle);
      this.resumeTimeoutHandle = null;
    }
    this.resumeTimeoutHandle = setTimeout(() => {
      this.resumeTimeoutHandle = null;
      this.checkDue();
    }, 3000);
  }

  isPaused() {
    const sched = this.store.get('schedulerState') || {};
    if (sched.pausedUntil === 'indefinite') return true;
    if (typeof sched.pausedUntil === 'number') {
      if (Date.now() < sched.pausedUntil) return true;
      // Pause expired
      this.store.set('schedulerState', {
        ...sched,
        pausedUntil: null,
      });
      if (this.onStateChanged) this.onStateChanged();
    }
    return false;
  }

  schedulePauseExpiration() {
    if (this.pauseTimeoutHandle) {
      clearTimeout(this.pauseTimeoutHandle);
      this.pauseTimeoutHandle = null;
    }
    const sched = this.store.get('schedulerState') || {};
    if (typeof sched.pausedUntil === 'number') {
      const remaining = sched.pausedUntil - Date.now();
      if (remaining > 0) {
        this.pauseTimeoutHandle = setTimeout(() => {
          this.resume();
        }, Math.min(remaining, 2147483647));
      } else {
        this.resume();
      }
    }
  }

  pauseFor(duration) {
    const sched = this.store.get('schedulerState') || {};
    const pausedUntil =
      duration === 'indefinite'
        ? 'indefinite'
        : Date.now() + Math.max(1, Number(duration)) * 60 * 1000;
    this.store.set('schedulerState', {
      ...sched,
      pausedUntil,
    });
    this.schedulePauseExpiration();
    if (this.onStateChanged) this.onStateChanged();
  }

  resume() {
    if (this.pauseTimeoutHandle) {
      clearTimeout(this.pauseTimeoutHandle);
      this.pauseTimeoutHandle = null;
    }
    const sched = this.store.get('schedulerState') || {};
    if (sched.pausedUntil !== null) {
      this.store.set('schedulerState', {
        ...sched,
        pausedUntil: null,
      });
      if (this.onStateChanged) this.onStateChanged();
    }
    const settings = this.store.get('settings');
    if (settings && settings.notifications && settings.notifications.enabled) {
      if (!this.nextRunAt || this.nextRunAt < Date.now()) {
        this.nextRunAt = Date.now() + this.getIntervalMs();
      }
    }
  }

  getNextDhikr(order = 'random', allowFallback = false) {
    let pool = this.repo.getEnabledPopupAdhkar();
    if (pool.length === 0 && allowFallback) {
      pool = this.repo.getAllAdhkar();
    }
    if (pool.length === 0) return null;

    if (order === 'sequential') {
      const sched = this.store.get('schedulerState') || {};
      const idx = (Number(sched.sequentialIndex) || 0) % pool.length;
      const chosen = pool[idx];
      this.store.set('schedulerState', {
        ...sched,
        sequentialIndex: (idx + 1) % pool.length,
      });
      this.lastShownId = chosen.id;
      return chosen;
    }

    // Random, avoiding immediate repeat when pool size > 1
    let candidates = pool;
    if (pool.length > 1 && this.lastShownId) {
      candidates = pool.filter((item) => item.id !== this.lastShownId);
    }
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    this.lastShownId = chosen.id;
    return chosen;
  }

  tick() {
    const settings = this.store.get('settings');
    if (!settings.notifications.enabled) return;
    if (this.isPaused()) return;
    if (isInQuietHours(new Date(), settings.notifications)) return;
    this.triggerDhikrNow(false);
  }

  triggerDhikrNow(manual = false) {
    const settings = this.store.get('settings');
    const notif = settings.notifications || {};
    const audio = settings.audio || {};
    if (manual && notif.enabled) {
      this.nextRunAt = Date.now() + this.getIntervalMs();
    }
    const dhikr = this.getNextDhikr(notif.order || 'random', manual);
    if (!dhikr) return null;

    const payload = {
      kind: 'dhikr',
      dhikr,
      durationSeconds: Number(notif.durationSeconds) || 12,
      opacity: Number(notif.opacity) || 0.96,
      muted: Boolean(audio.muted),
      theme: settings.theme || 'light',
    };
    this.lastShownPayload = payload;
    try {
      this.toastService.showToast(payload);
    } catch (err) {
      console.error('Failed to show toast notification:', err);
    }
    try {
      this.audioService.playDhikrAudio(dhikr.text, audio);
    } catch (err) {
      console.error('Failed to play dhikr audio:', err);
    }
    return dhikr;
  }

  replayLast() {
    if (!this.lastShownPayload) return;
    const settings = this.store.get('settings');
    if (this.lastShownPayload.kind === 'dhikr' && this.lastShownPayload.dhikr) {
      this.audioService.playDhikrAudio(this.lastShownPayload.dhikr.text, {
        ...settings.audio,
        muted: false,
      });
    } else if (this.lastShownPayload.kind === 'prayer') {
      this.audioService.playPrayerAudio(
        this.lastShownPayload.prayerNameAr || 'الصلاة',
        Boolean(this.lastShownPayload.isPreReminder),
        this.lastShownPayload.minutesLeft || 0,
        settings.prayer,
        { ...settings.audio, muted: false }
      );
    } else if (this.lastShownPayload.kind === 'reminder') {
      this.audioService.playDhikrAudio(this.lastShownPayload.body, {
        ...settings.audio,
        muted: false,
      });
    }
  }

  setLastPayload(payload) {
    this.lastShownPayload = payload;
  }
}

module.exports = {
  DhikrScheduler,
  isInQuietHours,
};
