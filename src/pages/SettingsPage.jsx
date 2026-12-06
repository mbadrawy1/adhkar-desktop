import React from 'react';
import {
  Bell,
  Volume2,
  Monitor,
  Sparkles,
  RefreshCw,
  FolderOpen,
  Info,
  ExternalLink,
  Play,
  Square,
} from 'lucide-react';

const INTERVAL_PRESETS = [5, 10, 15, 30, 60];
const CORNERS = [
  { id: 'top-right', label: 'أعلى اليمين' },
  { id: 'top-left', label: 'أعلى اليسار' },
  { id: 'bottom-right', label: 'أسفل اليمين' },
  { id: 'bottom-left', label: 'أسفل اليسار' },
];

export default function SettingsPage({
  settings,
  voices,
  onUpdateSettings,
  onTestNotification,
  onRefreshVoices,
  onTestVoice,
  onStopAudio,
  onSelectCustomAudio,
  onOpenWindowsSpeechSettings,
}) {
  if (!settings) return null;

  const notif = settings.notifications || {};
  const audio = settings.audio || {};
  const win = settings.window || {};

  const arabicVoices = (voices || []).filter((v) => v.isArabic);
  const otherVoices = (voices || []).filter((v) => !v.isArabic);
  const hasArabicVoice = arabicVoices.length > 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* 1. Scheduling & Floating Toast */}
      <section className="space-y-4 rounded-2xl border border-emerald-200/70 bg-white p-5 shadow-sm dark:border-emerald-900/60 dark:bg-[#13221E]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 pb-3 dark:border-emerald-900/60">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-bold text-emerald-900 dark:text-emerald-100">
              جدولة الإشعارات والنافذة العائمة
            </h2>
          </div>

          <button
            type="button"
            onClick={onTestNotification}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>تجربة الإشعار الآن</span>
          </button>
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-xl bg-[#F7F5F0] px-4 py-3 dark:bg-[#0D1815]">
          <span className="text-sm font-bold">تفعيل إشعارات الأذكار التلقائية</span>
          <input
            type="checkbox"
            checked={Boolean(notif.enabled)}
            onChange={(e) =>
              onUpdateSettings({ notifications: { enabled: e.target.checked } })
            }
            className="h-4 w-4 rounded border-emerald-300 text-emerald-600"
          />
        </label>

        {/* Interval presets + custom */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl bg-[#F7F5F0] p-3.5 dark:bg-[#0D1815]">
            <label className="mb-2 block text-xs font-bold text-slate-600 dark:text-slate-300">
              الفاصل الزمني بين الإشعارات (بالدقائق)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {INTERVAL_PRESETS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onUpdateSettings({ notifications: { intervalMinutes: m } })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    notif.intervalMinutes === m
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white text-slate-700 dark:bg-[#13221E] dark:text-slate-300'
                  }`}
                >
                  {m} د
                </button>
              ))}
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={notif.intervalMinutes || 15}
                  onChange={(e) =>
                    onUpdateSettings({
                      notifications: {
                        intervalMinutes: Math.max(1, Math.min(1440, Number(e.target.value) || 15)),
                      },
                    })
                  }
                  className="w-16 rounded-lg border border-emerald-200 bg-white px-2 py-1 text-center text-xs font-bold dark:border-emerald-900 dark:bg-[#13221E]"
                />
                <span className="text-xs text-slate-500">دقيقة</span>
              </div>
            </div>
          </div>

          {/* Display order */}
          <div className="rounded-xl bg-[#F7F5F0] p-3.5 dark:bg-[#0D1815]">
            <label className="mb-2 block text-xs font-bold text-slate-600 dark:text-slate-300">
              ترتيب عرض الأذكار
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'random', label: 'عشوائي' },
                { id: 'sequential', label: 'متسلسل بالترتيب' },
              ].map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => onUpdateSettings({ notifications: { order: o.id } })}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    (notif.order || 'random') === o.id
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-emerald-200 bg-white text-slate-700 dark:border-emerald-900 dark:bg-[#13221E] dark:text-slate-300'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Quiet Hours */}
        <div className="rounded-xl bg-[#F7F5F0] p-3.5 dark:bg-[#0D1815]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold">
              <input
                type="checkbox"
                checked={Boolean(notif.quietHoursEnabled)}
                onChange={(e) =>
                  onUpdateSettings({ notifications: { quietHoursEnabled: e.target.checked } })
                }
                className="h-4 w-4 rounded border-emerald-300 text-emerald-600"
              />
              <span>ساعات الهدوء (عدم إظهار إشعارات تلقائية خلال هذه الفترة)</span>
            </label>

            {notif.quietHoursEnabled && (
              <div className="flex items-center gap-2 text-xs">
                <span>من</span>
                <input
                  type="time"
                  value={notif.quietStart || '23:00'}
                  onChange={(e) =>
                    onUpdateSettings({ notifications: { quietStart: e.target.value } })
                  }
                  className="rounded-lg border border-emerald-200 bg-white px-2 py-1 font-semibold dark:border-emerald-900 dark:bg-[#13221E]"
                />
                <span>إلى</span>
                <input
                  type="time"
                  value={notif.quietEnd || '06:00'}
                  onChange={(e) =>
                    onUpdateSettings({ notifications: { quietEnd: e.target.value } })
                  }
                  className="rounded-lg border border-emerald-200 bg-white px-2 py-1 font-semibold dark:border-emerald-900 dark:bg-[#13221E]"
                />
              </div>
            )}
          </div>
        </div>

        {/* Corner, Duration, Opacity */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl bg-[#F7F5F0] p-3.5 dark:bg-[#0D1815]">
            <label className="mb-2 block text-xs font-bold text-slate-600 dark:text-slate-300">
              موقع الإشعار على الشاشة
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {CORNERS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onUpdateSettings({ notifications: { corner: c.id } })}
                  className={`rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                    (notif.corner || 'bottom-right') === c.id
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white text-slate-700 dark:bg-[#13221E] dark:text-slate-300'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[#F7F5F0] p-3.5 dark:bg-[#0D1815]">
            <div className="mb-2 flex items-center justify-between text-xs font-bold">
              <span>مدة بقاء الإشعار</span>
              <span className="text-emerald-700 dark:text-emerald-300">
                {notif.durationSeconds || 12} ثانية
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={30}
              step={1}
              value={notif.durationSeconds || 12}
              onChange={(e) =>
                onUpdateSettings({ notifications: { durationSeconds: Number(e.target.value) } })
              }
              className="w-full accent-emerald-600"
            />
          </div>

          <div className="rounded-xl bg-[#F7F5F0] p-3.5 dark:bg-[#0D1815]">
            <div className="mb-2 flex items-center justify-between text-xs font-bold">
              <span>شفافية الإشعار</span>
              <span className="text-emerald-700 dark:text-emerald-300">
                {Math.round((notif.opacity ?? 0.96) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.6}
              max={1}
              step={0.02}
              value={notif.opacity ?? 0.96}
              onChange={(e) =>
                onUpdateSettings({ notifications: { opacity: Number(e.target.value) } })
              }
              className="w-full accent-emerald-600"
            />
          </div>
        </div>
      </section>

      {/* 2. Voice / TTS & Audio Engine */}
      <section className="space-y-4 rounded-2xl border border-emerald-200/70 bg-white p-5 shadow-sm dark:border-emerald-900/60 dark:bg-[#13221E]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 pb-3 dark:border-emerald-900/60">
          <div className="flex items-center gap-2">
            <Volume2 className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-bold text-emerald-900 dark:text-emerald-100">
              النطق الصوتي (TTS) وإعدادات الصوت
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTestVoice}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
            >
              <Play className="h-3.5 w-3.5" />
              <span>تجربة الصوت</span>
            </button>
            <button
              type="button"
              onClick={onStopAudio}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-emerald-900 dark:text-slate-300"
            >
              <Square className="h-3 w-3" />
              <span>إيقاف</span>
            </button>
          </div>
        </div>

        {/* Audio Mode */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { id: 'tts', label: 'نطق صوتي (TTS)' },
            { id: 'chime', label: 'نغمة هادئة مدمجة' },
            { id: 'custom', label: 'ملف صوتي محلي' },
            { id: 'silent', label: 'صامت (مرئي فقط)' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onUpdateSettings({ audio: { mode: m.id } })}
              className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                (audio.mode || 'tts') === m.id
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-emerald-200 bg-[#F7F5F0] text-slate-700 dark:border-emerald-900 dark:bg-[#0D1815] dark:text-slate-300'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Helpful Arabic Banner if no Arabic TTS voice detected */}
        {!hasArabicVoice && (
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-gold-300 bg-gold-50 p-4 text-xs dark:border-gold-700/60 dark:bg-gold-700/15">
            <div className="flex items-start gap-2.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold-600 dark:text-gold-300" />
              <div className="space-y-1 text-slate-700 dark:text-slate-200">
                <p className="font-bold text-gold-700 dark:text-gold-300">
                  لم يتم اكتشاف صوت عربي مثبت على جهاز ويندوز حالياً
                </p>
                <p className="leading-relaxed">
                  للحصول على نطق عربي مجاني وواضح بدون إنترنت، يمكنك تثبيت حزمة الصوت العربي من إعدادات ويندوز:
                  <br />
                  <span dir="ltr" className="font-mono text-[11px] font-bold">
                    Settings → Time &amp; Language → Speech → Add voices → Arabic
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenWindowsSpeechSettings}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gold-500 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-gold-600"
            >
              <span>فتح إعدادات الصوت في ويندوز</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Voice Dropdown + Refresh */}
        <div className="rounded-xl bg-[#F7F5F0] p-3.5 dark:bg-[#0D1815]">
          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
              اختيار الصوت المثبت على الجهاز ({voices?.length || 0} صوت متاح)
            </label>
            <button
              type="button"
              onClick={onRefreshVoices}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
            >
              <RefreshCw className="h-3 w-3" />
              <span>تحديث القائمة</span>
            </button>
          </div>

          <select
            value={audio.voiceURI || ''}
            onChange={(e) => onUpdateSettings({ audio: { voiceURI: e.target.value } })}
            className="w-full rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold dark:border-emerald-900 dark:bg-[#13221E]"
          >
            <option value="">تلقائي (أفضل صوت عربي متاح)</option>
            {arabicVoices.length > 0 && (
              <optgroup label="الأصوات العربية">
                {arabicVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    [عربي - {v.lang}] {v.name}
                  </option>
                ))}
              </optgroup>
            )}
            {otherVoices.length > 0 && (
              <optgroup label="أصوات النظام الأخرى">
                {otherVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    [{v.lang}] {v.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>

        {/* Custom Audio File Picker */}
        {audio.mode === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#F7F5F0] p-3.5 dark:bg-[#0D1815]">
            <button
              type="button"
              onClick={onSelectCustomAudio}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#13221E] dark:text-emerald-300"
            >
              <FolderOpen className="h-4 w-4" />
              <span>اختيار ملف صوتي (MP3 / WAV)</span>
            </button>
            <span className="truncate text-xs text-slate-600 dark:text-slate-300">
              {audio.customAudioPath || 'لم يتم اختيار ملف صوتي بعد'}
            </span>
          </div>
        )}

        {/* Speech Rate & Volume */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl bg-[#F7F5F0] p-3.5 dark:bg-[#0D1815]">
            <div className="mb-2 flex items-center justify-between text-xs font-bold">
              <span>سرعة النطق</span>
              <span className="text-emerald-700 dark:text-emerald-300">
                {Number(audio.rate ?? 0.95).toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min={0.6}
              max={1.5}
              step={0.05}
              value={audio.rate ?? 0.95}
              onChange={(e) =>
                onUpdateSettings({ audio: { rate: Number(e.target.value) } })
              }
              className="w-full accent-emerald-600"
            />
          </div>

          <div className="rounded-xl bg-[#F7F5F0] p-3.5 dark:bg-[#0D1815]">
            <div className="mb-2 flex items-center justify-between text-xs font-bold">
              <span>مستوى الصوت</span>
              <span className="text-emerald-700 dark:text-emerald-300">
                {Math.round((audio.volume ?? 0.85) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={audio.volume ?? 0.85}
              onChange={(e) =>
                onUpdateSettings({ audio: { volume: Number(e.target.value) } })
              }
              className="w-full accent-emerald-600"
            />
          </div>
        </div>
      </section>

      {/* 3. Appearance & Windows Desktop System */}
      <section className="space-y-4 rounded-2xl border border-emerald-200/70 bg-white p-5 shadow-sm dark:border-emerald-900/60 dark:bg-[#13221E]">
        <div className="flex items-center gap-2 border-b border-emerald-100 pb-3 dark:border-emerald-900/60">
          <Monitor className="h-5 w-5 text-emerald-600" />
          <h2 className="text-base font-bold text-emerald-900 dark:text-emerald-100">
            المظهر وإعدادات ويندوز
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl bg-[#F7F5F0] p-3.5 dark:bg-[#0D1815]">
            <label className="mb-2 block text-xs font-bold">سمة التطبيق</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'light', label: 'الوضع النهاري الهادئ' },
                { id: 'dark', label: 'الوضع الليلي الداكن' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: t.id })}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    (settings.theme || 'light') === t.id
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-emerald-200 bg-white text-slate-700 dark:border-emerald-900 dark:bg-[#13221E] dark:text-slate-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[#F7F5F0] p-3.5 dark:bg-[#0D1815]">
            <div className="mb-2 flex items-center justify-between text-xs font-bold">
              <span>حجم خط الأذكار</span>
              <span className="text-emerald-700 dark:text-emerald-300">
                {settings.fontSize || 21} px
              </span>
            </div>
            <input
              type="range"
              min={16}
              max={30}
              step={1}
              value={settings.fontSize || 21}
              onChange={(e) => onUpdateSettings({ fontSize: Number(e.target.value) })}
              className="w-full accent-emerald-600"
            />
            <p
              style={{ fontSize: `${settings.fontSize || 21}px` }}
              className="mt-2 font-adhkar text-emerald-900 dark:text-emerald-200"
            >
              سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <label className="flex cursor-pointer items-center justify-between rounded-xl bg-[#F7F5F0] px-4 py-3 text-xs font-bold dark:bg-[#0D1815]">
            <span>تصغير التطبيق إلى شريط النظام (System Tray) عند إغلاق النافذة</span>
            <input
              type="checkbox"
              checked={win.minimizeToTray !== false}
              onChange={(e) =>
                onUpdateSettings({ window: { minimizeToTray: e.target.checked } })
              }
              className="h-4 w-4 rounded border-emerald-300 text-emerald-600"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl bg-[#F7F5F0] px-4 py-3 text-xs font-bold dark:bg-[#0D1815]">
            <span>تشغيل التطبيق تلقائياً عند بدء تشغيل ويندوز (مصغّراً في الخلفية)</span>
            <input
              type="checkbox"
              checked={Boolean(win.openAtLogin)}
              onChange={(e) =>
                onUpdateSettings({ window: { openAtLogin: e.target.checked } })
              }
              className="h-4 w-4 rounded border-emerald-300 text-emerald-600"
            />
          </label>
        </div>
      </section>
    </div>
  );
}
