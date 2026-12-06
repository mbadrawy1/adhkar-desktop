import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Square,
  MinusSquare,
  ChevronDown,
  ChevronUp,
  Search,
  Sparkles,
  CheckCheck,
  XCircle,
} from 'lucide-react';
import { ADHKAR_CATEGORIES } from '../utils/categories';
import { normalizeArabic } from '../utils/arabic';

export default function NotificationSelectorPage({
  adhkar,
  onSetPopupSelection,
  onQuickSelection,
  onTestNotification,
}) {
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState({
    morning: true,
    evening: false,
    after_prayer: false,
    sleep: false,
    waking_up: false,
    general: true,
    custom: true,
  });

  const enabledCount = useMemo(
    () => adhkar.filter((x) => x.effectiveEnabledForPopup).length,
    [adhkar]
  );

  const grouped = useMemo(() => {
    const q = normalizeArabic(search);
    return ADHKAR_CATEGORIES.map((cat) => {
      const items = adhkar.filter((item) => {
        if (item.category !== cat.id) return false;
        if (!q) return true;
        return normalizeArabic(`${item.title || ''} ${item.text}`).includes(q);
      });
      return {
        ...cat,
        items,
      };
    }).filter((g) => g.items.length > 0);
  }, [adhkar, search]);

  const toggleExpand = (catId) => {
    setExpanded((prev) => ({ ...prev, [catId]: !prev[catId] }));
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Header Banner */}
      <div className="rounded-2xl border border-emerald-200/80 bg-white p-5 shadow-sm dark:border-emerald-900/60 dark:bg-[#13221E]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-emerald-900 dark:text-emerald-100">
              اختيار أذكار الإشعارات المنبثقة
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              حدّد الفئات أو الأذكار الفردية التي ترغب في ظهورها كإشعارات عائمة على سطح المكتب.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200">
              المُفعَّل حالياً: {enabledCount} من {adhkar.length}
            </span>
            <button
              type="button"
              onClick={onTestNotification}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>تجربة إشعار الآن</span>
            </button>
          </div>
        </div>

        {/* Quick Actions & Search */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-emerald-100 pt-4 dark:border-emerald-900/60">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onQuickSelection('all')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>تحديد الكل</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickSelection('none')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-emerald-900 dark:bg-[#0D1815] dark:text-slate-300"
            >
              <XCircle className="h-3.5 w-3.5" />
              <span>إلغاء تحديد الكل</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickSelection('short')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gold-300 bg-gold-50 px-3 py-1.5 text-xs font-bold text-gold-700 transition hover:bg-gold-100 dark:border-gold-700/50 dark:bg-gold-700/20 dark:text-gold-300"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>تحديد الأذكار القصيرة فقط</span>
            </button>
          </div>

          <div className="relative min-w-[230px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث في الأذكار..."
              className="w-full rounded-xl border border-emerald-200/80 bg-[#F7F5F0] py-1.5 pl-3 pr-9 text-xs text-[#14201C] focus:border-emerald-500 focus:outline-none dark:border-emerald-900 dark:bg-[#0D1815] dark:text-[#ECF4F1]"
            />
          </div>
        </div>
      </div>

      {/* Category Accordions */}
      <div className="space-y-3">
        {grouped.map((group) => {
          const allIds = group.items.map((x) => x.id);
          const enabledInGroup = group.items.filter((x) => x.effectiveEnabledForPopup).length;
          const allSelected = enabledInGroup === group.items.length;
          const noneSelected = enabledInGroup === 0;
          const isOpen = Boolean(expanded[group.id]) || Boolean(search.trim());

          return (
            <div
              key={group.id}
              className="overflow-hidden rounded-2xl border border-emerald-200/70 bg-white shadow-sm dark:border-emerald-900/60 dark:bg-[#13221E]"
            >
              {/* Category Header */}
              <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onSetPopupSelection(allIds, !allSelected)}
                    className="text-emerald-600 transition hover:scale-105 dark:text-emerald-400"
                    title={allSelected ? 'إلغاء تحديد الفئة' : 'تحديد كل الفئة'}
                  >
                    {allSelected ? (
                      <CheckSquare className="h-5 w-5" />
                    ) : noneSelected ? (
                      <Square className="h-5 w-5 text-slate-400" />
                    ) : (
                      <MinusSquare className="h-5 w-5 text-gold-500" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleExpand(group.id)}
                    className="text-right"
                  >
                    <span className="text-sm font-bold text-[#14201C] dark:text-[#ECF4F1]">
                      {group.label}
                    </span>
                    <span className="mr-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
                      {enabledInGroup} / {group.items.length}
                    </span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => toggleExpand(group.id)}
                  className="rounded-lg p-1.5 text-slate-500 transition hover:bg-emerald-50 dark:text-slate-400 dark:hover:bg-emerald-900/40"
                >
                  {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
              </div>

              {/* Items List */}
              {isOpen && (
                <div className="divide-y divide-emerald-100/80 border-t border-emerald-100 dark:divide-emerald-900/40 dark:border-emerald-900/60">
                  {group.items.map((item) => {
                    const checked = Boolean(item.effectiveEnabledForPopup);
                    return (
                      <label
                        key={item.id}
                        className="flex cursor-pointer items-start gap-3 px-5 py-3 transition hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => onSetPopupSelection([item.id], e.target.checked)}
                          className="mt-1 h-4 w-4 rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {item.title && (
                              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                                {item.title}
                              </span>
                            )}
                            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-emerald-950 dark:text-slate-400">
                              التكرار: {item.count}
                            </span>
                          </div>
                          <p className="mt-1 font-adhkar text-base leading-relaxed text-[#14201C] dark:text-[#ECF4F1]">
                            {item.text}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
