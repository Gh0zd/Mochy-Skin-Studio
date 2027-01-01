import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  getInitialLanguage,
  LANGUAGE_MAP,
  LANGUAGE_STORAGE_KEY,
  LanguageOption,
} from './languages';
import { TranslationDict, TRANSLATIONS } from './translations';
import { startDomTranslator, stopDomTranslator } from './domTranslator';

interface I18nContextValue {
  language: AppLanguage;
  languageOption: LanguageOption;
  setLanguage: (lang: AppLanguage) => void;
  t: TranslationDict;
}

const I18nContext = createContext<I18nContextValue>({
  language: DEFAULT_LANGUAGE,
  languageOption: LANGUAGE_MAP[DEFAULT_LANGUAGE],
  setLanguage: () => {},
  t: TRANSLATIONS[DEFAULT_LANGUAGE],
});

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<AppLanguage>(() => getInitialLanguage());

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
      startDomTranslator(language);
    }
  }, [language]);

  useEffect(() => {
    return () => stopDomTranslator();
  }, []);

  const setLanguage = useCallback((next: AppLanguage) => {
    setLanguageState(next);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
      }
    } catch {
      // Ignore storage quota or privacy-mode errors
    }
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      languageOption: LANGUAGE_MAP[language],
      setLanguage,
      t: TRANSLATIONS[language],
    }),
    [language, setLanguage]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
