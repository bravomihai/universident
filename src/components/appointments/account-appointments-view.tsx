import { ArrowRight, CalendarDays, History } from "lucide-react";

import { AppointmentList } from "@/components/appointments/appointment-list";
import { AppointmentNotificationsAcknowledger } from "@/components/appointments/appointment-notifications-acknowledger";
import Link from "@/components/navigation/app-link";
import { Button } from "@/components/ui/button";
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
  const archivedIds = new Set(archived ? [] : result.appointments
    .filter((appointment) => !visibleIds.has(appointment.id))
    .map((appointment) => appointment.id));
  const hasArchivedNotifications = result.unreadNotifications.some((notification) => archivedIds.has(notification.appointmentId));
  const HeaderIcon = archived ? History : CalendarDays;

  return (
    <main id="main-content" className="app-page flex flex-1 justify-center px-4 py-10 sm:px-6 sm:py-16">
      <div className="w-full max-w-5xl space-y-6">
        <AppointmentNotificationsAcknowledger notificationIds={notificationIds} />
        <header className="flex items-center gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border bg-card">
            <HeaderIcon className="size-5" aria-hidden="true" />
          </span>
          <h1 className="text-3xl font-semibold tracking-tight">
            {archived ? ui("Arhiva programărilor") : ui("Programările mele")}
          </h1>
        </header>
        <AppointmentList
          appointments={appointments}
          role={role}
          unreadAppointmentSlugs={result.unreadAppointmentSlugs}
          emptyMessage={archived ? ui("Nu există încă programări arhivate.") : ui("Nu există programări active.")}
        />
        {!archived ? (
          <div className="flex justify-center">
            <Button asChild variant="outline">
              <Link href="/cont/programari/arhivate" prefetch={false}>
                {ui("Arhiva programărilor")}
                {hasArchivedNotifications ? (
                  <>
                    <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
                    <span className="sr-only">{ui("Notificări noi în arhivă")}</span>
                  </>
                ) : null}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        ) : null}
      </div>
    </main>
  );
}
