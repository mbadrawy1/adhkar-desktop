import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Check,
  Heart,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { CATEGORY_MAP } from '../utils/categories';

export default function DhikrCard({
  item,
  doneCount,
  isFavorite,
  fontSize,
  onDecrement,
  onResetOne,
  onToggleFavorite,
  onSpeak,
}) {
  const [copied, setCopied] = useState(false);

  const target = Math.max(1, Number(item.count) || 1);
  const completed = Math.min(target, Number(doneCount) || 0);
  const remaining = Math.max(0, target - completed);
  const isDone = remaining === 0;
  const pct = Math.min(100, (completed / target) * 100);

  const handleCardClick = () => {
    if (!isDone) {
      onDecrement(item.id);
    }
  };

  const handleKeyDown = (e) => {
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      if (!isDone) {
        onDecrement(item.id);
      }
    }
  };

  const handleCopy = (e) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(item.text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  const categoryLabel = CATEGORY_MAP[item.category]?.shortLabel || 'ذكر';

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleCardClick}
      onKeyDown={handleKeyDown}
      className={`group relative flex flex-col justify-between rounded-2xl border p-5 text-right transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/60 ${
        isDone
          ? 'border-emerald-400/70 bg-emerald-50/70 dark:border-emerald-700/70 dark:bg-emerald-950/40'
          : 'cursor-pointer border-emerald-200/70 bg-white shadow-sm hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md dark:border-emerald-900/60 dark:bg-[#13221E] dark:hover:border-emerald-700'
      }`}
    >
      {/* Top Meta & Toolbar */}
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-emerald-100/80 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
              {categoryLabel}
            </span>
            {item.title && (
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {item.title}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              title="استماع للذكر"
              onClick={() => onSpeak(item.text)}
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-emerald-100/70 hover:text-emerald-700 dark:text-slate-400 dark:hover:bg-emerald-900/60 dark:hover:text-emerald-300"
            >
              <Volume2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              title={isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
              onClick={() => onToggleFavorite(item.id)}
              className={`rounded-lg p-1.5 transition ${
                isFavorite
                  ? 'text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50'
                  : 'text-slate-400 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-emerald-900/60'
              }`}
            >
              <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              title="نسخ النص"
              onClick={handleCopy}
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-emerald-700 dark:text-slate-400 dark:hover:bg-emerald-900/60"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            </button>

            {completed > 0 && (
              <button
                type="button"
                title="إعادة ضبط العداد"
                onClick={() => onResetOne(item.id)}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-emerald-900/60 dark:hover:text-slate-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Dhikr Text */}
        <p
          style={{ fontSize: `${fontSize}px`, lineHeight: 1.95 }}
          className={`font-adhkar transition-colors ${
            isDone
              ? 'text-emerald-900/75 dark:text-emerald-200/75'
              : 'text-[#14201C] dark:text-[#ECF4F1]'
          }`}
        >
          {item.text}
        </p>

        {/* Virtue */}
        {item.virtue && (
          <p className="mt-3 rounded-xl bg-[#F7F5F0] px-3 py-2 text-xs leading-relaxed text-slate-600 dark:bg-[#0D1815] dark:text-slate-300">
            {item.virtue}
          </p>
        )}
      </div>

      {/* Counter & Progress Bar */}
      <div className="mt-4 pt-2">
        <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
          {isDone ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>تم إتمام الذكر بحمد الله</span>
            </span>
          ) : (
            <span className="text-slate-500 dark:text-slate-400">
              اضغط على البطاقة أو مسافة للعدّ
            </span>
          )}

          <span
            className={`rounded-full px-3 py-0.5 text-xs font-bold ${
              isDone
                ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-[#072119]'
                : 'bg-gold-100 text-gold-700 dark:bg-gold-700/30 dark:text-gold-300'
            }`}
          >
            {isDone ? `${target} / ${target}` : `المتبقي: ${remaining} من ${target}`}
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-emerald-100 dark:bg-emerald-950">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isDone ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-emerald-500'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
