import { ArchiveLinkButton } from "@/components/account/archive-link-button";
import { AppointmentList } from "@/components/appointments/appointment-list";
import { AppointmentNotificationsAcknowledger } from "@/components/appointments/appointment-notifications-acknowledger";
import { UserRole } from "@/generated/prisma/enums";
import { requireAccountPageSession } from "@/lib/account/account-page-session";
import { appointmentIsArchived } from "@/lib/appointments/appointment-presentation";
import { listAppointmentsForUser } from "@/lib/appointments/appointment-service";
import { getUiMessages } from "@/lib/language/server";

export async function AccountAppointmentsView({ archived = false }: { archived?: boolean }) {
  const ui = await getUiMessages();
  const session = await requireAccountPageSession();
  const { role } = session.user;
  if (role !== UserRole.PATIENT && role !== UserRole.STUDENT) return null;

  const result = await listAppointmentsForUser(session.user.id, role);
  const appointments = result.appointments.filter((appointment) => appointmentIsArchived(appointment, role) === archived);
  const visibleIds = new Set(appointments.map((appointment) => appointment.id));
  const notificationIds = result.unreadNotifications
    .filter((notification) => visibleIds.has(notification.appointmentId))
    .map((notification) => notification.id);

  return (
    <main id="main-content" className="app-page flex justify-center px-4 sm:px-6">
      <div className="w-full max-w-5xl space-y-6">
        <AppointmentNotificationsAcknowledger notificationIds={notificationIds} />
        <h1 className="sr-only">{archived ? ui("Arhiva programărilor") : ui("Programări")}</h1>
        <AppointmentList
          appointments={appointments}
          role={role}
          unreadAppointmentSlugs={result.unreadAppointmentSlugs}
          emptyMessage={archived ? ui("Nu există încă programări arhivate.") : ui("Nu există programări active.")}
        />
        {!archived ? (
          <ArchiveLinkButton href="/cont/programari/arhivate" label={ui("Arhiva programărilor")} />
        ) : null}
      </div>
    </main>
  );
}
