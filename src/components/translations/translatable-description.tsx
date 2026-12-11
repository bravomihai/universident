"use client";

import { useState } from "react";
import { useLanguage } from "@/components/layout/language-provider";
import { TranslationToggle } from "@/components/translations/translation-toggle";
import type { Language } from "@/lib/language/language";

export type DescriptionText = {
  original: string | null;
  translation?: string | null;
  originalLanguage?: Language;
};

export function TranslatableDescription({ content, className, toggleClassName }: {
  content: DescriptionText;
  className?: string;
  toggleClassName?: string;
}) {
  const language = useLanguage();
  const [original, setOriginal] = useState(false);
  const showingTranslation = !!content.translation && !original;
  if (!content.original?.trim()) return null;

  return (
    <>
      <p className={className} lang={showingTranslation ? language : content.originalLanguage}>
        {showingTranslation ? content.translation : content.original}
      </p>
      {content.translation ? (
        <TranslationToggle showOriginal={original} onToggle={() => setOriginal((shown) => !shown)} className={toggleClassName ?? "mt-1"} />
      ) : null}
    </>
  );
}
