const fs = require('fs');
const path = require('path');
const adhan = require('adhan');

const PRAYER_NAMES_AR = {
  fajr: 'الفجر',
  sunrise: 'الشروق',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

const METHOD_FACTORIES = {
  Egyptian: () => adhan.CalculationMethod.Egyptian(),
  UmmAlQura: () => adhan.CalculationMethod.UmmAlQura(),
  MuslimWorldLeague: () => adhan.CalculationMethod.MuslimWorldLeague(),
  Dubai: () => adhan.CalculationMethod.Dubai(),
  Qatar: () => adhan.CalculationMethod.Qatar(),
  Kuwait: () => adhan.CalculationMethod.Kuwait(),
  Turkey: () => adhan.CalculationMethod.Turkey(),
  Karachi: () => adhan.CalculationMethod.Karachi(),
  NorthAmerica: () => adhan.CalculationMethod.NorthAmerica(),
  MoonsightingCommittee: () => adhan.CalculationMethod.MoonsightingCommittee(),
};

function getCalculationParams(methodKey, madhabKey) {
  const factory = METHOD_FACTORIES[methodKey] || METHOD_FACTORIES.Egyptian;
  const params = factory();
  params.madhab = madhabKey === 'Hanafi' ? adhan.Madhab.Hanafi : adhan.Madhab.Shafi;
  return params;
}

function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatTimeAr(date) {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}

function formatHijriDate(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('ar-EG-u-ca-islamic', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    try {
      return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(date);
    } catch {
      return '';
    }
  }
}

function formatGregorianDate(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toDateString();
  }
}

class PrayerService {
  constructor({ store, toastService, audioService, scheduler, citiesPath = null }) {
    this.store = store;
    this.toastService = toastService;
    this.audioService = audioService;
    this.scheduler = scheduler;
    this.citiesPath = citiesPath || path.join(__dirname, '../../src/data/cities.json');
    this.cities = this.loadCities();
    this.firedEvents = new Set();
    this.tickHandle = null;
  }

  loadCities() {
    try {
      const raw = fs.readFileSync(this.citiesPath, 'utf8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      console.error('Failed to load cities.json:', err);
      return [
        { id: 'cairo', nameAr: 'القاهرة', countryAr: 'مصر', lat: 30.0444, lng: 31.2357, method: 'Egyptian' },
      ];
    }
  }

  getCities() {
    return this.cities;
  }

  resolveLocation(prayerSettings) {
    if (prayerSettings && prayerSettings.useManualCoords) {
      return {
        cityName: 'إحداثيات مخصصة',
        latitude: Number(prayerSettings.latitude) || 30.0444,
        longitude: Number(prayerSettings.longitude) || 31.2357,
      };
    }
    const cityId = (prayerSettings && prayerSettings.cityId) || 'cairo';
    const city = this.cities.find((c) => c.id === cityId) || this.cities[0];
    return {
      cityName: city ? `${city.nameAr}، ${city.countryAr}` : 'القاهرة، مصر',
      latitude: city ? city.lat : 30.0444,
      longitude: city ? city.lng : 31.2357,
    };
  }

  getPrayerSchedule(now = new Date()) {
    const settings = this.store.get('settings');
    const prayerSettings = settings.prayer || {};
    const { cityName, latitude, longitude } = this.resolveLocation(prayerSettings);
    const coords = new adhan.Coordinates(latitude, longitude);
    const params = getCalculationParams(prayerSettings.method, prayerSettings.madhab);

    const todayTimes = new adhan.PrayerTimes(coords, now, params);
    const orderedKeys = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
    const prayers = orderedKeys.map((key) => {
      const timeDate = todayTimes[key];
      return {
        key,
        nameAr: PRAYER_NAMES_AR[key],
        iso: timeDate.toISOString(),
        timestamp: timeDate.getTime(),
        formatted: formatTimeAr(timeDate),
        passed: timeDate.getTime() <= now.getTime(),
      };
    });

    // Determine next obligatory or sunrise time
    let nextPrayer = prayers.find((p) => p.timestamp > now.getTime());
    if (!nextPrayer) {
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowTimes = new adhan.PrayerTimes(coords, tomorrow, params);
      nextPrayer = {
        key: 'fajr',
        nameAr: PRAYER_NAMES_AR.fajr,
        iso: tomorrowTimes.fajr.toISOString(),
        timestamp: tomorrowTimes.fajr.getTime(),
        formatted: formatTimeAr(tomorrowTimes.fajr),
        isTomorrow: true,
      };
    }

    return {
      cityName,
      latitude,
      longitude,
      method: prayerSettings.method || 'Egyptian',
      madhab: prayerSettings.madhab || 'Shafi',
      hijriDate: formatHijriDate(now),
      gregorianDate: formatGregorianDate(now),
      prayers,
      nextPrayer,
    };
  }

  start() {
    if (this.tickHandle) clearInterval(this.tickHandle);
    this.tickHandle = setInterval(() => {
      this.checkAlerts();
    }, 15 * 1000);
  }

  stop() {
    if (this.tickHandle) {
      clearInterval(this.tickHandle);
      this.tickHandle = null;
    }
  }

  triggerPrayerAlert(prayerKey, isPreReminder = false, minutesLeft = 0) {
    const settings = this.store.get('settings');
    const prayerSettings = settings.prayer || {};
    const audioSettings = settings.audio || {};
    const notif = settings.notifications || {};
    const prayerNameAr = PRAYER_NAMES_AR[prayerKey] || 'الصلاة';

    const title = isPreReminder
      ? `اقترب موعد صلاة ${prayerNameAr}`
      : `حان الآن موعد أذان ${prayerNameAr}`;
    const body = isPreReminder
      ? `متبقي ${minutesLeft} دقائق على أذان ${prayerNameAr} — استعد للصلاة.`
      : `حيَّ على الصلاة، حيَّ على الفلاح — حان وقت صلاة ${prayerNameAr}.`;

    const payload = {
      kind: 'prayer',
      prayerKey,
      prayerNameAr,
      isPreReminder,
      minutesLeft,
      title,
      body,
      durationSeconds: Math.max(12, Number(notif.durationSeconds) || 12),
      opacity: Number(notif.opacity) || 0.96,
      muted: Boolean(audioSettings.muted),
      theme: settings.theme || 'light',
    };

    if (this.scheduler) this.scheduler.setLastPayload(payload);
    this.toastService.showToast(payload);
    this.audioService.playPrayerAudio(prayerNameAr, isPreReminder, minutesLeft, prayerSettings, audioSettings);
  }

  triggerSmartAdhkarReminder(kind) {
    const settings = this.store.get('settings');
    const audioSettings = settings.audio || {};
    const notif = settings.notifications || {};
    const isMorning = kind === 'morning';

    const title = isMorning ? 'تذكير أذكار الصباح' : 'تذكير أذكار المساء';
    const body = isMorning
      ? 'ابدأ يومك بحفظ الله وذكره — حان وقت قراءة أذكار الصباح.'
      : 'اختم يومك بحفظ الله وطمأنينة القلب — حان وقت قراءة أذكار المساء.';
    const actionLabel = isMorning ? 'فتح أذكار الصباح' : 'فتح أذكار المساء';

    const payload = {
      kind: 'reminder',
      title,
      body,
      actionCategory: isMorning ? 'morning' : 'evening',
      actionLabel,
      durationSeconds: Math.max(15, Number(notif.durationSeconds) || 15),
      opacity: Number(notif.opacity) || 0.96,
      muted: Boolean(audioSettings.muted),
      theme: settings.theme || 'light',
    };

    if (this.scheduler) this.scheduler.setLastPayload(payload);
    this.toastService.showToast(payload);
    this.audioService.playDhikrAudio(body, audioSettings);
  }

  checkAlerts(now = new Date()) {
    const settings = this.store.get('settings');
    const prayerSettings = settings.prayer || {};
    const enabledMap = prayerSettings.enabledPrayers || {};
    const schedule = this.getPrayerSchedule(now);
    const todayKey = getLocalDateKey(now);
    const nowMs = now.getTime();

    const alertableKeys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    for (const prayer of schedule.prayers) {
      if (!alertableKeys.includes(prayer.key)) continue;
      if (!enabledMap[prayer.key]) continue;

      // Exact prayer time window: within [0, 59s] after prayer timestamp
      const diffFromExact = nowMs - prayer.timestamp;
      if (diffFromExact >= 0 && diffFromExact < 60 * 1000) {
        const eventId = `${todayKey}:${prayer.key}:exact`;
        if (!this.firedEvents.has(eventId)) {
          this.firedEvents.add(eventId);
          this.triggerPrayerAlert(prayer.key, false, 0);
        }
      }

      // Pre-prayer reminder window
      if (prayerSettings.prePrayerEnabled) {
        const preMins = Number(prayerSettings.prePrayerMinutes) || 10;
        const preTimestamp = prayer.timestamp - preMins * 60 * 1000;
        const diffFromPre = nowMs - preTimestamp;
        if (diffFromPre >= 0 && diffFromPre < 60 * 1000) {
          const eventId = `${todayKey}:${prayer.key}:pre:${preMins}`;
          if (!this.firedEvents.has(eventId)) {
            this.firedEvents.add(eventId);
            this.triggerPrayerAlert(prayer.key, true, preMins);
          }
        }
      }
    }

    // Smart Adhkar reminders after Fajr & Asr
    const fajr = schedule.prayers.find((p) => p.key === 'fajr');
    if (fajr && prayerSettings.smartMorningEnabled) {
      const delay = Math.max(1, Number(prayerSettings.smartMorningDelayMinutes) || 15);
      const targetMs = fajr.timestamp + delay * 60 * 1000;
      const diff = nowMs - targetMs;
      if (diff >= 0 && diff < 60 * 1000) {
        const eventId = `${todayKey}:smart:morning:${delay}`;
        if (!this.firedEvents.has(eventId)) {
          this.firedEvents.add(eventId);
          this.triggerSmartAdhkarReminder('morning');
        }
      }
    }

    const asr = schedule.prayers.find((p) => p.key === 'asr');
    if (asr && prayerSettings.smartEveningEnabled) {
      const delay = Math.max(1, Number(prayerSettings.smartEveningDelayMinutes) || 15);
      const targetMs = asr.timestamp + delay * 60 * 1000;
      const diff = nowMs - targetMs;
      if (diff >= 0 && diff < 60 * 1000) {
        const eventId = `${todayKey}:smart:evening:${delay}`;
        if (!this.firedEvents.has(eventId)) {
          this.firedEvents.add(eventId);
          this.triggerSmartAdhkarReminder('evening');
        }
      }
    }

    // Prune older days' keys occasionally
    if (this.firedEvents.size > 100) {
      for (const id of this.firedEvents) {
        if (!id.startsWith(todayKey)) {
          this.firedEvents.delete(id);
        }
      }
    }
  }
}

module.exports = {
  PrayerService,
  PRAYER_NAMES_AR,
  formatHijriDate,
  formatGregorianDate,
};
