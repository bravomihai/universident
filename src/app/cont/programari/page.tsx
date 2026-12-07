import { CalendarDays } from "lucide-react";
import type { Metadata } from "next";
import { getUiMessages } from "@/lib/language/server";
import { BackLink } from "@/components/ui/back-link";

import { AppointmentList } from "@/components/appointments/appointment-list";
import { AppointmentNotificationsAcknowledger } from "@/components/appointments/appointment-notifications-acknowledger";
import { UserRole } from "@/generated/prisma/enums";
import { requireAccountPageSession } from "@/lib/account/account-page-session";
import { listAppointmentsForUser } from "@/lib/appointments/appointment-service";
import { appointmentIsArchived } from "@/lib/appointments/appointment-presentation";

export async function generateMetadata(): Promise<Metadata> {
  const ui = await getUiMessages();
  return { title: ui("Programările mele"), description: ui("Cererile și programările tale Universident.") };
}

export default async function AppointmentsPage() {
  const ui = await getUiMessages();
  const session = await requireAccountPageSession();
  if (session.user.role !== UserRole.PATIENT && session.user.role !== UserRole.STUDENT) return null;
  const result = await listAppointmentsForUser(session.user.id, session.user.role);
  const role = session.user.role === UserRole.PATIENT ? "PATIENT" : "STUDENT";
  const activeAppointments = result.appointments.filter(
    (appointment) => !appointmentIsArchived(appointment, role),
  );
  const archivedAppointments = result.appointments.filter(
    (appointment) => appointmentIsArchived(appointment, role),
  );
  return <main id="main-content" className="app-page flex flex-1 justify-center px-4 py-10 sm:px-6 sm:py-16"><div className="w-full max-w-5xl space-y-6">
    <AppointmentNotificationsAcknowledger notificationIds={result.unreadNotificationIds} />
    <BackLink />
    <header className="space-y-2"><div className="flex items-center gap-3"><span className="inline-flex size-10 items-center justify-center rounded-full border bg-card"><CalendarDays className="size-5" /></span><h1 className="text-3xl font-semibold tracking-tight">{ui("Programările mele")}</h1></div><p className="text-muted-foreground">{role === "PATIENT" ? ui("Urmărește cererile trimise și programările confirmate.") : ui("Confirmă cererile și înregistrează rezultatul întâlnirilor.")}</p></header>
    <section className="space-y-3" aria-labelledby="active-appointments-title"><div className="card-adjacent"><h2 id="active-appointments-title" className="text-xl font-semibold">{ui("Active")}</h2><p className="text-sm text-muted-foreground">{ui("Programările care urmează și cele care mai necesită o acțiune apar aici.")}</p></div><AppointmentList appointments={activeAppointments} role={role} unreadAppointmentSlugs={result.unreadAppointmentSlugs} emptyMessage={ui("Nu există programări active.")} /></section>
    <section className="space-y-3" aria-labelledby="archived-appointments-title"><div className="card-adjacent"><h2 id="archived-appointments-title" className="text-xl font-semibold">{ui("Arhivate")}</h2><p className="text-sm text-muted-foreground">{ui("Programări închise, recenzate, anulate, respinse sau expirate.")}</p></div><AppointmentList appointments={archivedAppointments} role={role} unreadAppointmentSlugs={result.unreadAppointmentSlugs} emptyMessage={ui("Nu există încă programări arhivate.")} /></section>
  </div></main>;
}
