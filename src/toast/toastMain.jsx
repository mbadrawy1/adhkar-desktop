import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/cairo/400.css';
import '@fontsource/cairo/600.css';
import '@fontsource/cairo/700.css';
import '@fontsource/amiri/400.css';
import '@fontsource/amiri/700.css';
import { Volume2, VolumeX, X, ArrowLeft, RotateCcw, Sparkles, Bell } from 'lucide-react';
import '../index.css';

const CATEGORY_LABELS = {
  morning: 'أذكار الصباح',
  evening: 'أذكار المساء',
  after_prayer: 'أذكار بعد الصلاة',
  sleep: 'أذكار النوم',
  waking_up: 'أذكار الاستيقاظ',
  general: 'تسبيح وأذكار عامة',
  custom: 'أذكاري المخصصة',
};

function ToastApp() {
  const [data, setData] = useState(null);
  const [hovered, setHovered] = useState(false);
  const [remainingMs, setRemainingMs] = useState(12000);
  const [totalMs, setTotalMs] = useState(12000);
  const cardRef = useRef(null);
  const remainingRef = useRef(12000);

  useEffect(() => {
    const unsub = window.toastBridge.onData((payload) => {
      if (!payload) return;
      if (payload.type === 'clear') {
        remainingRef.current = 0;
        setData(null);
        setHovered(false);
        setRemainingMs(0);
        return;
      }
      if (payload.type === 'muteSync') {
        setData((prev) => (prev ? { ...prev, muted: Boolean(payload.muted) } : prev));
        return;
      }
      const durMs = Math.max(4, Number(payload.durationSeconds) || 12) * 1000;
      remainingRef.current = durMs;
      setHovered(false);
      setData(payload);
      setTotalMs(durMs);
      setRemainingMs(durMs);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!data || hovered) return undefined;

    let lastTime = Date.now();
    const activeToastId = data.toastId;
    const timer = setInterval(() => {
      const now = Date.now();
      const delta = now - lastTime;
      lastTime = now;
      const next = Math.max(0, remainingRef.current - delta);
      remainingRef.current = next;

      if (next <= 0) {
        clearInterval(timer);
        setRemainingMs(0);
        setData(null);
        setHovered(false);
        window.toastBridge.dismiss(activeToastId);
        return;
      }
      setRemainingMs(next);
    }, 100);
    return () => clearInterval(timer);
  }, [data, hovered]);

  useEffect(() => {
    if (!cardRef.current) return undefined;
    const ro = new ResizeObserver(() => {
      if (!cardRef.current) return;
      const h = Math.ceil(cardRef.current.getBoundingClientRect().height + 16);
      window.toastBridge.resize(h);
    });
    ro.observe(cardRef.current);
    return () => ro.disconnect();
  }, [data]);

  if (!data) return null;

  const isDark = data.theme === 'dark';
  const opacity = Math.max(0.6, Math.min(1, Number(data.opacity) || 0.96));
  const progressPct = totalMs > 0 ? Math.max(0, Math.min(100, (remainingMs / totalMs) * 100)) : 0;

  const isPrayer = data.kind === 'prayer';
  const isReminder = data.kind === 'reminder';

  const headerTitle = isPrayer
    ? data.title
    : isReminder
      ? data.title
      : CATEGORY_LABELS[data.dhikr?.category] || 'ذكر الله';

  const bodyText = isPrayer || isReminder ? data.body : data.dhikr?.text;
  const repeatBadge =
    data.kind === 'dhikr' && data.dhikr?.count > 1 ? `التكرار: ${data.dhikr.count}` : null;

  return (
    <div dir="rtl" className={`p-2 font-sans ${isDark ? 'dark' : ''}`}>
      <div
        ref={cardRef}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{ opacity }}
        className={`relative overflow-hidden rounded-2xl border shadow-xl transition-colors ${
          isDark
            ? 'border-emerald-700/50 bg-[#0F1E1A] text-[#ECF4F1]'
            : 'border-emerald-200/80 bg-[#FDFCF8] text-[#14201C]'
        }`}
      >
        {/* Top gold/emerald accent bar */}
        <div
          className={`h-1.5 w-full ${
            isPrayer
              ? 'bg-gradient-to-l from-gold-500 via-gold-400 to-emerald-500'
              : 'bg-gradient-to-l from-emerald-600 via-emerald-500 to-gold-400'
          }`}
        />

        <div className="p-3.5">
          {/* Header */}
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold">
              {isPrayer ? (
                <Bell className="h-3.5 w-3.5 text-gold-500" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
              )}
              <span className={isPrayer ? 'text-gold-600 dark:text-gold-300' : 'text-emerald-700 dark:text-emerald-300'}>
                {headerTitle}
              </span>
              {repeatBadge && (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-200">
                  {repeatBadge}
                </span>
              )}
              {hovered && (
                <span className="rounded-full bg-gold-100 px-1.5 py-0.5 text-[10px] text-gold-700 dark:bg-gold-700/30 dark:text-gold-200">
                  متوقف مؤقتاً
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                title="إعادة التشغيل الصوتي"
                onClick={() => window.toastBridge.replay()}
                className="rounded-lg p-1 text-slate-500 transition hover:bg-emerald-100/70 hover:text-emerald-700 dark:text-slate-300 dark:hover:bg-emerald-900/50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title={data.muted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
                onClick={() => window.toastBridge.toggleMute()}
                className="rounded-lg p-1 text-slate-500 transition hover:bg-emerald-100/70 hover:text-emerald-700 dark:text-slate-300 dark:hover:bg-emerald-900/50"
              >
                {data.muted ? <VolumeX className="h-3.5 w-3.5 text-rose-500" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                title="إغلاق"
                onClick={() => {
                  const id = data.toastId;
                  remainingRef.current = 0;
                  setData(null);
                  setHovered(false);
                  window.toastBridge.dismiss(id);
                }}
                className="rounded-lg p-1 text-slate-500 transition hover:bg-rose-100 hover:text-rose-600 dark:text-slate-300 dark:hover:bg-rose-900/40"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Body text */}
          <p className="font-adhkar text-[17px] leading-[1.85] text-[#14201C] dark:text-[#ECF4F1]">
            {bodyText}
          </p>

          {/* Virtue / Footer controls */}
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <span className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {data.kind === 'dhikr' && data.dhikr?.virtue ? data.dhikr.virtue : 'أذكار لسطح المكتب'}
            </span>

            {data.kind === 'dhikr' && (
              <button
                type="button"
                onClick={() => window.toastBridge.next()}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
              >
                <span>التالي</span>
                <ArrowLeft className="h-3 w-3" />
              </button>
            )}

            {isReminder && data.actionCategory && (
              <button
                type="button"
                onClick={() => window.toastBridge.openCategory(data.actionCategory)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
              >
                <span>{data.actionLabel || 'فتح الأذكار'}</span>
                <ArrowLeft className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {/* Countdown bar */}
        <div className="h-1 w-full bg-emerald-100/80 dark:bg-emerald-950">
          <div
            className="h-full bg-emerald-500 transition-[width] duration-100 ease-linear dark:bg-emerald-400"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('toast-root')).render(<ToastApp />);
