import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getUiMessages } from "@/lib/language/server";
import { StudentCalendar } from "@/components/student-calendar/student-calendar";
import { missingAccountPolicy } from "@/lib/account/policy-confirmation-service";
import { prisma } from "@/lib/prisma";
import { requireStudentPageSession } from "@/lib/student/student-page-session";

export async function generateMetadata(): Promise<Metadata> {
  const ui = await getUiMessages();
  return {
  title: ui("Calendar"),
  description:
    ui("Gestionează calendarul, disponibilitatea și cererile pacienților."),
};
}

export default async function StudentCalendarPage() {
  const ui = await getUiMessages();
  const session = await requireStudentPageSession();
  if (await missingAccountPolicy(session.user)) redirect("/confirma-reguli");
  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });

  if (!studentProfile) {
    redirect("/cont/profil-student");
  }

  return (
    <main id="main-content" className="app-page flex justify-center px-4 sm:px-6">
      <div className="w-full max-w-[90rem]">
        <h1 className="sr-only">{ui("Calendar")}</h1>
        <StudentCalendar />
      </div>
    </main>
  );
}
