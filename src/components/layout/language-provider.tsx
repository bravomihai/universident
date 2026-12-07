"use client";

import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";

import { languageCookie, translator, type Language } from "@/lib/language/language";
import { uiMessages } from "@/lib/language/ui-messages";
import { feedbackMessage } from "@/lib/language/feedback";

const LanguageContext = createContext<Language>("ro");

export function LanguageProvider({ language, children }: { language: Language; children: ReactNode }) {
  useEffect(() => {
    try {
      localStorage.setItem(languageCookie, language);
    } catch {
      // The cookie still controls locale when browser storage is unavailable.
    }
  }, [language]);

  return <LanguageContext value={language}>{children}</LanguageContext>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function useTranslations() {
  return translator(useLanguage());
}

export function useUiMessages() {
  const language = useLanguage();
  return useMemo(() => uiMessages(language), [language]);
}

export function useUiFeedback() {
  const language = useLanguage();
  return (message: string) => feedbackMessage(language, message);
}
