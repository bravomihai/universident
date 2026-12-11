import type { Metadata } from "next";
import Link from "@/components/navigation/app-link";
import { notFound } from "next/navigation";

import { getUiMessages, getLanguage } from "@/lib/language/server";
import { TranslatableDescription } from "@/components/translations/translatable-description";
import { ProfileReviewList } from "@/components/reviews/profile-review-list";
import { RatingSummaryLink } from "@/components/reviews/rating-summary";
import { SchedulingReputationCard } from "@/components/reviews/scheduling-reputation-card";
import { BackLink } from "@/components/ui/back-link";
import { Button } from "@/components/ui/button";
import { ProfileAvatar } from "@/components/ui/profile-avatar";
import { UserRole } from "@/generated/prisma/enums";
import { requireAccountPageSession } from "@/lib/account/account-page-session";
import { ageOnDate } from "@/lib/availability/bucharest-time";
import { patientProfileAccessWhere } from "@/lib/patient/patient-profile-access";
import { patientProfileImageUrl } from "@/lib/patient/patient-profile-image";
import { prisma } from "@/lib/prisma";
import { formatLateCancellationReputation } from "@/lib/appointments/patient-reputation-label";
import { loadContentTranslations } from "@/lib/translations/content";
import { getPublishedProfileReviews } from "@/lib/reviews/profile-review-service";

export async function generateMetadata(): Promise<Metadata> {
  const ui = await getUiMessages();
  return { title: ui("Profil pacient") };
}
type Props = { params: Promise<{ patientSlug: string }> };

export default async function PatientReviewsProfilePage({ params }: Props) {
  const language = await getLanguage();
  const ui = await getUiMessages();
  const session = await requireAccountPageSession();
  const { patientSlug } = await params;
  const patient = await prisma.patientProfile.findFirst({
    where: {
      profileSlug: patientSlug,
      ...patientProfileAccessWhere(session.user),
      user: { emailVerified: true },
    },
    select: {
      id: true,
      profileSlug: true,
      dateOfBirth: true,
      bio: true,
      profileImage: { select: { id: true, updatedAt: true } },
      user: { select: { id: true, name: true } },
    },
  });
  if (!patient) notFound();

  const isOwner = session.user.role === UserRole.PATIENT && patient.user.id === session.user.id;

  const [reviewData, recentConfirmedAppointments, [bio]] = await Promise.all([
    getPublishedProfileReviews(patient.user.id, "PATIENT"),
    prisma.appointment.findMany({
      where: { patientProfileId: patient.id, confirmedAt: { not: null } },
      orderBy: { scheduledStartsAt: "desc" },
      take: 10,
      select: { isLateCancellation: true },
    }),
    loadContentTranslations([{ field: "patientProfileId", id: patient.id, original: patient.bio }], language),
  ]);
  const lateCancellationsLast10 = recentConfirmedAppointments.filter(
    (appointment) => appointment.isLateCancellation,
  ).length;
  const age = patient.dateOfBirth ? ageOnDate(patient.dateOfBirth, new Date()) : null;

  return (
    <main id="main-content" className="app-page flex flex-1 justify-center px-4 py-10 sm:px-6 sm:py-16">
      <div className="w-full max-w-5xl space-y-8">
        <header className="space-y-3">
          <div className="flex items-center gap-4">
            <ProfileAvatar
              name={patient.user.name}
              imageUrl={patientProfileImageUrl(patient.profileImage)}
              className="size-20 text-xl"
            />
            <div className="min-w-0">
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{patient.user.name}</h1>
              {age !== null ? <p className="mt-1 text-muted-foreground">{age}{" "}{ui("ani")}</p> : null}
            </div>
          </div>
          <RatingSummaryLink summary={reviewData.summary} href="#recenzii" />
          {isOwner ? <Button asChild variant="outline" size="sm"><Link href="/cont/profil-pacient">{ui("Editează profilul")}</Link></Button> : null}
        </header>

        {bio.original ? (
          <section aria-labelledby="patient-profile-bio" className="card-adjacent max-w-3xl">
            <h2 id="patient-profile-bio" className="text-xl font-semibold">{ui("Despre pacient")}</h2>
            <TranslatableDescription key={language} content={bio} className="mt-3 whitespace-pre-line text-muted-foreground" />
          </section>
        ) : null}

        <SchedulingReputationCard
          count={lateCancellationsLast10}
          description={ui("Sunt luate în calcul ultimele 10 programări confirmate.")}
          value={formatLateCancellationReputation(lateCancellationsLast10, language)}
        />

        <ProfileReviewList data={reviewData} descriptionPending={bio.pending} title={ui("Recenziile pacientului")} />
      </div>
    </main>
  );
}
