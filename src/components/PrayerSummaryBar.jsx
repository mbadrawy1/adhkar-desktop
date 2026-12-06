import React, { useEffect, useState } from 'react';
import { Compass, ChevronLeft } from 'lucide-react';
import { formatCountdown } from '../utils/arabic';

export default function PrayerSummaryBar({ prayerSchedule, onOpenPrayerPage }) {
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!prayerSchedule || !prayerSchedule.prayers) return null;

  const nextKey = prayerSchedule.nextPrayer?.key;
  const remainingMs = prayerSchedule.nextPrayer
    ? Math.max(0, prayerSchedule.nextPrayer.timestamp - nowMs)
    : 0;

  return (
    <div className="mb-5 rounded-2xl border border-emerald-200/70 bg-gradient-to-l from-emerald-700 to-emerald-900 p-4 text-white shadow-md dark:border-emerald-800/70">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-gold-300" />
          <span className="text-sm font-bold">
            مواقيت الصلاة — {prayerSchedule.cityName}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {prayerSchedule.nextPrayer && (
            <span className="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold">
              الصلاة القادمة: <strong className="text-gold-200">{prayerSchedule.nextPrayer.nameAr}</strong> بعد{' '}
              <span className="font-mono font-bold text-gold-200">{formatCountdown(remainingMs)}</span>
            </span>
          )}
          <button
            type="button"
            onClick={onOpenPrayerPage}
            className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold transition hover:bg-white/25"
          >
            <span>التفاصيل</span>
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {prayerSchedule.prayers.map((p) => {
          const isNext = nextKey === p.key && !prayerSchedule.nextPrayer?.isTomorrow;
          return (
            <div
              key={p.key}
              className={`rounded-xl px-2.5 py-2 text-center transition ${
                isNext
                  ? 'bg-gold-400/25 ring-1 ring-gold-300'
                  : 'bg-white/10'
              }`}
            >
              <div className="text-[11px] text-emerald-100">{p.nameAr}</div>
              <div className="mt-0.5 text-xs font-bold text-white">{p.formatted}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
