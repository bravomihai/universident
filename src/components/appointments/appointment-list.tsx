import { getUiMessages, getLanguage } from "@/lib/language/server";
import { AppointmentActions } from "@/components/appointments/appointment-actions";
import { AppointmentSummaryCard } from "@/components/appointments/appointment-summary-card";
import { Card, CardContent } from "@/components/ui/card";
import {
  appointmentCounterpart,
  type AppointmentCardSource,
} from "@/lib/appointments/appointment-card-data";
import {
  appointmentNeedsAttention,
  hasAppointmentReview,
  orderAppointmentsForRole,
} from "@/lib/appointments/appointment-presentation";

export type AppointmentListItem = AppointmentCardSource;

export async function AppointmentList({
  appointments,
  role,
  unreadAppointmentSlugs = [],
  emptyMessage,
}: {
  appointments: AppointmentListItem[];
  role: "PATIENT" | "STUDENT";
  unreadAppointmentSlugs?: string[];
  emptyMessage?: string;
}) {
  const ui = await getUiMessages();
  const language = await getLanguage();
  if (!appointments.length) {
    return (
      <Card size="sm">
        <CardContent><p className="text-sm text-muted-foreground">{emptyMessage ?? ui("Nu există încă programări.")}</p></CardContent>
      </Card>
    );
  }

  const now = new Date();
  const unreadSlugs = new Set(unreadAppointmentSlugs);

  return (
    <div className="grid gap-4">
      {orderAppointmentsForRole(appointments, role, now).map((appointment) => (
        <AppointmentSummaryCard
          key={appointment.routeSlug}
          appointment={appointment}
          counterpart={appointmentCounterpart(appointment, role, language)}
          role={role}
          language={language}
          needsAttention={appointmentNeedsAttention(appointment, role, now)}
          isUnread={unreadSlugs.has(appointment.routeSlug)}
          cancelAction={appointment.participantDeleted ? null : (
            <AppointmentActions
              appointmentSlug={appointment.routeSlug}
              version={appointment.version}
              status={appointment.status}
              role={role}
              startsAt={new Date(appointment.scheduledStartsAt).toISOString()}
              endsAt={new Date(appointment.scheduledEndsAt).toISOString()}
              reviewedByActor={hasAppointmentReview(appointment, role)}
              mode="cancel-only"
            />
          )}
        />
      ))}
    </div>
  );
}
