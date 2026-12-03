"use client";

import { createContext, useContext, type ReactNode } from "react";

import { translator, type Language } from "@/lib/language/language";

const LanguageContext = createContext<Language>("ro");

export function LanguageProvider({ language, children }: { language: Language; children: ReactNode }) {
  return <LanguageContext value={language}>{children}</LanguageContext>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function useTranslations() {
  return translator(useLanguage());
}
