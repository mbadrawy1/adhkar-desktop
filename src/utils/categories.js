export const ADHKAR_CATEGORIES = [
  { id: 'morning', label: 'أذكار الصباح', shortLabel: 'الصباح' },
  { id: 'evening', label: 'أذكار المساء', shortLabel: 'المساء' },
  { id: 'after_prayer', label: 'أذكار بعد الصلاة', shortLabel: 'بعد الصلاة' },
  { id: 'sleep', label: 'أذكار النوم', shortLabel: 'النوم' },
  { id: 'waking_up', label: 'أذكار الاستيقاظ', shortLabel: 'الاستيقاظ' },
  { id: 'general', label: 'تسبيح واستغفار وأذكار عامة', shortLabel: 'أذكار عامة' },
  { id: 'custom', label: 'أذكاري المخصصة', shortLabel: 'المخصصة' },
];

export const CATEGORY_MAP = Object.fromEntries(
  ADHKAR_CATEGORIES.map((c) => [c.id, c])
);

export const CALCULATION_METHODS = [
  { id: 'Egyptian', label: 'الهيئة المصرية العامة للمساحة' },
  { id: 'UmmAlQura', label: 'أم القرى — مكة المكرمة' },
  { id: 'MuslimWorldLeague', label: 'رابطة العالم الإسلامي' },
  { id: 'Dubai', label: 'دبي — الإمارات' },
  { id: 'Qatar', label: 'قطر' },
  { id: 'Kuwait', label: 'الكويت' },
  { id: 'Turkey', label: 'تركيا (ديانت)' },
  { id: 'Karachi', label: 'جامعة العلوم الإسلامية — كراتشي' },
  { id: 'NorthAmerica', label: 'أمريكا الشمالية (ISNA)' },
  { id: 'MoonsightingCommittee', label: 'لجنة تحري الهلال' },
];

export const OBLIGATORY_PRAYERS = [
  { key: 'fajr', nameAr: 'الفجر' },
  { key: 'dhuhr', nameAr: 'الظهر' },
  { key: 'asr', nameAr: 'العصر' },
  { key: 'maghrib', nameAr: 'المغرب' },
  { key: 'isha', nameAr: 'العشاء' },
];
