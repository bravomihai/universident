"use client";

import { useLanguage, useTranslations } from "@/components/layout/language-provider";
import { useState } from "react";
import { TranslationToggle } from "@/components/translations/translation-toggle";

import type { Language } from "@/lib/language/language";
import { cn } from "@/lib/utils";

export function ExpandableReviewComment({
  comment,
  translation = null,
  originalLanguage,
  className,
}: {
  comment: string;
  translation?: string | null;
  originalLanguage?: Language;
  className?: string;
}) {
  const t = useTranslations();
  const language = useLanguage();
  const [showOriginal, setShowOriginal] = useState(false);
  const showTranslation = translation !== null && !showOriginal;
  const [expanded, setExpanded] = useState(false);
  const normalizedComment = (showTranslation ? translation : comment).trim();
  const isExpandable =
    normalizedComment.length > 180 || normalizedComment.split("\n").length > 3;

  return (
    <div className={cn("space-y-1.5", className)}>
      <p
        lang={showTranslation ? language : originalLanguage}
        className={cn(
          "whitespace-pre-line text-sm text-muted-foreground",
          isExpandable && !expanded && "line-clamp-3",
        )}
      >
        {normalizedComment}
      </p>
      {isExpandable ? (
        <button
          type="button"
          className="rounded-sm text-xs font-medium text-primary underline-offset-4 transition hover:underline focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
        >
          {expanded ? t("Restrânge recenzia", "Collapse review", "Réduire l’avis") : t("Vezi recenzia completă", "Read full review", "Lire l’avis complet")}
        </button>
      ) : null}
      {translation ? (
        <TranslationToggle showOriginal={showOriginal} onToggle={() => setShowOriginal((current) => !current)} />
      ) : null}
    </div>
  );
}
