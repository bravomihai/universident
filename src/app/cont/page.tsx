import {
  CalendarDays,
  MapPin,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from "lucide-react";
import type { Metadata } from "next";

import { getUiMessages } from "@/lib/language/server";
import { AccountLinkCard } from "@/components/account/account-link-card";
import { AccountMessagesCard } from "@/components/chat/account-messages-card";
import Link from "@/components/navigation/app-link";
import { StudentProfileRefreshControl } from "@/components/student/student-profile-refresh-control";
import { Card, CardContent } from "@/components/ui/card";
import { NavigationChevron } from "@/components/ui/navigation-chevron";
import { UserRole } from "@/generated/prisma/enums";
import { redirect } from "next/navigation";
import { missingAccountPolicy } from "@/lib/account/policy-confirmation-service";
import { requireAccountPageSession } from "@/lib/account/account-page-session";
import { listAppointmentsForUser } from "@/lib/appointments/appointment-service";
import { unreadChatCount } from "@/lib/chat/service";
import { prisma } from "@/lib/prisma";
import { getStudentPublicationReadiness } from "@/lib/student-publication/student-publication-readiness";

export async function generateMetadata(): Promise<Metadata> {
  const ui = await getUiMessages();
  return {
  title: ui("Contul meu"),
  description: ui("Gestionează contul tău Universident."),
};
}

export default async function AccountPage() {
  const ui = await getUiMessages();
  const session = await requireAccountPageSession();
  if (await missingAccountPolicy(session.user)) redirect("/confirma-reguli");
  const isStudent = session.user.role === UserRole.STUDENT;
  const isPatient = session.user.role === UserRole.PATIENT;
  const appointmentData =
    session.user.role === UserRole.PATIENT || session.user.role === UserRole.STUDENT
      ? await listAppointmentsForUser(session.user.id, session.user.role)
      : null;
  const unreadAppointmentCount = appointmentData?.unreadNotificationCount ?? 0;
  const hasUnreadAppointments = unreadAppointmentCount > 0;

  const unreadMessages = isStudent || isPatient ? await unreadChatCount(session.user) : 0;

  const studentProfile = isStudent
    ? await prisma.studentProfile.findUnique({
        where: { userId: session.user.id },
        select: { lastRefreshedAt: true },
      })
    : null;

  const studentProfileComplete = Boolean(studentProfile);
  const patientProfileComplete = Boolean(appointmentData?.patientProfile?.dateOfBirth);
  const publication = isStudent
    ? await getStudentPublicationReadiness(session.user.id)
    : null;
  const needsPublication = publication && !publication.isPubliclyVisible;

  const securityCard = (
    <AccountLinkCard
      href="/cont/securitate"
      icon={ShieldCheck}
      title={ui("Securitate")}
    />
  );

  return (
    <main id="main-content" className="app-page flex justify-center px-4 sm:px-6">
      <div className="w-full max-w-6xl space-y-4">
        <h1 className="sr-only">{ui("Cont")}</h1>

        {isStudent ? (
          <section
            aria-label={ui("Profil profesional")}
            className={`grid gap-4 ${needsPublication ? "md:grid-rows-[1fr_auto_1fr_auto]" : "md:grid-rows-[1fr_1fr_auto]"}`}
          >
            <AccountLinkCard
              href="/cont/profil-student"
              icon={UserRound}
              title={ui("Profil")}
              profileStatus={{
                complete: studentProfileComplete,
                label: ui(studentProfileComplete ? "Profil complet" : "Profil necompletat"),
              }}
            />

            {needsPublication ? (
              <p className="px-4 text-sm">
                <Link
                  href="/cont/profil-student#vizibilitate-publica"
                  className="group font-medium underline underline-offset-4"
                >
                  {publication.canPublish && !publication.isPublished
                    ? ui("Publică profilul")
                    : ui("Verifică cerințele de publicare")}{" "}
                  <NavigationChevron className="inline-block align-middle" />
                </Link>
              </p>
            ) : null}

            <Card className="justify-center">
              <CardContent>
                <StudentProfileRefreshControl
                  hasProfile={studentProfileComplete}
                  isPublished={publication?.isPublished ?? false}
                  initialLastRefreshedAt={studentProfile?.lastRefreshedAt?.toISOString() ?? null}
                  initialNow={new Date().toISOString()}
                />
              </CardContent>
            </Card>

            {securityCard}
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
              title={ui("Programări")}
              emphasized={hasUnreadAppointments}
              iconBadge={hasUnreadAppointments ? {
                count: unreadAppointmentCount,
                label: unreadAppointmentCount === 1
                  ? ui("O notificare nouă")
                  : ui("{0} notificări noi", unreadAppointmentCount),
              } : undefined}
              prefetch={false}
            />
          </section>
        ) : null}

        {isStudent ? (
          <section aria-label={ui("Calendar")}>
            <AccountLinkCard
              href="/cont/calendar"
              icon={CalendarDays}
              title={ui("Calendar")}
            />
          </section>
        ) : null}

        {isStudent ? (
          <section
            aria-label={ui("Administrare profesională")}
            className="grid gap-4 md:grid-cols-2"
          >
            <AccountLinkCard
              href="/cont/tratamente"
              icon={Stethoscope}
              title={ui("Tratamente")}
            />
            <AccountLinkCard
              href="/cont/locatii"
              icon={MapPin}
              title={ui("Locații")}
            />
          </section>
        ) : null}

        {!isStudent && appointmentData ? (
          <section
            aria-label={ui("Profil și detalii cont")}
            className="grid gap-4"
          >
            <AccountLinkCard
              href="/cont/profil-pacient"
              icon={UserRound}
              title={ui("Profil")}
              profileStatus={{
                complete: patientProfileComplete,
                label: ui(patientProfileComplete ? "Profil complet" : "Profil incomplet"),
              }}
            />

            {securityCard}
          </section>
        ) : null}
      </div>
    </main>
  );
}
