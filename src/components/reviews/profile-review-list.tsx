import { languageLocale } from "@/lib/language/language";
import { treatmentSnapshotName } from "@/lib/language/treatments";
import { getTranslations, getLanguage } from "@/lib/language/server";
import Link from "@/components/navigation/app-link";

import { TranslationRefresh } from "@/components/translations/translation-refresh";
import { loadContentTranslations } from "@/lib/translations/content";
import { ExpandableReviewComment } from "@/components/reviews/expandable-review-comment";
import { Card, CardContent } from "@/components/ui/card";
import { ProfileAvatar } from "@/components/ui/profile-avatar";
import type { ProfileReviewData } from "@/lib/reviews/profile-review-service";

export async function ProfileReviewList({
  data,
  title,
  showDescription = true,
  descriptionPending = false,
}: {
  data: ProfileReviewData;
  title?: string;
  showDescription?: boolean;
  descriptionPending?: boolean;
}) {
  const t = await getTranslations();
  const language = await getLanguage();
  const comments = await loadContentTranslations(data.reviews.map((review) => ({
    field: "reviewId", id: review.id, original: review.comment,
  })), language);
  const pending = descriptionPending || comments.some((comment) => comment.pending);
  const reviewDateFormatter = new Intl.DateTimeFormat(languageLocale[language], { timeZone: "Europe/Bucharest", day: "numeric", month: "short", year: "numeric" });
  return (
    <section id="recenzii" aria-labelledby="profile-reviews-title" className="scroll-mt-24 space-y-3">
      {pending ? <TranslationRefresh key={language} /> : null}
      <div className="card-adjacent">
        <h2 id="profile-reviews-title" className="text-2xl font-semibold tracking-tight">{title ?? t("Recenzii", "Reviews", "Avis")}</h2>
        {showDescription ? (
          <p className="mt-1 text-sm text-muted-foreground">
            {t("Sunt afișate numai recenziile verificate, publicate după ce au răspuns ambele persoane.", "Verified reviews appear once both people have submitted theirs.", "Les avis vérifiés sont publiés une fois que les deux personnes ont répondu.")}
          </p>
        ) : null}
      </div>
      {data.reviews.length ? (
        <div className="grid items-start gap-3 md:grid-cols-2">
          {data.reviews.map((review, index) => (
            <Card key={review.id} size="sm" className="self-start py-3">
              <CardContent className="space-y-2 px-4">
                <div className="flex items-start gap-3">
                  <ProfileAvatar
                    name={review.reviewerLabel}
                    imageUrl={review.reviewerImageUrl}
                    className="size-10 text-sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                      {review.reviewerHref ? (
                        <Link href={review.reviewerHref} className="min-w-0 break-words font-semibold hover:underline">
                          {review.reviewerLabel}
                        </Link>
                      ) : <p className="min-w-0 break-words font-semibold">{review.reviewerLabel}</p>}
                      <span className="shrink-0 tracking-wider text-orange-500" aria-label={t(`${review.rating} din 5 stele`, `${review.rating} out of 5 stars`, `${review.rating} étoiles sur 5`)}>
                        {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {treatmentSnapshotName(review.treatmentName, language)} · {reviewDateFormatter.format(review.appointmentDate)}
                    </p>
                  </div>
                </div>
                {review.comment ? (
                  <ExpandableReviewComment key={language} comment={review.comment} translation={comments[index].translation} originalLanguage={comments[index].originalLanguage} />
                ) : (
                  <p className="text-sm text-muted-foreground">{t("Rating fără comentariu.", "Rating without a comment.", "Note sans commentaire.")}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">{t("Nu există încă recenzii publicate.", "No reviews have been published yet.", "Aucun avis n’a encore été publié.")}</p>
      )}
    </section>
  );
}
