import { Archive, CalendarDays, MapPin, Stethoscope } from "lucide-react";
import type { Metadata } from "next";

import { AccountLinkCard } from "@/components/account/account-link-card";
import { getUiMessages } from "@/lib/language/server";
import { requireStudentPageSession } from "@/lib/student/student-page-session";

export async function generateMetadata(): Promise<Metadata> {
  const ui = await getUiMessages();
  return {
    title: ui("Resurse arhivate"),
    description: ui("Consultă și restaurează tratamentele și locațiile arhivate."),
  };
}

export default async function ArchivedResourcesPage() {
  await requireStudentPageSession();
  const ui = await getUiMessages();

  return (
    <main id="main-content" className="app-page flex flex-1 justify-center px-4 py-10 sm:px-6 sm:py-16">
      <div className="w-full max-w-6xl space-y-8">
        <header className="card-adjacent flex items-center gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border bg-card">
            <Archive className="size-5" aria-hidden="true" />
          </span>
          <h1 className="text-3xl font-semibold tracking-tight">{ui("Resurse arhivate")}</h1>
        </header>
        <div className="grid gap-4 md:grid-cols-3">
          <AccountLinkCard href="/cont/resurse-arhivate/locatii" icon={MapPin} title={ui("Locații")} />
          <AccountLinkCard href="/cont/resurse-arhivate/tratamente" icon={Stethoscope} title={ui("Tratamente")} />
          <AccountLinkCard href="/cont/programari/arhivate" icon={CalendarDays} title={ui("Programări")} prefetch={false} />
        </div>
      </div>
    </main>
  );
}
