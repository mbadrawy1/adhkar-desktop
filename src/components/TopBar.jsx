import React, { useEffect, useState } from 'react';
import { Sun, Moon, Volume2, VolumeX, Sparkles, Clock } from 'lucide-react';
import { formatCountdown } from '../utils/arabic';

export default function TopBar({
  prayerSchedule,
  theme,
  muted,
  onToggleTheme,
  onToggleMute,
  onShowDhikrNow,
  onGoToPrayer,
}) {
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const nextPrayer = prayerSchedule?.nextPrayer;
  const remainingMs = nextPrayer ? Math.max(0, nextPrayer.timestamp - nowMs) : 0;

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200/70 bg-white/80 px-6 py-3.5 backdrop-blur-md dark:border-emerald-900/60 dark:bg-[#101C18]/80">
      {/* Hijri & Gregorian Date */}
      <div className="flex flex-col">
        <span className="text-sm font-bold text-emerald-900 dark:text-emerald-100">
          {prayerSchedule?.hijriDate || 'أذكار المسلم'}
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {prayerSchedule?.cityName ? `${prayerSchedule.cityName} • ` : ''}
          {prayerSchedule?.gregorianDate || ''}
        </span>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap items-center gap-2">
        {nextPrayer && (
          <button
            type="button"
            onClick={onGoToPrayer}
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200 dark:hover:bg-emerald-900/70"
            title="عرض مواقيت الصلاة"
          >
            <Clock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>
              {nextPrayer.nameAr}: {nextPrayer.formatted}
            </span>
            <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold text-emerald-700 shadow-sm dark:bg-[#0B1412] dark:text-emerald-300">
              {formatCountdown(remainingMs)}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onShowDhikrNow}
          className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 dark:bg-emerald-500 dark:text-[#072119] dark:hover:bg-emerald-400"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>إظهار ذكر الآن</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          title={muted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
          className={`rounded-xl border p-2 transition ${
            muted
              ? 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-400'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-emerald-900 dark:bg-[#14231F] dark:text-slate-300 dark:hover:bg-emerald-900/40'
          }`}
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
          className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 dark:border-emerald-900 dark:bg-[#14231F] dark:text-gold-300 dark:hover:bg-emerald-900/40"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
