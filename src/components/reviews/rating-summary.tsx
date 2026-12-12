"use client";

import { useLanguage, useTranslations } from "@/components/layout/language-provider";
import { languageLocale } from "@/lib/language/language";
import { Star } from "lucide-react";

import Link from "@/components/navigation/app-link";

import { Button } from "@/components/ui/button";
import { completedAppointmentCountLabel } from "@/lib/public-students/public-student-directory-order";
import { cn } from "@/lib/utils";

export type RatingSummaryValue = {
  averageRating: number | null;
  reviewCount: number;
};

export function RatingStars({
  averageRating,
  reviewCount,
  completedAppointmentsCount = null,
  showAverageRating = true,
  showReviewCount = true,
  className,
}: RatingSummaryValue & {
  completedAppointmentsCount?: number | null;
  showAverageRating?: boolean;
  showReviewCount?: boolean;
  className?: string;
}) {
  const language = useLanguage();
  const t = useTranslations();
  const halfStars = Math.round((averageRating ?? 0) * 2);
  const averageLabel = reviewCount > 0 && averageRating !== null
    ? new Intl.NumberFormat(language === "ro" ? "en-GB" : languageLocale[language], {
        minimumFractionDigits: 1, maximumFractionDigits: 1,
      }).format(averageRating)
    : undefined;
  const reviewLabel = reviewCount === 1
    ? t("1 recenzie", "1 review", "1 avis")
    : t(`${reviewCount} recenzii`, `${reviewCount} reviews`, `${reviewCount} avis`);
  const ratingLabel = [
    showAverageRating ? averageLabel : null,
    showReviewCount ? reviewLabel : null,
  ].filter(Boolean).join(" · ");
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-2", className)}>
      <span
        role="img"
        className="inline-flex shrink-0 items-center gap-0.5 text-lg text-orange-500"
        aria-label={averageLabel
          ? t(`${averageLabel} din 5 stele`, `${averageLabel} out of 5 stars`, `${averageLabel} étoiles sur 5`)
          : t("Fără recenzii", "No reviews", "Aucun avis")}
      >
        {Array.from({ length: 5 }, (_, index) => {
          const fill = halfStars - index * 2;
          return (
            <span key={index} className="relative size-[1em]" aria-hidden="true">
              <Star className={cn("size-full", fill >= 2 && "fill-current")} />
              {fill === 1 ? (
                <Star className="absolute inset-0 size-full fill-current [clip-path:inset(0_50%_0_0)]" />
              ) : null}
            </span>
          );
        })}
      </span>
      {ratingLabel || completedAppointmentsCount !== null ? (
        <span className="text-sm font-medium">
          {ratingLabel}
          {completedAppointmentsCount !== null ? (
            <span>{ratingLabel ? " ·\u00a0" : null}{completedAppointmentCountLabel(completedAppointmentsCount, language)}</span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}

export function RatingSummaryLink({
  summary,
  completedAppointmentsCount,
  showReviewCount,
  href,
  className,
}: {
  summary: RatingSummaryValue;
  completedAppointmentsCount?: number | null;
  showReviewCount?: boolean;
  href: string;
  className?: string;
}) {
  const t = useTranslations();
  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      <RatingStars {...summary} completedAppointmentsCount={completedAppointmentsCount} showReviewCount={showReviewCount} />
      <Button asChild variant="outline" size="sm">
        <Link href={href}>{t("Vezi recenziile", "Read reviews", "Lire les avis")}</Link>
      </Button>
    </div>
  );
}
