import { en, type TranslationKey } from "./en.ts";
import { am } from "./am.ts";

/**
 * Language codes offered by the existing switcher. Only English and
 * Amharic have dictionaries so far; Afaan Oromo, Tigrinya and Arabic
 * keep the previous behaviour (preference persisted, lang/dir set)
 * with English content until their dictionaries are added.
 */
export const LANGUAGES = [
  { code: "en", label: "EN · English" },
  { code: "am", label: "AM · አማርኛ" },
  { code: "om", label: "OM · Afaan Oromo" },
  { code: "ti", label: "TI · ትግርኛ" },
  { code: "ar", label: "AR · العربية (RTL)" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];

export function isLanguageCode(value: string | null): value is LanguageCode {
  return LANGUAGES.some((l) => l.code === value);
}

const DICTIONARIES: Partial<
  Record<LanguageCode, Partial<Record<TranslationKey, string>>>
> = {
  am,
};

export type TranslationParams = Record<string, string | number>;

/**
 * Translate a key for a language, falling back to English whenever the
 * language has no dictionary or the key is not translated yet — a raw
 * key is never shown. `{name}` placeholders are replaced from params;
 * unknown placeholders are left as-is.
 */
export function translate(
  language: LanguageCode,
  key: TranslationKey,
  params?: TranslationParams,
): string {
  const dictionary = DICTIONARIES[language];
  let text = dictionary?.[key] ?? en[key];
  if (params) {
    for (const [name, value] of Object.entries(params)) {
      text = text.split(`{${name}}`).join(String(value));
    }
  }
  return text;
}
