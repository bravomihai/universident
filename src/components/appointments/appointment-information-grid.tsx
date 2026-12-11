import type { ReactNode } from "react";
import { CalendarDays, Info, MapPin, MessageSquare, type LucideIcon } from "lucide-react";
import Link from "@/components/navigation/app-link";

import { formatAppointmentInterval } from "@/components/appointments/appointment-status";
import type { Language } from "@/lib/language/language";
import { uiMessages } from "@/lib/language/ui-messages";
import { RatingStars } from "@/components/reviews/rating-summary";
import { ProfileAvatar } from "@/components/ui/profile-avatar";
import {
  clickableCardIndicatorClassName,
  clickableCardLinkClassName,
} from "@/components/ui/clickable-card-styles";
import type {
  AppointmentCardSource,
  AppointmentCounterpart,
} from "@/lib/appointments/appointment-card-data";
import { cn } from "@/lib/utils";

const panelClass = "min-w-0 rounded-[var(--card-radius)] border bg-muted/15 p-4";

function DetailPanel({ icon: Icon, title, children, className }: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn(panelClass, className)}>
      <h2 className="mb-2 flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        {title}
      </h2>
      <div className="text-sm leading-relaxed [overflow-wrap:anywhere]">{children}</div>
    </div>
  );
}

export function AppointmentInformationGrid({ appointment, counterpart, role, language = "ro" }: {
  appointment: AppointmentCardSource;
  counterpart: AppointmentCounterpart;
  role: "STUDENT" | "PATIENT";
  language?: Language;
}) {
  const ui = uiMessages(language);
  const patientNote = appointment.patientNote?.trim() ? appointment.patientNote : null;
  const profile = (
    <>
      <div className="flex items-start gap-3">
        <ProfileAvatar name={counterpart.name} imageUrl={counterpart.imageUrl} className="size-12" />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">{counterpart.label}</p>
          <h2 className="mt-0.5 break-words font-semibold">{counterpart.name}</h2>
          {counterpart.subtitle ? (
            <p className="mt-1 break-words text-sm text-muted-foreground">{counterpart.subtitle}</p>
          ) : null}
        </div>
        {counterpart.href ? (
          <span className={clickableCardIndicatorClassName} aria-hidden="true">&gt;</span>
        ) : null}
      </div>
      {!appointment.participantDeleted ? (
        <>
          <div className="mt-3">
            <RatingStars {...counterpart.summary} className="gap-1.5" />
          </div>
          {!counterpart.href ? (
            <p className="mt-2 text-xs text-muted-foreground">{ui("Profilul nu este disponibil public.")}</p>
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
        {role === "STUDENT" && patientNote ? (
          <div className="mt-3 space-y-1 border-t pt-3 text-sm [overflow-wrap:anywhere]">
            <p className="text-xs text-muted-foreground">{ui("Mesaj:")}</p>
            <p className="whitespace-pre-wrap">{patientNote}</p>
          </div>
        ) : null}
      </div>
      <div className={cn(panelClass, "grid content-start gap-3 text-sm [overflow-wrap:anywhere]")}>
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
        <DetailPanel icon={MessageSquare} title={ui("Mesajul pacientului")}>
          {patientNote ? (
            <p className="whitespace-pre-wrap font-medium">{patientNote}</p>
          ) : (
            <p className="text-muted-foreground">{ui("Nu a fost adăugat niciun mesaj.")}</p>
          )}
        </DetailPanel>
      ) : null}
      {appointment.statusReason ? (
        <DetailPanel icon={Info} title={ui("Motiv")} className="sm:col-span-2">
          <p className="whitespace-pre-wrap">{appointment.participantDeleted && appointment.statusReason === "Contul unuia dintre participanți a fost șters."
            ? ui("Contul unuia dintre participanți a fost șters.")
            : appointment.status === "EXPIRED" && appointment.statusReason === "Cererea a expirat după 24 de ore sau la ora programată, oricare a venit prima."
              ? ui("Cererea a expirat după 24 de ore sau la ora programată, oricare a venit prima.")
              : appointment.status === "SUPERSEDED" && appointment.statusReason === "O altă cerere suprapusă a pacientului a fost confirmată."
                ? ui("O altă cerere suprapusă a pacientului a fost confirmată.")
                : appointment.statusReason}</p>
        </DetailPanel>
      ) : null}
    </div>
  );
}
