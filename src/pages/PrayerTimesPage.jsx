import React, { useEffect, useState } from 'react';
import { Bell, BellOff, MapPin, Volume2, Sparkles, Clock, FolderOpen } from 'lucide-react';
import { CALCULATION_METHODS, OBLIGATORY_PRAYERS } from '../utils/categories';
import { formatCountdown } from '../utils/arabic';

export default function PrayerTimesPage({
  prayerSchedule,
  cities,
  prayerSettings,
  onUpdatePrayerSettings,
  onSelectAdhanFile,
  onTestPrayerAlert,
}) {
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!prayerSchedule || !prayerSettings) return null;

  const nextPrayer = prayerSchedule.nextPrayer;
  const remainingMs = nextPrayer ? Math.max(0, nextPrayer.timestamp - nowMs) : 0;
  const enabledMap = prayerSettings.enabledPrayers || {};

  const handleCityChange = (cityId) => {
    const city = cities.find((c) => c.id === cityId);
    if (!city) return;
    onUpdatePrayerSettings({
      cityId: city.id,
      useManualCoords: false,
      latitude: city.lat,
      longitude: city.lng,
      method: city.method || prayerSettings.method,
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Hero Next Prayer Countdown */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-l from-emerald-700 via-emerald-800 to-emerald-950 p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-200">
              <MapPin className="h-4 w-4 text-gold-300" />
              <span>{prayerSchedule.cityName}</span>
              <span>•</span>
              <span>{prayerSchedule.hijriDate}</span>
            </div>
            <h2 className="mt-2 text-2xl font-bold">
              {nextPrayer ? `الصلاة القادمة: ${nextPrayer.nameAr}` : 'مواقيت الصلاة'}
            </h2>
            {nextPrayer && (
              <p className="mt-1 text-sm text-emerald-100">
                الموعد: {nextPrayer.formatted} {nextPrayer.isTomorrow ? '(غداً)' : ''}
              </p>
            )}
          </div>

          <div className="rounded-2xl bg-white/10 px-6 py-4 text-center backdrop-blur-sm">
            <div className="text-xs text-emerald-200">الوقت المتبقي</div>
            <div className="mt-1 font-mono text-3xl font-bold tracking-wider text-gold-300">
              {formatCountdown(remainingMs)}
            </div>
          </div>
        </div>
      </div>

      {/* 6 Prayer Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {prayerSchedule.prayers.map((p) => {
          const isNext = nextPrayer?.key === p.key && !nextPrayer?.isTomorrow;
          const isAlertable = p.key !== 'sunrise';
          const enabled = Boolean(enabledMap[p.key]);

          return (
            <div
              key={p.key}
              className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                isNext
                  ? 'border-gold-400 bg-gold-50/70 shadow-md dark:border-gold-500/60 dark:bg-gold-700/20'
                  : 'border-emerald-200/70 bg-white dark:border-emerald-900/60 dark:bg-[#13221E]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-emerald-900 dark:text-emerald-100">
                  {p.nameAr}
                </span>
                {isAlertable && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePrayerSettings({
                        enabledPrayers: {
                          ...enabledMap,
                          [p.key]: !enabled,
                        },
                      })
                    }
                    title={enabled ? 'تعطيل تنبيه هذه الصلاة' : 'تفعيل تنبيه هذه الصلاة'}
                    className={`rounded-lg p-1.5 transition ${
                      enabled
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/70 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-400 dark:bg-emerald-950 dark:text-slate-500'
                    }`}
                  >
                    {enabled ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
                  </button>
                )}
              </div>

              <div className="mt-3 text-lg font-bold text-[#14201C] dark:text-white">
                {p.formatted}
              </div>

              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {isNext ? 'الصلاة القادمة' : p.passed ? 'انقضى وقتها' : 'لاحقاً اليوم'}
              </div>
            </div>
          );
        })}
      </div>

      {/* Notifications & Smart Reminders + Location */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Prayer Notifications & Audio */}
        <div className="space-y-4 rounded-2xl border border-emerald-200/70 bg-white p-5 shadow-sm dark:border-emerald-900/60 dark:bg-[#13221E]">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-emerald-900 dark:text-emerald-100">
              <Volume2 className="h-4 w-4 text-emerald-600" />
              <span>تنبيهات الصلاة والأذكار الذكية</span>
            </h3>
            <button
              type="button"
              onClick={() => onTestPrayerAlert(nextPrayer?.key && nextPrayer.key !== 'sunrise' ? nextPrayer.key : 'dhuhr')}
              className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
            >
              تجربة تنبيه الصلاة
            </button>
          </div>

          {/* Pre-prayer reminder */}
          <div className="rounded-xl bg-[#F7F5F0] p-3.5 dark:bg-[#0D1815]">
            <label className="flex cursor-pointer items-center justify-between">
              <span className="text-sm font-semibold">تذكير قبل موعد الصلاة</span>
              <input
                type="checkbox"
                checked={Boolean(prayerSettings.prePrayerEnabled)}
                onChange={(e) =>
                  onUpdatePrayerSettings({ prePrayerEnabled: e.target.checked })
                }
                className="h-4 w-4 rounded border-emerald-300 text-emerald-600"
              />
            </label>
            {prayerSettings.prePrayerEnabled && (
              <div className="mt-3 flex items-center gap-2">
                <span className="text-xs text-slate-600 dark:text-slate-400">قبل الأذان بـ:</span>
                {[5, 10, 15].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onUpdatePrayerSettings({ prePrayerMinutes: mins })}
                    className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                      prayerSettings.prePrayerMinutes === mins
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white text-slate-700 dark:bg-[#13221E] dark:text-slate-300'
                    }`}
                  >
                    {mins} دقائق
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sound mode at prayer time */}
          <div className="space-y-2 rounded-xl bg-[#F7F5F0] p-3.5 dark:bg-[#0D1815]">
            <label className="block text-sm font-semibold">صوت التنبيه عند دخول وقت الصلاة</label>
            <select
              value={prayerSettings.soundMode || 'tts'}
              onChange={(e) => onUpdatePrayerSettings({ soundMode: e.target.value })}
              className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold dark:border-emerald-900 dark:bg-[#13221E]"
            >
              <option value="tts">نطق صوتي ("حان الآن موعد أذان ...")</option>
              <option value="chime">نغمة تنبيه هادئة مدمجة</option>
              <option value="custom">ملف أذان محلي (MP3 / WAV)</option>
              <option value="silent">تنبيه مرئي صامت</option>
            </select>

            {prayerSettings.soundMode === 'custom' && (
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={onSelectAdhanFile}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#13221E] dark:text-emerald-300"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  <span>اختيار ملف الأذان</span>
                </button>
                <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {prayerSettings.customAdhanPath || 'لم يتم اختيار ملف بعد'}
                </span>
              </div>
            )}
          </div>

          {/* Smart Adhkar Reminders */}
          <div className="space-y-2.5 rounded-xl bg-[#F7F5F0] p-3.5 dark:bg-[#0D1815]">
            <div className="flex items-center gap-1.5 text-sm font-bold text-emerald-800 dark:text-emerald-300">
              <Sparkles className="h-4 w-4 text-gold-500" />
              <span>تذكير الأذكار الذكي</span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={Boolean(prayerSettings.smartMorningEnabled)}
                  onChange={(e) =>
                    onUpdatePrayerSettings({ smartMorningEnabled: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-emerald-300 text-emerald-600"
                />
                <span>تذكير بأذكار الصباح بعد الفجر بـ</span>
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={prayerSettings.smartMorningDelayMinutes ?? 15}
                  onChange={(e) =>
                    onUpdatePrayerSettings({
                      smartMorningDelayMinutes: Math.max(1, Number(e.target.value) || 15),
                    })
                  }
                  className="w-16 rounded-lg border border-emerald-200 bg-white px-2 py-1 text-center text-xs font-bold dark:border-emerald-900 dark:bg-[#13221E]"
                />
                <span className="text-xs text-slate-500">دقيقة</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={Boolean(prayerSettings.smartEveningEnabled)}
                  onChange={(e) =>
                    onUpdatePrayerSettings({ smartEveningEnabled: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-emerald-300 text-emerald-600"
                />
                <span>تذكير بأذكار المساء بعد العصر بـ</span>
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={prayerSettings.smartEveningDelayMinutes ?? 15}
                  onChange={(e) =>
                    onUpdatePrayerSettings({
                      smartEveningDelayMinutes: Math.max(1, Number(e.target.value) || 15),
                    })
                  }
                  className="w-16 rounded-lg border border-emerald-200 bg-white px-2 py-1 text-center text-xs font-bold dark:border-emerald-900 dark:bg-[#13221E]"
                />
                <span className="text-xs text-slate-500">دقيقة</span>
              </div>
            </div>
          </div>
        </div>

        {/* Location & Calculation Settings */}
        <div className="space-y-4 rounded-2xl border border-emerald-200/70 bg-white p-5 shadow-sm dark:border-emerald-900/60 dark:bg-[#13221E]">
          <h3 className="flex items-center gap-2 text-base font-bold text-emerald-900 dark:text-emerald-100">
            <Clock className="h-4 w-4 text-emerald-600" />
            <span>الموقع وطريقة الحساب (بدون إنترنت)</span>
          </h3>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-600 dark:text-slate-300">
              اختر المدينة
            </label>
            <select
              value={prayerSettings.cityId || 'cairo'}
              disabled={Boolean(prayerSettings.useManualCoords)}
              onChange={(e) => handleCityChange(e.target.value)}
              className="w-full rounded-xl border border-emerald-200 bg-[#F7F5F0] px-3 py-2 text-xs font-semibold disabled:opacity-50 dark:border-emerald-900 dark:bg-[#0D1815]"
            >
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nameAr} — {c.countryAr}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl bg-[#F7F5F0] p-3.5 dark:bg-[#0D1815]">
            <label className="flex cursor-pointer items-center justify-between text-xs font-bold">
              <span>إدخال الإحداثيات يدوياً (خط العرض والطول)</span>
              <input
                type="checkbox"
                checked={Boolean(prayerSettings.useManualCoords)}
                onChange={(e) =>
                  onUpdatePrayerSettings({ useManualCoords: e.target.checked })
                }
                className="h-4 w-4 rounded border-emerald-300 text-emerald-600"
              />
            </label>

            {prayerSettings.useManualCoords && (
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] text-slate-500">خط العرض (Latitude)</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={prayerSettings.latitude ?? 30.0444}
                    onChange={(e) =>
                      onUpdatePrayerSettings({ latitude: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-emerald-900 dark:bg-[#13221E]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-slate-500">خط الطول (Longitude)</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={prayerSettings.longitude ?? 31.2357}
                    onChange={(e) =>
                      onUpdatePrayerSettings({ longitude: Number(e.target.value) })
                    }
                    className="w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-emerald-900 dark:bg-[#13221E]"
                  />
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-600 dark:text-slate-300">
              طريقة الحساب
            </label>
            <select
              value={prayerSettings.method || 'Egyptian'}
              onChange={(e) => onUpdatePrayerSettings({ method: e.target.value })}
              className="w-full rounded-xl border border-emerald-200 bg-[#F7F5F0] px-3 py-2 text-xs font-semibold dark:border-emerald-900 dark:bg-[#0D1815]"
            >
              {CALCULATION_METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-600 dark:text-slate-300">
              المذهب الفقهي (حساب صلاة العصر)
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'Shafi', label: 'الجمهور (الشافعي والمالكي والحنبلي)' },
                { id: 'Hanafi', label: 'المذهب الحنفي' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdatePrayerSettings({ madhab: m.id })}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    (prayerSettings.madhab || 'Shafi') === m.id
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-emerald-200 bg-[#F7F5F0] text-slate-700 dark:border-emerald-900 dark:bg-[#0D1815] dark:text-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
            يتم حساب جميع المواقيت محلياً على جهازك باستخدام مكتبة Adhan دون أي اتصال بالإنترنت.
          </div>
        </div>
      </div>
    </div>
  );
}
