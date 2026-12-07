import type { ReactNode } from "react";
import { Info, MapPin, MessageSquare, ShieldCheck, type LucideIcon } from "lucide-react";
import Link from "@/components/navigation/app-link";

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
import { treatmentSupervisionLabel } from "@/lib/student-profile/supervision-label";
import { cn } from "@/lib/utils";

const panelClass = "h-full min-w-0 rounded-[var(--card-radius)] border bg-muted/15 p-4";

function DetailPanel({ icon: Icon, title, children, className }: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn(panelClass, className)}>
      <h3 className="mb-2 flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        {title}
      </h3>
      <div className="text-sm leading-relaxed [overflow-wrap:anywhere]">{children}</div>
    </div>
  );
}

export function AppointmentInformationGrid({ appointment, counterpart, language = "ro" }: {
  appointment: AppointmentCardSource;
  counterpart: AppointmentCounterpart;
  language?: Language;
}) {
  const ui = uiMessages(language);
  const profile = (
    <div className={cn(panelClass, counterpart.href && "ui-card-interactive")}>
      <div className="flex items-start gap-3">
        <ProfileAvatar name={counterpart.name} imageUrl={counterpart.imageUrl} className="size-12" />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">{counterpart.label}</p>
          <h3 className="mt-0.5 break-words font-semibold">{counterpart.name}</h3>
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
          <p className="mt-2 text-xs text-muted-foreground">
            {counterpart.href ? ui("Vezi profilul și recenziile") : ui("Profilul nu este disponibil public.")}
          </p>
        </>
      ) : null}
    </div>
  );

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {counterpart.href ? (
        <Link
          href={counterpart.href}
          className={clickableCardLinkClassName}
          aria-label={ui("Vezi profilul: {0}", counterpart.name)}
        >
          {profile}
        </Link>
      ) : profile}
      <DetailPanel icon={ShieldCheck} title={ui("Supervizare")}>
        <p className="font-medium">{treatmentSupervisionLabel(appointment.studentUniversitySnapshot, language)}</p>
      </DetailPanel>
      <DetailPanel icon={MapPin} title={ui("Locație")}>
        <p className="font-medium">{appointment.locationNameSnapshot}</p>
        <p className="mt-1 whitespace-pre-line text-muted-foreground">{appointment.locationAddressSnapshot}</p>
      </DetailPanel>
      <DetailPanel icon={MessageSquare} title={ui("Mesajul pacientului")}>
        {appointment.patientNote?.trim() ? (
          <p className="whitespace-pre-wrap font-medium">{appointment.patientNote}</p>
        ) : (
          <p className="text-muted-foreground">{ui("Nu a fost adăugat niciun mesaj.")}</p>
        )}
      </DetailPanel>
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
