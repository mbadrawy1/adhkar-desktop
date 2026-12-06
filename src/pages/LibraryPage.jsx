import React, { useMemo, useState } from 'react';
import { Search, RotateCcw, Heart, CheckCircle2 } from 'lucide-react';
import { ADHKAR_CATEGORIES } from '../utils/categories';
import { normalizeArabic } from '../utils/arabic';
import DhikrCard from '../components/DhikrCard';
import PrayerSummaryBar from '../components/PrayerSummaryBar';

export default function LibraryPage({
  adhkar,
  favorites,
  dailyProgress,
  fontSize,
  activeCategory,
  onChangeCategory,
  prayerSchedule,
  onDecrement,
  onResetOne,
  onResetToday,
  onToggleFavorite,
  onSpeak,
  onOpenPrayerPage,
}) {
  const [search, setSearch] = useState('');

  const countsMap = dailyProgress?.counts || {};
  const favSet = useMemo(() => new Set(favorites || []), [favorites]);

  const filtered = useMemo(() => {
    const q = normalizeArabic(search);
    return adhkar.filter((item) => {
      if (activeCategory === 'favorites') {
        if (!favSet.has(item.id)) return false;
      } else if (activeCategory !== 'all' && item.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      const hay = normalizeArabic(`${item.title || ''} ${item.text} ${item.virtue || ''}`);
      return hay.includes(q);
    });
  }, [adhkar, activeCategory, favSet, search]);

  const completedInView = useMemo(() => {
    return filtered.filter((item) => {
      const target = Math.max(1, Number(item.count) || 1);
      const done = Number(countsMap[item.id]) || 0;
      return done >= target;
    }).length;
  }, [filtered, countsMap]);

  const tabs = [
    { id: 'morning', label: 'أذكار الصباح' },
    { id: 'evening', label: 'أذكار المساء' },
    { id: 'after_prayer', label: 'بعد الصلاة' },
    { id: 'sleep', label: 'النوم' },
    { id: 'waking_up', label: 'الاستيقاظ' },
    { id: 'general', label: 'تسبيح وأذكار عامة' },
    { id: 'custom', label: 'المخصصة' },
    { id: 'favorites', label: 'المفضلة', icon: Heart },
    { id: 'all', label: 'الكل' },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <PrayerSummaryBar
        prayerSchedule={prayerSchedule}
        onOpenPrayerPage={onOpenPrayerPage}
      />

      {/* Search + Today Progress Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[260px] flex-1">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث في الأذكار (بدون تشكيل)..."
            className="w-full rounded-xl border border-emerald-200/80 bg-white py-2.5 pl-4 pr-10 text-sm text-[#14201C] placeholder-slate-400 shadow-sm focus:border-emerald-500 focus:outline-none dark:border-emerald-900 dark:bg-[#13221E] dark:text-[#ECF4F1]"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs font-bold text-emerald-800 dark:border-emerald-900 dark:bg-[#13221E] dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            <span>
              المكتمل: {completedInView} / {filtered.length}
            </span>
          </div>

          <button
            type="button"
            onClick={onResetToday}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-emerald-900 dark:bg-[#13221E] dark:text-slate-200 dark:hover:bg-emerald-900/40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>إعادة ضبط اليوم</span>
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="mb-5 flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const active = activeCategory === tab.id;
          const Icon = tab.icon;
          const countForTab =
            tab.id === 'all'
              ? adhkar.length
              : tab.id === 'favorites'
                ? favSet.size
                : adhkar.filter((x) => x.category === tab.id).length;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeCategory(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-emerald-600 text-white shadow-sm dark:bg-emerald-500 dark:text-[#072119]'
                  : 'border border-emerald-200/70 bg-white text-slate-700 hover:bg-emerald-50 dark:border-emerald-900/60 dark:bg-[#13221E] dark:text-slate-300 dark:hover:bg-emerald-900/40'
              }`}
            >
              {Icon && <Icon className="h-3.5 w-3.5" />}
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  active
                    ? 'bg-white/20 text-white dark:bg-[#072119]/20 dark:text-[#072119]'
                    : 'bg-slate-100 text-slate-500 dark:bg-emerald-950 dark:text-slate-400'
                }`}
              >
                {countForTab}
              </span>
            </button>
          );
        })}
      </div>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-emerald-300 bg-white/70 p-10 text-center dark:border-emerald-800 dark:bg-[#13221E]/60">
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            {activeCategory === 'custom'
              ? 'لا توجد أذكار مخصصة بعد. يمكنك إضافتها من قسم "أذكاري المخصصة".'
              : activeCategory === 'favorites'
                ? 'لم تُضف أي أذكار إلى المفضلة بعد.'
                : 'لا توجد نتائج مطابقة للبحث.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((item) => (
            <DhikrCard
              key={item.id}
              item={item}
              doneCount={countsMap[item.id] || 0}
              isFavorite={favSet.has(item.id)}
              fontSize={fontSize}
              onDecrement={onDecrement}
              onResetOne={onResetOne}
              onToggleFavorite={onToggleFavorite}
              onSpeak={onSpeak}
            />
          ))}
        </div>
      )}
    </div>
  );
}
