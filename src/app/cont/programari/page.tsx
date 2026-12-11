import type { Metadata } from "next";

import { AccountAppointmentsView } from "@/components/appointments/account-appointments-view";
import { getUiMessages } from "@/lib/language/server";

export async function generateMetadata(): Promise<Metadata> {
  const ui = await getUiMessages();
  return { title: ui("Programările mele"), description: ui("Cererile și programările tale Universident.") };
}

export default function AppointmentsPage() {
  return <AccountAppointmentsView />;
}
