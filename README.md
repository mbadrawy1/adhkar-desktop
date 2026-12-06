# أذكار — Adhkar Desktop

تطبيق سطح مكتب مجاني ومفتوح المصدر لنظام ويندوز لعرض **الأذكار الإسلامية المشكّلة** و**مواقيت الصلاة**، مصمم ليعمل **بدون إنترنت بنسبة 100%** (Offline-First) وبدون الحاجة لأي مفاتيح API أو خدمات مدفوعة.

An open-source, 100% free, offline-first Windows desktop application for authentic vowelled **Islamic Adhkar** and **Prayer Times**, built with **Electron, React, Vite, and Tailwind CSS** (zero native C++ addons).

---

## التحميل والتثبيت | Download & Installation

1. انتقل إلى صفحة الإصدارات: [Latest Release](https://github.com/mbadrawy1/adhkar-desktop/releases/latest)
2. حمّل ملف التثبيت **`Adhkar-Desktop-Setup-1.0.0.exe`** وشغّله لتثبيت التطبيق على جهازك مع اختصار على سطح المكتب وقائمة ابدأ.

---

## المميزات الرئيسية | Key Features

### 1. مكتبة أذكار متكاملة ومشكّلة (Adhkar Library & Reading Mode)
- قاعدة بيانات محلية تضم **85 ذكراً** موثّقاً بالتشكيل الكامل والفضل والمصدر عبر الأقسام الستة:
  - أذكار الصباح
  - أذكار المساء
  - أذكار بعد الصلاة
  - أذكار النوم
  - أذكار الاستيقاظ
  - تسبيح واستغفار وأذكار عامة
- بحث فوري باللغة العربية يتجاهل التشكيل وتطابق الهمزات، مع تبويب للمفضلة.
- عدّاد تكرار تفاعلي بالنقر على البطاقة أو الضغط على مفتاح المسافة (`Spacebar`) مع شريط تقدّم وتصفير تلقائي يومي عند منتصف الليل (وزر يدوي لإعادة ضبط اليوم).
- **أذكار مخصصة:** إمكانية إضافة وتعديل وحذف الأذكار والأدعية الخاصة بك وتضمينها في إشعارات سطح المكتب.

### 2. تحكم دقيق في الإشعارات والنافذة العائمة (Granular Selector & Floating Toast)
- شاشة مخصصة لاختيار فئات كاملة أو أذكار فردية محددة للظهور في الإشعارات، مع أزرار سريعة (**تحديد الكل**، **إلغاء تحديد الكل**، **تحديد الأذكار القصيرة فقط**).
- جدولة مرنة بفترات جاهزة (5، 10، 15، 30، 60 دقيقة أو فترة مخصصة)، ترتيب عشوائي أو متسلسل، و**ساعات الهدوء (Quiet Hours)**.
- نافذة إشعار عائمة شفافة وخفيفة (`focusable: false`, `alwaysOnTop: true`) **لا تسرق تركيز لوحة المفاتيح** أثناء العمل أو البرمجة أو اللعب، مع دعم 4 زوايا للشاشة، مدة العرض، الشفافية، إيقاف المؤقت عند التمرير بالماوس، وأزرار التالي وإعادة الصوت وكتمه.

### 3. النطق الصوتي المجاني ومحرك الصوت (Offline TTS & Audio Engine)
- نطق صوتي مجاني بدون إنترنت بالاعتماد على أصوات ويندوز المثبتة (Windows SAPI عبر `window.speechSynthesis` في نافذة صوتية دائمة).
- أولوية للأصوات العربية (`ar-*`) مع التحكم في سرعة النطق ومستوى الصوت وزر تجربة الصوت.
- تنبيه إرشادي عند عدم وجود صوت عربي مثبت يوضّح خطوات تثبيت صوت عربي مجاني من إعدادات ويندوز:
  `Settings → Time & Language → Speech → Add voices → Arabic`
- خيارات صوت إضافية: نغمة تنبيه هادئة مدمجة عبر Web Audio API، أو اختيار ملف صوتي محلي (`.mp3` / `.wav`)، أو وضع صامت.

### 4. مواقيت الصلاة والتنبيهات الذكية (Offline Prayer Times)
- حساب محلي 100% لمواقيت الصلاة عبر مكتبة **`adhan`** (الفجر، الشروق، الظهر، العصر، المغرب، العشاء).
- قائمة جاهزة بالمدن المصرية والعربية (القاهرة افتراضياً وفق الهيئة المصرية العامة للمساحة)، مع دعم إدخال الإحداثيات يدوياً وتغيير طريقة الحساب والمذهب (الشافعي/الحنفي).
- عرض التاريخ الهجري والعد التنازلي المباشر للصلاة القادمة.
- تفعيل/تعطيل كل صلاة منفرداً، تذكير قبل الصلاة (5 / 10 / 15 دقيقة)، نطق الأذان أو نغمة أو ملف أذان محلي، وتذكير ذكي بأذكار الصباح بعد الفجر وأذكار المساء بعد العصر.

### 5. تكامل كامل مع نظام ويندوز (Windows Power-User Features)
- أيقونة في شريط النظام (**System Tray**) مع قائمة سريعة: فتح التطبيق، إظهار ذكر الآن، إيقاف مؤقت (30 دقيقة / ساعة / ساعتين / حتى الاستئناف)، كتم الصوت، وخروج.
- خيار التشغيل التلقائي عند بدء تشغيل ويندوز مصغّراً في الخلفية.
- سمة نهارية وأخرى ليلية بألوان الزمرد والذهب الهادئة، مع شريط لتكبير وتصغير خط الأذكار، وخطوط **Cairo** و**Amiri** المدمجة محلياً.

---

## التقنيات المستخدمة وبنية المشروع | Tech Stack & Structure

- **Runtime & Packaging:** Electron 33, electron-builder (NSIS `.exe`)
- **Frontend:** React 18, Vite 5, Tailwind CSS 3, Lucide Icons
- **Offline Prayer Calculation:** `adhan`
- **Offline Fonts:** `@fontsource/cairo`, `@fontsource/amiri`

```text
├── assets/                   # Tray & app PNG icons
├── build/                    # Windows icon.ico for installer
├── electron/
│   ├── main.js               # Main process lifecycle, IPC, single-instance lock
│   ├── preload.js            # Main window secure IPC bridge
│   ├── toastPreload.js       # Floating toast IPC bridge
│   ├── audioPreload.js       # Hidden audio window IPC bridge
│   └── services/
│       ├── store.js          # Atomic JSON persistence & midnight rollover
│       ├── adhkarRepo.js     # Adhkar dataset, custom items & popup filters
│       ├── scheduler.js      # Periodic popup scheduler & quiet hours
│       ├── prayerService.js  # Offline Adhan calculations & smart reminders
│       ├── toastWindow.js    # Non-focusable always-on-top toast window
│       ├── audioWindow.js    # Persistent TTS & local audio host
│       └── tray.js           # Windows System Tray integration
├── scripts/
│   └── generate-icons.js     # Pure-Node PNG & multi-res ICO generator
├── src/
│   ├── data/
│   │   ├── adhkar.json       # 85 authentic vowelled Adhkar
│   │   └── cities.json       # Egyptian & Arab cities coordinates
│   ├── audio/audioMain.js    # Web Speech API + Web Audio chimes
│   ├── toast/toastMain.jsx   # Floating toast renderer
│   ├── components/           # Sidebar, TopBar, DhikrCard, PrayerSummaryBar
│   └── pages/                # Library, Selector, PrayerTimes, Custom, Settings
├── index.html
├── toast.html
└── audio.html
```

---

## التطوير والبناء من المصدر | Development & Build

المتطلبات: Node.js 18+

```bash
# تثبيت الحزم
npm install

# تشغيل وضع التطوير
npm run dev

# بناء حزمة الواجهة الأمامية
npm run build

# بناء ملف التثبيت لويندوز (.exe) داخل مجلد release/
npm run build:win

# بناء نسخة محمولة (Portable .exe)
npm run build:win:portable
```

---

## الرخصة | License

هذا المشروع مرخّص بموجب رخصة [MIT](LICENSE).
