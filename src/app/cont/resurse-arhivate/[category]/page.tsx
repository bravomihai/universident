import { MapPin, Stethoscope } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { StudentArchivedResourcesManager } from "@/components/student/student-archived-resources-manager";
import { getUiMessages } from "@/lib/language/server";
import { prisma } from "@/lib/prisma";
import { requireStudentPageSession } from "@/lib/student/student-page-session";

type ArchivePageProps = { params: Promise<{ category: string }> };

const archiveCategories = {
  locatii: { kind: "location", title: "Locații arhivate", icon: MapPin },
  tratamente: { kind: "treatment", title: "Tratamente arhivate", icon: Stethoscope },
} as const;

async function getCategory(params: ArchivePageProps["params"]) {
  const { category } = await params;
  if (category !== "locatii" && category !== "tratamente") notFound();
  return archiveCategories[category];
}

export async function generateMetadata({ params }: ArchivePageProps): Promise<Metadata> {
  const [category, ui] = await Promise.all([getCategory(params), getUiMessages()]);
  return { title: ui(category.title) };
}

function serializeArchivedAt(value: Date | null) {
  if (!value) throw new Error("An archived resource must have a deletion date.");
  return value.toISOString();
}

async function loadArchive(kind: "location" | "treatment", studentProfileId: string | undefined) {
  if (kind === "location") {
    const locations = studentProfileId ? await prisma.studentLocation.findMany({
      where: { studentProfileId, deletedAt: { not: null } },
      orderBy: { deletedAt: "desc" },
      select: {
        id: true,
        routeKey: true,
        name: true,
        address: true,
        details: true,
        deletedAt: true,
        city: { select: { id: true, name: true, slug: true } },
      },
    }) : [];
    return {
      kind,
      resources: locations.map((location) => ({ ...location, deletedAt: serializeArchivedAt(location.deletedAt) })),
    };
  }

  const treatments = studentProfileId ? await prisma.studentTreatment.findMany({
    where: { studentProfileId, deletedAt: { not: null } },
    orderBy: { deletedAt: "desc" },
    select: {
      id: true,
      description: true,
      durationMinutes: true,
      deletedAt: true,
      treatment: { select: { id: true, name: true, slug: true, description: true } },
    },
  }) : [];
  return {
    kind,
    resources: treatments.map((treatment) => ({ ...treatment, deletedAt: serializeArchivedAt(treatment.deletedAt) })),
  };
}

export default async function ArchivedResourceCategoryPage({ params }: ArchivePageProps) {
  const [{ kind, title, icon: Icon }, session, ui] = await Promise.all([
    getCategory(params), requireStudentPageSession(), getUiMessages(),
  ]);
  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });
  const archive = await loadArchive(kind, studentProfile?.id);

  return (
    <main id="main-content" className="app-page flex flex-1 justify-center px-4 py-10 sm:px-6 sm:py-16">
      <div className="w-full max-w-6xl space-y-8">
        <header className="card-adjacent flex items-center gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border bg-card">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <h1 className="text-3xl font-semibold tracking-tight">{ui(title)}</h1>
        </header>
        <StudentArchivedResourcesManager key={kind} archive={archive} hasStudentProfile={studentProfile !== null} />
      </div>
    </main>
  );
}
