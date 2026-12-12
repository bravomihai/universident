import { languageLocale } from "@/lib/language/language";
import { treatmentSnapshotName } from "@/lib/language/treatments";
import { Check, History, Stethoscope } from "lucide-react";
import type { Metadata } from "next";
import Link from "@/components/navigation/app-link";
import { notFound } from "next/navigation";

import { getUiMessages, getLanguage } from "@/lib/language/server";
import { AppointmentActions } from "@/components/appointments/appointment-actions";
import { AppointmentInformationGrid } from "@/components/appointments/appointment-information-grid";
import { AppointmentStatusBadge } from "@/components/appointments/appointment-status-badge";
import { ExpandableReviewComment } from "@/components/reviews/expandable-review-comment";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { clickableCardLinkClassName } from "@/components/ui/clickable-card-styles";
import { NavigationChevron } from "@/components/ui/navigation-chevron";
import { UserRole } from "@/generated/prisma/enums";
import { requireAccountPageSession } from "@/lib/account/account-page-session";
import { appointmentCounterpart } from "@/lib/appointments/appointment-card-data";
import { getAppointmentForUser } from "@/lib/appointments/appointment-service";
import {
  countLatePatientCancellations,
  countStudentCancellations,
  recentPatientCancellationRecords,
  recentStudentCancellationRecords,
} from "@/lib/appointments/cancellation-reputation";
import {
  appointmentDisplayStatus,
  appointmentNeedsAttention,
  hasAppointmentReview,
} from "@/lib/appointments/appointment-presentation";
import { TranslationRefresh } from "@/components/translations/translation-refresh";
import { loadContentTranslations } from "@/lib/translations/content";
import { prisma } from "@/lib/prisma";

export async function generateMetadata(): Promise<Metadata> {
  const ui = await getUiMessages();
  return { title: ui("Detalii programare") };
}
type Props = { params: Promise<{ appointmentSlug: string }> };

export default async function AppointmentDetailPage({ params }: Props) {
  const language = await getLanguage();
  const ui = await getUiMessages();
  const session = await requireAccountPageSession();
  if (session.user.role !== UserRole.PATIENT && session.user.role !== UserRole.STUDENT) {
    notFound();
  }

  const { appointmentSlug } = await params;
  const appointment = await getAppointmentForUser(appointmentSlug, session.user.id, session.user.role);
  if (!appointment) notFound();
  const role = session.user.role === UserRole.PATIENT ? "PATIENT" : "STUDENT";
  const reviewedByActor = hasAppointmentReview(appointment, role);
  const ownReview = appointment.reviews.find((review) => review.authorRole === role);
  const ownComment = ownReview?.publishedAt && ownReview.comment
    ? (await loadContentTranslations([{ field: "reviewId", id: ownReview.id, original: ownReview.comment }], language))[0]
    : null;
  const counterpart = appointmentCounterpart(appointment, role, language);
  const cancellationCount = appointment.participantDeleted
    ? undefined
    : role === "STUDENT"
      ? countLatePatientCancellations(await prisma.appointment.findMany({
          ...recentPatientCancellationRecords,
          where: { ...recentPatientCancellationRecords.where, patientProfileId: appointment.patientProfileId },
        }))
      : countStudentCancellations(await prisma.appointment.findMany({
          ...recentStudentCancellationRecords,
          where: { ...recentStudentCancellationRecords.where, studentProfileId: appointment.studentProfileId },
        }));
  const sharedAppointmentHistory = role === "STUDENT" && !appointment.participantDeleted
    ? await prisma.appointment.findMany({
        where: {
          patientProfileId: appointment.patientProfileId,
          studentProfileId: appointment.studentProfileId,
          id: { not: appointment.id },
        },
        orderBy: { scheduledStartsAt: "desc" },
        take: 10,
        select: {
          routeSlug: true,
          scheduledStartsAt: true,
          scheduledEndsAt: true,
          treatmentNameSnapshot: true,
          status: true,
          participantDeleted: true,
          reviews: { where: { authorRole: role }, select: { authorRole: true } },
        },
      })
    : null;

  return (
    <main id="main-content" className="app-page flex justify-center px-4 sm:px-6">
      <div className="w-full max-w-4xl space-y-6 [--text-card-title:1.25rem]">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <Stethoscope className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <h1 data-slot="card-title" className="font-heading">
                  {treatmentSnapshotName(appointment.treatmentNameSnapshot, language)}
                </h1>
              </div>
              <AppointmentStatusBadge
                language={language}
                status={appointmentDisplayStatus(appointment)}
                needsAttention={appointmentNeedsAttention(appointment, role)}
                compact
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <AppointmentInformationGrid
              appointment={appointment}
              counterpart={counterpart}
              role={role}
              language={language}
              cancellationCount={cancellationCount}
            />
            {!appointment.participantDeleted ? <div className="border-t pt-5 empty:hidden">
              <AppointmentActions
                appointmentSlug={appointment.routeSlug}
                version={appointment.version}
                status={appointment.status}
                role={role}
                startsAt={appointment.scheduledStartsAt.toISOString()}
                endsAt={appointment.scheduledEndsAt.toISOString()}
                reviewedByActor={reviewedByActor}
              />
            </div> : null}
          </CardContent>
        </Card>

        {ownReview ? (
          <Card size="sm">
            <CardHeader>
              <div className="heading-actions flex flex-wrap items-center justify-between gap-3">
                <CardTitle>{ui("Recenzia ta")}</CardTitle>
                <span className="inline-flex shrink-0" title={ui("Salvată")}>
                  <Check className="size-[18px] text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
                  <span className="sr-only">{ui("Salvată")}</span>
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 [overflow-wrap:anywhere]">
              <p className="text-lg tracking-wider text-orange-500" aria-label={ui("{0} din 5 stele", ownReview.rating ?? 0)}>
                {"★".repeat(ownReview.rating)}{"☆".repeat(5 - ownReview.rating)}
              </p>
              {ownReview.comment ? (
                <>
                  {ownComment?.pending ? <TranslationRefresh key={language} /> : null}
                  <ExpandableReviewComment key={language} comment={ownReview.comment} className="[&>p]:text-base"
                    translation={ownComment?.translation} originalLanguage={ownComment?.originalLanguage} />
                </>
              ) : (
                <p className="text-base text-muted-foreground">{ui("Ai trimis ratingul fără comentariu.")}</p>
              )}
              {!ownReview.publishedAt ? (
                <p className="text-sm text-muted-foreground">
                  {ui("Recenzia este salvată și va deveni vizibilă după ce răspunde și cealaltă persoană.")}
                </p>
              ) : null}
            </CardContent>
          </Card>
        ) : null}

        {sharedAppointmentHistory !== null ? (
          <Card>
            <CardHeader>
              <CardTitle role="heading" aria-level={2} className="flex items-center gap-2">
                <History className="size-4" aria-hidden="true" />{ui("Istoric între voi")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {sharedAppointmentHistory.length ? (
                <ul className="space-y-2" role="list">
                  {sharedAppointmentHistory.map((item) => (
                    <li key={item.routeSlug}>
                      <Link
                        href={`/cont/programari/${encodeURIComponent(item.routeSlug)}`}
                        className={clickableCardLinkClassName}
                      >
                        <div className="ui-card-interactive flex flex-wrap items-center justify-between gap-3 rounded-[var(--card-radius)] border bg-muted/15 p-4">
                          <div className="min-w-0 flex-1">
                            <p className="break-words text-base font-medium">{treatmentSnapshotName(item.treatmentNameSnapshot, language)}</p>
                            <p className="mt-1 text-sm text-muted-foreground">
                              {new Intl.DateTimeFormat(languageLocale[language], {
                                dateStyle: "medium",
                                timeZone: "Europe/Bucharest",
                              }).format(item.scheduledStartsAt)}
                            </p>
                          </div>
                          <AppointmentStatusBadge
                            status={appointmentDisplayStatus(item)}
                            needsAttention={appointmentNeedsAttention(item, role)}
                            compact
                            language={language}
                          />
                          <NavigationChevron className="text-muted-foreground" />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-xl border bg-muted/15 p-4 text-base text-muted-foreground">
                  {ui("Nu aveți alte programări.")}
                </p>
              )}
            </CardContent>
          </Card>
        ) : null}
      </div>
    </main>
  );
}
