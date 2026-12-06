import React from 'react';
import {
  BookOpen,
  BellRing,
  Clock,
  Sparkles,
  Settings,
  PauseCircle,
  PlayCircle,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'library', label: 'مكتبة الأذكار', icon: BookOpen },
  { id: 'selector', label: 'أذكار الإشعارات', icon: BellRing },
  { id: 'prayer', label: 'مواقيت الصلاة', icon: Clock },
  { id: 'custom', label: 'أذكاري المخصصة', icon: Sparkles },
  { id: 'settings', label: 'الإعدادات', icon: Settings },
];

export default function Sidebar({
  activePage,
  onSelectPage,
  enabledPopupCount,
  isPaused,
  onResume,
}) {
  return (
    <aside className="flex w-64 shrink-0 flex-col border-l border-emerald-200/70 bg-white/85 backdrop-blur-md dark:border-emerald-900/60 dark:bg-[#101C18]/90">
      {/* Brand Header */}
      <div className="border-b border-emerald-100 px-5 py-5 dark:border-emerald-900/60">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-gold-200 shadow-md shadow-emerald-900/15">
            <span className="font-adhkar text-2xl font-bold leading-none">ذ</span>
          </div>
          <div>
            <h1 className="text-lg font-bold text-emerald-900 dark:text-emerald-100">
              أذكار
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              حصن المسلم ومواقيت الصلاة
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1.5 p-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPage(item.id)}
              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                active
                  ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-900/20 dark:bg-emerald-500 dark:text-[#072119]'
                  : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 dark:text-slate-300 dark:hover:bg-emerald-900/40 dark:hover:text-emerald-200'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.id === 'selector' && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    active
                      ? 'bg-white/20 text-white dark:bg-[#072119]/20 dark:text-[#072119]'
                      : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/70 dark:text-emerald-300'
                  }`}
                >
                  {enabledPopupCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Pause indicator or offline badge */}
      <div className="border-t border-emerald-100 p-3.5 dark:border-emerald-900/60">
        {isPaused ? (
          <div className="rounded-xl border border-gold-300 bg-gold-50 p-3 text-xs dark:border-gold-700/50 dark:bg-gold-700/20">
            <div className="mb-2 flex items-center gap-1.5 font-bold text-gold-700 dark:text-gold-300">
              <PauseCircle className="h-4 w-4 shrink-0" />
              <span>الإشعارات متوقفة مؤقتاً</span>
            </div>
            <button
              type="button"
              onClick={onResume}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white transition hover:bg-emerald-700"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              <span>استئناف الآن</span>
            </button>
          </div>
        ) : (
          <div className="rounded-xl bg-emerald-50/80 px-3 py-2.5 text-center text-[11px] text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            <span className="font-semibold">يعمل دون اتصال بالإنترنت ١٠٠٪</span>
          </div>
        )}
      </div>
    </aside>
  );
}
