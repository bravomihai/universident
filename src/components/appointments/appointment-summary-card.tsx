import { AccountLinkCard } from "@/components/account/account-link-card";
import { AppointmentStatusBadge } from "@/components/appointments/appointment-status-badge";
import { formatAppointmentInterval } from "@/components/appointments/appointment-status";
import type { AppointmentCardSource, AppointmentCounterpart } from "@/lib/appointments/appointment-card-data";
import { appointmentDisplayStatus } from "@/lib/appointments/appointment-presentation";
import type { Language } from "@/lib/language/language";
import { treatmentSnapshotName } from "@/lib/language/treatments";
import { uiMessages } from "@/lib/language/ui-messages";

export function AppointmentSummaryCard({
  appointment,
  counterpart,
  needsAttention,
  isUnread,
  language = "ro",
}: {
  appointment: AppointmentCardSource;
  counterpart: AppointmentCounterpart;
  needsAttention: boolean;
  isUnread: boolean;
  language?: Language;
}) {
  const ui = uiMessages(language);
  const startsAt = new Date(appointment.scheduledStartsAt).toISOString();
  return (
    <AccountLinkCard
      href={`/cont/programari/${encodeURIComponent(appointment.routeSlug)}`}
      title={counterpart.name}
      avatarUrl={counterpart.imageUrl}
      emphasized={isUnread}
      prefetch={false}
      indicator={<AppointmentStatusBadge status={appointmentDisplayStatus(appointment)} needsAttention={needsAttention} language={language} compact />}
    >
      <p className="[overflow-wrap:anywhere]">{treatmentSnapshotName(appointment.treatmentNameSnapshot, language)}</p>
      <time dateTime={startsAt} className="block text-xs">
        {formatAppointmentInterval(appointment.scheduledStartsAt, appointment.scheduledEndsAt, language, { compact: true })}
      </time>
      {isUnread ? <span className="sr-only">{ui("Nou")}</span> : null}
    </AccountLinkCard>
  );
}
