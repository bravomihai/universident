import { CalendarDays, MapPin, Stethoscope } from "lucide-react";
import type { Metadata } from "next";

import { AccountLinkCard } from "@/components/account/account-link-card";
import { getUiMessages } from "@/lib/language/server";
import { requireStudentPageSession } from "@/lib/student/student-page-session";

export async function generateMetadata(): Promise<Metadata> {
  const ui = await getUiMessages();
  return {
    title: ui("Arhiva"),
    description: ui("Consultă și restaurează tratamentele și locațiile arhivate."),
  };
}

export default async function ArchivedResourcesPage() {
  await requireStudentPageSession();
  const ui = await getUiMessages();

  return (
    <main id="main-content" className="app-page flex justify-center px-4 sm:px-6">
      <div className="w-full max-w-6xl space-y-8">
        <h1 className="sr-only">{ui("Arhiva")}</h1>
        <div className="grid gap-4 md:grid-cols-3">
          <AccountLinkCard href="/cont/resurse-arhivate/locatii" icon={MapPin} title={ui("Locații")} />
          <AccountLinkCard href="/cont/resurse-arhivate/tratamente" icon={Stethoscope} title={ui("Tratamente")} />
          <AccountLinkCard href="/cont/programari/arhivate" icon={CalendarDays} title={ui("Programări")} prefetch={false} />
        </div>
      </div>
    </main>
  );
}
