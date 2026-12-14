"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { STORAGE_KEYS } from "@/constants/storage";
import type { TranslationKey } from "./en";
import {
  isLanguageCode,
  translate,
  type LanguageCode,
  type TranslationParams,
} from "./translate";

export type { LanguageCode };

interface LanguageContextValue {
  language: LanguageCode;
  setLanguage: (code: LanguageCode) => void;
  t: (key: TranslationKey, params?: TranslationParams) => string;
}

// English default so any component rendered outside the provider (or
// before the saved preference is restored) still shows real text.
const LanguageContext = createContext<LanguageContextValue>({
  language: "en",
  setLanguage: () => {},
  t: (key, params) => translate("en", key, params),
});

/**
 * Owns the language preference for the whole app: restores and persists
 * the existing `adadinext_language` localStorage key and applies
 * lang/dir to the document (Arabic switches to RTL; Amharic is LTR).
 * Selecting a language re-renders every translated surface through
 * useTranslation(). English is the default and the fallback.
 */
export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [language, setLanguageState] = useState<LanguageCode>("en");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem(STORAGE_KEYS.LANGUAGE);
    if (isLanguageCode(saved)) {
      setLanguageState(saved);
    }
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);

  const setLanguage = useCallback((code: LanguageCode) => {
    setLanguageState(code);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEYS.LANGUAGE, code);
    }
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t: (key, params) => translate(language, key, params),
    }),
    [language, setLanguage],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useTranslation(): LanguageContextValue {
  return useContext(LanguageContext);
}
