import {
  Archive,
  CalendarDays,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from "lucide-react";
import type { Metadata } from "next";

import { getUiMessages, getLanguage } from "@/lib/language/server";
import { AccountLinkCard } from "@/components/account/account-link-card";
import { AccountMessagesCard } from "@/components/chat/account-messages-card";
import { StudentPublicationControl } from "@/components/student/student-publication-control";
import { StudentProfileRefreshControl } from "@/components/student/student-profile-refresh-control";
import { Card, CardContent } from "@/components/ui/card";
import { UserRole } from "@/generated/prisma/enums";
import { redirect } from "next/navigation";
import { missingAccountPolicy } from "@/lib/account/policy-confirmation-service";
import { requireAccountPageSession } from "@/lib/account/account-page-session";
import { listAppointmentsForUser } from "@/lib/appointments/appointment-service";
import { formatUnreadAppointmentNotifications } from "@/lib/appointments/appointment-notification-label";
import { patientProfileImageUrl } from "@/lib/patient/patient-profile-image";
import { unreadChatCount } from "@/lib/chat/service";
import { prisma } from "@/lib/prisma";
import { studentProfileImageUrl } from "@/lib/student-profile/student-profile-image";
import { getStudentPublicationReadiness } from "@/lib/student-publication/student-publication-readiness";

export async function generateMetadata(): Promise<Metadata> {
  const ui = await getUiMessages();
  return {
  title: ui("Contul meu"),
  description: ui("Gestionează contul tău Universident."),
};
}

function resourceCountLabel(
  count: number,
  singularLabel: string,
  pluralLabel: string,
) {
  return count === 1 ? `1 ${singularLabel}` : `${count} ${pluralLabel}`;
}

function compactBio(bio?: string | null) {
  if (!bio?.trim()) return null;
  const normalized = bio.trim().replace(/\s+/g, " ");
  return normalized.length > 180
    ? `${normalized.slice(0, 177).trimEnd()}...`
    : normalized;
}

export default async function AccountPage() {
  const language = await getLanguage();
  const ui = await getUiMessages();
  const session = await requireAccountPageSession();
  if (await missingAccountPolicy(session.user)) redirect("/confirma-reguli");
  const isStudent = session.user.role === UserRole.STUDENT;
  const isPatient = session.user.role === UserRole.PATIENT;
  const appointmentData =
    session.user.role === UserRole.PATIENT || session.user.role === UserRole.STUDENT
      ? await listAppointmentsForUser(session.user.id, session.user.role)
      : null;

  const unreadMessages = isStudent || isPatient ? await unreadChatCount(session.user) : 0;

  const studentData = isStudent
    ? await (async () => {
      const profile = await prisma.studentProfile.findUnique({
        where: { userId: session.user.id },
        select: {
          id: true,
          university: true,
          studyYear: true,
          bio: true,
          lastRefreshedAt: true,
          profileImage: { select: { id: true, updatedAt: true } },
        },
      });

      if (!profile) {
        return {
          profile: null,
          activeTreatments: 0,
          activeLocations: 0,
          archivedTreatments: 0,
          archivedLocations: 0,
        };
      }

      const activeTreatments = await prisma.studentTreatment.count({
        where: {
          studentProfileId: profile.id,
          deletedAt: null,
        },
      });
      const activeLocations = await prisma.studentLocation.count({
        where: {
          studentProfileId: profile.id,
          deletedAt: null,
        },
      });
      const archivedTreatments = await prisma.studentTreatment.count({
        where: { studentProfileId: profile.id, deletedAt: { not: null } },
      });
      const archivedLocations = await prisma.studentLocation.count({
        where: { studentProfileId: profile.id, deletedAt: { not: null } },
      });

      return {
        profile,
        activeTreatments,
        activeLocations,
        archivedTreatments,
        archivedLocations,
      };
    })()
    : null;

  const profileCompletion = !studentData?.profile
    ? ui("Profil necompletat")
    : ui("Profil complet");
  const patientImage = isPatient
    ? await prisma.patientProfileImage.findFirst({
        where: { patientProfile: { userId: session.user.id } },
        select: { id: true, updatedAt: true },
      })
    : null;
  const profileImageUrl = isStudent
    ? studentProfileImageUrl(studentData?.profile?.profileImage)
    : patientProfileImageUrl(patientImage);
  const studentBio = compactBio(studentData?.profile?.bio);
  const patientBio = compactBio(appointmentData?.patientProfile?.bio);
  const publication = isStudent
    ? await getStudentPublicationReadiness(session.user.id)
    : null;

  const securityCard = (
    <AccountLinkCard
      href="/cont/securitate"
      icon={ShieldCheck}
      title={ui("Securitatea contului")}
    />
  );

  return (
    <main id="main-content" className="app-page flex flex-1 justify-center px-4 py-10 sm:px-6 sm:py-16">
      <div className="w-full max-w-6xl space-y-4">
        <header className="dashboard-heading flex items-center gap-3 pb-5">
          {!isStudent && !isPatient ? (
            <span className="inline-flex size-10 items-center justify-center rounded-full border bg-card">
              <UserRound className="size-5" aria-hidden="true" />
            </span>
          ) : null}
          <h1 className="text-3xl font-semibold tracking-tight">
            {ui("Bun venit,")}{" "}{session.user.name}
          </h1>
        </header>

        {studentData ? (
          <section aria-label={ui("Profil profesional")} className="space-y-4">
            <AccountLinkCard
              href="/cont/profil-student"
              avatarUrl={profileImageUrl}
              title={session.user.name}
              status={profileCompletion}
              statusVariant={
                profileCompletion === ui("Profil complet") ? "success" : "default"
              }
            >
              {studentData.profile ? (
                <div className={studentBio ? "grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start" : undefined}>
                  {studentBio ? <p className="min-w-0 text-muted-foreground [overflow-wrap:anywhere]">{studentBio}</p> : null}
                  <dl className={`grid grid-cols-2 gap-4 ${studentBio ? "sm:border-l sm:pl-5" : "sm:w-fit"}`}>
                    <div>
                      <dt className="text-xs text-muted-foreground">{ui("Universitate")}</dt>
                      <dd className="font-medium">{studentData.profile.university}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">{ui("An de studiu")}</dt>
                      <dd className="font-medium">{ui("Anul")}{" "}{studentData.profile.studyYear}</dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <p className="text-muted-foreground">
                  {ui("Completează universitatea, anul de studiu și descrierea profesională.")}
                </p>
              )}
            </AccountLinkCard>

            <Card>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border bg-muted/30">
                    <RefreshCw className="size-4" aria-hidden="true" />
                  </span>
                  <h2 className="min-w-0 font-semibold">{ui("Actualizarea profilului")}</h2>
                </div>
                <StudentProfileRefreshControl
                  hasProfile={Boolean(studentData.profile)}
                  isPublished={publication?.isPublished ?? false}
                  initialLastRefreshedAt={studentData.profile?.lastRefreshedAt?.toISOString() ?? null}
                  initialNow={new Date().toISOString()}
                />
              </CardContent>
            </Card>

            <div className="grid gap-4">
              <Card>
                <CardContent>
                  {publication ? (
                    <StudentPublicationControl
                      className="border-t-0 pt-0"
                      initialState={{
                        isPublished: publication.isPublished,
                        isPubliclyVisible: publication.isPubliclyVisible,
                        canPublish: publication.canPublish,
                        publicPath: publication.publicSlug
                          ? `/studenti/${publication.publicSlug}`
                          : null,
                        missingRequirements: publication.missingRequirements,
                      }}
                    />
                  ) : null}
                </CardContent>
              </Card>

              {securityCard}

            </div>
          </section>
        ) : null}

        {isStudent || isPatient ? (
          <section aria-label={ui("Mesajele contului")}>
            <AccountMessagesCard initialCount={unreadMessages} />
          </section>
        ) : null}

        {appointmentData ? (
          <section aria-label={ui("Programările contului")} className="grid gap-4">
            <AccountLinkCard
              href="/cont/programari"
              icon={CalendarDays}
              title={ui("Programările mele")}
              emphasized={appointmentData.unreadNotificationCount > 0}
              prefetch={false}
            >
              <div className="space-y-1">
                <p
                  className={
                    appointmentData.unreadNotificationCount > 0
                      ? "font-semibold text-primary"
                      : "font-medium"
                  }
                >
                  {formatUnreadAppointmentNotifications(
                    appointmentData.unreadNotificationCount, language,
                  )}
                </p>
              </div>
            </AccountLinkCard>
          </section>
        ) : null}

        {studentData ? (
          <section aria-label={ui("Calendar și disponibilitate")}>
            <AccountLinkCard
              href="/cont/calendar"
              icon={CalendarDays}
              title={ui("Calendar și disponibilitate")}
            />
          </section>
        ) : null}

        {studentData ? (
          <section
            aria-label={ui("Administrare profesională")}
            className="grid gap-4 md:grid-cols-2"
          >
            <AccountLinkCard
              href="/cont/tratamente"
              icon={Stethoscope}
              title={ui("Tratamente")}
            >
              <p className="font-medium">
                {resourceCountLabel(
                  studentData.activeTreatments,
                  ui("tratament"),
                  ui("tratamente"),
                )}
              </p>
            </AccountLinkCard>
            <AccountLinkCard
              href="/cont/locatii"
              icon={MapPin}
              title={ui("Locații")}
            >
              <p className="font-medium">
                {resourceCountLabel(
                  studentData.activeLocations,
                  ui("locație"),
                  ui("locații"),
                )}
              </p>
            </AccountLinkCard>
          </section>
        ) : null}

        {!isStudent && appointmentData ? (
          <section
            aria-label={ui("Profil și detalii cont")}
            className="grid gap-4 md:grid-cols-2"
          >
            <AccountLinkCard
              href="/cont/profil-pacient"
              avatarUrl={profileImageUrl}
              title={session.user.name}
              status={
                appointmentData.patientProfile?.dateOfBirth
                  ? ui("Profil complet")
                  : ui("Profil incomplet")
              }
              statusVariant={
                appointmentData.patientProfile?.dateOfBirth
                  ? "success"
                  : "default"
              }
            >
              {patientBio ? <p className="text-muted-foreground [overflow-wrap:anywhere]">{patientBio}</p> : null}
            </AccountLinkCard>

            {securityCard}
          </section>
        ) : null}

        {studentData ? (
          <section aria-label={ui("Resurse arhivate")}>
            <AccountLinkCard
              href="/cont/resurse-arhivate"
              icon={Archive}
              title={ui("Resurse arhivate")}
            >
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <span>
                  {resourceCountLabel(
                    studentData.archivedTreatments,
                    ui("tratament"),
                    ui("tratamente"),
                  )}
                </span>
                <span>
                  {resourceCountLabel(
                    studentData.archivedLocations,
                    ui("locație"),
                    ui("locații"),
                  )}
                </span>
              </div>
            </AccountLinkCard>
          </section>
        ) : null}
      </div>
    </main>
  );
}
