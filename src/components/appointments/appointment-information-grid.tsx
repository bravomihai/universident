import type { ReactNode } from "react";
import { CalendarDays, Info, MapPin, type LucideIcon } from "lucide-react";
import Link from "@/components/navigation/app-link";

import { formatAppointmentInterval } from "@/components/appointments/appointment-status";
import { ExpandableAppointmentNote } from "@/components/appointments/expandable-appointment-note";
import type { Language } from "@/lib/language/language";
import { uiMessages, type UiMessages } from "@/lib/language/ui-messages";
import { RatingStars } from "@/components/reviews/rating-summary";
import { ProfileAvatar } from "@/components/ui/profile-avatar";
import { clickableCardLinkClassName } from "@/components/ui/clickable-card-styles";
import { NavigationChevron } from "@/components/ui/navigation-chevron";
import type {
  AppointmentCardSource,
  AppointmentCounterpart,
} from "@/lib/appointments/appointment-card-data";
import { cn } from "@/lib/utils";

const panelClass = "min-w-0 rounded-[var(--card-radius)] border bg-muted/15 p-4";
const expiredReason = "Cererea a expirat după 24 de ore sau la ora programată, oricare a venit prima.";
const supersededReason = "O altă cerere suprapusă a pacientului a fost confirmată.";

function appointmentReason(appointment: AppointmentCardSource, ui: UiMessages) {
  const { status, confirmedAt, participantDeleted } = appointment;
  if (status === "COMPLETED") return null;

  const reason = appointment.statusReason?.trim();
  if (reason) {
    if (
      (participantDeleted && reason === "Contul unuia dintre participanți a fost șters.") ||
      (status === "EXPIRED" && reason === expiredReason) ||
      (status === "SUPERSEDED" && reason === supersededReason)
    ) return ui(reason);
    return reason;
  }

  switch (status) {
    case "REJECTED": return ui("Studentul a respins cererea de programare.");
    case "SUPERSEDED": return ui(supersededReason);
    case "EXPIRED": return ui(expiredReason);
    case "CANCELLED_BY_PATIENT": return confirmedAt
      ? ui("Pacientul a anulat programarea.")
      : ui("Pacientul a retras cererea de programare.");
    case "CANCELLED_BY_STUDENT": return ui("Studentul a anulat programarea.");
    case "NO_SHOW": return ui("Pacientul nu s-a prezentat la programare.");
    default: return null;
  }
}

function DetailPanel({ icon: Icon, title, children, className }: {
  icon?: LucideIcon;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn(panelClass, className)}>
      <h2 className="mb-2 flex items-center gap-2 text-sm font-medium text-muted-foreground">
        {Icon ? <Icon className="size-4 shrink-0" aria-hidden="true" /> : null}
        {title}
      </h2>
      <div className="text-base leading-relaxed [overflow-wrap:anywhere]">{children}</div>
    </div>
  );
}

export function AppointmentInformationGrid({ appointment, counterpart, role, language = "ro", cancellationCount }: {
  appointment: AppointmentCardSource;
  counterpart: AppointmentCounterpart;
  role: "STUDENT" | "PATIENT";
  language?: Language;
  cancellationCount?: number;
}) {
  const ui = uiMessages(language);
  const isPatientProfile = role === "STUDENT";
  const patientNote = appointment.patientNote?.trim() ? appointment.patientNote : null;
  const reason = appointmentReason(appointment, ui);
  const profile = (
    <>
      <div className={cn("flex gap-3", isPatientProfile ? "items-center" : "items-start")}>
        <ProfileAvatar name={counterpart.name} imageUrl={counterpart.imageUrl} className="size-12" />
        <div className="min-w-0 flex-1">
          {!isPatientProfile ? <p className="text-sm text-muted-foreground">{counterpart.label}</p> : null}
          <h2 className="break-words text-base font-semibold leading-snug not-first:mt-0.5">{counterpart.name}</h2>
          {!isPatientProfile && counterpart.subtitle ? (
            <p className="mt-1 break-words text-sm text-muted-foreground">{counterpart.subtitle}</p>
          ) : null}
        </div>
        {counterpart.href ? (
          <NavigationChevron className="text-muted-foreground" />
        ) : null}
      </div>
      {!appointment.participantDeleted ? (
        <>
          <div className="mt-3">
            <RatingStars
              {...counterpart.summary}
              showAverageRating={!isPatientProfile}
              className="gap-1.5"
              reputation={cancellationCount === undefined
                ? undefined
                : { count: cancellationCount, role: isPatientProfile ? "PATIENT" : "STUDENT" }}
            />
          </div>
          {!counterpart.href ? (
            <p className="mt-2 text-sm text-muted-foreground">{ui("Profilul nu este disponibil public.")}</p>
          ) : null}
        </>
      ) : null}
    </>
  );

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className={cn(panelClass, counterpart.href && "ui-card-interactive")}>
        {counterpart.href ? (
          <Link
            href={counterpart.href}
            className={cn(clickableCardLinkClassName, "h-auto")}
            aria-label={ui("Vezi profilul: {0}", counterpart.name)}
          >
            {profile}
          </Link>
        ) : profile}
        {isPatientProfile && patientNote ? (
          <div className="mt-3 space-y-1 border-t pt-3 text-base [overflow-wrap:anywhere]">
            <p className="text-sm text-muted-foreground">{ui("Mesaj:")}</p>
            <ExpandableAppointmentNote key={appointment.routeSlug} note={patientNote} />
          </div>
        ) : null}
      </div>
      <div className={cn(panelClass, "grid content-start gap-3 text-base [overflow-wrap:anywhere]")}>
        <div className="flex items-start gap-2">
          <CalendarDays className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <time dateTime={new Date(appointment.scheduledStartsAt).toISOString()}>
            {formatAppointmentInterval(appointment.scheduledStartsAt, appointment.scheduledEndsAt, language)}
          </time>
        </div>
        <div className="flex items-start gap-2 border-t pt-3">
          <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-medium">{appointment.locationNameSnapshot}</p>
            <p className="mt-1 whitespace-pre-line text-muted-foreground">{appointment.locationAddressSnapshot}</p>
          </div>
        </div>
      </div>
      {role === "PATIENT" ? (
        <DetailPanel title={ui("Mesaj:")} className="sm:col-span-2">
          {patientNote ? (
            <ExpandableAppointmentNote key={appointment.routeSlug} note={patientNote} className="font-medium" />
          ) : (
            <p className="text-muted-foreground">{ui("Nu a fost adăugat niciun mesaj.")}</p>
          )}
        </DetailPanel>
      ) : null}
      {reason ? (
        <DetailPanel icon={Info} title={ui("Motiv")} className="sm:col-span-2">
          <p className="whitespace-pre-wrap">{reason}</p>
        </DetailPanel>
      ) : null}
    </div>
  );
}
