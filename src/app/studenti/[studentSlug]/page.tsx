import { Clock3, GraduationCap } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PublicStudentAvatar } from "@/components/public-students/public-student-avatar";
import { PublicStudentLocationCard } from "@/components/public-students/public-student-location-card";
import { CancellationReputationLabel } from "@/components/reviews/cancellation-reputation-label";
import { ProfileReviewList } from "@/components/reviews/profile-review-list";
import { RatingStars } from "@/components/reviews/rating-summary";
import { TranslatableDescription } from "@/components/translations/translatable-description";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { formatStudentCancellationReputation } from "@/lib/appointments/student-reputation-label";
import { getPublicStudentProfile } from "@/lib/public-students/public-student-service";
import { getSeoStudentProfile } from "@/lib/seo/public-data";
import { studentProfileMetadata } from "@/lib/seo/metadata";
import { StructuredData } from "@/components/seo/structured-data";
import { studentProfileStructuredData } from "@/lib/seo/structured-data";
import { studentStudyDescription } from "@/lib/seo/public-answers";
import { isPublicDeployment } from "@/lib/seo/config";
import { getLanguage } from "@/lib/language/server";
import { translator } from "@/lib/language/language";
import { catalogDescriptionText, treatmentName } from "@/lib/language/treatments";

type PublicStudentProfilePageProps = {
  params: Promise<{ studentSlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const catalogSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function singleSlugQueryValue(value: string | string[] | undefined) {
  if (typeof value !== "string") return "";

  const slug = value.trim();
  return slug.length <= 120 && catalogSlugPattern.test(slug) ? slug : "";
}

export async function generateMetadata({
  params,
}: PublicStudentProfilePageProps): Promise<Metadata> {
  const { studentSlug } = await params;
  return studentProfileMetadata(await getSeoStudentProfile(studentSlug), await getLanguage());
}

export default async function PublicStudentProfilePage({
  params,
  searchParams,
}: PublicStudentProfilePageProps) {
  const language = await getLanguage();
  const t = translator(language);
  const [{ studentSlug }, query] = await Promise.all([params, searchParams]);
  const profile = await getPublicStudentProfile(studentSlug, language);

  if (!profile) notFound();

  const seoProfile = isPublicDeployment() ? await getSeoStudentProfile(studentSlug) : null;

  const treatmentSlug = singleSlugQueryValue(query.tratament);
  const citySlug = singleSlugQueryValue(query.oras);
  const highlightedTreatment = profile.treatments.find(
    (treatment) =>
      treatment.slug === treatmentSlug &&
      treatment.locations.some((location) => location.city.slug === citySlug),
  );
  const orderedTreatments = highlightedTreatment
    ? [
        highlightedTreatment,
        ...profile.treatments.filter(
          (treatment) => treatment.slug !== highlightedTreatment.slug,
        ),
      ]
    : profile.treatments;

  return (
    <main id="main-content" className="app-page flex flex-1 justify-center px-4 py-10 sm:px-6 sm:py-16">
      <StructuredData data={studentProfileStructuredData(seoProfile, language)} />
      <div className="w-full max-w-6xl space-y-8">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <PublicStudentAvatar
            name={profile.name}
            imageUrl={profile.imageUrl}
            className="size-20 text-xl"
          />
          <div className="min-w-0 space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {profile.name}
            </h1>
            <p className="flex items-start gap-2 text-muted-foreground">
              <GraduationCap className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              <span>
                {t(studentStudyDescription(profile.university, profile.studyYear),
                  `Dental student, year ${profile.studyYear} at ${profile.university}.`,
                  `Étudiant en médecine dentaire, année ${profile.studyYear} à ${profile.university}.`)}
              </span>
            </p>
            <RatingStars {...profile.reviewData.summary} completedAppointmentsCount={profile.completedAppointmentsCount} />
            <div>
              <CancellationReputationLabel
                count={profile.cancellationsLast10}
                value={formatStudentCancellationReputation(profile.cancellationsLast10, language)}
              />
            </div>
          </div>
        </header>

        {profile.bio ? (
          <section aria-labelledby="public-profile-bio" className="max-w-3xl space-y-3">
            <h2 id="public-profile-bio" className="card-adjacent text-2xl font-semibold tracking-tight">
              {t("Despre student", "About the student", "À propos de l’étudiant")}
            </h2>
            <Card size="sm">
              <CardContent>
                <TranslatableDescription key={language} content={profile.bioContent ?? { original: profile.bio }}
                  className="whitespace-pre-line break-words text-base text-muted-foreground" />
              </CardContent>
            </Card>
          </section>
        ) : null}

        <ProfileReviewList data={profile.reviewData} showDescription={false} descriptionPending={profile.translationPending} />

        <section id="tratamente" aria-labelledby="public-profile-treatments" className="scroll-mt-24 space-y-5">
          <h2 id="public-profile-treatments" className="card-adjacent text-2xl font-semibold tracking-tight">
            {t("Tratamente și locații", "Treatments and locations", "Soins et lieux de pratique")}
          </h2>

          <div className="grid gap-5 lg:grid-cols-2">
            {orderedTreatments.map((treatment) => {
              const name = treatmentName(treatment, language);
              const isHighlighted = treatment.slug === highlightedTreatment?.slug;

              return (
                <Card
                  key={treatment.slug}
                  className={isHighlighted ? "ring-2 ring-primary/60" : undefined}
                >
                  <CardHeader>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold">{name}</h3>
                        {isHighlighted ? (
                          <p className="mt-1 text-xs font-medium text-primary">
                            {t("Tratamentul din căutarea ta", "Treatment from your search", "Soin de votre recherche")}
                          </p>
                        ) : null}
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Clock3 className="size-4" aria-hidden="true" />
                        {treatment.durationMinutes} min
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <div>
                      <TranslatableDescription key={language}
                        content={treatment.descriptionContent?.original ? treatment.descriptionContent : catalogDescriptionText(treatment, language)}
                        className="whitespace-pre-line break-words text-sm text-muted-foreground" />
                    </div>

                    <ul className="space-y-3">
                      {treatment.locations.map((location) => (
                        <li key={location.routeKey}>
                          <PublicStudentLocationCard
                            studentSlug={profile.publicSlug}
                            treatmentSlug={treatment.slug}
                            treatmentName={name}
                            location={location}
                            university={profile.university}
                            language={language}
                          />
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          {orderedTreatments.length === 0 ? (
            <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">
              {t("Nu există momentan tratamente cu ore libere în următoarele 60 de zile.", "No treatments have available times in the next 60 days.", "Aucun soin n’a de créneau disponible dans les 60 prochains jours.")}
            </p>
          ) : null}
        </section>

      </div>
    </main>
  );
}
