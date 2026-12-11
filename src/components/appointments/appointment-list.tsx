import { getUiMessages, getLanguage } from "@/lib/language/server";
import { AppointmentSummaryCard } from "@/components/appointments/appointment-summary-card";
import { Card, CardContent } from "@/components/ui/card";
import {
  appointmentCounterpart,
  type AppointmentCardSource,
} from "@/lib/appointments/appointment-card-data";
import {
  appointmentNeedsAttention,
  orderAppointmentsForRole,
} from "@/lib/appointments/appointment-presentation";

export async function AppointmentList({
  appointments,
  role,
  unreadAppointmentSlugs = [],
  emptyMessage,
}: {
  appointments: AppointmentCardSource[];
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
    <ul className="grid gap-3" role="list">
      {orderAppointmentsForRole(appointments, role, now).map((appointment) => (
        <li key={appointment.routeSlug} className="min-w-0">
          <AppointmentSummaryCard
            appointment={appointment}
            counterpart={appointmentCounterpart(appointment, role, language)}
            language={language}
            needsAttention={appointmentNeedsAttention(appointment, role, now)}
            isUnread={unreadSlugs.has(appointment.routeSlug)}
          />
        </li>
      ))}
    </ul>
  );
}
