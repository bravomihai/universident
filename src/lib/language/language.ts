export const languageCookie = "universident-language";

export const languages = {
  ro: "Română",
  en: "English",
  fr: "Français",
} as const;

export type Language = keyof typeof languages;

export const languageLocale: Record<Language, string> = {
  ro: "ro-RO",
  en: "en-GB",
  fr: "fr-FR",
};

export function isLanguage(value: string | undefined): value is Language {
  return value === "ro" || value === "en" || value === "fr";
}

export function translator(language: Language) {
  return (ro: string, en: string, fr: string) => ({ ro, en, fr })[language];
}
