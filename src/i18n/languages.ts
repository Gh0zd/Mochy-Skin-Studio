export type AppLanguage =
  | 'es'
  | 'en'
  | 'nl'
  | 'ko'
  | 'ms'
  | 'ca'
  | 'ar'
  | 'lb'
  | 'tl'
  | 'pt'
  | 'de'
  | 'hi'
  | 'ur'
  | 'zh'
  | 'zh-TW'
  | 'tr'
  | 'ja'
  | 'ru'
  | 'uk'
  | 'el'
  | 'hy'
  | 'az'
  | 'vi'
  | 'id'
  | 'fr'
  | 'it'
  | 'is'
  | 'da'
  | 'no'
  | 'bn';

export interface LanguageOption {
  code: AppLanguage;
  /** Native language name (autonym) shown in the selector */
  label: string;
  /** Short badge code for compact header display */
  shortCode: string;
  /** BCP-47 primary tags & legacy aliases matched against navigator.languages */
  browserTags: readonly string[];
  /** Custom flag image path when provided by the user */
  flagImageSrc?: string;
}

export const LANGUAGE_STORAGE_KEY = 'mochy_studio_lang_v1';
export const DEFAULT_LANGUAGE: AppLanguage = 'es';
export const HISPANIC_FLAG_PATH = '/brand/bandera.png';

/**
 * Exact ordered list of supported languages with each language's native name (autonym).
 * Note: "Turquía" appeared twice in the prompt list and is deduplicated once here.
 */
export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  {
    code: 'es',
    label: 'Español',
    shortCode: 'ES',
    browserTags: ['es'],
    flagImageSrc: HISPANIC_FLAG_PATH,
  },
  {
    code: 'en',
    label: 'English',
    shortCode: 'EN',
    browserTags: ['en', 'en-us', 'en-gb', 'en-au', 'en-ca'],
  },
  {
    code: 'nl',
    label: 'Nederlands',
    shortCode: 'NL',
    browserTags: ['nl'],
  },
  {
    code: 'ko',
    label: '한국어',
    shortCode: 'KR',
    browserTags: ['ko'],
  },
  {
    code: 'ms',
    label: 'Bahasa Melayu',
    shortCode: 'MY',
    browserTags: ['ms'],
  },
  {
    code: 'ca',
    label: 'Català',
    shortCode: 'CA',
    browserTags: ['ca'],
  },
  {
    code: 'ar',
    label: 'العربية',
    shortCode: 'AR',
    browserTags: ['ar'],
  },
  {
    code: 'lb',
    label: 'Lëtzebuergesch',
    shortCode: 'LU',
    browserTags: ['lb'],
  },
  {
    code: 'tl',
    label: 'Filipino',
    shortCode: 'PH',
    browserTags: ['tl', 'fil'],
  },
  {
    code: 'pt',
    label: 'Português',
    shortCode: 'PT',
    browserTags: ['pt'],
  },
  {
    code: 'de',
    label: 'Deutsch',
    shortCode: 'DE',
    browserTags: ['de'],
  },
  {
    code: 'hi',
    label: 'हिन्दी',
    shortCode: 'IN',
    browserTags: ['hi'],
  },
  {
    code: 'ur',
    label: 'اردو',
    shortCode: 'PK',
    browserTags: ['ur'],
  },
  {
    code: 'zh',
    label: '简体中文',
    shortCode: 'CN',
    browserTags: ['zh', 'zh-cn', 'zh-hans', 'zh-sg'],
  },
  {
    code: 'zh-TW',
    label: '繁體中文',
    shortCode: 'TW',
    browserTags: ['zh-tw', 'zh-hant', 'zh-hk', 'zh-mo'],
  },
  {
    code: 'tr',
    label: 'Türkçe',
    shortCode: 'TR',
    browserTags: ['tr'],
  },
  {
    code: 'ja',
    label: '日本語',
    shortCode: 'JP',
    browserTags: ['ja'],
  },
  {
    code: 'ru',
    label: 'Русский',
    shortCode: 'RU',
    browserTags: ['ru'],
  },
  {
    code: 'uk',
    label: 'Українська',
    shortCode: 'UA',
    browserTags: ['uk'],
  },
  {
    code: 'el',
    label: 'Ελληνικά',
    shortCode: 'GR',
    browserTags: ['el'],
  },
  {
    code: 'hy',
    label: 'Հայերեն',
    shortCode: 'AM',
    browserTags: ['hy'],
  },
  {
    code: 'az',
    label: 'Azərbaycan',
    shortCode: 'AZ',
    browserTags: ['az'],
  },
  {
    code: 'vi',
    label: 'Tiếng Việt',
    shortCode: 'VN',
    browserTags: ['vi'],
  },
  {
    code: 'id',
    label: 'Bahasa Indonesia',
    shortCode: 'ID',
    browserTags: ['id', 'in'],
  },
  {
    code: 'fr',
    label: 'Français',
    shortCode: 'FR',
    browserTags: ['fr'],
  },
  {
    code: 'it',
    label: 'Italiano',
    shortCode: 'IT',
    browserTags: ['it'],
  },
  {
    code: 'is',
    label: 'Íslenska',
    shortCode: 'IS',
    browserTags: ['is'],
  },
  {
    code: 'da',
    label: 'Dansk',
    shortCode: 'DA',
    browserTags: ['da'],
  },
  {
    code: 'no',
    label: 'Norsk',
    shortCode: 'NO',
    browserTags: ['no', 'nb', 'nn'],
  },
  {
    code: 'bn',
    label: 'বাংলা',
    shortCode: 'BD',
    browserTags: ['bn'],
  },
];

export const LANGUAGE_MAP: Record<AppLanguage, LanguageOption> = LANGUAGE_OPTIONS.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<AppLanguage, LanguageOption>
);

export function isSupportedLanguage(value: unknown): value is AppLanguage {
  return typeof value === 'string' && value in LANGUAGE_MAP;
}

export function detectBrowserLanguage(rawLanguages?: readonly string[]): AppLanguage {
  let candidates: readonly string[] = [];
  if (rawLanguages) {
    candidates = rawLanguages;
  } else if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages) && navigator.languages.length > 0) {
      candidates = navigator.languages;
    } else if (navigator.language) {
      candidates = [navigator.language];
    }
  }

  for (const tag of candidates) {
    if (!tag || typeof tag !== 'string') continue;
    const normalized = tag.trim().toLowerCase().replace(/_/g, '-');
    const base = normalized.split('-')[0];
    // Prefer exact or regional/script matches first (e.g. zh-TW / zh-Hant -> Taiwán)
    for (const option of LANGUAGE_OPTIONS) {
      if (
        option.browserTags.some(
          (bt) => normalized === bt || (bt.includes('-') && normalized.startsWith(`${bt}-`))
        )
      ) {
        return option.code;
      }
    }
    for (const option of LANGUAGE_OPTIONS) {
      if (option.browserTags.includes(base)) {
        return option.code;
      }
    }
  }

  return DEFAULT_LANGUAGE;
}

export function getInitialLanguage(): AppLanguage {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (isSupportedLanguage(saved)) return saved;
    }
  } catch {
    // Ignore storage access errors and fall back to browser detection
  }
  return detectBrowserLanguage();
}
