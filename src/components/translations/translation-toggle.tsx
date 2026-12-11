"use client";

import { useTranslations } from "@/components/layout/language-provider";
import { cn } from "@/lib/utils";

export function TranslationToggle({ showOriginal, onToggle, className }: {
  showOriginal: boolean;
  onToggle: () => void;
  className?: string;
}) {
  const t = useTranslations();
  return (
    <button
      type="button"
      className={cn("block rounded-sm text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring", className)}
      onClick={onToggle}
    >
      {showOriginal
        ? t("Tradu în română", "Translate to English", "Traduire en français")
        : t("Vezi originalul", "See original", "Voir l’original")}
    </button>
  );
}
