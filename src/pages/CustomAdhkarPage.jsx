import React, { useMemo, useState } from 'react';
import { Plus, Edit3, Trash2, Volume2, BellRing, BellOff, Save, X } from 'lucide-react';

const EMPTY_FORM = {
  id: null,
  title: '',
  text: '',
  count: 1,
  virtue: '',
  enabledForPopup: true,
};

export default function CustomAdhkarPage({
  adhkar,
  onAddCustom,
  onUpdateCustom,
  onDeleteCustom,
  onTogglePopup,
  onSpeak,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  const customItems = useMemo(
    () => adhkar.filter((item) => item.isCustom || item.category === 'custom'),
    [adhkar]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.text.trim()) {
      setError('يرجى كتابة نص الذكر أو الدعاء أولاً.');
      return;
    }
    setError('');
    if (form.id) {
      await onUpdateCustom(form);
    } else {
      await onAddCustom(form);
    }
    setForm(EMPTY_FORM);
  };

  const handleEdit = (item) => {
    setError('');
    setForm({
      id: item.id,
      title: item.title || '',
      text: item.text || '',
      count: item.count || 1,
      virtue: item.virtue || '',
      enabledForPopup: Boolean(item.effectiveEnabledForPopup),
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Add / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-emerald-200/80 bg-white p-5 shadow-sm dark:border-emerald-900/60 dark:bg-[#13221E]"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-emerald-900 dark:text-emerald-100">
            {form.id ? 'تعديل ذكر مخصص' : 'إضافة ذكر أو دعاء مخصص'}
          </h2>
          {form.id && (
            <button
              type="button"
              onClick={() => {
                setForm(EMPTY_FORM);
                setError('');
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-emerald-900/40"
            >
              <X className="h-3.5 w-3.5" />
              <span>إلغاء التعديل</span>
            </button>
          )}
        </div>

        {error && (
          <div className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
              عنوان مختصر (اختياري)
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="مثال: دعاء التوفيق في العمل"
              className="w-full rounded-xl border border-emerald-200 bg-[#F7F5F0] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none dark:border-emerald-900 dark:bg-[#0D1815]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
              عدد التكرار المطلوب
            </label>
            <input
              type="number"
              min={1}
              max={1000}
              value={form.count}
              onChange={(e) =>
                setForm((f) => ({ ...f, count: Math.max(1, Number(e.target.value) || 1) }))
              }
              className="w-full rounded-xl border border-emerald-200 bg-[#F7F5F0] px-3 py-2 text-sm font-bold focus:border-emerald-500 focus:outline-none dark:border-emerald-900 dark:bg-[#0D1815]"
            />
          </div>
        </div>

        <div className="mt-3">
          <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
            نص الذكر أو الدعاء *
          </label>
          <textarea
            rows={3}
            value={form.text}
            onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))}
            placeholder="اكتب الذكر أو الدعاء هنا..."
            className="w-full rounded-xl border border-emerald-200 bg-[#F7F5F0] px-3 py-2 font-adhkar text-lg leading-relaxed focus:border-emerald-500 focus:outline-none dark:border-emerald-900 dark:bg-[#0D1815]"
          />
        </div>

        <div className="mt-3">
          <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
            الفضل أو الملاحظة (اختياري)
          </label>
          <input
            type="text"
            value={form.virtue}
            onChange={(e) => setForm((f) => ({ ...f, virtue: e.target.value }))}
            placeholder="مثال: من الأدعية الجامعة..."
            className="w-full rounded-xl border border-emerald-200 bg-[#F7F5F0] px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none dark:border-emerald-900 dark:bg-[#0D1815]"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={form.enabledForPopup}
              onChange={(e) => setForm((f) => ({ ...f, enabledForPopup: e.target.checked }))}
              className="h-4 w-4 rounded border-emerald-300 text-emerald-600"
            />
            <span>تضمين هذا الذكر في الإشعارات المنبثقة على سطح المكتب</span>
          </label>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
          >
            {form.id ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{form.id ? 'حفظ التعديلات' : 'إضافة الذكر'}</span>
          </button>
        </div>
      </form>

      {/* Custom Items List */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-600 dark:text-slate-300">
          الأذكار المضافة ({customItems.length})
        </h3>

        {customItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-emerald-300 bg-white/70 p-8 text-center text-sm text-slate-500 dark:border-emerald-800 dark:bg-[#13221E]/60 dark:text-slate-400">
            لم تقم بإضافة أي أذكار مخصصة بعد. استخدم النموذج أعلاه لإضافة أذكارك وأدعيتك المفضلة.
          </div>
        ) : (
          customItems.map((item) => {
            const enabled = Boolean(item.effectiveEnabledForPopup);
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200/70 bg-white p-4 shadow-sm dark:border-emerald-900/60 dark:bg-[#13221E] sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      {item.title || 'ذكر مخصص'}
                    </span>
                    <span className="rounded-full bg-gold-100 px-2 py-0.5 text-[11px] font-bold text-gold-700 dark:bg-gold-700/30 dark:text-gold-300">
                      التكرار: {item.count}
                    </span>
                  </div>
                  <p className="mt-1.5 font-adhkar text-lg leading-relaxed text-[#14201C] dark:text-[#ECF4F1]">
                    {item.text}
                  </p>
                  {item.virtue && (
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {item.virtue}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    title="استماع"
                    onClick={() => onSpeak(item.text)}
                    className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-700 dark:border-emerald-900 dark:text-slate-300 dark:hover:bg-emerald-900/50"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    title={enabled ? 'إزالة من الإشعارات' : 'تفعيل في الإشعارات'}
                    onClick={() => onTogglePopup([item.id], !enabled)}
                    className={`rounded-xl border p-2 transition ${
                      enabled
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300'
                        : 'border-slate-200 text-slate-400 dark:border-emerald-900'
                    }`}
                  >
                    {enabled ? <BellRing className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
                  </button>

                  <button
                    type="button"
                    title="تعديل"
                    onClick={() => handleEdit(item)}
                    className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-emerald-900 dark:text-slate-300 dark:hover:bg-emerald-900/50"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    title="حذف"
                    onClick={() => onDeleteCustom(item.id)}
                    className="rounded-xl border border-rose-200 p-2 text-rose-500 transition hover:bg-rose-50 dark:border-rose-900/60 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
